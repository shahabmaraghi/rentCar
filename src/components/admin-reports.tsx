import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatAed } from "@/server/finance";
import { formatDate, formatDateTime } from "@/lib/utils";
import type { AdminDashboardStats } from "@/server/admin-stats";

export function AdminReports({ stats }: { stats: AdminDashboardStats }) {
  const { reports } = stats;
  const usingDemo = Object.values(reports.demo).some(Boolean);

  return (
    <div className="flex flex-col gap-4">
      {usingDemo ? (
        <p className="text-sm text-muted-foreground">
          Demo rows are shown only for reports that have no database records yet.
        </p>
      ) : null}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="text-base">
            Outstanding invoices
            {reports.demo.outstandingInvoices ? <DemoBadge /> : null}
          </CardTitle>
          <Link href="/dashboard/finance/invoices" className="text-sm text-primary hover:underline">
            All invoices
          </Link>
        </CardHeader>
        <CardContent>
          {reports.outstandingInvoices.length === 0 ? (
            <p className="text-sm text-muted-foreground">Every open invoice is paid.</p>
          ) : (
            <ReportTable
              headers={["Invoice", "Vehicle", "Renter", "Total", "Balance", "Status"]}
              rows={reports.outstandingInvoices.map((invoice) => [
                reports.demo.outstandingInvoices ? (
                  invoice.number
                ) : (
                  <Link
                    key={invoice.id}
                    href={`/dashboard/finance/invoices/${invoice.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {invoice.number}
                  </Link>
                ),
                invoice.vehicle,
                invoice.renter,
                formatAed(invoice.totalAed),
                formatAed(invoice.balanceAed),
                <Badge key={`${invoice.id}-status`} variant="secondary">
                  {invoice.status}
                </Badge>,
              ])}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="text-base">
            Recent bookings
            {reports.demo.recentBookings ? <DemoBadge /> : null}
          </CardTitle>
          <Link href="/dashboard/bookings" className="text-sm text-primary hover:underline">
            All bookings
          </Link>
        </CardHeader>
        <CardContent>
          {reports.recentBookings.length === 0 ? (
            <p className="text-sm text-muted-foreground">No bookings yet.</p>
          ) : (
            <ReportTable
              headers={["Vehicle", "Renter", "Start", "End", "Status", "Invoice"]}
              rows={reports.recentBookings.map((booking) => [
                booking.vehicle,
                booking.renter,
                formatDateTime(booking.startTime),
                formatDateTime(booking.endTime),
                <Badge key={`${booking.id}-status`} variant="secondary">
                  {booking.status}
                </Badge>,
                booking.invoiceNumber && booking.invoiceId && !reports.demo.recentBookings ? (
                  <Link
                    key={`${booking.id}-invoice`}
                    href={`/dashboard/finance/invoices/${booking.invoiceId}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {booking.invoiceNumber}
                  </Link>
                ) : (
                  booking.invoiceNumber ?? "—"
                ),
              ])}
            />
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle className="text-base">
              Vehicle report
              {reports.demo.vehicles ? <DemoBadge /> : null}
            </CardTitle>
            <Link href="/dashboard/vehicles" className="text-sm text-primary hover:underline">
              Fleet
            </Link>
          </CardHeader>
          <CardContent>
            {reports.vehicles.length === 0 ? (
              <p className="text-sm text-muted-foreground">No vehicles yet.</p>
            ) : (
              <ReportTable
                headers={["Vehicle", "Plate", "Type", "Bookings", "Completed", "Invoiced"]}
                rows={reports.vehicles.map((vehicle) => [
                  vehicle.modelName,
                  vehicle.plateNumber,
                  vehicle.type,
                  String(vehicle.bookings),
                  String(vehicle.completed),
                  formatAed(vehicle.invoicedAed),
                ])}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle className="text-base">
              Charge report
              {reports.demo.charges ? <DemoBadge /> : null}
            </CardTitle>
            <Link href="/dashboard/finance" className="text-sm text-primary hover:underline">
              Finance
            </Link>
          </CardHeader>
          <CardContent>
            <ReportTable
              headers={["Charge", "Amount"]}
              rows={reports.charges.map((charge) => [charge.label, formatAed(charge.amountAed)])}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="text-base">
            Recent payments
            {reports.demo.recentPayments ? <DemoBadge /> : null}
          </CardTitle>
          <Link href="/dashboard/finance/payments" className="text-sm text-primary hover:underline">
            All payments
          </Link>
        </CardHeader>
        <CardContent>
          {reports.recentPayments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payments yet.</p>
          ) : (
            <ReportTable
              headers={["When", "Invoice", "Vehicle", "Method", "Transaction ID", "Amount"]}
              rows={reports.recentPayments.map((payment) => [
                formatDate(payment.paidAt),
                reports.demo.recentPayments ? (
                  payment.invoiceNumber
                ) : (
                  <Link
                    key={payment.id}
                    href={`/dashboard/finance/invoices/${payment.invoiceId}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {payment.invoiceNumber}
                  </Link>
                ),
                payment.vehicle,
                payment.method,
                payment.transactionId,
                formatAed(payment.amountAed),
              ])}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function DemoBadge() {
  return (
    <Badge variant="outline" className="ml-2 align-middle">
      Demo data
    </Badge>
  );
}

function ReportTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: React.ReactNode[][];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="text-left text-muted-foreground">
          <tr>
            {headers.map((header) => (
              <th key={header} className="py-2 pr-4 font-medium">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-t">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="py-2 pr-4 align-top">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
