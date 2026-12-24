import type { Editor } from "ckeditor5";
import { stripImagesWithoutUsableSrc } from "@/lib/sanitize-html";

function isImageElement(item: unknown): item is {
  is: (type: string, name?: string) => boolean;
  hasAttribute: (name: string) => boolean;
  getAttribute: (name: string) => unknown;
} {
  return Boolean(
    item &&
      typeof item === "object" &&
      "is" in item &&
      typeof (item as { is?: unknown }).is === "function"
  );
}

function isUsableImageSrc(src: string | null | undefined) {
  if (!src) return false;
  const value = src.trim();
  return (
    value.startsWith("https://") ||
    value.startsWith("http://") ||
    value.startsWith("/")
  );
}

function hasPendingFileUploads(editor: Editor) {
  if (!editor.plugins.has("FileRepository")) return false;

  const repository = editor.plugins.get("FileRepository") as {
    loaders?: Iterable<{ status?: string }>;
  };
  if (!repository.loaders) return false;

  for (const loader of repository.loaders) {
    if (
      loader.status === "idle" ||
      loader.status === "reading" ||
      loader.status === "uploading"
    ) {
      return true;
    }
  }

  return false;
}

function hasPendingImageUpload(editor: Editor) {
  if (hasPendingFileUploads(editor)) return true;

  const root = editor.model.document.getRoot();
  if (!root) return false;

  for (const item of editor.model.createRangeIn(root).getItems()) {
    if (!isImageElement(item)) continue;
    if (!item.is("element", "imageBlock") && !item.is("element", "imageInline")) {
      continue;
    }

    const status = item.getAttribute("uploadStatus");
    if (status === "reading" || status === "uploading") return true;
    if (item.hasAttribute("uploadId") && !item.getAttribute("src")) return true;
  }

  return false;
}

function recoverImageSrcFromView(editor: Editor, html: string) {
  const editable = editor.editing.view.getDomRoot();
  const viewSrcs = Array.from(editable?.querySelectorAll("img") ?? []).map((img) =>
    img.getAttribute("src")
  );

  let index = 0;
  return html.replace(/<img\b([^>]*)>/gi, (full, attrs: string) => {
    const viewSrc = viewSrcs[index++];
    if (/\bsrc\s*=/.test(attrs) || !isUsableImageSrc(viewSrc)) return full;
    return `<img src="${viewSrc}"${attrs}>`;
  });
}

export async function readEditorHtml(editor: Editor | null) {
  if (!editor) {
    throw new Error("Editor is still loading. Try again in a moment.");
  }

  const started = Date.now();
  while (hasPendingImageUpload(editor)) {
    if (Date.now() - started > 20000) {
      throw new Error("Image upload is still running. Wait until it finishes, then save.");
    }
    await new Promise((resolve) => setTimeout(resolve, 120));
  }

  return stripImagesWithoutUsableSrc(
    recoverImageSrcFromView(editor, editor.getData())
  );
}
