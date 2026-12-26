import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { ShareDownloadClient } from "@/components/uploader/ShareDownloadClient";

export const metadata: Metadata = {
  title: "Download Shared File",
  robots: { index: false, follow: false },
};

export default async function ShareDownloadPage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { locale: raw, token } = await params;
  const locale: Locale = hasLocale(routing.locales, raw)
    ? raw
    : routing.defaultLocale;
  setRequestLocale(locale);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <ShareDownloadClient token={token} locale={locale} />
    </div>
  );
}
