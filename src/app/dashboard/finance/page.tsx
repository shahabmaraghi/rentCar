import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { financeSummary, formatAed } from "@/server/finance";
import { FinanceFrame } from "./finance-frame";
import { FinanceCharts } from "./finance-charts";
import { Info } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Renta | Finance",
};

const lineLabels: Record<string, string> = {
  rental: "Rental charges",
  insurance: "Insurance",
  salik: "Salik tolls",
  rta: "RTA charges",
  vat: "VAT",
  deposit: "Security deposits",
};

export default async function FinancePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user.id) redirect("/login");

  const summary = await financeSummary(session.user.id);

  return (
    <FinanceFrame title="Finance">
      <div className="rounded-lg bg-gradient-to-r from-[#e6ffe7] to-[#fffcef] p-6 border border-[#d9ffda]">
        <h1 className="text-2xl font-bold text-gray-900">
          {summary.admin ? "Fleet finances" : "My finances"}
        </h1>
        <p className="mt-1 text-gray-600">
          {summary.admin
            ? "Invoices, payments, deposits, VAT, and charges across every rental."
            : "Invoices, payments, and deposits for your rentals."}
        </p>
      </div>
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          Each rental has its own invoice. Salik tolls and RTA fines are read from
          TARS and added to that invoice. The Salik amount uses the Dubai Pulse
          tariff when a crossing has no fare of its own.
        </AlertDescription>
      </Alert>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Stat label="Invoiced" value={formatAed(summary.invoiced)} />
        <Stat label="Collected" value={formatAed(summary.collected)} />
        <Stat label="Outstanding" value={formatAed(summary.outstanding)} />
        <Stat label="VAT" value={formatAed(summary.vat)} />
        <Stat label="Deposits held" value={formatAed(summary.depositsHeld)} />
        <Stat label="Open invoices" value={String(summary.openCount)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {summary.lineTotals.map((line) => (
          <Card key={line.kind}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {lineLabels[line.kind] ?? line.kind}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xl font-semibold">
              {formatAed(line.amountAed)}
            </CardContent>
          </Card>
        ))}
      </div>
      {(summary.invoiceCount > 0) ? (
        <FinanceCharts
          byStatus={summary.byStatus.filter((item) => item.value > 0)}
          collected={summary.collected}
          outstanding={summary.outstanding}
        />
      ) : null}
    </FinanceFrame>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent className="text-2xl font-semibold">{value}</CardContent>
    </Card>
  );
}
