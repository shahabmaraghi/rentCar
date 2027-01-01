import { randomUUID } from "crypto";
import { prisma } from "@/server/db";
import { ApiError } from "@/server/http";
import { signToken } from "@/server/jwt";
import { toUser } from "@/server/mappers";
import { hashPassword, verifyPassword } from "@/server/passwords";

const ACTIVE_BOOKING_EXCLUDED = [2, 3];

export async function getAdminUser() {
  const admin = await prisma.user.findFirst({
    where: { roles: { some: { role: { name: "Admin" } } } },
    orderBy: { email: "asc" },
  });

  if (!admin) {
    throw new ApiError("Admin account is missing.", 500);
  }

  return admin;
}

function normalize(value: string) {
  return value.trim().toUpperCase();
}

async function rolesFor(userId: string) {
  const links = await prisma.userRole.findMany({
    where: { userId },
    include: { role: true },
  });

  return links.map((link) => link.role.name);
}

export async function registerUser(input: {
  email?: string;
  firstName?: string;
  lastName?: string;
  password?: string;
}) {
  const email = input.email?.trim();
  const password = input.password ?? "";

  if (!email || !password || !input.firstName || !input.lastName) {
    throw new ApiError("Email, name, and password are required.", 400);
  }

  const existing = await prisma.user.findUnique({
    where: { normalizedEmail: normalize(email) },
  });

  if (existing) {
    throw new ApiError("Email is already registered.", 400);
  }

  const userRole = await prisma.role.findUnique({ where: { name: "User" } });

  if (!userRole) {
    throw new ApiError("Default role is missing. Run the database seed.", 500);
  }

  const user = await prisma.user.create({
    data: {
      id: randomUUID(),
      email,
      normalizedEmail: normalize(email),
      userName: email,
      normalizedUserName: normalize(email),
      firstName: input.firstName,
      lastName: input.lastName,
      passwordHash: await hashPassword(password),
      securityStamp: randomUUID(),
      concurrencyStamp: randomUUID(),
      roles: { create: { roleId: userRole.id } },
    },
  });

  return { message: "User registered successfully", id: user.id };
}

export async function loginUser(input: { email?: string; password?: string }) {
  const email = input.email?.trim();

  if (!email || !input.password) {
    throw new ApiError("Email and password are required.", 400);
  }

  const user = await prisma.user.findUnique({
    where: { normalizedEmail: normalize(email) },
  });

  if (!user || !user.passwordHash) {
    throw new ApiError("User does not exist.", 400);
  }

  const matches = await verifyPassword(input.password, user.passwordHash);

  if (!matches) {
    throw new ApiError("Incorrect password.", 400);
  }

  const roles = await rolesFor(user.id);
  const token = signToken({
    id: user.id,
    email: user.email ?? email,
    roles,
  });

  return {
    message: "Login successful",
    token,
    email: user.email,
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    businessName: user.businessName,
    phoneNumber: user.phoneNumber,
    roles,
  };
}

export async function listUsers() {
  const users = await prisma.user.findMany({ orderBy: { email: "asc" } });

  return Promise.all(
    users.map(async (user) => ({
      user: toUser(user),
      roles: await rolesFor(user.id),
    }))
  );
}

export async function getUserById(id: string) {
  const user = await prisma.user.findUnique({ where: { id } });

  if (!user) return null;

  return toUser(user);
}

export async function getUserStats(userId: string) {
  const admin = await prisma.userRole.findFirst({
    where: { userId, role: { name: { in: ["Admin", "SuperAdmin"] } } },
  });
  const bookingWhere = admin ? { userId } : { renterId: userId };
  const [totalVehicles, totalBookings, totalCompletedBookings, totalActiveBookings] =
    await Promise.all([
      prisma.vehicle.count({ where: { ownerId: userId } }),
      prisma.booking.count({ where: bookingWhere }),
      prisma.booking.count({ where: { ...bookingWhere, status: 3 } }),
      prisma.booking.count({
        where: { ...bookingWhere, status: { notIn: ACTIVE_BOOKING_EXCLUDED } },
      }),
    ]);

  return {
    totalVehicles,
    totalBookings,
    totalCompletedBookings,
    totalActiveBookings,
  };
}

export async function updateProfile(
  id: string,
  actorId: string,
  input: { firstName?: string; lastName?: string; phoneNumber?: string }
) {
  if (actorId !== id) {
    throw new ApiError("Forbidden", 403);
  }

  const firstName = input.firstName?.trim() ?? "";
  const lastName = input.lastName?.trim() ?? "";
  const phoneNumber = input.phoneNumber?.trim() ?? "";

  if (firstName.length < 2 || lastName.length < 2) {
    throw new ApiError("First and last name are required.", 400);
  }

  if (phoneNumber && (phoneNumber.length < 10 || phoneNumber.length > 20)) {
    throw new ApiError("Enter a valid phone number.", 400);
  }

  const user = await prisma.user.findUnique({ where: { id } });

  if (!user) throw new ApiError("User not found", 404);

  await prisma.user.update({
    where: { id },
    data: { firstName, lastName, phoneNumber },
  });

  return getUserById(id);
}

export async function updateBusinessCoordinates(
  id: string,
  businessCoordinates: string
) {
  const user = await prisma.user.findUnique({ where: { id } });

  if (!user) throw new ApiError("User not found", 404);

  await prisma.user.update({
    where: { id },
    data: { businessCoordinatesString: businessCoordinates },
  });
}

export async function updatePassword(
  id: string,
  actorId: string,
  currentPassword: string,
  newPassword: string
) {
  if (currentPassword === newPassword) {
    throw new ApiError(
      "New password must be different from the current password.",
      400
    );
  }

  if (actorId !== id) {
    throw new ApiError("Forbidden", 403);
  }

  const user = await prisma.user.findUnique({ where: { id } });

  if (!user || !user.passwordHash) {
    throw new ApiError("User not found", 404);
  }

  const matches = await verifyPassword(currentPassword, user.passwordHash);

  if (!matches) {
    throw new ApiError("Current password is incorrect.", 400, {
      message: "Current password is incorrect.",
    });
  }

  await prisma.user.update({
    where: { id },
    data: {
      passwordHash: await hashPassword(newPassword),
      securityStamp: randomUUID(),
    },
  });
}
