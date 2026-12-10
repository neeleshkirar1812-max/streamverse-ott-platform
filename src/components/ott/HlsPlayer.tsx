"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Hls from "hls.js";
import {
  ArrowLeft,
  ChevronRight,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Subtitles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { saveWatchProgress } from "@/lib/client-storage";

interface QualityLevel {
  index: number;
  label: string;
}

interface HlsPlayerProps {
  titleId: string;
  slug: string;
  title: string;
  posterUrl: string;
  backdropUrl: string;
  type: string;
  streamUrl: string | null;
  streamType: string;
  subtitleUrl?: string | null;
  trailerKey?: string | null;
  seasonNumber?: number;
  episodeNumber?: number;
  episodeName?: string;
  initialTime?: number;
  nextEpisodeHref?: string | null;
  nextEpisodeLabel?: string | null;
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function HlsPlayer({
  titleId,
  slug,
  title,
  posterUrl,
  backdropUrl,
  type,
  streamUrl,
  streamType,
  subtitleUrl,
  trailerKey,
  seasonNumber,
  episodeNumber,
  episodeName,
  initialTime = 0,
  nextEpisodeHref,
  nextEpisodeLabel,
}: HlsPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [levels, setLevels] = useState<QualityLevel[]>([]);
  const [activeLevel, setActiveLevel] = useState<number>(-1);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mode, setMode] = useState<"stream" | "trailer">(
    streamUrl ? "stream" : trailerKey ? "trailer" : "stream"
  );

  // Record view once on load
  useEffect(() => {
    fetch("/api/public/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titleId }),
    }).catch(() => null);
  }, [titleId]);

  // Initialize HLS / MP4 playback
  useEffect(() => {
    if (mode !== "stream" || !streamUrl) return;
    const video = videoRef.current;
    if (!video) return;

    setErrorMsg(null);
    setLevels([]);
    setActiveLevel(-1);

    const isHls =
      streamType === "HLS" || streamUrl.toLowerCase().includes(".m3u8");

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
      });
      hlsRef.current = hls;
      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
        const parsedLevels = data.levels
          .map((lvl, idx) => ({
            index: idx,
            label: lvl.height ? `${lvl.height}p` : `${Math.round((lvl.bitrate || 0) / 1000)}k`,
          }))
          .reverse();
        setLevels(parsedLevels);
        if (initialTime > 2) {
          video.currentTime = initialTime;
        }
        video.play().catch(() => setPlaying(false));
      });

      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          setErrorMsg(
            "Unable to load this stream right now. Verify the licensed HLS URL and CORS headers."
          );
        }
      });

      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    }

    video.src = streamUrl;
    const onLoaded = () => {
      if (initialTime > 2) video.currentTime = initialTime;
      video.play().catch(() => setPlaying(false));
    };
    const onErr = () => {
      setErrorMsg("Video stream failed to load. Check the stream URL in Admin CMS.");
    };
    video.addEventListener("loadedmetadata", onLoaded);
    video.addEventListener("error", onErr);
    return () => {
      video.removeEventListener("loadedmetadata", onLoaded);
      video.removeEventListener("error", onErr);
    };
  }, [mode, streamUrl, streamType, initialTime]);

  // Persist watch progress every 5s
  useEffect(() => {
    if (mode !== "stream" || !streamUrl) return;
    const interval = setInterval(() => {
      const v = videoRef.current;
      if (!v || v.paused || !v.duration) return;
      saveWatchProgress({
        id: titleId,
        slug,
        title,
        posterUrl,
        backdropUrl,
        type,
        seasonNumber,
        episodeNumber,
        episodeName,
        progressSeconds: v.currentTime,
        durationSeconds: v.duration,
        updatedAt: Date.now(),
      });
    }, 5000);
    return () => clearInterval(interval);
  }, [
    mode,
    streamUrl,
    titleId,
    slug,
    title,
    posterUrl,
    backdropUrl,
    type,
    seasonNumber,
    episodeNumber,
    episodeName,
  ]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const v = videoRef.current;
      if (!v || mode !== "stream") return;
      if (["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        if (v.paused) v.play().catch(() => null);
        else v.pause();
      } else if (e.key === "ArrowRight") {
        v.currentTime = Math.min(v.duration || 0, v.currentTime + 10);
      } else if (e.key === "ArrowLeft") {
        v.currentTime = Math.max(0, v.currentTime - 10);
      } else if (e.key.toLowerCase() === "m") {
        v.muted = !v.muted;
        setMuted(v.muted);
      } else if (e.key.toLowerCase() === "f") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  function pingControls() {
    setControlsVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setControlsVisible(false);
        setShowSettings(false);
      }
    }, 3200);
  }

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => null);
    else v.pause();
    pingControls();
  }

  function seekTo(seconds: number) {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(duration || 0, seconds));
    setCurrentTime(v.currentTime);
    pingControls();
  }

  function toggleMute() {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  }

  function handleVolumeChange(val: number) {
    const v = videoRef.current;
    if (!v) return;
    v.volume = val;
    v.muted = val === 0;
    setVolume(val);
    setMuted(val === 0);
  }

  function changeQuality(levelIndex: number) {
    setActiveLevel(levelIndex);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
    }
    setShowSettings(false);
  }

  function changeSpeed(rate: number) {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    setShowSettings(false);
  }

  function toggleSubtitles() {
    const v = videoRef.current;
    if (!v || !v.textTracks.length) return;
    const next = !subtitlesEnabled;
    for (let i = 0; i < v.textTracks.length; i++) {
      v.textTracks[i].mode = next ? "showing" : "hidden";
    }
    setSubtitlesEnabled(next);
  }

  function toggleFullscreen() {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => null);
    } else {
      el.requestFullscreen().catch(() => null);
    }
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={pingControls}
      className="relative aspect-video w-full overflow-hidden rounded-lg border border-white/10 bg-black shadow-2xl"
    >
      {mode === "trailer" && trailerKey ? (
        <div className="relative h-full w-full">
          <iframe
            src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&rel=0`}
            title={`${title} Trailer`}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
          />
          {!streamUrl && (
            <div className="absolute top-3 left-3 rounded-lg bg-black/80 px-3 py-1.5 text-xs text-amber-200 backdrop-blur">
              Playing Official Trailer (No licensed HLS stream attached yet)
            </div>
          )}
        </div>
      ) : !streamUrl ? (
        <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center">
          <img
            src={backdropUrl}
            alt={title}
            className="absolute inset-0 h-full w-full object-cover opacity-30 blur-sm"
          />
          <div className="relative z-10 max-w-md space-y-3 rounded-2xl border border-white/15 bg-black/80 p-6 backdrop-blur-md">
            <div className="text-lg font-bold text-white">No Licensed Stream Attached</div>
            <p className="text-xs leading-relaxed text-slate-300">
              This title has metadata synced in the catalog. Attach your licensed HLS{" "}
              <code className="rounded bg-white/10 px-1 py-0.5">.m3u8</code> or{" "}
              <code className="rounded bg-white/10 px-1 py-0.5">.mp4</code> URL in the Admin CMS to play it here.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <Link
                href={`/admin/titles/${titleId}`}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-red-500"
              >
                Attach Stream in Admin
              </Link>
              <Link
                href="/"
                className="rounded-lg border border-white/20 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                Back to Browse
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <>
          <video
            ref={videoRef}
            poster={backdropUrl}
            playsInline
            crossOrigin="anonymous"
            onClick={togglePlay}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onDurationChange={(e) => setDuration(e.currentTarget.duration)}
            className="h-full w-full cursor-pointer object-contain bg-black"
          >
            {subtitleUrl && (
              <track
                kind="subtitles"
                src={subtitleUrl}
                srcLang="en"
                label="English"
                default
              />
            )}
          </video>

          {errorMsg && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/85 p-6 text-center">
              <div className="max-w-md space-y-3">
                <p className="text-sm font-semibold text-red-400">{errorMsg}</p>
                <Link
                  href={`/admin/titles/${titleId}`}
                  className="inline-block rounded-lg bg-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25"
                >
                  Inspect Stream URL in Admin
                </Link>
              </div>
            </div>
          )}

          {/* Top Bar */}
          <div
            className={`absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/85 to-transparent p-4 transition-opacity duration-300 ${
              controlsVisible ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur hover:bg-black"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Link>

            <div className="text-center">
              <div className="text-sm font-bold text-white">{title}</div>
              {seasonNumber && episodeNumber && (
                <div className="text-[11px] text-slate-300">
                  Season {seasonNumber} • Episode {episodeNumber}
                  {episodeName ? ` — ${episodeName}` : ""}
                </div>
              )}
            </div>

            {trailerKey ? (
              <button
                type="button"
                onClick={() => setMode("trailer")}
                className="rounded-full border border-white/20 bg-black/60 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-black"
              >
                Switch to Trailer
              </button>
            ) : (
              <div className="w-16" />
            )}
          </div>

          {/* Bottom Controls */}
          <div
            className={`absolute inset-x-0 bottom-0 z-20 space-y-2 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-4 pt-8 pb-3 transition-opacity duration-300 ${
              controlsVisible ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            {/* Seek Bar */}
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/25 accent-red-600"
              aria-label="Seek video"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? "Pause" : "Play"}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black transition hover:bg-slate-200"
                >
                  {playing ? (
                    <Pause className="h-4 w-4 fill-black" />
                  ) : (
                    <Play className="h-4 w-4 fill-black ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => seekTo(currentTime - 10)}
                  title="Rewind 10s"
                  className="rounded-full p-1.5 text-slate-200 hover:bg-white/15"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => seekTo(currentTime + 10)}
                  title="Forward 10s"
                  className="rounded-full p-1.5 text-slate-200 hover:bg-white/15"
                >
                  <RotateCw className="h-4 w-4" />
                </button>

                <div className="hidden items-center gap-1.5 sm:flex">
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="rounded-full p-1.5 text-slate-200 hover:bg-white/15"
                    aria-label="Mute"
                  >
                    {muted || volume === 0 ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="h-1 w-16 cursor-pointer accent-white"
                    aria-label="Volume"
                  />
                </div>

                <span className="text-xs font-medium tabular-nums text-slate-300">
                  {formatClock(currentTime)} / {formatClock(duration)}
                </span>
              </div>

              <div className="relative flex items-center gap-2">
                {nextEpisodeHref && (
                  <Link
                    href={nextEpisodeHref}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
                  >
                    <span>{nextEpisodeLabel || "Next Episode"}</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                )}

                {subtitleUrl && (
                  <button
                    type="button"
                    onClick={toggleSubtitles}
                    title="Toggle Subtitles"
                    className={`rounded-full p-1.5 transition ${
                      subtitlesEnabled
                        ? "bg-white/20 text-white"
                        : "text-slate-400 hover:bg-white/10"
                    }`}
                  >
                    <Subtitles className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowSettings((prev) => !prev)}
                  className="rounded-full p-1.5 text-slate-200 hover:bg-white/15"
                  title="Quality & Speed"
                >
                  <Settings className="h-4 w-4" />
                </button>

                {showSettings && (
                  <div className="absolute right-8 bottom-10 w-52 rounded-xl border border-white/15 bg-[#121218]/95 p-3 text-xs shadow-2xl backdrop-blur-xl">
                    {levels.length > 0 && (
                      <div className="mb-3">
                        <div className="mb-1.5 font-semibold text-slate-400 uppercase">
                          Quality
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => changeQuality(-1)}
                            className={`rounded px-2 py-1 font-semibold ${
                              activeLevel === -1
                                ? "bg-red-600 text-white"
                                : "bg-white/10 text-slate-200"
                            }`}
                          >
                            Auto
                          </button>
                          {levels.map((lvl) => (
                            <button
                              key={lvl.index}
                              type="button"
                              onClick={() => changeQuality(lvl.index)}
                              className={`rounded px-2 py-1 font-semibold ${
                                activeLevel === lvl.index
                                  ? "bg-red-600 text-white"
                                  : "bg-white/10 text-slate-200"
                              }`}
                            >
                              {lvl.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="mb-1.5 font-semibold text-slate-400 uppercase">
                        Speed
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[0.75, 1, 1.25, 1.5, 2].map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => changeSpeed(r)}
                            className={`rounded px-2 py-1 font-semibold ${
                              playbackRate === r
                                ? "bg-red-600 text-white"
                                : "bg-white/10 text-slate-200"
                            }`}
                          >
                            {r}x
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="rounded-full p-1.5 text-slate-200 hover:bg-white/15"
                  aria-label="Toggle fullscreen"
                >
                  {isFullscreen ? (
                    <Minimize className="h-4 w-4" />
                  ) : (
                    <Maximize className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
