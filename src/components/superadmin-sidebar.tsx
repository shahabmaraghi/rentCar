"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  Files,
  Home,
  LayoutDashboard,
  LogOut,
  Newspaper,
} from "lucide-react";
import { signOut } from "next-auth/react";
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
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

const items = [
  { title: "Overview", url: "/superadmin", icon: LayoutDashboard },
  { title: "Landing page", url: "/superadmin/landing", icon: Home },
  { title: "Blog posts", url: "/superadmin/blog", icon: Newspaper },
  { title: "Create new page", url: "/superadmin/pages", icon: Files },
];

export function SuperadminSidebar({
  name,
  email,
}: {
  name: string;
  email: string;
}) {
  const pathname = usePathname();

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="px-2 py-3">
          <p className="text-sm font-semibold">Renta CMS</p>
          <p className="text-xs text-muted-foreground">Superadmin panel</p>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Content</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={
                      item.url === "/superadmin"
                        ? pathname === item.url
                        : pathname === item.url || pathname.startsWith(`${item.url}/`)
                    }
                  >
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <Link href="/" target="_blank">
                    <FileText />
                    <span>View site</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <div className="space-y-2 px-2 pb-2">
          <ThemeToggle className="w-full" />
          <div>
            <p className="truncate text-sm font-medium">{name}</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </div>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => signOut({ callbackUrl: "/superadmin/login" })}
          >
            <LogOut />
            Sign out
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
