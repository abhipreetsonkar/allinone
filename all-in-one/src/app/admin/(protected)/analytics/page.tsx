"use client";

import { useEffect, useState } from "react";

interface TopTool {
  toolSlug: string;
  total: number;
}

export default function AdminAnalyticsPage() {
  const [topTools, setTopTools] = useState<TopTool[]>([]);

  useEffect(() => {
    fetch("/api/admin/analytics")
      .then((r) => r.json())
      .then((data: { topTools?: TopTool[] }) => {
        setTopTools(data.topTools || []);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Anonymous Usage Analytics
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Aggregate 30-day tool usage counts. No personal data, emails, or IP addresses are stored.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111c30]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <tr>
              <th className="px-5 py-3 font-medium">Tool Slug</th>
              <th className="px-5 py-3 font-medium">Total Events (30 days)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {topTools.length === 0 ? (
              <tr>
                <td colSpan={2} className="px-5 py-8 text-center text-xs text-slate-500">
                  No anonymous usage events recorded yet. Events start populating in Phase 6.
                </td>
              </tr>
            ) : (
              topTools.map((row) => (
                <tr key={row.toolSlug}>
                  <td className="px-5 py-3 font-mono text-xs">{row.toolSlug}</td>
                  <td className="px-5 py-3 font-semibold">{row.total}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
