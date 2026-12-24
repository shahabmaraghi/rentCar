"use client";

import { useMemo, useRef, useState } from "react";
import type { Editor } from "ckeditor5";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import CmsCkEditor from "@/components/cms/ck-editor-loader";
import type { CustomPageInput } from "@/lib/cms-types";
import { readEditorHtml } from "@/lib/cms-editor";
import {
  extractStyleTags,
  restoreStyleTags,
  sanitizeCss,
  scopeCss,
} from "@/lib/page-html";
import { createCustomPageAction, updateCustomPageAction } from "../actions";

function normalizePathPreview(value: string) {
  return value
    .trim()
    .replace(/^\/+|\/+$/g, "")
    .toLowerCase()
    .split("/")
    .map((segment) =>
      segment
        .trim()
        .replace(/['"]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
    )
    .filter(Boolean)
    .join("/");
}

function syncEditorStyles(editor: Editor, styles: string[]) {
  const root = editor.editing.view.getDomRoot();
  const host = root?.parentElement;
  if (!host) return;

  let tag = host.querySelector<HTMLStyleElement>("style[data-cms-page-styles]");
  if (!tag) {
    tag = document.createElement("style");
    tag.dataset.cmsPageStyles = "true";
    host.prepend(tag);
  }

  tag.textContent = styles
    .map((css) => scopeCss(sanitizeCss(css), ".ck-content"))
    .join("\n");
}

function captureEditorStyles(editor: Editor | null, stored: string[]) {
  const source = document.querySelector<HTMLTextAreaElement>(
    ".ck-source-editing-area textarea"
  );
  const html = source?.value || editor?.getData() || "";
  const extracted = extractStyleTags(html);
  return extracted.styles.length ? extracted.styles : stored;
}

const emptyPage: CustomPageInput = {
  title: "",
  path: "",
  content: "",
  contentFormat: "html",
  status: "draft",
  showInFooter: false,
  metaTitle: "",
  metaDescription: "",
};

export default function CustomPageForm({
  pageId,
  initialValues,
}: {
  pageId?: string;
  initialValues?: CustomPageInput;
}) {
  const router = useRouter();
  const [values, setValues] = useState<CustomPageInput>(
    initialValues ?? emptyPage
  );
  const [pathTouched, setPathTouched] = useState(Boolean(initialValues?.path));
  const [saving, setSaving] = useState(false);
  const editorRef = useRef<Editor | null>(null);
  const initialEditor = useRef(extractStyleTags(initialValues?.content ?? ""));
  const styleBlocks = useRef(initialEditor.current.styles);

  const setField = <K extends keyof CustomPageInput>(
    key: K,
    value: CustomPageInput[K]
  ) => setValues((current) => ({ ...current, [key]: value }));

  const previewPath = useMemo(
    () => normalizePathPreview(values.path || values.title),
    [values.path, values.title]
  );

  const save = async () => {
    setSaving(true);
    try {
      const editorHtml =
        values.contentFormat === "html"
          ? await readEditorHtml(editorRef.current)
          : values.content;
      if (values.contentFormat === "html" && editorRef.current) {
        styleBlocks.current = captureEditorStyles(
          editorRef.current,
          styleBlocks.current
        );
        syncEditorStyles(editorRef.current, styleBlocks.current);
      }
      const content =
        values.contentFormat === "html"
          ? restoreStyleTags(
              extractStyleTags(editorHtml).html,
              styleBlocks.current
            )
          : editorHtml;
      setField("content", content);

      const payload = {
        ...values,
        content,
        path: values.path || values.title,
      };

      if (pageId) {
        const result = await updateCustomPageAction(pageId, payload);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success("Page updated");
      } else {
        const result = await createCustomPageAction(payload);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success("Page created");
        router.replace("/superadmin/pages");
      }

      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save page.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Page details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label>Title</Label>
            <Input
              value={values.title}
              onChange={(event) => {
                const title = event.target.value;
                setValues((current) => ({
                  ...current,
                  title,
                  path: pathTouched
                    ? current.path
                    : normalizePathPreview(title),
                }));
              }}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Custom URL</Label>
            <Input
              value={values.path}
              onChange={(event) => {
                setPathTouched(true);
                setField("path", event.target.value);
              }}
              placeholder="about or help/faq"
            />
            <p className="text-xs text-muted-foreground">
              {previewPath
                ? `Public address: /${previewPath}`
                : "Public address will use this URL after you enter a title or path."}
            </p>
          </div>
          <div className="space-y-2">
            <Label>Content type</Label>
            <Select
              value={values.contentFormat}
              onValueChange={(value) =>
                setField("contentFormat", value === "text" ? "text" : "html")
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="html">HTML editor</SelectItem>
                <SelectItem value="text">Simple text</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Status</Label>
            <Select
              value={values.status}
              onValueChange={(value) =>
                setField("status", value === "published" ? "published" : "draft")
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-3 md:col-span-2">
            <Switch
              checked={values.showInFooter}
              onCheckedChange={(checked) => setField("showInFooter", checked)}
            />
            <Label>Show this page in the site footer</Label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Content</CardTitle>
        </CardHeader>
        <CardContent>
          {values.contentFormat === "html" ? (
            <CmsCkEditor
              value={initialEditor.current.html}
              onChange={(content) => {
                const extracted = extractStyleTags(content);
                if (extracted.styles.length) {
                  styleBlocks.current = extracted.styles;
                }
                setField(
                  "content",
                  restoreStyleTags(extracted.html, styleBlocks.current)
                );
              }}
              onReady={(editor) => {
                editorRef.current = editor;
                syncEditorStyles(editor, styleBlocks.current);
                editor.editing.view.getDomRoot()?.addEventListener(
                  "paste",
                  (event) => {
                    const pasted = event.clipboardData?.getData("text/html") ?? "";
                    const extracted = extractStyleTags(pasted);
                    if (!extracted.styles.length) return;
                    styleBlocks.current = extracted.styles;
                    syncEditorStyles(editor, styleBlocks.current);
                  },
                  true
                );
              }}
            />
          ) : (
            <Textarea
              value={values.content}
              onChange={(event) => setField("content", event.target.value)}
              className="min-h-[360px]"
              placeholder="Write the page in plain text. Line breaks are kept."
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>SEO</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="space-y-2">
            <Label>Meta title</Label>
            <Input
              value={values.metaTitle}
              onChange={(event) => setField("metaTitle", event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Meta description</Label>
            <Textarea
              value={values.metaDescription}
              onChange={(event) =>
                setField("metaDescription", event.target.value)
              }
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          onClick={() => router.push("/superadmin/pages")}
        >
          Back to pages
        </Button>
        <Button onClick={() => void save()} disabled={saving}>
          {saving ? <LoaderCircle className="animate-spin" /> : null}
          {pageId ? "Save page" : "Create page"}
        </Button>
      </div>
    </div>
  );
}
