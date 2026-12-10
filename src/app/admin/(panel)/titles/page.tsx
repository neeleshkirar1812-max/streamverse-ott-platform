import { prisma } from "@/lib/prisma";
import { TitlesManagerClient } from "@/components/admin/TitlesManagerClient";

export const dynamic = "force-dynamic";

export default async function AdminTitlesPage() {
  const titles = await prisma.title.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      channel: { select: { id: true, name: true, accentColor: true } },
      _count: { select: { episodes: true } },
    },
  });

  return <TitlesManagerClient initialTitles={titles} />;
}
