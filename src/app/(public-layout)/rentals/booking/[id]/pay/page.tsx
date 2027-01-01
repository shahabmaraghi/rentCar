import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError } from "@/server/http";
import { formatAed } from "@/server/finance";
import { getRentalForActor } from "@/server/uaepass";
import { payRentalAction } from "./actions";

const notices: Record<string, string> = {
  blocked: "The rental contract must be signed with UAE PASS before payment.",
  failed: "Payment could not be recorded. Try again.",
};

export default async function RentalPaymentPage({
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
    redirect(`/login?callbackUrl=${encodeURIComponent(`/rentals/booking/${id}/pay`)}`);
  }

  let rental: Awaited<ReturnType<typeof getRentalForActor>>;
  try {
    rental = await getRentalForActor(id, session.user.id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    redirect("/dashboard/bookings");
  }

  const { booking } = rental;
  if (booking.contract?.status !== "signed") {
    redirect(`/rentals/booking/${id}/contract`);
  }

  const invoice = booking.invoice;
  if (!invoice) redirect(`/rentals/booking/${id}/contract`);

  const balance = Math.round((invoice.totalAed - invoice.paidAed) * 100) / 100;
  if (balance <= 0) redirect(`/rentals/booking/${id}`);

  const isRenter = booking.renterId === session.user.id;
  const message = notice ? notices[notice] : undefined;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Payment</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The rental contract is signed. Pay the balance to finish this booking.
        </p>
      </div>
      {message ? (
        <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          {message}
        </p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>{booking.vehicle.modelName}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p>Invoice {invoice.number}</p>
          <p>Invoice total {formatAed(invoice.totalAed)}</p>
          <p>Balance due {formatAed(balance)}</p>
          <p>
            <Link href={`/dashboard/finance/invoices/${invoice.id}`} className="text-primary hover:underline">
              Open the customer invoice
            </Link>
          </p>
          <p>
            <Link href={`/api/uaepass/contracts/${id}`} className="text-primary hover:underline">
              Download the signed contract
            </Link>
          </p>
          {isRenter ? (
            <form action={payRentalAction}>
              <input type="hidden" name="bookingId" value={id} />
              <input type="hidden" name="invoiceId" value={invoice.id} />
              <Button type="submit">Pay {formatAed(balance)}</Button>
            </form>
          ) : (
            <p className="text-muted-foreground">The renter can pay this balance from their account.</p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
