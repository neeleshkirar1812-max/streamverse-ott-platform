import { Suspense } from "react";
import { getStorefrontData } from "@/lib/catalog";
import { getSiteConfig } from "@/lib/settings";
import { StorefrontShell } from "@/components/ott/StorefrontShell";

export const dynamic = "force-dynamic";

export default async function SeriesPage({
  searchParams,
}: {
  searchParams: Promise<{ channel?: string }>;
}) {
  const sp = await searchParams;
  const channelSlug = sp.channel || null;

  const [site, data] = await Promise.all([
    getSiteConfig(),
    getStorefrontData({ channelSlug, type: "SERIES" }),
  ]);

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#141414]" />}>
      <StorefrontShell
        siteName={site.siteName}
        tagline={site.tagline}
        channels={data.channels}
        activeChannelSlug={channelSlug}
        featured={data.featured}
        rows={data.rows}
        pageHeading="TV Series"
      />
    </Suspense>
  );
}
