"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { DateTimePicker } from "@/components/date-time-picker";

export function DemoDateForm({ vehicleId }: { vehicleId: string }) {
  const router = useRouter();
  const [start, setStart] = useState<Date>();
  const [end, setEnd] = useState<Date>();
  const [error, setError] = useState("");

  return (
    <div className="space-y-4 rounded-xl border p-4">
      <h2 className="font-semibold">Rental dates</h2>
      <div className="space-y-2">
        <p className="text-sm font-medium">Pickup</p>
        <DateTimePicker
          value={start}
          onChange={setStart}
          disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
        />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Return</p>
        <DateTimePicker
          value={end}
          onChange={setEnd}
          disabled={(date) => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const day = new Date(date);
            day.setHours(0, 0, 0, 0);
            if (day < today) return true;
            if (!start) return false;
            const pickup = new Date(start);
            pickup.setHours(0, 0, 0, 0);
            return day < pickup;
          }}
        />
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Button
        className="w-full"
        onClick={() => {
          if (!start || !end || end <= start) {
            setError("Choose a return time after the pickup time.");
            return;
          }
          const query = new URLSearchParams({
            start: start.toISOString(),
            end: end.toISOString(),
          });
          router.push(`/demo/cars/${vehicleId}/checkout?${query.toString()}`);
        }}
      >
        Continue to checkout
      </Button>
    </div>
  );
}
