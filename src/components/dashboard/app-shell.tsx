"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderKanban, LayoutDashboard } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";

interface AppShellProps {
  userEmail: string;
  children: React.ReactNode;
}

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
];

export function AppShell({ userEmail, children }: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--paper)]/92 backdrop-blur-md">
        <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6 sm:gap-9">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5"
              aria-label="ShipSure dashboard"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--gold)]/70 bg-[var(--brown)] font-heading text-lg italic text-[var(--gold)]">
                S
              </span>
              <span className="flex flex-col leading-none">
                <span className="font-heading text-[1.3rem] tracking-tight text-[var(--brown)]">
                  ShipSure
                </span>
                <span className="mt-1 hidden text-[9px] uppercase tracking-[0.26em] text-[var(--ink-soft)] sm:block">
                  The quality ledger
                </span>
              </span>
            </Link>

            <nav className="flex items-center gap-1" aria-label="Main">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-[13px] font-medium transition-colors ${
                      isActive
                        ? "bg-[#efe4d0] text-[var(--brown)]"
                        : "text-[var(--ink-soft)] hover:bg-[#f0e7d6] hover:text-[var(--brown)]"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${
                        isActive ? "text-[var(--burgundy)]" : ""
                      }`}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden max-w-[16rem] truncate font-mono text-[11px] text-[var(--ink-soft)] sm:inline-block">
              {userEmail}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6">
        <div className="double-rule mb-4" aria-hidden />
        <p className="script flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>ShipSure — a ledger for careful launches.</span>
          <span className="text-[10px] uppercase not-italic tracking-[0.22em] text-[var(--ink-soft)]">
            Est. 2026
          </span>
        </p>
      </footer>
    </div>
  );
}
