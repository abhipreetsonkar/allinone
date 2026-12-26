"use client";

import { useEffect, useState } from "react";

interface ToolRow {
  id: string;
  slug: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  isEnabled: boolean;
  isDeferred: boolean;
  maxFileSizeMb: number;
  phase: number;
  category: { nameEn: string };
}

export default function AdminToolsPage() {
  const [tools, setTools] = useState<ToolRow[]>([]);
  const [selected, setSelected] = useState<ToolRow | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function loadTools() {
    const res = await fetch("/api/admin/tools");
    if (!res.ok) return;
    const data = (await res.json()) as { tools: ToolRow[] };
    setTools(data.tools);
  }

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/tools", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { tools?: ToolRow[] } | null) => {
        if (data?.tools) setTools(data.tools);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  async function toggleTool(tool: ToolRow) {
    setStatus(null);
    const res = await fetch(`/api/admin/tools/${tool.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isEnabled: !tool.isEnabled }),
    });
    if (res.ok) {
      setTools((prev) =>
        prev.map((t) => (t.id === tool.id ? { ...t, isEnabled: !t.isEnabled } : t)),
      );
      setStatus(`Updated ${tool.slug}`);
    }
  }

  async function saveSelected() {
    if (!selected) return;
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch(`/api/admin/tools/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleEn: selected.titleEn,
          titleHi: selected.titleHi,
          descriptionEn: selected.descriptionEn,
          descriptionHi: selected.descriptionHi,
          maxFileSizeMb: Number(selected.maxFileSizeMb),
          isEnabled: selected.isEnabled,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setStatus(err.error || "Failed to save tool.");
        return;
      }
      setStatus(`Saved changes for ${selected.slug}.`);
      setSelected(null);
      await loadTools();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Tools Management
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Enable or disable tools, adjust max upload limits, and edit English & Hindi titles/descriptions.
        </p>
      </div>

      {status && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          {status}
        </div>
      )}

      {selected && (
        <div className="rounded-2xl border border-sky-200 bg-white p-5 shadow-sm dark:border-sky-900/60 dark:bg-[#111c30]">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Edit: {selected.slug}
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Title (English)
              </label>
              <input
                value={selected.titleEn}
                onChange={(e) => setSelected({ ...selected, titleEn: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Title (Hindi)
              </label>
              <input
                value={selected.titleHi}
                onChange={(e) => setSelected({ ...selected, titleHi: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Description (English)
              </label>
              <textarea
                rows={2}
                value={selected.descriptionEn}
                onChange={(e) =>
                  setSelected({ ...selected, descriptionEn: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Description (Hindi)
              </label>
              <textarea
                rows={2}
                value={selected.descriptionHi}
                onChange={(e) =>
                  setSelected({ ...selected, descriptionHi: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Max File Size (MB)
              </label>
              <input
                type="number"
                min={1}
                max={500}
                value={selected.maxFileSizeMb}
                onChange={(e) =>
                  setSelected({ ...selected, maxFileSizeMb: Number(e.target.value) })
                }
                className="mt-1 w-40 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={saveSelected}
              className="rounded-lg bg-[#0f2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e3a8a] dark:bg-sky-500 dark:text-slate-950"
            >
              {saving ? "Saving..." : "Save Tool"}
            </button>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111c30]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Tool</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Max MB</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {tools.map((tool) => (
              <tr key={tool.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {tool.titleEn}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tool.titleHi}
                  </p>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                  {tool.category.nameEn}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                  {tool.maxFileSizeMb} MB
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleTool(tool)}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      tool.isEnabled
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {tool.isEnabled ? "Enabled" : "Disabled"}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setSelected(tool)}
                    className="text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
                  >
                    Edit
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
