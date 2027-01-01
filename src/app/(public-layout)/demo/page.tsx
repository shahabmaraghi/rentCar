import Link from "next/link";
import Image from "next/image";
import { listVehicles } from "@/server/vehicles";
import { formatAed } from "@/server/finance";
import { getVehicleTypeMeta } from "@/types/vehicle.type";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Renta | Demo",
};

export default async function DemoFleetPage({
  searchParams,
}: {
  searchParams: Promise<{ modelName?: string }>;
}) {
  const { modelName } = await searchParams;
  const { data: vehicles } = await listVehicles({
    pageNumber: 1,
    pageSize: 50,
    modelName: modelName || undefined,
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-medium text-brand-dark">Demo</p>
          <h1 className="text-3xl font-semibold tracking-tight">Choose a car</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Open a car, choose the rental dates, review the checkout, then sign
            the contract and pay.
          </p>
        </div>
        <form action="/demo" className="flex gap-2">
          <input
            name="modelName"
            defaultValue={modelName ?? ""}
            placeholder="Search by model"
            className="h-10 rounded-md border bg-background px-3 text-sm"
          />
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
      </div>
      {vehicles.length === 0 ? (
        <p className="text-sm text-muted-foreground">No cars match that search.</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((vehicle) => {
            const meta = getVehicleTypeMeta(vehicle.type);
            const image = vehicle.imagePreSignedUrl || "/placeholder.svg";
            return (
              <article key={vehicle.id} className="overflow-hidden rounded-xl border bg-card">
                <Link href={`/demo/cars/${vehicle.id}`} className="relative block aspect-[16/10]">
                  <Image
                    src={image}
                    alt={vehicle.modelName}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover"
                  />
                </Link>
                <div className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-semibold">{vehicle.modelName}</h2>
                      <p className="text-sm text-muted-foreground">
                        {vehicle.color} · {vehicle.plateNumber}
                      </p>
                    </div>
                    <Badge className={meta.className}>{meta.label}</Badge>
                  </div>
                  <p className="text-sm font-medium">
                    {formatAed(vehicle.dailyRateAed ?? 0)} / day
                  </p>
                  <Button asChild className="w-full">
                    <Link href={`/demo/cars/${vehicle.id}`}>View car</Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
