import Link from "next/link";
import React from "react";
import { Button } from "./ui/button";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { LayoutDashboard } from "lucide-react";
import { getLandingPageContent } from "@/lib/cms";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { MobileNav } from "@/components/mobile-nav";

const Header = async () => {
  const [session, content] = await Promise.all([
    getServerSession(authOptions),
    getLandingPageContent(),
  ]);

  const links = [
    { href: "/demo", label: content.header.demoLabel },
    { href: "/#features", label: content.header.featuresLabel },
    { href: "/#how-it-works", label: content.header.howItWorksLabel },
    { href: "/blog", label: content.header.blogLabel },
  ];

  return (
    <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-sm">
      <div className="container mx-auto flex items-center justify-between gap-3 px-4 py-4">
        <Link href={"/"} className="flex min-w-0 items-center">
          <div className="relative h-10 w-10 shrink-0">
            <BrandLogo
              src={content.branding.logoUrl}
              alt={content.branding.siteName}
            />
          </div>
          <span className="truncate text-2xl font-extrabold bg-clip-text">
            {content.branding.siteName}
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          {session ? (
            <>
              <Button variant="outline" asChild>
                <Link href="/demo">{content.header.demoLabel}</Link>
              </Button>
              <Button asChild variant="outline" className="bg-background">
                <Link href={"/dashboard"}>
                  {content.header.dashboardLabel} <LayoutDashboard />
                </Link>
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" asChild>
                <Link href="/demo">{content.header.demoLabel}</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={"/login"}>{content.header.signInLabel}</Link>
              </Button>
              <Button asChild>
                <Link href={"/register"}>{content.header.createAccountLabel}</Link>
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <MobileNav
            links={links}
            isAuthenticated={Boolean(session)}
            signInLabel={content.header.signInLabel}
            createAccountLabel={content.header.createAccountLabel}
            dashboardLabel={content.header.dashboardLabel}
          />
        </div>
      </div>
    </header>
  );
};

export default Header;
