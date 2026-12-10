"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Info, Play, Plus } from "lucide-react";
import type { CatalogTitleCard } from "@/lib/catalog";
import { isInMyList, toggleMyList } from "@/lib/client-storage";

interface HeroBillboardProps {
  title: CatalogTitleCard;
  onMoreInfo: (id: string) => void;
}

export function HeroBillboard({ title, onMoreInfo }: HeroBillboardProps) {
  const [inList, setInList] = useState(false);

  useEffect(() => {
    const sync = () => setInList(isInMyList(title.id));
    sync();
    window.addEventListener("streamverse:mylist", sync);
    return () => window.removeEventListener("streamverse:mylist", sync);
  }, [title.id]);

  function handleToggleList() {
    const res = toggleMyList({
      id: title.id,
      slug: title.slug,
      title: title.title,
      posterUrl: title.posterUrl,
      backdropUrl: title.backdropUrl,
      type: title.type,
      year: title.year,
      quality: title.quality,
    });
    setInList(res.saved);
  }

  return (
    <section className="relative h-[70vh] min-h-[470px] max-h-[700px] w-full overflow-hidden">
      {/* Full-bleed Backdrop */}
      <img
        src={title.backdropUrl}
        alt={title.title}
        className="absolute inset-0 h-full w-full object-cover object-center scale-[1.02]"
      />

      {/* Classic Akira vignette + bottom fade into #141414 */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#141414]/95 via-[#141414]/50 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/25 to-black/30" />

      {/* Content */}
      <div className="relative z-10 mx-auto flex h-full max-w-[1600px] flex-col justify-end px-4 pb-20 sm:px-10 sm:pb-24">
        <div className="max-w-xl space-y-3.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-wide">
            {title.channel && (
              <span
                className="rounded px-2 py-0.5 text-[11px] font-black tracking-wider text-white uppercase shadow"
                style={{ backgroundColor: title.channel.accentColor }}
              >
                {title.channel.name}
              </span>
            )}
            <span className="tracking-[0.22em] text-neutral-300 uppercase">
              {title.type === "SERIES" ? "SERIES" : "FILM"}
            </span>
          </div>

          <h1 className="text-4xl font-black tracking-tight text-white drop-shadow-xl sm:text-6xl">
            {title.title}
          </h1>

          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-neutral-200 sm:text-sm">
            <span className="font-bold text-[#46d369]">{title.matchScore}% Match</span>
            {title.year && <span>{title.year}</span>}
            {title.runtime && <span>{title.runtime}</span>}
            <span className="rounded border border-white/35 px-1.5 py-0.5 text-[11px]">
              {title.quality}
            </span>
          </div>

          <p className="line-clamp-3 text-sm leading-relaxed text-neutral-200 drop-shadow sm:text-base">
            {title.overview}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={`/watch/${title.slug}`}
              className="inline-flex items-center gap-2 rounded bg-white px-6 py-2.5 text-sm font-bold text-black shadow-lg transition hover:bg-white/85 sm:text-base"
            >
              <Play className="h-5 w-5 fill-black" />
              <span>Play</span>
            </Link>

            <button
              type="button"
              onClick={() => onMoreInfo(title.id)}
              className="inline-flex items-center gap-2 rounded bg-[#6d6d6e]/75 px-6 py-2.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-[#6d6d6e]/55 sm:text-base"
            >
              <Info className="h-5 w-5" />
              <span>More Info</span>
            </button>

            <button
              type="button"
              onClick={handleToggleList}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/50 bg-black/40 text-white transition hover:border-white hover:bg-black/70"
              title={inList ? "Remove from My List" : "Add to My List"}
              aria-label={inList ? "Remove from My List" : "Add to My List"}
            >
              {inList ? <Check className="h-5 w-5 text-[#46d369]" /> : <Plus className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Right-Edge Maturity Rating Strip (Akira Signature) */}
      <div className="absolute right-0 bottom-20 z-20 hidden border-l-[3px] border-white/85 bg-zinc-900/75 py-1.5 pr-8 pl-3 text-xs font-semibold tracking-wide text-white backdrop-blur-sm sm:block sm:bottom-24">
        {title.maturityRating}
      </div>
    </section>
  );
}
