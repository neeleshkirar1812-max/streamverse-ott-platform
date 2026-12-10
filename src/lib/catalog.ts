import { prisma } from "@/lib/prisma";

export interface CatalogTitleCard {
  id: string;
  slug: string;
  type: string;
  title: string;
  overview: string;
  year: number | null;
  runtime: string | null;
  maturityRating: string;
  matchScore: number;
  quality: string;
  genres: string;
  posterUrl: string;
  backdropUrl: string;
  hasStream: boolean;
  trailerKey: string | null;
  channel: {
    id: string;
    name: string;
    slug: string;
    accentColor: string;
    badgeText: string;
  } | null;
}

export interface CatalogRow {
  id: string;
  name: string;
  slug: string;
  isTopTen: boolean;
  items: CatalogTitleCard[];
}

function mapTitleCard(t: {
  id: string;
  slug: string;
  type: string;
  title: string;
  overview: string;
  year: number | null;
  runtime: string | null;
  maturityRating: string;
  matchScore: number;
  quality: string;
  genres: string;
  posterUrl: string;
  backdropUrl: string;
  streamUrl: string | null;
  trailerKey: string | null;
  channel: {
    id: string;
    name: string;
    slug: string;
    accentColor: string;
    badgeText: string;
  } | null;
  episodes?: Array<{ streamUrl: string | null }>;
}): CatalogTitleCard {
  const hasEpisodeStream = (t.episodes || []).some((ep) => Boolean(ep.streamUrl));
  return {
    id: t.id,
    slug: t.slug,
    type: t.type,
    title: t.title,
    overview: t.overview,
    year: t.year,
    runtime: t.runtime,
    maturityRating: t.maturityRating,
    matchScore: t.matchScore,
    quality: t.quality,
    genres: t.genres,
    posterUrl: t.posterUrl,
    backdropUrl: t.backdropUrl,
    hasStream: Boolean(t.streamUrl) || hasEpisodeStream,
    trailerKey: t.trailerKey,
    channel: t.channel,
  };
}

export interface LiveChannelCard {
  id: string;
  slug: string;
  name: string;
  group: string;
  logoUrl: string | null;
  streamUrl: string | null;
  youtubeChannelId: string | null;
  source: string;
  isFeatured: boolean;
}

export async function getActiveLiveChannels(): Promise<LiveChannelCard[]> {
  return prisma.liveChannel.findMany({
    where: { isActive: true },
    orderBy: [{ isFeatured: "desc" }, { order: "asc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      group: true,
      logoUrl: true,
      streamUrl: true,
      youtubeChannelId: true,
      source: true,
      isFeatured: true,
    },
  });
}

export async function getActiveChannels() {
  return prisma.channel.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      tagline: true,
      accentColor: true,
      badgeText: true,
    },
  });
}

