import { redirect } from "next/navigation";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { SuperadminSidebar } from "@/components/superadmin-sidebar";
import { getSuperAdminSession } from "@/server/cms-auth";

export default async function SuperadminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSuperAdminSession();

  if (!session) {
    redirect("/superadmin/login");
  }

  const name =
    `${session.user.firstName ?? ""} ${session.user.lastName ?? ""}`.trim() ||
    "Superadmin";

  return (
    <SidebarProvider>
      <SuperadminSidebar name={name} email={session.user.email ?? ""} />
      <main className="w-full">
        <div className="flex h-14 items-center border-b px-4 md:hidden">
          <SidebarTrigger />
          <span className="ml-2 text-sm font-medium">Renta CMS</span>
        </div>
        {children}
      </main>
    </SidebarProvider>
  );
}
