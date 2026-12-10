"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";

interface ChannelOption {
  id: string;
  name: string;
}

interface CategoryOption {
  id: string;
  name: string;
}

interface EpisodeRecord {
  id: string;
  seasonNumber: number;
  episodeNumber: number;
  name: string;
  overview: string;
  runtime: string | null;
  thumbUrl: string | null;
  streamUrl: string | null;
  subtitleUrl: string | null;
}

export interface InitialTitleData {
  id?: string;
  title: string;
  type: "MOVIE" | "SERIES";
  overview: string;
  tagline: string;
  year: string;
  runtime: string;
  maturityRating: string;
  matchScore: number;
  quality: string;
  languages: string;
  genres: string;
  cast: string;
  director: string;
  moodTags: string;
  posterUrl: string;
  backdropUrl: string;
  trailerKey: string;
  streamUrl: string;
  streamType: "HLS" | "MP4" | "NONE";
  subtitleUrl: string;
  watchUrl: string;
  status: "PUBLISHED" | "DRAFT";
  isFeatured: boolean;
  channelId: string;
  categoryIds: string[];
  episodes: EpisodeRecord[];
}

interface TitleEditorFormProps {
  mode: "create" | "edit";
  initialData: InitialTitleData;
  channels: ChannelOption[];
  categories: CategoryOption[];
}

