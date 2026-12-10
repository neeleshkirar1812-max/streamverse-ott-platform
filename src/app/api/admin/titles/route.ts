import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { makeUniqueSlug } from "@/lib/slugify";

const createTitleSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z.string().optional(),
  tmdbId: z.number().int().positive().nullable().optional(),
  type: z.enum(["MOVIE", "SERIES"]).default("MOVIE"),
  overview: z.string().default(""),
  tagline: z.string().nullable().optional(),
  year: z.number().int().min(1900).max(2100).nullable().optional(),
  runtime: z.string().nullable().optional(),
  maturityRating: z.string().default("U/A 13+"),
  matchScore: z.number().int().min(1).max(100).default(94),
  quality: z.string().default("HD"),
  languages: z.string().default("Hindi, English"),
  genres: z.string().default(""),
  cast: z.string().default(""),
  director: z.string().nullable().optional(),
  moodTags: z.string().nullable().optional(),
  posterUrl: z.string().min(1),
  backdropUrl: z.string().min(1),
  trailerKey: z.string().nullable().optional(),
  streamUrl: z.string().nullable().optional(),
  streamType: z.enum(["HLS", "MP4", "NONE"]).default("HLS"),
  subtitleUrl: z.string().nullable().optional(),
  watchUrl: z.string().nullable().optional(),
  status: z.enum(["PUBLISHED", "DRAFT"]).default("PUBLISHED"),
  isFeatured: z.boolean().default(false),
  channelId: z.string().nullable().optional(),
  categoryIds: z.array(z.string()).default([]),
});

export async function GET(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim() || "";
  const channelId = sp.get("channelId") || "";
  const type = sp.get("type") || "";
  const streamFilter = sp.get("stream") || "";

  const titles = await prisma.title.findMany({
    where: {
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { genres: { contains: q } },
              { slug: { contains: q } },
            ],
          }
        : {}),
      ...(channelId ? { channelId } : {}),
      ...(type === "MOVIE" || type === "SERIES" ? { type } : {}),
      ...(streamFilter === "has_stream"
        ? { streamUrl: { not: null } }
        : streamFilter === "no_stream"
          ? { OR: [{ streamUrl: null }, { streamUrl: "" }] }
          : {}),
    },
    orderBy: { updatedAt: "desc" },
    include: {
      channel: true,
      categories: { include: { category: true } },
      _count: { select: { episodes: true } },
    },
  });

  return NextResponse.json({ titles });
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = createTitleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const baseSlug = data.slug?.trim() || makeUniqueSlug(data.title);
  const existing = await prisma.title.findUnique({ where: { slug: baseSlug } });
  const slug = existing ? makeUniqueSlug(baseSlug, Date.now().toString(36).slice(-4)) : baseSlug;

  if (data.isFeatured) {
    await prisma.title.updateMany({ where: { isFeatured: true }, data: { isFeatured: false } });
  }

  const created = await prisma.title.create({
    data: {
      slug,
      tmdbId: data.tmdbId ?? null,
      type: data.type,
      title: data.title,
      overview: data.overview,
      tagline: data.tagline ?? null,
      year: data.year ?? null,
      runtime: data.runtime ?? null,
      maturityRating: data.maturityRating,
      matchScore: data.matchScore,
      quality: data.quality,
      languages: data.languages,
      genres: data.genres,
      cast: data.cast,
      director: data.director ?? null,
      moodTags: data.moodTags ?? null,
      posterUrl: data.posterUrl,
      backdropUrl: data.backdropUrl,
      trailerKey: data.trailerKey ?? null,
      streamUrl: data.streamUrl?.trim() || null,
      streamType: data.streamUrl?.trim() ? data.streamType : "NONE",
      subtitleUrl: data.subtitleUrl?.trim() || null,
      watchUrl: data.watchUrl?.trim() || null,
      status: data.status,
      isFeatured: data.isFeatured,
      channelId: data.channelId || null,
      categories: data.categoryIds.length
        ? {
            create: data.categoryIds.map((categoryId, idx) => ({
              categoryId,
              sortOrder: idx + 1,
            })),
          }
        : undefined,
    },
    include: {
      channel: true,
      categories: { include: { category: true } },
      episodes: true,
    },
  });

  return NextResponse.json({ title: created }, { status: 201 });
}
