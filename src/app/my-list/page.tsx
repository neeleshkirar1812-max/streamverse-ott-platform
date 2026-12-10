import { getActiveChannels } from "@/lib/catalog";
import { getSiteConfig } from "@/lib/settings";
import { MyListClient } from "@/components/ott/MyListClient";

export const dynamic = "force-dynamic";

export default async function MyListPage() {
  const [site, channels] = await Promise.all([getSiteConfig(), getActiveChannels()]);
  return <MyListClient siteName={site.siteName} channels={channels} />;
}
