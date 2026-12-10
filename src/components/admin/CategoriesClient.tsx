"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  isTopTen: boolean;
  order: number;
  _count: { titles: number };
}

export function CategoriesClient({
  initialCategories,
}: {
  initialCategories: CategoryItem[];
}) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories);
  const [name, setName] = useState("");
  const [isTopTen, setIsTopTen] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        isTopTen,
        order: categories.length + 1,
      }),
    });
    if (!res.ok) {
      toast.error("Failed to create row");
      return;
    }
    const data = await res.json();
    setCategories((prev) => [...prev, { ...data.category, _count: { titles: 0 } }]);
    setName("");
    setIsTopTen(false);
    toast.success("Carousel row created");
    router.refresh();
  }

  async function toggleTopTen(cat: CategoryItem) {
    const res = await fetch("/api/admin/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cat.id, isTopTen: !cat.isTopTen }),
    });
    if (!res.ok) {
      toast.error("Update failed");
      return;
    }
    setCategories((prev) =>
      prev.map((x) => (x.id === cat.id ? { ...x, isTopTen: !x.isTopTen } : x))
    );
    toast.success("Row style updated");
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this carousel row?")) return;
    const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Delete failed");
      return;
    }
    setCategories((prev) => prev.filter((x) => x.id !== id));
    toast.success("Carousel row deleted");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Carousel Rows</h1>
        <p className="mt-1 text-xs text-slate-400">
          Manage the horizontal rows displayed on the Home, Movies, and Series storefronts.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#14141c] p-5 sm:flex-row sm:items-center"
      >
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Row title (e.g. Weekend Thrillers)"
          className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
        />
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-200">
          <input
            type="checkbox"
            checked={isTopTen}
            onChange={(e) => setIsTopTen(e.target.checked)}
            className="accent-red-600"
          />
          <span>Top-10 Ranked Numbers</span>
        </label>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500"
        >
          <Plus className="h-4 w-4" />
          <span>Add Row</span>
        </button>
      </form>

      <div className="space-y-3">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#14141c] p-4"
          >
            <div>
              <div className="text-sm font-bold text-white">{cat.name}</div>
              <div className="text-xs text-slate-400">
                /{cat.slug} • {cat._count.titles} titles
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleTopTen(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  cat.isTopTen
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-white/5 text-slate-400"
                }`}
              >
                {cat.isTopTen ? "Top-10 Badges ON" : "Standard Row"}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(cat.id)}
                className="rounded-lg border border-white/10 p-2 text-red-400 hover:bg-red-500/15"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
