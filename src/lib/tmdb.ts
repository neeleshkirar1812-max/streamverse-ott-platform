const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_IMG_POSTER = "https://image.tmdb.org/t/p/w500";
const TMDB_IMG_BACKDROP = "https://image.tmdb.org/t/p/w1280";
const TMDB_IMG_STILL = "https://image.tmdb.org/t/p/w500";

export interface TmdbSearchItem {
  tmdbId: number;
  type: "MOVIE" | "SERIES";
  title: string;
  overview: string;
  year: number | null;
  posterUrl: string;
  backdropUrl: string;
  voteAverage: number;
}

export interface TmdbImportedEpisode {
  seasonNumber: number;
  episodeNumber: number;
  name: string;
  overview: string;
  runtime: string | null;
  thumbUrl: string | null;
}

export interface TmdbImportedDetails {
  tmdbId: number;
  type: "MOVIE" | "SERIES";
  title: string;
  overview: string;
  tagline: string | null;
  year: number | null;
  runtime: string | null;
  maturityRating: string;
  matchScore: number;
  languages: string;
  genres: string;
  cast: string;
  director: string | null;
  posterUrl: string;
  backdropUrl: string;
  trailerKey: string | null;
  episodes: TmdbImportedEpisode[];
}

function buildUrl(path: string, apiKey: string, params: Record<string, string> = {}) {
  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set("api_key", apiKey);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  return url.toString();
}

async function fetchTmdbJson<T>(path: string, apiKey: string, params: Record<string, string> = {}): Promise<T> {
  const res = await fetch(buildUrl(path, apiKey, params), {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`TMDB error ${res.status}: ${text.slice(0, 180)}`);
  }
  return res.json() as Promise<T>;
}

