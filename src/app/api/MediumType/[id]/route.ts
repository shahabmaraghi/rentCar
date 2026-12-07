import { NextResponse } from "next/server";
import { noContent, requireUser, toErrorResponse } from "@/server/http";
import {
  deleteMediumType,
  getMediumTypeById,
  updateMediumType,
} from "@/server/subscriptions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireUser(req, ["Admin"]);
    const { id } = await context.params;
    const mediumType = await getMediumTypeById(Number(id));

    if (!mediumType) return new NextResponse(null, { status: 404 });

    return NextResponse.json(mediumType);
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
    const body = await req.json();
    await updateMediumType(Number(id), body.name ?? body.Name);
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
    await deleteMediumType(Number(id));
    return noContent();
  } catch (error) {
    return toErrorResponse(error);
  }
}
