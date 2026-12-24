import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { cloudinaryCredentials } from "@/server/production-env";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

const MAX_BYTES = 5 * 1024 * 1024;

function extensionFor(file: File) {
  const fromName = file.name.split(".").pop()?.toLowerCase();
  if (fromName && /^[a-z0-9]+$/.test(fromName)) return fromName;

  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  if (file.type === "image/gif") return "gif";
  if (file.type === "image/svg+xml") return "svg";
  return "jpg";
}

function hasCloudinary() {
  return Boolean(cloudinaryCredentials());
}

function cloudinaryClient() {
  const credentials = cloudinaryCredentials();
  if (!credentials) {
    throw new Error("Cloudinary credentials are missing.");
  }

  cloudinary.config({
    cloud_name: credentials.cloudName,
    api_key: credentials.apiKey,
    api_secret: credentials.apiSecret,
    secure: true,
  });

  return cloudinary;
}

export async function saveCmsImage(file: File) {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Upload a JPG, PNG, WEBP, GIF, or SVG image.");
  }

  if (file.size > MAX_BYTES) {
    throw new Error("Image must be 5MB or smaller.");
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = extensionFor(file);
  const baseName =
    file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_") ||
    "image";

  if (hasCloudinary()) {
    const uploaded = await new Promise<UploadApiResponse>((resolve, reject) => {
      const stream = cloudinaryClient().uploader.upload_stream(
        {
          folder: "renta/cms",
          public_id: `${baseName}-${Date.now()}`,
          resource_type: "image",
        },
        (error, result) => {
          if (error || !result) {
            reject(error ?? new Error("Cloudinary upload failed"));
            return;
          }
          resolve(result);
        }
      );

      stream.end(bytes);
    });

    return uploaded.secure_url;
  }

  const fileName = `${baseName}-${randomUUID()}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads", "cms");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, fileName), bytes);

  return `/uploads/cms/${fileName}`;
}
