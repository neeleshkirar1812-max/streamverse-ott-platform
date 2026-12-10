"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Play,
  Plus,
  ThumbsUp,
  Tv,
} from "lucide-react";
import type { CatalogTitleCard, LiveChannelCard } from "@/lib/catalog";
import {
  getLikedIds,
  getMyList,
  getWatchProgressList,
  toggleLikedTitle,
  toggleMyList,
  type WatchProgressItem,
} from "@/lib/client-storage";

interface TitleRowProps {
  name: string;
  items: CatalogTitleCard[];
  isTopTen?: boolean;
  onSelectTitle: (id: string) => void;
}

export function TitleRow({ name, items, isTopTen = false, onSelectTitle }: TitleRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const syncLists = () => {
      setSavedIds(new Set(getMyList().map((x) => x.id)));
      setLikedIds(new Set(getLikedIds()));
    };
    syncLists();
    window.addEventListener("streamverse:mylist", syncLists);
    window.addEventListener("streamverse:likes", syncLists);
    return () => {
      window.removeEventListener("streamverse:mylist", syncLists);
      window.removeEventListener("streamverse:likes", syncLists);
    };
  }, []);

  function scrollBy(direction: "left" | "right") {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(360, el.clientWidth * 0.82);
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  }

  function handleQuickToggle(e: React.MouseEvent, item: CatalogTitleCard) {
    e.stopPropagation();
    toggleMyList({
      id: item.id,
      slug: item.slug,
      title: item.title,
      posterUrl: item.posterUrl,
      backdropUrl: item.backdropUrl,
      type: item.type,
      year: item.year,
      quality: item.quality,
    });
  }

  function handleLikeToggle(e: React.MouseEvent, id: string) {
    e.stopPropagation();
    toggleLikedTitle(id);
  }

  if (items.length === 0) return null;
  const visibleItems = isTopTen ? items.slice(0, 10) : items;

  return (
    <section className="group/row relative space-y-2">
      <div className="flex items-baseline justify-between px-4 sm:px-10">
        <h2 className="text-base font-bold tracking-tight text-[#e5e5e5] transition group-hover/row:text-white sm:text-xl">
          {name}
        </h2>
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => scrollBy("left")}
          aria-label={`Scroll ${name} left`}
          className="absolute left-0 top-0 bottom-0 z-30 hidden w-12 items-center justify-center bg-black/60 text-white opacity-0 transition group-hover/row:opacity-100 hover:bg-black/80 md:flex"
        >
          <ChevronLeft className="h-8 w-8" />
        </button>

        <div
          ref={scrollerRef}
          className="no-scrollbar flex gap-2.5 overflow-x-auto scroll-smooth px-4 py-3 sm:gap-3 sm:px-10"
        >
          {visibleItems.map((item, idx) => {
            const isSaved = savedIds.has(item.id);
            const isLiked = likedIds.has(item.id);
            const genreTags = item.genres
              .split(",")
              .map((g) => g.trim())
              .filter(Boolean)
              .slice(0, 3);

            return (
              <div
                key={item.id}
                onClick={() => onSelectTitle(item.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectTitle(item.id);
                  }
                }}
                className={`group/card relative shrink-0 cursor-pointer transition-all duration-300 hover:z-20 hover:scale-[1.06] ${
                  isTopTen
                    ? "flex items-end w-[210px] sm:w-[245px]"
                    : "w-[148px] sm:w-[178px]"
                }`}
              >
                {isTopTen && (
                  <span className="top10-stroke -mr-5 select-none text-[112px] font-black leading-[0.78] sm:text-[134px]">
                    {idx + 1}
                  </span>
                )}

                <div
                  className={`relative overflow-hidden rounded bg-[#181818] shadow-xl ring-1 ring-white/10 transition group-hover/card:ring-white/40 ${
                    isTopTen ? "aspect-[2/3] w-[142px] sm:w-[162px]" : "aspect-[2/3] w-full"
                  }`}
                >
                  <img
                    src={item.posterUrl}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover/card:brightness-75"
                  />

                  {/* Top Corner Hub Badge (Akira style corner mark) */}
                  <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                    {item.channel ? (
                      <span
                        className="rounded-sm px-1.5 py-0.5 text-[9px] font-black tracking-wider text-white uppercase shadow"
                        style={{ backgroundColor: item.channel.accentColor }}
                      >
                        {item.channel.badgeText}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span className="rounded-sm bg-black/75 px-1.5 py-0.5 text-[9px] font-bold text-neutral-200">
                      {item.quality}
                    </span>
                  </div>

                  {/* Akira Hover Action Overlay */}
                  <div className="absolute inset-x-0 bottom-0 flex flex-col justify-end bg-gradient-to-t from-[#181818] via-[#181818]/92 to-transparent p-3 opacity-0 transition-opacity duration-200 group-hover/card:opacity-100">
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/watch/${item.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-black transition hover:bg-neutral-200"
                        title="Play"
                      >
                        <Play className="h-3.5 w-3.5 fill-black ml-0.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={(e) => handleQuickToggle(e, item)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/40 bg-[#2a2a2a]/80 text-white transition hover:border-white"
                        title={isSaved ? "Remove from My List" : "Add to My List"}
                      >
                        {isSaved ? (
                          <Check className="h-3.5 w-3.5 text-[#46d369]" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleLikeToggle(e, item.id)}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full border transition ${
                          isLiked
                            ? "border-[#46d369] bg-[#46d369]/20 text-[#46d369]"
                            : "border-white/40 bg-[#2a2a2a]/80 text-white hover:border-white"
                        }`}
                        title="Like"
                      >
                        <ThumbsUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTitle(item.id);
                        }}
                        className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/40 bg-[#2a2a2a]/80 text-white transition hover:border-white"
                        title="More Info"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 truncate text-xs font-bold text-white">
                      {item.title}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                      <span className="text-[#46d369]">{item.matchScore}% Match</span>
                      <span className="border border-white/30 px-1 text-[9px] text-neutral-200">
                        {item.maturityRating}
                      </span>
                      {item.runtime && (
                        <span className="text-neutral-300">{item.runtime}</span>
                      )}
                    </div>
                    {genreTags.length > 0 && (
                      <div className="mt-0.5 truncate text-[10px] text-neutral-400">
                        {genreTags.join(" • ")}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollBy("right")}
          aria-label={`Scroll ${name} right`}
          className="absolute right-0 top-0 bottom-0 z-30 hidden w-12 items-center justify-center bg-black/60 text-white opacity-0 transition group-hover/row:opacity-100 hover:bg-black/80 md:flex"
        >
          <ChevronRight className="h-8 w-8" />
        </button>
      </div>
    </section>
  );
}

export function ContinueWatchingRow() {
  const [items, setItems] = useState<WatchProgressItem[]>([]);

  useEffect(() => {
    const sync = () => setItems(getWatchProgressList());
    sync();
    window.addEventListener("streamverse:progress", sync);
    return () => window.removeEventListener("streamverse:progress", sync);
  }, []);

  if (items.length === 0) return null;

  return (
    <section className="space-y-2">
      <div className="px-4 sm:px-10">
        <h2 className="text-base font-bold tracking-tight text-[#e5e5e5] sm:text-xl">
          Continue Watching
        </h2>
      </div>
      <div className="no-scrollbar flex gap-2.5 overflow-x-auto px-4 py-2 sm:gap-3 sm:px-10">
        {items.map((item) => {
          const pct =
            item.durationSeconds > 0
              ? Math.min(100, Math.max(4, (item.progressSeconds / item.durationSeconds) * 100))
              : 15;
          const query = new URLSearchParams();
          if (item.seasonNumber) query.set("s", String(item.seasonNumber));
          if (item.episodeNumber) query.set("e", String(item.episodeNumber));
          query.set("t", String(Math.floor(item.progressSeconds)));

          return (
            <Link
              key={item.id}
              href={`/watch/${item.slug}?${query.toString()}`}
              className="group relative w-[220px] shrink-0 overflow-hidden rounded bg-[#181818] ring-1 ring-white/10 transition hover:scale-[1.03] hover:ring-white/35 sm:w-[265px]"
            >
              <div className="relative aspect-video w-full overflow-hidden">
                <img
                  src={item.backdropUrl}
                  alt={item.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:brightness-75"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-3 pt-5 pb-2">
                  <div className="truncate text-xs font-bold text-white">{item.title}</div>
                  <div className="truncate text-[10px] text-neutral-300">
                    {item.seasonNumber && item.episodeNumber
                      ? `S${item.seasonNumber} E${item.episodeNumber}${item.episodeName ? ` • ${item.episodeName}` : ""}`
                      : "Resume"}
                  </div>
                </div>
                <div className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-black/70 text-white shadow-xl">
                    <Play className="h-5 w-5 fill-white ml-0.5" />
                  </span>
                </div>
              </div>
              <div className="h-1 w-full bg-neutral-700">
                <div className="h-full bg-[#e50914]" style={{ width: `${pct}%` }} />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function LiveTvRow({ channels }: { channels: LiveChannelCard[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (channels.length === 0) return null;

  function scrollBy(direction: "left" | "right") {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(360, el.clientWidth * 0.8);
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  }

  return (
    <section className="group/row relative space-y-2">
      <div className="flex items-center justify-between px-4 sm:px-10">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1 rounded bg-[#e50914] px-2 py-0.5 text-[10px] font-black tracking-wider text-white uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
            LIVE
          </span>
          <h2 className="text-base font-bold tracking-tight text-[#e5e5e5] sm:text-xl">
            Live TV India — Free-to-Air Channels
          </h2>
        </div>
        <Link
          href="/live"
          className="text-xs font-semibold text-neutral-300 hover:text-white"
        >
          All {channels.length} Channels →
        </Link>
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => scrollBy("left")}
          aria-label="Scroll Live TV left"
          className="absolute left-0 top-0 bottom-0 z-30 hidden w-12 items-center justify-center bg-black/60 text-white opacity-0 transition group-hover/row:opacity-100 hover:bg-black/80 md:flex"
        >
          <ChevronLeft className="h-8 w-8" />
        </button>

        <div
          ref={scrollerRef}
          className="no-scrollbar flex gap-2.5 overflow-x-auto scroll-smooth px-4 py-2 sm:gap-3 sm:px-10"
        >
          {channels.slice(0, 24).map((ch, idx) => (
            <Link
              key={ch.id}
              href={`/live?channel=${encodeURIComponent(ch.slug)}`}
              className="group/card relative w-[185px] shrink-0 overflow-hidden rounded bg-[#181818] ring-1 ring-white/10 transition hover:z-20 hover:scale-[1.05] hover:ring-white/40 sm:w-[215px]"
            >
              <div className="relative flex aspect-video w-full items-center justify-center bg-gradient-to-br from-neutral-100 to-neutral-300 p-4">
                {ch.logoUrl ? (
                  <img
                    src={ch.logoUrl}
                    alt={ch.name}
                    loading={idx < 8 ? "eager" : "lazy"}
                    className="max-h-full max-w-full object-contain transition duration-300 group-hover/card:scale-105"
                  />
                ) : (
                  <Tv className="h-10 w-10 text-neutral-700" />
                )}
                <span className="absolute top-2 left-2 rounded bg-[#e50914] px-1.5 py-0.5 text-[9px] font-black text-white">
                  LIVE
                </span>
                <span className="absolute top-2 right-2 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-bold text-white">
                  {ch.group}
                </span>
                <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition group-hover/card:opacity-100">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-xl">
                    <Play className="h-4 w-4 fill-black ml-0.5" />
                  </span>
                </div>
              </div>
              <div className="p-2.5">
                <div className="truncate text-xs font-bold text-white">{ch.name}</div>
                <div className="text-[10px] text-neutral-400">Free-to-Air • India</div>
              </div>
            </Link>
          ))}
        </div>

        <button
          type="button"
          onClick={() => scrollBy("right")}
          aria-label="Scroll Live TV right"
          className="absolute right-0 top-0 bottom-0 z-30 hidden w-12 items-center justify-center bg-black/60 text-white opacity-0 transition group-hover/row:opacity-100 hover:bg-black/80 md:flex"
        >
          <ChevronRight className="h-8 w-8" />
        </button>
      </div>
    </section>
  );
}
