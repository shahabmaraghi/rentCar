"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/server/cms-auth";
import {
  deleteBlogPostRecord,
  getBlogPostById,
  saveBlogPostRecord,
  saveLandingPageContent,
  uniqueBlogSlug,
  type CmsBlogPost,
} from "@/lib/cms";
import type { BlogPostInput, LandingPageContent } from "@/lib/cms-types";
import { sanitizeHtml } from "@/lib/sanitize-html";
import { randomUUID } from "crypto";

function revalidateCms() {
  revalidatePath("/", "layout");
  revalidatePath("/blog");
  revalidatePath("/superadmin");
  revalidatePath("/superadmin/landing");
  revalidatePath("/superadmin/blog");
}

export async function saveLandingPageAction(content: LandingPageContent) {
  await requireSuperAdmin();
  const saved = await saveLandingPageContent(content);
  revalidateCms();
  return { ok: true, content: saved };
}

function parsePublishedAt(value: string, status: "draft" | "published") {
  if (value) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date;
  }

  return status === "published" ? new Date() : null;
}

function normalizePostInput(input: BlogPostInput) {
  const title = input.title.trim();
  if (title.length < 3) {
    throw new Error("Title must be at least 3 characters.");
  }

  const status = input.status === "published" ? "published" : "draft";

  return {
    title,
    slug: input.slug.trim(),
    excerpt: input.excerpt.trim(),
    content: sanitizeHtml(input.content || ""),
    coverImageUrl: input.coverImageUrl.trim(),
    coverImageAlt: input.coverImageAlt.trim(),
    status,
    featured: Boolean(input.featured),
    category: input.category.trim(),
    tags: input.tags.trim(),
    authorName: input.authorName.trim(),
    metaTitle: input.metaTitle.trim(),
    metaDescription: input.metaDescription.trim(),
    metaKeywords: input.metaKeywords.trim(),
    ogImageUrl: input.ogImageUrl.trim(),
    canonicalUrl: input.canonicalUrl.trim(),
    publishedAt: parsePublishedAt(input.publishedAt, status),
  };
}

export async function createBlogPostAction(input: BlogPostInput) {
  const session = await requireSuperAdmin();
  const data = normalizePostInput(input);
  const slug = await uniqueBlogSlug(data.slug || data.title);

  const post = await saveBlogPostRecord({
    id: randomUUID(),
    ...data,
    slug,
    authorName:
      data.authorName ||
      `${session.user.firstName ?? ""} ${session.user.lastName ?? ""}`.trim() ||
      "Renta",
  });

  revalidateCms();
  revalidatePath(`/blog/${post.slug}`);
  return { ok: true, id: post.id };
}

export async function updateBlogPostAction(id: string, input: BlogPostInput) {
  await requireSuperAdmin();
  const existing = await getBlogPostById(id);

  if (!existing) {
    throw new Error("Post not found.");
  }

  const data = normalizePostInput(input);
  const slug = await uniqueBlogSlug(data.slug || data.title, id);

  const post = await saveBlogPostRecord({
    ...existing,
    ...data,
    slug,
  });

  revalidateCms();
  revalidatePath(`/blog/${existing.slug}`);
  revalidatePath(`/blog/${post.slug}`);
  return { ok: true, id: post.id };
}

export async function deleteBlogPostAction(id: string) {
  await requireSuperAdmin();
  const existing = await getBlogPostById(id);

  if (!existing) {
    throw new Error("Post not found.");
  }

  await deleteBlogPostRecord(id);
  revalidateCms();
  revalidatePath(`/blog/${existing.slug}`);
  return { ok: true };
}

export async function setBlogPostStatusAction(
  id: string,
  status: "draft" | "published"
) {
  await requireSuperAdmin();
  const existing = await getBlogPostById(id);

  if (!existing) {
    throw new Error("Post not found.");
  }

  const post: CmsBlogPost = {
    ...existing,
    status,
    publishedAt:
      status === "published" ? existing.publishedAt ?? new Date() : existing.publishedAt,
  };

  await saveBlogPostRecord(post);

  revalidateCms();
  revalidatePath(`/blog/${existing.slug}`);
  return { ok: true };
}
