import { NextRequest } from "next/server";

function escapeXml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const PALETTES: Record<
  string,
  {
    bg1: string;
    mid: string;
    bg2: string;
    glow: string;
    accent: string;
    warm: string;
    sky: string;
  }
> = {
  crimson: {
    bg1: "#580c18",
    mid: "#240a14",
    bg2: "#0b0b10",
    glow: "#ef233c",
    accent: "#ff758f",
    warm: "#ff9e00",
    sky: "#9d0208",
  },
  azure: {
    bg1: "#0a3d62",
    mid: "#0c2238",
    bg2: "#080c14",
    glow: "#00b4d8",
    accent: "#90e0ef",
    warm: "#48cae4",
    sky: "#023e8a",
  },
  emerald: {
    bg1: "#064e3b",
    mid: "#0a2824",
    bg2: "#070c0d",
    glow: "#10b981",
    accent: "#6ee7b7",
    warm: "#2dd4bf",
    sky: "#047857",
  },
  amber: {
    bg1: "#7c2d12",
    mid: "#3b150c",
    bg2: "#0d090b",
    glow: "#f59e0b",
    accent: "#fde68a",
    warm: "#fb7185",
    sky: "#b45309",
  },
  violet: {
    bg1: "#4c1d95",
    mid: "#231042",
    bg2: "#0b0912",
    glow: "#a855f7",
    accent: "#e9d5ff",
    warm: "#f472b6",
    sky: "#6d28d9",
  },
  gold: {
    bg1: "#5c430d",
    mid: "#291e09",
    bg2: "#0b0a09",
    glow: "#eab308",
    accent: "#fef08a",
    warm: "#f97316",
    sky: "#a16207",
  },
  neon: {
    bg1: "#0f172a",
    mid: "#1e1b4b",
    bg2: "#090a12",
    glow: "#ec4899",
    accent: "#22d3ee",
    warm: "#f43f5e",
    sky: "#312e81",
  },
};

