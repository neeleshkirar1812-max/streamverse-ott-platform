"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Hls from "hls.js";
import {
  Maximize,
  Minimize,
  Pause,
  Play,
  Radio,
  Search,
  Settings,
  Tv,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { LiveChannelCard } from "@/lib/catalog";
import { OttNavbar, type NavbarChannel } from "./OttNavbar";

interface LiveTvClientProps {
  siteName: string;
  channels: NavbarChannel[];
  liveChannels: LiveChannelCard[];
  initialChannelSlug?: string | null;
}

export function LiveTvClient({
  siteName,
  channels,
  liveChannels,
  initialChannelSlug,
}: LiveTvClientProps) {
  const initialActive =
    liveChannels.find((c) => c.slug === initialChannelSlug) ||
    liveChannels[0] ||
    null;

  const [activeChannel, setActiveChannel] = useState<LiveChannelCard | null>(initialActive);
  const [activeGroup, setActiveGroup] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [playerMode, setPlayerMode] = useState<"hls" | "youtube">(
    initialActive?.streamUrl ? "hls" : "youtube"
  );
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [levels, setLevels] = useState<Array<{ index: number; label: string }>>([]);
  const [activeLevel, setActiveLevel] = useState(-1);
  const [showQuality, setShowQuality] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);

  const playerBoxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const groups = useMemo(() => {
    const g = Array.from(new Set(liveChannels.map((c) => c.group))).sort();
    return ["ALL", ...g];
  }, [liveChannels]);

  const filteredChannels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return liveChannels.filter((c) => {
      if (activeGroup !== "ALL" && c.group !== activeGroup) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.group.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [liveChannels, activeGroup, search]);

  function selectChannel(ch: LiveChannelCard) {
    setActiveChannel(ch);
    setStreamError(null);
    setPlayerMode(ch.streamUrl ? "hls" : "youtube");
    window.history.replaceState(null, "", `/live?channel=${encodeURIComponent(ch.slug)}`);
  }

  useEffect(() => {
    if (!activeChannel || playerMode !== "hls" || !activeChannel.streamUrl) return;
    const video = videoRef.current;
    if (!video) return;

    const url = activeChannel.streamUrl;

    if (Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: true });
      hlsRef.current = hls;
      hls.loadSource(url);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
        setStreamError(null);
        setLevels(
          data.levels
            .map((lvl, idx) => ({
              index: idx,
              label: lvl.height ? `${lvl.height}p` : `${Math.round((lvl.bitrate || 0) / 1000)}k`,
            }))
            .reverse()
        );
        setActiveLevel(-1);
        video.play().catch(() => setPlaying(false));
      });

      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) {
          if (activeChannel.youtubeChannelId) {
            setPlayerMode("youtube");
          } else {
            setStreamError(
              "Live feed is temporarily unavailable or blocked by broadcaster CORS. Try another channel or switch to YouTube Live if available."
            );
          }
        }
      });

      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    }

    video.src = url;
    video.play().catch(() => setPlaying(false));
  }, [activeChannel, playerMode]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => null);
    else v.pause();
  }

  function toggleMute() {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  }

  function toggleFullscreen() {
    const el = playerBoxRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => null);
    else el.requestFullscreen().catch(() => null);
  }

  return (
    <div className="min-h-screen bg-[#141414] text-white">
      <OttNavbar siteName={siteName} channels={channels} />

      <main className="mx-auto max-w-[1520px] space-y-6 px-4 pt-20 pb-16 sm:px-10">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded bg-[#e50914] px-2.5 py-1 text-xs font-black tracking-wider text-white uppercase">
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              <span>LIVE TV INDIA</span>
            </span>
            <h1 className="text-xl font-black text-white sm:text-2xl">
              Free-to-Air Indian Live Channels ({liveChannels.length})
            </h1>
          </div>

          <Link
            href="/admin/live"
            className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-neutral-200 hover:bg-white/10"
          >
            + Import M3U / Manage Channels
          </Link>
        </div>

        {/* Theater Player + Sidebar Guide */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Player Column */}
          <div className="space-y-4 lg:col-span-8">
            <div
              ref={playerBoxRef}
              className="relative aspect-video w-full overflow-hidden rounded-lg border border-white/10 bg-black shadow-2xl"
            >
              {!activeChannel ? (
                <div className="flex h-full items-center justify-center text-sm text-neutral-400">
                  No active Live TV channels found. Sync a playlist in Admin CMS.
                </div>
              ) : playerMode === "youtube" && activeChannel.youtubeChannelId ? (
                <iframe
                  src={`https://www.youtube.com/embed/live_stream?channel=${encodeURIComponent(
                    activeChannel.youtubeChannelId
                  )}&autoplay=1`}
                  title={`${activeChannel.name} Live`}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              ) : (
                <>
                  <video
                    ref={videoRef}
                    playsInline
                    crossOrigin="anonymous"
                    onClick={togglePlay}
                    onPlay={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                    className="h-full w-full cursor-pointer object-contain bg-black"
                  />

                  {streamError && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/90 p-6 text-center">
                      <p className="max-w-md text-sm font-semibold text-red-400">
                        {streamError}
                      </p>
                      {activeChannel.youtubeChannelId && (
                        <button
                          type="button"
                          onClick={() => {
                            setStreamError(null);
                            setPlayerMode("youtube");
                          }}
                          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#e50914] px-4 py-2 text-xs font-bold text-white"
                        >
                          <Play className="h-4 w-4 fill-white" />
                          <span>Switch to Official YouTube Live</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Top Live Overlay */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent p-4">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded bg-[#e50914] px-2 py-0.5 text-[10px] font-black text-white">
                        <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                        LIVE
                      </span>
                      <span className="text-sm font-bold text-white drop-shadow">
                        {activeChannel.name}
                      </span>
                    </div>
                    <span className="rounded bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-neutral-300">
                      {activeChannel.group}
                    </span>
                  </div>

                  {/* Bottom Control Bar */}
                  <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between bg-gradient-to-t from-black/90 to-transparent px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={togglePlay}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black hover:bg-neutral-200"
                        aria-label={playing ? "Pause" : "Play"}
                      >
                        {playing ? (
                          <Pause className="h-4 w-4 fill-black" />
                        ) : (
                          <Play className="h-4 w-4 fill-black ml-0.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={toggleMute}
                        className="rounded-full p-1.5 text-white hover:bg-white/15"
                        aria-label="Mute"
                      >
                        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      </button>
                      <span className="text-xs font-semibold text-emerald-400">
                        ● Live Broadcast
                      </span>
                    </div>

                    <div className="relative flex items-center gap-2">
                      {activeChannel.youtubeChannelId && (
                        <button
                          type="button"
                          onClick={() => setPlayerMode("youtube")}
                          className="rounded bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/25"
                        >
                          YouTube Feed
                        </button>
                      )}
                      {levels.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowQuality((p) => !p)}
                          className="rounded-full p-1.5 text-white hover:bg-white/15"
                          title="Quality"
                        >
                          <Settings className="h-4 w-4" />
                        </button>
                      )}
                      {showQuality && (
                        <div className="absolute right-8 bottom-10 w-36 rounded-lg border border-white/15 bg-[#181818] p-2 text-xs shadow-2xl">
                          <div className="mb-1 text-[10px] font-bold text-neutral-400 uppercase">
                            Stream Quality
                          </div>
                          <div className="flex flex-wrap gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveLevel(-1);
                                if (hlsRef.current) hlsRef.current.currentLevel = -1;
                                setShowQuality(false);
                              }}
                              className={`rounded px-2 py-1 font-bold ${
                                activeLevel === -1 ? "bg-[#e50914]" : "bg-white/10"
                              }`}
                            >
                              Auto
                            </button>
                            {levels.map((lvl) => (
                              <button
                                key={lvl.index}
                                type="button"
                                onClick={() => {
                                  setActiveLevel(lvl.index);
                                  if (hlsRef.current) hlsRef.current.currentLevel = lvl.index;
                                  setShowQuality(false);
                                }}
                                className={`rounded px-2 py-1 font-bold ${
                                  activeLevel === lvl.index ? "bg-[#e50914]" : "bg-white/10"
                                }`}
                              >
                                {lvl.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="rounded-full p-1.5 text-white hover:bg-white/15"
                        aria-label="Fullscreen"
                      >
                        {isFullscreen ? (
                          <Minimize className="h-4 w-4" />
                        ) : (
                          <Maximize className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Active Channel Bar */}
            {activeChannel && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#181818] p-4">
                <div className="flex items-center gap-3">
                  {activeChannel.logoUrl ? (
                    <img
                      src={activeChannel.logoUrl}
                      alt={activeChannel.name}
                      className="h-12 w-16 rounded bg-white/95 object-contain p-1"
                    />
                  ) : (
                    <div className="flex h-12 w-16 items-center justify-center rounded bg-[#242424] text-neutral-300">
                      <Tv className="h-6 w-6" />
                    </div>
                  )}
                  <div>
                    <h2 className="text-lg font-black text-white">{activeChannel.name}</h2>
                    <p className="text-xs text-neutral-400">
                      Category: {activeChannel.group} • Free-to-Air Public Stream
                    </p>
                  </div>
                </div>

                {activeChannel.streamUrl && activeChannel.youtubeChannelId && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPlayerMode("hls")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        playerMode === "hls"
                          ? "bg-white text-black"
                          : "border border-white/15 bg-white/5 text-white"
                      }`}
                    >
                      HLS Feed
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlayerMode("youtube")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        playerMode === "youtube"
                          ? "bg-[#e50914] text-white"
                          : "border border-white/15 bg-white/5 text-white"
                      }`}
                    >
                      YouTube Live
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Quick Channel Zapper */}
          <aside className="flex h-[520px] flex-col rounded-xl border border-white/10 bg-[#181818] lg:col-span-4">
            <div className="space-y-3 border-b border-white/10 p-4">
              <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-black/50 px-3 py-2">
                <Search className="h-4 w-4 text-neutral-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search live channels..."
                  className="w-full bg-transparent text-xs text-white placeholder-neutral-500 outline-none"
                />
              </div>

              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                {groups.map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setActiveGroup(grp)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      activeGroup === grp
                        ? "bg-[#e50914] text-white"
                        : "bg-white/10 text-neutral-300 hover:bg-white/20"
                    }`}
                  >
                    {grp}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 divide-y divide-white/10 overflow-y-auto">
              {filteredChannels.map((ch) => {
                const selected = activeChannel?.id === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => selectChannel(ch)}
                    className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${
                      selected ? "bg-[#e50914]/15" : "hover:bg-white/5"
                    }`}
                  >
                    {ch.logoUrl ? (
                      <img
                        src={ch.logoUrl}
                        alt={ch.name}
                        loading="lazy"
                        className="h-9 w-12 shrink-0 rounded bg-white/95 object-contain p-1"
                      />
                    ) : (
                      <div className="flex h-9 w-12 shrink-0 items-center justify-center rounded bg-[#262626] text-neutral-400">
                        <Tv className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-white">{ch.name}</div>
                      <div className="text-[10px] text-neutral-400">{ch.group}</div>
                    </div>
                    {selected && (
                      <span className="rounded bg-[#e50914] px-1.5 py-0.5 text-[9px] font-black text-white">
                        PLAYING
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>

        {/* All Channels Grid Below */}
        <section className="space-y-4 pt-4">
          <h2 className="text-lg font-bold text-white">
            All Channels ({filteredChannels.length})
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {filteredChannels.map((ch) => {
              const selected = activeChannel?.id === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    selectChannel(ch);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={`group flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition ${
                    selected
                      ? "border-[#e50914] bg-[#e50914]/15"
                      : "border-white/10 bg-[#181818] hover:border-white/30 hover:bg-[#222222]"
                  }`}
                >
                  <div className="relative flex h-14 w-full items-center justify-center rounded-lg bg-white/95 p-2">
                    {ch.logoUrl ? (
                      <img
                        src={ch.logoUrl}
                        alt={ch.name}
                        loading="lazy"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <Tv className="h-7 w-7 text-neutral-700" />
                    )}
                    <span className="absolute top-1 right-1 rounded bg-[#e50914] px-1 py-0.5 text-[8px] font-black text-white">
                      LIVE
                    </span>
                  </div>
                  <div className="w-full truncate text-xs font-bold text-white">
                    {ch.name}
                  </div>
                  <div className="text-[10px] text-neutral-400">{ch.group}</div>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
