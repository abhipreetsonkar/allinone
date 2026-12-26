"use client";

import { useEffect, useState, type FormEvent } from "react";

interface SeoEntry {
  path: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  ogImageUrl: string | null;
  noIndex: boolean;
}

export default function AdminSeoPage() {
  const [entries, setEntries] = useState<SeoEntry[]>([]);
  const [form, setForm] = useState<SeoEntry>({
    path: "/",
    titleEn: "",
    titleHi: "",
    descriptionEn: "",
    descriptionHi: "",
    ogImageUrl: "",
    noIndex: false,
  });
  const [message, setMessage] = useState<string | null>(null);

  async function loadEntries() {
    const res = await fetch("/api/admin/seo");
    if (!res.ok) return;
    const data = (await res.json()) as { entries: SeoEntry[] };
    setEntries(data.entries);
  }

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/seo", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { entries?: SeoEntry[] } | null) => {
        if (data?.entries) setEntries(data.entries);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/admin/seo", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        ogImageUrl: form.ogImageUrl || null,
      }),
    });
    if (!res.ok) {
      const err = (await res.json()) as { error?: string };
      setMessage(err.error || "Could not save SEO metadata.");
      return;
    }
    setMessage(`Saved SEO metadata for ${form.path}`);
    await loadEntries();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          SEO Metadata (EN & HI)
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage search titles, descriptions, and indexing defaults per route.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30]"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Route Path
            </label>
            <input
              required
              value={form.path}
              onChange={(e) => setForm({ ...form, path: e.target.value })}
              placeholder="/pdf-tools"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <label className="mt-6 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={form.noIndex}
              onChange={(e) => setForm({ ...form, noIndex: e.target.checked })}
            />
            Prevent search indexing (noindex)
          </label>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Title (English)
            </label>
            <input
              required
              value={form.titleEn}
              onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Title (Hindi)
            </label>
            <input
              required
              value={form.titleHi}
              onChange={(e) => setForm({ ...form, titleHi: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Description (English)
            </label>
            <textarea
              required
              rows={2}
              value={form.descriptionEn}
              onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Description (Hindi)
            </label>
            <textarea
              required
              rows={2}
              value={form.descriptionHi}
              onChange={(e) => setForm({ ...form, descriptionHi: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        {message && (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {message}
          </p>
        )}

        <button
          type="submit"
          className="rounded-lg bg-[#0f2744] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1e3a8a] dark:bg-sky-500 dark:text-slate-950"
        >
          Save SEO Entry
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111c30]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Path</th>
              <th className="px-4 py-3 font-medium">English Title</th>
              <th className="px-4 py-3 font-medium">Hindi Title</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {entries.map((entry) => (
              <tr key={entry.path}>
                <td className="px-4 py-3 font-mono text-xs">{entry.path}</td>
                <td className="px-4 py-3 text-xs">{entry.titleEn}</td>
                <td className="px-4 py-3 text-xs">{entry.titleHi}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setForm(entry)}
                    className="text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
                  >
                    Load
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
