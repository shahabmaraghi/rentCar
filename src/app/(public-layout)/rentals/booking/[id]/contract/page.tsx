import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { ApiError } from "@/server/http";
import { formatAed, statusLabel } from "@/server/finance";
import { UAE_PASS_INELIGIBLE, getRentalForActor } from "@/server/uaepass";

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
  if (!session?.user.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/rentals/booking/${id}/contract`)}`);
  }

  let rental: Awaited<ReturnType<typeof getRentalForActor>>;
  try {
    rental = await getRentalForActor(id, session.user.id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    redirect("/dashboard/bookings");
  }

  const { booking } = rental;
  const isRenter = booking.renterId === session.user.id;
  const signed = booking.contract?.status === "signed";
  const invoice = booking.invoice;
  const message = notice ? notices[notice] : undefined;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Rental contract</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign this agreement with UAE PASS before payment.
        </p>
      </div>
      {message ? (
        <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          {message}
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
          <div className="flex flex-wrap gap-3 pt-2">
            {signed ? (
              <Button asChild>
                <Link href={`/rentals/booking/${id}/pay`}>Continue to payment</Link>
              </Button>
            ) : isRenter ? (
              <Button asChild className="bg-black text-white hover:bg-neutral-800">
                <a href={`/api/uaepass/sign?bookingId=${id}`}>Sign with UAE PASS</a>
              </Button>
            ) : (
              <p className="text-muted-foreground">Waiting for the renter to sign.</p>
            )}
            {booking.contract ? (
              <Button variant="outline" asChild>
                <a href={`/api/uaepass/contracts/${id}`} target="_blank" rel="noopener noreferrer">
                  View contract
                </a>
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
