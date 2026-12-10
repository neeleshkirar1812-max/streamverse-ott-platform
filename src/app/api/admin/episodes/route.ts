import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

const createEpisodeSchema = z.object({
  titleId: z.string().min(1),
  seasonNumber: z.number().int().min(1).default(1),
  episodeNumber: z.number().int().min(1),
  name: z.string().min(1).max(200),
  overview: z.string().default(""),
  runtime: z.string().nullable().optional(),
  thumbUrl: z.string().nullable().optional(),
  streamUrl: z.string().nullable().optional(),
  subtitleUrl: z.string().nullable().optional(),
});

const patchEpisodeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(200).optional(),
  overview: z.string().optional(),
  runtime: z.string().nullable().optional(),
  thumbUrl: z.string().nullable().optional(),
  streamUrl: z.string().nullable().optional(),
  subtitleUrl: z.string().nullable().optional(),
});

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = createEpisodeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid episode data" }, { status: 400 });
  }

  const d = parsed.data;
  const episode = await prisma.episode.upsert({
    where: {
      titleId_seasonNumber_episodeNumber: {
        titleId: d.titleId,
        seasonNumber: d.seasonNumber,
        episodeNumber: d.episodeNumber,
      },
    },
    update: {
      name: d.name,
      overview: d.overview,
      runtime: d.runtime ?? null,
      thumbUrl: d.thumbUrl?.trim() || null,
      streamUrl: d.streamUrl?.trim() || null,
      subtitleUrl: d.subtitleUrl?.trim() || null,
    },
    create: {
      titleId: d.titleId,
      seasonNumber: d.seasonNumber,
      episodeNumber: d.episodeNumber,
      name: d.name,
      overview: d.overview,
      runtime: d.runtime ?? null,
      thumbUrl: d.thumbUrl?.trim() || null,
      streamUrl: d.streamUrl?.trim() || null,
      subtitleUrl: d.subtitleUrl?.trim() || null,
    },
  });

  return NextResponse.json({ episode }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = patchEpisodeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  }

  const d = parsed.data;
  const episode = await prisma.episode.update({
    where: { id: d.id },
    data: {
      ...(d.name !== undefined ? { name: d.name } : {}),
      ...(d.overview !== undefined ? { overview: d.overview } : {}),
      ...(d.runtime !== undefined ? { runtime: d.runtime } : {}),
      ...(d.thumbUrl !== undefined ? { thumbUrl: d.thumbUrl?.trim() || null } : {}),
      ...(d.streamUrl !== undefined ? { streamUrl: d.streamUrl?.trim() || null } : {}),
      ...(d.subtitleUrl !== undefined ? { subtitleUrl: d.subtitleUrl?.trim() || null } : {}),
    },
  });

  return NextResponse.json({ episode });
}

export async function DELETE(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Episode id required" }, { status: 400 });
  }
  await prisma.episode.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