export async function getStorefrontData(options?: {
  channelSlug?: string | null;
  type?: "MOVIE" | "SERIES" | null;
}) {
  const channelSlug = options?.channelSlug || null;
  const type = options?.type || null;

  const [channels, categories, fallbackFeatured, allPublished] = await Promise.all([
    getActiveChannels(),
    prisma.category.findMany({
      orderBy: { order: "asc" },
      include: {
        titles: {
          orderBy: { sortOrder: "asc" },
          include: {
            title: {
              include: {
                channel: {
                  select: {
                    id: true,
                    name: true,
                    slug: true,
                    accentColor: true,
                    badgeText: true,
                  },
                },
                episodes: {
                  select: { streamUrl: true },
                },
              },
            },
          },
        },
      },
    }),
    prisma.title.findFirst({
      where: {
        status: "PUBLISHED",
        isFeatured: true,
        ...(type ? { type } : {}),
        ...(channelSlug ? { channel: { slug: channelSlug } } : {}),
      },
      orderBy: { updatedAt: "desc" },
      include: {
        channel: {
          select: {
            id: true,
            name: true,
            slug: true,
            accentColor: true,
            badgeText: true,
          },
        },
        episodes: { select: { streamUrl: true } },
      },
    }),
    prisma.title.findMany({
      where: {
        status: "PUBLISHED",
        ...(type ? { type } : {}),
        ...(channelSlug ? { channel: { slug: channelSlug } } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        channel: {
          select: {
            id: true,
            name: true,
            slug: true,
            accentColor: true,
            badgeText: true,
          },
        },
        episodes: { select: { streamUrl: true } },
      },
    }),
  ]);

  const rows: CatalogRow[] = categories
    .map((cat) => {
      const items = cat.titles
        .map((tc) => tc.title)
        .filter((t) => {
          if (t.status !== "PUBLISHED") return false;
          if (type && t.type !== type) return false;
          if (channelSlug && t.channel?.slug !== channelSlug) return false;
          return true;
        })
        .map(mapTitleCard);

      return {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        isTopTen: cat.isTopTen,
        items,
      };
    })
    .filter((row) => row.items.length > 0);

  if (rows.length === 0 && allPublished.length > 0) {
    rows.push({
      id: "catalog-all",
      name: channelSlug ? "Available in This Hub" : "Recently Added",
      slug: "recently-added",
      isTopTen: false,
      items: allPublished.map(mapTitleCard),
    });
  }

  const featuredRaw = fallbackFeatured || allPublished[0] || null;
  const featured = featuredRaw ? mapTitleCard(featuredRaw) : null;

  return {
    channels,
    featured,
    rows,
  };
}

export async function getTitleDetailByIdOrSlug(idOrSlug: string) {
  const title = await prisma.title.findFirst({
    where: {
      status: "PUBLISHED",
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    include: {
      channel: {
        select: {
          id: true,
          name: true,
          slug: true,
          accentColor: true,
          badgeText: true,
        },
      },
      episodes: {
        orderBy: [{ seasonNumber: "asc" }, { episodeNumber: "asc" }],
      },
    },
  });

  if (!title) return null;

  const suggestionsRaw = await prisma.title.findMany({
    where: {
      status: "PUBLISHED",
      id: { not: title.id },
      ...(title.channelId ? { channelId: title.channelId } : {}),
    },
    take: 6,
    orderBy: { views: "desc" },
    include: {
      channel: {
        select: {
          id: true,
          name: true,
          slug: true,
          accentColor: true,
          badgeText: true,
        },
      },
      episodes: { select: { streamUrl: true } },
    },
  });

  const fallbackSuggestions =
    suggestionsRaw.length >= 3
      ? suggestionsRaw
      : await prisma.title.findMany({
          where: {
            status: "PUBLISHED",
            id: { not: title.id },
          },
          take: 6,
          orderBy: { views: "desc" },
          include: {
            channel: {
              select: {
                id: true,
                name: true,
                slug: true,
                accentColor: true,
                badgeText: true,
              },
            },
            episodes: { select: { streamUrl: true } },
          },
        });

  return {
    ...title,
    suggestions: fallbackSuggestions.map(mapTitleCard),
  };
}

export async function searchCatalog(options: {
  query?: string;
  channelSlug?: string | null;
  type?: "MOVIE" | "SERIES" | null;
  genre?: string | null;
}) {
  const q = options.query?.trim() || "";
  const genre = options.genre?.trim() || "";

  const rows = await prisma.title.findMany({
    where: {
      status: "PUBLISHED",
      ...(options.type ? { type: options.type } : {}),
      ...(options.channelSlug ? { channel: { slug: options.channelSlug } } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { genres: { contains: q } },
              { cast: { contains: q } },
              { overview: { contains: q } },
            ],
          }
        : {}),
      ...(genre ? { genres: { contains: genre } } : {}),
    },
    orderBy: [{ views: "desc" }, { createdAt: "desc" }],
    take: 48,
    include: {
      channel: {
        select: {
          id: true,
          name: true,
          slug: true,
          accentColor: true,
          badgeText: true,
        },
      },
      episodes: { select: { streamUrl: true } },
    },
  });

  return rows.map(mapTitleCard);
}
