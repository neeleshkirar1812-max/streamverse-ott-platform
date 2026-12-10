import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { TitleEditorForm } from "@/components/admin/TitleEditorForm";

export const dynamic = "force-dynamic";

export default async function EditTitlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [title, channels, categories] = await Promise.all([
    prisma.title.findUnique({
      where: { id },
      include: {
        categories: true,
        episodes: { orderBy: [{ seasonNumber: "asc" }, { episodeNumber: "asc" }] },
      },
    }),
    prisma.channel.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
    prisma.category.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
  ]);

  if (!title) notFound();

  return (
    <TitleEditorForm
      mode="edit"
      channels={channels}
      categories={categories}
      initialData={{
        id: title.id,
        title: title.title,
        type: title.type === "SERIES" ? "SERIES" : "MOVIE",
        overview: title.overview,
        tagline: title.tagline || "",
        year: title.year ? String(title.year) : "",
        runtime: title.runtime || "",
        maturityRating: title.maturityRating,
        matchScore: title.matchScore,
        quality: title.quality,
        languages: title.languages,
        genres: title.genres,
        cast: title.cast,
        director: title.director || "",
        moodTags: title.moodTags || "",
        posterUrl: title.posterUrl,
        backdropUrl: title.backdropUrl,
        trailerKey: title.trailerKey || "",
        streamUrl: title.streamUrl || "",
        streamType:
          title.streamType === "MP4"
            ? "MP4"
            : title.streamType === "NONE"
              ? "NONE"
              : "HLS",
        subtitleUrl: title.subtitleUrl || "",
        watchUrl: title.watchUrl || "",
        status: title.status === "DRAFT" ? "DRAFT" : "PUBLISHED",
        isFeatured: title.isFeatured,
        channelId: title.channelId || "",
        categoryIds: title.categories.map((c) => c.categoryId),
        episodes: title.episodes,
      }}
    />
  );
}
