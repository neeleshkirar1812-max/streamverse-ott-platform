import Link from "next/link";
import { notFound } from "next/navigation";
import { Play, Tv } from "lucide-react";
import { getActiveChannels, getTitleDetailByIdOrSlug } from "@/lib/catalog";
import { getSiteConfig } from "@/lib/settings";
import { OttNavbar } from "@/components/ott/OttNavbar";
import { HlsPlayer } from "@/components/ott/HlsPlayer";

export const dynamic = "force-dynamic";

export default async function WatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ s?: string; e?: string; t?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const [site, channels, detail] = await Promise.all([
    getSiteConfig(),
    getActiveChannels(),
    getTitleDetailByIdOrSlug(slug),
  ]);

  if (!detail) {
    notFound();
  }

  const reqSeason = sp.s ? Number.parseInt(sp.s, 10) : null;
  const reqEp = sp.e ? Number.parseInt(sp.e, 10) : null;
  const initialTime = sp.t ? Number.parseInt(sp.t, 10) || 0 : 0;

  const activeEpisode =
    detail.episodes.length > 0
      ? detail.episodes.find(
          (ep) =>
            (reqSeason ? ep.seasonNumber === reqSeason : true) &&
            (reqEp ? ep.episodeNumber === reqEp : true)
        ) || detail.episodes[0]
      : null;

  const currentEpIdx = activeEpisode
    ? detail.episodes.findIndex((ep) => ep.id === activeEpisode!.id)
    : -1;
  const nextEpisode =
    currentEpIdx >= 0 && currentEpIdx + 1 < detail.episodes.length
      ? detail.episodes[currentEpIdx + 1]
      : null;

  const streamUrl = activeEpisode?.streamUrl || detail.streamUrl || null;
  const subtitleUrl = activeEpisode?.subtitleUrl || detail.subtitleUrl || null;

  return (
    <div className="min-h-screen bg-[#141414] text-white">
      <OttNavbar siteName={site.siteName} channels={channels} />

      <main className="mx-auto max-w-[1440px] space-y-8 px-4 pt-20 pb-20 sm:px-10">
        <HlsPlayer
          titleId={detail.id}
          slug={detail.slug}
          title={detail.title}
          posterUrl={detail.posterUrl}
          backdropUrl={activeEpisode?.thumbUrl || detail.backdropUrl}
          type={detail.type}
          streamUrl={streamUrl}
          streamType={detail.streamType}
          subtitleUrl={subtitleUrl}
          trailerKey={detail.trailerKey}
          seasonNumber={activeEpisode?.seasonNumber}
          episodeNumber={activeEpisode?.episodeNumber}
          episodeName={activeEpisode?.name}
          initialTime={initialTime}
          nextEpisodeHref={
            nextEpisode
              ? `/watch/${detail.slug}?s=${nextEpisode.seasonNumber}&e=${nextEpisode.episodeNumber}`
              : null
          }
          nextEpisodeLabel={
            nextEpisode
              ? `Next: S${nextEpisode.seasonNumber} E${nextEpisode.episodeNumber}`
              : null
          }
        />

        {/* Title Info Bar */}
        <div className="grid gap-8 rounded-2xl border border-white/10 bg-[#14141a] p-6 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              {detail.channel && (
                <span
                  className="rounded px-2 py-0.5 text-[10px] font-extrabold text-white uppercase"
                  style={{ backgroundColor: detail.channel.accentColor }}
                >
                  {detail.channel.name}
                </span>
              )}
              <span className="text-emerald-400 font-bold">{detail.matchScore}% Match</span>
              {detail.year && <span className="text-slate-300">{detail.year}</span>}
              {detail.runtime && <span className="text-slate-300">{detail.runtime}</span>}
              <span className="rounded border border-white/20 px-1.5 py-0.5 text-slate-200">
                {detail.quality}
              </span>
              <span className="rounded border border-white/20 px-1.5 py-0.5 text-slate-200">
                {detail.maturityRating}
              </span>
            </div>

            <h1 className="text-2xl font-black text-white sm:text-3xl">
              {detail.title}
              {activeEpisode && (
                <span className="ml-2 text-base font-semibold text-slate-400">
                  — S{activeEpisode.seasonNumber} E{activeEpisode.episodeNumber}: {activeEpisode.name}
                </span>
              )}
            </h1>

            <p className="text-sm leading-relaxed text-slate-300">
              {activeEpisode?.overview || detail.overview}
            </p>
          </div>

          <div className="space-y-2 text-xs text-slate-300">
            {detail.cast && (
              <div>
                <span className="text-slate-500">Cast: </span>
                <span>{detail.cast}</span>
              </div>
            )}
            {detail.director && (
              <div>
                <span className="text-slate-500">Director: </span>
                <span>{detail.director}</span>
              </div>
            )}
            {detail.genres && (
              <div>
                <span className="text-slate-500">Genres: </span>
                <span>{detail.genres}</span>
              </div>
            )}
            <div>
              <span className="text-slate-500">Audio Languages: </span>
              <span>{detail.languages}</span>
            </div>
            <div className="pt-2">
              <Link
                href={`/admin/titles/${detail.id}`}
                className="inline-block rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                Edit / Update Stream in Admin
              </Link>
            </div>
          </div>
        </div>

        {/* Episodes Playlist for Series */}
        {detail.episodes.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Tv className="h-5 w-5 text-red-500" />
              <h2 className="text-xl font-bold text-white">All Episodes</h2>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {detail.episodes.map((ep) => {
                const isCurrent = activeEpisode?.id === ep.id;
                return (
                  <Link
                    key={ep.id}
                    href={`/watch/${detail.slug}?s=${ep.seasonNumber}&e=${ep.episodeNumber}`}
                    className={`flex items-center gap-3 rounded-xl border p-3 transition ${
                      isCurrent
                        ? "border-red-500/70 bg-red-600/10"
                        : "border-white/10 bg-[#14141a] hover:border-white/25 hover:bg-[#1a1a22]"
                    }`}
                  >
                    <div className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg bg-black">
                      <img
                        src={ep.thumbUrl || detail.backdropUrl}
                        alt={ep.name}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                        <Play className="h-6 w-6 fill-white text-white" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-red-400">
                          S{ep.seasonNumber} • E{ep.episodeNumber}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {ep.runtime || "45m"}
                        </span>
                      </div>
                      <div className="truncate text-sm font-bold text-white">{ep.name}</div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">
                        {ep.overview}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Suggestions */}
        {detail.suggestions.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white">More Like This</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-6">
              {detail.suggestions.map((s) => (
                <Link
                  key={s.id}
                  href={`/watch/${s.slug}`}
                  className="group overflow-hidden rounded-xl border border-white/10 bg-[#16161d] transition hover:border-white/30"
                >
                  <div className="aspect-[2/3] w-full overflow-hidden">
                    <img
                      src={s.posterUrl}
                      alt={s.title}
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  </div>
                  <div className="p-2.5">
                    <div className="truncate text-xs font-bold text-white">{s.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {s.matchScore}% • {s.quality}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
