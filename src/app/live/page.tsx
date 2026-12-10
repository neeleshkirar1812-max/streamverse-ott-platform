import { getActiveChannels, getActiveLiveChannels } from "@/lib/catalog";
import { getSiteConfig } from "@/lib/settings";
import { LiveTvClient } from "@/components/ott/LiveTvClient";

export const dynamic = "force-dynamic";

export default async function LiveTvPage({
  searchParams,
}: {
  searchParams: Promise<{ channel?: string }>;
}) {
  const sp = await searchParams;
  const [site, channels, liveChannels] = await Promise.all([
    getSiteConfig(),
    getActiveChannels(),
    getActiveLiveChannels(),
  ]);

  return (
    <LiveTvClient
      siteName={site.siteName}
      channels={channels}
      liveChannels={liveChannels}
      initialChannelSlug={sp.channel || null}
    />
  );
}
