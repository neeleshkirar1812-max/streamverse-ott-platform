import { getSiteConfig } from "@/lib/settings";
import { SettingsClient } from "@/components/admin/SettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const site = await getSiteConfig();

  return (
    <SettingsClient
      initialSiteName={site.siteName}
      initialTagline={site.tagline}
      initialNoticeBanner={site.noticeBanner}
      hasTmdbKey={site.hasTmdbKey}
      tmdbKeySource={site.tmdbKeySource}
    />
  );
}
