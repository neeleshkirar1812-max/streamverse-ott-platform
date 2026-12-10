"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DownloadCloud, ExternalLink, Pencil, Plus, Search, Trash2 } from "lucide-react";

interface TitleRowItem {
  id: string;
  slug: string;
  title: string;
  type: string;
  year: number | null;
  quality: string;
  streamUrl: string | null;
  streamType: string;
  status: string;
  isFeatured: boolean;
  posterUrl: string;
  channel: { id: string; name: string; accentColor: string } | null;
  _count: { episodes: number };
}

interface TitlesManagerClientProps {
  initialTitles: TitleRowItem[];
}

export function TitlesManagerClient({ initialTitles }: TitlesManagerClientProps) {
  const router = useRouter();
  const [titles, setTitles] = useState(initialTitles);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("ALL");
  const [filterStream, setFilterStream] = useState("ALL");

  const filtered = titles.filter((t) => {
    const q = search.trim().toLowerCase();
    if (q && !t.title.toLowerCase().includes(q) && !t.slug.toLowerCase().includes(q)) {
      return false;
    }
    if (filterType !== "ALL" && t.type !== filterType) return false;
    if (filterStream === "READY" && !t.streamUrl) return false;
    if (filterStream === "MISSING" && t.streamUrl) return false;
    return true;
  });

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}" permanently?`)) return;
    const res = await fetch(`/api/admin/titles/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Failed to delete title");
      return;
    }
    setTitles((prev) => prev.filter((x) => x.id !== id));
    toast.success("Title deleted");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Titles & Licensed Streams</h1>
          <p className="mt-1 text-xs text-slate-400">
            Attach licensed HLS (.m3u8) / MP4 stream URLs, subtitles, and manage series episodes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/tmdb"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
          >
            <DownloadCloud className="h-4 w-4" />
            <span>TMDB Import</span>
          </Link>
          <Link
            href="/admin/titles/new"
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500"
          >
            <Plus className="h-4 w-4" />
            <span>New Title</span>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#14141c] p-4 sm:flex-row">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-2">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by title or slug..."
            className="w-full bg-transparent text-sm text-white placeholder-slate-500 outline-none"
          />
        </div>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#1b1b24] px-3 py-2 text-xs font-semibold text-white outline-none"
        >
          <option value="ALL">All Types</option>
          <option value="MOVIE">Movies</option>
          <option value="SERIES">Series</option>
        </select>
        <select
          value={filterStream}
          onChange={(e) => setFilterStream(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#1b1b24] px-3 py-2 text-xs font-semibold text-white outline-none"
        >
          <option value="ALL">All Stream States</option>
          <option value="READY">Has Stream URL</option>
          <option value="MISSING">Metadata Only</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#14141c]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-black/25 text-slate-400 uppercase">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Hub</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Stream</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-white/[0.03]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={t.posterUrl}
                        alt={t.title}
                        className="h-12 w-8 shrink-0 rounded object-cover"
                      />
                      <div>
                        <div className="font-bold text-white">{t.title}</div>
                        <div className="text-[11px] text-slate-400">
                          {t.year || "—"} • {t.quality}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {t.channel ? (
                      <span
                        className="rounded px-2 py-0.5 text-[10px] font-bold text-white"
                        style={{ backgroundColor: t.channel.accentColor }}
                      >
                        {t.channel.name}
                      </span>
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    {t.type}
                    {t.type === "SERIES" && (
                      <div className="text-[10px] text-slate-400">
                        {t._count.episodes} episodes
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {t.streamUrl ? (
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        {t.streamType} Ready
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                        Attach Stream
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                        t.status === "PUBLISHED"
                          ? "bg-blue-500/20 text-blue-300"
                          : "bg-slate-600/30 text-slate-300"
                      }`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/watch/${t.slug}`}
                        target="_blank"
                        className="rounded-lg border border-white/10 p-1.5 text-slate-300 hover:bg-white/10"
                        title="Open Player"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={`/admin/titles/${t.id}`}
                        className="rounded-lg border border-white/10 p-1.5 text-slate-200 hover:bg-white/10"
                        title="Edit & Episodes"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(t.id, t.title)}
                        className="rounded-lg border border-white/10 p-1.5 text-red-400 hover:bg-red-500/15"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    No matching titles found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
