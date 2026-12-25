import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const require = createRequire(import.meta.url);
const { v2: cloudinary } = require("cloudinary");

function loadEnv(filePath) {
  const text = readFileSync(filePath, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^["']|["']$/g, "");
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnv(path.join(process.cwd(), ".env.production"));

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

async function download(publicId, format) {
  const signed = cloudinary.utils.private_download_url(publicId, format, {
    resource_type: "raw",
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 180,
  });
  const response = await fetch(signed, { cache: "no-store" });
  return { status: response.status, bytes: Buffer.from(await response.arrayBuffer()) };
}

const storeFile = await download("renta/cms/store.json", "json");
const backupFile = await download("renta/cms/store-prev.json", "json");
const dbFile = await download("renta/database/renta.db", "db");

function parseStore(file) {
  if (file.status !== 200) return { status: file.status };
  const store = JSON.parse(file.bytes.toString("utf8"));
  return {
    status: file.status,
    pages: store.pages?.length ?? 0,
    posts: store.posts?.length ?? 0,
    paths: (store.pages || []).map((page) => `${page.status}:${page.path}`),
    slugs: (store.posts || []).map((post) => `${post.status}:${post.slug}`),
    updatedAt: store.updatedAt,
  };
}

mkdirSync("tmp", { recursive: true });
writeFileSync("tmp/prod-renta.db", dbFile.bytes);

const prisma = new PrismaClient({
  datasourceUrl: `file:${path.join(process.cwd(), "tmp", "prod-renta.db").replace(/\\/g, "/")}`,
});

let dbPages = [];
let dbPosts = [];
try {
  dbPages = await prisma.customPage.findMany({
    select: { path: true, status: true, title: true },
  });
  dbPosts = await prisma.blogPost.findMany({
    select: { slug: true, status: true, title: true },
  });
} catch (error) {
  dbPages = [{ path: "ERROR", status: String(error.message || error), title: "" }];
}

console.log(
  JSON.stringify(
    {
      store: parseStore(storeFile),
      backup: parseStore(backupFile),
      db: {
        status: dbFile.status,
        bytes: dbFile.bytes.length,
        pages: dbPages.length,
        posts: dbPosts.length,
        paths: dbPages.map((page) => `${page.status}:${page.path}`),
        slugs: dbPosts.map((post) => `${post.status}:${post.slug}`),
      },
    },
    null,
    2
  )
);

await prisma.$disconnect();