export function TitleEditorForm({
  mode,
  initialData,
  channels,
  categories,
}: TitleEditorFormProps) {
  const router = useRouter();
  const [form, setForm] = useState<InitialTitleData>(initialData);
  const [saving, setSaving] = useState(false);
  const [episodes, setEpisodes] = useState<EpisodeRecord[]>(initialData.episodes);

  const [newEp, setNewEp] = useState({
    seasonNumber: 1,
    episodeNumber: (initialData.episodes.length || 0) + 1,
    name: "",
    overview: "",
    runtime: "45m",
    streamUrl: "",
    subtitleUrl: "",
  });

  function updateField<K extends keyof InitialTitleData>(key: K, val: InitialTitleData[K]) {
    setForm((prev) => ({ ...prev, [key]: val }));
  }

  function toggleCategory(catId: string) {
    setForm((prev) => {
      const exists = prev.categoryIds.includes(catId);
      return {
        ...prev,
        categoryIds: exists
          ? prev.categoryIds.filter((x) => x !== catId)
          : [...prev.categoryIds, catId],
      };
    });
  }

  function generateFallbackArtwork() {
    const t = encodeURIComponent(form.title || "StreamVerse");
    const g = encodeURIComponent(form.genres.split(",")[0] || "CINEMA");
    updateField("posterUrl", `/api/artwork?title=${t}&genre=${g}&variant=poster&theme=crimson`);
    updateField("backdropUrl", `/api/artwork?title=${t}&genre=${g}&variant=backdrop&theme=crimson`);
    toast.success("Generated built-in poster & backdrop URLs");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const payload = {
      title: form.title,
      type: form.type,
      overview: form.overview,
      tagline: form.tagline || null,
      year: form.year ? Number.parseInt(form.year, 10) : null,
      runtime: form.runtime || null,
      maturityRating: form.maturityRating,
      matchScore: Number(form.matchScore) || 94,
      quality: form.quality,
      languages: form.languages,
      genres: form.genres,
      cast: form.cast,
      director: form.director || null,
      moodTags: form.moodTags || null,
      posterUrl:
        form.posterUrl ||
        `/api/artwork?title=${encodeURIComponent(form.title || "Title")}&variant=poster`,
      backdropUrl:
        form.backdropUrl ||
        `/api/artwork?title=${encodeURIComponent(form.title || "Title")}&variant=backdrop`,
      trailerKey: form.trailerKey || null,
      streamUrl: form.streamUrl || null,
      streamType: form.streamUrl ? form.streamType : "NONE",
      subtitleUrl: form.subtitleUrl || null,
      watchUrl: form.watchUrl || null,
      status: form.status,
      isFeatured: form.isFeatured,
      channelId: form.channelId || null,
      categoryIds: form.categoryIds,
    };

    const url = mode === "create" ? "/api/admin/titles" : `/api/admin/titles/${initialData.id}`;
    const method = mode === "create" ? "POST" : "PATCH";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setSaving(false);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error || "Failed to save title");
      return;
    }

    const data = await res.json();
    toast.success(mode === "create" ? "Title created" : "Title updated");
    if (mode === "create" && data.title?.id) {
      router.push(`/admin/titles/${data.title.id}`);
    } else {
      router.refresh();
    }
  }

  async function handleAddEpisode(e: React.FormEvent) {
    e.preventDefault();
    if (!initialData.id || !newEp.name.trim()) return;

    const res = await fetch("/api/admin/episodes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleId: initialData.id,
        seasonNumber: Number(newEp.seasonNumber) || 1,
        episodeNumber: Number(newEp.episodeNumber) || 1,
        name: newEp.name.trim(),
        overview: newEp.overview,
        runtime: newEp.runtime || null,
        streamUrl: newEp.streamUrl || null,
        subtitleUrl: newEp.subtitleUrl || null,
      }),
    });

    if (!res.ok) {
      toast.error("Failed to add episode");
      return;
    }

    const data = await res.json();
    setEpisodes((prev) =>
      [...prev.filter((x) => x.id !== data.episode.id), data.episode].sort(
        (a, b) => a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber
      )
    );
    setNewEp({
      seasonNumber: Number(newEp.seasonNumber) || 1,
      episodeNumber: Number(newEp.episodeNumber) + 1,
      name: "",
      overview: "",
      runtime: "45m",
      streamUrl: "",
      subtitleUrl: "",
    });
    toast.success("Episode saved");
  }

  async function handleUpdateEpisodeStream(ep: EpisodeRecord, streamUrl: string) {
    const res = await fetch("/api/admin/episodes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ep.id, streamUrl }),
    });
    if (!res.ok) {
      toast.error("Failed to update episode stream");
      return;
    }
    setEpisodes((prev) =>
      prev.map((x) => (x.id === ep.id ? { ...x, streamUrl } : x))
    );
    toast.success(`Updated S${ep.seasonNumber} E${ep.episodeNumber} stream`);
  }

  async function handleDeleteEpisode(epId: string) {
    const res = await fetch(`/api/admin/episodes?id=${encodeURIComponent(epId)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Failed to delete episode");
      return;
    }
    setEpisodes((prev) => prev.filter((x) => x.id !== epId));
    toast.success("Episode removed");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/titles"
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-black text-white">
              {mode === "create" ? "Add New Title" : `Edit: ${form.title}`}
            </h1>
            <p className="text-xs text-slate-400">
              Configure metadata, hub assignment, and licensed HLS/MP4 playback URLs.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Core Metadata */}
        <div className="grid gap-4 rounded-2xl border border-white/10 bg-[#14141c] p-6 sm:grid-cols-2">
          <h2 className="text-sm font-bold text-white sm:col-span-2">Core Metadata</h2>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => updateField("title", e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-red-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Type</label>
              <select
                value={form.type}
                onChange={(e) => updateField("type", e.target.value as "MOVIE" | "SERIES")}
                className="w-full rounded-xl border border-white/10 bg-[#1b1b24] px-2.5 py-2 text-sm text-white outline-none"
              >
                <option value="MOVIE">MOVIE</option>
                <option value="SERIES">SERIES</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Year</label>
              <input
                value={form.year}
                onChange={(e) => updateField("year", e.target.value)}
                placeholder="2026"
                className="w-full rounded-xl border border-white/10 bg-black/40 px-2.5 py-2 text-sm text-white outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Runtime</label>
              <input
                value={form.runtime}
                onChange={(e) => updateField("runtime", e.target.value)}
                placeholder="2h 15m"
                className="w-full rounded-xl border border-white/10 bg-black/40 px-2.5 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-slate-400">Overview</label>
            <textarea
              rows={3}
              value={form.overview}
              onChange={(e) => updateField("overview", e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Genres (comma-separated)</label>
            <input
              value={form.genres}
              onChange={(e) => updateField("genres", e.target.value)}
              placeholder="Action, Sci-Fi, Thriller"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Languages</label>
            <input
              value={form.languages}
              onChange={(e) => updateField("languages", e.target.value)}
              placeholder="Hindi, English"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Cast</label>
            <input
              value={form.cast}
              onChange={(e) => updateField("cast", e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Quality</label>
              <input
                value={form.quality}
                onChange={(e) => updateField("quality", e.target.value)}
                placeholder="4K HDR"
                className="w-full rounded-xl border border-white/10 bg-black/40 px-2.5 py-2 text-sm text-white outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Rating</label>
              <input
                value={form.maturityRating}
                onChange={(e) => updateField("maturityRating", e.target.value)}
                placeholder="U/A 13+"
                className="w-full rounded-xl border border-white/10 bg-black/40 px-2.5 py-2 text-sm text-white outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Match %</label>
              <input
                type="number"
                min={1}
                max={100}
                value={form.matchScore}
                onChange={(e) => updateField("matchScore", Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-2.5 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>
        </div>

        {/* Licensed Stream & Artwork */}
        <div className="grid gap-4 rounded-2xl border border-white/10 bg-[#14141c] p-6 sm:grid-cols-2">
          <div className="flex items-center justify-between sm:col-span-2">
            <h2 className="text-sm font-bold text-white">Licensed Stream & Artwork</h2>
            <button
              type="button"
              onClick={generateFallbackArtwork}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              Auto-Generate Artwork URLs
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Licensed Stream URL (.m3u8 / .mp4)
            </label>
            <input
              value={form.streamUrl}
              onChange={(e) => updateField("streamUrl", e.target.value)}
              placeholder="https://your-cdn.example.com/master.m3u8"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Stream Format</label>
              <select
                value={form.streamType}
                onChange={(e) =>
                  updateField("streamType", e.target.value as "HLS" | "MP4" | "NONE")
                }
                className="w-full rounded-xl border border-white/10 bg-[#1b1b24] px-3 py-2 text-sm text-white outline-none"
              >
                <option value="HLS">HLS (.m3u8)</option>
                <option value="MP4">MP4</option>
                <option value="NONE">None (Metadata/Trailer)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">YouTube Trailer Key</label>
              <input
                value={form.trailerKey}
                onChange={(e) => updateField("trailerKey", e.target.value)}
                placeholder="e.g. dQw4w9WgXcQ"
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Subtitle URL (.vtt)</label>
            <input
              value={form.subtitleUrl}
              onChange={(e) => updateField("subtitleUrl", e.target.value)}
              placeholder="https://your-cdn.example.com/subtitles-en.vtt"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Official OTT Deep Link (Optional)
            </label>
            <input
              value={form.watchUrl}
              onChange={(e) => updateField("watchUrl", e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Poster URL *</label>
            <input
              required
              value={form.posterUrl}
              onChange={(e) => updateField("posterUrl", e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Backdrop URL *</label>
            <input
              required
              value={form.backdropUrl}
              onChange={(e) => updateField("backdropUrl", e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
            />
          </div>
        </div>

        {/* Hub & Placement */}
        <div className="grid gap-4 rounded-2xl border border-white/10 bg-[#14141c] p-6 sm:grid-cols-2">
          <h2 className="text-sm font-bold text-white sm:col-span-2">Hub & Carousel Placement</h2>

          <div>
            <label className="mb-1 block text-xs text-slate-400">OTT Hub (Channel)</label>
            <select
              value={form.channelId}
              onChange={(e) => updateField("channelId", e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#1b1b24] px-3 py-2 text-sm text-white outline-none"
            >
              <option value="">Unassigned</option>
              {channels.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  updateField("status", e.target.value as "PUBLISHED" | "DRAFT")
                }
                className="w-full rounded-xl border border-white/10 bg-[#1b1b24] px-3 py-2 text-sm text-white outline-none"
              >
                <option value="PUBLISHED">PUBLISHED</option>
                <option value="DRAFT">DRAFT</option>
              </select>
            </div>
            <label className="flex items-center gap-2 self-end rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs font-semibold text-white">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => updateField("isFeatured", e.target.checked)}
                className="accent-red-600"
              />
              <span>Hero Billboard</span>
            </label>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-2 block text-xs text-slate-400">Carousel Rows</label>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const selected = form.categoryIds.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? "border-red-500 bg-red-600/20 text-white"
                        : "border-white/10 bg-black/30 text-slate-400 hover:text-white"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-red-500 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "Saving..." : mode === "create" ? "Create Title" : "Save Changes"}</span>
          </button>
        </div>
      </form>

      {/* Series Episodes Manager */}
      {mode === "edit" && form.type === "SERIES" && (
        <section className="space-y-4 rounded-2xl border border-white/10 bg-[#14141c] p-6">
          <h2 className="text-base font-bold text-white">
            Series Episodes & Licensed Streams ({episodes.length})
          </h2>

          <div className="space-y-3">
            {episodes.map((ep) => (
              <div
                key={ep.id}
                className="flex flex-col gap-3 rounded-xl border border-white/10 bg-black/30 p-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-red-400">
                    Season {ep.seasonNumber} • Episode {ep.episodeNumber}
                  </div>
                  <div className="text-sm font-bold text-white">{ep.name}</div>
                </div>

                <input
                  type="text"
                  defaultValue={ep.streamUrl || ""}
                  placeholder="https://cdn.example.com/s1e1.m3u8"
                  onBlur={(e) => {
                    if (e.target.value !== (ep.streamUrl || "")) {
                      handleUpdateEpisodeStream(ep, e.target.value);
                    }
                  }}
                  className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-1.5 text-xs text-white outline-none focus:border-emerald-500 sm:w-80"
                />

                <button
                  type="button"
                  onClick={() => handleDeleteEpisode(ep.id)}
                  className="self-end rounded-lg border border-white/10 p-2 text-red-400 hover:bg-red-500/15 sm:self-auto"
                  title="Delete Episode"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddEpisode}
            className="grid gap-3 rounded-xl border border-white/10 bg-black/25 p-4 sm:grid-cols-6"
          >
            <input
              type="number"
              min={1}
              value={newEp.seasonNumber}
              onChange={(e) =>
                setNewEp((p) => ({ ...p, seasonNumber: Number(e.target.value) }))
              }
              placeholder="Season"
              className="rounded-lg border border-white/10 bg-black/50 px-2.5 py-2 text-xs text-white"
            />
            <input
              type="number"
              min={1}
              value={newEp.episodeNumber}
              onChange={(e) =>
                setNewEp((p) => ({ ...p, episodeNumber: Number(e.target.value) }))
              }
              placeholder="Ep #"
              className="rounded-lg border border-white/10 bg-black/50 px-2.5 py-2 text-xs text-white"
            />
            <input
              required
              value={newEp.name}
              onChange={(e) => setNewEp((p) => ({ ...p, name: e.target.value }))}
              placeholder="Episode title"
              className="rounded-lg border border-white/10 bg-black/50 px-2.5 py-2 text-xs text-white sm:col-span-2"
            />
            <input
              value={newEp.streamUrl}
              onChange={(e) => setNewEp((p) => ({ ...p, streamUrl: e.target.value }))}
              placeholder="Stream URL (.m3u8)"
              className="rounded-lg border border-white/10 bg-black/50 px-2.5 py-2 text-xs text-white sm:col-span-2"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 sm:col-span-6"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add / Update Episode</span>
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
