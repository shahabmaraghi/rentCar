import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleAlert, CircleCheck, CircleX, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { gatewayName } from "@/lib/payment-gateways";
import { formatDateTime } from "@/lib/utils";
import { formatAed } from "@/server/finance";
import { refreshAttemptForBooking, resultPath } from "@/server/payments/service";
import { loadRentalForPayment } from "../load-rental";

const OUTCOMES = {
  succeeded: {
    icon: CircleCheck,
    color: "text-green-600 dark:text-green-400",
    title: "Payment successful",
    message: "Your booking is paid. Show the pickup QR code to staff when you collect the car.",
  },
  failed: {
    icon: CircleX,
    color: "text-red-600 dark:text-red-400",
    title: "Payment failed",
    message: "The payment did not go through. Your booking is still saved, so you can try again.",
  },
  cancelled: {
    icon: CircleAlert,
    color: "text-amber-600 dark:text-amber-400",
    title: "Payment cancelled",
    message: "You left the payment page before paying. Your booking is still saved.",
  },
  pending: {
    icon: Clock,
    color: "text-amber-600 dark:text-amber-400",
    title: "Waiting for confirmation",
    message: "The gateway has not confirmed this payment yet. Check again before you pay a second time.",
  },
} as const;

export default async function PaymentResultPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ attempt?: string }>;
}) {
  const { id } = await params;
  const { attempt: attemptId = "" } = await searchParams;
  const { booking } = await loadRentalForPayment(id, resultPath(id, encodeURIComponent(attemptId)));

  const attempt = await refreshAttemptForBooking(id, attemptId);
  if (!attempt) notFound();

  const status = attempt.status in OUTCOMES ? (attempt.status as keyof typeof OUTCOMES) : "pending";
  const outcome = OUTCOMES[status];
  const Icon = outcome.icon;
  const details = [
    { label: "Car", value: booking.vehicle.modelName },
    { label: "Invoice", value: attempt.invoice.number },
    { label: "Amount", value: formatAed(attempt.amountAed) },
    ...(attempt.chargeCurrency === "AED"
      ? []
      : [{ label: "Charged as", value: `${attempt.chargeCurrency} ${attempt.chargeAmount.toFixed(2)}` }]),
    { label: "Paid with", value: `${gatewayName(attempt.gateway)}${attempt.simulated ? " (test)" : ""}` },
    ...(attempt.transactionId ? [{ label: "Transaction ID", value: attempt.transactionId }] : []),
    { label: "Date", value: formatDateTime(attempt.completedAt ?? attempt.createdAt) },
  ];

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <Card>
        <CardContent className="space-y-6">
          <div className="text-center">
            <Icon aria-hidden className={`mx-auto size-14 ${outcome.color}`} />
            <h1 className="mt-4 text-2xl font-semibold tracking-tight">{outcome.title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{outcome.message}</p>
            {attempt.failureReason ? <p className="mt-2 text-sm font-medium">{attempt.failureReason}</p> : null}
          </div>
          <dl className="space-y-2 border-t pt-4 text-sm">
            {details.map((detail) => (
              <div key={detail.label} className="flex justify-between gap-4">
                <dt className="shrink-0 text-muted-foreground">{detail.label}</dt>
                <dd className="break-all text-right font-medium">{detail.value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-2">
            {status === "succeeded" ? (
              <>
                <Button asChild>
                  <Link href={`/rentals/booking/${id}`}>Show the pickup QR code</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href={`/dashboard/finance/invoices/${attempt.invoice.id}`}>View the invoice</Link>
                </Button>
              </>
            ) : (
              <>
                <Button asChild>
                  {status === "pending" ? (
                    <a href={resultPath(id, attempt.id)}>Check again</a>
                  ) : (
                    <Link href={`/rentals/booking/${id}/pay`}>Try again</Link>
                  )}
                </Button>
                <Button asChild variant="outline">
                  <Link href="/dashboard/bookings">My rentals</Link>
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
