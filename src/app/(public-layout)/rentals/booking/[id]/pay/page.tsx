import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatAed, money } from "@/server/finance";
import {
  availableGateways,
  chargeFor,
  reconcilePendingAttempts,
  type AvailableGateway,
} from "@/server/payments/service";
import { startPaymentAction } from "./actions";
import { loadRentalForPayment } from "./load-rental";
import { SubmitButton } from "./submit-button";

const REGIONS = [
  { id: "uae", title: "UAE payment gateways" },
  { id: "international", title: "International" },
] as const;

export default async function RentalPaymentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { id } = await params;
  const { notice } = await searchParams;
  const payPath = `/rentals/booking/${id}/pay`;

  let { booking, isRenter } = await loadRentalForPayment(id, payPath);
  if (booking.contract?.status !== "signed" || !booking.invoice) {
    redirect(`/rentals/booking/${id}/contract`);
  }

  // Picks up a payment that finished after the renter closed the gateway page.
  await reconcilePendingAttempts(booking.invoice.id);
  ({ booking, isRenter } = await loadRentalForPayment(id, payPath));

  const invoice = booking.invoice;
  if (!invoice) redirect(`/rentals/booking/${id}/contract`);

  const balance = money(invoice.totalAed - invoice.paidAed);
  if (balance <= 0) redirect(`/rentals/booking/${id}`);

  const gateways = availableGateways();
  const simulated = gateways.some((gateway) => gateway.mode === "simulated");

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Payment</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The rental contract is signed. Pay the balance to finish this booking.
        </p>
      </div>
      {notice ? (
        <p
          role="alert"
          className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
        >
          {notice}
        </p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>{booking.vehicle.modelName}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 text-sm">
          <dl className="space-y-2">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Invoice</dt>
              <dd>
                <Link href={`/dashboard/finance/invoices/${invoice.id}`} className="text-primary hover:underline">
                  {invoice.number}
                </Link>
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Contract</dt>
              <dd>
                <Link href={`/api/uaepass/contracts/${id}`} className="text-primary hover:underline">
                  Download the signed contract
                </Link>
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Invoice total</dt>
              <dd>{formatAed(invoice.totalAed)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t pt-2 text-base font-semibold">
              <dt>Balance due</dt>
              <dd>{formatAed(balance)}</dd>
            </div>
          </dl>

          {!isRenter ? (
            <p className="text-muted-foreground">The renter can pay this balance from their account.</p>
          ) : gateways.length === 0 ? (
            <p className="text-muted-foreground">
              Online payment is not available yet. Contact the rental desk to pay this balance.
            </p>
          ) : (
            <form action={startPaymentAction} className="space-y-5">
              <input type="hidden" name="bookingId" value={id} />
              {REGIONS.map((region) => {
                const options = gateways.filter((gateway) => gateway.region === region.id);
                if (options.length === 0) return null;
                return (
                  <fieldset key={region.id} className="space-y-2">
                    <legend className="mb-2 font-medium">{region.title}</legend>
                    {options.map((gateway) => (
                      <GatewayOption
                        key={gateway.id}
                        gateway={gateway}
                        balance={balance}
                        defaultChecked={gateway.id === gateways[0].id}
                      />
                    ))}
                  </fieldset>
                );
              })}
              {simulated ? (
                <p className="text-muted-foreground">
                  Gateways marked Test are not connected yet. They open a practice page and take no money.
                </p>
              ) : null}
              <SubmitButton className="w-full" pendingLabel="Opening the payment page...">
                Pay {formatAed(balance)}
              </SubmitButton>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

function GatewayOption({
  gateway,
  balance,
  defaultChecked,
}: {
  gateway: AvailableGateway;
  balance: number;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-muted/50 has-focus-visible:ring-2 has-focus-visible:ring-ring">
      <input
        type="radio"
        name="gateway"
        value={gateway.id}
        defaultChecked={defaultChecked}
        required
        className="size-4 shrink-0 accent-primary"
      />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{gateway.name}</span>
        <span className="block text-muted-foreground">{gateway.description}</span>
      </span>
      {gateway.currency === "USD" ? (
        <span className="shrink-0 text-muted-foreground">USD {chargeFor(gateway, balance).toFixed(2)}</span>
      ) : null}
      {gateway.mode !== "live" ? (
        <Badge variant="secondary">{gateway.mode === "sandbox" ? "Sandbox" : "Test"}</Badge>
      ) : null}
    </label>
  );
}
