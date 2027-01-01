"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createBookingAction } from "@/app/(public-layout)/rentals/book/[vehicleId]/actions";

export function DemoCheckoutForm({
  vehicleId,
  start,
  end,
  renter,
}: {
  vehicleId: string;
  start: string;
  end: string;
  renter: { name: string; email: string; phone: string };
}) {
  const router = useRouter();
  const [phone, setPhone] = useState(renter.phone);
  const { execute, isPending } = useAction(createBookingAction, {
    onError: ({ error }) => {
      const message =
        (typeof error.serverError === "object" && error.serverError && "error" in error.serverError
          ? String(error.serverError.error)
          : null) ||
        error.thrownError?.message ||
        "The booking could not be created.";
      toast.error(message, {
        richColors: true,
      });
    },
    onSuccess: ({ data }) => {
      if (!data?.id) {
        toast.error("The booking was created, but the contract could not be opened.");
        return;
      }
      router.push(`/rentals/booking/${data.id}/contract`);
    },
  });

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        execute({
          vehicleId,
          startTime: new Date(start),
          endTime: new Date(end),
          bookerName: renter.name,
          bookerEmail: renter.email,
          bookerPhone: phone,
        });
      }}
    >
      <div className="space-y-1">
        <Label htmlFor="checkout-phone">Phone</Label>
        <Input
          id="checkout-phone"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          required
          minLength={10}
        />
      </div>
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Creating booking..." : "Confirm and continue to the contract"}
      </Button>
    </form>
  );
}
