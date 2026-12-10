import type { Metadata } from "next";
import { Toaster } from "sonner";
import { env } from "@/lib/env";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${env.siteName} | Multi-Hub OTT Streaming Platform`,
    template: `%s | ${env.siteName}`,
  },
  description:
    "Multi-hub OTT streaming storefront powered by automated TMDB metadata sync, adaptive HLS playback, and a licensed stream Admin CMS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark h-full antialiased">
      <body
        suppressHydrationWarning
        className="min-h-full bg-[#141414] text-white font-sans selection:bg-red-600 selection:text-white"
      >
        {children}
        <Toaster theme="dark" richColors position="top-right" />
      </body>
    </html>
  );
}
