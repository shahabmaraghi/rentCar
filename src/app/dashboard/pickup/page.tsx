import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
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
import { authOptions } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { ThemeToggle } from "@/components/theme-toggle";
import QrScannerDrawer from "@/components/qr-scanner";

export default async function PickupScanPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user.id) redirect("/login");
  if (!isAdmin(session.user.roles)) redirect("/dashboard");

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
              <BreadcrumbPage>Pickup</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="rounded-lg border bg-gradient-to-r from-brand-tint-2 to-background p-6">
          <h1 className="text-2xl font-bold">Pickup scan</h1>
          <p className="mt-1 text-muted-foreground">
            Scan the renter QR code to confirm a signed and paid rental. Each
            code works once.
          </p>
          <div className="mt-4">
            <QrScannerDrawer />
          </div>
        </div>
      </div>
    </div>
  );
}
