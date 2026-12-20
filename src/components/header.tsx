import Link from "next/link";
import React from "react";
import { Button } from "./ui/button";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { LayoutDashboard } from "lucide-react";
import { getLandingPageContent } from "@/lib/cms";
import { BrandLogo } from "@/components/brand-logo";

const Header = async () => {
  const [session, content] = await Promise.all([
    getServerSession(authOptions),
    getLandingPageContent(),
  ]);

  return (
    <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <Link href={"/"} className="flex items-center">
          <div className="relative w-10 h-10">
            <BrandLogo
              src={content.branding.logoUrl}
              alt={content.branding.siteName}
            />
          </div>
          <span className="text-2xl font-extrabold bg-clip-text">
            {content.branding.siteName}
          </span>
        </Link>
        <nav className="flex items-center gap-3 md:gap-8">
          <div className="hidden md:flex items-center space-x-8">
            <Link
              href="/demo"
              className="text-gray-600 hover:text-gray-900 transition-colors"
            >
              {content.header.demoLabel}
            </Link>
            <Link
              href="/#features"
              className="text-gray-600 hover:text-gray-900 transition-colors"
            >
              {content.header.featuresLabel}
            </Link>
            <Link
              href="/#how-it-works"
              className="text-gray-600 hover:text-gray-900 transition-colors"
            >
              {content.header.howItWorksLabel}
            </Link>
            {false && (
            <Link
              href="/#open-source"
              className="text-gray-600 hover:text-gray-900 transition-colors"
            >
              {content.header.openSourceLabel}
            </Link>
            )}
            <Link
              href="/blog"
              className="text-gray-600 hover:text-gray-900 transition-colors"
            >
              {content.header.blogLabel}
            </Link>
          </div>
          {session ? (
            <div className="flex items-center gap-2">
              <Button variant="outline" asChild>
                <Link href="/demo">{content.header.demoLabel}</Link>
              </Button>
              <Button asChild variant="outline" className="bg-background">
                <Link href={"/dashboard"}>
                  {content.header.dashboardLabel} <LayoutDashboard />
                </Link>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="outline" asChild>
                <Link href="/demo">{content.header.demoLabel}</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={"/login"}>{content.header.signInLabel}</Link>
              </Button>
              <Button asChild>
                <Link href={"/register"}>{content.header.createAccountLabel}</Link>
              </Button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;
