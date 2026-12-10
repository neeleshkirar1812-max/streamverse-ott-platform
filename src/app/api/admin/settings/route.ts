import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { getSiteConfig, setSetting } from "@/lib/settings";

const patchSettingsSchema = z.object({
  siteName: z.string().min(1).max(60).optional(),
  tagline: z.string().max(200).optional(),
  noticeBanner: z.string().max(400).optional(),
  tmdbApiKey: z.string().max(200).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(100).optional(),
});

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const config = await getSiteConfig();
  return NextResponse.json({
    siteName: config.siteName,
    tagline: config.tagline,
    noticeBanner: config.noticeBanner,
    hasTmdbKey: config.hasTmdbKey,
    tmdbKeySource: config.tmdbKeySource,
  });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = patchSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings payload" }, { status: 400 });
  }

  const d = parsed.data;
  if (d.siteName !== undefined) await setSetting("siteName", d.siteName.trim());
  if (d.tagline !== undefined) await setSetting("tagline", d.tagline.trim());
  if (d.noticeBanner !== undefined) await setSetting("noticeBanner", d.noticeBanner.trim());
  if (d.tmdbApiKey !== undefined) await setSetting("tmdbApiKey", d.tmdbApiKey.trim());

  if (d.newPassword) {
    if (!d.currentPassword) {
      return NextResponse.json(
        { error: "Current password required to set new password" },
        { status: 400 }
      );
    }
    const admin = await prisma.adminUser.findUnique({
      where: { email: guard.session.user?.email || "" },
    });
    if (!admin || !(await bcrypt.compare(d.currentPassword, admin.passwordHash))) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    }
    await prisma.adminUser.update({
      where: { id: admin.id },
      data: { passwordHash: bcrypt.hashSync(d.newPassword, 10) },
    });
  }

  return NextResponse.json({ ok: true });
}
