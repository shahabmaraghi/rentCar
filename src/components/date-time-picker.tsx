"use client";

import * as React from "react";
import { ChevronDownIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface DateTimePickerProps {
  value?: Date;
  onChange?: (date: Date | undefined) => void;
  label?: string;
  placeholder?: string;
  disabled?: (date: Date) => boolean;
  minDate?: Date;
  className?: string;
}

function formatPickerDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${day}/${month}/${year}`;
}

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function startOfToday() {
  return startOfDay(new Date());
}

function applyTime(date: Date, time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const next = new Date(date);
  next.setHours(hours || 0, minutes || 0, 0, 0);
  return next;
}

function futureTimeOn(date: Date, time: string) {
  const next = applyTime(date, time);
  if (next.getTime() >= Date.now()) return next;

  const bumped = new Date();
  bumped.setMinutes(bumped.getMinutes() + 30, 0, 0);
  if (startOfDay(bumped).getTime() !== startOfDay(date).getTime()) {
    return applyTime(date, "23:30");
  }
  return bumped;
}

export function DateTimePicker({
  value,
  onChange,
  disabled,
  minDate,
  className,
}: DateTimePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [timeValue, setTimeValue] = React.useState("");
  const earliestDay = startOfDay(
    minDate && startOfDay(minDate) > startOfToday() ? minDate : startOfToday()
  );

  React.useEffect(() => {
    if (value) {
      const hours = value.getHours().toString().padStart(2, "0");
      const minutes = value.getMinutes().toString().padStart(2, "0");
      setTimeValue(`${hours}:${minutes}`);
    }
  }, [value]);

  const isUnavailable = (date: Date) => {
    if (startOfDay(date) < earliestDay) return true;
    return Boolean(disabled?.(date));
  };

  const handleDateSelect = (selectedDate: Date | undefined) => {
    if (!selectedDate) {
      onChange?.(undefined);
      setOpen(false);
      return;
    }

    onChange?.(futureTimeOn(selectedDate, timeValue || "10:00"));
    setOpen(false);
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = e.target.value;
    setTimeValue(time);
    if (value && time) {
      onChange?.(futureTimeOn(value, time));
    }
  };

  return (
    <div className={`flex gap-4 ${className || ""}`}>
      <div className="flex flex-col gap-3 flex-1">
        <Label className="px-1">Date</Label>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="justify-between font-normal bg-transparent"
            >
              {value ? formatPickerDate(value) : "Select date"}
              <ChevronDownIcon className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto overflow-hidden p-0" align="start">
            <Calendar
              mode="single"
              selected={value}
              captionLayout="dropdown"
              onSelect={handleDateSelect}
              disabled={isUnavailable}
              hidden={{ before: earliestDay }}
              showOutsideDays={false}
              defaultMonth={value && startOfDay(value) >= earliestDay ? value : earliestDay}
              startMonth={earliestDay}
              today={new Date()}
            />
          </PopoverContent>
        </Popover>
      </div>
      <div className="flex flex-col gap-3 flex-1">
        <Label className="px-1">Time</Label>
        <Input
          type="time"
          step={60}
          min={
            value && startOfDay(value).getTime() === startOfToday().getTime()
              ? `${String(new Date().getHours()).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`
              : undefined
          }
          value={timeValue}
          onChange={handleTimeChange}
          className="bg-background"
        />
      </div>
    </div>
  );
}
