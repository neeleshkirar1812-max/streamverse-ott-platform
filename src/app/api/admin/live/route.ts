import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { makeUniqueSlug } from "@/lib/slugify";

const createLiveSchema = z.object({
  name: z.string().min(1).max(100),
  group: z.string().min(1).max(50).default("News"),
  logoUrl: z.string().nullable().optional(),
  streamUrl: z.string().nullable().optional(),
  youtubeChannelId: z.string().nullable().optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

const patchLiveSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(100).optional(),
  group: z.string().min(1).max(50).optional(),
  logoUrl: z.string().nullable().optional(),
  streamUrl: z.string().nullable().optional(),
  youtubeChannelId: z.string().nullable().optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const channels = await prisma.liveChannel.findMany({
    orderBy: [{ isFeatured: "desc" }, { order: "asc" }, { name: "asc" }],
  });
  return NextResponse.json({ channels });
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = createLiveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid channel payload" }, { status: 400 });
  }

  const d = parsed.data;
  if (!d.streamUrl?.trim() && !d.youtubeChannelId?.trim()) {
    return NextResponse.json(
      { error: "Provide an HLS .m3u8 URL or a YouTube Channel ID" },
      { status: 400 }
    );
  }

  const baseSlug = makeUniqueSlug(d.name);
  const exists = await prisma.liveChannel.findUnique({ where: { slug: baseSlug } });
  const slug = exists ? makeUniqueSlug(baseSlug, Date.now().toString(36).slice(-4)) : baseSlug;

  const channel = await prisma.liveChannel.create({
    data: {
      slug,
      name: d.name.trim(),
      group: d.group.trim(),
      logoUrl: d.logoUrl?.trim() || null,
      streamUrl: d.streamUrl?.trim() || null,
      youtubeChannelId: d.youtubeChannelId?.trim() || null,
      source: d.youtubeChannelId?.trim() && !d.streamUrl?.trim() ? "YOUTUBE" : "MANUAL",
      isFeatured: d.isFeatured,
      isActive: d.isActive,
    },
  });

  return NextResponse.json({ channel }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = patchLiveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const d = parsed.data;
  const channel = await prisma.liveChannel.update({
    where: { id: d.id },
    data: {
      ...(d.name !== undefined ? { name: d.name.trim() } : {}),
      ...(d.group !== undefined ? { group: d.group.trim() } : {}),
      ...(d.logoUrl !== undefined ? { logoUrl: d.logoUrl?.trim() || null } : {}),
      ...(d.streamUrl !== undefined ? { streamUrl: d.streamUrl?.trim() || null } : {}),
      ...(d.youtubeChannelId !== undefined
        ? { youtubeChannelId: d.youtubeChannelId?.trim() || null }
        : {}),
      ...(d.isFeatured !== undefined ? { isFeatured: d.isFeatured } : {}),
      ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
    },
  });

  return NextResponse.json({ channel });
}

export async function DELETE(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Channel id required" }, { status: 400 });
  }
  await prisma.liveChannel.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
