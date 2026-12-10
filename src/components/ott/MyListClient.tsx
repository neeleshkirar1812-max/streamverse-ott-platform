"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Play, Trash2 } from "lucide-react";
import {
  getMyList,
  toggleMyList,
  type SavedTitle,
} from "@/lib/client-storage";
import { OttNavbar, type NavbarChannel } from "./OttNavbar";
import { ContinueWatchingRow } from "./TitleRow";
import { TitleDetailModal } from "./TitleDetailModal";

interface MyListClientProps {
  siteName: string;
  channels: NavbarChannel[];
}

export function MyListClient({ siteName, channels }: MyListClientProps) {
  const [items, setItems] = useState<SavedTitle[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setItems(getMyList());
    sync();
    window.addEventListener("streamverse:mylist", sync);
    return () => window.removeEventListener("streamverse:mylist", sync);
  }, []);

  return (
    <div className="min-h-screen bg-[#141414] text-white">
      <OttNavbar siteName={siteName} channels={channels} />

      <main className="mx-auto max-w-[1440px] space-y-10 px-4 pt-24 pb-20 sm:px-8">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-white">My List</h1>
          <p className="mt-1 text-sm text-slate-400">
            Your saved watchlist and watch progress stored in this browser.
          </p>
        </div>

        <ContinueWatchingRow />

        {items.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#14141a] p-10 text-center">
            <h2 className="text-lg font-bold text-white">Your watchlist is empty</h2>
            <p className="mt-1 text-sm text-slate-400">
              Click the + button on any movie or series to save it here.
            </p>
            <Link
              href="/"
              className="mt-5 inline-block rounded-lg bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-500"
            >
              Browse Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {items.map((item) => (
              <div
                key={item.id}
                className="group relative overflow-hidden rounded-xl border border-white/10 bg-[#16161d]"
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className="block aspect-[2/3] w-full overflow-hidden"
                >
                  <img
                    src={item.posterUrl}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </button>
                <div className="p-3">
                  <div className="truncate text-sm font-bold text-white">{item.title}</div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {item.year || ""} {item.quality ? `• ${item.quality}` : ""}
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <Link
                      href={`/watch/${item.slug}`}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-white py-1.5 text-xs font-bold text-black hover:bg-slate-200"
                    >
                      <Play className="h-3.5 w-3.5 fill-black" />
                      <span>Play</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleMyList(item)}
                      className="rounded-lg border border-white/15 p-1.5 text-slate-400 hover:border-red-500/50 hover:text-red-400"
                      title="Remove"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <TitleDetailModal
        titleId={selectedId}
        onClose={() => setSelectedId(null)}
        onSelectTitle={(id) => setSelectedId(id)}
      />
    </div>
  );
}
