"use client";

import type { Control, FieldValues, Path } from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const fields = [
  {
    name: "dailyRateAed",
    label: "Daily rental rate (AED)",
    description: "The rental rate shown on the customer invoice.",
  },
  {
    name: "depositAed",
    label: "Security deposit (AED)",
    description: "Held until the vehicle is returned and extra charges are settled.",
  },
  {
    name: "includedKmPerDay",
    label: "Included kilometers per day",
    description: "Kilometers covered by the daily rate. Extra kilometers are billed on return.",
  },
  {
    name: "extraKmRateAed",
    label: "Extra kilometer rate (AED)",
    description: "Charged for each kilometer driven above the included allowance.",
  },
  {
    name: "lateFeePerHourAed",
    label: "Late return fee per hour (AED)",
    description: "Charged for each hour the vehicle is returned after the booked end time.",
  },
  {
    name: "fuelUnitPriceAed",
    label: "Fuel shortage price per eighth (AED)",
    description: "Charged for each missing eighth of a tank when the vehicle comes back.",
  },
] as const;

export function VehiclePricingFields<T extends FieldValues>({
  control,
}: {
  control: Control<T>;
}) {
  return (
    <div className="space-y-6 rounded-lg border p-4">
      <div>
        <h2 className="text-lg font-semibold">Invoice rates</h2>
        <p className="text-sm text-muted-foreground">
          These rates are used on the customer invoice for this vehicle.
        </p>
      </div>
      {fields.map((item) => (
        <FormField
          key={item.name}
          control={control}
          name={item.name as Path<T>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>{item.label}</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value ?? ""}
                  onChange={(event) => field.onChange(event.target.value)}
                />
              </FormControl>
              <FormDescription>{item.description}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      ))}
    </div>
  );
}
