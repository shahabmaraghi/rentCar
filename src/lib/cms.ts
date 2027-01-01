import { connection } from "next/server";
import defaults from "@/lib/cms-defaults.json";
import type { LandingPageContent } from "@/lib/cms-types";
import { normalizeHomepageBlocks } from "@/lib/homepage-blocks";
import {
  applyLayoutEnabledToBlocks,
  normalizeHomepageLayout,
} from "@/lib/homepage-layout";
import { sanitizeBlogContent, sanitizePageContent } from "@/lib/sanitize-html";
import { prisma } from "@/server/db";
import {
  fromStoredPage,
  fromStoredPost,
  loadCmsStore,
  toStoredPage,
  toStoredPost,
  updateCmsStore,
  usesSharedCmsStore,
} from "@/server/cms-store";
import type { BlogPost, CustomPage } from "@prisma/client";

export const defaultLandingPage = defaults as LandingPageContent;

export type CmsBlogPost = BlogPost;
export type CmsCustomPage = CustomPage;

const RESERVED_PAGE_SEGMENTS = new Set([
  "api",
  "blog",
  "dashboard",
  "demo",
  "favicon.ico",
  "file.svg",
  "login",
  "logos",
  "map",
  "register",
  "rentals",
  "robots.txt",
  "sitemap.xml",
  "static",
  "superadmin",
  "uploads",
  "vercel.svg",
  "window.svg",
  "_next",
]);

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
  const merged = mergeContent(defaultLandingPage, raw);
  const incomingBlocks =
    isObject(raw) && Array.isArray(raw.blocks) ? raw.blocks : merged.blocks;
  const blocks = normalizeHomepageBlocks(incomingBlocks).map((block) => ({
    ...block,
    content:
      block.type === "html"
        ? sanitizePageContent(block.content)
        : block.type === "text"
          ? sanitizeBlogContent(block.content)
          : block.content,
  }));
  const incomingLayout =
    isObject(raw) && Array.isArray(raw.layout) ? raw.layout : merged.layout;
  const layout = normalizeHomepageLayout(incomingLayout, blocks);

  return {
    ...merged,
    blocks: applyLayoutEnabledToBlocks(blocks, layout),
    layout,
  };
}

