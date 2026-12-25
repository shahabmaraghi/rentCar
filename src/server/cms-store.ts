import { v2 as cloudinary } from "cloudinary";
import type { BlogPost, CustomPage } from "@prisma/client";
import { cloudinaryCredentials } from "@/server/production-env";
import { withDatabaseLock } from "@/server/database-store";

const STORE_PUBLIC_ID = "renta/cms/store";
const BACKUP_PUBLIC_ID = "renta/cms/store-prev";

export type CmsStore = {
  updatedAt: string;
  landing: string | null;
  posts: StoredBlogPost[];
  pages: StoredCustomPage[];
};

type StoredBlogPost = Omit<BlogPost, "publishedAt" | "createdAt" | "updatedAt"> & {
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type StoredCustomPage = Omit<CustomPage, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
};

function configureCloudinary() {
  const credentials = cloudinaryCredentials();
  if (!credentials) return null;

  cloudinary.config({
    cloud_name: credentials.cloudName,
    api_key: credentials.apiKey,
    api_secret: credentials.apiSecret,
    secure: true,
  });

  return cloudinary;
}

export function usesSharedCmsStore() {
  return Boolean(process.env.VERCEL);
}

function emptyStore(): CmsStore {
  return {
    updatedAt: new Date().toISOString(),
    landing: null,
    posts: [],
    pages: [],
  };
}

function asIso(value: Date | string | null | undefined) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function toStoredPost(post: BlogPost): StoredBlogPost {
  return {
    ...post,
    publishedAt: asIso(post.publishedAt),
    createdAt: asIso(post.createdAt) || new Date().toISOString(),
    updatedAt: asIso(post.updatedAt) || new Date().toISOString(),
  };
}

export function fromStoredPost(post: StoredBlogPost): BlogPost {
  return {
    ...post,
    publishedAt: post.publishedAt ? new Date(post.publishedAt) : null,
    createdAt: new Date(post.createdAt),
    updatedAt: new Date(post.updatedAt),
  };
}

export function toStoredPage(page: CustomPage): StoredCustomPage {
  return {
    ...page,
    createdAt: asIso(page.createdAt) || new Date().toISOString(),
    updatedAt: asIso(page.updatedAt) || new Date().toISOString(),
  };
}

export function fromStoredPage(page: StoredCustomPage): CustomPage {
  return {
    ...page,
    createdAt: new Date(page.createdAt),
    updatedAt: new Date(page.updatedAt),
  };
}

let cachedStore: { expiresAt: number; store: CmsStore } | null = null;

async function downloadJson(publicId: string): Promise<CmsStore | null> {
  const client = configureCloudinary();
  if (!client) return null;

  const signed = client.utils.private_download_url(publicId, "json", {
    resource_type: "raw",
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 120,
  });

  const response = await fetch(signed, { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error("CMS store could not be downloaded.");
  }

  const parsed = (await response.json()) as CmsStore;
  if (!parsed || !Array.isArray(parsed.posts) || !Array.isArray(parsed.pages)) {
    throw new Error("CMS store is invalid.");
  }

  return {
    updatedAt: parsed.updatedAt || new Date().toISOString(),
    landing: parsed.landing ?? null,
    posts: parsed.posts,
    pages: parsed.pages,
  };
}

async function uploadJson(publicId: string, store: CmsStore) {
  const client = configureCloudinary();
  if (!client) {
    throw new Error("CMS storage is not configured.");
  }

  const payload = Buffer.from(JSON.stringify(store), "utf8").toString("base64");
  await client.uploader.upload(`data:application/json;base64,${payload}`, {
    resource_type: "raw",
    type: "authenticated",
    public_id: publicId.replace(/\.json$/, ""),
    overwrite: true,
    invalidate: true,
    format: "json",
  });
}

async function exportPrismaStore(): Promise<CmsStore> {
  const { prisma } = await import("@/server/db");
  const [landing, posts, pages] = await Promise.all([
    prisma.cmsLandingPage.findUnique({ where: { id: "home" } }),
    prisma.blogPost.findMany(),
    prisma.customPage.findMany(),
  ]);

  return {
    updatedAt: new Date().toISOString(),
    landing: landing?.content ?? null,
    posts: posts.map(toStoredPost),
    pages: pages.map(toStoredPage),
  };
}

export async function loadCmsStore(): Promise<CmsStore> {
  if (cachedStore && cachedStore.expiresAt > Date.now()) {
    return cachedStore.store;
  }

  let lastError: unknown;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const remote = await downloadJson(`${STORE_PUBLIC_ID}.json`);
      if (remote) {
        cachedStore = { store: remote, expiresAt: Date.now() + 5000 };
        return remote;
      }

      const backup = await downloadJson(`${BACKUP_PUBLIC_ID}.json`);
      if (backup) {
        cachedStore = { store: backup, expiresAt: Date.now() + 5000 };
        return backup;
      }

      const exported = await exportPrismaStore();
      if (exported.posts.length || exported.pages.length || exported.landing) {
        try {
          await uploadJson(STORE_PUBLIC_ID, exported);
        } catch (error) {
          console.error("Could not bootstrap the shared CMS store.", error);
        }
        cachedStore = { store: exported, expiresAt: Date.now() + 5000 };
        return exported;
      }

      const empty = emptyStore();
      cachedStore = { store: empty, expiresAt: Date.now() + 5000 };
      return empty;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("CMS store could not be loaded.");
}

export async function updateCmsStore(
  mutator: (store: CmsStore) => CmsStore | Promise<CmsStore>
) {
  return withDatabaseLock(async () => {
    const current = await loadCmsStore();
    const next = await mutator({
      ...current,
      posts: [...current.posts],
      pages: [...current.pages],
    });
    next.updatedAt = new Date().toISOString();

    if (current.posts.length || current.pages.length || current.landing) {
      await uploadJson(BACKUP_PUBLIC_ID, current);
    }
    await uploadJson(STORE_PUBLIC_ID, next);
    cachedStore = { store: next, expiresAt: Date.now() + 5000 };
    return next;
  });
}
