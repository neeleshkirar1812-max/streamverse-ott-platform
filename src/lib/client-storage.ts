"use client";

export interface SavedTitle {
  id: string;
  slug: string;
  title: string;
  posterUrl: string;
  backdropUrl: string;
  type: string;
  year: number | null;
  quality: string;
}

export interface WatchProgressItem {
  id: string;
  slug: string;
  title: string;
  posterUrl: string;
  backdropUrl: string;
  type: string;
  seasonNumber?: number;
  episodeNumber?: number;
  episodeName?: string;
  progressSeconds: number;
  durationSeconds: number;
  updatedAt: number;
}

const MY_LIST_KEY = "streamverse_my_list_v1";
const LIKED_LIST_KEY = "streamverse_liked_v1";
const PROGRESS_KEY = "streamverse_watch_progress_v1";

export function getMyList(): SavedTitle[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MY_LIST_KEY);
    return raw ? (JSON.parse(raw) as SavedTitle[]) : [];
  } catch {
    return [];
  }
}

export function isInMyList(id: string): boolean {
  return getMyList().some((item) => item.id === id);
}

export function toggleMyList(item: SavedTitle): { saved: boolean; list: SavedTitle[] } {
  const current = getMyList();
  const exists = current.some((x) => x.id === item.id);
  const next = exists ? current.filter((x) => x.id !== item.id) : [item, ...current];
  try {
    window.localStorage.setItem(MY_LIST_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("streamverse:mylist"));
  } catch {
    // Ignore storage quota errors
  }
  return { saved: !exists, list: next };
}

export function getLikedIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LIKED_LIST_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function isLikedTitle(id: string): boolean {
  return getLikedIds().includes(id);
}

export function toggleLikedTitle(id: string): boolean {
  const current = getLikedIds();
  const exists = current.includes(id);
  const next = exists ? current.filter((x) => x !== id) : [id, ...current];
  try {
    window.localStorage.setItem(LIKED_LIST_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("streamverse:likes"));
  } catch {
    // Ignore storage quota errors
  }
  return !exists;
}

export function getWatchProgressList(): WatchProgressItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    const parsed = raw ? (JSON.parse(raw) as WatchProgressItem[]) : [];
    return parsed.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 12);
  } catch {
    return [];
  }
}

export function saveWatchProgress(entry: WatchProgressItem) {
  if (typeof window === "undefined") return;
  try {
    const current = getWatchProgressList().filter((item) => item.id !== entry.id);
    const next = [entry, ...current].slice(0, 16);
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("streamverse:progress"));
  } catch {
    // Ignore storage quota errors
  }
}
