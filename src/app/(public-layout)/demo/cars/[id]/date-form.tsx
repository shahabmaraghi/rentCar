"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { DateTimePicker } from "@/components/date-time-picker";

function atHour(base: Date, daysAhead: number, hour: number) {
  const next = new Date(base);
  next.setDate(next.getDate() + daysAhead);
  next.setHours(hour, 0, 0, 0);
  return next;
}

function defaultPickup(now: Date) {
  const morning = atHour(now, 0, 10);
  if (morning.getTime() > now.getTime() + 5 * 60 * 1000) return morning;

  const soon = new Date(now);
  soon.setMinutes(soon.getMinutes() + 30, 0, 0);
  if (soon.getDate() !== now.getDate()) {
    return atHour(now, 0, 23);
  }
  return soon;
}

export function DemoDateForm({ vehicleId }: { vehicleId: string }) {
  const router = useRouter();
  const [start, setStart] = useState<Date>();
  const [end, setEnd] = useState<Date>();
  const [error, setError] = useState("");

  useEffect(() => {
    const now = new Date();
    setStart(defaultPickup(now));
    setEnd(atHour(now, 1, 10));
  }, []);

  return (
    <div className="space-y-4 rounded-xl border p-4">
      <h2 className="font-semibold">Rental dates</h2>
      <div className="space-y-2">
        <p className="text-sm font-medium">Pickup</p>
        <DateTimePicker
          value={start}
          onChange={(value) => {
            setStart(value);
            setError("");
            if (value && end && end <= value) {
              const nextEnd = new Date(value);
              nextEnd.setDate(nextEnd.getDate() + 1);
              setEnd(nextEnd);
            }
          }}
          minDate={new Date()}
        />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Return</p>
        <DateTimePicker
          value={end}
          onChange={(value) => {
            setEnd(value);
            setError("");
          }}
          minDate={start ?? new Date()}
        />
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Button
        className="w-full"
        onClick={() => {
          if (!start || !end) {
            setError("Choose a pickup date and a return date.");
            return;
          }
          if (end <= start) {
            setError("Choose a return time after the pickup time.");
            return;
          }
          if (start.getTime() < Date.now() - 5 * 60 * 1000) {
            setError("Pickup time cannot be in the past.");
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
