import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { slugify } from "@/lib/slugify";

const channelSchema = z.object({
  name: z.string().min(1).max(60),
  slug: z.string().optional(),
  tagline: z.string().nullable().optional(),
  accentColor: z.string().default("#e50914"),
  badgeText: z.string().min(1).max(12).default("HUB"),
  order: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const channels = await prisma.channel.findMany({
    orderBy: { order: "asc" },
    include: { _count: { select: { titles: true } } },
  });
  return NextResponse.json({ channels });
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = channelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid channel payload" }, { status: 400 });
  }

  const d = parsed.data;
  const slug = d.slug?.trim() || slugify(d.name);
  const channel = await prisma.channel.create({
    data: {
      name: d.name,
      slug,
      tagline: d.tagline ?? null,
      accentColor: d.accentColor,
      badgeText: d.badgeText.toUpperCase(),
      order: d.order,
      isActive: d.isActive,
    },
  });
  return NextResponse.json({ channel }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json({ error: "Channel id required" }, { status: 400 });
  }

  const parsed = channelSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid channel update" }, { status: 400 });
  }

  const d = parsed.data;
  const channel = await prisma.channel.update({
    where: { id },
    data: {
      ...(d.name !== undefined ? { name: d.name } : {}),
      ...(d.tagline !== undefined ? { tagline: d.tagline } : {}),
      ...(d.accentColor !== undefined ? { accentColor: d.accentColor } : {}),
      ...(d.badgeText !== undefined ? { badgeText: d.badgeText.toUpperCase() } : {}),
      ...(d.order !== undefined ? { order: d.order } : {}),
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
  await prisma.channel.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
