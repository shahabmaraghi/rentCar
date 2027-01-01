import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserStats } from "@/server/users";
import { getAdminDashboardStats } from "@/server/admin-stats";
import { formatAed } from "@/server/finance";
import AdminStatsCharts from "@/components/admin-stats-charts";
import { AdminReports } from "@/components/admin-reports";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Car, TrendingUp, Users, Wallet } from "lucide-react";
import { Metadata } from "next";
import { isAdmin, isSuperAdmin } from "@/lib/roles";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Renta | Dashboard",
};

export default async function Dashboard() {
  const session = await getServerSession(authOptions);
  if (!session?.user.id) redirect("/login");

  const admin = isAdmin(session.user.roles) || isSuperAdmin(session.user.roles);
  const adminStats = admin ? await getAdminDashboardStats() : null;
  const userStats = admin ? null : await getUserStats(session.user.id);

  return (
    <div className="w-full flex flex-col gap-4">
      <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hidden md:block">
              <BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              <BreadcrumbPage>{admin ? "Statistics and reports" : "Overview"}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-6 p-4">
        <div className="rounded-lg bg-gradient-to-r from-brand-tint-2 to-background p-6 border">
          <div className="flex md:items-center flex-col md:flex-row gap-2 justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                {admin ? "Admin dashboard" : `Hello${session.user.firstName ? `, ${session.user.firstName}` : ""}!`}
              </h1>
              <p className="text-muted-foreground mt-1">
                {admin
                  ? "Fleet statistics and rental reports for the admin panel."
                  : "Here are your rentals and account details."}
              </p>
            </div>
            {admin ? (
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <a href="#statistics">Statistics</a>
                </Button>
                <Button asChild>
                  <a href="#reports">Reports</a>
                </Button>
              </div>
            ) : null}
          </div>
        </div>

        {admin && adminStats ? (
          <>
            <section id="statistics" className="flex flex-col gap-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Statistics</h2>
                <p className="text-sm text-muted-foreground">
                  Live counts for users, the fleet, bookings, and money collected.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Users" value={String(adminStats.totals.users)} hint="Registered accounts" icon={Users} />
                <StatCard label="Vehicles" value={String(adminStats.totals.vehicles)} hint="Active fleet size" icon={Car} />
                <StatCard
                  label="Active bookings"
                  value={String(adminStats.totals.activeBookings)}
                  hint="Pending or confirmed"
                  icon={Calendar}
                />
                <StatCard
                  label="Completed bookings"
                  value={String(adminStats.totals.completedBookings)}
                  hint="Returned rentals"
                  icon={TrendingUp}
                />
                <StatCard label="Invoiced" value={formatAed(adminStats.totals.invoiced)} hint="Customer invoice totals" icon={Wallet} />
                <StatCard label="Collected" value={formatAed(adminStats.totals.collected)} hint="Payments received" icon={Wallet} />
                <StatCard
                  label="Outstanding"
                  value={formatAed(adminStats.totals.outstanding)}
                  hint={`${adminStats.totals.openInvoices} open invoices`}
                  icon={Wallet}
                />
                <StatCard
                  label="Deposits held"
                  value={formatAed(adminStats.totals.depositsHeld)}
                  hint={`VAT ${formatAed(adminStats.totals.vat)}`}
                  icon={Wallet}
                />
              </div>
              <AdminStatsCharts stats={adminStats} />
            </section>

            <section id="reports" className="flex flex-col gap-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Reports</h2>
                <p className="text-sm text-muted-foreground">
                  Outstanding invoices, recent bookings, vehicle use, charges, and payments from the database.
                  Empty reports use demo data until real records exist.
                </p>
              </div>
              <AdminReports stats={adminStats} />
            </section>
          </>
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <StatCard
                label="All Rentals"
                value={String(userStats?.totalBookings ?? 0)}
                hint="Every rental on your account"
                icon={Car}
              />
              <StatCard
                label="Upcoming Rentals"
                value={String(userStats?.totalActiveBookings ?? 0)}
                hint="Pending or confirmed"
                icon={Calendar}
              />
              <StatCard
                label="Completed Rentals"
                value={String(userStats?.totalCompletedBookings ?? 0)}
                hint="All time total"
                icon={TrendingUp}
              />
            </div>
            <Button asChild className="w-fit">
              <Link href="/dashboard/bookings">View rental history</Link>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint: string;
  icon: typeof Car;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{label}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}