function formatRuntime(minutes?: number | null): string | null {
  if (!minutes || minutes <= 0) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function fallbackArtwork(title: string, genre: string, variant: "poster" | "backdrop") {
  const q = new URLSearchParams({ title, genre, variant, theme: "crimson" });
  return `/api/artwork?${q.toString()}`;
}

export async function searchTmdb(
  query: string,
  mediaType: "all" | "movie" | "tv",
  apiKey: string
): Promise<TmdbSearchItem[]> {
  const endpoint =
    mediaType === "movie" ? "/search/movie" : mediaType === "tv" ? "/search/tv" : "/search/multi";

  const data = await fetchTmdbJson<{
    results: Array<{
      id: number;
      media_type?: string;
      title?: string;
      name?: string;
      overview?: string;
      release_date?: string;
      first_air_date?: string;
      poster_path?: string | null;
      backdrop_path?: string | null;
      vote_average?: number;
    }>;
  }>(endpoint, apiKey, { query, include_adult: "false" });

  return (data.results || [])
    .filter((item) => {
      if (endpoint === "/search/multi") {
        return item.media_type === "movie" || item.media_type === "tv";
      }
      return true;
    })
    .slice(0, 20)
    .map((item) => {
      const resolvedType: "MOVIE" | "SERIES" =
        mediaType === "tv" || item.media_type === "tv" ? "SERIES" : "MOVIE";
      const rawTitle = item.title || item.name || "Untitled";
      const dateStr = item.release_date || item.first_air_date || "";
      const year = dateStr ? Number.parseInt(dateStr.slice(0, 4), 10) || null : null;

      return {
        tmdbId: item.id,
        type: resolvedType,
        title: rawTitle,
        overview: item.overview || "",
        year,
        posterUrl: item.poster_path
          ? `${TMDB_IMG_POSTER}${item.poster_path}`
          : fallbackArtwork(rawTitle, resolvedType, "poster"),
        backdropUrl: item.backdrop_path
          ? `${TMDB_IMG_BACKDROP}${item.backdrop_path}`
          : fallbackArtwork(rawTitle, resolvedType, "backdrop"),
        voteAverage: Math.round((item.vote_average || 7) * 10),
      };
    });
}

export async function fetchTmdbDiscoverList(
  category: "trending" | "popular" | "top_rated",
  mediaType: "movie" | "tv",
  apiKey: string
): Promise<TmdbSearchItem[]> {
  const path =
    category === "trending" ? `/trending/${mediaType}/week` : `/${mediaType}/${category}`;

  const data = await fetchTmdbJson<{
    results: Array<{
      id: number;
      title?: string;
      name?: string;
      overview?: string;
      release_date?: string;
      first_air_date?: string;
      poster_path?: string | null;
      backdrop_path?: string | null;
      vote_average?: number;
    }>;
  }>(path, apiKey);

  return (data.results || []).slice(0, 20).map((item) => {
    const resolvedType: "MOVIE" | "SERIES" = mediaType === "tv" ? "SERIES" : "MOVIE";
    const rawTitle = item.title || item.name || "Untitled";
    const dateStr = item.release_date || item.first_air_date || "";
    const year = dateStr ? Number.parseInt(dateStr.slice(0, 4), 10) || null : null;

    return {
      tmdbId: item.id,
      type: resolvedType,
      title: rawTitle,
      overview: item.overview || "",
      year,
      posterUrl: item.poster_path
        ? `${TMDB_IMG_POSTER}${item.poster_path}`
        : fallbackArtwork(rawTitle, resolvedType, "poster"),
      backdropUrl: item.backdrop_path
        ? `${TMDB_IMG_BACKDROP}${item.backdrop_path}`
        : fallbackArtwork(rawTitle, resolvedType, "backdrop"),
      voteAverage: Math.round((item.vote_average || 7) * 10),
    };
  });
}

export async function fetchTmdbFullDetails(
  tmdbId: number,
  type: "MOVIE" | "SERIES",
  apiKey: string
): Promise<TmdbImportedDetails> {
  const mediaPath = type === "SERIES" ? `/tv/${tmdbId}` : `/movie/${tmdbId}`;
  const detail = await fetchTmdbJson<{
    id: number;
    title?: string;
    name?: string;
    overview?: string;
    tagline?: string;
    release_date?: string;
    first_air_date?: string;
    runtime?: number;
    episode_run_time?: number[];
    number_of_seasons?: number;
    adult?: boolean;
    vote_average?: number;
    genres?: Array<{ name: string }>;
    spoken_languages?: Array<{ english_name?: string; name?: string }>;
    poster_path?: string | null;
    backdrop_path?: string | null;
    credits?: {
      cast?: Array<{ name: string }>;
      crew?: Array<{ name: string; job?: string }>;
    };
    videos?: {
      results?: Array<{ key: string; site: string; type: string }>;
    };
    seasons?: Array<{ season_number: number }>;
  }>(mediaPath, apiKey, { append_to_response: "credits,videos" });

  const resolvedTitle = detail.title || detail.name || `Title ${tmdbId}`;
  const dateStr = detail.release_date || detail.first_air_date || "";
  const year = dateStr ? Number.parseInt(dateStr.slice(0, 4), 10) || null : null;
  const genres = (detail.genres || []).map((g) => g.name).join(", ");
  const cast = (detail.credits?.cast || [])
    .slice(0, 8)
    .map((c) => c.name)
    .join(", ");
  const directorCrew = (detail.credits?.crew || []).find((c) => c.job === "Director");
  const trailer =
    (detail.videos?.results || []).find(
      (v) => v.site === "YouTube" && v.type === "Trailer"
    ) || (detail.videos?.results || []).find((v) => v.site === "YouTube");

  const languages =
    (detail.spoken_languages || [])
      .slice(0, 4)
      .map((l) => l.english_name || l.name)
      .filter(Boolean)
      .join(", ") || "English";

  const seasonCount = detail.number_of_seasons || 0;
  const runtime =
    type === "SERIES"
      ? `${seasonCount} Season${seasonCount === 1 ? "" : "s"}`
      : formatRuntime(detail.runtime);

  const episodes: TmdbImportedEpisode[] = [];
  if (type === "SERIES") {
    const validSeasons = (detail.seasons || [])
      .map((s) => s.season_number)
      .filter((n) => n > 0)
      .slice(0, 3);

    for (const seasonNum of validSeasons) {
      const seasonData = await fetchTmdbJson<{
        episodes?: Array<{
          episode_number: number;
          name?: string;
          overview?: string;
          runtime?: number | null;
          still_path?: string | null;
        }>;
      }>(`/tv/${tmdbId}/season/${seasonNum}`, apiKey).catch(() => ({ episodes: [] }));

      for (const ep of seasonData.episodes || []) {
        episodes.push({
          seasonNumber: seasonNum,
          episodeNumber: ep.episode_number,
          name: ep.name || `Episode ${ep.episode_number}`,
          overview: ep.overview || "",
          runtime: formatRuntime(ep.runtime),
          thumbUrl: ep.still_path ? `${TMDB_IMG_STILL}${ep.still_path}` : null,
        });
      }
    }
  }

  return {
    tmdbId: detail.id,
    type,
    title: resolvedTitle,
    overview: detail.overview || "",
    tagline: detail.tagline || null,
    year,
    runtime,
    maturityRating: detail.adult ? "A 18+" : "U/A 13+",
    matchScore: Math.min(99, Math.max(72, Math.round((detail.vote_average || 7.8) * 10))),
    languages,
    genres: genres || (type === "SERIES" ? "Drama, Series" : "Drama"),
    cast,
    director: directorCrew?.name || null,
    posterUrl: detail.poster_path
      ? `${TMDB_IMG_POSTER}${detail.poster_path}`
      : fallbackArtwork(resolvedTitle, genres || type, "poster"),
    backdropUrl: detail.backdrop_path
      ? `${TMDB_IMG_BACKDROP}${detail.backdrop_path}`
      : fallbackArtwork(resolvedTitle, genres || type, "backdrop"),
    trailerKey: trailer?.key || null,
    episodes,
  };
}
