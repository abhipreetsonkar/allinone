"use client";

import { useEffect, useState, type FormEvent } from "react";

interface CategoryRow {
  id: string;
  slug: string;
  route: string;
  sortOrder: number;
  isEnabled: boolean;
  nameEn: string;
  nameHi: string;
  descriptionEn: string;
  descriptionHi: string;
  _count: { tools: number };
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [slug, setSlug] = useState("");
  const [route, setRoute] = useState("/");
  const [nameEn, setNameEn] = useState("");
  const [nameHi, setNameHi] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [descriptionHi, setDescriptionHi] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function loadCategories() {
    const res = await fetch("/api/admin/categories");
    if (!res.ok) return;
    const data = (await res.json()) as { categories: CategoryRow[] };
    setCategories(data.categories);
  }

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/categories", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { categories?: CategoryRow[] } | null) => {
        if (data?.categories) setCategories(data.categories);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        route,
        nameEn,
        nameHi,
        descriptionEn,
        descriptionHi,
        sortOrder: categories.length + 1,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setMessage(data.error || "Could not create category.");
      return;
    }
    setSlug("");
    setRoute("/");
    setNameEn("");
    setNameHi("");
    setDescriptionEn("");
    setDescriptionHi("");
    setMessage("Category created.");
    await loadCategories();
  }

  async function toggleEnabled(cat: CategoryRow) {
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isEnabled: !cat.isEnabled }),
    });
    if (res.ok) await loadCategories();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Categories
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage bilingual tool modules and visibility.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111c30]"
      >
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Add Category
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <input
            required
            placeholder="slug (e.g. audio-tools)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <input
            required
            placeholder="route (e.g. /audio-tools)"
            value={route}
            onChange={(e) => setRoute(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <input
            required
            placeholder="Name (English)"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <input
            required
            placeholder="Name (Hindi)"
            value={nameHi}
            onChange={(e) => setNameHi(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <input
            required
            placeholder="Description (English)"
            value={descriptionEn}
            onChange={(e) => setDescriptionEn(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <input
            required
            placeholder="Description (Hindi)"
            value={descriptionHi}
            onChange={(e) => setDescriptionHi(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
        {message && (
          <p className="mt-3 text-xs font-medium text-sky-700 dark:text-sky-400">
            {message}
          </p>
        )}
        <button
          type="submit"
          className="mt-4 rounded-lg bg-[#0f2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e3a8a] dark:bg-sky-500 dark:text-slate-950"
        >
          Create Category
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111c30]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Route</th>
              <th className="px-4 py-3 font-medium">Tools</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900 dark:text-white">{cat.nameEn}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{cat.nameHi}</p>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                  {cat.route}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                  {cat._count.tools}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleEnabled(cat)}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      cat.isEnabled
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {cat.isEnabled ? "Enabled" : "Disabled"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
