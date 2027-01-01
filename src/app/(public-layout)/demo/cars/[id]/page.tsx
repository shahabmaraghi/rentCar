import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getVehicleById } from "@/server/vehicles";
import { formatAed } from "@/server/finance";
import { getVehicleTypeMeta } from "@/types/vehicle.type";
import { Badge } from "@/components/ui/badge";
import { DemoDateForm } from "./date-form";

export default async function DemoCarPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const vehicle = await getVehicleById(id);
  if (!vehicle) notFound();

  const meta = getVehicleTypeMeta(vehicle.type);
  const image = vehicle.imagePreSignedUrl || "/placeholder.svg";

  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-[minmax(0,1.2fr)_360px] md:px-6">
      <div>
        <Link href="/demo" className="text-sm text-muted-foreground hover:underline">
          All cars
        </Link>
        <div className="relative mt-4 aspect-[16/10] overflow-hidden rounded-xl border">
          <Image
            src={image}
            alt={vehicle.modelName}
            fill
            sizes="(max-width: 768px) 100vw, 60vw"
            className="object-cover"
          />
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold">{vehicle.modelName}</h1>
          <Badge className={meta.className}>{meta.label}</Badge>
        </div>
        <p className="mt-3 max-w-2xl text-muted-foreground">{vehicle.description}</p>
        <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Color</dt>
            <dd>{vehicle.color}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Plate</dt>
            <dd>{vehicle.plateNumber}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Daily rate</dt>
            <dd>{formatAed(vehicle.dailyRateAed ?? 0)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Security deposit</dt>
            <dd>{formatAed(vehicle.depositAed ?? 0)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Included kilometers</dt>
            <dd>{vehicle.includedKmPerDay ?? 250} km / day</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Extra kilometer</dt>
            <dd>{formatAed(vehicle.extraKmRateAed ?? 2)}</dd>
          </div>
        </dl>
      </div>
      <DemoDateForm vehicleId={vehicle.id} />
    </main>
  );
}
