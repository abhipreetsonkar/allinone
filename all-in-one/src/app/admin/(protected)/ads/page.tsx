"use client";

import { useEffect, useState, type FormEvent } from "react";

const SLOT_LABELS: { key: string; label: string }[] = [
  { key: "homepage-below-hero", label: "Homepage — Below Hero" },
  { key: "homepage-mid", label: "Homepage — Between Sections" },
  { key: "directory-mid", label: "Tool Directory — Below Grid" },
  { key: "tool-below-intro", label: "Tool Pages — Below Introduction" },
  { key: "tool-below-content", label: "Tool Pages — Below FAQ/Guide" },
  { key: "footer-banner", label: "Footer — Policy-Safe Banner" },
];

export default function AdminAdsPage() {
  const [adsEnabled, setAdsEnabled] = useState(false);
  const [publisherId, setPublisherId] = useState("");
  const [adsTxt, setAdsTxt] = useState("");
  const [slotConfig, setSlotConfig] = useState<Record<string, boolean>>({});
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    fetch("/api/admin/ads")
      .then((r) => r.json())
      .then((data: { ads?: { adsEnabled: boolean; publisherId: string | null; adsTxt: string; slotConfig: Record<string, boolean> } }) => {
        if (!data.ads) return;
        setAdsEnabled(data.ads.adsEnabled);
        setPublisherId(data.ads.publisherId || "");
        setAdsTxt(data.ads.adsTxt || "");
        setSlotConfig(data.ads.slotConfig || {});
      })
      .catch(() => {});
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setIsError(false);

    const res = await fetch("/api/admin/ads", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        adsEnabled,
        publisherId: publisherId.trim() || null,
        adsTxt,
        slotConfig,
        confirmPassword,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setIsError(true);
      setMessage(data.error || "Could not save ad settings.");
      return;
    }
    setConfirmPassword("");
    setMessage("AdSense settings saved.");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Google AdSense & Placements
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Keep ads disabled until your site is approved. Slots never sit beside upload/download buttons.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30]"
      >
        <label className="flex items-center gap-3 text-sm font-semibold text-slate-900 dark:text-white">
          <input
            type="checkbox"
            checked={adsEnabled}
            onChange={(e) => setAdsEnabled(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-sky-600"
          />
          Enable advertisements globally
        </label>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            AdSense Publisher ID
          </label>
          <input
            value={publisherId}
            onChange={(e) => setPublisherId(e.target.value)}
            placeholder="ca-pub-0000000000000000"
            className="mt-1 w-full max-w-sm rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Allowed Slot Positions
          </legend>
          {SLOT_LABELS.map(({ key, label }) => (
            <label
              key={key}
              className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300"
            >
              <input
                type="checkbox"
                checked={Boolean(slotConfig[key])}
                onChange={(e) =>
                  setSlotConfig((prev) => ({ ...prev, [key]: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300"
              />
              {label}
            </label>
          ))}
        </fieldset>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            ads.txt Content
          </label>
          <textarea
            rows={4}
            value={adsTxt}
            onChange={(e) => setAdsTxt(e.target.value)}
            placeholder="google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0"
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Confirm Admin Password (required for ad changes)
          </label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1 w-full max-w-sm rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        {message && (
          <p
            className={`text-xs font-medium ${
              isError
                ? "text-red-700 dark:text-red-400"
                : "text-emerald-700 dark:text-emerald-400"
            }`}
          >
            {message}
          </p>
        )}

        <button
          type="submit"
          className="rounded-lg bg-[#0f2744] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1e3a8a] dark:bg-sky-500 dark:text-slate-950"
        >
          Save Ad Settings
        </button>
      </form>
    </div>
  );
}
