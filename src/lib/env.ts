export const env = {
  siteName: process.env.NEXT_PUBLIC_SITE_NAME || "StreamVerse",
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    "http://localhost:3001",
  nextAuthSecret: process.env.NEXTAUTH_SECRET || "dev-fallback-secret-change-me",
  adminEmail: (process.env.ADMIN_EMAIL || "admin@streamverse.local").trim().toLowerCase(),
  adminPasswordHash: process.env.ADMIN_PASSWORD_HASH || "",
  tmdbApiKey: process.env.TMDB_API_KEY || "",
};

if (!process.env.NEXTAUTH_URL && process.env.RENDER_EXTERNAL_URL) {
  process.env.NEXTAUTH_URL = process.env.RENDER_EXTERNAL_URL;
}
