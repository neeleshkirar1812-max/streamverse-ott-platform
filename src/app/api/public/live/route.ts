import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const group = sp.get("group")?.trim() || "";
  const q = sp.get("q")?.trim() || "";

  const channels = await prisma.liveChannel.findMany({
    where: {
      isActive: true,
      ...(group && group !== "ALL" ? { group } : {}),
      ...(q
        ? {
            OR: [{ name: { contains: q } }, { group: { contains: q } }],
          }
        : {}),
    },
    orderBy: [{ isFeatured: "desc" }, { order: "asc" }, { name: "asc" }],
  });

  const groups = Array.from(new Set(channels.map((c) => c.group))).sort();

  return NextResponse.json({ channels, groups });
}
