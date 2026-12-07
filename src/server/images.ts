import { unlink } from "fs/promises";
import path from "path";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";

const CLOUDINARY_BUCKET = "cloudinary";

function cloudinaryClient() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary credentials are missing.");
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return cloudinary;
}

export function imagePublicUrl(image?: {
  s3BucketName: string;
  s3ObjectKey: string;
} | null) {
  if (!image?.s3ObjectKey) return null;

  if (image.s3BucketName === CLOUDINARY_BUCKET) {
    return cloudinaryClient().url(image.s3ObjectKey, {
      secure: true,
      analytics: false,
    });
  }

  if (image.s3BucketName === "local") {
    return `/${image.s3ObjectKey.replace(/^\/+/, "")}`;
  }

  return `https://${image.s3BucketName}.s3.ap-southeast-1.amazonaws.com/${image.s3ObjectKey}`;
}

export async function saveVehicleImage(vehicleId: string, file: File) {
  const client = cloudinaryClient();
  const bytes = Buffer.from(await file.arrayBuffer());
  const baseName =
    file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_") ||
    "image";

  const uploaded = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder: `renta/vehicles/${vehicleId}`,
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

  return {
    s3BucketName: CLOUDINARY_BUCKET,
    s3ObjectKey: uploaded.public_id,
  };
}

export async function deleteStoredImage(bucket: string, key: string) {
  if (bucket === CLOUDINARY_BUCKET) {
    try {
      const result = await cloudinaryClient().uploader.destroy(key);
      return {
        success: result.result === "ok" || result.result === "not found",
        responseMessage: `Cloudinary ${result.result}`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to delete image",
        exceptionType: error instanceof Error ? error.name : "Error",
      };
    }
  }

  if (bucket !== "local") {
    return {
      success: true,
      responseMessage: "External object was not stored on this server",
    };
  }

  try {
    await unlink(path.join(process.cwd(), "public", key));
    return {
      success: true,
      httpStatusCode: 204,
      responseMessage: "Local file deleted",
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete file",
      exceptionType: error instanceof Error ? error.name : "Error",
    };
  }
}
