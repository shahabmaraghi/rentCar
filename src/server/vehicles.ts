import { randomUUID } from "crypto";
import type { Prisma, Vehicle } from "@prisma/client";
import { prisma } from "@/server/db";
import { haversineKm, parseCoordinates } from "@/server/geo";
import { ApiError } from "@/server/http";
import { deleteStoredImage, imagePublicUrl, saveVehicleImage } from "@/server/images";

type VehicleWithOwner = Prisma.VehicleGetPayload<{ include: { owner: true } }>;

export type VehicleInput = {
  modelName: string;
  type: number;
  color: string;
  plateNumber: string;
  description: string;
  ownerId: string;
  dailyRateAed: number;
  depositAed: number;
  includedKmPerDay: number;
  extraKmRateAed: number;
  lateFeePerHourAed: number;
  fuelUnitPriceAed: number;
  vehicleImageFile: File | null;
};

function moneyOr(value: number, fallback: number) {
  return Number.isFinite(value) ? value : fallback;
}

function toVehicle(vehicle: Vehicle, imageUrl: string | null = null) {
  return {
    id: vehicle.id,
    modelName: vehicle.modelName,
    type: vehicle.type,
    color: vehicle.color,
    plateNumber: vehicle.plateNumber,
    description: vehicle.description,
    ownerId: vehicle.ownerId,
    createdAt: vehicle.createdAt,
    dailyRateAed: vehicle.dailyRateAed,
    depositAed: vehicle.depositAed,
    includedKmPerDay: vehicle.includedKmPerDay,
    extraKmRateAed: vehicle.extraKmRateAed,
    lateFeePerHourAed: vehicle.lateFeePerHourAed,
    fuelUnitPriceAed: vehicle.fuelUnitPriceAed,
    imagePreSignedUrl: imageUrl,
    vehicleBookingRecords: [],
  };
}

async function firstImageUrl(vehicleId: string) {
  const image = await prisma.vehicleImage.findFirst({
    where: { vehicleId },
    orderBy: { id: "asc" },
  });

  return imagePublicUrl(image);
}

export async function listVehicles(params: {
  pageNumber: number;
  pageSize: number;
  type?: number;
  modelName?: string;
  latitude?: number;
  longitude?: number;
  maxDistanceKm?: number;
}) {
  const where: Prisma.VehicleWhereInput = {};

  if (params.type !== undefined) where.type = params.type;

  const matched = await prisma.vehicle.findMany({
    where,
    include: { owner: true },
    orderBy: { createdAt: "asc" },
  });
  const needle = params.modelName?.trim().toLowerCase();
  const vehicles = needle
    ? matched.filter((vehicle) =>
        vehicle.modelName.toLowerCase().includes(needle)
      )
    : matched;

  let ordered: VehicleWithOwner[] = vehicles;

  if (params.latitude !== undefined && params.longitude !== undefined) {
    const ranked = vehicles
      .map((vehicle) => {
        const coords = parseCoordinates(vehicle.owner.businessCoordinatesString);
        if (!coords) return null;

        return {
          vehicle,
          distance: haversineKm(
            params.latitude!,
            params.longitude!,
            coords.lat,
            coords.lng
          ),
        };
      })
      .filter((item): item is { vehicle: VehicleWithOwner; distance: number } =>
        Boolean(item)
      )
      .filter((item) =>
        params.maxDistanceKm === undefined
          ? true
          : item.distance <= params.maxDistanceKm
      )
      .sort((a, b) => a.distance - b.distance);

    ordered = ranked.map((item) => item.vehicle);
  }

  const start = (params.pageNumber - 1) * params.pageSize;
  const page = ordered.slice(start, start + params.pageSize);
  const data = await Promise.all(
    page.map(async (vehicle) => ({
      ...toVehicle(vehicle, await firstImageUrl(vehicle.id)),
      businessCoordinates: vehicle.owner.businessCoordinatesString || null,
    }))
  );

  return { data, totalCount: ordered.length };
}

export async function getVehicleById(id: string) {
  const vehicle = await prisma.vehicle.findUnique({ where: { id } });

  if (!vehicle) return null;

  return toVehicle(vehicle, await firstImageUrl(vehicle.id));
}

export async function getVehiclesByUserId(userId: string) {
  const vehicles = await prisma.vehicle.findMany({
    where: { ownerId: userId },
    orderBy: { createdAt: "desc" },
  });

  return Promise.all(
    vehicles.map(async (vehicle) =>
      toVehicle(vehicle, await firstImageUrl(vehicle.id))
    )
  );
}

