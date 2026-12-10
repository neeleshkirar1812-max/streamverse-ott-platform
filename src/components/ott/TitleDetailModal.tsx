"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Film, Play, Plus, ThumbsUp, Tv, X } from "lucide-react";
import type { CatalogTitleCard } from "@/lib/catalog";
import {
  isInMyList,
  isLikedTitle,
  toggleLikedTitle,
  toggleMyList,
} from "@/lib/client-storage";

interface EpisodeItem {
  id: string;
  seasonNumber: number;
  episodeNumber: number;
  name: string;
  overview: string;
  runtime: string | null;
  thumbUrl: string | null;
  streamUrl: string | null;
}

interface TitleDetailResponse {
  id: string;
  slug: string;
  type: string;
  title: string;
  overview: string;
  tagline: string | null;
  year: number | null;
  runtime: string | null;
  maturityRating: string;
  matchScore: number;
  quality: string;
  languages: string;
  genres: string;
  cast: string;
  director: string | null;
  moodTags: string | null;
  posterUrl: string;
  backdropUrl: string;
  trailerKey: string | null;
  streamUrl: string | null;
  watchUrl: string | null;
  channel: {
    id: string;
    name: string;
    slug: string;
    accentColor: string;
    badgeText: string;
  } | null;
  episodes: EpisodeItem[];
  suggestions: CatalogTitleCard[];
}

interface TitleDetailModalProps {
  titleId: string | null;
  onClose: () => void;
  onSelectTitle: (id: string) => void;
}

