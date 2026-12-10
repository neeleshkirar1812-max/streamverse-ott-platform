"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { CatalogRow, CatalogTitleCard, LiveChannelCard } from "@/lib/catalog";
import { OttNavbar, type NavbarChannel, type NavbarNotification } from "./OttNavbar";
import { HeroBillboard } from "./HeroBillboard";
import { ContinueWatchingRow, LiveTvRow, TitleRow } from "./TitleRow";
import { TitleDetailModal } from "./TitleDetailModal";

interface StorefrontShellProps {
  siteName: string;
  tagline: string;
  noticeBanner?: string;
  channels: NavbarChannel[];
  activeChannelSlug?: string | null;
  featured: CatalogTitleCard | null;
  rows: CatalogRow[];
  liveChannels?: LiveChannelCard[];
  pageHeading?: string;
}

export function StorefrontShell({
  siteName,
  tagline,
  noticeBanner,
  channels,
  activeChannelSlug,
  featured,
  rows,
  liveChannels = [],
  pageHeading,
}: StorefrontShellProps) {
  const [selectedTitleId, setSelectedTitleId] = useState<string | null>(null);
  const activeChannel = channels.find((c) => c.slug === activeChannelSlug) || null;

  const notifications = useMemo<NavbarNotification[]>(() => {
    const seen = new Set<string>();
    const list: NavbarNotification[] = [];
    for (const row of rows) {
      for (const item of row.items) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          list.push({
            id: item.id,
            slug: item.slug,
            title: item.title,
            posterUrl: item.posterUrl,
            year: item.year,
            type: item.type,
          });
        }
        if (list.length >= 4) return list;
      }
    }
    return list;
  }, [rows]);

  return (
    <div className="min-h-screen bg-[#141414] text-white">
      <OttNavbar
        siteName={siteName}
        channels={channels}
        activeChannelSlug={activeChannelSlug}
        notifications={notifications}
      />

      {featured ? (
        <HeroBillboard title={featured} onMoreInfo={setSelectedTitleId} />
      ) : (
        <div className="mx-auto max-w-[1600px] px-4 pt-28 pb-10 sm:px-10">
          <h1 className="text-3xl font-black text-white">{pageHeading || siteName}</h1>
          <p className="mt-2 text-sm text-neutral-400">
            No published titles found in this hub yet. Import titles from TMDB or add one in Admin CMS.
          </p>
        </div>
      )}

      <main
        className={`relative z-20 space-y-8 pb-20 sm:space-y-9 ${
          featured ? "-mt-12 sm:-mt-14" : ""
        }`}
      >
        {(pageHeading || activeChannel || noticeBanner) && (
          <div className="mx-auto max-w-[1600px] space-y-2.5 px-4 sm:px-10">
            {noticeBanner && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-red-500/35 bg-[#1b1416]/90 px-4 py-2.5 text-xs text-neutral-200 shadow-lg backdrop-blur">
                <div>
                  <span className="mr-2 rounded bg-[#e50914] px-2 py-0.5 text-[10px] font-black tracking-wider text-white uppercase">
                    Important Note
                  </span>
                  <span>{noticeBanner}</span>
                </div>
                <Link
                  href="/admin"
                  className="shrink-0 text-[11px] font-bold text-red-400 hover:text-red-300"
                >
                  Admin CMS →
                </Link>
              </div>
            )}
            {(pageHeading || activeChannel) && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#181818]/90 px-4 py-2.5 ring-1 ring-white/10 backdrop-blur">
                <div className="flex items-center gap-2.5">
                  {activeChannel && (
                    <span
                      className="rounded px-2 py-0.5 text-[11px] font-black text-white"
                      style={{ backgroundColor: activeChannel.accentColor }}
                    >
                      {activeChannel.badgeText}
                    </span>
                  )}
                  <span className="text-sm font-bold text-white">
                    {activeChannel ? activeChannel.name : pageHeading}
                  </span>
                  {activeChannel?.tagline && (
                    <span className="hidden text-xs text-neutral-400 sm:inline">
                      — {activeChannel.tagline}
                    </span>
                  )}
                </div>
                {activeChannel && (
                  <Link
                    href="/"
                    className="text-xs font-semibold text-[#e50914] hover:underline"
                  >
                    Show All Hubs
                  </Link>
                )}
              </div>
            )}
          </div>
        )}

        <ContinueWatchingRow />

        {liveChannels.length > 0 && <LiveTvRow channels={liveChannels} />}

        {rows.map((row) => (
          <TitleRow
            key={row.id}
            name={row.name}
            items={row.items}
            isTopTen={row.isTopTen}
            onSelectTitle={setSelectedTitleId}
          />
        ))}
      </main>

      <footer className="border-t border-white/10 bg-[#111111] py-12 text-xs text-neutral-400">
        <div className="mx-auto max-w-[1100px] space-y-6 px-4 sm:px-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-base font-black tracking-wider text-[#e50914] uppercase">
              {siteName}
            </span>
            <span>{tagline}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Link href="/" className="hover:underline">Home</Link>
            <Link href="/live" className="hover:underline text-red-400 font-semibold">Live TV India</Link>
            <Link href="/movies" className="hover:underline">Movies</Link>
            <Link href="/series" className="hover:underline">TV Series</Link>
            <Link href="/my-list" className="hover:underline">My List</Link>
            <Link href="/search" className="hover:underline">Search Catalog</Link>
            <Link href="/admin" className="hover:underline text-neutral-200 font-semibold">Admin CMS</Link>
            <Link href="/admin/live" className="hover:underline">M3U Live Importer</Link>
          </div>
          <div className="text-[11px] text-neutral-500">
            © {new Date().getFullYear()} {siteName}. Multi-Hub OTT Platform with TMDB Sync & HLS Streaming.
          </div>
        </div>
      </footer>

      <TitleDetailModal
        titleId={selectedTitleId}
        onClose={() => setSelectedTitleId(null)}
        onSelectTitle={(id) => setSelectedTitleId(id)}
      />
    </div>
  );
}
