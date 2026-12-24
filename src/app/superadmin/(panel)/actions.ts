"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/server/cms-auth";
import {
  assertPagePath,
  assertUniquePagePath,
  deleteBlogPostRecord,
  deleteCustomPageRecord,
  getBlogPostById,
  getCustomPageById,
  normalizePagePath,
  saveBlogPostRecord,
  saveCustomPageRecord,
  saveLandingPageContent,
  uniqueBlogSlug,
  type CmsBlogPost,
  type CmsCustomPage,
} from "@/lib/cms";
import type {
  BlogPostInput,
  CustomPageInput,
  LandingPageContent,
} from "@/lib/cms-types";
import { sanitizeBlogContent, sanitizePageContent } from "@/lib/sanitize-html";
import { randomUUID } from "crypto";

function actionError(error: unknown) {
  return {
    ok: false as const,
    error: error instanceof Error ? error.message : "Could not save.",
  };
}

function revalidateCms() {
  revalidatePath("/", "layout");
  revalidatePath("/blog");
  revalidatePath("/superadmin");
  revalidatePath("/superadmin/landing");
  revalidatePath("/superadmin/blog");
  revalidatePath("/superadmin/pages");
}

export async function saveLandingPageAction(content: LandingPageContent) {
  try {
    await requireSuperAdmin();
    const saved = await saveLandingPageContent(content);
    revalidateCms();
    return { ok: true as const, content: saved };
  } catch (error) {
    return actionError(error);
  }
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
    content: sanitizeBlogContent(input.content || ""),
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
  try {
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
    return { ok: true as const, id: post.id };
  } catch (error) {
    return actionError(error);
  }
}

export async function updateBlogPostAction(id: string, input: BlogPostInput) {
  try {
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
    return { ok: true as const, id: post.id };
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteBlogPostAction(id: string) {
  try {
    await requireSuperAdmin();
    const existing = await getBlogPostById(id);

    if (!existing) {
      throw new Error("Post not found.");
    }

    await deleteBlogPostRecord(id);
    revalidateCms();
    revalidatePath(`/blog/${existing.slug}`);
    return { ok: true as const };
  } catch (error) {
    return actionError(error);
  }
}

export async function setBlogPostStatusAction(
  id: string,
  status: "draft" | "published"
) {
  try {
    await requireSuperAdmin();
    const existing = await getBlogPostById(id);

    if (!existing) {
      throw new Error("Post not found.");
    }

    const post: CmsBlogPost = {
      ...existing,
      status,
      publishedAt:
        status === "published"
          ? existing.publishedAt ?? new Date()
          : existing.publishedAt,
    };

    await saveBlogPostRecord(post);

    revalidateCms();
    revalidatePath(`/blog/${existing.slug}`);
    return { ok: true as const };
  } catch (error) {
    return actionError(error);
  }
}

function normalizePageInput(input: CustomPageInput) {
  const title = input.title.trim();
  if (title.length < 3) {
    throw new Error("Title must be at least 3 characters.");
  }

  const path = normalizePagePath(input.path || title);
  assertPagePath(path);

  const contentFormat = input.contentFormat === "text" ? "text" : "html";
  const status = input.status === "published" ? "published" : "draft";
  const content =
    contentFormat === "html"
      ? sanitizePageContent(input.content || "")
      : (input.content || "").replace(/\r\n/g, "\n");

  if (status === "published" && !content.trim()) {
    throw new Error("Add page content before publishing.");
  }

  return {
    title,
    path,
    content,
    contentFormat,
    status,
    showInFooter: Boolean(input.showInFooter),
    metaTitle: input.metaTitle.trim(),
    metaDescription: input.metaDescription.trim(),
  };
}

export async function createCustomPageAction(input: CustomPageInput) {
  try {
    await requireSuperAdmin();
    const data = normalizePageInput(input);
    await assertUniquePagePath(data.path);

    const page = await saveCustomPageRecord({
      id: randomUUID(),
      ...data,
    });

    revalidateCms();
    revalidatePath(`/${page.path}`);
    return { ok: true as const, id: page.id };
  } catch (error) {
    return actionError(error);
  }
}

export async function updateCustomPageAction(id: string, input: CustomPageInput) {
  try {
    await requireSuperAdmin();
    const existing = await getCustomPageById(id);

    if (!existing) {
      throw new Error("Page not found.");
    }

    const data = normalizePageInput(input);
    await assertUniquePagePath(data.path, id);

    const page = await saveCustomPageRecord({
      ...existing,
      ...data,
    });

    revalidateCms();
    revalidatePath(`/${existing.path}`);
    revalidatePath(`/${page.path}`);
    return { ok: true as const, id: page.id };
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteCustomPageAction(id: string) {
  try {
    await requireSuperAdmin();
    const existing = await getCustomPageById(id);

    if (!existing) {
      throw new Error("Page not found.");
    }

    await deleteCustomPageRecord(id);
    revalidateCms();
    revalidatePath(`/${existing.path}`);
    return { ok: true as const };
  } catch (error) {
    return actionError(error);
  }
}

export async function setCustomPageStatusAction(
  id: string,
  status: "draft" | "published"
) {
  try {
    await requireSuperAdmin();
    const existing = await getCustomPageById(id);

    if (!existing) {
      throw new Error("Page not found.");
    }

    if (status === "published" && !existing.content.trim()) {
      throw new Error("Add page content before publishing.");
    }

    const page: CmsCustomPage = {
      ...existing,
      status,
    };

    await saveCustomPageRecord(page);
    revalidateCms();
    revalidatePath(`/${existing.path}`);
    return { ok: true as const };
  } catch (error) {
    return actionError(error);
  }
}
