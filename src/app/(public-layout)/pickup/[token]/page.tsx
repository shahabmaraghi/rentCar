import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";
import { ApiError } from "@/server/http";
import { inspectPickupToken } from "@/server/pickup";
import { confirmPickupFormAction } from "@/app/dashboard/pickup/actions";

export default async function PickupPassPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ confirmed?: string; notice?: string }>;
}) {
  const { token: rawToken } = await params;
  const { confirmed, notice } = await searchParams;
  const token = decodeURIComponent(rawToken);
  const session = await getServerSession(authOptions);
  const admin = isAdmin(session?.user.roles);

  let pass: Awaited<ReturnType<typeof inspectPickupToken>> | null = null;
  let error = "";
  try {
    pass = await inspectPickupToken(token);
  } catch (err) {
    error = err instanceof ApiError ? err.message : "This pickup code is invalid.";
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Pickup pass</h1>
      {error || !pass ? (
        <p className="mt-4 text-sm text-muted-foreground">{error}</p>
      ) : (
        <div className="mt-6 space-y-4 rounded-xl border p-5">
          <div>
            <p className="text-sm text-muted-foreground">Vehicle</p>
            <p className="text-lg font-medium">
              {pass.vehicleName} · {pass.plateNumber}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Rental window</p>
            <p>
              {formatDateTime(pass.startTime)} – {formatDateTime(pass.endTime)}
            </p>
          </div>
          {confirmed ? (
            <p className="text-sm font-medium">Pickup confirmed. Hand over the vehicle.</p>
          ) : null}
          {notice ? <p className="text-sm text-red-600">{notice}</p> : null}
          <p className="text-sm">
            {pass.ready
              ? "This signed and paid rental is ready for staff to confirm."
              : pass.reason}
          </p>
          {admin && pass.ready ? (
            <form action={confirmPickupFormAction}>
              <input type="hidden" name="token" value={pass.token} />
              <Button type="submit" className="w-full">
                Confirm pickup
              </Button>
            </form>
          ) : null}
          {!admin ? (
            <p className="text-sm text-muted-foreground">
              Show this screen to staff. They scan the QR code to release the vehicle.
            </p>
          ) : null}
        </div>
      )}
      <Button asChild variant="outline" className="mt-6">
        <Link href={admin ? "/dashboard/pickup" : "/dashboard/bookings"}>
          {admin ? "Open pickup scanner" : "Back to bookings"}
        </Link>
      </Button>
    </main>
  );
}