export async function createVehicle(actorId: string, input: VehicleInput) {
  const vehicle = await prisma.vehicle.create({
    data: {
      id: randomUUID(),
      modelName: input.modelName,
      type: Number.isFinite(input.type) ? input.type : 0,
      color: input.color,
      plateNumber: input.plateNumber,
      description: input.description ?? "",
      dailyRateAed: moneyOr(input.dailyRateAed, 180),
      depositAed: moneyOr(input.depositAed, 1000),
      includedKmPerDay: moneyOr(input.includedKmPerDay, 250),
      extraKmRateAed: moneyOr(input.extraKmRateAed, 2),
      lateFeePerHourAed: moneyOr(input.lateFeePerHourAed, 50),
      fuelUnitPriceAed: moneyOr(input.fuelUnitPriceAed, 20),
      ownerId: actorId,
    },
  });

  if (input.vehicleImageFile) {
    const stored = await saveVehicleImage(vehicle.id, input.vehicleImageFile);
    await prisma.vehicleImage.create({
      data: { id: randomUUID(), vehicleId: vehicle.id, ...stored },
    });
  }

  return toVehicle(vehicle, await firstImageUrl(vehicle.id));
}

export async function updateVehicle(
  id: string,
  actorId: string,
  input: VehicleInput
) {
  const existing = await prisma.vehicle.findUnique({ where: { id } });

  if (!existing) throw new ApiError("Vehicle not found", 404);
  if (actorId !== existing.ownerId) throw new ApiError("Forbidden", 403);

  if (input.vehicleImageFile) {
    const images = await prisma.vehicleImage.findMany({ where: { vehicleId: id } });

    for (const image of images) {
      await deleteStoredImage(image.s3BucketName, image.s3ObjectKey);
      await prisma.vehicleImage.delete({ where: { id: image.id } });
    }

    const stored = await saveVehicleImage(id, input.vehicleImageFile);
    await prisma.vehicleImage.create({
      data: { id: randomUUID(), vehicleId: id, ...stored },
    });
  }

  const vehicle = await prisma.vehicle.update({
    where: { id },
    data: {
      modelName: input.modelName || existing.modelName,
      type: Number.isFinite(input.type) ? input.type : existing.type,
      color: input.color || existing.color,
      plateNumber: input.plateNumber || existing.plateNumber,
      description: input.description || existing.description,
      dailyRateAed: moneyOr(input.dailyRateAed, existing.dailyRateAed),
      depositAed: moneyOr(input.depositAed, existing.depositAed),
      includedKmPerDay: moneyOr(input.includedKmPerDay, existing.includedKmPerDay),
      extraKmRateAed: moneyOr(input.extraKmRateAed, existing.extraKmRateAed),
      lateFeePerHourAed: moneyOr(input.lateFeePerHourAed, existing.lateFeePerHourAed),
      fuelUnitPriceAed: moneyOr(input.fuelUnitPriceAed, existing.fuelUnitPriceAed),
    },
  });

  return toVehicle(vehicle, await firstImageUrl(vehicle.id));
}

export async function deleteVehicle(id: string, actorId: string) {
  const vehicle = await prisma.vehicle.findUnique({ where: { id } });

  if (!vehicle) throw new ApiError("Vehicle not found", 404);
  if (actorId !== vehicle.ownerId) throw new ApiError("Forbidden", 403);

  const images = await prisma.vehicleImage.findMany({ where: { vehicleId: id } });
  const s3Results = [];

  for (const image of images) {
    const result = await deleteStoredImage(image.s3BucketName, image.s3ObjectKey);
    s3Results.push({
      imageId: image.id,
      bucket: image.s3BucketName,
      key: image.s3ObjectKey,
      ...result,
    });
    await prisma.vehicleImage.delete({ where: { id: image.id } });
  }

  await prisma.booking.deleteMany({ where: { vehicleId: id } });
  await prisma.vehicle.delete({ where: { id } });

  return { message: "Vehicle deleted", s3Results };
}

export async function readVehicleForm(req: Request): Promise<VehicleInput> {
  const form = await req.formData();
  const read = (key: string) => {
    const value =
      form.get(key) ?? form.get(key.charAt(0).toUpperCase() + key.slice(1));
    return typeof value === "string" ? value : "";
  };
  const fileValue =
    form.get("vehicleImageFile") ?? form.get("VehicleImageFile");
  const typeValue = read("type");
  const type = typeValue === "" ? 0 : Number(typeValue);
  const numberOr = (key: string, fallback: number) => {
    const raw = read(key);
    if (raw === "") return fallback;
    const value = Number(raw);
    return Number.isFinite(value) ? value : fallback;
  };

  return {
    modelName: read("modelName"),
    type: Number.isFinite(type) ? type : 0,
    color: read("color"),
    plateNumber: read("plateNumber"),
    description: read("description"),
    ownerId: read("ownerId"),
    dailyRateAed: numberOr("dailyRateAed", 180),
    depositAed: numberOr("depositAed", 1000),
    includedKmPerDay: numberOr("includedKmPerDay", 250),
    extraKmRateAed: numberOr("extraKmRateAed", 2),
    lateFeePerHourAed: numberOr("lateFeePerHourAed", 50),
    fuelUnitPriceAed: numberOr("fuelUnitPriceAed", 20),
    vehicleImageFile:
      fileValue instanceof File && fileValue.size > 0 ? fileValue : null,
  };
}
