import { prisma } from "@/lib/prisma";
import { getSiteConfig } from "@/lib/settings";
import { TmdbImporterClient } from "@/components/admin/TmdbImporterClient";

export const dynamic = "force-dynamic";

export default async function AdminTmdbPage() {
  const [site, channels, categories] = await Promise.all([
    getSiteConfig(),
    prisma.channel.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
    prisma.category.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <TmdbImporterClient
      hasTmdbKey={site.hasTmdbKey}
      channels={channels}
      categories={categories}
    />
  );
}
