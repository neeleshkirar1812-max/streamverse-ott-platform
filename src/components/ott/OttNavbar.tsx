"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bell,
  Check,
  ChevronDown,
  LayoutGrid,
  Search,
  Settings,
  X,
} from "lucide-react";

export interface NavbarChannel {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  accentColor: string;
  badgeText: string;
}

export interface NavbarNotification {
  id: string;
  slug: string;
  title: string;
  posterUrl: string;
  year: number | null;
  type: string;
}

interface OttNavbarProps {
  siteName: string;
  channels: NavbarChannel[];
  activeChannelSlug?: string | null;
  notifications?: NavbarNotification[];
}

export function OttNavbar(props: OttNavbarProps) {
  return (
    <Suspense fallback={<header className="h-16 bg-[#141414]" />}>
      <OttNavbarInner {...props} />
    </Suspense>
  );
}

function OttNavbarInner({
  siteName,
  channels,
  activeChannelSlug,
  notifications = [],
}: OttNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [scrolled, setScrolled] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState(searchParams.get("q") || "");

  const navContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (navContainerRef.current && !navContainerRef.current.contains(e.target as Node)) {
        setBrowseOpen(false);
        setHubOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const activeChannel = channels.find((c) => c.slug === activeChannelSlug) || null;

  function buildChannelHref(slug: string | null) {
    const targetBase = pathname === "/movies" || pathname === "/series" ? pathname : "/";
    return slug ? `${targetBase}?channel=${encodeURIComponent(slug)}` : targetBase;
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  const navItems = [
    { label: "Home", href: activeChannelSlug ? `/?channel=${activeChannelSlug}` : "/", match: "/" },
    { label: "Live TV", href: "/live", match: "/live", isLive: true },
    { label: "TV Series", href: activeChannelSlug ? `/series?channel=${activeChannelSlug}` : "/series", match: "/series" },
    { label: "Movies", href: activeChannelSlug ? `/movies?channel=${activeChannelSlug}` : "/movies", match: "/movies" },
    { label: "My List", href: "/my-list", match: "/my-list" },
  ];

  const notifCount = Math.min(9, notifications.length || 3);

  return (
    <header
      ref={navContainerRef}
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled
          ? "bg-[#141414]/98 shadow-lg"
          : "bg-gradient-to-b from-black/85 via-black/45 to-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-10">
        {/* Left: Wordmark + Browse Dropdown + Nav Links */}
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="text-xl font-black tracking-[0.06em] text-[#e50914] uppercase sm:text-2xl"
          >
            {siteName}
          </Link>

          {/* Compact Browse Dropdown (Mobile/Tablet) */}
          <div className="relative md:hidden">
            <button
              type="button"
              onClick={() => {
                setBrowseOpen((p) => !p);
                setHubOpen(false);
                setNotifOpen(false);
                setProfileOpen(false);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-white"
            >
              <span>Browse</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${browseOpen ? "rotate-180" : ""}`}
              />
            </button>
            {browseOpen && (
              <div className="absolute left-0 mt-3 w-48 rounded-md border border-white/15 bg-[#141414]/95 py-1.5 shadow-2xl backdrop-blur-md">
                {navItems.map((item) => (
                  <Link
                    key={item.match}
                    href={item.href}
                    onClick={() => setBrowseOpen(false)}
                    className={`block px-4 py-2 text-center text-sm transition ${
                      pathname === item.match
                        ? "font-bold text-white bg-white/10"
                        : "text-neutral-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Desktop Links */}
          <nav className="hidden items-center gap-5 md:flex">
            {navItems.map((item) => {
              const active = pathname === item.match;
              return (
                <Link
                  key={item.match}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 text-sm transition ${
                    active
                      ? "font-bold text-white"
                      : "font-normal text-neutral-300 hover:text-neutral-100"
                  }`}
                >
                  {item.isLive && (
                    <span className="h-2 w-2 rounded-full bg-[#e50914] animate-pulse" />
                  )}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Search + OTT Grid Switcher + Bell + Profile Avatar */}
        <div className="flex items-center gap-3 sm:gap-4">
          {searchOpen ? (
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center border border-white/80 bg-black/85 px-2.5 py-1"
            >
              <Search className="h-4 w-4 text-white" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Titles, people, genres"
                className="w-32 bg-transparent px-2 text-xs text-white placeholder-neutral-400 outline-none sm:w-48 sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-neutral-400 hover:text-white"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-1.5 text-white transition hover:text-neutral-300"
              aria-label="Search catalog"
              title="Search"
            >
              <Search className="h-5 w-5" />
            </button>
          )}

          {/* OTT Hub Switcher (Grid Icon matching NetMirror Switcher) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setHubOpen((p) => !p);
                setBrowseOpen(false);
                setNotifOpen(false);
                setProfileOpen(false);
              }}
              title="Switch OTT Hub"
              aria-label="Switch OTT Hub"
              className="flex items-center gap-1.5 rounded-md p-1.5 text-white transition hover:bg-white/10"
            >
              <LayoutGrid className="h-5 w-5" />
              {activeChannel && (
                <span
                  className="hidden rounded px-1.5 py-0.5 text-[10px] font-black text-white sm:inline-block"
                  style={{ backgroundColor: activeChannel.accentColor }}
                >
                  {activeChannel.badgeText}
                </span>
              )}
            </button>

            {hubOpen && (
              <div className="absolute right-0 mt-3 w-72 rounded-lg border border-white/15 bg-[#181818]/98 p-3 shadow-2xl backdrop-blur-xl sm:w-80">
                <div className="mb-2.5 flex items-center justify-between px-1">
                  <span className="text-xs font-bold tracking-wider text-neutral-400 uppercase">
                    Select OTT Hub
                  </span>
                  {activeChannel && (
                    <Link
                      href={buildChannelHref(null)}
                      onClick={() => setHubOpen(false)}
                      className="text-[11px] font-semibold text-red-400 hover:text-red-300"
                    >
                      Reset
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={buildChannelHref(null)}
                    onClick={() => setHubOpen(false)}
                    className={`flex items-center justify-between rounded-md border p-2.5 transition ${
                      !activeChannel
                        ? "border-white bg-white/15 text-white"
                        : "border-white/10 bg-[#222222] text-neutral-300 hover:border-white/30 hover:text-white"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">All Hubs</div>
                      <div className="text-[10px] text-neutral-400">Unified Feed</div>
                    </div>
                    {!activeChannel && <Check className="h-4 w-4 text-white" />}
                  </Link>

                  {channels.map((ch) => {
                    const selected = activeChannel?.slug === ch.slug;
                    return (
                      <Link
                        key={ch.id}
                        href={buildChannelHref(ch.slug)}
                        onClick={() => setHubOpen(false)}
                        className={`flex items-center gap-2.5 rounded-md border p-2.5 transition ${
                          selected
                            ? "border-white bg-white/15 text-white"
                            : "border-white/10 bg-[#222222] text-neutral-300 hover:border-white/30 hover:text-white"
                        }`}
                      >
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-[10px] font-black text-white shadow"
                          style={{ backgroundColor: ch.accentColor }}
                        >
                          {ch.badgeText.slice(0, 4)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-white">
                            {ch.name}
                          </div>
                          <div className="truncate text-[10px] text-neutral-400">
                            {ch.tagline || "Licensed Hub"}
                          </div>
                        </div>
                      </Link>
                    );
                  })}

                  <Link
                    href="/live"
                    onClick={() => setHubOpen(false)}
                    className="col-span-2 flex items-center justify-between rounded-md border border-red-500/40 bg-red-600/15 p-2.5 text-white transition hover:bg-red-600/25"
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#e50914] animate-pulse" />
                      <div>
                        <div className="text-xs font-bold">Live TV India (Free-to-Air)</div>
                        <div className="text-[10px] text-neutral-300">
                          News, Movies, Music, Sports & Public TV
                        </div>
                      </div>
                    </div>
                    <span className="rounded bg-[#e50914] px-2 py-0.5 text-[10px] font-black">
                      LIVE
                    </span>
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Bell Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((p) => !p);
                setHubOpen(false);
                setBrowseOpen(false);
                setProfileOpen(false);
              }}
              aria-label="Notifications"
              className="relative p-1.5 text-white transition hover:text-neutral-300"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-0.5 right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#e50914] px-1 text-[10px] font-bold text-white">
                {notifCount}
              </span>
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-3 w-72 rounded-md border border-white/15 bg-[#181818]/98 shadow-2xl backdrop-blur-xl">
                <div className="border-b border-white/10 px-3.5 py-2.5 text-xs font-bold text-neutral-300 uppercase">
                  Recently Added
                </div>
                {notifications.length === 0 ? (
                  <div className="p-4 text-xs text-neutral-400">
                    New movies and episodes appear here automatically.
                  </div>
                ) : (
                  <div className="divide-y divide-white/10">
                    {notifications.slice(0, 4).map((n) => (
                      <Link
                        key={n.id}
                        href={`/watch/${n.slug}`}
                        onClick={() => setNotifOpen(false)}
                        className="flex items-center gap-3 p-3 transition hover:bg-white/10"
                      >
                        <img
                          src={n.posterUrl}
                          alt={n.title}
                          className="h-12 w-9 shrink-0 rounded object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-white">
                            {n.title}
                          </div>
                          <div className="text-[11px] text-neutral-400">
                            New {n.type === "SERIES" ? "Series" : "Movie"}{" "}
                            {n.year ? `• ${n.year}` : ""}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Red Profile Avatar Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((p) => !p);
                setHubOpen(false);
                setNotifOpen(false);
                setBrowseOpen(false);
              }}
              aria-label="Account & Menu"
              className="flex items-center gap-1.5"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded bg-[#e50914] shadow-md">
                <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none">
                  <circle cx="8.5" cy="9" r="1.5" fill="currentColor" />
                  <circle cx="15.5" cy="9" r="1.5" fill="currentColor" />
                  <path
                    d="M7 14.5c1.5 2 8.5 2 10 0"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <ChevronDown
                className={`hidden h-3.5 w-3.5 text-white transition-transform sm:block ${
                  profileOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-3 w-48 rounded-md border border-white/15 bg-[#181818]/98 py-1.5 text-xs shadow-2xl">
                <Link
                  href="/my-list"
                  onClick={() => setProfileOpen(false)}
                  className="block px-4 py-2 font-medium text-neutral-200 hover:bg-white/10"
                >
                  My List & Resume
                </Link>
                <Link
                  href="/search"
                  onClick={() => setProfileOpen(false)}
                  className="block px-4 py-2 font-medium text-neutral-200 hover:bg-white/10"
                >
                  Search Catalog
                </Link>
                <div className="my-1 h-px bg-white/10" />
                <Link
                  href="/admin"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 font-bold text-white hover:bg-white/10"
                >
                  <Settings className="h-3.5 w-3.5 text-red-400" />
                  <span>Admin CMS & TMDB</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
