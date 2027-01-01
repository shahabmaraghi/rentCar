import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { ApiError } from "@/server/http";
import { saveSignedContract } from "@/server/contract-files";
import {
  appBase,
  deleteSignerProcess,
  downloadSignedPdf,
  signingAccessToken,
} from "@/server/uaepass";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const status = (url.searchParams.get("status") || "").toLowerCase();
  const processId = url.searchParams.get("signer_process_id") || "";
  const contract = processId
    ? await prisma.rentalContract.findFirst({ where: { signerProcessId: processId } })
    : null;

  const base = appBase(request);
  const contractPage = (bookingId: string, notice: string) =>
    NextResponse.redirect(`${base}/rentals/booking/${bookingId}/contract?notice=${notice}`);

  if (!contract) {
    return NextResponse.redirect(`${base}/dashboard/bookings`);
  }
  if (contract.status === "signed") {
    return NextResponse.redirect(`${base}/rentals/booking/${contract.bookingId}/pay`);
  }

  const cancelled = status === "canceled" || status === "cancelled";
  if (cancelled || status === "failed" || status === "failed_documents") {
    await prisma.rentalContract.update({
      where: { id: contract.id },
      data: {
        status: cancelled ? "canceled" : "failed",
        failureReason: cancelled ? "User cancelled the signing process." : "UAE PASS could not sign the contract.",
      },
    });
    return contractPage(contract.bookingId, cancelled ? "cancelled" : "failed");
  }

  if (status !== "finished" || !contract.documentUrl) {
    await prisma.rentalContract.update({
      where: { id: contract.id },
      data: { status: "failed", failureReason: "UAE PASS returned an unexpected signature status." },
    });
    return contractPage(contract.bookingId, "failed");
  }

  try {
    const token = contract.signingToken || (await signingAccessToken(request));
    let pdf: Uint8Array;
    try {
      pdf = await downloadSignedPdf(contract.documentUrl, token);
    } catch (error) {
      if (!(error instanceof ApiError) || !contract.signingToken) throw error;
      pdf = await downloadSignedPdf(contract.documentUrl, await signingAccessToken(request));
    }
    await saveSignedContract(contract.bookingId, pdf);
    await prisma.rentalContract.update({
      where: { id: contract.id },
      data: {
        status: "signed",
        signedAt: new Date(),
        signingToken: null,
        failureReason: null,
        documentId: contract.documentUrl.split("/").filter(Boolean).pop() || null,
      },
    });
    await deleteSignerProcess(processId, token);
    return NextResponse.redirect(`${base}/rentals/booking/${contract.bookingId}/pay`);
  } catch (error) {
    console.error("Could not store a signed contract", contract.bookingId, error);
    await prisma.rentalContract.update({
      where: { id: contract.id },
      data: { status: "failed", failureReason: "The signed contract could not be downloaded." },
    });
    return contractPage(contract.bookingId, "failed");
  }
}
