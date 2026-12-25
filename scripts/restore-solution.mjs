import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";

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

async function download(publicId) {
  const signed = cloudinary.utils.private_download_url(publicId, "json", {
    resource_type: "raw",
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 180,
  });
  const response = await fetch(signed, { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Download failed ${response.status}`);
  return response.json();
}

const current = (await download("renta/cms/store.json")) || {
  updatedAt: new Date().toISOString(),
  landing: null,
  posts: [],
  pages: [],
};

const now = new Date().toISOString();
const page = {
  id: "a56a6f99-48e9-4123-a722-8d45afce6c9e",
  title: "Solutions",
  path: "solution",
  content: readFileSync(path.join(process.cwd(), "tmp", "solution-page.html"), "utf8"),
  contentFormat: "html",
  status: "published",
  showInFooter: false,
  metaTitle: "Solutions | Histun",
  metaDescription:
    "Book, Scan, Drive with Renta. Browse the fleet, book online, and pick up with a QR code, all in one platform from Histun.",
  createdAt: "2026-12-24T09:44:14.000Z",
  updatedAt: now,
};

const next = {
  ...current,
  updatedAt: now,
  posts: Array.isArray(current.posts) ? current.posts : [],
  pages: [
    ...(Array.isArray(current.pages) ? current.pages : []).filter(
      (item) => item.path !== "solution" && item.id !== page.id
    ),
    page,
  ],
};

const payload = Buffer.from(JSON.stringify(next), "utf8").toString("base64");
const uploaded = await cloudinary.uploader.upload(`data:application/json;base64,${payload}`, {
  resource_type: "raw",
  type: "authenticated",
  public_id: "renta/cms/store",
  overwrite: true,
  invalidate: true,
  format: "json",
});

const saved = await download("renta/cms/store.json");
console.log(
  JSON.stringify(
    {
      version: uploaded.version,
      pages: saved?.pages?.map((item) => `${item.status}:${item.path}`) || [],
      posts: saved?.posts?.length || 0,
      landingKept: Boolean(saved?.landing),
    },
    null,
    2
  )
);
