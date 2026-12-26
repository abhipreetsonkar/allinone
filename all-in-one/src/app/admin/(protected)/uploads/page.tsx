"use client";

import { useEffect, useState } from "react";

interface UploadRow {
  id: string;
  safeOriginalName: string;
  mimeType: string;
  sizeBytes: string;
  status: string;
  expiresAt: string;
  shareLink: {
    downloadCount: number;
    maxDownloads: number | null;
    oneTime: boolean;
    isRevoked: boolean;
  } | null;
}

export default function AdminUploadsPage() {
  const [uploads, setUploads] = useState<UploadRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  async function loadUploads() {
    const res = await fetch("/api/admin/uploads");
    if (!res.ok) return;
    const data = (await res.json()) as { uploads: UploadRow[] };
    setUploads(data.uploads);
  }

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/uploads", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { uploads?: UploadRow[] } | null) => {
        if (data?.uploads) setUploads(data.uploads);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  async function deleteUpload(id: string) {
    setMessage(null);
    const res = await fetch(`/api/admin/uploads/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMessage("File marked deleted and share link revoked.");
      await loadUploads();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Temporary Uploads
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Metadata-only view of active temporary files. Raw file contents are never exposed in the admin panel.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          {message}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111c30]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">File Name</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Size</th>
              <th className="px-4 py-3 font-medium">Downloads</th>
              <th className="px-4 py-3 font-medium">Expires</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {uploads.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                  No active temporary uploads.
                </td>
              </tr>
            ) : (
              uploads.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                    {u.safeOriginalName}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{u.mimeType}</td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {(Number(u.sizeBytes) / 1024).toFixed(1)} KB
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {u.shareLink
                      ? `${u.shareLink.downloadCount}${u.shareLink.maxDownloads ? ` / ${u.shareLink.maxDownloads}` : ""}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {new Date(u.expiresAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => deleteUpload(u.id)}
                      className="text-xs font-semibold text-red-700 hover:underline dark:text-red-400"
                    >
                      Revoke & Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
