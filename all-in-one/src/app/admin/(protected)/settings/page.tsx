"use client";

import { useEffect, useState, type FormEvent } from "react";

export default function AdminSettingsPage() {
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [globalMaxUploadMb, setGlobalMaxUploadMb] = useState(50);
  const [defaultResultRetentionHours, setDefaultResultRetentionHours] = useState(2);
  const [allowedExpirationsText, setAllowedExpirationsText] = useState("1, 6, 24, 72, 168");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then(
        (data: {
          settings?: {
            maintenanceMode: boolean;
            globalMaxUploadMb: number;
            defaultResultRetentionHours: number;
            allowedExpirationsHours: number[];
          };
          admin?: { totpEnabled: boolean };
        }) => {
          if (data.settings) {
            setMaintenanceMode(data.settings.maintenanceMode);
            setGlobalMaxUploadMb(data.settings.globalMaxUploadMb);
            setDefaultResultRetentionHours(data.settings.defaultResultRetentionHours);
            setAllowedExpirationsText(data.settings.allowedExpirationsHours.join(", "));
          }
          if (data.admin) {
            setTotpEnabled(data.admin.totpEnabled);
          }
        },
      )
      .catch(() => {});
  }, []);

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setIsError(false);

    const parsedHours = allowedExpirationsText
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 720);

    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        maintenanceMode,
        globalMaxUploadMb: Number(globalMaxUploadMb),
        defaultResultRetentionHours: Number(defaultResultRetentionHours),
        allowedExpirationsHours: parsedHours,
        confirmPassword: confirmPassword || undefined,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setIsError(true);
      setMessage(data.error || "Could not update settings.");
      return;
    }
    setConfirmPassword("");
    setMessage("Settings saved.");
  }

  async function startTotpSetup() {
    setMessage(null);
    setIsError(false);
    const res = await fetch("/api/admin/totp/setup", { method: "POST" });
    const data = (await res.json()) as { secret?: string; otpauthUri?: string; error?: string };
    if (!res.ok) {
      setIsError(true);
      setMessage(data.error || "Failed to initiate 2FA setup.");
      return;
    }
    setTotpSecret(data.secret || null);
    setTotpUri(data.otpauthUri || null);
  }

  async function confirmTotp() {
    setMessage(null);
    setIsError(false);
    const res = await fetch("/api/admin/totp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: totpCode }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setIsError(true);
      setMessage(data.error || "Invalid code.");
      return;
    }
    setTotpEnabled(true);
    setTotpSecret(null);
    setTotpUri(null);
    setTotpCode("");
    setMessage("Two-factor authentication (TOTP) enabled.");
  }

  async function disableTotp() {
    setMessage(null);
    setIsError(false);
    const res = await fetch("/api/admin/totp/disable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmPassword }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setIsError(true);
      setMessage(data.error || "Enter your admin password above to disable 2FA.");
      return;
    }
    setTotpEnabled(false);
    setConfirmPassword("");
    setMessage("Two-factor authentication disabled.");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Site Settings & Security
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Configure maintenance mode, upload ceilings, file retention, and optional 2FA (TOTP).
        </p>
      </div>

      {message && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            isError
              ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
          }`}
        >
          {message}
        </div>
      )}

      <form
        onSubmit={saveSettings}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30]"
      >
        <label className="flex items-center gap-3 text-sm font-semibold text-slate-900 dark:text-white">
          <input
            type="checkbox"
            checked={maintenanceMode}
            onChange={(e) => setMaintenanceMode(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          Maintenance Mode (pauses public tools)
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Global Max Upload Size (MB)
            </label>
            <input
              type="number"
              min={1}
              max={500}
              value={globalMaxUploadMb}
              onChange={(e) => setGlobalMaxUploadMb(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Converted Result Retention (hours)
            </label>
            <input
              type="number"
              min={1}
              max={168}
              value={defaultResultRetentionHours}
              onChange={(e) => setDefaultResultRetentionHours(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Allowed File Transfer Expirations (hours, comma-separated)
          </label>
          <input
            value={allowedExpirationsText}
            onChange={(e) => setAllowedExpirationsText(e.target.value)}
            className="mt-1 w-full max-w-md rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Confirm Admin Password (required for maintenance toggle, limit increases, or disabling 2FA)
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1 w-full max-w-sm rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <button
          type="submit"
          className="rounded-lg bg-[#0f2744] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1e3a8a] dark:bg-sky-500 dark:text-slate-950"
        >
          Save Settings
        </button>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30]">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          Two-Factor Authentication (TOTP Authenticator App)
        </h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Status: {totpEnabled ? "Enabled" : "Not enabled (recommended before public launch)"}
        </p>

        {!totpEnabled && !totpSecret && (
          <button
            type="button"
            onClick={startTotpSetup}
            className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Set up Authenticator App
          </button>
        )}

        {totpSecret && (
          <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-900/70">
            <p className="text-xs text-slate-700 dark:text-slate-300">
              Add this setup key to Google Authenticator, Authy, or 1Password:
            </p>
            <code className="block break-all rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950">
              {totpSecret}
            </code>
            {totpUri && (
              <p className="break-all font-mono text-[11px] text-slate-500">
                {totpUri}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Enter 6-digit code"
                className="w-44 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tracking-widest dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={confirmTotp}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Verify & Enable
              </button>
            </div>
          </div>
        )}

        {totpEnabled && (
          <button
            type="button"
            onClick={disableTotp}
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            Disable 2FA (requires password above)
          </button>
        )}
      </section>
    </div>
  );
}
