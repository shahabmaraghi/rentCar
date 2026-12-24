import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getCustomPageByPath } from "@/lib/cms";
import { sanitizeHtml } from "@/lib/sanitize-html";

export const dynamic = "force-dynamic";

function pathFromParams(path: string[]) {
  return path.join("/");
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

  return (
    <article className="container mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-4xl font-bold">{page.title}</h1>
      {page.contentFormat === "text" ? (
        <div className="page-content mt-8 whitespace-pre-wrap">{page.content}</div>
      ) : (
        <div
          className="page-content mt-8"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(page.content) }}
        />
      )}
    </article>
  );
}
