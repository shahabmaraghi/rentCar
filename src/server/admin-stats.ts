import { prisma } from "@/server/db";
import { INVOICE_LINE_ORDER, LINE_LABELS } from "@/lib/invoice-lines";
import { onlineProviderLabel } from "@/lib/payment-gateways";
import { ensureInvoices, money, statusLabel } from "@/server/finance";
import { applyDemoReportsIfEmpty } from "@/server/admin-report-demo";

const BOOKING_STATUSES = ["Pending", "Confirmed", "Cancelled", "Completed"] as const;
const VEHICLE_TYPES = ["Car", "Motorcycle"] as const;

export type AdminDashboardStats = {
  totals: {
    users: number;
    vehicles: number;
    bookings: number;
    activeBookings: number;
    completedBookings: number;
    invoiced: number;
    collected: number;
    outstanding: number;
    vat: number;
    depositsHeld: number;
    openInvoices: number;
  };
  bookingsByStatus: { name: string; value: number }[];
  vehiclesByType: { name: string; value: number }[];
  bookingsByVehicle: { name: string; bookings: number }[];
  invoicesByStatus: { name: string; value: number }[];
  moneySplit: { name: string; value: number }[];
  reports: {
    recentBookings: {
      id: string;
      vehicle: string;
      renter: string;
      startTime: Date;
      endTime: Date;
      status: string;
      invoiceId: string | null;
      invoiceNumber: string | null;
    }[];
    outstandingInvoices: {
      id: string;
      number: string;
      vehicle: string;
      renter: string;
      totalAed: number;
      balanceAed: number;
      status: string;
    }[];
    vehicles: {
      id: string;
      modelName: string;
      plateNumber: string;
      type: string;
      bookings: number;
      completed: number;
      invoicedAed: number;
    }[];
    charges: { kind: string; label: string; amountAed: number }[];
    recentPayments: {
      id: string;
      invoiceId: string;
      invoiceNumber: string;
      vehicle: string;
      amountAed: number;
      method: string;
      transactionId: string;
      paidAt: Date;
    }[];
    demo: {
      recentBookings: boolean;
      outstandingInvoices: boolean;
      vehicles: boolean;
      charges: boolean;
      recentPayments: boolean;
    };
  };
};

function bookingStatusLabel(status: number) {
  return BOOKING_STATUSES[status] ?? "Unknown";
}

