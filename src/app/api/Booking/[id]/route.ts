import { NextResponse } from "next/server";
import {
  deleteBooking,
  getBookingById,
  updateBooking,
  updateBookingStatus,
} from "@/server/bookings";
import { noContent, requireUser, toErrorResponse } from "@/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireUser(req);
    const { id } = await context.params;
    const booking = await getBookingById(id);

    if (!booking) return new NextResponse(null, { status: 404 });
    if (!actor.roles.includes("Admin") && booking.renterId !== actor.id) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    return NextResponse.json(booking);
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireUser(req, ["Admin"]);
    const { id } = await context.params;
    return NextResponse.json(await updateBooking(id, await req.json()));
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireUser(req, ["User"]);
    const { id } = await context.params;
    const status = await req.json();
    await updateBookingStatus(id, Number(status), actor);
    return noContent();
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireUser(req, ["Admin"]);
    const { id } = await context.params;
    await deleteBooking(id);
    return noContent();
  } catch (error) {
    return toErrorResponse(error);
  }
}
