import { randomUUID } from "crypto";
import { prisma } from "@/server/db";
import { ApiError } from "@/server/http";
import { deleteStoredImage } from "@/server/images";

export async function addRole(name?: string) {
  const roleName = name?.trim();

  if (!roleName) throw new ApiError("Role name is required.", 400);

  const existing = await prisma.role.findUnique({ where: { name: roleName } });

  if (existing) throw new ApiError("Role already exists", 400);

  await prisma.role.create({
    data: {
      id: randomUUID(),
      name: roleName,
      normalizedName: roleName.toUpperCase(),
    },
  });

  return { message: "Role created" };
}

export async function addRoleToUser(roleName?: string, userId?: string) {
  if (!roleName || !userId) {
    throw new ApiError("Role and user id are required.", 400);
  }

  const [role, user] = await Promise.all([
    prisma.role.findUnique({ where: { name: roleName } }),
    prisma.user.findUnique({ where: { id: userId } }),
  ]);

  if (!user) throw new ApiError("User does not exist", 400);
  if (!role) throw new ApiError("Role does not exist", 400);

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId, roleId: role.id } },
    update: {},
    create: { userId, roleId: role.id },
  });

  return `User added as ${roleName} successfully`;
}

export async function listVehicleImages(vehicleId: string) {
  const images = await prisma.vehicleImage.findMany({
    where: { vehicleId },
    orderBy: { id: "asc" },
  });

  return images.map((image) => ({
    id: image.id,
    s3BucketName: image.s3BucketName,
    s3ObjectKey: image.s3ObjectKey,
    vehicleId: image.vehicleId,
  }));
}

export async function createVehicleImage(input: {
  s3BucketName?: string;
  s3ObjectKey?: string;
  vehicleId?: string;
}) {
  if (!input.s3BucketName || !input.s3ObjectKey || !input.vehicleId) {
    throw new ApiError("Image bucket, key, and vehicle id are required.", 400);
  }

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: input.vehicleId },
  });

  if (!vehicle) throw new ApiError("Vehicle not found", 404);

  const image = await prisma.vehicleImage.create({
    data: {
      id: randomUUID(),
      s3BucketName: input.s3BucketName,
      s3ObjectKey: input.s3ObjectKey,
      vehicleId: input.vehicleId,
    },
  });

  return {
    id: image.id,
    s3BucketName: image.s3BucketName,
    s3ObjectKey: image.s3ObjectKey,
    vehicleId: image.vehicleId,
  };
}

export async function deleteVehicleImage(id: string) {
  const image = await prisma.vehicleImage.findUnique({ where: { id } });

  if (!image) throw new ApiError("Image not found", 404);

  await deleteStoredImage(image.s3BucketName, image.s3ObjectKey);
  await prisma.vehicleImage.delete({ where: { id } });
}
