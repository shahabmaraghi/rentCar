import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getCustomPageById } from "@/lib/cms";
import type { CustomPageInput } from "@/lib/cms-types";
import CustomPageForm from "../custom-page-form";

export const metadata: Metadata = {
  title: "Renta | Edit page",
};

export const dynamic = "force-dynamic";

export default async function EditCustomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const page = await getCustomPageById(id);

  if (!page) notFound();

  const initialValues: CustomPageInput = {
    title: page.title,
    path: page.path,
    content: page.content,
    contentFormat: page.contentFormat === "text" ? "text" : "html",
    status: page.status === "published" ? "published" : "draft",
    showInFooter: page.showInFooter,
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Edit page</h1>
        <p className="text-muted-foreground">
          Update the URL, content, and publishing settings.
        </p>
      </div>
      <CustomPageForm pageId={page.id} initialValues={initialValues} />
    </div>
  );
}
