import { INVOICE_LINE_ORDER, LINE_LABELS } from "@/lib/invoice-lines";
import type { AdminDashboardStats } from "@/server/admin-stats";

type Reports = AdminDashboardStats["reports"];

const DEMO_START = new Date("2026-12-20T10:00:00.000Z");
const DEMO_END = new Date("2026-12-22T10:00:00.000Z");
const DEMO_PAID = new Date("2026-12-21T14:30:00.000Z");

export const DEMO_REPORTS: Reports = {
  recentBookings: [
    {
      id: "demo-booking-1",
      vehicle: "Toyota Corolla",
      renter: "Aisha Rahman",
      startTime: DEMO_START,
      endTime: DEMO_END,
      status: "Confirmed",
      invoiceId: null,
      invoiceNumber: "INV-DEMO-0001",
    },
    {
      id: "demo-booking-2",
      vehicle: "Nissan Patrol",
      renter: "Omar Haddad",
      startTime: new Date("2026-12-18T08:00:00.000Z"),
      endTime: new Date("2026-12-21T08:00:00.000Z"),
      status: "Completed",
      invoiceId: null,
      invoiceNumber: "INV-DEMO-0002",
    },
    {
      id: "demo-booking-3",
      vehicle: "Kia Picanto",
      renter: "Layla Nasser",
      startTime: new Date("2026-12-24T09:00:00.000Z"),
      endTime: new Date("2026-12-25T09:00:00.000Z"),
      status: "Pending",
      invoiceId: null,
      invoiceNumber: "INV-DEMO-0003",
    },
  ],
  outstandingInvoices: [
    {
      id: "demo-invoice-1",
      number: "INV-DEMO-0001",
      vehicle: "Toyota Corolla",
      renter: "Aisha Rahman",
      totalAed: 1420,
      balanceAed: 420,
      status: "Partially paid",
    },
    {
      id: "demo-invoice-3",
      number: "INV-DEMO-0003",
      vehicle: "Kia Picanto",
      renter: "Layla Nasser",
      totalAed: 980,
      balanceAed: 980,
      status: "Issued",
    },
  ],
  vehicles: [
    {
      id: "demo-vehicle-1",
      modelName: "Toyota Corolla",
      plateNumber: "DXB-1101",
      type: "Car",
      bookings: 4,
      completed: 2,
      invoicedAed: 3680,
    },
    {
      id: "demo-vehicle-2",
      modelName: "Nissan Patrol",
      plateNumber: "DXB-2202",
      type: "Car",
      bookings: 3,
      completed: 3,
      invoicedAed: 6120,
    },
    {
      id: "demo-vehicle-3",
      modelName: "Yamaha NMAX",
      plateNumber: "DXB-3303",
      type: "Motorcycle",
      bookings: 2,
      completed: 1,
      invoicedAed: 740,
    },
  ],
  charges: INVOICE_LINE_ORDER.map((kind) => ({
    kind,
    label: LINE_LABELS[kind] ?? kind,
    amountAed:
      {
        rental: 2160,
        insurance: 240,
        extra_km: 80,
        salik: 48,
        abu_dhabi: 25,
        rta: 0,
        driving_fines: 150,
        fuel_shortage: 40,
        late_return: 50,
        cleaning: 75,
        damage: 0,
        other: 20,
        vat: 134,
        deposit: 3000,
      }[kind] ?? 0,
  })),
  recentPayments: [
    {
      id: "demo-payment-1",
      invoiceId: "demo-invoice-2",
      invoiceNumber: "INV-DEMO-0002",
      vehicle: "Nissan Patrol",
      amountAed: 2860,
      method: "Card",
      transactionId: "TXN-DEMO-1001",
      paidAt: DEMO_PAID,
    },
    {
      id: "demo-payment-2",
      invoiceId: "demo-invoice-1",
      invoiceNumber: "INV-DEMO-0001",
      vehicle: "Toyota Corolla",
      amountAed: 1000,
      method: "Card",
      transactionId: "TXN-DEMO-1002",
      paidAt: new Date("2026-12-20T11:15:00.000Z"),
    },
  ],
  demo: {
    recentBookings: true,
    outstandingInvoices: true,
    vehicles: true,
    charges: true,
    recentPayments: true,
  },
};

export function applyDemoReportsIfEmpty(
  reports: Reports,
  counts: { bookings: number; invoices: number; vehicles: number; payments: number }
): Reports {
  const demo = {
    recentBookings: counts.bookings === 0,
    outstandingInvoices: counts.invoices === 0,
    vehicles: counts.vehicles === 0,
    charges: counts.invoices === 0,
    recentPayments: counts.payments === 0,
  };

  return {
    recentBookings: demo.recentBookings ? DEMO_REPORTS.recentBookings : reports.recentBookings,
    outstandingInvoices: demo.outstandingInvoices
      ? DEMO_REPORTS.outstandingInvoices
      : reports.outstandingInvoices,
    vehicles: demo.vehicles ? DEMO_REPORTS.vehicles : reports.vehicles,
    charges: demo.charges ? DEMO_REPORTS.charges : reports.charges,
    recentPayments: demo.recentPayments ? DEMO_REPORTS.recentPayments : reports.recentPayments,
    demo,
  };
}
