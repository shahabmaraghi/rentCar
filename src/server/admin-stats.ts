import { prisma } from "@/server/db";

const BOOKING_STATUSES = ["Pending", "Confirmed", "Cancelled", "Completed"] as const;
const VEHICLE_TYPES = ["Car", "Motorcycle"] as const;

export type AdminDashboardStats = {
  totals: {
    users: number;
    vehicles: number;
    bookings: number;
    activeBookings: number;
  };
  bookingsByStatus: { name: string; value: number }[];
  vehiclesByType: { name: string; value: number }[];
  bookingsByVehicle: { name: string; bookings: number }[];
};

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  const [users, vehicles, bookingsByStatus, vehiclesByType, vehicleModels] =
    await Promise.all([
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
          modelName: true,
          _count: { select: { bookings: true } },
        },
        orderBy: { modelName: "asc" },
      }),
    ]);

  const statusCounts = BOOKING_STATUSES.map((name, status) => ({
    name,
    value:
      bookingsByStatus.find((row) => row.status === status)?._count._all ?? 0,
  }));

  return {
    totals: {
      users,
      vehicles,
      bookings: statusCounts.reduce((sum, row) => sum + row.value, 0),
      activeBookings: statusCounts
        .filter((row) => row.name === "Pending" || row.name === "Confirmed")
        .reduce((sum, row) => sum + row.value, 0),
    },
    bookingsByStatus: statusCounts,
    vehiclesByType: VEHICLE_TYPES.map((name, type) => ({
      name,
      value:
        vehiclesByType.find((row) => row.type === type)?._count._all ?? 0,
    })),
    bookingsByVehicle: vehicleModels.map((vehicle) => ({
      name: vehicle.modelName,
      bookings: vehicle._count.bookings,
    })),
  };
}
