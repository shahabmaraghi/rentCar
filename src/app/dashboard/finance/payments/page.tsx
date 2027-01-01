import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { formatAed, listPayments, statusLabel } from "@/server/finance";
import { paymentTransactionId } from "@/lib/invoice-lines";
import { onlineProviderLabel } from "@/lib/payment-gateways";
import { formatDateTime } from "@/lib/utils";
import { FinanceFrame } from "../finance-frame";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Renta | Payments",
};

export default async function PaymentsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user.id) redirect("/login");

  const payments = await listPayments(session.user.id);

  return (
    <FinanceFrame title="Payments">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Payments</h1>
        <p className="mt-1 text-muted-foreground">Money received and refunded against rental invoices.</p>
      </div>
      {payments.length === 0 ? (
        <p className="text-muted-foreground">No payments yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Vehicle</th>
                <th className="px-4 py-3 font-medium">Method</th>
                <th className="px-4 py-3 font-medium">Transaction ID</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Refunded</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => {
                const refunded = payment.refunds.reduce((sum, refund) => sum + refund.amountAed, 0);
                return (
                  <tr key={payment.id} className="border-t">
                    <td className="px-4 py-3">{formatDateTime(payment.paidAt)}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/finance/invoices/${payment.invoiceId}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {payment.invoice.number}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{payment.invoice.booking.vehicle.modelName}</td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary">{onlineProviderLabel(payment.provider) ?? statusLabel(payment.method)}</Badge>
                    </td>
                    <td className="px-4 py-3">{paymentTransactionId(payment)}</td>
                    <td className="px-4 py-3">{formatAed(payment.amountAed)}</td>
                    <td className="px-4 py-3">{formatAed(refunded)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </FinanceFrame>
  );
}
