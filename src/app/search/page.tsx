import { getActiveChannels, searchCatalog } from "@/lib/catalog";
import { getSiteConfig } from "@/lib/settings";
import { SearchClient } from "@/components/ott/SearchClient";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; channel?: string; type?: string; genre?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q || "";
  const channel = sp.channel || "";
  const type = sp.type === "MOVIE" || sp.type === "SERIES" ? sp.type : null;
  const genre = sp.genre || "";

  const [site, channels, results] = await Promise.all([
    getSiteConfig(),
    getActiveChannels(),
    searchCatalog({
      query: q,
      channelSlug: channel || null,
      type,
      genre: genre || null,
    }),
  ]);

  return (
    <SearchClient
      siteName={site.siteName}
      channels={channels}
      initialQuery={q}
      initialChannel={channel}
      initialType={type || ""}
      results={results}
    />
  );
}
