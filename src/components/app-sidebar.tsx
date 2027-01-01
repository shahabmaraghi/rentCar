import { Car, LayoutDashboard, NotebookPen, QrCode, Settings, Wallet } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { SidebarTopLogo } from "./sidebar-top-logo";
import { NavUser } from "./nav-user";
import { ThemeToggle } from "./theme-toggle";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { getLandingPageContent } from "@/lib/cms";

// Menu items.
const items = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "My Vehicles",
    url: "/dashboard/vehicles",
    icon: Car,
  },
  {
    title: "My Bookings",
    url: "/dashboard/bookings",
    icon: NotebookPen,
  },
  {
    title: "Pickup scan",
    url: "/dashboard/pickup",
    icon: QrCode,
  },
  {
    title: "Finance",
    url: "/dashboard/finance",
    icon: Wallet,
  },
  {
    title: "Settings",
    url: "/dashboard/settings",
    icon: Settings,
  },
];

export async function AppSidebar() {
  const session = await getServerSession(authOptions);
  const content = await getLandingPageContent();
  const admin = isAdmin(session?.user.roles);
  const menu = admin
    ? items
    : [
        items[0],
        {
          title: "My Rentals",
          url: "/dashboard/bookings",
          icon: NotebookPen,
        },
        items[4],
        items[5],
      ];

  const userDetails = {
    name: `${session?.user?.firstName} ${session?.user?.lastName}` || "Guest",
    email: session?.user?.email || "No email",
    avatar: session?.user?.image || "/default-avatar.png",
    uaePass: session?.user?.uaePass === true,
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarTopLogo
          logoUrl={content.branding.logoUrl}
          siteName={content.branding.siteName}
        />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Application</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menu.map((item) => (
                <SidebarMenuItem key={item.title} className="py-2">
                  <SidebarMenuButton asChild>
                    <a href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <div className="px-2 pb-2">
          <ThemeToggle className="w-full" />
        </div>
        <NavUser user={userDetails} />
      </SidebarFooter>
    </Sidebar>
  );
}
