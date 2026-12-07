import Link from "next/link";
import React from "react";
import { Button } from "./ui/button";
import Image from "next/image";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { LayoutDashboard } from "lucide-react";

const Header = async () => {
  const session = await getServerSession(authOptions);
  return (
    <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <Link href={"/"} className="flex items-center">
          <div className="relative w-10 h-10">
            <Image src={"/logos/renta-logo.svg"} alt="renta-logo" fill />
          </div>
          <span className="text-2xl font-extrabold bg-clip-text">Renta</span>
        </Link>
        <nav className="flex items-center gap-3 md:gap-8">
          <div className="hidden md:flex items-center space-x-8">
            <Link
              href="/demo"
              className="text-gray-600 hover:text-gray-900 transition-colors"
            >
              Demo
            </Link>
            <Link
              href="/#features"
              className="text-gray-600 hover:text-gray-900 transition-colors"
            >
              Features
            </Link>
            <Link
              href="#how-it-works"
              className="text-gray-600 hover:text-gray-900 transition-colors"
            >
              How it Works
            </Link>
            <Link
              href="#open-source"
              className="text-gray-600 hover:text-gray-900 transition-colors"
            >
              Open Source
            </Link>
          </div>
          {session ? (
            <div className="flex items-center gap-2">
              <Button variant="outline" asChild>
                <Link href="/demo">Demo</Link>
              </Button>
              <Button asChild variant="outline" className="bg-background">
                <Link href={"/dashboard"}>
                  My Dashboard <LayoutDashboard />
                </Link>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="outline" asChild>
                <Link href="/demo">Demo</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={"/login"}>Sign In</Link>
              </Button>
              <Button asChild>
                <Link href={"/register"}>Create account</Link>
              </Button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;
