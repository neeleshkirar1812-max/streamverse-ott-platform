"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

interface ChannelItem {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  accentColor: string;
  badgeText: string;
  order: number;
  isActive: boolean;
  _count: { titles: number };
}

export function ChannelsClient({ initialChannels }: { initialChannels: ChannelItem[] }) {
  const router = useRouter();
  const [channels, setChannels] = useState(initialChannels);
  const [form, setForm] = useState({
    name: "",
    tagline: "",
    badgeText: "HUB",
    accentColor: "#e50914",
    order: initialChannels.length + 1,
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/channels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      toast.error("Failed to create hub");
      return;
    }
    const data = await res.json();
    setChannels((prev) => [...prev, { ...data.channel, _count: { titles: 0 } }]);
    setForm({
      name: "",
      tagline: "",
      badgeText: "HUB",
      accentColor: "#e50914",
      order: channels.length + 2,
    });
    toast.success("OTT Hub added");
    router.refresh();
  }

  async function toggleActive(ch: ChannelItem) {
    const res = await fetch("/api/admin/channels", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ch.id, isActive: !ch.isActive }),
    });
    if (!res.ok) {
      toast.error("Update failed");
      return;
    }
    setChannels((prev) =>
      prev.map((x) => (x.id === ch.id ? { ...x, isActive: !x.isActive } : x))
    );
    toast.success("Hub updated");
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this OTT Hub? Titles will become unassigned.")) return;
    const res = await fetch(`/api/admin/channels?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Delete failed");
      return;
    }
    setChannels((prev) => prev.filter((x) => x.id !== id));
    toast.success("Hub deleted");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">OTT Hubs (Platform Switcher)</h1>
        <p className="mt-1 text-xs text-slate-400">
          Customize the hubs/channels shown in the top-right OTT Switcher dropdown.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-2xl border border-white/10 bg-[#14141c] p-5 sm:grid-cols-6"
      >
        <input
          required
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          placeholder="Hub Name (e.g. Cinema Plus)"
          className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white sm:col-span-2"
        />
        <input
          value={form.tagline}
          onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
          placeholder="Short tagline"
          className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white sm:col-span-2"
        />
        <input
          required
          maxLength={10}
          value={form.badgeText}
          onChange={(e) => setForm((p) => ({ ...p, badgeText: e.target.value }))}
          placeholder="Badge"
          className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
        />
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={form.accentColor}
            onChange={(e) => setForm((p) => ({ ...p, accentColor: e.target.value }))}
            className="h-9 w-11 cursor-pointer rounded border border-white/15 bg-transparent"
          />
          <button
            type="submit"
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-500"
          >
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {channels.map((ch) => (
          <div
            key={ch.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#14141c] p-4"
          >
            <div className="flex items-center gap-3">
              <span
                className="rounded-lg px-2.5 py-1 text-xs font-black text-white"
                style={{ backgroundColor: ch.accentColor }}
              >
                {ch.badgeText}
              </span>
              <div>
                <div className="text-sm font-bold text-white">{ch.name}</div>
                <div className="text-xs text-slate-400">
                  /{ch.slug} • {ch._count.titles} titles
                  {ch.tagline ? ` • ${ch.tagline}` : ""}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleActive(ch)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  ch.isActive
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-slate-700/40 text-slate-400"
                }`}
              >
                {ch.isActive ? "Active" : "Hidden"}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(ch.id)}
                className="rounded-lg border border-white/10 p-2 text-red-400 hover:bg-red-500/15"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
