import { NextRequest, NextResponse } from "next/server";
import { getStorefrontData, searchCatalog } from "@/lib/catalog";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const channel = sp.get("channel") || null;
  const typeParam = sp.get("type");
  const type = typeParam === "MOVIE" || typeParam === "SERIES" ? typeParam : null;
  const q = sp.get("q") || "";
  const genre = sp.get("genre") || "";

  if (q || genre) {
    const items = await searchCatalog({
      query: q,
      channelSlug: channel,
      type,
      genre,
    });
    return NextResponse.json({ items });
  }

  const data = await getStorefrontData({ channelSlug: channel, type });
  return NextResponse.json(data);
}