function netPaid(
  payments: { amountAed: number; status: string; refunds: { amountAed: number; status: string }[] }[]
) {
  return money(
    payments.reduce((sum, payment) => {
      if (payment.status !== "completed") return sum;
      const refunded = payment.refunds
        .filter((refund) => refund.status === "completed")
        .reduce((total, refund) => total + refund.amountAed, 0);
      return sum + payment.amountAed - refunded;
    }, 0)
  );
}

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  await ensureInvoices();

  const [
    users,
    vehicles,
    bookingsByStatus,
    vehiclesByType,
    vehicleRows,
    invoices,
    recentBookings,
    recentPayments,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.vehicle.count(),
    prisma.booking.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.vehicle.groupBy({
      by: ["type"],
      _count: { _all: true },
    }),
    prisma.vehicle.findMany({
      select: {
        id: true,
        modelName: true,
        plateNumber: true,
        type: true,
        bookings: {
          select: {
            status: true,
            invoice: { select: { totalAed: true, status: true } },
          },
        },
      },
      orderBy: { modelName: "asc" },
    }),
    prisma.invoice.findMany({
      include: {
        lines: true,
        payments: { include: { refunds: true } },
        deposit: true,
        renter: true,
        booking: { include: { vehicle: true } },
      },
      orderBy: { issuedAt: "desc" },
    }),
    prisma.booking.findMany({
      include: {
        vehicle: true,
        renter: true,
        invoice: { select: { id: true, number: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.rentalPayment.findMany({
      include: {
        invoice: { include: { booking: { include: { vehicle: true } } } },
      },
      orderBy: { paidAt: "desc" },
      take: 8,
    }),
  ]);

  const statusCounts = BOOKING_STATUSES.map((name, status) => ({
    name,
    value: bookingsByStatus.find((row) => row.status === status)?._count._all ?? 0,
  }));

  const activeInvoices = invoices.filter((invoice) => invoice.status !== "void");
  const collected = money(activeInvoices.reduce((sum, invoice) => sum + netPaid(invoice.payments), 0));
  const invoiced = money(activeInvoices.reduce((sum, invoice) => sum + invoice.totalAed, 0));
  const outstanding = money(
    activeInvoices.reduce(
      (sum, invoice) => sum + Math.max(0, invoice.totalAed - netPaid(invoice.payments)),
      0
    )
  );
  const vat = money(activeInvoices.reduce((sum, invoice) => sum + invoice.vatAed, 0));
  const depositsHeld = money(
    activeInvoices
      .filter((invoice) => invoice.deposit?.status === "held")
      .reduce((sum, invoice) => sum + (invoice.deposit?.amountAed ?? 0), 0)
  );

  return {
    totals: {
      users,
      vehicles,
      bookings: statusCounts.reduce((sum, row) => sum + row.value, 0),
      activeBookings: statusCounts
        .filter((row) => row.name === "Pending" || row.name === "Confirmed")
        .reduce((sum, row) => sum + row.value, 0),
      completedBookings: statusCounts.find((row) => row.name === "Completed")?.value ?? 0,
      invoiced,
      collected,
      outstanding,
      vat,
      depositsHeld,
      openInvoices: activeInvoices.filter(
        (invoice) => invoice.status === "issued" || invoice.status === "partial"
      ).length,
    },
    bookingsByStatus: statusCounts,
    vehiclesByType: VEHICLE_TYPES.map((name, type) => ({
      name,
      value: vehiclesByType.find((row) => row.type === type)?._count._all ?? 0,
    })),
    bookingsByVehicle: vehicleRows.map((vehicle) => ({
      name: vehicle.modelName,
      bookings: vehicle.bookings.length,
    })),
    invoicesByStatus: ["issued", "partial", "paid", "void"].map((status) => ({
      name: statusLabel(status),
      value: invoices.filter((invoice) => invoice.status === status).length,
    })),
    moneySplit: [
      { name: "Collected", value: collected },
      { name: "Outstanding", value: outstanding },
    ],
    reports: applyDemoReportsIfEmpty({
      recentBookings: recentBookings.map((booking) => ({
        id: booking.id,
        vehicle: booking.vehicle.modelName,
        renter: booking.renter
          ? `${booking.renter.firstName} ${booking.renter.lastName}`
          : booking.bookerName,
        startTime: booking.startTime,
        endTime: booking.endTime,
        status: bookingStatusLabel(booking.status),
        invoiceId: booking.invoice?.id ?? null,
        invoiceNumber: booking.invoice?.number ?? null,
      })),
      outstandingInvoices: activeInvoices
        .map((invoice) => ({
          id: invoice.id,
          number: invoice.number,
          vehicle: invoice.booking.vehicle.modelName,
          renter: invoice.renter
            ? `${invoice.renter.firstName} ${invoice.renter.lastName}`
            : invoice.booking.bookerName,
          totalAed: invoice.totalAed,
          balanceAed: money(Math.max(0, invoice.totalAed - netPaid(invoice.payments))),
          status: statusLabel(invoice.status),
        }))
        .filter((invoice) => invoice.balanceAed > 0)
        .slice(0, 8),
      vehicles: vehicleRows.map((vehicle) => ({
        id: vehicle.id,
        modelName: vehicle.modelName,
        plateNumber: vehicle.plateNumber,
        type: VEHICLE_TYPES[vehicle.type] ?? "Vehicle",
        bookings: vehicle.bookings.length,
        completed: vehicle.bookings.filter((booking) => booking.status === 3).length,
        invoicedAed: money(
          vehicle.bookings.reduce((sum, booking) => {
            if (!booking.invoice || booking.invoice.status === "void") return sum;
            return sum + booking.invoice.totalAed;
          }, 0)
        ),
      })),
      charges: INVOICE_LINE_ORDER.map((kind) => ({
        kind,
        label: LINE_LABELS[kind] ?? kind,
        amountAed: money(
          activeInvoices.reduce(
            (sum, invoice) =>
              sum +
              invoice.lines
                .filter((line) => line.kind === kind)
                .reduce((lineSum, line) => lineSum + line.amountAed, 0),
            0
          )
        ),
      })),
      recentPayments: recentPayments.map((payment) => ({
        id: payment.id,
        invoiceId: payment.invoiceId,
        invoiceNumber: payment.invoice.number,
        vehicle: payment.invoice.booking.vehicle.modelName,
        amountAed: payment.amountAed,
        method: onlineProviderLabel(payment.provider) ?? statusLabel(payment.method),
        transactionId: payment.transactionId.trim() || payment.reference.trim() || "—",
        paidAt: payment.paidAt,
      })),
      demo: {
        recentBookings: false,
        outstandingInvoices: false,
        vehicles: false,
        charges: false,
        recentPayments: false,
      },
    }, {
      bookings: recentBookings.length,
      invoices: invoices.length,
      vehicles: vehicleRows.length,
      payments: recentPayments.length,
    }),
  };
}
