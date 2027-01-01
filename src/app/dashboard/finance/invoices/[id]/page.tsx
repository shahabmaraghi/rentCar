import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError } from "@/server/http";
import { formatAed, getInvoiceForActor, statusLabel } from "@/server/finance";
import { syncRentalCharges } from "@/server/rta-charges";
import { formatDate, formatDateTime } from "@/lib/utils";
import { lineSortIndex, paymentTransactionId } from "@/lib/invoice-lines";
import { onlineProviderLabel } from "@/lib/payment-gateways";
import { FinanceFrame } from "../../finance-frame";
import {
  DepositActions,
  RecordPaymentForm,
  RefundForm,
  ChargeSyncForm,
  InvoiceChargesForm,
  PrintInvoiceButton,
} from "../../invoice-actions";

function lineAmount(lines: { kind: string; amountAed: number }[], kind: string) {
  return lines.find((line) => line.kind === kind)?.amountAed ?? 0;
}

function lineDescription(lines: { kind: string; description: string }[], kind: string, fallback: string) {
  return lines.find((line) => line.kind === kind)?.description || fallback;
}

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user.id) redirect("/login");

  const { id } = await params;
  let invoice: Awaited<ReturnType<typeof getInvoiceForActor>>;
  try {
    invoice = await getInvoiceForActor(id, session.user.id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    if (error instanceof ApiError && error.status === 403) redirect("/dashboard/finance");
    throw error;
  }
  const chargeSync = await syncRentalCharges(id).catch(() => ({
    message: "TARS charges could not be read.",
  }));
  try {
    invoice = await getInvoiceForActor(id, session.user.id);
  } catch {
    // Keep the invoice loaded before the charge refresh.
  }

  const lines = [...invoice.lines].sort(
    (a, b) => lineSortIndex(a.kind) - lineSortIndex(b.kind)
  );
  const renterName = invoice.renter
    ? `${invoice.renter.firstName} ${invoice.renter.lastName}`
    : invoice.booking.bookerName;
  const booking = invoice.booking;

  return (
    <FinanceFrame title={invoice.number}>
      <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Customer invoice</h1>
          <p className="mt-1 text-muted-foreground">
            Invoice {invoice.number} for {booking.vehicle.modelName} · {renterName}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <PrintInvoiceButton />
          <Badge variant="secondary">{statusLabel(invoice.status)}</Badge>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="print:border-0 print:shadow-none">
          <CardHeader>
            <CardTitle>Invoice {invoice.number}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2 text-sm sm:grid-cols-2">
              <p>
                <span className="text-muted-foreground">Invoice number</span>
                <br />
                {invoice.number}
              </p>
              <p>
                <span className="text-muted-foreground">Status</span>
                <br />
                {statusLabel(invoice.status)}
              </p>
              <p>Issued {formatDate(invoice.issuedAt)}</p>
              <p>Due {formatDate(invoice.dueAt)}</p>
              <p>
                Customer {renterName}
                {invoice.renter?.email ? ` · ${invoice.renter.email}` : ""}
              </p>
              <p>
                Vehicle {booking.vehicle.modelName} · {booking.vehicle.plateNumber}
              </p>
              <p>
                Rental {formatDateTime(booking.startTime)} – {formatDateTime(booking.endTime)}
              </p>
              <p>Currency {invoice.currency}</p>
              {booking.odometerOut != null || booking.odometerIn != null ? (
                <p>
                  Odometer {booking.odometerOut ?? "—"} km → {booking.odometerIn ?? "—"} km
                </p>
              ) : null}
              {booking.fuelOut != null || booking.fuelIn != null ? (
                <p>
                  Fuel {booking.fuelOut ?? "—"}/8 → {booking.fuelIn ?? "—"}/8
                </p>
              ) : null}
              {booking.actualReturnAt ? (
                <p>Returned {formatDateTime(booking.actualReturnAt)}</p>
              ) : null}
              <p>
                Contract {statusLabel(booking.contract?.status ?? "not started")}
                {" · "}
                <Link
                  href={`/rentals/booking/${booking.id}/contract`}
                  className="text-primary hover:underline"
                >
                  Open contract
                </Link>
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th className="py-2 font-medium">Description</th>
                    <th className="py-2 font-medium">Qty</th>
                    <th className="py-2 font-medium">Rate</th>
                    <th className="py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line) => (
                    <tr key={line.id} className="border-t">
                      <td className="py-2">{line.description}</td>
                      <td className="py-2">{line.quantity}</td>
                      <td className="py-2">{formatAed(line.unitAed)}</td>
                      <td className="py-2 text-right">{formatAed(line.amountAed)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="ml-auto max-w-xs space-y-1 text-sm">
              <Row label="Subtotal" value={formatAed(invoice.subtotalAed)} />
              <Row label="VAT" value={formatAed(invoice.vatAed)} />
              <Row label="Deposit" value={formatAed(invoice.depositAed)} />
              <Row label="Total" value={formatAed(invoice.totalAed)} strong />
              <Row label="Paid" value={formatAed(invoice.paidAed)} />
              <Row label="Balance" value={formatAed(invoice.balanceAed)} strong />
            </div>
            <div className="space-y-2">
              <h2 className="text-sm font-semibold">Payments</h2>
              {invoice.payments.length === 0 ? (
                <p className="text-sm text-muted-foreground">No payment has been recorded on this invoice.</p>
              ) : (
                invoice.payments.map((payment) => (
                  <div key={payment.id} className="rounded-md border px-3 py-2 text-sm">
                    <p className="font-medium">
                      {formatAed(payment.amountAed)} · {onlineProviderLabel(payment.provider) ?? statusLabel(payment.method)}
                    </p>
                    <p className="text-muted-foreground">
                      Transaction ID {paymentTransactionId(payment)} · {formatDateTime(payment.paidAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
            <p className="text-sm text-muted-foreground">{chargeSync.message}</p>
            <p className="text-sm text-muted-foreground">{invoice.notes}</p>
            <Link href="/dashboard/finance/invoices" className="text-sm text-primary hover:underline print:hidden">
              All invoices
            </Link>
          </CardContent>
        </Card>
        <div className="space-y-4 print:hidden">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Security deposit</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p>{formatAed(invoice.deposit?.amountAed ?? 0)}</p>
              <Badge variant="secondary">{statusLabel(invoice.deposit?.status ?? "pending")}</Badge>
              {invoice.viewerIsAdmin && invoice.deposit?.status === "held" ? (
                <DepositActions invoiceId={invoice.id} />
              ) : null}
            </CardContent>
          </Card>
          {invoice.viewerIsAdmin ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Return charges</CardTitle>
              </CardHeader>
              <CardContent>
                <InvoiceChargesForm
                  invoiceId={invoice.id}
                  odometerOut={booking.odometerOut}
                  odometerIn={booking.odometerIn}
                  fuelOut={booking.fuelOut}
                  fuelIn={booking.fuelIn}
                  actualReturnAt={booking.actualReturnAt}
                  abuDhabiAed={lineAmount(invoice.lines, "abu_dhabi")}
                  drivingFinesAed={lineAmount(invoice.lines, "driving_fines")}
                  cleaningAed={lineAmount(invoice.lines, "cleaning")}
                  damageAed={lineAmount(invoice.lines, "damage")}
                  otherAed={lineAmount(invoice.lines, "other")}
                  otherDescription={lineDescription(invoice.lines, "other", "")}
                  damageDescription={lineDescription(invoice.lines, "damage", "")}
                />
              </CardContent>
            </Card>
          ) : null}
          {invoice.viewerIsAdmin ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Salik and RTA</CardTitle>
              </CardHeader>
              <CardContent>
                <ChargeSyncForm
                  invoiceId={invoice.id}
                  contractDid={booking.tarsContractDid ?? ""}
                  vehicleDid={booking.vehicle.tarsVehicleDid ?? ""}
                />
              </CardContent>
            </Card>
          ) : null}
          {invoice.viewerIsAdmin ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Record a payment</CardTitle>
              </CardHeader>
              <CardContent>
                <RecordPaymentForm invoiceId={invoice.id} balance={invoice.balanceAed} />
              </CardContent>
            </Card>
          ) : invoice.balanceAed > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Pay this invoice</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p>Balance due {formatAed(invoice.balanceAed)}</p>
                <Link
                  href={`/rentals/booking/${booking.id}/pay`}
                  className="text-primary hover:underline"
                >
                  Pay the balance
                </Link>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
      <Card className="print:hidden">
        <CardHeader>
          <CardTitle className="text-base">Payments and refunds</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {invoice.payments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payments recorded.</p>
          ) : (
            invoice.payments.map((payment) => {
              const refunded = payment.refunds.reduce((sum, refund) => sum + refund.amountAed, 0);
              return (
                <div key={payment.id} className="border-b pb-3 last:border-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <p className="font-medium">
                      {formatAed(payment.amountAed)} · {onlineProviderLabel(payment.provider) ?? statusLabel(payment.method)}
                    </p>
                    <p className="text-muted-foreground">
                      Transaction ID {paymentTransactionId(payment)} · {formatDateTime(payment.paidAt)}
                    </p>
                  </div>
                  <p className="text-sm text-muted-foreground">{payment.note}</p>
                  {payment.refunds.map((refund) => (
                    <p key={refund.id} className="text-sm">
                      Refund {formatAed(refund.amountAed)} — {refund.reason}
                    </p>
                  ))}
                  {invoice.viewerIsAdmin && onlineProviderLabel(payment.provider) ? (
                    <p className="text-sm text-muted-foreground">
                      A refund here is only recorded. Send the money from your{" "}
                      {onlineProviderLabel(payment.provider)} account.
                    </p>
                  ) : null}
                  {invoice.viewerIsAdmin && payment.amountAed - refunded > 0 ? (
                    <RefundForm
                      paymentId={payment.id}
                      invoiceId={invoice.id}
                      maxAmount={Math.round((payment.amountAed - refunded) * 100) / 100}
                    />
                  ) : null}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </FinanceFrame>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? "font-semibold" : ""}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
