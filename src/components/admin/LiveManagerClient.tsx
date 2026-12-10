"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DownloadCloud, ExternalLink, Plus, Radio, Search, Trash2, Tv } from "lucide-react";

interface LiveChannelRecord {
  id: string;
  slug: string;
  name: string;
  group: string;
  logoUrl: string | null;
  streamUrl: string | null;
  youtubeChannelId: string | null;
  source: string;
  isActive: boolean;
  isFeatured: boolean;
}

const INDIA_FTA_M3U = "https://iptv-org.github.io/iptv/countries/in.m3u";

export function LiveManagerClient({
  initialChannels,
  lastM3uUrl,
}: {
  initialChannels: LiveChannelRecord[];
  lastM3uUrl: string;
}) {
  const router = useRouter();
  const [channels, setChannels] = useState(initialChannels);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("ALL");

  // M3U Importer State
  const [m3uUrl, setM3uUrl] = useState(lastM3uUrl || INDIA_FTA_M3U);
  const [rawText, setRawText] = useState("");
  const [filterGroup, setFilterGroup] = useState("ALL");
  const [verifyCors, setVerifyCors] = useState(true);
  const [maxImport, setMaxImport] = useState(60);
  const [importing, setImporting] = useState(false);

  // Single Channel Form
  const [form, setForm] = useState({
    name: "",
    group: "News",
    logoUrl: "",
    streamUrl: "",
    youtubeChannelId: "",
  });

  const groups = Array.from(new Set(channels.map((c) => c.group))).sort();
  const filtered = channels.filter((c) => {
    const q = search.trim().toLowerCase();
    if (q && !c.name.toLowerCase().includes(q) && !c.group.toLowerCase().includes(q)) {
      return false;
    }
    if (groupFilter !== "ALL" && c.group !== groupFilter) return false;
    return true;
  });

  async function handleM3uImport(e: React.FormEvent) {
    e.preventDefault();
    setImporting(true);
    const res = await fetch("/api/admin/live/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        m3uUrl: rawText.trim() ? undefined : m3uUrl.trim(),
        rawText: rawText.trim() || undefined,
        filterGroup,
        verifyCors,
        maxImport,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setImporting(false);

    if (!res.ok) {
      toast.error(data.error || "M3U import failed");
      return;
    }

    toast.success(
      `Imported ${data.importedCount} channels (parsed ${data.parsedTotal}, skipped ${data.skippedNonPlayable} non-CORS/offline)`
    );
    const listRes = await fetch("/api/admin/live");
    if (listRes.ok) {
      const listData = await listRes.json();
      setChannels(listData.channels || []);
    }
    router.refresh();
  }

  async function handleAddSingle(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/live", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.error || "Failed to add channel");
      return;
    }
    setChannels((prev) => [data.channel, ...prev]);
    setForm({ name: "", group: "News", logoUrl: "", streamUrl: "", youtubeChannelId: "" });
    toast.success("Live channel added");
    router.refresh();
  }

  async function toggleChannel(ch: LiveChannelRecord) {
    const res = await fetch("/api/admin/live", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ch.id, isActive: !ch.isActive }),
    });
    if (!res.ok) {
      toast.error("Failed to update channel");
      return;
    }
    setChannels((prev) =>
      prev.map((x) => (x.id === ch.id ? { ...x, isActive: !x.isActive } : x))
    );
  }

  async function deleteChannel(id: string, name: string) {
    if (!confirm(`Delete "${name}"?`)) return;
    const res = await fetch(`/api/admin/live?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Failed to delete");
      return;
    }
    setChannels((prev) => prev.filter((x) => x.id !== id));
    toast.success("Channel deleted");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Live TV India & M3U Importer</h1>
          <p className="mt-1 text-xs text-slate-400">
            Sync public Free-to-Air M3U playlists or add custom HLS (.m3u8) and YouTube Live channel feeds.
          </p>
        </div>
        <Link
          href="/live"
          target="_blank"
          className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500"
        >
          <Radio className="h-4 w-4" />
          <span>Open Live TV Player</span>
        </Link>
      </div>

      {/* M3U Playlist Importer */}
      <form
        onSubmit={handleM3uImport}
        className="space-y-4 rounded-2xl border border-white/10 bg-[#14141c] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <DownloadCloud className="h-4 w-4 text-emerald-400" />
            <span>M3U / M3U8 Playlist Sync</span>
          </h2>
          <button
            type="button"
            onClick={() => {
              setRawText("");
              setM3uUrl(INDIA_FTA_M3U);
            }}
            className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25"
          >
            Load India Free-to-Air Preset
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <input
            value={m3uUrl}
            onChange={(e) => setM3uUrl(e.target.value)}
            placeholder="https://example.com/playlist.m3u"
            className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white sm:col-span-2"
          />
          <select
            value={filterGroup}
            onChange={(e) => setFilterGroup(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#1b1b24] px-3 py-2 text-xs text-white"
          >
            <option value="ALL">All Categories</option>
            <option value="News">News</option>
            <option value="Movies">Movies</option>
            <option value="Entertainment">Entertainment</option>
            <option value="Music">Music</option>
            <option value="Sports">Sports</option>
            <option value="Kids">Kids</option>
            <option value="Documentary">Documentary</option>
            <option value="Business">Business</option>
          </select>
          <input
            type="number"
            min={1}
            max={250}
            value={maxImport}
            onChange={(e) => setMaxImport(Number(e.target.value) || 60)}
            className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
            title="Max channels to import per sync"
          />
        </div>

        <textarea
          rows={2}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="Or paste raw #EXTM3U playlist text directly here (overrides URL above)..."
          className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white placeholder-slate-500"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={verifyCors}
              onChange={(e) => setVerifyCors(e.target.checked)}
              className="accent-emerald-500"
            />
            <span>Verify HTTP 200 & Browser CORS Playability before importing</span>
          </label>
          <button
            type="submit"
            disabled={importing}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            <DownloadCloud className="h-4 w-4" />
            <span>{importing ? "Verifying & Syncing..." : "Import Live Channels"}</span>
          </button>
        </div>
      </form>

      {/* Add Single Channel */}
      <form
        onSubmit={handleAddSingle}
        className="grid gap-3 rounded-2xl border border-white/10 bg-[#14141c] p-5 sm:grid-cols-6"
      >
        <input
          required
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          placeholder="Channel Name"
          className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
        />
        <input
          required
          value={form.group}
          onChange={(e) => setForm((p) => ({ ...p, group: e.target.value }))}
          placeholder="Group (News/Movies)"
          className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
        />
        <input
          value={form.streamUrl}
          onChange={(e) => setForm((p) => ({ ...p, streamUrl: e.target.value }))}
          placeholder="HLS URL (.m3u8)"
          className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white sm:col-span-2"
        />
        <input
          value={form.youtubeChannelId}
          onChange={(e) => setForm((p) => ({ ...p, youtubeChannelId: e.target.value }))}
          placeholder="Or YouTube Channel ID (UC...)"
          className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-500"
        >
          <Plus className="h-4 w-4" />
          <span>Add</span>
        </button>
      </form>

      {/* Channel List */}
      <div className="space-y-3 rounded-2xl border border-white/10 bg-[#14141c] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-2">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${channels.length} channels...`}
              className="w-full bg-transparent text-xs text-white outline-none"
            />
          </div>
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#1b1b24] px-3 py-2 text-xs text-white"
          >
            <option value="ALL">All Groups ({channels.length})</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-slate-400 uppercase">
              <tr>
                <th className="py-2.5 pr-4">Channel</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Source</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((ch) => (
                <tr key={ch.id} className="hover:bg-white/[0.03]">
                  <td className="py-2.5 pr-4">
                    <div className="flex items-center gap-2.5">
                      {ch.logoUrl ? (
                        <img
                          src={ch.logoUrl}
                          alt={ch.name}
                          className="h-8 w-11 rounded bg-white object-contain p-0.5"
                        />
                      ) : (
                        <div className="flex h-8 w-11 items-center justify-center rounded bg-black/40 text-slate-400">
                          <Tv className="h-4 w-4" />
                        </div>
                      )}
                      <span className="font-bold text-white">{ch.name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-4 text-slate-300">{ch.group}</td>
                  <td className="py-2.5 pr-4 text-slate-400">{ch.source}</td>
                  <td className="py-2.5 pr-4">
                    <button
                      type="button"
                      onClick={() => toggleChannel(ch)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        ch.isActive
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-slate-700/40 text-slate-400"
                      }`}
                    >
                      {ch.isActive ? "Active" : "Hidden"}
                    </button>
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/live?channel=${encodeURIComponent(ch.slug)}`}
                        target="_blank"
                        className="rounded border border-white/10 p-1.5 text-slate-300 hover:bg-white/10"
                        title="Watch Live"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => deleteChannel(ch.id, ch.name)}
                        className="rounded border border-white/10 p-1.5 text-red-400 hover:bg-red-500/15"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
