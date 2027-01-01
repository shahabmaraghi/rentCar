import { randomUUID } from "crypto";
import type { Booking, Vehicle } from "@prisma/client";
import { prisma } from "@/server/db";
import { ApiError } from "@/server/http";
import { getAdminUser } from "@/server/users";
import { issueInvoiceForBooking, voidUnpaidInvoice } from "@/server/finance";

function toBooking(booking: Booking) {
  return {
    id: booking.id,
    startTime: booking.startTime,
    endTime: booking.endTime,
    bookerName: booking.bookerName,
    bookerEmail: booking.bookerEmail,
    bookerPhone: booking.bookerPhone,
    userId: booking.userId,
    renterId: booking.renterId,
    vehicleId: booking.vehicleId,
    status: booking.status,
    createdAt: booking.createdAt,
  };
}

function toBookingWithVehicle(
  booking: Booking & {
    vehicle: Vehicle;
    contract: { status: string; signedAt: Date | null } | null;
    invoice: {
      id: string;
      number: string;
      status: string;
      totalAed: number;
      paidAed: number;
    } | null;
  }
) {
  return {
    ...toBooking(booking),
    pickupUsedAt: booking.pickupUsedAt,
    invoiceId: booking.invoice?.id ?? null,
    invoiceNumber: booking.invoice?.number ?? null,
    vehicleDetails: {
      modelName: booking.vehicle.modelName,
      color: booking.vehicle.color,
      description: booking.vehicle.description,
      plateNumber: booking.vehicle.plateNumber,
    },
    contract: booking.contract,
    invoice: booking.invoice,
  };
}

export async function listBookings(pageNumber: number, pageSize: number) {
  const [totalCount, bookings] = await Promise.all([
    prisma.booking.count(),
    prisma.booking.findMany({
      orderBy: { createdAt: "desc" },
      skip: (pageNumber - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return { data: bookings.map(toBooking), totalCount };
}

export async function getBookingById(id: string) {
  const booking = await prisma.booking.findFirst({
    where: { id, status: { notIn: [2, 3] } },
  });

  return booking ? toBooking(booking) : null;
}

async function userIsAdmin(userId: string) {
  const link = await prisma.userRole.findFirst({
    where: { userId, role: { name: "Admin" } },
  });

  return Boolean(link);
}

export async function getBookingsByUserId(
  userId: string,
  pageNumber: number,
  pageSize: number
) {
  // Staff manage the whole fleet, so they see every booking.
  const where = (await userIsAdmin(userId)) ? {} : { renterId: userId };
  const [totalCount, bookings] = await Promise.all([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      include: {
        vehicle: true,
        contract: { select: { status: true, signedAt: true } },
        invoice: {
          select: {
            id: true,
            number: true,
            status: true,
            totalAed: true,
            paidAed: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (pageNumber - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return { data: bookings.map(toBookingWithVehicle), totalCount };
}

export async function createBooking(
  renterId: string,
  input: {
    startTime?: string;
    endTime?: string;
    bookerPhone?: string;
    vehicleId?: string;
  }
) {
  if (!input.startTime || !input.endTime || !input.vehicleId) {
    throw new ApiError("Booking details are incomplete.", 400);
  }

  const startTime = new Date(input.startTime);
  const endTime = new Date(input.endTime);

  if (!(endTime > startTime)) {
    throw new ApiError("The end time must be after the start time.", 400);
  }

  if (startTime.getTime() < Date.now() - 5 * 60 * 1000) {
    throw new ApiError("Pickup time cannot be in the past.", 400);
  }

  const [admin, renter, vehicle] = await Promise.all([
    getAdminUser(),
    prisma.user.findUnique({ where: { id: renterId } }),
    prisma.vehicle.findUnique({ where: { id: input.vehicleId } }),
  ]);

  if (!renter) throw new ApiError("Renter account not found", 400);
  if (!vehicle) throw new ApiError("Vehicle not found", 400);

  const overlap = await prisma.booking.findFirst({
    where: {
      vehicleId: input.vehicleId,
      status: { notIn: [2, 3] },
      startTime: { lt: endTime },
      endTime: { gt: startTime },
    },
    select: { id: true },
  });

  if (overlap) {
    throw new ApiError("This vehicle is already booked for those dates.", 409);
  }

  const phone = (input.bookerPhone || renter.phoneNumber || "").trim();

  if (phone.length < 10) {
    throw new ApiError("A phone number is required.", 400);
  }

  if (renter.phoneNumber !== phone) {
    await prisma.user.update({
      where: { id: renter.id },
      data: { phoneNumber: phone },
    });
  }

  const booking = await prisma.booking.create({
    data: {
      id: randomUUID(),
      startTime,
      endTime,
      bookerName: `${renter.firstName} ${renter.lastName}`.trim(),
      bookerEmail: renter.email ?? "",
      bookerPhone: phone,
      userId: admin.id,
      renterId: renter.id,
      vehicleId: input.vehicleId,
      status: 0,
    },
  });

  await issueInvoiceForBooking(booking.id);

  return toBooking(booking);
}

export async function updateBooking(
  id: string,
  input: {
    id?: string;
    startTime?: string;
    endTime?: string;
    bookerName?: string;
    bookerEmail?: string;
    bookerPhone?: string;
    userId?: string;
    vehicleId?: string;
    status?: number;
  }
) {
  if (input.id && input.id !== id) {
    throw new ApiError("Booking id does not match.", 400);
  }

  const existing = await prisma.booking.findUnique({ where: { id } });

  if (!existing) throw new ApiError("Booking not found", 404);

  if (input.status === 1 && existing.status !== 1) {
    throw new ApiError("Pickup must be confirmed by scanning the renter QR code.", 400);
  }

  const booking = await prisma.booking.update({
    where: { id },
    data: {
      startTime: input.startTime ? new Date(input.startTime) : existing.startTime,
      endTime: input.endTime ? new Date(input.endTime) : existing.endTime,
      bookerName: input.bookerName ?? existing.bookerName,
      bookerEmail: input.bookerEmail ?? existing.bookerEmail,
      bookerPhone: input.bookerPhone ?? existing.bookerPhone,
      userId: input.userId ?? existing.userId,
      vehicleId: input.vehicleId ?? existing.vehicleId,
      status: input.status ?? existing.status,
    },
  });

  return toBooking(booking);
}

export async function updateBookingStatus(
  id: string,
  status: number,
  actor?: { id: string; roles: string[] }
) {
  if (!Number.isInteger(status) || status < 0 || status > 3) {
    throw new ApiError("Invalid booking status.", 400);
  }

  const existing = await prisma.booking.findUnique({ where: { id } });

  if (!existing) throw new ApiError(`Booking with ID: ${id} not found`, 404);

  const actorIsAdmin = actor?.roles.includes("Admin");

  if (status === 1) {
    throw new ApiError("Pickup must be confirmed by scanning the renter QR code.", 400);
  }

  if (actor && !actorIsAdmin) {
    if (existing.renterId !== actor.id || status !== 2 || existing.status !== 0) {
      throw new ApiError("You can only cancel your own pending rental.", 403);
    }
  }

  await prisma.booking.update({ where: { id }, data: { status } });

  if (status === 2) {
    await voidUnpaidInvoice(id);
  }
}

export async function deleteBooking(id: string) {
  const existing = await prisma.booking.findUnique({ where: { id } });

  if (!existing) throw new ApiError(`Booking with ID: ${id} not found`, 404);

  await prisma.booking.delete({ where: { id } });
}