function wrapTitle(title: string, maxChars: number): string[] {
  const words = title.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if ((current + " " + word).trim().length <= maxChars) {
      current = (current + " " + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
    if (lines.length === 3) break;
  }
  if (current && lines.length < 3) lines.push(current);
  return lines.length ? lines : ["StreamVerse"];
}

function buildStars(seed: number, width: number, height: number): string {
  let out = "";
  for (let i = 0; i < 24; i++) {
    const x = ((seed * (i + 7) * 37) % 1000) / 1000 * width;
    const y = ((seed * (i + 13) * 53) % 1000) / 1000 * (height * 0.65);
    const r = 0.8 + ((seed + i) % 3) * 0.7;
    const op = 0.25 + ((seed + i * 3) % 6) * 0.1;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#ffffff" opacity="${op.toFixed(2)}"/>`;
  }
  return out;
}

function buildIllustratedScene(
  seed: number,
  width: number,
  height: number,
  isBackdrop: boolean,
  p: { glow: string; accent: string; warm: string; sky: string }
): string {
  const scene = seed % 6;
  const fx = isBackdrop ? width * 0.68 : width * 0.54;
  const fy = isBackdrop ? height * 0.4 : height * 0.36;
  const stars = buildStars(seed, width, height);

  if (scene === 0) {
    // Sci-Fi / Space Planet & Spacecraft Rings
    const r = isBackdrop ? 165 : 108;
    return `
      ${stars}
      <circle cx="${fx}" cy="${fy}" r="${r * 1.35}" fill="${p.glow}" opacity="0.22"/>
      <circle cx="${fx}" cy="${fy}" r="${r}" fill="url(#planetGrad)"/>
      <ellipse cx="${fx}" cy="${fy}" rx="${r * 1.9}" ry="${r * 0.42}" transform="rotate(-18 ${fx} ${fy})" fill="none" stroke="${p.accent}" stroke-width="3.5" opacity="0.78"/>
      <ellipse cx="${fx}" cy="${fy}" rx="${r * 1.55}" ry="${r * 0.32}" transform="rotate(-18 ${fx} ${fy})" fill="none" stroke="${p.warm}" stroke-width="1.5" opacity="0.6"/>
      <polygon points="0,${height * 0.8} ${width * 0.28},${height * 0.65} ${width * 0.62},${height * 0.76} ${width},${height * 0.61} ${width},${height} 0,${height}" fill="#08080c" opacity="0.82"/>
    `;
  }

  if (scene === 1) {
    // Cyberpunk / Action Neon Skyline & Chopper Spotlight
    const count = 9;
    let towers = "";
    for (let i = 0; i < count; i++) {
      const startRatio = isBackdrop ? 0.36 + i * 0.072 : 0.04 + i * 0.105;
      const bw = width * (isBackdrop ? 0.064 : 0.09);
      const bh = height * (0.28 + ((seed + i * 5) % 6) * 0.065);
      const bx = width * startRatio;
      const by = height - bh;
      towers += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="#0a0b12" stroke="${p.accent}" stroke-opacity="0.25" stroke-width="1"/>`;
      if (i % 2 === 0) {
        towers += `<rect x="${bx + 4}" y="${by + 10}" width="${bw - 8}" height="3" fill="${p.glow}" opacity="0.8"/>`;
        towers += `<rect x="${bx + 6}" y="${by + 22}" width="${bw * 0.45}" height="2" fill="${p.accent}" opacity="0.65"/>`;
      }
    }
    return `
      ${stars}
      <circle cx="${fx}" cy="${fy * 0.9}" r="${isBackdrop ? 150 : 98}" fill="${p.warm}" opacity="0.48"/>
      <polygon points="${width * 0.25},${height} ${fx},0 ${fx + 140},0" fill="${p.glow}" opacity="0.16"/>
      <polygon points="${width * 0.88},${height} ${fx - 60},0 ${fx + 40},0" fill="${p.accent}" opacity="0.14"/>
      ${towers}
    `;
  }

  if (scene === 2) {
    // Sunset Mountain Peak & Lone Hero Silhouette / Horizon
    const sunR = isBackdrop ? 130 : 90;
    return `
      ${stars}
      <circle cx="${fx}" cy="${height * 0.46}" r="${sunR * 1.45}" fill="${p.warm}" opacity="0.22"/>
      <circle cx="${fx}" cy="${height * 0.46}" r="${sunR}" fill="url(#planetGrad)" opacity="0.92"/>
      <polygon points="0,${height * 0.78} ${width * 0.25},${height * 0.52} ${width * 0.52},${height * 0.72} ${width * 0.78},${height * 0.46} ${width},${height * 0.7} ${width},${height} 0,${height}" fill="#0a090e" opacity="0.88"/>
      <polygon points="${width * 0.14},${height} ${width * 0.48},${height * 0.58} ${width * 0.85},${height}" fill="#12101a" opacity="0.72"/>
      <line x1="0" y1="${height * 0.78}" x2="${width}" y2="${height * 0.78}" stroke="${p.accent}" stroke-opacity="0.35" stroke-width="1.5"/>
    `;
  }

  if (scene === 3) {
    // Deep Ocean / Mystery Waves & Glowing Beacon
    return `
      ${stars}
      <circle cx="${fx}" cy="${height * 0.34}" r="${isBackdrop ? 120 : 82}" fill="${p.accent}" opacity="0.28"/>
      <circle cx="${fx}" cy="${height * 0.34}" r="${isBackdrop ? 64 : 46}" fill="${p.accent}" opacity="0.55"/>
      <path d="M0,${height * 0.56} Q${width * 0.28},${height * 0.46} ${width * 0.56},${height * 0.58} T${width},${height * 0.5} L${width},${height} L0,${height} Z" fill="${p.sky}" opacity="0.65"/>
      <path d="M0,${height * 0.68} Q${width * 0.35},${height * 0.58} ${width * 0.68},${height * 0.7} T${width},${height * 0.62} L${width},${height} L0,${height} Z" fill="#070a10" opacity="0.88"/>
      <ellipse cx="${fx}" cy="${height * 0.52}" rx="${isBackdrop ? 110 : 65}" ry="8" fill="${p.accent}" opacity="0.4"/>
    `;
  }

  if (scene === 4) {
    // Anime / Fantasy Moon & Torii / Katana Slash Beams
    const moonR = isBackdrop ? 135 : 92;
    return `
      ${stars}
      <circle cx="${fx}" cy="${height * 0.36}" r="${moonR * 1.4}" fill="${p.glow}" opacity="0.24"/>
      <circle cx="${fx}" cy="${height * 0.36}" r="${moonR}" fill="${p.accent}" opacity="0.82"/>
      <line x1="${width * 0.15}" y1="${height * 0.85}" x2="${width * 0.92}" y2="${height * 0.12}" stroke="#ffffff" stroke-width="3" opacity="0.8"/>
      <line x1="${width * 0.18}" y1="${height * 0.88}" x2="${width * 0.95}" y2="${height * 0.15}" stroke="${p.glow}" stroke-width="8" opacity="0.45"/>
      <polygon points="0,${height * 0.74} ${width * 0.36},${height * 0.66} ${width * 0.72},${height * 0.75} ${width},${height * 0.62} ${width},${height} 0,${height}" fill="#09080f" opacity="0.9"/>
    `;
  }

  // Noir Crime / Thriller Prism & Spotlight
  return `
    ${stars}
    <polygon points="${fx},0 ${fx - (isBackdrop ? 260 : 160)},${height} ${fx + (isBackdrop ? 260 : 160)},${height}" fill="${p.glow}" opacity="0.2"/>
    <circle cx="${fx}" cy="${height * 0.38}" r="${isBackdrop ? 110 : 75}" fill="none" stroke="${p.accent}" stroke-width="2.5" opacity="0.65"/>
    <circle cx="${fx}" cy="${height * 0.38}" r="${isBackdrop ? 175 : 120}" fill="none" stroke="${p.warm}" stroke-width="1.5" stroke-dasharray="10 8" opacity="0.45"/>
    <rect x="0" y="${height * 0.72}" width="${width}" height="${height * 0.28}" fill="#08080c" opacity="0.86"/>
  `;
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const title = (sp.get("title") || "StreamVerse Original").slice(0, 60);
  const genre = (sp.get("genre") || "CINEMA").slice(0, 32).toUpperCase();
  const variant = sp.get("variant") === "backdrop" ? "backdrop" : "poster";
  const themeKey = sp.get("theme") || "crimson";
  const palette = PALETTES[themeKey] || PALETTES.crimson;

  const isBackdrop = variant === "backdrop";
  const width = isBackdrop ? 1280 : 500;
  const height = isBackdrop ? 720 : 750;
  const seed = hashSeed(`${title}:${genre}:${themeKey}`);
  const lines = wrapTitle(title, 13);
  const fontSize = 46;
  const lineHeight = 52;
  const startY = 540 - lines.length * 24;

  const sceneMarkup = buildIllustratedScene(seed, width, height, isBackdrop, palette);

  const textNodes = isBackdrop
    ? ""
    : lines
        .map(
          (line, idx) =>
            `<text x="32" y="${startY + idx * lineHeight}" fill="#ffffff" font-family="Inter, Segoe UI, Arial, sans-serif" font-weight="900" font-size="${fontSize}" letter-spacing="-1">${escapeXml(line)}</text>`
        )
        .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.bg1}"/>
      <stop offset="52%" stop-color="${palette.mid}"/>
      <stop offset="100%" stop-color="${palette.bg2}"/>
    </linearGradient>
    <linearGradient id="planetGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.accent}"/>
      <stop offset="55%" stop-color="${palette.glow}"/>
      <stop offset="100%" stop-color="${palette.bg1}"/>
    </linearGradient>
    <radialGradient id="orb1" cx="${isBackdrop ? "70%" : "55%"}" cy="34%" r="58%">
      <stop offset="0%" stop-color="${palette.glow}" stop-opacity="0.62"/>
      <stop offset="100%" stop-color="${palette.glow}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="38%" stop-color="#141414" stop-opacity="0"/>
      <stop offset="100%" stop-color="#141414" stop-opacity="0.96"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <rect width="${width}" height="${height}" fill="url(#orb1)"/>
  ${sceneMarkup}
  <rect width="${width}" height="${height}" fill="url(#fade)"/>
  ${
    isBackdrop
      ? ""
      : `<rect x="30" y="30" width="114" height="24" rx="4" fill="#000000" fill-opacity="0.62" stroke="${palette.glow}" stroke-opacity="0.8"/>
  <text x="41" y="46" fill="#ffffff" font-family="Inter, Segoe UI, Arial, sans-serif" font-weight="900" font-size="11" letter-spacing="1.6">STREAMVERSE</text>
  <text x="32" y="${startY - 26}" fill="${palette.accent}" font-family="Inter, Segoe UI, Arial, sans-serif" font-weight="800" font-size="13" letter-spacing="2.2">${escapeXml(genre)}</text>
  ${textNodes}
  <rect x="32" y="${height - 44}" width="64" height="4" rx="2" fill="${palette.glow}"/>
  <text x="32" y="${height - 24}" fill="#d4d4d8" font-family="Inter, Segoe UI, Arial, sans-serif" font-weight="700" font-size="10" letter-spacing="1.5">4K UHD • MULTI AUDIO</text>`
  }
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, must-revalidate",
    },
  });
}
