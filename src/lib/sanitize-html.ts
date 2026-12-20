import sanitizeHtmlLib from "sanitize-html";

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

export function sanitizeHtml(html: string) {
  return sanitizeHtmlLib(html, {
    allowedTags,
    allowedAttributes: {
      ...sanitizeHtmlLib.defaults.allowedAttributes,
      "*": ["class", "style", "id", "dir", "lang", "title"],
      a: ["href", "name", "target", "rel"],
      img: ["src", "srcset", "alt", "title", "width", "height", "loading"],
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
