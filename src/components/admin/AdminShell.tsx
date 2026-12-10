"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Clapperboard,
  DownloadCloud,
  ExternalLink,
  Grid2x2,
  LayoutDashboard,
  Layers,
  LogOut,
  Radio,
  Settings,
} from "lucide-react";

interface AdminShellProps {
  siteName: string;
  adminEmail: string;
  children: React.ReactNode;
}

const NAV_LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/titles", label: "Titles & Streams", icon: Clapperboard, exact: false },
  { href: "/admin/live", label: "Live TV & M3U", icon: Radio, exact: false },
  { href: "/admin/tmdb", label: "TMDB Auto-Sync", icon: DownloadCloud, exact: false },
  { href: "/admin/channels", label: "OTT Hubs", icon: Grid2x2, exact: false },
  { href: "/admin/categories", label: "Carousel Rows", icon: Layers, exact: false },
  { href: "/admin/settings", label: "Settings", icon: Settings, exact: false },
];

export function AdminShell({ siteName, adminEmail, children }: AdminShellProps) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen bg-[#0b0b10] text-slate-100">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/10 bg-[#101016] lg:flex">
        <div className="flex h-16 items-center gap-2 border-b border-white/10 px-5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-red-600 text-xs font-black text-white">
            {siteName.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold tracking-wide text-white uppercase">
              {siteName}
            </div>
            <div className="text-[10px] font-medium text-slate-400">OTT Admin CMS</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-red-600 text-white shadow-lg shadow-red-600/20"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3 space-y-2">
          <Link
            href="/"
            className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <span>Open Storefront</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <div className="truncate px-1 text-[11px] text-slate-500">{adminEmail}</div>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/admin/login" })}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Nav */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#101016] px-4 py-3 lg:hidden">
          <Link href="/admin" className="text-sm font-extrabold text-white uppercase">
            {siteName} CMS
          </Link>
          <div className="flex flex-wrap gap-1.5">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  (item.exact ? pathname === item.href : pathname.startsWith(item.href))
                    ? "bg-red-600 text-white"
                    : "bg-white/5 text-slate-300"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/"
              className="rounded-lg border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-200"
            >
              Storefront
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
