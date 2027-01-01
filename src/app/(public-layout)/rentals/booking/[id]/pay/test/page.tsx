import { notFound, redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { gatewayName } from "@/lib/payment-gateways";
import { formatAed } from "@/server/finance";
import { getAttemptForBooking, resultPath, simulationAllowed } from "@/server/payments/service";
import { completeTestPaymentAction } from "../actions";
import { loadRentalForPayment } from "../load-rental";
import { SubmitButton } from "../submit-button";

const OUTCOMES = [
  { value: "approve", label: "Approve payment", variant: "default" },
  { value: "decline", label: "Decline card", variant: "outline" },
  { value: "cancel", label: "Cancel and go back", variant: "ghost" },
] as const;

/** Stands in for a gateway's own payment page until that gateway has keys. */
export default async function TestPaymentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ attempt?: string }>;
}) {
  if (!simulationAllowed()) notFound();

  const { id } = await params;
  const { attempt: attemptId = "" } = await searchParams;
  const { isRenter } = await loadRentalForPayment(id, `/rentals/booking/${id}/pay`);
  if (!isRenter) redirect(`/rentals/booking/${id}/pay`);

  const attempt = await getAttemptForBooking(id, attemptId);
  if (!attempt?.simulated) notFound();
  if (attempt.status !== "pending") redirect(resultPath(id, attempt.id));

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <Card>
        <CardHeader>
          <p className="text-sm text-muted-foreground">Test payment page</p>
          <CardTitle>{gatewayName(attempt.gateway)}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5 text-sm">
          <p className="text-2xl font-semibold">
            {attempt.chargeCurrency === "AED"
              ? formatAed(attempt.chargeAmount)
              : `${attempt.chargeCurrency} ${attempt.chargeAmount.toFixed(2)}`}
          </p>
          <p className="text-muted-foreground">
            No money is taken here. Choose what the gateway should answer for invoice {attempt.invoice.number}.
          </p>
          <div className="space-y-2">
            {OUTCOMES.map((outcome) => (
              <form key={outcome.value} action={completeTestPaymentAction}>
                <input type="hidden" name="bookingId" value={id} />
                <input type="hidden" name="attemptId" value={attempt.id} />
                <input type="hidden" name="outcome" value={outcome.value} />
                <SubmitButton variant={outcome.variant} className="w-full" pendingLabel="Please wait...">
                  {outcome.label}
                </SubmitButton>
              </form>
            ))}
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
