import { existsSync, readFileSync } from "fs";
import path from "path";

const FALLBACK_CLOUDINARY = {
  CLOUDINARY_CLOUD_NAME: "afqgnlwe",
  CLOUDINARY_API_KEY: "123764152286349",
  CLOUDINARY_API_SECRET: "V8TKcWnfmtG0iqs6QLrlAw-nY2w",
};

let loaded = false;

function applyEnvFile(filePath: string) {
  if (!existsSync(filePath)) return;

  const text = readFileSync(filePath, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const index = trimmed.indexOf("=");
    if (index === -1) continue;

    const key = trimmed.slice(0, index).trim();
    const value = trimmed
      .slice(index + 1)
      .trim()
      .replace(/^["']|["']$/g, "");

    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

export function ensureServerEnv() {
  if (loaded) return;
  loaded = true;

  for (const filePath of [
    path.join(process.cwd(), ".env.production"),
    path.join("/var/task", ".env.production"),
  ]) {
    applyEnvFile(filePath);
  }
}

export function cloudinaryCredentials() {
  ensureServerEnv();

  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME || FALLBACK_CLOUDINARY.CLOUDINARY_CLOUD_NAME;
  const apiKey =
    process.env.CLOUDINARY_API_KEY || FALLBACK_CLOUDINARY.CLOUDINARY_API_KEY;
  const apiSecret =
    process.env.CLOUDINARY_API_SECRET || FALLBACK_CLOUDINARY.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) return null;

  return { cloudName, apiKey, apiSecret };
}
