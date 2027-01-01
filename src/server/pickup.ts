import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { headers } from "next/headers";
import { authSecret } from "@/lib/auth-secret";
import { prisma } from "@/server/db";
import { ApiError } from "@/server/http";

type PickupPayload = {
  b: string;
  n: string;
  e: number;
};

export type PickupPassView = {
  bookingId: string;
  token: string;
  pickupUrl: string;
  vehicleName: string;
  plateNumber: string;
  startTime: Date;
  endTime: Date;
  used: boolean;
  ready: boolean;
  reason: string | null;
};

function money(value: number) {
  return Math.round(value * 100) / 100;
}

function encodePayload(payload: PickupPayload) {
  return Buffer.from(JSON.stringify(payload)).toString("base64url");
}

function signPayload(payload: string) {
  return createHmac("sha256", authSecret()).update(payload).digest("base64url");
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createPickupToken(bookingId: string, nonce: string, expiresAt: Date) {
  const payload = encodePayload({
    b: bookingId,
    n: nonce,
    e: Math.floor(expiresAt.getTime() / 1000),
  });
  return `${payload}.${signPayload(payload)}`;
}

export function readPickupToken(token: string): PickupPayload {
  const value = token.trim();
  const split = value.lastIndexOf(".");
  if (split <= 0) throw new ApiError("This pickup code is invalid.", 400);

  const payload = value.slice(0, split);
  const signature = value.slice(split + 1);
  if (!safeEqual(signature, signPayload(payload))) {
    throw new ApiError("This pickup code is invalid.", 400);
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as PickupPayload;
    if (!parsed?.b || !parsed?.n || !parsed?.e) {
      throw new Error("bad payload");
    }
    return parsed;
  } catch {
    throw new ApiError("This pickup code is invalid.", 400);
  }
}

export function tokenFromScan(raw: string) {
  const value = raw.trim();
  if (!value) return "";

  try {
    const url = new URL(value);
    const fromQuery = url.searchParams.get("t");
    if (fromQuery) return fromQuery;
    const match = url.pathname.match(/\/pickup\/([^/]+)/);
    if (match?.[1]) return decodeURIComponent(match[1]);
  } catch {
    // The scanner may return the raw token.
  }

  return value;
}

export async function currentAppBase() {
  const headerList = await headers();
  const forwardedHost = headerList.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || headerList.get("host")?.trim();
  if (host) {
    const forwardedProto = headerList.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const proto =
      forwardedProto ||
      (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
    return `${proto}://${host}`.replace(/\/$/, "");
  }

  const configured = (process.env.NEXTAUTH_URL || "").replace(/\/$/, "");
  if (configured) return configured;
  return "http://localhost:3002";
}

async function loadPickupBooking(bookingId: string) {
  return prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      vehicle: true,
      contract: true,
      invoice: true,
    },
  });
}

function pickupBlockReason(booking: NonNullable<Awaited<ReturnType<typeof loadPickupBooking>>>) {
  if (booking.status === 2) return "This booking was cancelled.";
  if (booking.status === 3) return "This rental is already completed.";
  if (booking.pickupUsedAt || booking.status === 1) return "This pickup code was already used.";
  if (booking.contract?.status !== "signed") {
    return "The rental contract must be signed before pickup.";
  }
  if (!booking.invoice || money(booking.invoice.totalAed - booking.invoice.paidAed) > 0) {
    return "The invoice must be paid before pickup.";
  }
  if (booking.endTime.getTime() < Date.now()) {
    return "This pickup window has ended.";
  }
  return null;
}

export async function issuePickupPass(bookingId: string, actorId: string) {
  const actor = await prisma.user.findUnique({
    where: { id: actorId },
    include: { roles: { include: { role: true } } },
  });
  if (!actor) throw new ApiError("Forbidden", 403);

  const booking = await loadPickupBooking(bookingId);
  if (!booking) throw new ApiError("Booking not found", 404);

  const admin = actor.roles.some((link) => link.role.name === "Admin");
  if (!admin && booking.renterId !== actorId) throw new ApiError("Forbidden", 403);

  const reason = pickupBlockReason(booking);
  if (reason && booking.status !== 1 && !booking.pickupUsedAt) {
    return {
      booking,
      pass: null,
      reason,
    };
  }

  let nonce = booking.pickupNonce;
  if (!nonce && !reason) {
    nonce = randomBytes(16).toString("hex");
    await prisma.booking.update({
      where: { id: booking.id },
      data: { pickupNonce: nonce },
    });
  }

  const token = nonce ? createPickupToken(booking.id, nonce, booking.endTime) : "";
  const base = await currentAppBase();

  return {
    booking,
    reason,
    pass: token
      ? {
          bookingId: booking.id,
          token,
          pickupUrl: `${base}/pickup/${encodeURIComponent(token)}`,
          vehicleName: booking.vehicle.modelName,
          plateNumber: booking.vehicle.plateNumber,
          startTime: booking.startTime,
          endTime: booking.endTime,
          used: Boolean(booking.pickupUsedAt || booking.status === 1),
          ready: !reason,
          reason,
        }
      : null,
  };
}

export async function inspectPickupToken(token: string): Promise<PickupPassView> {
  const payload = readPickupToken(token);
  if (payload.e * 1000 < Date.now()) {
    throw new ApiError("This pickup code has expired.", 400);
  }

  const booking = await loadPickupBooking(payload.b);
  if (!booking || booking.pickupNonce !== payload.n) {
    throw new ApiError("This pickup code is invalid.", 400);
  }

  const reason = pickupBlockReason(booking);
  const base = await currentAppBase();

  return {
    bookingId: booking.id,
    token,
    pickupUrl: `${base}/pickup/${encodeURIComponent(token)}`,
    vehicleName: booking.vehicle.modelName,
    plateNumber: booking.vehicle.plateNumber,
    startTime: booking.startTime,
    endTime: booking.endTime,
    used: Boolean(booking.pickupUsedAt || booking.status === 1),
    ready: !reason,
    reason,
  };
}

export async function confirmPickup(
  rawToken: string,
  actorId: string,
  expectedBookingId?: string
) {
  const actor = await prisma.user.findUnique({
    where: { id: actorId },
    include: { roles: { include: { role: true } } },
  });
  if (!actor?.roles.some((link) => link.role.name === "Admin")) {
    throw new ApiError("Only staff can confirm pickup.", 403);
  }

  const token = tokenFromScan(rawToken);
  const payload = readPickupToken(token);
  if (payload.e * 1000 < Date.now()) {
    throw new ApiError("This pickup code has expired.", 400);
  }

  const booking = await loadPickupBooking(payload.b);
  if (!booking || booking.pickupNonce !== payload.n) {
    throw new ApiError("This pickup code is invalid.", 400);
  }

  if (expectedBookingId && expectedBookingId !== booking.id) {
    throw new ApiError("This QR code belongs to a different booking.", 400);
  }

  const reason = pickupBlockReason(booking);
  if (reason) throw new ApiError(reason, 400);

  await prisma.booking.update({
    where: { id: booking.id },
    data: {
      status: 1,
      pickupUsedAt: new Date(),
      pickupNonce: null,
    },
  });

  return {
    bookingId: booking.id,
    vehicleName: booking.vehicle.modelName,
    plateNumber: booking.vehicle.plateNumber,
  };
}