export function TitleDetailModal({
  titleId,
  onClose,
  onSelectTitle,
}: TitleDetailModalProps) {
  const [detail, setDetail] = useState<TitleDetailResponse | null>(null);
  const [showTrailer, setShowTrailer] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [inList, setInList] = useState(false);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    if (!titleId) return;

    let cancelled = false;
    fetch(`/api/public/titles/${encodeURIComponent(titleId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: TitleDetailResponse | null) => {
        if (cancelled || !data) return;
        setDetail(data);
        setShowTrailer(false);
        setInList(isInMyList(data.id));
        setLiked(isLikedTitle(data.id));
        const firstSeason = data.episodes[0]?.seasonNumber || 1;
        setSelectedSeason(firstSeason);
      })
      .catch(() => null);

    return () => {
      cancelled = true;
    };
  }, [titleId]);

  const activeDetail = detail && detail.id === titleId ? detail : null;
  const loading = Boolean(titleId) && !activeDetail;

  useEffect(() => {
    if (!titleId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [titleId, onClose]);

  const seasons = useMemo(() => {
    if (!activeDetail) return [];
    return Array.from(new Set(activeDetail.episodes.map((e) => e.seasonNumber))).sort(
      (a, b) => a - b
    );
  }, [activeDetail]);

  const seasonEpisodes = useMemo(() => {
    if (!activeDetail) return [];
    return activeDetail.episodes.filter((e) => e.seasonNumber === selectedSeason);
  }, [activeDetail, selectedSeason]);

  if (!titleId) return null;

  function handleToggleList() {
    if (!activeDetail) return;
    const res = toggleMyList({
      id: activeDetail.id,
      slug: activeDetail.slug,
      title: activeDetail.title,
      posterUrl: activeDetail.posterUrl,
      backdropUrl: activeDetail.backdropUrl,
      type: activeDetail.type,
      year: activeDetail.year,
      quality: activeDetail.quality,
    });
    setInList(res.saved);
  }

  function handleToggleLike() {
    if (!activeDetail) return;
    setLiked(toggleLikedTitle(activeDetail.id));
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-2 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative my-4 w-full max-w-[880px] overflow-hidden rounded-lg bg-[#181818] text-white shadow-2xl ring-1 ring-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-[#181818]/90 text-white ring-1 ring-white/20 transition hover:bg-black"
        >
          <X className="h-5 w-5" />
        </button>

        {loading || !activeDetail ? (
          <div className="flex h-96 items-center justify-center">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#e50914] border-t-transparent" />
          </div>
        ) : (
          <>
            {/* Top 16:9 Media Hero (exact NetMirror / Akira modal top) */}
            <div className="relative aspect-video w-full bg-black">
              {showTrailer && activeDetail.trailerKey ? (
                <iframe
                  src={`https://www.youtube.com/embed/${activeDetail.trailerKey}?autoplay=1&rel=0`}
                  title={`${activeDetail.title} Trailer`}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              ) : (
                <>
                  <img
                    src={activeDetail.backdropUrl}
                    alt={activeDetail.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-[#181818]/25 to-transparent" />

                  <div className="absolute inset-x-0 bottom-0 p-6 sm:px-10 sm:pb-8">
                    <div className="mb-2 flex items-center gap-2">
                      {activeDetail.channel && (
                        <span
                          className="rounded-sm px-2 py-0.5 text-[10px] font-black tracking-wider text-white uppercase"
                          style={{ backgroundColor: activeDetail.channel.accentColor }}
                        >
                          {activeDetail.channel.name}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold tracking-widest text-neutral-300 uppercase">
                        {activeDetail.type === "SERIES" ? (
                          <Tv className="h-3.5 w-3.5" />
                        ) : (
                          <Film className="h-3.5 w-3.5" />
                        )}
                        {activeDetail.type === "SERIES" ? "Series" : "Film"}
                      </span>
                    </div>

                    <h2 className="text-3xl font-black tracking-tight text-white drop-shadow-lg sm:text-5xl">
                      {activeDetail.title}
                    </h2>

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <Link
                        href={`/watch/${activeDetail.slug}`}
                        className="inline-flex items-center gap-2 rounded bg-white px-6 py-2 text-sm font-bold text-black transition hover:bg-white/85 sm:text-base"
                      >
                        <Play className="h-5 w-5 fill-black" />
                        <span>Play</span>
                      </Link>

                      <button
                        type="button"
                        onClick={handleToggleList}
                        title={inList ? "Remove from My List" : "Add to My List"}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/50 bg-[#2a2a2a]/70 text-white transition hover:border-white"
                      >
                        {inList ? (
                          <Check className="h-5 w-5 text-[#46d369]" />
                        ) : (
                          <Plus className="h-5 w-5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleLike}
                        title="I like this"
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-full border-2 transition ${
                          liked
                            ? "border-[#46d369] bg-[#46d369]/20 text-[#46d369]"
                            : "border-white/50 bg-[#2a2a2a]/70 text-white hover:border-white"
                        }`}
                      >
                        <ThumbsUp className="h-4 w-4" />
                      </button>

                      {activeDetail.trailerKey && (
                        <button
                          type="button"
                          onClick={() => setShowTrailer(true)}
                          className="rounded border border-white/30 bg-black/50 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/15"
                        >
                          Trailer
                        </button>
                      )}

                      {activeDetail.watchUrl && (
                        <a
                          href={activeDetail.watchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                        >
                          Official OTT Link
                        </a>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Recently Added Strip */}
            <div className="flex justify-center pt-1">
              <span className="rounded bg-[#e50914] px-3 py-1 text-xs font-extrabold tracking-wide text-white shadow">
                Recently added
              </span>
            </div>

            {/* 2-Column Metadata Grid */}
            <div className="grid gap-6 px-6 py-6 sm:grid-cols-12 sm:px-10">
              <div className="space-y-3 sm:col-span-7">
                <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  <span className="font-bold text-[#46d369]">
                    {activeDetail.matchScore}% match
                  </span>
                  {activeDetail.year && (
                    <span className="text-neutral-200">{activeDetail.year}</span>
                  )}
                  {activeDetail.runtime && (
                    <span className="text-neutral-200">{activeDetail.runtime}</span>
                  )}
                  <span className="rounded border border-neutral-500 px-1.5 py-0.5 text-[11px] font-bold text-neutral-200">
                    {activeDetail.quality}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-neutral-300">
                  <span className="border border-neutral-400 px-1.5 py-0.5 font-bold text-white">
                    {activeDetail.maturityRating}
                  </span>
                  <span>{activeDetail.languages}</span>
                </div>

                <p className="pt-1 text-sm leading-relaxed text-neutral-200">
                  {activeDetail.overview || "No description available."}
                </p>
              </div>

              <div className="space-y-2.5 text-xs leading-relaxed sm:col-span-5">
                {activeDetail.cast && (
                  <div>
                    <span className="text-neutral-500">Cast: </span>
                    <span className="text-neutral-200">{activeDetail.cast}</span>
                  </div>
                )}
                {activeDetail.genres && (
                  <div>
                    <span className="text-neutral-500">Genres: </span>
                    <span className="text-neutral-200">{activeDetail.genres}</span>
                  </div>
                )}
                {activeDetail.moodTags && (
                  <div>
                    <span className="text-neutral-500">
                      This {activeDetail.type === "SERIES" ? "Show" : "Movie"} is:{" "}
                    </span>
                    <span className="text-neutral-200">{activeDetail.moodTags}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Episodes List */}
            {activeDetail.episodes.length > 0 && (
              <div className="border-t border-white/10 px-6 py-6 sm:px-10">
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h3 className="text-xl font-bold text-white">Episodes</h3>
                  {seasons.length > 1 && (
                    <select
                      value={selectedSeason}
                      onChange={(e) => setSelectedSeason(Number(e.target.value))}
                      className="rounded border border-neutral-600 bg-[#242424] px-3.5 py-1.5 text-sm font-semibold text-white outline-none"
                    >
                      {seasons.map((s) => (
                        <option key={s} value={s}>
                          Season {s}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="divide-y divide-white/10">
                  {seasonEpisodes.map((ep) => (
                    <Link
                      key={ep.id}
                      href={`/watch/${activeDetail.slug}?s=${ep.seasonNumber}&e=${ep.episodeNumber}`}
                      className="group flex flex-col gap-3 rounded px-3 py-4 transition hover:bg-[#2a2a2a]/60 sm:flex-row sm:items-center"
                    >
                      <div className="w-7 shrink-0 text-center text-xl font-medium text-neutral-400">
                        {ep.episodeNumber}
                      </div>
                      <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded bg-black sm:w-36">
                        <img
                          src={ep.thumbUrl || activeDetail.backdropUrl}
                          alt={ep.name}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition group-hover:opacity-100">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white bg-black/60">
                            <Play className="h-4 w-4 fill-white text-white ml-0.5" />
                          </span>
                        </div>
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold text-white">
                            {ep.name}
                          </span>
                          <span className="shrink-0 text-xs font-medium text-neutral-300">
                            {ep.runtime || "45m"}
                          </span>
                        </div>
                        <p className="line-clamp-2 text-xs text-neutral-400">
                          {ep.overview || "Stream this episode."}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* More Like This */}
            {activeDetail.suggestions.length > 0 && (
              <div className="border-t border-white/10 px-6 py-6 sm:px-10">
                <h3 className="mb-4 text-xl font-bold text-white">More Like This</h3>
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
                  {activeDetail.suggestions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onSelectTitle(s.id)}
                      className="group overflow-hidden rounded bg-[#2f2f2f] text-left transition hover:bg-[#383838]"
                    >
                      <div className="relative aspect-video w-full overflow-hidden">
                        <img
                          src={s.backdropUrl}
                          alt={s.title}
                          className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                        <span className="absolute top-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {s.runtime || s.quality}
                        </span>
                        <div className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition group-hover:opacity-100">
                          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white bg-black/70">
                            <Play className="h-4 w-4 fill-white text-white ml-0.5" />
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1.5 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#46d369]">
                            {s.matchScore}% Match
                          </span>
                          <span className="border border-neutral-500 px-1 text-[10px] text-neutral-200">
                            {s.maturityRating}
                          </span>
                        </div>
                        <div className="truncate text-sm font-bold text-white">
                          {s.title}
                        </div>
                        <p className="line-clamp-3 text-xs leading-relaxed text-neutral-300">
                          {s.overview}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* About Footer Section (Classic Akira Modal End) */}
            <div className="border-t border-white/10 px-6 py-6 text-xs text-neutral-400 sm:px-10">
              <h3 className="mb-3 text-lg font-bold text-white">
                About {activeDetail.title}
              </h3>
              <div className="space-y-1.5">
                {activeDetail.director && (
                  <div>
                    <span className="text-neutral-500">Director: </span>
                    <span className="text-neutral-200">{activeDetail.director}</span>
                  </div>
                )}
                {activeDetail.cast && (
                  <div>
                    <span className="text-neutral-500">Cast: </span>
                    <span className="text-neutral-200">{activeDetail.cast}</span>
                  </div>
                )}
                {activeDetail.genres && (
                  <div>
                    <span className="text-neutral-500">Genres: </span>
                    <span className="text-neutral-200">{activeDetail.genres}</span>
                  </div>
                )}
                <div>
                  <span className="text-neutral-500">Maturity Rating: </span>
                  <span className="border border-neutral-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {activeDetail.maturityRating}
                  </span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
