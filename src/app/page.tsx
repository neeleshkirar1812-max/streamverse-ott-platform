import { Suspense } from "react";
import { getActiveLiveChannels, getStorefrontData } from "@/lib/catalog";
import { getSiteConfig } from "@/lib/settings";
import { StorefrontShell } from "@/components/ott/StorefrontShell";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ channel?: string }>;
}) {
  const sp = await searchParams;
  const channelSlug = sp.channel || null;

  const [site, data, liveChannels] = await Promise.all([
    getSiteConfig(),
    getStorefrontData({ channelSlug }),
    channelSlug ? Promise.resolve([]) : getActiveLiveChannels(),
  ]);

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#141414]" />}>
      <StorefrontShell
        siteName={site.siteName}
        tagline={site.tagline}
        noticeBanner={site.noticeBanner}
        channels={data.channels}
        activeChannelSlug={channelSlug}
        featured={data.featured}
        rows={data.rows}
        liveChannels={liveChannels}
      />
    </Suspense>
  );
}
