import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { isStreamBrowserPlayable, parseM3uPlaylist } from "@/lib/m3u";
import { makeUniqueSlug } from "@/lib/slugify";
import { setSetting } from "@/lib/settings";

const importSchema = z.object({
  m3uUrl: z.string().url().optional(),
  rawText: z.string().optional(),
  filterGroup: z.string().optional(),
  verifyCors: z.boolean().default(true),
  maxImport: z.number().int().min(1).max(250).default(60),
});

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid import payload" }, { status: 400 });
  }

  const { m3uUrl, rawText, filterGroup, verifyCors, maxImport } = parsed.data;
  let content = rawText?.trim() || "";

  if (!content && m3uUrl) {
    try {
      const res = await fetch(m3uUrl, { cache: "no-store" });
      if (!res.ok) {
        return NextResponse.json(
          { error: `Failed to fetch M3U (${res.status})` },
          { status: 502 }
        );
      }
      content = await res.text();
      await setSetting("lastM3uUrl", m3uUrl);
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to fetch M3U URL" },
        { status: 502 }
      );
    }
  }

  if (!content) {
    return NextResponse.json(
      { error: "Provide either an M3U playlist URL or M3U text content" },
      { status: 400 }
    );
  }

  let items = parseM3uPlaylist(content);
  if (filterGroup && filterGroup !== "ALL") {
    const fg = filterGroup.toLowerCase();
    items = items.filter((item) => item.group.toLowerCase() === fg);
  }

  const slice = items.slice(0, maxImport * (verifyCors ? 2 : 1));
  const origin = req.headers.get("origin") || "http://localhost:3001";

  let verifiedItems = slice;
  if (verifyCors) {
    const checks = await Promise.all(
      slice.map(async (item) => ({
        item,
        ok: await isStreamBrowserPlayable(item.streamUrl, origin),
      }))
    );
    verifiedItems = checks.filter((c) => c.ok).map((c) => c.item);
  }

  const toSave = verifiedItems.slice(0, maxImport);
  let importedCount = 0;

  for (let i = 0; i < toSave.length; i++) {
    const ch = toSave[i];
    const cleanName = ch.name.replace(/\s*\([^)]*\)\s*$/, "").trim() || ch.name;
    const baseSlug = makeUniqueSlug(cleanName);

    const existingByUrl = await prisma.liveChannel.findFirst({
      where: { streamUrl: ch.streamUrl },
    });

    if (existingByUrl) {
      await prisma.liveChannel.update({
        where: { id: existingByUrl.id },
        data: {
          name: cleanName,
          group: ch.group,
          logoUrl: ch.logoUrl,
          tvgId: ch.tvgId,
          isActive: true,
        },
      });
      importedCount += 1;
      continue;
    }

    const existingSlug = await prisma.liveChannel.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? makeUniqueSlug(baseSlug, i + 1) : baseSlug;

    await prisma.liveChannel.create({
      data: {
        slug,
        name: cleanName,
        group: ch.group,
        logoUrl: ch.logoUrl,
        streamUrl: ch.streamUrl,
        tvgId: ch.tvgId,
        source: "FTA_M3U",
        isActive: true,
        order: 100 + i,
      },
    });
    importedCount += 1;
  }

  return NextResponse.json({
    parsedTotal: items.length,
    importedCount,
    skippedNonPlayable: slice.length - verifiedItems.length,
  });
}
