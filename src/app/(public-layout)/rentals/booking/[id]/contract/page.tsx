import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { ApiError } from "@/server/http";
import { formatAed, statusLabel } from "@/server/finance";
import { prisma } from "@/server/db";
import {
  UAE_PASS_INELIGIBLE,
  UAE_PASS_STAGING_NOTICE,
  getRentalForActor,
  isUaePassStaging,
} from "@/server/uaepass";
import { ContractActions } from "./contract-actions";

const notices: Record<string, string> = {
  ineligible: UAE_PASS_INELIGIBLE,
  cancelled: "User cancelled the signing process.",
  failed: "UAE PASS could not sign the contract. Try again.",
};

export default async function RentalContractPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { id } = await params;
  const { notice } = await searchParams;
  const session = await getServerSession(authOptions);
  const loggedIn = Boolean(session?.user.id);

  const booking = session?.user.id
    ? await loadAuthorizedBooking(id, session.user.id)
    : await prisma.booking.findUnique({
        where: { id },
        include: {
          vehicle: true,
          contract: true,
          invoice: true,
        },
      });

  if (!booking) notFound();

  const isRenter = loggedIn && booking.renterId === session?.user.id;
  const signed = booking.contract?.status === "signed";
  const invoice = booking.invoice;
  const message = notice ? notices[notice] : undefined;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Rental contract</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {isUaePassStaging()
            ? "Sign this agreement before payment. UAE PASS is on staging, so you can also sign and continue here."
            : "Sign this agreement with UAE PASS before payment."}
        </p>
      </div>
      {message ? (
        <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
          {message}
        </p>
      ) : null}
      {isUaePassStaging() ? (
        <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
          {UAE_PASS_STAGING_NOTICE}
        </p>
      ) : null}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle>{booking.vehicle.modelName}</CardTitle>
          <Badge variant="secondary">{statusLabel(booking.contract?.status ?? "draft")}</Badge>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>Renter {booking.bookerName}</p>
          <p>
            {formatDateTime(booking.startTime)} – {formatDateTime(booking.endTime)}
          </p>
          <p>
            {booking.vehicle.color} · {booking.vehicle.plateNumber}
          </p>
          {invoice ? (
            <>
              <p>Invoice {invoice.number}</p>
              <p>Total due {formatAed(invoice.totalAed)}</p>
              <p>
                <Link
                  href={`/dashboard/finance/invoices/${invoice.id}`}
                  className="text-primary hover:underline"
                >
                  Open the customer invoice
                </Link>
              </p>
            </>
          ) : null}
          {booking.contract?.failureReason && !signed ? (
            <p className="text-muted-foreground">{booking.contract.failureReason}</p>
          ) : null}
          <ContractActions
            bookingId={id}
            loggedIn={loggedIn}
            signed={signed}
            isRenter={Boolean(isRenter)}
            showContract
            allowDemoSign={isUaePassStaging()}
          />
        </CardContent>
      </Card>
    </main>
  );
}

async function loadAuthorizedBooking(id: string, userId: string) {
  try {
    const rental = await getRentalForActor(id, userId);
    return rental.booking;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    redirect("/dashboard/bookings");
  }
}
