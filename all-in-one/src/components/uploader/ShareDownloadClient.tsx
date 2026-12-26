"use client";

import { Clock, Download, FileIcon, Lock, ShieldAlert } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/routing";

interface SharedFile {
  id: string;
  name: string;
  mimeType: string;
  extension: string;
  sizeBytes: string;
}

interface ShareMeta {
  requiresPassword: boolean;
  expiresAt: string;
  fileCount: number;
  remainingDownloads: number | null;
  oneTime: boolean;
  files: SharedFile[];
}

interface ShareDownloadClientProps {
  token: string;
  locale: Locale;
}

function fmtSize(raw: string): string {
  const bytes = Number(raw);
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ShareDownloadClient({ token, locale }: ShareDownloadClientProps) {
  const hi = locale === "hi";
  const [meta, setMeta] = useState<ShareMeta | null>(null);
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [password, setPassword] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/transfer/s/${encodeURIComponent(token)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = (await res.json()) as ShareMeta & { error?: string };
        if (!res.ok) {
          throw new Error(
            data.error ||
              (hi ? "यह लिंक अब उपलब्ध नहीं है।" : "This share link is no longer available."),
          );
        }
        setMeta(data);
        if (!data.requiresPassword) {
          setFiles(data.files);
          setUnlocked(true);
        }
      })
      .catch((err) => {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(
          err instanceof Error
            ? err.message
            : hi
              ? "लिंक लोड नहीं हो सका।"
              : "Could not load share link.",
        );
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [token, hi]);

  async function handleUnlock(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch(
      `/api/transfer/s/${encodeURIComponent(token)}/download`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId: "__unlock__", password }),
      },
    );
    const data = (await res.json()) as {
      error?: string;
      files?: SharedFile[];
    };
    if (!res.ok || !data.files) {
      setError(data.error || (hi ? "गलत पासवर्ड।" : "Incorrect password."));
      return;
    }
    setFiles(data.files);
    setUnlocked(true);
  }

  async function handleDownload(fileId: string) {
    setError(null);
    setDownloadingId(fileId);
    try {
      const res = await fetch(
        `/api/transfer/s/${encodeURIComponent(token)}/download`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileId, password: password || undefined }),
        },
      );
      const data = (await res.json()) as {
        error?: string;
        downloadUrl?: string;
      };
      if (!res.ok || !data.downloadUrl) {
        setError(
          data.error || (hi ? "डाउनलोड लिंक नहीं बन सका।" : "Could not generate download link."),
        );
        return;
      }
      window.location.assign(data.downloadUrl);
    } finally {
      setDownloadingId(null);
    }
  }

  if (loading) {
    return (
      <div className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111c30]" />
    );
  }

  if (!meta && error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center dark:border-red-900/60 dark:bg-[#111c30]">
        <ShieldAlert className="mx-auto h-8 w-8 text-red-600 dark:text-red-400" />
        <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
          {hi ? "लिंक उपलब्ध नहीं है" : "Link unavailable"}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error}</p>
      </div>
    );
  }

  if (!meta) return null;

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111c30] sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {hi ? "शेयर की गई फ़ाइलें" : "Shared Files"}
          </h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            {hi ? "एक्सपायर होगा: " : "Expires: "}
            {new Date(meta.expiresAt).toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-medium">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {meta.fileCount} {hi ? "फ़ाइल" : meta.fileCount > 1 ? "files" : "file"}
          </span>
          {meta.remainingDownloads !== null && (
            <span className="rounded-full bg-sky-50 px-3 py-1 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
              {meta.remainingDownloads}{" "}
              {hi ? "डाउनलोड शेष" : "downloads left"}
            </span>
          )}
        </div>
      </div>

      {!unlocked && meta.requiresPassword ? (
        <form onSubmit={handleUnlock} className="space-y-4">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
            <Lock className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            {hi
              ? "यह फ़ाइल पासवर्ड से सुरक्षित है। डाउनलोड करने के लिए पासवर्ड दर्ज करें।"
              : "This transfer is password protected. Enter the password to unlock files."}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={hi ? "पासवर्ड दर्ज करें" : "Enter password"}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#0f2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e3a8a] dark:bg-sky-500 dark:text-slate-950"
            >
              {hi ? "अनलॉक करें" : "Unlock"}
            </button>
          </div>
        </form>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {files.map((file) => (
            <li
              key={file.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <FileIcon className="h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {file.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {fmtSize(file.sizeBytes)} · .{file.extension}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={downloadingId === file.id}
                onClick={() => handleDownload(file.id)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                {downloadingId === file.id
                  ? hi
                    ? "तैयार हो रहा है..."
                    : "Preparing..."
                  : hi
                    ? "डाउनलोड करें"
                    : "Download"}
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}
    </div>
  );
}
