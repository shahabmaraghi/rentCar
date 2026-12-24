import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getCustomPageByPath } from "@/lib/cms";
import { sanitizePageContent } from "@/lib/sanitize-html";
import {
  extractStyleTags,
  isDesignedHtmlPage,
  pageContentHasHeading,
  restoreStyleTags,
  scopeCss,
} from "@/lib/page-html";

export const dynamic = "force-dynamic";

function pathFromParams(path: string[]) {
  return path.join("/");
}

function renderPageHtml(content: string) {
  const sanitized = sanitizePageContent(content);
  const extracted = extractStyleTags(sanitized);
  const scopedStyles = extracted.styles.map((css) =>
    scopeCss(css, ".page-content")
  );

  return {
    html: restoreStyleTags(extracted.html, scopedStyles),
    designed: scopedStyles.length > 0 || isDesignedHtmlPage(extracted.html),
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ path: string[] }>;
}): Promise<Metadata> {
  const { path } = await params;
  const page = await getCustomPageByPath(pathFromParams(path));

  if (!page || page.status !== "published") {
    return { title: "Page not found" };
  }

  return {
    title: page.metaTitle || page.title,
    description: page.metaDescription || undefined,
  };
}

export default async function CustomPublicPage({
  params,
}: {
  params: Promise<{ path: string[] }>;
}) {
  const { path } = await params;
  const page = await getCustomPageByPath(pathFromParams(path));

  if (!page || page.status !== "published") notFound();

  if (page.contentFormat === "text") {
    return (
      <article className="container mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-4xl font-bold">{page.title}</h1>
        <div className="page-content mt-8 whitespace-pre-wrap">{page.content}</div>
      </article>
    );
  }

  const rendered = renderPageHtml(page.content);

  if (rendered.designed) {
    return (
      <article
        className="page-content page-content-designed"
        dangerouslySetInnerHTML={{ __html: rendered.html }}
      />
    );
  }

  return (
    <article className="container mx-auto max-w-3xl px-4 py-16">
      {pageContentHasHeading(rendered.html) ? null : (
        <h1 className="text-4xl font-bold">{page.title}</h1>
      )}
      <div
        className={`page-content ${pageContentHasHeading(rendered.html) ? "" : "mt-8"}`}
        dangerouslySetInnerHTML={{ __html: rendered.html }}
      />
    </article>
  );
}
