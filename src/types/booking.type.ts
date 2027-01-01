import { bookingSchema } from "@/schemas/booking.schema";
import z from "zod";

export type Booking = z.infer<typeof bookingSchema>;

export type BookingStatus = "Pending" | "Confirmed" | "Cancelled" | "Completed";

export type VehicleDetails = {
  modelName: string;
  color: string;
  description: string;
  plateNumber: string;
};

export type BookingWithVehicle = Booking & {
  bookerEmail: string;
  createdAt: Date;
  pickupUsedAt: Date | null;
  vehicleDetails: VehicleDetails;
  contract: { status: string; signedAt: Date | null } | null;
  invoice: {
    id: string;
    number: string;
    status: string;
    totalAed: number;
    paidAed: number;
  } | null;
  invoiceId?: string | null;
  invoiceNumber?: string | null;
};
