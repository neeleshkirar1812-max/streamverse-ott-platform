import { prisma } from "@/lib/prisma";
import { ChannelsClient } from "@/components/admin/ChannelsClient";

export const dynamic = "force-dynamic";

export default async function AdminChannelsPage() {
  const channels = await prisma.channel.findMany({
    orderBy: { order: "asc" },
    include: { _count: { select: { titles: true } } },
  });

  return <ChannelsClient initialChannels={channels} />;
}
