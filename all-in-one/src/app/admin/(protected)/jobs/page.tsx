"use client";

import { useEffect, useState } from "react";

interface JobRow {
  id: string;
  status: string;
  attempts: number;
  errorMessage: string | null;
  createdAt: string;
  tool: { slug: string; titleEn: string };
}

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  async function loadJobs() {
    const res = await fetch("/api/admin/jobs");
    if (!res.ok) return;
    const data = (await res.json()) as { jobs: JobRow[] };
    setJobs(data.jobs);
  }

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/jobs", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { jobs?: JobRow[] } | null) => {
        if (data?.jobs) setJobs(data.jobs);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  async function retryJob(id: string) {
    setMessage(null);
    const res = await fetch(`/api/admin/jobs/${id}/retry`, { method: "POST" });
    if (res.ok) {
      setMessage("Job re-queued for retry.");
      await loadJobs();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Processing Jobs
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Monitor PDF, image, and passport conversion jobs and retry failed runs.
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
              <th className="px-4 py-3 font-medium">Tool</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Attempts</th>
              <th className="px-4 py-3 font-medium">Error</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {jobs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                  No conversion jobs recorded yet.
                </td>
              </tr>
            ) : (
              jobs.map((job) => (
                <tr key={job.id}>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                    {job.tool.titleEn}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{job.status}</td>
                  <td className="px-4 py-3 text-xs">{job.attempts}</td>
                  <td className="px-4 py-3 text-xs text-red-600 dark:text-red-400">
                    {job.errorMessage || "—"}
                  </td>
                  <td className="px-4 py-3">
                    {job.status === "FAILED" ? (
                      <button
                        type="button"
                        onClick={() => retryJob(job.id)}
                        className="text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
                      >
                        Retry
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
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
