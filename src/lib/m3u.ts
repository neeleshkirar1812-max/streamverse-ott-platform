export interface ParsedM3uChannel {
  name: string;
  group: string;
  logoUrl: string | null;
  streamUrl: string;
  tvgId: string | null;
}

function extractAttr(extinfLine: string, attr: string): string {
  const regex = new RegExp(`${attr}="([^"]*)"`, "i");
  const match = extinfLine.match(regex);
  return match?.[1]?.trim() || "";
}

function normalizeGroup(rawGroup: string): string {
  const first = rawGroup.split(";")[0]?.trim() || "";
  if (!first || first.toLowerCase() === "undefined") return "General";
  return first;
}

export function parseM3uPlaylist(rawText: string): ParsedM3uChannel[] {
  const lines = rawText.split(/\r?\n/);
  const seenUrls = new Set<string>();
  const channels: ParsedM3uChannel[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line.startsWith("#EXTINF")) continue;

    const commaIdx = line.indexOf(",");
    const rawName = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : "";
    const cleanName = rawName.replace(/\s*\([^)]*\)\s*$/, "").trim() || rawName;
    if (!cleanName) continue;

    const tvgId = extractAttr(line, "tvg-id") || null;
    const logoUrl = extractAttr(line, "tvg-logo") || null;
    const group = normalizeGroup(extractAttr(line, "group-title"));

    let streamUrl = "";
    for (let j = i + 1; j < lines.length && j <= i + 8; j++) {
      const candidate = lines[j].trim();
      if (!candidate) continue;
      if (candidate.startsWith("#EXTINF")) break;
      if (candidate.startsWith("#")) continue;
      if (/^https?:\/\//i.test(candidate)) {
        streamUrl = candidate;
        break;
      }
    }

    if (!streamUrl || seenUrls.has(streamUrl)) continue;
    seenUrls.add(streamUrl);

    channels.push({
      name: rawName,
      group,
      logoUrl,
      streamUrl,
      tvgId,
    });
  }

  return channels;
}

export async function isStreamBrowserPlayable(
  url: string,
  originHeader = "http://localhost:3001"
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: { Origin: originHeader },
      signal: controller.signal,
      cache: "no-store",
    });
    const cors = res.headers.get("access-control-allow-origin");
    return res.status === 200 && Boolean(cors);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