export async function getLandingPageContent(): Promise<LandingPageContent> {
  await connection();

  try {
    if (usesSharedCmsStore()) {
      const store = await readSharedStore();
      if (store?.landing) return normalizeLandingPage(JSON.parse(store.landing));
    }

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

  if (usesSharedCmsStore()) {
    await updateCmsStore((store) => ({
      ...store,
      landing: JSON.stringify(normalized),
    }));
  }

  try {
    await prisma.cmsLandingPage.upsert({
      where: { id: "home" },
      update: { content: JSON.stringify(normalized) },
      create: { id: "home", content: JSON.stringify(normalized) },
    });
  } catch (error) {
    if (!usesSharedCmsStore()) throw error;
    console.error("Could not cache landing page content.", error);
  }

  return normalized;
}

async function readSharedStore() {
  try {
    return await loadCmsStore();
  } catch (error) {
    console.error("Could not load the shared CMS store.", error);
    return null;
  }
}

async function rememberPage(page: CustomPage) {
  if (!usesSharedCmsStore()) return;
  try {
    await updateCmsStore((store) => ({
      ...store,
      pages: store.pages.some((item) => item.id === page.id || item.path === page.path)
        ? store.pages
        : [...store.pages, toStoredPage(page)],
    }));
  } catch (error) {
    console.error("Could not copy the custom page into the shared CMS store.", error);
  }
}

async function rememberPost(post: BlogPost) {
  if (!usesSharedCmsStore()) return;
  try {
    await updateCmsStore((store) => ({
      ...store,
      posts: store.posts.some((item) => item.id === post.id || item.slug === post.slug)
        ? store.posts
        : [...store.posts, toStoredPost(post)],
    }));
  } catch (error) {
    console.error("Could not copy the blog post into the shared CMS store.", error);
  }
}

export async function listBlogPosts(): Promise<CmsBlogPost[]> {
  await connection();
  if (usesSharedCmsStore()) {
    const store = await readSharedStore();
    if (store?.posts.length) return store.posts.map(fromStoredPost);
  }
  return prisma.blogPost.findMany();
}

export async function getBlogPostById(id: string) {
  await connection();
  if (usesSharedCmsStore()) {
    const store = await readSharedStore();
    const post = store?.posts.find((item) => item.id === id);
    if (post) return fromStoredPost(post);
  }
  const local = await prisma.blogPost.findUnique({ where: { id } });
  if (local) await rememberPost(local);
  return local;
}

export async function getBlogPostBySlug(slug: string) {
  await connection();
  if (usesSharedCmsStore()) {
    const store = await readSharedStore();
    const post = store?.posts.find((item) => item.slug === slug);
    if (post) return fromStoredPost(post);
  }
  const local = await prisma.blogPost.findUnique({ where: { slug } });
  if (local) await rememberPost(local);
  return local;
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

  if (usesSharedCmsStore()) {
    const existing = await getBlogPostById(post.id);
    const now = new Date();
    const saved: BlogPost = {
      id: post.id,
      ...data,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    await updateCmsStore((store) => ({
      ...store,
      posts: [
        ...store.posts.filter((item) => item.id !== saved.id),
        toStoredPost(saved),
      ],
    }));

    try {
      await prisma.blogPost.upsert({
        where: { id: post.id },
        update: data,
        create: { id: post.id, ...data },
      });
    } catch (error) {
      console.error("Could not cache the blog post in the local database.", error);
    }

    return saved;
  }

  return prisma.blogPost.upsert({
    where: { id: post.id },
    update: data,
    create: { id: post.id, ...data },
  });
}

export async function deleteBlogPostRecord(id: string) {
  if (usesSharedCmsStore()) {
    await updateCmsStore((store) => ({
      ...store,
      posts: store.posts.filter((item) => item.id !== id),
    }));
    try {
      await prisma.blogPost.deleteMany({ where: { id } });
    } catch (error) {
      console.error("Could not delete the cached blog post.", error);
    }
    return;
  }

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
    const existing = await getBlogPostBySlug(slug);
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

export function normalizePagePath(value: string) {
  return value
    .trim()
    .replace(/^\/+|\/+$/g, "")
    .toLowerCase()
    .split("/")
    .map((segment) =>
      segment
        .trim()
        .replace(/['"]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
    )
    .filter(Boolean)
    .join("/");
}

export function assertPagePath(path: string) {
  if (!path) {
    throw new Error("Enter a page URL, for example /about or /help/faq.");
  }

  if (path.length > 120) {
    throw new Error("URL must be 120 characters or fewer.");
  }

  const segments = path.split("/");
  if (segments.length > 5) {
    throw new Error("URL can have at most 5 parts.");
  }

  if (RESERVED_PAGE_SEGMENTS.has(segments[0])) {
    throw new Error(
      `/${segments[0]} is reserved by the site. Choose another URL.`
    );
  }

  for (const segment of segments) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(segment)) {
      throw new Error("Use lowercase letters, numbers, and hyphens in the URL.");
    }
  }
}

export async function listCustomPages(): Promise<CmsCustomPage[]> {
  await connection();
  if (usesSharedCmsStore()) {
    const store = await readSharedStore();
    if (store?.pages.length) return store.pages.map(fromStoredPage);
  }
  return prisma.customPage.findMany();
}

export async function listPublishedFooterPages() {
  await connection();
  try {
    if (usesSharedCmsStore()) {
      const store = await readSharedStore();
      const pages = store?.pages.length
        ? store.pages
        : await prisma.customPage.findMany();
      return pages
        .filter((page) => page.status === "published" && page.showInFooter)
        .sort((a, b) => a.title.localeCompare(b.title))
        .map((page) => ({ title: page.title, path: page.path }));
    }

    return await prisma.customPage.findMany({
      where: { status: "published", showInFooter: true },
      orderBy: { title: "asc" },
      select: { title: true, path: true },
    });
  } catch (error) {
    console.error("Could not load footer pages.", error);
    return [];
  }
}

export async function getCustomPageById(id: string) {
  await connection();
  if (usesSharedCmsStore()) {
    const store = await readSharedStore();
    const page = store?.pages.find((item) => item.id === id);
    if (page) return fromStoredPage(page);
  }
  const local = await prisma.customPage.findUnique({ where: { id } });
  if (local) await rememberPage(local);
  return local;
}

export async function getCustomPageByPath(path: string) {
  await connection();
  if (usesSharedCmsStore()) {
    const store = await readSharedStore();
    const page = store?.pages.find((item) => item.path === path);
    if (page) return fromStoredPage(page);
  }
  const local = await prisma.customPage.findUnique({ where: { path } });
  if (local) await rememberPage(local);
  return local;
}

export async function saveCustomPageRecord(page: {
  id: string;
  title: string;
  path: string;
  content: string;
  contentFormat: string;
  status: string;
  showInFooter: boolean;
  metaTitle: string;
  metaDescription: string;
}) {
  const data = {
    title: page.title,
    path: page.path,
    content: page.content,
    contentFormat: page.contentFormat,
    status: page.status,
    showInFooter: page.showInFooter,
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
  };

  if (usesSharedCmsStore()) {
    const existing = await getCustomPageById(page.id);
    const now = new Date();
    const saved: CustomPage = {
      id: page.id,
      ...data,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    await updateCmsStore((store) => ({
      ...store,
      pages: [
        ...store.pages.filter((item) => item.id !== saved.id),
        toStoredPage(saved),
      ],
    }));

    try {
      await prisma.customPage.upsert({
        where: { id: page.id },
        update: data,
        create: { id: page.id, ...data },
      });
    } catch (error) {
      console.error("Could not cache the custom page in the local database.", error);
    }

    return saved;
  }

  return prisma.customPage.upsert({
    where: { id: page.id },
    update: data,
    create: { id: page.id, ...data },
  });
}

export async function deleteCustomPageRecord(id: string) {
  if (usesSharedCmsStore()) {
    await updateCmsStore((store) => ({
      ...store,
      pages: store.pages.filter((item) => item.id !== id),
    }));
    try {
      await prisma.customPage.deleteMany({ where: { id } });
    } catch (error) {
      console.error("Could not delete the cached custom page.", error);
    }
    return;
  }

  await prisma.customPage.delete({ where: { id } });
}

export async function assertUniquePagePath(path: string, excludeId?: string) {
  const existing = await getCustomPageByPath(path);
  if (existing && existing.id !== excludeId) {
    throw new Error("That URL is already used by another page.");
  }
}
