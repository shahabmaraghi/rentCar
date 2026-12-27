import {
  HOMEPAGE_BLOCK_TYPES,
  type HomepageBlock,
  type HomepageBlockType,
  type HomepageSliderSlide,
} from "@/lib/cms-types";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function asBoolean(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function asNumber(value: unknown, fallback: number) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function isBlockType(value: unknown): value is HomepageBlockType {
  return (
    typeof value === "string" &&
    (HOMEPAGE_BLOCK_TYPES as readonly string[]).includes(value)
  );
}

export function emptySlide(): HomepageSliderSlide {
  return { imageUrl: "", alt: "", caption: "", href: "" };
}

export function createHomepageBlock(type: HomepageBlockType): HomepageBlock {
  return {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `block-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type,
    enabled: true,
    priority: 1,
    title: "",
    slides: type === "slider" ? [emptySlide()] : [],
    autoplay: true,
    content: "",
    imageUrl: "",
    imageAlt: "",
    imageHref: "",
    caption: "",
    subtitle: "",
    buttonLabel: "",
    buttonHref: "",
    videoUrl: "",
    posterUrl: "",
  };
}

function normalizeSlide(raw: unknown): HomepageSliderSlide {
  if (!isObject(raw)) return emptySlide();
  return {
    imageUrl: asString(raw.imageUrl).trim(),
    alt: asString(raw.alt).trim(),
    caption: asString(raw.caption).trim(),
    href: asString(raw.href).trim(),
  };
}

export function normalizeHomepageBlock(raw: unknown): HomepageBlock | null {
  if (!isObject(raw) || !isBlockType(raw.type)) return null;

  const slides = Array.isArray(raw.slides)
    ? raw.slides.map(normalizeSlide)
    : raw.type === "slider"
      ? [emptySlide()]
      : [];

  return {
    id: asString(raw.id).trim() || createHomepageBlock(raw.type).id,
    type: raw.type,
    enabled: asBoolean(raw.enabled, true),
    priority: asNumber(raw.priority, 0),
    title: asString(raw.title),
    slides,
    autoplay: asBoolean(raw.autoplay, true),
    content: asString(raw.content),
    imageUrl: asString(raw.imageUrl).trim(),
    imageAlt: asString(raw.imageAlt).trim(),
    imageHref: asString(raw.imageHref).trim(),
    caption: asString(raw.caption).trim(),
    subtitle: asString(raw.subtitle),
    buttonLabel: asString(raw.buttonLabel).trim(),
    buttonHref: asString(raw.buttonHref).trim(),
    videoUrl: asString(raw.videoUrl).trim(),
    posterUrl: asString(raw.posterUrl).trim(),
  };
}

export function assignHomepageBlockPriorities(
  blocks: HomepageBlock[]
): HomepageBlock[] {
  return blocks.map((block, index) => ({ ...block, priority: index + 1 }));
}

export function sortHomepageBlocks(blocks: HomepageBlock[]): HomepageBlock[] {
  return [...blocks]
    .map((block, index) => ({ block, index }))
    .sort((left, right) => {
      const leftPriority = left.block.priority > 0 ? left.block.priority : left.index + 1;
      const rightPriority =
        right.block.priority > 0 ? right.block.priority : right.index + 1;
      if (leftPriority !== rightPriority) return leftPriority - rightPriority;
      return left.index - right.index;
    })
    .map((item) => item.block);
}

export function moveHomepageBlockToPriority(
  blocks: HomepageBlock[],
  id: string,
  priority: number
): HomepageBlock[] {
  const from = blocks.findIndex((block) => block.id === id);
  if (from < 0) return assignHomepageBlockPriorities(blocks);

  const to = Math.min(Math.max(Math.round(priority), 1), blocks.length) - 1;
  if (from === to) return assignHomepageBlockPriorities(blocks);

  const next = [...blocks];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return assignHomepageBlockPriorities(next);
}

export function normalizeHomepageBlocks(raw: unknown): HomepageBlock[] {
  if (!Array.isArray(raw)) return [];
  const blocks = raw
    .map(normalizeHomepageBlock)
    .filter((block): block is HomepageBlock => Boolean(block));
  return assignHomepageBlockPriorities(sortHomepageBlocks(blocks));
}

export function isSafeHref(value: string) {
  const href = value.trim();
  if (!href) return false;
  return (
    href.startsWith("/") ||
    href.startsWith("https://") ||
    href.startsWith("http://") ||
    href.startsWith("mailto:") ||
    href.startsWith("tel:")
  );
}

export function isSafeMediaUrl(value: string) {
  const url = value.trim();
  if (!url) return false;
  return url.startsWith("/") || url.startsWith("https://") || url.startsWith("http://");
}

export function resolveVideoSource(url: string):
  | { kind: "iframe"; src: string }
  | { kind: "file"; src: string }
  | null {
  const value = url.trim();
  if (!isSafeMediaUrl(value)) return null;

  try {
    const parsed = value.startsWith("/")
      ? null
      : new URL(value);

    if (parsed) {
      const host = parsed.hostname.replace(/^www\./, "");

      if (host === "youtu.be") {
        const id = parsed.pathname.split("/").filter(Boolean)[0];
        if (id) {
          return {
            kind: "iframe",
            src: `https://www.youtube-nocookie.com/embed/${id}`,
          };
        }
      }

      if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "m.youtube.com") {
        const id =
          parsed.searchParams.get("v") ||
          parsed.pathname.split("/").filter(Boolean).at(-1);
        if (id && id !== "watch" && id !== "embed" && id !== "shorts") {
          return {
            kind: "iframe",
            src: `https://www.youtube-nocookie.com/embed/${id}`,
          };
        }
      }

      if (host === "vimeo.com" || host === "player.vimeo.com") {
        const id = parsed.pathname.split("/").filter(Boolean).at(-1);
        if (id && /^\d+$/.test(id)) {
          return { kind: "iframe", src: `https://player.vimeo.com/video/${id}` };
        }
      }
    }
  } catch {
    return { kind: "file", src: value };
  }

  return { kind: "file", src: value };
}

export const homepageBlockLabels: Record<HomepageBlockType, string> = {
  slider: "Image slider",
  text: "Text editor",
  image: "Image",
  cta: "Button / call to action",
  video: "Video",
  html: "HTML",
};
