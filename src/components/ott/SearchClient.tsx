"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Play, Search } from "lucide-react";
import type { CatalogTitleCard } from "@/lib/catalog";
import { OttNavbar, type NavbarChannel } from "./OttNavbar";
import { TitleDetailModal } from "./TitleDetailModal";

interface SearchClientProps {
  siteName: string;
  channels: NavbarChannel[];
  initialQuery: string;
  initialChannel: string;
  initialType: string;
  results: CatalogTitleCard[];
}

export function SearchClient({
  siteName,
  channels,
  initialQuery,
  initialChannel,
  initialType,
  results,
}: SearchClientProps) {
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);
  const [channel, setChannel] = useState(initialChannel);
  const [type, setType] = useState(initialType);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  function applyFilter(nextQ: string, nextChannel: string, nextType: string) {
    const sp = new URLSearchParams();
    if (nextQ.trim()) sp.set("q", nextQ.trim());
    if (nextChannel) sp.set("channel", nextChannel);
    if (nextType) sp.set("type", nextType);
    router.push(`/search?${sp.toString()}`);
  }

  return (
    <div className="min-h-screen bg-[#141414] text-white">
      <OttNavbar siteName={siteName} channels={channels} activeChannelSlug={channel || null} />

      <main className="mx-auto max-w-[1440px] space-y-8 px-4 pt-24 pb-20 sm:px-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilter(q, channel, type);
          }}
          className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#14141a] p-4 sm:flex-row sm:items-center"
        >
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search titles, genres, cast, keywords..."
              className="w-full bg-transparent text-sm text-white placeholder-slate-400 outline-none"
            />
          </div>

          <select
            value={channel}
            onChange={(e) => {
              setChannel(e.target.value);
              applyFilter(q, e.target.value, type);
            }}
            className="rounded-xl border border-white/15 bg-[#1b1b24] px-3.5 py-2.5 text-sm text-white outline-none"
          >
            <option value="">All OTT Hubs</option>
            {channels.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              applyFilter(q, channel, e.target.value);
            }}
            className="rounded-xl border border-white/15 bg-[#1b1b24] px-3.5 py-2.5 text-sm text-white outline-none"
          >
            <option value="">Movies & Series</option>
            <option value="MOVIE">Movies Only</option>
            <option value="SERIES">Series Only</option>
          </select>

          <button
            type="submit"
            className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-500"
          >
            Search
          </button>
        </form>

        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white">
            {initialQuery ? `Results for "${initialQuery}"` : "Explore Catalog"}
          </h1>
          <span className="text-xs text-slate-400">{results.length} found</span>
        </div>

        {results.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#14141a] p-12 text-center text-sm text-slate-400">
            No matching titles found. Try a different keyword or clear the hub filter.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {results.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className="group cursor-pointer overflow-hidden rounded-xl border border-white/10 bg-[#16161d] transition hover:border-white/30"
              >
                <div className="relative aspect-[2/3] w-full overflow-hidden">
                  <img
                    src={item.posterUrl}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  {item.channel && (
                    <span
                      className="absolute top-2 left-2 rounded px-1.5 py-0.5 text-[9px] font-extrabold text-white"
                      style={{ backgroundColor: item.channel.accentColor }}
                    >
                      {item.channel.badgeText}
                    </span>
                  )}
                  <Link
                    href={`/watch/${item.slug}`}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-2 bottom-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-black opacity-0 shadow-lg transition group-hover:opacity-100"
                    title="Play"
                  >
                    <Play className="h-4 w-4 fill-black ml-0.5" />
                  </Link>
                </div>
                <div className="p-3">
                  <div className="truncate text-sm font-bold text-white">{item.title}</div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                    <span className="font-semibold text-emerald-400">{item.matchScore}%</span>
                    {item.year && <span>{item.year}</span>}
                    <span>{item.type === "SERIES" ? "Series" : "Movie"}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <TitleDetailModal
        titleId={selectedId}
        onClose={() => setSelectedId(null)}
        onSelectTitle={(id) => setSelectedId(id)}
      />
    </div>
  );
}
