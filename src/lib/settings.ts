import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";

export async function getSetting(key: string): Promise<string | null> {
  const row = await prisma.siteSetting.findUnique({ where: { key } });
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await prisma.siteSetting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}

export async function getSiteConfig() {
  const settings = await prisma.siteSetting.findMany();
  const map = new Map(settings.map((s) => [s.key, s.value]));

  const siteName = map.get("siteName") || env.siteName;
  const dbTmdbKey = map.get("tmdbApiKey") || "";
  const effectiveTmdbKey = env.tmdbApiKey || dbTmdbKey;

  return {
    siteName,
    tagline: map.get("tagline") || "All Your Licensed OTT Hubs, One Cinema Experience",
    noticeBanner: map.get("noticeBanner") || "",
    hasTmdbKey: Boolean(effectiveTmdbKey),
    tmdbKeySource: env.tmdbApiKey ? "env" : dbTmdbKey ? "database" : "none",
    effectiveTmdbKey,
  };
}
