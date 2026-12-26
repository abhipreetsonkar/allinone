"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface DashboardMetrics {
  totalTools: number;
  enabledTools: number;
  uploadsToday: number;
  totalDownloads: number;
  storageBytes: string;
  activeJobs: number;
  failedJobs: number;
  maintenanceMode: boolean;
  adsEnabled: boolean;
}

interface AuditEntry {
  id: string;
  action: string;
  target: string | null;
  createdAt: string;
  admin: { email: string } | null;
}

function formatBytes(bytesStr: string): string {
  const bytes = Number(bytesStr);
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** idx).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load dashboard");
        return (await res.json()) as {
          metrics: DashboardMetrics;
          recentLogs: AuditEntry[];
        };
      })
      .then((data) => {
        setMetrics(data.metrics);
        setLogs(data.recentLogs);
      })
      .catch(() => setError("Unable to load metrics. Confirm database is running."));
  }, []);

  const cards = metrics
    ? [
        { label: "Tools Enabled", value: `${metrics.enabledTools} / ${metrics.totalTools}` },
        { label: "Uploads Today", value: String(metrics.uploadsToday) },
        { label: "Total Downloads", value: String(metrics.totalDownloads) },
        { label: "Active Storage", value: formatBytes(metrics.storageBytes) },
        { label: "Active Jobs", value: String(metrics.activeJobs) },
        { label: "Failed Jobs", value: String(metrics.failedJobs) },
        { label: "Maintenance Mode", value: metrics.maintenanceMode ? "ON" : "OFF" },
        { label: "AdSense Ads", value: metrics.adsEnabled ? "ENABLED" : "OFF" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Platform overview, storage consumption, and recent admin activity.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics
          ? cards.map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111c30]"
              >
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                  {card.value}
                </p>
              </div>
            ))
          : Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111c30]"
              />
            ))}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111c30]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Recent Admin Activity
          </h2>
          <Link
            href="/admin/logs"
            className="text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
          >
            View all logs
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">Action</th>
                <th className="px-5 py-3 font-medium">Target</th>
                <th className="px-5 py-3 font-medium">Actor</th>
                <th className="px-5 py-3 font-medium">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-6 text-center text-xs text-slate-500 dark:text-slate-400"
                  >
                    No audit activity recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-5 py-3 font-mono text-xs text-slate-900 dark:text-slate-200">
                      {log.action}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {log.target || "—"}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {log.admin?.email || "system"}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
