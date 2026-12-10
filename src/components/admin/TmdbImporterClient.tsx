"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, DownloadCloud, Flame, Search, Sparkles } from "lucide-react";

interface TmdbSearchResult {
  tmdbId: number;
  type: "MOVIE" | "SERIES";
  title: string;
  overview: string;
  year: number | null;
  posterUrl: string;
  backdropUrl: string;
  voteAverage: number;
  importedId: string | null;
}

interface TmdbImporterClientProps {
  hasTmdbKey: boolean;
  channels: Array<{ id: string; name: string }>;
  categories: Array<{ id: string; name: string }>;
}

export function TmdbImporterClient({
  hasTmdbKey,
  channels,
  categories,
}: TmdbImporterClientProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [media, setMedia] = useState<"all" | "movie" | "tv">("all");
  const [loading, setLoading] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [results, setResults] = useState<TmdbSearchResult[]>([]);
  const [targetChannelId, setTargetChannelId] = useState(channels[0]?.id || "");
  const [targetCategoryIds, setTargetCategoryIds] = useState<string[]>(
    categories[0]?.id ? [categories[0].id] : []
  );
  const [streamDrafts, setStreamDrafts] = useState<Record<string, string>>({});

  async function fetchFromTmdb(listMode?: "trending" | "popular" | "top_rated") {
    setLoading(true);
    const sp = new URLSearchParams();
    if (listMode) {
      sp.set("list", listMode);
      sp.set("media", media === "tv" ? "tv" : "movie");
    } else {
      sp.set("q", query.trim());
      sp.set("media", media);
    }

    const res = await fetch(`/api/admin/tmdb?${sp.toString()}`);
    const data = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      toast.error(data.error || "Failed to fetch TMDB data");
      return;
    }
    setResults(data.results || []);
  }

  async function importItem(item: TmdbSearchResult) {
    const key = `${item.type}:${item.tmdbId}`;
    setImportingId(key);

    const res = await fetch("/api/admin/tmdb", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [
          {
            tmdbId: item.tmdbId,
            type: item.type,
            streamUrl: streamDrafts[key] || null,
            streamType: "HLS",
          },
        ],
        channelId: targetChannelId || null,
        categoryIds: targetCategoryIds,
        status: "PUBLISHED",
      }),
    });

    setImportingId(null);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.error || "Import failed");
      return;
    }

    const importedId = data.imported?.[0]?.id || "imported";
    setResults((prev) =>
      prev.map((r) =>
        r.tmdbId === item.tmdbId && r.type === item.type ? { ...r, importedId } : r
      )
    );
    toast.success(`Imported "${item.title}" with full metadata & episodes!`);
    router.refresh();
  }

  async function bulkImportVisible() {
    const pending = results.filter((r) => !r.importedId).slice(0, 10);
    if (pending.length === 0) {
      toast.info("All visible results are already imported.");
      return;
    }
    setImportingId("bulk");
    const res = await fetch("/api/admin/tmdb", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: pending.map((item) => ({
          tmdbId: item.tmdbId,
          type: item.type,
          streamUrl: streamDrafts[`${item.type}:${item.tmdbId}`] || null,
          streamType: "HLS",
        })),
        channelId: targetChannelId || null,
        categoryIds: targetCategoryIds,
        status: "PUBLISHED",
      }),
    });
    setImportingId(null);
    if (!res.ok) {
      toast.error("Bulk import failed");
      return;
    }
    toast.success(`Imported ${pending.length} titles from TMDB`);
    await fetchFromTmdb(query.trim() ? undefined : "trending");
    router.refresh();
  }

  function toggleCategory(id: string) {
    setTargetCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">TMDB Auto-Sync Importer</h1>
        <p className="mt-1 text-xs text-slate-400">
          Pull posters, backdrops, cast, trailers, and full TV seasons automatically via TMDB API, then attach your licensed HLS (.m3u8) streams.
        </p>
      </div>

      {!hasTmdbKey && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
          <div>
            <strong>TMDB API Key Required:</strong> Add a free TMDB API v3 key in{" "}
            <Link href="/admin/settings" className="underline font-bold">
              Admin Settings
            </Link>{" "}
            or <code className="rounded bg-black/40 px-1.5 py-0.5">.env</code> to enable automated catalog imports.
          </div>
          <Link
            href="/admin/settings"
            className="rounded-lg bg-amber-500 px-3 py-1.5 font-bold text-black hover:bg-amber-400"
          >
            Configure TMDB Key
          </Link>
        </div>
      )}

      {/* Search & Target Placement */}
      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#14141c] p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) fetchFromTmdb();
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-2">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search TMDB movies or TV series..."
              className="w-full bg-transparent text-sm text-white placeholder-slate-500 outline-none"
            />
          </div>
          <select
            value={media}
            onChange={(e) => setMedia(e.target.value as "all" | "movie" | "tv")}
            className="rounded-xl border border-white/10 bg-[#1b1b24] px-3 py-2 text-xs font-semibold text-white"
          >
            <option value="all">Movies & TV</option>
            <option value="movie">Movies</option>
            <option value="tv">TV Series</option>
          </select>
          <button
            type="submit"
            disabled={loading || !hasTmdbKey}
            className="rounded-xl bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Search TMDB"}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading || !hasTmdbKey}
            onClick={() => fetchFromTmdb("trending")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40"
          >
            <Flame className="h-3.5 w-3.5 text-orange-400" />
            <span>Load Trending</span>
          </button>
          <button
            type="button"
            disabled={loading || !hasTmdbKey}
            onClick={() => fetchFromTmdb("popular")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            <span>Load Popular</span>
          </button>
          {results.length > 0 && (
            <button
              type="button"
              disabled={importingId === "bulk"}
              onClick={bulkImportVisible}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              <DownloadCloud className="h-3.5 w-3.5" />
              <span>
                {importingId === "bulk" ? "Importing..." : "Bulk Import Top 10"}
              </span>
            </button>
          )}
        </div>

        {/* Target Hub & Categories */}
        <div className="grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-400 uppercase">
              Target OTT Hub
            </label>
            <select
              value={targetChannelId}
              onChange={(e) => setTargetChannelId(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#1b1b24] px-3 py-2 text-xs text-white"
            >
              <option value="">Unassigned</option>
              {channels.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-400 uppercase">
              Target Carousel Rows
            </label>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const active = targetCategoryIds.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                      active
                        ? "border-red-500 bg-red-600/20 text-white"
                        : "border-white/10 bg-black/30 text-slate-400"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {results.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((item) => {
            const key = `${item.type}:${item.tmdbId}`;
            const busy = importingId === key;
            return (
              <div
                key={key}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#14141c] p-4"
              >
                <div className="flex gap-3">
                  <img
                    src={item.posterUrl}
                    alt={item.title}
                    className="h-28 w-20 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold">
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-slate-200">
                        {item.type}
                      </span>
                      {item.year && <span className="text-slate-400">{item.year}</span>}
                      <span className="text-emerald-400">{item.voteAverage}%</span>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-bold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1 line-clamp-3 text-[11px] text-slate-400">
                      {item.overview || "No description"}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 border-t border-white/10 pt-3">
                  <input
                    type="text"
                    value={streamDrafts[key] || ""}
                    onChange={(e) =>
                      setStreamDrafts((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    placeholder="Optional licensed .m3u8 URL..."
                    className="w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-xs text-white placeholder-slate-500 outline-none"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => importItem(item)}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                        item.importedId
                          ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : "bg-white text-black hover:bg-slate-200"
                      }`}
                    >
                      {item.importedId ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Re-Sync Metadata</span>
                        </>
                      ) : (
                        <>
                          <DownloadCloud className="h-3.5 w-3.5" />
                          <span>{busy ? "Importing..." : "Import to Catalog"}</span>
                        </>
                      )}
                    </button>
                    {item.importedId && item.importedId !== "imported" && (
                      <Link
                        href={`/admin/titles/${item.importedId}`}
                        className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                      >
                        Edit
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
