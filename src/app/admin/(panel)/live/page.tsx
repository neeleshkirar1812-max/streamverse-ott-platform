import { prisma } from "@/lib/prisma";
import { getSetting } from "@/lib/settings";
import { LiveManagerClient } from "@/components/admin/LiveManagerClient";

export const dynamic = "force-dynamic";

export default async function AdminLivePage() {
  const [channels, lastM3uUrl] = await Promise.all([
    prisma.liveChannel.findMany({
      orderBy: [{ isFeatured: "desc" }, { order: "asc" }, { name: "asc" }],
    }),
    getSetting("lastM3uUrl"),
  ]);

  return (
    <LiveManagerClient
      initialChannels={channels}
      lastM3uUrl={lastM3uUrl || "https://iptv-org.github.io/iptv/countries/in.m3u"}
    />
  );
}
