import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { formatAed, listInvoices, statusLabel } from "@/server/finance";
import { formatDate } from "@/lib/utils";
import { FinanceFrame } from "../finance-frame";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Renta | Invoices",
};

export default async function InvoicesPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user.id) redirect("/login");

  const invoices = await listInvoices(session.user.id);

  return (
    <FinanceFrame title="Invoices">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Invoices</h1>
        <p className="mt-1 text-muted-foreground">
          One customer invoice for each rental, with the invoice number, charges, payments, and transaction IDs.
        </p>
      </div>
      {invoices.length === 0 ? (
        <p className="text-muted-foreground">No invoices yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Vehicle</th>
                <th className="px-4 py-3 font-medium">Renter</th>
                <th className="px-4 py-3 font-medium">Issued</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Balance</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice.id} className="border-t">
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/finance/invoices/${invoice.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {invoice.number}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{invoice.booking.vehicle.modelName}</td>
                  <td className="px-4 py-3">
                    {invoice.renter
                      ? `${invoice.renter.firstName} ${invoice.renter.lastName}`
                      : invoice.booking.bookerName}
                  </td>
                  <td className="px-4 py-3">{formatDate(invoice.issuedAt)}</td>
                  <td className="px-4 py-3">{formatAed(invoice.totalAed)}</td>
                  <td className="px-4 py-3">{formatAed(invoice.balanceAed)}</td>
                  <td className="px-4 py-3">
                    <Badge variant="secondary">{statusLabel(invoice.status)}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </FinanceFrame>
  );
}
