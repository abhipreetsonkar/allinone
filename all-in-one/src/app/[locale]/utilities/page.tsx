import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { AdSlot } from "@/components/ads/AdSlot";
import { UtilitiesClient } from "@/components/converter/UtilitiesClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  const hi = locale === "hi";
  return {
    title: hi
      ? "यूटिलिटी टूल्स — QR, बारकोड, वर्ड काउंटर, JSON, पासवर्ड"
      : "Utility Tools — QR, Barcode, Word Counter, JSON & Password",
    description: hi
      ? "ब्राउज़र में तुरंत चलने वाले QR कोड, बारकोड, वर्ड/कैरेक्टर काउंटर, केस कन्वर्टर, JSON फ़ॉर्मेटर और सुरक्षित पासवर्ड जनरेटर।"
      : "Instant client-side QR code generator, barcode generator, word & character counter, case converter, JSON formatter, and secure password generator.",
  };
}

export default async function UtilitiesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale: Locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  setRequestLocale(locale);
  const hi = locale === "hi";
  const nav = await getTranslations("nav");

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        <Link href="/" className="hover:text-sky-700 dark:hover:text-sky-300">
          {nav("home")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-slate-900 dark:text-slate-200">
          {hi ? "यूटिलिटी टूल्स" : "Utility Tools"}
        </span>
      </nav>

      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {hi ? "इंस्टेंट डिजिटल यूटिलिटी टूल्स" : "Instant Digital Utility Tools"}
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          {hi
            ? "QR कोड, बारकोड, टेक्स्ट काउंटर, JSON और पासवर्ड जनरेटर — बिना किसी लॉगिन या सर्वर वेट के।"
            : "QR codes, barcodes, text utilities, JSON formatting, and cryptographic passwords generated locally in your browser."}
        </p>
      </header>

      <AdSlot position="tool-below-intro" enabled={false} />
      <UtilitiesClient locale={locale} />
      <AdSlot position="tool-below-content" enabled={false} />
    </div>
  );
}
