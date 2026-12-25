"use client";

import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Button } from "./ui/button";
import { VehicleListing } from "@/types/vehicle.type";
import Image from "next/image";
import { Palette } from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { LatLng } from "leaflet";
import { Suspense } from "react";

const VehicleDrawerMap = dynamic(() => import("./vehicle-drawer-map"), {
  ssr: false,
});

const VehiclePublicCardDrawer = ({
  vehicle,
}: {
  vehicle: VehicleListing;
}) => {
  const position: LatLng = JSON.parse(vehicle.businessCoordinates || "null");

  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button size="sm">View details</Button>
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto w-full max-w-lg overflow-y-scroll px-2">
          <DrawerHeader>
            <DrawerTitle>{vehicle.modelName}</DrawerTitle>
            <DrawerDescription>{vehicle.description}</DrawerDescription>
          </DrawerHeader>
          <div className="relative aspect-[16/9]">
            <Image
              src={vehicle.imagePreSignedUrl || "/placeholder.svg"}
              alt={`${vehicle.modelName} in ${vehicle.color}`}
              className="w-full rounded-t-lg object-cover"
              loading="lazy"
              fill
            />
            <div className="pointer-events-none absolute left-2 top-2 flex gap-2">
              <div className="flex items-center gap-2 text-sm">
                <Palette className="h-4 w-4 text-muted-foreground" />
                <span className="line-clamp-1">{vehicle.color}</span>
              </div>
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-lg font-semibold">Pickup location</h3>
            {position ? (
              <>
                <Link
                  href={`https://www.google.com/maps?q=${position.lat},${position.lng}`}
                  className="text-brand-dark hover:underline"
                  target="_blank"
                >
                  View in Google Maps
                </Link>
                <Suspense fallback={<div>Loading Map...</div>}>
                  <VehicleDrawerMap position={position} />
                </Suspense>
              </>
            ) : (
              <span>No location available</span>
            )}
          </div>

          <DrawerFooter>
            <Button asChild>
              <Link href={`/rentals/book/${vehicle.id}`}>
                Rent this Vehicle
              </Link>
            </Button>
            <DrawerClose asChild>
              <Button variant="outline">Cancel</Button>
            </DrawerClose>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
};

export default VehiclePublicCardDrawer;
