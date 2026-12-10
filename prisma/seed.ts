import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Public open HLS & MP4 sample streams for demonstration playback
const STREAMS = {
  TOS_HLS:
    "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8",
  BBB_HLS: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
  APPLE_HLS:
    "https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8",
  SINTEL_MP4:
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
  ELEPHANT_MP4:
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
  BLAZES_MP4:
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
  ESCAPES_MP4:
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
  FUN_MP4:
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
  JOY_MP4:
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4",
  MELTDOWN_MP4:
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
  BULLRUN_MP4:
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
  SUBARU_MP4:
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
};

function art(title: string, genre: string, variant: "poster" | "backdrop", theme: string) {
  const q = new URLSearchParams({ title, genre, variant, theme, v: "2" });
  return `/api/artwork?${q.toString()}`;
}

async function main() {
  const reset = process.argv.includes("--reset");
  const email = (process.env.ADMIN_EMAIL || "admin@streamverse.local").trim().toLowerCase();
  const envHash = process.env.ADMIN_PASSWORD_HASH || "";
  const passwordHash = envHash || bcrypt.hashSync("Admin@123456", 10);

  await prisma.adminUser.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash },
  });

  await prisma.siteSetting.upsert({
    where: { key: "siteName" },
    update: {},
    create: { key: "siteName", value: process.env.NEXT_PUBLIC_SITE_NAME || "StreamVerse" },
  });

  await prisma.siteSetting.upsert({
    where: { key: "tagline" },
    update: {},
    create: {
      key: "tagline",
      value: "Multi-Hub OTT Platform with TMDB Auto-Sync & Adaptive HLS Streaming",
    },
  });

  await prisma.siteSetting.upsert({
    where: { key: "noticeBanner" },
    update: {},
    create: {
      key: "noticeBanner",
      value:
        "Important Note: Switch between OTT Hubs from the top-right grid menu. Add your TMDB API key & licensed .m3u8 streams in Admin CMS.",
    },
  });

  if (reset) {
    await prisma.titleCategory.deleteMany();
    await prisma.episode.deleteMany();
    await prisma.title.deleteMany();
    await prisma.category.deleteMany();
    await prisma.channel.deleteMany();
  }

  const channelConfigs = [
    {
      name: "Cinema Plus",
      slug: "cinema-plus",
      tagline: "Blockbuster Action, Sci-Fi & Tentpole Films",
      accentColor: "#e50914",
      badgeText: "PLUS",
      order: 1,
    },
    {
      name: "Originals Hub",
      slug: "originals",
      tagline: "Flagship Drama, Thriller & Crime Web Series",
      accentColor: "#10b981",
      badgeText: "ORIG",
      order: 2,
    },
    {
      name: "Indie Vault",
      slug: "indie-vault",
      tagline: "Festival Gems & Indian Regional Cinema",
      accentColor: "#0ea5e9",
      badgeText: "INDIE",
      order: 3,
    },
    {
      name: "Anime World",
      slug: "anime-world",
      tagline: "Animated Worlds & Fantasy Adventures",
      accentColor: "#f59e0b",
      badgeText: "ANIME",
      order: 4,
    },
    {
      name: "DocuStream",
      slug: "docustream",
      tagline: "Space, Nature & Deep Dive Documentaries",
      accentColor: "#a855f7",
      badgeText: "DOCU",
      order: 5,
    },
  ];

  const channels = new Map<string, string>();
  for (const cfg of channelConfigs) {
    const ch = await prisma.channel.upsert({
      where: { slug: cfg.slug },
      update: {
        name: cfg.name,
        tagline: cfg.tagline,
        accentColor: cfg.accentColor,
        badgeText: cfg.badgeText,
        order: cfg.order,
      },
      create: cfg,
    });
    channels.set(cfg.slug, ch.id);
  }

  const categoryConfigs = [
    { name: "Top 10 Series Today", slug: "top-10-series", isTopTen: true, order: 1 },
    { name: "Trending Now", slug: "trending-now", isTopTen: false, order: 2 },
    { name: "Blockbuster Adrenaline Action", slug: "action-adrenaline", isTopTen: false, order: 3 },
    { name: "Top 10 Movies Today", slug: "top-10-movies", isTopTen: true, order: 4 },
    { name: "Hindi Movies & Web Series", slug: "hindi-picks", isTopTen: false, order: 5 },
    { name: "Edge-of-the-Seat Thrillers", slug: "thrillers", isTopTen: false, order: 6 },
    { name: "Critically Acclaimed Crime Shows", slug: "crime-shows", isTopTen: false, order: 7 },
    { name: "Sci-Fi & Cyberpunk Worlds", slug: "sci-fi-worlds", isTopTen: false, order: 8 },
    { name: "Anime & Animated Adventures", slug: "anime-animation", isTopTen: false, order: 9 },
    { name: "Indian & Indie Cinema", slug: "indie-regional", isTopTen: false, order: 10 },
    { name: "Documentary & Cosmic Adventures", slug: "docu-space", isTopTen: false, order: 11 },
    { name: "Recently Added", slug: "recently-added", isTopTen: false, order: 12 },
  ];

  const categories = new Map<string, string>();
  for (const cfg of categoryConfigs) {
    const cat = await prisma.category.upsert({
      where: { slug: cfg.slug },
      update: { name: cfg.name, isTopTen: cfg.isTopTen, order: cfg.order },
      create: cfg,
    });
    categories.set(cfg.slug, cat.id);
  }

  const existingLiveCount = await prisma.liveChannel.count();
  if (existingLiveCount === 0) {
    const ftaChannels = [
      { slug: "dd-national-hd", name: "DD National HD", group: "Entertainment", streamUrl: "https://fta.ektv.in/live/15/master.m3u8", logoUrl: "https://ltsk-cdn.s3.eu-west-1.amazonaws.com/jumpstart/Temp_Live/cdn/HLS/Channel/transparentImages/DD%20National.png", isFeatured: true },
      { slug: "dd-news-hd", name: "DD News HD", group: "News", streamUrl: "https://mumbai-edge.smartplaytv.in/DDNews/index.m3u8", logoUrl: "https://ltsk-cdn.s3.eu-west-1.amazonaws.com/jumpstart/Temp_Live/cdn/HLS/Channel/transparentImages/DD%20News%20HD.png", isFeatured: true },
      { slug: "dd-india", name: "DD India", group: "News", streamUrl: "https://fta.ektv.in/live/119/119_0.m3u8", youtubeChannelId: "UC7e9xwvvHwARcZAKg_gC91Q", logoUrl: "https://dtil.tmsimg.com/assets/s158251_ld_h15_aa.png?lock=720x540" },
      { slug: "dd-sports-hd", name: "DD Sports HD", group: "Sports", streamUrl: "https://cdn.pishow.tv/ott/live/1161/master.m3u8", logoUrl: "https://dtil.tmsimg.com/assets/s158255_ld_h15_aa.png?lock=720x540", isFeatured: true },
      { slug: "dd-bharati", name: "DD Bharati", group: "Culture", streamUrl: "https://cdn.pishow.tv/ott/live/10/master.m3u8", youtubeChannelId: "UC64W3bJc2XfXQ0r8Z-zD99g", logoUrl: "https://i.imgur.com/4tfUIEo.png" },
      { slug: "dd-kisan", name: "DD Kisan", group: "Education", streamUrl: "https://mumbai-edge.smartplaytv.in/DDKisan/index.m3u8", logoUrl: "https://i.imgur.com/x56WJEa.png" },
      { slug: "dd-madhya-pradesh", name: "DD Madhya Pradesh", group: "Regional", streamUrl: "https://mumbai-edge.smartplaytv.in/ddmadhyapradesh/index.m3u8", logoUrl: "https://dtil.tmsimg.com/assets/s142790_ld_h15_aa.png?lock=720x540" },
      { slug: "aaj-tak-hd", name: "Aaj Tak HD", group: "News", streamUrl: "https://feeds.intoday.in/aajtak/api/aajtakhd/master.m3u8", youtubeChannelId: "UCttspn_VV58QWx9bPtS3e1g", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_AAJ_TAK/images/LOGO_HD/image.png", isFeatured: true },
      { slug: "abp-news", name: "ABP News", group: "News", streamUrl: "https://abpmitv.akamaized.net/hls/live/2042842/abpnews/master.m3u8", youtubeChannelId: "UCRWFSbif-RFENbBrSiez1DA", logoUrl: "https://dtil.tmsimg.com/assets/s158138_ld_h15_aa.png?lock=720x540" },
      { slug: "ndtv-india", name: "NDTV India", group: "News", streamUrl: "https://backupndtvindiaelemarchana.akamaized.net/hls/live/2004134/ndtvindia/master_1.m3u8", youtubeChannelId: "UCND1cIsfQ12V1wz90P9B64w", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_NDTV_INDIA/images/LOGO_HD/image.png" },
      { slug: "ndtv-24x7", name: "NDTV 24x7", group: "News", streamUrl: "https://web-ndtv24x7-uk.akamaized.net/hls/live/2109290/ndtv24x7uk/master.m3u8", logoUrl: "https://dtil.tmsimg.com/assets/s154895_ld_h15_aa.png?lock=720x540" },
      { slug: "india-tv", name: "India TV", group: "News", streamUrl: "https://vg-indiatv-waves.vgcdn.net/vglive-sk-394591/playlist.m3u8", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_INDIA_TV/images/LOGO_HD/image.png" },
      { slug: "india-tv-speed-news", name: "India TV Speed News", group: "News", streamUrl: "https://cc-lyf4c0hwzg5dd.akamaized.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-lyf4c0hwzg5dd/v1/vglive-sk-479089/main.m3u8", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_INDIA_TV_SPEED_NEWS/images/LOGO_HD/image.png" },
      { slug: "cnbc-awaaz", name: "CNBC Awaaz", group: "Business", streamUrl: "https://n18syndication.akamaized.net/bpk-tv/CNBC_Awaaz_NW18_MOB/output01/master.m3u8", logoUrl: "https://jiotvimages.cdn.jio.com/dare_images/images/CNBCAwaaz.png" },
      { slug: "cnbc-tv18", name: "CNBC TV18", group: "Business", streamUrl: "https://n18syndication.akamaized.net/bpk-tv/CNBC_TV18_NW18_MOB/output01/index.m3u8", logoUrl: "https://jiotvimages.cdn.jio.com/dare_images/images/CNBCTV18.png" },
      { slug: "ndtv-profit", name: "NDTV Profit", group: "Business", streamUrl: "https://ndtvprofit.akamaized.net/hls/live/2107404/ndtvprofit/chunklist_5.m3u8", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_NDTV_PROFIT_PRIME/images/LOGO_HD/image.png" },
      { slug: "goldmines", name: "Goldmines", group: "Movies", streamUrl: "https://mumt04.tangotv.in/m18aqlK4GOLDMINES/index.m3u8", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_GOLDMINES/images/LOGO_HD/image.png", isFeatured: true },
      { slug: "goldmines-bollywood", name: "Goldmines Bollywood", group: "Movies", streamUrl: "https://mumt03.tangotv.in/Dsly5z3HGOLDMINESBOLLYWOOD/index.m3u8", logoUrl: "https://i.imgur.com/6mNQ9mM.png" },
      { slug: "goldmines-action", name: "Goldmines Action", group: "Movies", streamUrl: "https://fta.ektv.in/live/584/master.m3u8", logoUrl: "https://yt3.googleusercontent.com/_X6U6bMLF-pTu5wBMFwsSI6aubGrXk2B0kUKdGiLIMqFLyDIne4Ot4ro76BS1S8fX3pWcCwS=s900-c-k-c0x00ffffff-no-rj" },
      { slug: "goldmines-movies", name: "Goldmines Movies", group: "Movies", streamUrl: "https://mumt04.tangotv.in/m18aqlK4GOLDMINEMOVIES/index.m3u8", logoUrl: "https://dtil.tmsimg.com/assets/s142881_ld_h15_aa.png?lock=720x540" },
      { slug: "b4u-bhojpuri", name: "B4U Bhojpuri", group: "Movies", streamUrl: "https://cdnb4u.wiseplayout.com/B4U_Bhojpuri/master.m3u8", logoUrl: "https://i.imgur.com/NwOQUDp.png" },
      { slug: "epic-bhojpuri-digital", name: "Epic Bhojpuri Digital", group: "Movies", streamUrl: "https://cc-8hy4a26pz2uos.akamaized.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-8hy4a26pz2uos/playlist.m3u8", logoUrl: "https://dtil.tmsimg.com/assets/GNLZZGG0032BVJ8.png?lock=720x540" },
      { slug: "mh-one-movies", name: "MH One Movies", group: "Movies", streamUrl: "https://fta.ektv.in/live/639/master.m3u8" },
      { slug: "dangal-tv", name: "Dangal TV", group: "Entertainment", streamUrl: "https://live-dangal2.akamaized.net/liveabr/playlist.m3u8", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_DANGAL/images/LOGO_HD/image.png", isFeatured: true },
      { slug: "epic-tv-digital", name: "Epic TV Digital", group: "Entertainment", streamUrl: "https://d1fodel5fjpe8b.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/pb-68r9vf9490xt2/master.m3u8?ads.ads_cdn=cf&ads.cdn=cf", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_EPIC/images/LOGO_HD/image.png" },
      { slug: "epic-bharat-digital", name: "Epic Bharat Digital", group: "Entertainment", streamUrl: "https://dt4psgz92awc5.cloudfront.net/v1/master/071c0467fcd02420cdf0d8a1ca3524b96c27a151/naazara_tv/master.m3u8", logoUrl: "https://dtil.tmsimg.com/assets/GNLZZGG0032BW6T.png?lock=720x540" },
      { slug: "epic-crimes", name: "Epic Crimes", group: "Documentary", streamUrl: "https://cc-wsuyg2uxeak04.akamaized.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-wsuyg2uxeak04/master.m3u8", logoUrl: "https://i.imgur.com/a5kaqDc.png" },
      { slug: "epic-kids-digital", name: "Epic Kids Digital", group: "Kids", streamUrl: "https://cc-t8lqe1o99pszu.akamaized.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-t8lqe1o99pszu/playlist.m3u8", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_GUBBARE/images/LOGO_HD/image.png" },
      { slug: "9xm", name: "9XM", group: "Music", streamUrl: "https://wiselp.wiseplayout.com/9XM/master.m3u8", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_9XM/images/LOGO_HD/image.png", isFeatured: true },
      { slug: "9x-jalwa", name: "9X Jalwa", group: "Music", streamUrl: "https://wiselp.wiseplayout.com/9X_Jalwa/master.m3u8", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_9X_JALWA/images/LOGO_HD/image.png" },
      { slug: "9x-tashan", name: "9X Tashan", group: "Music", streamUrl: "https://amg01281-9xmediapvtltd-9xtashan-samsungin-xz1sd.amagi.tv/playlist/amg01281-9xmediapvtltd-9xtashan-samsungin/playlist.m3u8", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_9X_TASHAN/images/LOGO_HD/image.png" },
      { slug: "mastiii", name: "Mastiii", group: "Music", streamUrl: "https://mumbai-edge.smartplaytv.in/MastiMusic/index.m3u8", logoUrl: "https://i.imgur.com/lxgXHx4.png" },
      { slug: "epic-music-digital", name: "Epic Music (ShowBox)", group: "Music", streamUrl: "https://cc-3cyxq80qusspd.akamaized.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-3cyxq80qusspd/playlist.m3u8", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_SHOWBOX/images/LOGO_HD/image.png" },
      { slug: "music-india", name: "Music India", group: "Music", streamUrl: "https://fta.ektv.in/live/158/master.m3u8", logoUrl: "https://dtil.tmsimg.com/assets/s143563_ld_h15_aa.png?lock=720x540" },
      { slug: "ndtv-good-times", name: "NDTV Good Times", group: "Lifestyle", streamUrl: "https://amg01448-samsungin-ndtvgoodtimes-samsungin-ad-gp.amagi.tv/playlist/amg01448-samsungin-ndtvgoodtimes-samsungin/playlist.m3u8", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_GOOD_TIMES/images/LOGO_HD/image.png" },
      { slug: "ndtv-mpcg", name: "NDTV MPCG", group: "Regional", streamUrl: "https://ndtvregional.akamaized.net/hls/live/2102726-b/ndtvmpcg/master_1.m3u8", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_NDTV_MPCG/images/LOGO_HD/image.png" },
      { slug: "ndtv-marathi", name: "NDTV Marathi", group: "Regional", streamUrl: "https://web-ndtv-marathi.akamaized.net/hls/live/2110470/ndtvmarathi/master_1.m3u8", logoUrl: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_NDTV_MARATHI/images/LOGO_HD/image.png" },
      { slug: "wion-live", name: "WION World News", group: "News", youtubeChannelId: "UC_gUM8rL-Lrg6O3adPW9K1g", source: "YOUTUBE" },
      { slug: "isro-official-live", name: "ISRO Official Live", group: "Science", youtubeChannelId: "UCw5hEVOTfz_AfzsNFWyNlNg", source: "YOUTUBE" },
    ];

    for (let i = 0; i < ftaChannels.length; i++) {
      const ch = ftaChannels[i];
      await prisma.liveChannel.upsert({
        where: { slug: ch.slug },
        update: {},
        create: {
          slug: ch.slug,
          name: ch.name,
          group: ch.group,
          logoUrl: ch.logoUrl || null,
          streamUrl: ch.streamUrl || null,
          youtubeChannelId: ch.youtubeChannelId || null,
          source: ch.source || "FTA_M3U",
          isFeatured: Boolean(ch.isFeatured),
          order: i + 1,
        },
      });
    }
    console.log(`Seeded ${ftaChannels.length} Indian Free-to-Air Live TV channels`);
  }

  const existingCount = await prisma.title.count();
  if (existingCount > 0) {
    console.log("Titles already seeded. Pass --reset to re-seed.");
    return;
  }

  const seedTitles = [
    {
      slug: "tears-of-steel-chronicles",
      type: "MOVIE",
      title: "Tears of Steel",
      overview:
        "In a futuristic Neo-Amsterdam, warriors and scientists unite at the Oude Kerk to rescue the city from biomechanical forces in a visually stunning cyberpunk battle.",
      tagline: "Humanity's last stand in Neo-Amsterdam",
      year: 2026,
      runtime: "1h 48m",
      maturityRating: "U/A 13+",
      matchScore: 98,
      quality: "4K HDR",
      languages: "English, Hindi, Tamil",
      genres: "Sci-Fi, Action, Cyberpunk",
      cast: "Derek de Lint, Sergio Hasselbaink, Rogier Schippers",
      director: "Ian Hubert",
      moodTags: "Visually Stunning, Cyberpunk, High-Stakes",
      theme: "crimson",
      streamUrl: STREAMS.TOS_HLS,
      streamType: "HLS",
      isFeatured: true,
      views: 28400,
      channelSlug: "cinema-plus",
      cats: ["trending-now", "top-10-movies", "action-adrenaline", "sci-fi-worlds", "recently-added"],
    },
    {
      slug: "shadow-protocol-zero",
      type: "SERIES",
      title: "Shadow Protocol: Zero",
      overview:
        "When an encrypted orbital network goes dark above Mumbai and Geneva, a retired cyber-intelligence analyst hunts a shadow syndicate across three continents.",
      tagline: "Every signal leaves a trace",
      year: 2026,
      runtime: "2 Seasons",
      maturityRating: "U/A 16+",
      matchScore: 97,
      quality: "4K UHD",
      languages: "Hindi, English, Tamil",
      genres: "Crime, Thriller, Espionage",
      cast: "Aarav Verma, Meera Kapoor, Kabir Sen",
      director: "Vikramaditya Rao",
      moodTags: "Suspenseful, Cerebral, Bingeworthy",
      theme: "emerald",
      streamUrl: STREAMS.BBB_HLS,
      streamType: "HLS",
      views: 25900,
      channelSlug: "originals",
      cats: ["top-10-series", "trending-now", "hindi-picks", "thrillers", "crime-shows"],
      episodes: [
        { seasonNumber: 1, episodeNumber: 1, name: "Blackout over Bandra", overview: "Three coastal telecom grids collapse during a live handover.", runtime: "46m", streamUrl: STREAMS.BBB_HLS },
        { seasonNumber: 1, episodeNumber: 2, name: "The Geneva Mirror", overview: "A rogue decryption key points to an insider at the summit.", runtime: "43m", streamUrl: STREAMS.TOS_HLS },
        { seasonNumber: 1, episodeNumber: 3, name: "Dead Drop 09", overview: "A midnight pursuit inside a subsea cable landing station.", runtime: "51m", streamUrl: STREAMS.BLAZES_MP4 },
        { seasonNumber: 2, episodeNumber: 1, name: "Ghost Frequency", overview: "Six months later, a forgotten relay awakens in Svalbard.", runtime: "48m", streamUrl: STREAMS.ESCAPES_MP4 },
      ],
    },
    {
      slug: "cyber-shogun-2099",
      type: "SERIES",
      title: "Cyber Shogun 2099",
      overview:
        "In a neon-drenched floating archipelago, a street courier inherits a sentient katana core hunted by rival corporate dynasties.",
      tagline: "Steel meets silicon",
      year: 2026,
      runtime: "2 Seasons",
      maturityRating: "U/A 16+",
      matchScore: 96,
      quality: "4K",
      languages: "Japanese, English, Hindi",
      genres: "Anime, Action, Cyberpunk",
      cast: "Kenji Sato, Hana Takahashi, Renji Mori",
      director: "Renji Mori",
      moodTags: "Stylized, Kinetic, Dark Fantasy",
      theme: "neon",
      streamUrl: STREAMS.TOS_HLS,
      streamType: "HLS",
      views: 22100,
      channelSlug: "anime-world",
      cats: ["top-10-series", "trending-now", "anime-animation", "sci-fi-worlds"],
      episodes: [
        { seasonNumber: 1, episodeNumber: 1, name: "Neon Harbor", overview: "A parcel run erupts into a rooftop drone chase.", runtime: "24m", streamUrl: STREAMS.TOS_HLS },
        { seasonNumber: 1, episodeNumber: 2, name: "Blade Awakening", overview: "The neural katana binds with its reluctant wielder.", runtime: "24m", streamUrl: STREAMS.BLAZES_MP4 },
        { seasonNumber: 2, episodeNumber: 1, name: "Crimson Citadel", overview: "Old allies clash above Sector 9.", runtime: "26m", streamUrl: STREAMS.APPLE_HLS },
      ],
    },
    {
      slug: "mumbai-heist-chronicles",
      type: "SERIES",
      title: "Dharavi Goldline",
      overview:
        "An ex-customs appraiser and four misfit engineers plan a single impossible night inside the city's deepest bullion vault.",
      tagline: "Trust has no collateral",
      year: 2026,
      runtime: "1 Season",
      maturityRating: "U/A 16+",
      matchScore: 95,
      quality: "4K UHD",
      languages: "Hindi, Marathi, English",
      genres: "Crime, Thriller, Indian",
      cast: "Siddharth Kulkarni, Zoya Sheikh, Rajat Bose",
      director: "Sameer Kulkarni",
      moodTags: "Adrenaline, Clever, Gritty",
      theme: "gold",
      streamUrl: STREAMS.BULLRUN_MP4,
      streamType: "MP4",
      views: 19800,
      channelSlug: "originals",
      cats: ["top-10-series", "hindi-picks", "crime-shows", "thrillers", "recently-added"],
      episodes: [
        { seasonNumber: 1, episodeNumber: 1, name: "Blueprints at Dawn", overview: "The crew tests the magnetic lock bypass.", runtime: "49m", streamUrl: STREAMS.BULLRUN_MP4 },
        { seasonNumber: 1, episodeNumber: 2, name: "Signal Jam", overview: "A monsoon power cut threatens the vault timer.", runtime: "47m", streamUrl: STREAMS.ESCAPES_MP4 },
      ],
    },
    {
      slug: "velocity-apex",
      type: "MOVIE",
      title: "Velocity Apex",
      overview:
        "A fearless endurance racer enters an underground midnight mountain circuit to save her late father's motorsport team.",
      tagline: "No brakes after midnight",
      year: 2026,
      runtime: "2h 06m",
      maturityRating: "U/A 13+",
      matchScore: 95,
      quality: "4K HDR",
      languages: "English, Hindi, Telugu",
      genres: "Action, Thriller, Motorsport",
      cast: "Zoya Khan, Marcus Reed, Dev Arora",
      director: "Rohan Malhotra",
      moodTags: "Fast-Paced, High-Octane, Exciting",
      theme: "crimson",
      streamUrl: STREAMS.SUBARU_MP4,
      streamType: "MP4",
      views: 21400,
      channelSlug: "cinema-plus",
      cats: ["top-10-movies", "trending-now", "action-adrenaline", "thrillers"],
    },
    {
      slug: "monsoon-express",
      type: "MOVIE",
      title: "Monsoon Express",
      overview:
        "During an overnight Konkan railway journey halted by torrential rain, five strangers realize their tickets were booked by the same missing witness.",
      tagline: "One night. Five secrets.",
      year: 2026,
      runtime: "2h 14m",
      maturityRating: "U/A 13+",
      matchScore: 96,
      quality: "HD",
      languages: "Hindi, Marathi",
      genres: "Mystery, Thriller, Indian Cinema",
      cast: "Raghavendra Joshi, Ananya Nair, Devika Rao",
      director: "Nikhil Deshmukh",
      moodTags: "Atmospheric, Suspenseful, Emotional",
      theme: "azure",
      streamUrl: STREAMS.ESCAPES_MP4,
      streamType: "MP4",
      views: 18400,
      channelSlug: "indie-vault",
      cats: ["top-10-movies", "hindi-picks", "thrillers", "indie-regional"],
    },
    {
      slug: "sintel-dragon-quest",
      type: "MOVIE",
      title: "Sintel: Last Dragon",
      overview:
        "A lone wanderer crosses frozen peaks and desert ruins searching for Scales, the young dragon stolen from her as a child.",
      tagline: "Some bonds survive every storm",
      year: 2025,
      runtime: "1h 38m",
      maturityRating: "U/A 13+",
      matchScore: 94,
      quality: "4K HDR",
      languages: "English, Hindi",
      genres: "Fantasy, Animation, Adventure",
      cast: "Halina Reijn, Thom Hoffman",
      director: "Colin Levy",
      moodTags: "Emotional, Epic, Animated",
      theme: "amber",
      streamUrl: STREAMS.SINTEL_MP4,
      streamType: "MP4",
      views: 16200,
      channelSlug: "anime-world",
      cats: ["top-10-movies", "anime-animation", "trending-now"],
    },
    {
      slug: "orbit-nine-expedition",
      type: "SERIES",
      title: "Orbit Nine",
      overview:
        "Deep-space telemetry engineers guide humanity's first autonomous ice-mining probe through Europa's intense radiation belts.",
      tagline: "Beyond the frost line",
      year: 2026,
      runtime: "1 Season",
      maturityRating: "U",
      matchScore: 94,
      quality: "4K HDR",
      languages: "English, Hindi",
      genres: "Documentary, Science, Space",
      cast: "Dr. Elena Vance, Dr. Siddharth Menon",
      director: "Claire Thorne",
      moodTags: "Inspiring, Scientific, Cosmic",
      theme: "violet",
      streamUrl: STREAMS.APPLE_HLS,
      streamType: "HLS",
      views: 14100,
      channelSlug: "docustream",
      cats: ["top-10-series", "docu-space", "sci-fi-worlds"],
      episodes: [
        { seasonNumber: 1, episodeNumber: 1, name: "Launch Window", overview: "Final cryo checks before liftoff.", runtime: "42m", streamUrl: STREAMS.APPLE_HLS },
        { seasonNumber: 1, episodeNumber: 2, name: "Jupiter Gravity Assist", overview: "Slingshot maneuver past Io.", runtime: "45m", streamUrl: STREAMS.TOS_HLS },
      ],
    },
    {
      slug: "delhi-midnight-tales",
      type: "SERIES",
      title: "Delhi Midnight Tales",
      overview:
        "An anthology following late-shift cab drivers, indie musicians, and street chefs whose paths collide between midnight and 5 AM.",
      tagline: "Stories that wake after 12",
      year: 2026,
      runtime: "2 Seasons",
      maturityRating: "U/A 13+",
      matchScore: 94,
      quality: "HD",
      languages: "Hindi, Punjabi",
      genres: "Drama, Indian, Slice of Life",
      cast: "Pankaj Rawat, Shruti Bhardwaj, Armaan Ali",
      director: "Ritu Sharma",
      moodTags: "Warm, Urban, Soulful",
      theme: "amber",
      streamUrl: STREAMS.FUN_MP4,
      streamType: "MP4",
      views: 15200,
      channelSlug: "originals",
      cats: ["top-10-series", "hindi-picks", "indie-regional", "recently-added"],
      episodes: [
        { seasonNumber: 1, episodeNumber: 1, name: "Connaught Circle", overview: "A lost guitar brings two strangers together.", runtime: "34m", streamUrl: STREAMS.FUN_MP4 },
        { seasonNumber: 1, episodeNumber: 2, name: "Chandni Rain", overview: "An unexpected reunion at an old tea stall.", runtime: "38m", streamUrl: STREAMS.JOY_MP4 },
      ],
    },
    {
      slug: "crimson-horizon",
      type: "MOVIE",
      title: "Crimson Horizon",
      overview:
        "Two rival bush pilots fly straight into an ash-filled volcanic cyclone to evacuate a stranded ocean observatory.",
      tagline: "Fly into the storm",
      year: 2026,
      runtime: "2h 08m",
      maturityRating: "U/A 13+",
      matchScore: 92,
      quality: "4K",
      languages: "English, Hindi",
      genres: "Action, Adventure, Disaster",
      cast: "Liam Mercer, Priya Nair",
      director: "Karan Gill",
      moodTags: "Intense, Heroic, Thrilling",
      theme: "crimson",
      streamUrl: STREAMS.BLAZES_MP4,
      streamType: "MP4",
      views: 14900,
      channelSlug: "cinema-plus",
      cats: ["top-10-movies", "action-adrenaline", "recently-added"],
    },
    {
      slug: "the-silent-archive",
      type: "MOVIE",
      title: "The Silent Archive",
      overview:
        "A film restorer in Kolkata uncovers a missing 1974 reel that exposes a decades-old diamond heist.",
      tagline: "Every frame remembers",
      year: 2025,
      runtime: "2h 04m",
      maturityRating: "U/A 13+",
      matchScore: 91,
      quality: "HD",
      languages: "Bengali, Hindi, English",
      genres: "Mystery, Noir, Indie",
      cast: "Ritwik Das, Sohini Chatterjee",
      director: "Anirban Roy",
      moodTags: "Noir, Cerebral, Poetic",
      theme: "azure",
      streamUrl: STREAMS.ELEPHANT_MP4,
      streamType: "MP4",
      views: 11200,
      channelSlug: "indie-vault",
      cats: ["top-10-movies", "indie-regional", "crime-shows", "thrillers"],
    },
    {
      slug: "deep-blue-sanctuary",
      type: "MOVIE",
      title: "Deep Blue Sanctuary",
      overview:
        "Marine cinematographers track bioluminescent reefs and blue whales across the Indian Ocean over four seasons.",
      tagline: "Life beneath the surface",
      year: 2025,
      runtime: "1h 32m",
      maturityRating: "U",
      matchScore: 95,
      quality: "4K HDR",
      languages: "English, Hindi",
      genres: "Documentary, Nature, Ocean",
      cast: "Narrated by Maya Lin",
      director: "Julian Brooks",
      moodTags: "Serene, Breathtaking, Inspiring",
      theme: "azure",
      streamUrl: STREAMS.TOS_HLS,
      streamType: "HLS",
      views: 13800,
      channelSlug: "docustream",
      cats: ["top-10-movies", "docu-space", "trending-now"],
    },
    {
      slug: "big-buck-chronicles",
      type: "MOVIE",
      title: "Forest Guardians",
      overview:
        "A gentle woodland giant outsmarts three mischievous forest troublemakers in a crisp animated family comedy.",
      tagline: "Big heart, bigger comeback",
      year: 2025,
      runtime: "1h 24m",
      maturityRating: "U",
      matchScore: 92,
      quality: "4K",
      languages: "English, Hindi",
      genres: "Animation, Comedy, Family",
      cast: "Open Studio Ensemble",
      director: "Sacha Goedegebure",
      moodTags: "Feel-Good, Family, Witty",
      theme: "emerald",
      streamUrl: STREAMS.BBB_HLS,
      streamType: "HLS",
      views: 12900,
      channelSlug: "anime-world",
      cats: ["top-10-movies", "anime-animation"],
    },
    {
      slug: "kalapani-files",
      type: "SERIES",
      title: "Andaman Blacklist",
      overview:
        "A forensic marine investigator stationed in Port Blair links three cold-case shipwrecks to an illegal cartel.",
      tagline: "No island hides everything",
      year: 2026,
      runtime: "1 Season",
      maturityRating: "U/A 16+",
      matchScore: 93,
      quality: "4K",
      languages: "Hindi, Tamil, English",
      genres: "Crime, Mystery, Indian",
      cast: "Vikrant Sen, Tanya Iyer",
      director: "Meenakshi Menon",
      moodTags: "Dark, Gripping, Suspenseful",
      theme: "emerald",
      streamUrl: STREAMS.MELTDOWN_MP4,
      streamType: "MP4",
      views: 14600,
      channelSlug: "originals",
      cats: ["top-10-series", "crime-shows", "hindi-picks", "thrillers"],
      episodes: [
        { seasonNumber: 1, episodeNumber: 1, name: "Harbor Signal", overview: "A ghost trawler drifts into Ross Island.", runtime: "48m", streamUrl: STREAMS.MELTDOWN_MP4 },
        { seasonNumber: 1, episodeNumber: 2, name: "Low Tide", overview: "Divers recover an encrypted logbook.", runtime: "44m", streamUrl: STREAMS.BBB_HLS },
      ],
    },
    {
      slug: "astral-drift-protocol",
      type: "SERIES",
      title: "Astral Drift",
      overview:
        "Seven sleepers aboard a generation ship wake 90 years early when the vessel alters course toward an uncharted signal.",
      tagline: "Lightyears from home",
      year: 2026,
      runtime: "1 Season",
      maturityRating: "U/A 13+",
      matchScore: 94,
      quality: "4K HDR",
      languages: "English, Hindi",
      genres: "Sci-Fi, Mystery, Space",
      cast: "Nora Patel, Evan Cole, Kenji Abe",
      director: "Soren Lindqvist",
      moodTags: "Cerebral, Cosmic, Mysterious",
      theme: "violet",
      streamUrl: STREAMS.APPLE_HLS,
      streamType: "HLS",
      views: 13400,
      channelSlug: "cinema-plus",
      cats: ["top-10-series", "sci-fi-worlds", "trending-now"],
      episodes: [
        { seasonNumber: 1, episodeNumber: 1, name: "Cryo Bay 4", overview: "Power anomalies wake the navigation team.", runtime: "52m", streamUrl: STREAMS.APPLE_HLS },
      ],
    },
    {
      slug: "spirit-blade-academy",
      type: "SERIES",
      title: "Spirit Blade Academy",
      overview:
        "A blacksmith's apprentice enters an elite floating dojo where students forge elemental spirits into combat blades.",
      tagline: "Forge your destiny",
      year: 2026,
      runtime: "2 Seasons",
      maturityRating: "U/A 13+",
      matchScore: 95,
      quality: "HD",
      languages: "Japanese, Hindi, English",
      genres: "Anime, Fantasy, Action",
      cast: "Yuki Mori, Akira Sato",
      director: "Haruka Tanabe",
      moodTags: "Heroic, Action-Packed, Vibrant",
      theme: "amber",
      streamUrl: STREAMS.JOY_MP4,
      streamType: "MP4",
      views: 17500,
      channelSlug: "anime-world",
      cats: ["top-10-series", "anime-animation", "action-adrenaline"],
      episodes: [
        { seasonNumber: 1, episodeNumber: 1, name: "Trial of Sparks", overview: "First-years face the obsidian arena.", runtime: "24m", streamUrl: STREAMS.JOY_MP4 },
      ],
    },
    {
      slug: "jaipur-palace-intrigue",
      type: "SERIES",
      title: "The Amber Vault",
      overview:
        "Three generations of a Jaipur royal heritage trust clash when a centuries-old ledger surfaces before a global auction.",
      tagline: "Power never retires",
      year: 2025,
      runtime: "1 Season",
      maturityRating: "U/A 13+",
      matchScore: 91,
      quality: "4K",
      languages: "Hindi, English",
      genres: "Drama, Mystery, Indian",
      cast: "Nandini Rathore, Kabir Rathore, Devika Sen",
      director: "Arjun Rathore",
      moodTags: "Lavish, Dramatic, Intriguing",
      theme: "gold",
      streamUrl: STREAMS.FUN_MP4,
      streamType: "MP4",
      views: 11800,
      channelSlug: "originals",
      cats: ["top-10-series", "hindi-picks", "indie-regional"],
      episodes: [
        { seasonNumber: 1, episodeNumber: 1, name: "The Crimson Seal", overview: "The estate's locked wing opens after 40 years.", runtime: "46m", streamUrl: STREAMS.FUN_MP4 },
      ],
    },
    {
      slug: "zero-gravity-chronicles",
      type: "SERIES",
      title: "Inside Orbital Ops",
      overview:
        "Astronauts and flight directors recount the split-second decisions that saved orbital habitats from solar storms.",
      tagline: "250 miles above Earth",
      year: 2025,
      runtime: "1 Season",
      maturityRating: "U",
      matchScore: 92,
      quality: "4K HDR",
      languages: "English, Hindi",
      genres: "Documentary, Space, Science",
      cast: "Cmdr. Alex Rivera, Dr. Priya Shah",
      director: "Hannah Lee",
      moodTags: "Educational, Riveting, Real-Life",
      theme: "azure",
      streamUrl: STREAMS.ELEPHANT_MP4,
      streamType: "MP4",
      views: 9600,
      channelSlug: "docustream",
      cats: ["top-10-series", "docu-space", "recently-added"],
      episodes: [
        { seasonNumber: 1, episodeNumber: 1, name: "Solar Flare Warning", overview: "22 minutes to shield the solar arrays.", runtime: "41m", streamUrl: STREAMS.ELEPHANT_MP4 },
      ],
    },
    {
      slug: "iron-convoy-south",
      type: "MOVIE",
      title: "Iron Convoy",
      overview:
        "An armored medical convoy crossing a desert borderland comes under siege from rogue mercenaries.",
      tagline: "Hold the line at all costs",
      year: 2026,
      runtime: "2h 02m",
      maturityRating: "U/A 16+",
      matchScore: 93,
      quality: "4K",
      languages: "Hindi, Tamil, Telugu, English",
      genres: "Action, Thriller",
      cast: "Arjun Deshmukh, Karthik Reddy",
      director: "Prashanth Verma",
      moodTags: "Explosive, High-Octane, Gritty",
      theme: "crimson",
      streamUrl: STREAMS.BLAZES_MP4,
      streamType: "MP4",
      views: 16900,
      channelSlug: "cinema-plus",
      cats: ["top-10-movies", "action-adrenaline", "hindi-picks", "recently-added"],
    },
    {
      slug: "neon-drift-tokyo",
      type: "MOVIE",
      title: "Neon Drift: Shibuya",
      overview:
        "In 2088 Tokyo, a former sound hacker tracks down a rogue AI DJ broadcasting memories across illegal radio waves.",
      tagline: "Tune into the underground",
      year: 2026,
      runtime: "1h 54m",
      maturityRating: "U/A 13+",
      matchScore: 94,
      quality: "4K HDR",
      languages: "Japanese, English, Hindi",
      genres: "Sci-Fi, Anime, Music",
      cast: "Mina Sato, Hiro Tanaka",
      director: "Kojiro Watanabe",
      moodTags: "Stylish, Neon, Energetic",
      theme: "neon",
      streamUrl: STREAMS.TOS_HLS,
      streamType: "HLS",
      views: 15800,
      channelSlug: "anime-world",
      cats: ["top-10-movies", "sci-fi-worlds", "anime-animation"],
    },
    {
      slug: "varanasi-ghats-sonata",
      type: "MOVIE",
      title: "Ghats of Dawn",
      overview:
        "A young classical flutist returns to Varanasi to reconcile with her estranged guru before the annual river festival.",
      tagline: "Music flows where words stop",
      year: 2025,
      runtime: "1h 59m",
      maturityRating: "U",
      matchScore: 91,
      quality: "HD",
      languages: "Hindi",
      genres: "Drama, Music, Indian Cinema",
      cast: "Shreya Mishra, Pandit Aloknath",
      director: "Neeraj Chaturvedi",
      moodTags: "Soulful, Poetic, Inspiring",
      theme: "gold",
      streamUrl: STREAMS.JOY_MP4,
      streamType: "MP4",
      views: 9900,
      channelSlug: "indie-vault",
      cats: ["hindi-picks", "indie-regional", "recently-added"],
    },
    {
      slug: "night-shift-unit-9",
      type: "SERIES",
      title: "Night Shift: Unit 9",
      overview:
        "Emergency cyber-crime responders race against 60-minute ransom countdowns across hospitals and metro grids.",
      tagline: "Every second costs a city",
      year: 2026,
      runtime: "1 Season",
      maturityRating: "U/A 16+",
      matchScore: 95,
      quality: "4K",
      languages: "English, Hindi",
      genres: "Crime, Thriller, Tech",
      cast: "Maya Brooks, Rohan Kapoor",
      director: "David Cho",
      moodTags: "Taut, Fast-Paced, Cerebral",
      theme: "crimson",
      streamUrl: STREAMS.ESCAPES_MP4,
      streamType: "MP4",
      views: 16400,
      channelSlug: "originals",
      cats: ["crime-shows", "thrillers", "trending-now"],
      episodes: [
        { seasonNumber: 1, episodeNumber: 1, name: "Gridlock 01", overview: "Metro signal servers lock down during rush hour.", runtime: "44m", streamUrl: STREAMS.ESCAPES_MP4 },
      ],
    },
    {
      slug: "himalayan-snow-leopard",
      type: "MOVIE",
      title: "Ghost of Ladakh",
      overview:
        "Wildlife trackers spend two brutal winters at 15,000 feet filming elusive snow leopards in Ladakh.",
      tagline: "Patience in the highest peaks",
      year: 2025,
      runtime: "1h 28m",
      maturityRating: "U",
      matchScore: 96,
      quality: "4K HDR",
      languages: "Hindi, English",
      genres: "Documentary, Wildlife, Indian",
      cast: "Tenzin Norbu",
      director: "Aarti Singh",
      moodTags: "Majestic, Peaceful, Inspiring",
      theme: "azure",
      streamUrl: STREAMS.SUBARU_MP4,
      streamType: "MP4",
      views: 11500,
      channelSlug: "docustream",
      cats: ["docu-space", "indie-regional", "recently-added"],
    },
    {
      slug: "quantum-mirror-movie",
      type: "MOVIE",
      title: "Quantum Mirror",
      overview:
        "A physicist testing an entanglement lens catches a 12-second glimpse of tomorrow's headlines — and must stop a catastrophe.",
      tagline: "See tomorrow, change today",
      year: 2026,
      runtime: "2h 11m",
      maturityRating: "U/A 13+",
      matchScore: 94,
      quality: "4K",
      languages: "English, Hindi",
      genres: "Sci-Fi, Thriller, Mystery",
      cast: "Clara Reyes, Vikram Seth",
      director: "Elena Brooks",
      moodTags: "Mind-Bending, Suspenseful, Clever",
      theme: "violet",
      streamUrl: STREAMS.APPLE_HLS,
      streamType: "HLS",
      views: 14200,
      channelSlug: "cinema-plus",
      cats: ["sci-fi-worlds", "thrillers", "trending-now"],
    },
  ];

  for (let i = 0; i < seedTitles.length; i++) {
    const item = seedTitles[i];
    const firstGenre = item.genres.split(",")[0]?.trim() || item.type;
    const created = await prisma.title.create({
      data: {
        slug: item.slug,
        type: item.type,
        title: item.title,
        overview: item.overview,
        tagline: item.tagline,
        year: item.year,
        runtime: item.runtime,
        maturityRating: item.maturityRating,
        matchScore: item.matchScore,
        quality: item.quality,
        languages: item.languages,
        genres: item.genres,
        cast: item.cast,
        director: item.director,
        moodTags: item.moodTags,
        posterUrl: art(item.title, firstGenre, "poster", item.theme),
        backdropUrl: art(item.title, firstGenre, "backdrop", item.theme),
        streamUrl: item.streamUrl,
        streamType: item.streamType,
        status: "PUBLISHED",
        isFeatured: Boolean(item.isFeatured),
        views: item.views,
        channelId: channels.get(item.channelSlug) || null,
        categories: {
          create: item.cats
            .map((cSlug) => categories.get(cSlug))
            .filter((id): id is string => Boolean(id))
            .map((categoryId) => ({
              categoryId,
              sortOrder: i + 1,
            })),
        },
        episodes: item.episodes
          ? {
              create: item.episodes.map((ep) => ({
                seasonNumber: ep.seasonNumber,
                episodeNumber: ep.episodeNumber,
                name: ep.name,
                overview: ep.overview,
                runtime: ep.runtime,
                thumbUrl: art(`${item.title} S${ep.seasonNumber}E${ep.episodeNumber}`, "EPISODE", "backdrop", item.theme),
                streamUrl: ep.streamUrl,
              })),
            }
          : undefined,
      },
    });
    console.log(`Seeded title ${i + 1}: ${created.title}`);
  }
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
