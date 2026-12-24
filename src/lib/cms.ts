import { connection } from "next/server";
import defaults from "@/lib/cms-defaults.json";
import type { LandingPageContent } from "@/lib/cms-types";
import { prisma } from "@/server/db";
import type { BlogPost } from "@prisma/client";

export const defaultLandingPage = defaults as LandingPageContent;

export type CmsBlogPost = BlogPost;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mergeContent<T>(base: T, incoming: unknown): T {
  if (Array.isArray(base)) {
    return (Array.isArray(incoming) ? incoming : base) as T;
  }

  if (!isObject(base) || !isObject(incoming)) {
    return (incoming === undefined || incoming === null ? base : incoming) as T;
  }

  const result: Record<string, unknown> = { ...base };

  for (const key of Object.keys(base)) {
    result[key] = mergeContent(
      (base as Record<string, unknown>)[key],
      incoming[key]
    );
  }

  return result as T;
}

export function normalizeLandingPage(raw: unknown): LandingPageContent {
  return mergeContent(defaultLandingPage, raw);
}

export async function getLandingPageContent(): Promise<LandingPageContent> {
  await connection();

  try {
    const row = await prisma.cmsLandingPage.findUnique({
      where: { id: "home" },
    });

    if (!row?.content) return defaultLandingPage;

    return normalizeLandingPage(JSON.parse(row.content));
  } catch (error) {
    console.error("Could not load landing page content.", error);
    return defaultLandingPage;
  }
}

export async function saveLandingPageContent(content: LandingPageContent) {
  const normalized = normalizeLandingPage(content);

  await prisma.cmsLandingPage.upsert({
    where: { id: "home" },
    update: { content: JSON.stringify(normalized) },
    create: { id: "home", content: JSON.stringify(normalized) },
  });

  return normalized;
}

export async function listBlogPosts(): Promise<CmsBlogPost[]> {
  await connection();
  return prisma.blogPost.findMany();
}

export async function getBlogPostById(id: string) {
  await connection();
  return prisma.blogPost.findUnique({ where: { id } });
}

export async function getBlogPostBySlug(slug: string) {
  await connection();
  return prisma.blogPost.findUnique({ where: { slug } });
}

export async function saveBlogPostRecord(post: {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  coverImageAlt: string;
  status: string;
  featured: boolean;
  category: string;
  tags: string;
  authorName: string;
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  ogImageUrl: string;
  canonicalUrl: string;
  publishedAt: Date | null;
}) {
  const data = {
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    content: post.content,
    coverImageUrl: post.coverImageUrl,
    coverImageAlt: post.coverImageAlt,
    status: post.status,
    featured: post.featured,
    category: post.category,
    tags: post.tags,
    authorName: post.authorName,
    metaTitle: post.metaTitle,
    metaDescription: post.metaDescription,
    metaKeywords: post.metaKeywords,
    ogImageUrl: post.ogImageUrl,
    canonicalUrl: post.canonicalUrl,
    publishedAt: post.publishedAt,
  };

  return prisma.blogPost.upsert({
    where: { id: post.id },
    update: data,
    create: { id: post.id, ...data },
  });
}

export async function deleteBlogPostRecord(id: string) {
  await prisma.blogPost.delete({ where: { id } });
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function uniqueBlogSlug(desired: string, excludeId?: string) {
  const base = slugify(desired) || "post";
  let slug = base;
  let n = 2;

  while (true) {
    const existing = await prisma.blogPost.findUnique({ where: { slug } });
    if (!existing || existing.id === excludeId) return slug;
    slug = `${base}-${n}`;
    n += 1;
  }
}

export function parseTags(tags: string) {
  return tags
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}
