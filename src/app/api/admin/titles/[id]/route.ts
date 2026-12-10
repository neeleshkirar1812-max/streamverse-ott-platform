import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  type: z.enum(["MOVIE", "SERIES"]).optional(),
  overview: z.string().optional(),
  tagline: z.string().nullable().optional(),
  year: z.number().int().min(1900).max(2100).nullable().optional(),
  runtime: z.string().nullable().optional(),
  maturityRating: z.string().optional(),
  matchScore: z.number().int().min(1).max(100).optional(),
  quality: z.string().optional(),
  languages: z.string().optional(),
  genres: z.string().optional(),
  cast: z.string().optional(),
  director: z.string().nullable().optional(),
  moodTags: z.string().nullable().optional(),
  posterUrl: z.string().min(1).optional(),
  backdropUrl: z.string().min(1).optional(),
  trailerKey: z.string().nullable().optional(),
  streamUrl: z.string().nullable().optional(),
  streamType: z.enum(["HLS", "MP4", "NONE"]).optional(),
  subtitleUrl: z.string().nullable().optional(),
  watchUrl: z.string().nullable().optional(),
  status: z.enum(["PUBLISHED", "DRAFT"]).optional(),
  isFeatured: z.boolean().optional(),
  channelId: z.string().nullable().optional(),
  categoryIds: z.array(z.string()).optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const title = await prisma.title.findUnique({
    where: { id },
    include: {
      channel: true,
      categories: { include: { category: true } },
      episodes: { orderBy: [{ seasonNumber: "asc" }, { episodeNumber: "asc" }] },
    },
  });

  if (!title) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ title });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (data.isFeatured) {
    await prisma.title.updateMany({
      where: { isFeatured: true, id: { not: id } },
      data: { isFeatured: false },
    });
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (data.categoryIds !== undefined) {
      await tx.titleCategory.deleteMany({ where: { titleId: id } });
      if (data.categoryIds.length > 0) {
        await tx.titleCategory.createMany({
          data: data.categoryIds.map((categoryId, idx) => ({
            titleId: id,
            categoryId,
            sortOrder: idx + 1,
          })),
        });
      }
    }

    return tx.title.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.type !== undefined ? { type: data.type } : {}),
        ...(data.overview !== undefined ? { overview: data.overview } : {}),
        ...(data.tagline !== undefined ? { tagline: data.tagline } : {}),
        ...(data.year !== undefined ? { year: data.year } : {}),
        ...(data.runtime !== undefined ? { runtime: data.runtime } : {}),
        ...(data.maturityRating !== undefined ? { maturityRating: data.maturityRating } : {}),
        ...(data.matchScore !== undefined ? { matchScore: data.matchScore } : {}),
        ...(data.quality !== undefined ? { quality: data.quality } : {}),
        ...(data.languages !== undefined ? { languages: data.languages } : {}),
        ...(data.genres !== undefined ? { genres: data.genres } : {}),
        ...(data.cast !== undefined ? { cast: data.cast } : {}),
        ...(data.director !== undefined ? { director: data.director } : {}),
        ...(data.moodTags !== undefined ? { moodTags: data.moodTags } : {}),
        ...(data.posterUrl !== undefined ? { posterUrl: data.posterUrl } : {}),
        ...(data.backdropUrl !== undefined ? { backdropUrl: data.backdropUrl } : {}),
        ...(data.trailerKey !== undefined ? { trailerKey: data.trailerKey || null } : {}),
        ...(data.streamUrl !== undefined
          ? { streamUrl: data.streamUrl?.trim() || null }
          : {}),
        ...(data.streamType !== undefined ? { streamType: data.streamType } : {}),
        ...(data.subtitleUrl !== undefined
          ? { subtitleUrl: data.subtitleUrl?.trim() || null }
          : {}),
        ...(data.watchUrl !== undefined ? { watchUrl: data.watchUrl?.trim() || null } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
        ...(data.channelId !== undefined ? { channelId: data.channelId || null } : {}),
      },
      include: {
        channel: true,
        categories: { include: { category: true } },
        episodes: { orderBy: [{ seasonNumber: "asc" }, { episodeNumber: "asc" }] },
      },
    });
  });

  return NextResponse.json({ title: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  await prisma.title.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
