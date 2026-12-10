"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { KeyRound, Save } from "lucide-react";

interface SettingsClientProps {
  initialSiteName: string;
  initialTagline: string;
  initialNoticeBanner: string;
  hasTmdbKey: boolean;
  tmdbKeySource: string;
}

export function SettingsClient({
  initialSiteName,
  initialTagline,
  initialNoticeBanner,
  hasTmdbKey,
  tmdbKeySource,
}: SettingsClientProps) {
  const router = useRouter();
  const [siteName, setSiteName] = useState(initialSiteName);
  const [tagline, setTagline] = useState(initialTagline);
  const [noticeBanner, setNoticeBanner] = useState(initialNoticeBanner);
  const [tmdbApiKey, setTmdbApiKey] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const payload: Record<string, string> = {
      siteName,
      tagline,
      noticeBanner,
    };
    if (tmdbApiKey.trim()) payload.tmdbApiKey = tmdbApiKey.trim();
    if (newPassword.trim()) {
      payload.currentPassword = currentPassword;
      payload.newPassword = newPassword;
    }

    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setSaving(false);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.error || "Failed to update settings");
      return;
    }

    setTmdbApiKey("");
    setCurrentPassword("");
    setNewPassword("");
    toast.success("Settings saved");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Platform & TMDB Settings</h1>
        <p className="mt-1 text-xs text-slate-400">
          Customize branding, notice banner, TMDB API key, and admin password.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#14141c] p-6">
          <h2 className="text-sm font-bold text-white">Branding & Storefront</h2>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Platform Name</label>
            <input
              required
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Footer Tagline</label>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Top Notice Banner (Optional)
            </label>
            <input
              value={noticeBanner}
              onChange={(e) => setNoticeBanner(e.target.value)}
              placeholder="e.g. New 4K HDR licensed originals streaming now!"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#14141c] p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <KeyRound className="h-4 w-4 text-emerald-400" />
              <span>TMDB Auto-Sync API Key</span>
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                hasTmdbKey
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-amber-500/15 text-amber-300"
              }`}
            >
              {hasTmdbKey ? `Active (${tmdbKeySource})` : "Not Set"}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Get a free API v3 key from TMDB Account Settings → API. Leave blank to keep the existing key.
          </p>
          <input
            type="password"
            value={tmdbApiKey}
            onChange={(e) => setTmdbApiKey(e.target.value)}
            placeholder="Paste TMDB v3 API Key..."
            className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
          />
        </div>

        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#14141c] p-6">
          <h2 className="text-sm font-bold text-white">Change Admin Password</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "Saving..." : "Save Settings"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
