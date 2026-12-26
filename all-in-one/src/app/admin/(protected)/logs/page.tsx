"use client";

import { useEffect, useState } from "react";

interface LogRow {
  id: string;
  action: string;
  target: string | null;
  ipHash: string | null;
  createdAt: string;
  admin: { email: string } | null;
}

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const url = query.trim()
      ? `/api/admin/logs?q=${encodeURIComponent(query.trim())}`
      : "/api/admin/logs";
    fetch(url, { signal: controller.signal })
      .then((r) => r.json())
      .then((data: { logs?: LogRow[] }) => setLogs(data.logs || []))
      .catch(() => {});
    return () => controller.abort();
  }, [query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Security Audit Logs
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Read-only record of admin sign-ins, rate limits, and configuration changes.
          </p>
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by action or target..."
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm sm:w-64 dark:border-slate-700 dark:bg-[#111c30] dark:text-white"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111c30]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Action</th>
              <th className="px-4 py-3 font-medium">Target</th>
              <th className="px-4 py-3 font-medium">Admin</th>
              <th className="px-4 py-3 font-medium">IP Hash</th>
              <th className="px-4 py-3 font-medium">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                  No audit entries found.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 font-mono text-xs">{log.action}</td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {log.target || "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {log.admin?.email || "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                    {log.ipHash || "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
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
