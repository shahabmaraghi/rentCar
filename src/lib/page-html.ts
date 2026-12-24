const STYLE_TAG = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;

export function extractStyleTags(html: string) {
  const styles: string[] = [];
  const body = html.replace(STYLE_TAG, (_match, css: string) => {
    styles.push(css);
    return "";
  });

  return { html: body, styles };
}

export function restoreStyleTags(html: string, styles: string[]) {
  const blocks = styles
    .map((css) => css.trim())
    .filter(Boolean)
    .map((css) => `<style>${css}</style>`);

  return `${blocks.join("")}${html}`;
}

export function sanitizeCss(css: string) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/@import\b[^;]+;/gi, "")
    .replace(/expression\s*\(/gi, "invalid(")
    .replace(/url\s*\((?:[^)(]|\([^)]*\))*\)/gi, (match) =>
      /(?:javascript|vbscript|data)\s*:/i.test(match) ? "none" : match
    )
    .replace(/javascript\s*:/gi, "")
    .replace(/vbscript\s*:/gi, "")
    .replace(/behavior\s*:/gi, "invalid:")
    .replace(/-moz-binding\s*:/gi, "invalid:");
}

function findMatchingBrace(css: string, openIndex: number) {
  let depth = 0;
  for (let index = openIndex; index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    if (css[index] === "}") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return css.length - 1;
}

function scopeSelector(selector: string, scope: string) {
  const trimmed = selector.trim();
  if (!trimmed) return trimmed;
  if (/^(from|to|\d+%)$/i.test(trimmed)) return trimmed;
  if (trimmed === "html" || trimmed === "body" || trimmed === ":root") {
    return scope;
  }
  if (trimmed.startsWith(scope)) return trimmed;
  return `${scope} ${trimmed}`;
}

export function scopeCss(css: string, scope: string): string {
  let index = 0;
  let output = "";

  while (index < css.length) {
    const open = css.indexOf("{", index);
    if (open === -1) {
      output += css.slice(index);
      break;
    }

    const prelude = css.slice(index, open).trim();
    const close = findMatchingBrace(css, open);
    const inner = css.slice(open + 1, close);

    if (prelude.startsWith("@")) {
      const atRule = prelude.split(/\s+/)[0]?.toLowerCase();
      if (atRule === "@media" || atRule === "@supports" || atRule === "@layer") {
        output += `${prelude}{${scopeCss(inner, scope)}}`;
      } else {
        output += `${prelude}{${inner}}`;
      }
    } else if (prelude) {
      const scoped = prelude
        .split(",")
        .map((selector) => scopeSelector(selector, scope))
        .join(", ");
      output += `${scoped}{${inner}}`;
    }

    index = close + 1;
  }

  return output;
}

export function isDesignedHtmlPage(html: string) {
  return (
    /<style\b/i.test(html) ||
    /class=["'][^"']*\bhs-page\b/i.test(html) ||
    (html.match(/<section\b/gi) ?? []).length >= 2
  );
}

export function pageContentHasHeading(html: string) {
  return /<h1\b/i.test(html);
}
