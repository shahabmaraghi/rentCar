import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Car, FileText, Mail, Phone, User } from "lucide-react";
import { BookingWithVehicle } from "@/types/booking.type";
import { formatDateTime } from "@/lib/utils";
import { formatAed, statusLabel } from "@/server/finance";
import QrScannerDrawer from "./qr-scanner";
import { CancelBookingDialog } from "./cancel-booking-dialog";
import CompleteBookingDialog from "./complete-booking-dialog";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface BookingCardProps {
  booking: BookingWithVehicle;
  canManage?: boolean;
}

const getStatusInfo = (status: number) => {
  switch (status) {
    case 0:
      return {
        label: "Pending",
        variant: "secondary" as const,
        color:
          "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      };
    case 1:
      return {
        label: "Picked up",
        variant: "default" as const,
        color:
          "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      };
    case 2:
      return {
        label: "Cancelled",
        variant: "destructive" as const,
        color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
      };
    case 3:
      return {
        label: "Completed",
        variant: "default" as const,
        color:
          "bg-green-200 text-green-800 dark:bg-green-900 dark:text-green-200",
      };
    default:
      return {
        label: "Unknown",
        variant: "secondary" as const,
        color: "bg-muted text-muted-foreground",
      };
  }
};

export function BookingCard({ booking, canManage = true }: BookingCardProps) {
  const statusInfo = getStatusInfo(booking.status);

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">
            Booking ID: {booking.id || undefined}
          </CardTitle>
          <Badge className={statusInfo.color}>{statusInfo.label}</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Vehicle Information */}
        <div className="flex items-start gap-3 ">
          <Car className="h-5 w-5 text-muted-foreground mt-0.5" />
          <div className="w-full">
            <p className="font-medium">{booking.vehicleDetails.modelName}</p>
            <p className="text-sm text-muted-foreground">
              {booking.vehicleDetails.plateNumber} •{" "}
              {booking.vehicleDetails.color}
            </p>
          </div>
        </div>

        {/* Booking Time */}
        <div className="flex items-start gap-3">
          <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
          <div>
            <p className="text-sm">
              <span className="text-muted-foreground">Pickup </span>
              <span className="font-medium">{formatDateTime(booking.startTime)}</span>
            </p>
            <p className="text-sm">
              <span className="text-muted-foreground">Return </span>
              <span className="font-medium">{formatDateTime(booking.endTime)}</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Booked {formatDateTime(booking.createdAt)}
            </p>
          </div>
        </div>

        {/* Booker Information */}
        <div className="flex items-start gap-3">
          <User className="h-5 w-5 text-muted-foreground mt-0.5" />
          <div>
            <p className="font-medium">{booking.bookerName}</p>
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <Phone className="h-3 w-3" />
              {booking.bookerPhone}
            </p>
            {booking.bookerEmail ? (
              <p className="text-sm text-muted-foreground flex items-center gap-1 break-all">
                <Mail className="h-3 w-3 shrink-0" />
                {booking.bookerEmail}
              </p>
            ) : null}
          </div>
        </div>

        {/* Contract and payment */}
        <div className="flex items-start gap-3">
          <FileText className="h-5 w-5 text-muted-foreground mt-0.5" />
          <div className="w-full space-y-1 text-sm">
            <p className="flex justify-between gap-2">
              <span className="text-muted-foreground">Contract</span>
              <span className="font-medium">
                {booking.contract?.status === "signed" ? "Signed" : "Not signed"}
              </span>
            </p>
            {booking.invoice ? (
              <>
                <p className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Payment</span>
                  <span className="font-medium">
                    {statusLabel(booking.invoice.status)}
                  </span>
                </p>
                <p className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Paid / total</span>
                  <span className="font-medium">
                    {formatAed(booking.invoice.paidAed)} /{" "}
                    {formatAed(booking.invoice.totalAed)}
                  </span>
                </p>
                <Link
                  href={`/dashboard/finance/invoices/${booking.invoice.id}`}
                  className="inline-block text-primary hover:underline"
                >
                  Invoice {booking.invoice.number}
                </Link>
              </>
            ) : (
              <p className="text-muted-foreground">No invoice yet</p>
            )}
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-2">
        {canManage && booking.status === 0 && (
          <>
            <QrScannerDrawer bookingId={booking.id} />
            <CancelBookingDialog bookingId={booking.id} />
          </>
        )}
        {canManage && booking.status === 1 && (
          <>
            <CompleteBookingDialog bookingId={booking.id} />
            <CancelBookingDialog bookingId={booking.id} />
          </>
        )}
        {!canManage && (booking.status === 0 || booking.status === 1) && (
          <Button asChild size="sm" variant="outline">
            <Link href={`/rentals/booking/${booking.id}`}>
              View confirmation
            </Link>
          </Button>
        )}
        {booking.invoiceId ? (
          <Button asChild size="sm" variant="outline">
            <Link href={`/dashboard/finance/invoices/${booking.invoiceId}`}>
              {booking.invoiceNumber ? `Invoice ${booking.invoiceNumber}` : "View invoice"}
            </Link>
          </Button>
        ) : null}
        {!canManage && booking.status === 0 && (
          <CancelBookingDialog bookingId={booking.id} />
        )}
      </CardFooter>
    </Card>
  );
}
