import Link from "next/link";
import {
  Clapperboard,
  DownloadCloud,
  Eye,
  Grid2x2,
  Plus,
  Radio,
  Tv,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSiteConfig } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [site, totalTitles, streamReadyCount, totalLiveChannels, totalChannels, viewsAgg, recentTitles] =
    await Promise.all([
      getSiteConfig(),
      prisma.title.count(),
      prisma.title.count({
        where: {
          OR: [
            { streamUrl: { not: null } },
            { episodes: { some: { streamUrl: { not: null } } } },
          ],
        },
      }),
      prisma.liveChannel.count({ where: { isActive: true } }),
      prisma.channel.count({ where: { isActive: true } }),
      prisma.title.aggregate({ _sum: { views: true } }),
      prisma.title.findMany({
        orderBy: { updatedAt: "desc" },
        take: 8,
        include: {
          channel: true,
          _count: { select: { episodes: true } },
        },
      }),
    ]);

  const stats = [
    { label: "Total Titles", value: totalTitles, icon: Clapperboard, color: "text-blue-400" },
    { label: "Streams Attached", value: streamReadyCount, icon: Radio, color: "text-emerald-400" },
    { label: "Live TV India", value: totalLiveChannels, icon: Tv, color: "text-red-400" },
    { label: "Active OTT Hubs", value: totalChannels, icon: Grid2x2, color: "text-purple-400" },
    { label: "Total Views", value: (viewsAgg._sum.views || 0).toLocaleString(), icon: Eye, color: "text-rose-400" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Dashboard Overview</h1>
          <p className="mt-1 text-xs text-slate-400">
            TMDB Auto-Sync:{" "}
            <span className={site.hasTmdbKey ? "text-emerald-400 font-semibold" : "text-amber-400 font-semibold"}>
              {site.hasTmdbKey ? `Configured (${site.tmdbKeySource})` : "Not configured yet — set TMDB key in Settings"}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/tmdb"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
          >
            <DownloadCloud className="h-4 w-4" />
            <span>Import from TMDB</span>
          </Link>
          <Link
            href="/admin/titles/new"
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500"
          >
            <Plus className="h-4 w-4" />
            <span>Add Title Manually</span>
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="rounded-2xl border border-white/10 bg-[#14141c] p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{s.label}</span>
                <Icon className={`h-4 w-4 ${s.color}`} />
              </div>
              <div className="mt-2 text-2xl font-black text-white">{s.value}</div>
            </div>
          );
        })}
      </div>

      {/* Recent Titles */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#14141c]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="text-sm font-bold text-white">Recently Updated Titles</h2>
          <Link href="/admin/titles" className="text-xs font-semibold text-red-400 hover:text-red-300">
            View All Titles →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-black/25 text-slate-400 uppercase">
              <tr>
                <th className="px-5 py-3">Title</th>
                <th className="px-4 py-3">Hub</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Stream Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {recentTitles.map((t) => (
                <tr key={t.id} className="hover:bg-white/[0.03]">
                  <td className="px-5 py-3 font-semibold text-white">
                    {t.title}
                    {t.isFeatured && (
                      <span className="ml-2 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                        HERO
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    {t.channel ? t.channel.name : "Unassigned"}
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    {t.type}
                    {t.type === "SERIES" && ` (${t._count.episodes} ep)`}
                  </td>
                  <td className="px-4 py-3">
                    {t.streamUrl ? (
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        {t.streamType} Ready
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-700/40 px-2.5 py-0.5 text-[11px] text-slate-300">
                        Metadata Only
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/titles/${t.id}`}
                      className="font-semibold text-red-400 hover:text-red-300"
                    >
                      Edit / Stream
                    </Link>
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
