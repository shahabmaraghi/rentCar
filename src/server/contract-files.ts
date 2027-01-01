import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { v2 as cloudinary } from "cloudinary";
import { ApiError } from "@/server/http";
import { cloudinaryCredentials } from "@/server/production-env";

/**
 * Signed contracts. Vercel's app folder is read-only, so they are kept as
 * private Cloudinary files there, and in storage/contracts everywhere else.
 */

function checkedId(bookingId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(bookingId)) throw new ApiError("Invalid booking.", 400);
  return bookingId;
}

function localFile(bookingId: string) {
  return path.join(process.cwd(), "storage", "contracts", `${checkedId(bookingId)}-signed.pdf`);
}

function remoteId(bookingId: string) {
  return `renta/contracts/${checkedId(bookingId)}-signed.pdf`;
}

function cloudinaryClient() {
  const credentials = cloudinaryCredentials();
  if (!credentials) throw new Error("Cloudinary credentials are missing.");
  cloudinary.config({
    cloud_name: credentials.cloudName,
    api_key: credentials.apiKey,
    api_secret: credentials.apiSecret,
    secure: true,
  });
  return cloudinary;
}

export async function saveSignedContract(bookingId: string, bytes: Uint8Array) {
  if (!process.env.VERCEL) {
    const file = localFile(bookingId);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, bytes);
    return;
  }

  const client = cloudinaryClient();
  const publicId = remoteId(bookingId);
  await new Promise<void>((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      { resource_type: "raw", type: "authenticated", public_id: publicId, overwrite: true, invalidate: true },
      (error, result) => (result ? resolve() : reject(error ?? new Error("The contract upload failed.")))
    );
    stream.end(Buffer.from(bytes));
  });
}

export async function readSignedContract(bookingId: string): Promise<Uint8Array> {
  if (!process.env.VERCEL) return readFile(localFile(bookingId));

  const url = cloudinaryClient().utils.private_download_url(remoteId(bookingId), "", {
    resource_type: "raw",
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 120,
  });
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`The signed contract could not be loaded (HTTP ${response.status}).`);
  return new Uint8Array(await response.arrayBuffer());
}
