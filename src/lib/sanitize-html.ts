import sanitizeHtmlLib from "sanitize-html";
import {
  extractStyleTags,
  restoreStyleTags,
  sanitizeCss,
} from "@/lib/page-html";

const allowedTags = [
  ...sanitizeHtmlLib.defaults.allowedTags,
  "img",
  "iframe",
  "figure",
  "figcaption",
  "oembed",
  "video",
  "audio",
  "source",
  "label",
  "input",
  "span",
];

function imageTagHasUsableSrc(tag: string) {
  const match = tag.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
  const src = (match?.[1] ?? match?.[2] ?? match?.[3] ?? "").trim();
  return (
    src.startsWith("https://") ||
    src.startsWith("http://") ||
    src.startsWith("/")
  );
}

export function stripImagesWithoutUsableSrc(html: string) {
  return html
    .replace(/<img\b[^>]*>/gi, (tag) => (imageTagHasUsableSrc(tag) ? tag : ""))
    .replace(/<figure\b[^>]*>\s*(?:<figcaption\b[^>]*>[\s\S]*?<\/figcaption>)?\s*<\/figure>/gi, "");
}

export function sanitizeBlogContent(html: string) {
  return stripImagesWithoutUsableSrc(sanitizeHtml(html));
}

export function sanitizePageContent(html: string) {
  const extracted = extractStyleTags(html);
  const body = stripImagesWithoutUsableSrc(sanitizeHtml(extracted.html));
  const styles = extracted.styles
    .map((css) => sanitizeCss(css).trim())
    .filter(Boolean);

  return restoreStyleTags(body, styles);
}

export function sanitizeHtml(html: string) {
  return sanitizeHtmlLib(html, {
    allowedTags,
    allowedAttributes: {
      ...sanitizeHtmlLib.defaults.allowedAttributes,
      "*": ["class", "style", "id", "dir", "lang", "title"],
      a: ["href", "name", "target", "rel"],
      img: ["src", "srcset", "alt", "title", "width", "height", "loading", "style"],
      iframe: [
        "src",
        "allow",
        "allowfullscreen",
        "frameborder",
        "scrolling",
        "width",
        "height",
        "title",
      ],
      oembed: ["url"],
      video: ["src", "controls", "width", "height", "poster"],
      audio: ["src", "controls"],
      source: ["src", "type"],
      input: ["type", "checked", "disabled"],
      td: ["colspan", "rowspan", "style", "class"],
      th: ["colspan", "rowspan", "style", "class"],
      ol: ["start", "type", "reversed", "class", "style"],
      ul: ["class", "style"],
      li: ["class", "style"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
  });
}
