import { notFound } from "next/navigation";
import { Metadata } from "next";
import { prisma } from "@/server/db";
import type { BlogPostInput } from "@/lib/cms-types";
import BlogPostForm from "../blog-post-form";

export const metadata: Metadata = {
  title: "Renta | Edit blog post",
};

export const dynamic = "force-dynamic";

function toLocalInput(date: Date | null) {
  if (!date) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default async function EditBlogPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const post = await prisma.blogPost.findUnique({ where: { id } });

  if (!post) notFound();

  const initialValues: BlogPostInput = {
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    content: post.content,
    coverImageUrl: post.coverImageUrl,
    coverImageAlt: post.coverImageAlt,
    status: post.status === "published" ? "published" : "draft",
    featured: post.featured,
    category: post.category,
    tags: post.tags,
    authorName: post.authorName,
    metaTitle: post.metaTitle,
    metaDescription: post.metaDescription,
    metaKeywords: post.metaKeywords,
    ogImageUrl: post.ogImageUrl,
    canonicalUrl: post.canonicalUrl,
    publishedAt: toLocalInput(post.publishedAt),
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Edit blog post</h1>
        <p className="text-muted-foreground">Update the article and SEO fields.</p>
      </div>
      <BlogPostForm postId={post.id} initialValues={initialValues} />
    </div>
  );
}
