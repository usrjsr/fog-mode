"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, TrainFront, X } from "lucide-react";
import { useState } from "react";
import { PageContainer } from "@/components/layout/PageContainer";
import { ButtonLink } from "@/components/shared/Button";
import { APP_CONFIG, LANDING_NAVIGATION } from "@/lib/config/app";
import { cn } from "@/lib/utils/cn";

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/40 bg-navy text-white shadow-xs">
      <PageContainer>
        <div className="flex h-15 items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-white transition-opacity hover:opacity-90"
            onClick={closeMenu}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-saffron text-white shadow-xs">
              <TrainFront className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-base font-bold tracking-tight">
                {APP_CONFIG.name}
              </span>
              <span className="hidden text-[11px] text-slate-300 sm:block">
                {APP_CONFIG.tagline}
              </span>
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {LANDING_NAVIGATION.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-white/15 text-white"
                      : "text-slate-200 hover:bg-white/10 hover:text-white"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <ButtonLink href="/journeys/new" variant="accent" size="sm">
              Create Journey
            </ButtonLink>
          </div>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white transition-colors hover:bg-white/10 md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMenuOpen((current) => !current)}
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </PageContainer>

      {menuOpen ? (
        <div
          id="mobile-navigation"
          className="border-t border-white/15 bg-navy md:hidden"
        >
          <PageContainer className="py-3">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {LANDING_NAVIGATION.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMenu}
                    className={cn(
                      "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-white/15 text-white"
                        : "text-slate-200 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="pt-2">
                <ButtonLink
                  href="/journeys/new"
                  variant="accent"
                  size="md"
                  className="w-full"
                  onClick={closeMenu}
                >
                  Create Journey
                </ButtonLink>
              </div>
            </nav>
          </PageContainer>
        </div>
      ) : null}
    </header>
  );
}
