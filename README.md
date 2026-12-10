# StreamVerse — Multi-Hub OTT Platform, Live TV India & Admin CMS

A full-stack Next.js App Router OTT streaming platform featuring a dark Netflix-inspired UI, multi-OTT hub switcher, Top-10 ranked carousels, Detail Modal with episodes, adaptive HLS video player (`hls.js`), **39+ Free-to-Air Indian Live TV channels**, M3U playlist importer, TMDB automated metadata sync, and an Admin CMS.

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Initialize SQLite database & seed catalog + Live TV channels:**
   ```bash
   npx prisma generate
   npx prisma db push
   npm run seed
   ```
3. **Start dev server:**
   ```bash
   npm run dev -- -p 3001
   ```
   - Storefront: `http://localhost:3001`
   - Live TV India: `http://localhost:3001/live`
   - Admin CMS: `http://localhost:3001/admin`
   - Default Admin Login: `admin@streamverse.local` / `Admin@123456` (change in `/admin/settings`)

## Production Deployment (Render Blueprint)

This repository includes `render.yaml` and `scripts/prepare-db.mjs` which automatically switches Prisma from `sqlite` (local dev) to `postgresql` (production) when `DATABASE_URL` is a `postgresql://` connection string.

1. Push this repository to GitHub.
2. In the Render Dashboard, click **New + → Blueprint** and select this repository.
3. Render automatically provisions the PostgreSQL database (`streamverse-db`) and web service (`streamverse-ott`), runs `npm run render-build`, seeds the catalog + Live TV channels, and starts the app.
4. Optional: After deploy, open `/admin/settings` to set a custom admin password and your free TMDB v3 API key.
