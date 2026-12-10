import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { slugify } from "@/lib/slugify";

const categorySchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().optional(),
  isTopTen: z.boolean().default(false),
  order: z.number().int().default(0),
});

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const categories = await prisma.category.findMany({
    orderBy: { order: "asc" },
    include: { _count: { select: { titles: true } } },
  });
  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid category payload" }, { status: 400 });
  }

  const d = parsed.data;
  const category = await prisma.category.create({
    data: {
      name: d.name,
      slug: d.slug?.trim() || slugify(d.name),
      isTopTen: d.isTopTen,
      order: d.order,
    },
  });
  return NextResponse.json({ category }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json({ error: "Category id required" }, { status: 400 });
  }

  const parsed = categorySchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid category update" }, { status: 400 });
  }

  const d = parsed.data;
  const category = await prisma.category.update({
    where: { id },
    data: {
      ...(d.name !== undefined ? { name: d.name } : {}),
      ...(d.isTopTen !== undefined ? { isTopTen: d.isTopTen } : {}),
      ...(d.order !== undefined ? { order: d.order } : {}),
    },
  });
  return NextResponse.json({ category });
}

export async function DELETE(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Category id required" }, { status: 400 });
  }
  await prisma.category.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
