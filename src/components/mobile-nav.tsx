"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type NavLink = {
  href: string;
  label: string;
};

export function MobileNav({
  links,
  isAuthenticated,
  signInLabel,
  createAccountLabel,
  dashboardLabel,
}: {
  links: NavLink[];
  isAuthenticated: boolean;
  signInLabel: string;
  createAccountLabel: string;
  dashboardLabel: string;
}) {
  const pathname = usePathname();
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [panelTop, setPanelTop] = useState(73);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 768) setOpen(false);
    };

    const header = document.querySelector("header");
    if (header) {
      setPanelTop(header.getBoundingClientRect().bottom);
    }

    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="shrink-0"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="relative block h-3.5 w-4" aria-hidden="true">
          <span
            className={cn(
              "absolute left-0 h-0.5 w-full rounded-full bg-current transition-all duration-300 ease-out",
              open ? "top-1.5 rotate-45" : "top-0"
            )}
          />
          <span
            className={cn(
              "absolute left-0 top-1.5 h-0.5 w-full rounded-full bg-current transition-all duration-300 ease-out",
              open ? "scale-x-0 opacity-0" : "scale-x-100 opacity-100"
            )}
          />
          <span
            className={cn(
              "absolute left-0 h-0.5 w-full rounded-full bg-current transition-all duration-300 ease-out",
              open ? "top-1.5 -rotate-45" : "top-3"
            )}
          />
        </span>
      </Button>

      {mounted
        ? createPortal(
            <>
              <button
                type="button"
                tabIndex={open ? 0 : -1}
                aria-label="Close menu"
                className={cn(
                  "fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 ease-out md:hidden",
                  open ? "opacity-100" : "pointer-events-none opacity-0"
                )}
                onClick={() => setOpen(false)}
              />

              <div
                id={panelId}
                className={cn(
                  "fixed inset-x-0 z-50 grid border-b bg-background shadow-lg transition-[grid-template-rows] duration-300 ease-out md:hidden",
                  open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                )}
                style={{ top: panelTop }}
              >
                <div className="overflow-hidden">
                  <nav
                    className={cn(
                      "container mx-auto flex flex-col gap-1 px-4 py-4 transition-opacity duration-300",
                      open ? "opacity-100" : "opacity-0"
                    )}
                    aria-hidden={!open}
                  >
                    {links.map((link, index) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className={cn(
                          "rounded-lg px-3 py-3 text-base text-foreground transition-all duration-300 ease-out hover:bg-accent hover:text-accent-foreground",
                          open
                            ? "translate-y-0 opacity-100"
                            : "-translate-y-2 opacity-0"
                        )}
                        style={{
                          transitionDelay: open ? `${80 + index * 40}ms` : "0ms",
                        }}
                        onClick={() => setOpen(false)}
                      >
                        {link.label}
                      </Link>
                    ))}

                    <div
                      className={cn(
                        "mt-3 flex flex-col gap-2 border-t pt-4 transition-all duration-300 ease-out",
                        open
                          ? "translate-y-0 opacity-100"
                          : "-translate-y-2 opacity-0"
                      )}
                      style={{
                        transitionDelay: open
                          ? `${80 + links.length * 40}ms`
                          : "0ms",
                      }}
                    >
                      {isAuthenticated ? (
                        <Button asChild>
                          <Link href="/dashboard" onClick={() => setOpen(false)}>
                            {dashboardLabel} <LayoutDashboard />
                          </Link>
                        </Button>
                      ) : (
                        <>
                          <Button variant="outline" asChild>
                            <Link href="/login" onClick={() => setOpen(false)}>
                              {signInLabel}
                            </Link>
                          </Button>
                          <Button asChild>
                            <Link
                              href="/register"
                              onClick={() => setOpen(false)}
                            >
                              {createAccountLabel}
                            </Link>
                          </Button>
                        </>
                      )}
                    </div>
                  </nav>
                </div>
              </div>
            </>,
            document.body
          )
        : null}
    </div>
  );
}
