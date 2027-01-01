"use client";

import { Scanner } from "@yudiel/react-qr-scanner";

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
import { useState } from "react";
import { useAction } from "next-safe-action/hooks";
import { confirmPickupAction } from "@/app/dashboard/pickup/actions";
import { toast } from "sonner";
import { LoaderCircle } from "lucide-react";

const QrScannerDrawer = ({ bookingId }: { bookingId?: string }) => {
  const [open, setOpen] = useState<boolean>(false);

  const { execute, isPending } = useAction(confirmPickupAction, {
    onError: ({ error }) => {
      toast.error("Pickup was not confirmed.", {
        description:
          (typeof error.serverError === "object" && error.serverError && "error" in error.serverError
            ? String(error.serverError.error)
            : null) ||
          error.thrownError?.message ||
          "Scan a valid paid pickup code.",
        richColors: true,
      });
    },
    onSuccess: ({ data }) => {
      toast.success("Pickup confirmed.", {
        description: data
          ? `${data.vehicleName} · ${data.plateNumber} is ready to hand over.`
          : "The renter can take the vehicle.",
        richColors: true,
      });
      setOpen(false);
    },
  });

  const handleScan = (rawValue: string) => {
    if (isPending) return;
    execute({ token: rawValue, bookingId });
  };

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button size="sm">{bookingId ? "Scan pickup QR" : "Scan renter QR"}</Button>
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto w-full max-w-md">
          <DrawerHeader>
            <DrawerTitle>Scan pickup QR</DrawerTitle>
            <DrawerDescription>
              Scan the renter pickup code. The booking must be signed and paid.
            </DrawerDescription>
          </DrawerHeader>
          {isPending ? (
            <LoaderCircle className="animate-spin" />
          ) : (
            <Scanner onScan={(result) => handleScan(result[0].rawValue)} />
          )}

          <DrawerFooter>
            <DrawerClose asChild>
              <Button variant="outline">Cancel</Button>
            </DrawerClose>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
};

export default QrScannerDrawer;
