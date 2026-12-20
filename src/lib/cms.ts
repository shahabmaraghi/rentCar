import { connection } from "next/server";
import defaults from "@/lib/cms-defaults.json";
import type { LandingPageContent } from "@/lib/cms-types";
import { prisma } from "@/server/db";

export const defaultLandingPage = defaults as LandingPageContent;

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
  } catch {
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
