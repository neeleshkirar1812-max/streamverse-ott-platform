import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { getSiteConfig } from "@/lib/settings";
import {
  fetchTmdbDiscoverList,
  fetchTmdbFullDetails,
  searchTmdb,
} from "@/lib/tmdb";
import { makeUniqueSlug } from "@/lib/slugify";

const importSchema = z.object({
  items: z
    .array(
      z.object({
        tmdbId: z.number().int().positive(),
        type: z.enum(["MOVIE", "SERIES"]),
        streamUrl: z.string().nullable().optional(),
        streamType: z.enum(["HLS", "MP4", "NONE"]).default("HLS"),
      })
    )
    .min(1)
    .max(20),
  channelId: z.string().nullable().optional(),
  categoryIds: z.array(z.string()).default([]),
  status: z.enum(["PUBLISHED", "DRAFT"]).default("PUBLISHED"),
});

export async function GET(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const config = await getSiteConfig();
  if (!config.effectiveTmdbKey) {
    return NextResponse.json(
      {
        error: "TMDB API key not configured",
        missingKey: true,
        results: [],
      },
      { status: 400 }
    );
  }

  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim() || "";
  const media = (sp.get("media") || "all") as "all" | "movie" | "tv";
  const list = (sp.get("list") || "trending") as "trending" | "popular" | "top_rated";

  try {
    const results = q
      ? await searchTmdb(q, media, config.effectiveTmdbKey)
      : await fetchTmdbDiscoverList(
          list,
          media === "tv" ? "tv" : "movie",
          config.effectiveTmdbKey
        );

    const tmdbIds = results.map((r) => r.tmdbId);
    const existing = await prisma.title.findMany({
      where: { tmdbId: { in: tmdbIds } },
      select: { id: true, tmdbId: true, type: true, slug: true },
    });

    const existingMap = new Map(existing.map((e) => [`${e.type}:${e.tmdbId}`, e]));

    return NextResponse.json({
      results: results.map((r) => ({
        ...r,
        importedId: existingMap.get(`${r.type}:${r.tmdbId}`)?.id ?? null,
      })),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "TMDB request failed" },
      { status: 502 }
    );
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const config = await getSiteConfig();
  if (!config.effectiveTmdbKey) {
    return NextResponse.json({ error: "TMDB API key not configured" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid import request" }, { status: 400 });
  }

  const { items, channelId, categoryIds, status } = parsed.data;
  const imported: Array<{ id: string; title: string; slug: string }> = [];

  for (const item of items) {
    const details = await fetchTmdbFullDetails(
      item.tmdbId,
      item.type,
      config.effectiveTmdbKey
    );

    const existing = await prisma.title.findFirst({
      where: { tmdbId: item.tmdbId, type: item.type },
    });

    const cleanStream = item.streamUrl?.trim() || null;

    if (existing) {
      const updated = await prisma.title.update({
        where: { id: existing.id },
        data: {
          title: details.title,
          overview: details.overview,
          tagline: details.tagline,
          year: details.year,
          runtime: details.runtime,
          maturityRating: details.maturityRating,
          matchScore: details.matchScore,
          languages: details.languages,
          genres: details.genres,
          cast: details.cast,
          director: details.director,
          posterUrl: details.posterUrl,
          backdropUrl: details.backdropUrl,
          trailerKey: details.trailerKey,
          ...(cleanStream ? { streamUrl: cleanStream, streamType: item.streamType } : {}),
          ...(channelId ? { channelId } : {}),
        },
      });
      imported.push({ id: updated.id, title: updated.title, slug: updated.slug });
      continue;
    }

    const baseSlug = makeUniqueSlug(details.title, details.year || item.tmdbId);
    const slugTaken = await prisma.title.findUnique({ where: { slug: baseSlug } });
    const slug = slugTaken
      ? makeUniqueSlug(baseSlug, Date.now().toString(36).slice(-4))
      : baseSlug;

    const created = await prisma.title.create({
      data: {
        slug,
        tmdbId: details.tmdbId,
        type: details.type,
        title: details.title,
        overview: details.overview,
        tagline: details.tagline,
        year: details.year,
        runtime: details.runtime,
        maturityRating: details.maturityRating,
        matchScore: details.matchScore,
        quality: "HD",
        languages: details.languages,
        genres: details.genres,
        cast: details.cast,
        director: details.director,
        posterUrl: details.posterUrl,
        backdropUrl: details.backdropUrl,
        trailerKey: details.trailerKey,
        streamUrl: cleanStream,
        streamType: cleanStream ? item.streamType : "NONE",
        status,
        channelId: channelId || null,
        categories: categoryIds.length
          ? {
              create: categoryIds.map((categoryId, idx) => ({
                categoryId,
                sortOrder: idx + 1,
              })),
            }
          : undefined,
        episodes: details.episodes.length
          ? {
              create: details.episodes.map((ep) => ({
                seasonNumber: ep.seasonNumber,
                episodeNumber: ep.episodeNumber,
                name: ep.name,
                overview: ep.overview,
                runtime: ep.runtime,
                thumbUrl: ep.thumbUrl,
              })),
            }
          : undefined,
      },
    });

    imported.push({ id: created.id, title: created.title, slug: created.slug });
  }

  return NextResponse.json({ imported });
}
