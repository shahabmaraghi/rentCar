import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getVehicleById } from "@/server/vehicles";
import { formatAed, previewQuote } from "@/server/finance";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DemoCheckoutForm } from "./checkout-form";

export default async function DemoCheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ start?: string; end?: string }>;
}) {
  const { id } = await params;
  const { start, end } = await searchParams;
  const startDate = start ? new Date(start) : null;
  const endDate = end ? new Date(end) : null;
  if (
    !startDate ||
    !endDate ||
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    endDate <= startDate ||
    startDate.getTime() < Date.now() - 5 * 60 * 1000
  ) {
    redirect(`/demo/cars/${id}`);
  }

  const vehicle = await getVehicleById(id);
  if (!vehicle) notFound();

  const quote = previewQuote(
    {
      modelName: vehicle.modelName,
      dailyRateAed: vehicle.dailyRateAed ?? 0,
      depositAed: vehicle.depositAed ?? 0,
    },
    startDate,
    endDate
  );
  const session = await getServerSession(authOptions);
  const callback = `/demo/cars/${id}/checkout?start=${encodeURIComponent(startDate.toISOString())}&end=${encodeURIComponent(endDate.toISOString())}`;

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-8 md:grid-cols-[minmax(0,1fr)_320px] md:px-6">
      <div>
        <Link href={`/demo/cars/${id}`} className="text-sm text-muted-foreground hover:underline">
          Back to {vehicle.modelName}
        </Link>
        <h1 className="mt-3 text-3xl font-semibold">Checkout</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {formatDateTime(startDate)} – {formatDateTime(endDate)} · {quote.days}{" "}
          {quote.days === 1 ? "day" : "days"}
        </p>
        <div className="mt-6 divide-y rounded-xl border">
          {quote.lines.map((line) => (
            <div key={line.kind} className="flex items-center justify-between px-4 py-3 text-sm">
              <span>{line.description}</span>
              <span>{formatAed(line.amountAed)}</span>
            </div>
          ))}
          <div className="flex items-center justify-between px-4 py-3 font-semibold">
            <span>Total due</span>
            <span>{formatAed(quote.total)}</span>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          After you confirm, you sign the rental contract, then pay this total.
          The customer invoice can later add extra kilometers, Salik, Abu Dhabi
          tolls, RTA charges, driving fines, fuel shortage, late return, cleaning,
          damage, and other expenses.
        </p>
      </div>
      <div className="rounded-xl border p-4">
        {session?.user.id ? (
          <DemoCheckoutForm
            vehicleId={vehicle.id}
            start={startDate.toISOString()}
            end={endDate.toISOString()}
            renter={{
              name: `${session.user.firstName ?? ""} ${session.user.lastName ?? ""}`.trim(),
              email: session.user.email ?? "",
              phone: session.user.phoneNumber ?? "",
            }}
          />
        ) : (
          <div className="space-y-3">
            <p className="text-sm">Sign in to finish this checkout.</p>
            <Button asChild className="w-full">
              <Link href={`/login?callbackUrl=${encodeURIComponent(callback)}`}>Sign in</Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href={`/register?callbackUrl=${encodeURIComponent(callback)}`}>
                Create an account
              </Link>
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}
