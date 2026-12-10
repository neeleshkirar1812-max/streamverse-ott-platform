import { prisma } from "@/lib/prisma";
import { TitleEditorForm } from "@/components/admin/TitleEditorForm";

export const dynamic = "force-dynamic";

export default async function NewTitlePage() {
  const [channels, categories] = await Promise.all([
    prisma.channel.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
    prisma.category.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <TitleEditorForm
      mode="create"
      channels={channels}
      categories={categories}
      initialData={{
        title: "",
        type: "MOVIE",
        overview: "",
        tagline: "",
        year: String(new Date().getFullYear()),
        runtime: "",
        maturityRating: "U/A 13+",
        matchScore: 95,
        quality: "4K HDR",
        languages: "Hindi, English",
        genres: "Drama, Action",
        cast: "",
        director: "",
        moodTags: "",
        posterUrl: "/api/artwork?title=New+Release&genre=CINEMA&variant=poster&theme=crimson",
        backdropUrl: "/api/artwork?title=New+Release&genre=CINEMA&variant=backdrop&theme=crimson",
        trailerKey: "",
        streamUrl: "",
        streamType: "HLS",
        subtitleUrl: "",
        watchUrl: "",
        status: "PUBLISHED",
        isFeatured: false,
        channelId: channels[0]?.id || "",
        categoryIds: [],
        episodes: [],
      }}
    />
  );
}
