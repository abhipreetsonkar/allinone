import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { AdSlot } from "@/components/ads/AdSlot";
import { PassportStudioClient } from "@/components/converter/PassportStudioClient";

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
      ? "प्रिंटिंग टूल्स — 4×6 और A4 पासपोर्ट फोटो शीट PDF"
      : "Printing Tools — 4×6 & A4 Passport Photo Sheet PDF",
    description: hi
      ? "कटिंग गाइड और सटीक 300 DPI माप के साथ 4×6 इंच व A4 प्रिंट-रेडी फोटो शीट PDF बनाएं।"
      : "Arrange passport photos onto 4×6 inch or A4 print-ready PDF sheets with exact physical dimensions and subtle cutting guides.",
  };
}

export default async function PrintingToolsPage({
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
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        <Link href="/" className="hover:text-sky-700 dark:hover:text-sky-300">
          {nav("home")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-slate-900 dark:text-slate-200">{nav("printingTools")}</span>
      </nav>

      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {hi ? "4×6 और A4 प्रिंट शीट जनरेटर" : "4×6 & A4 Print Sheet Generator"}
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          {hi
            ? "प्रिंट शॉप या घर के प्रिंटर के लिए सटीक 100% स्केल वाली PDF शीट तुरंत तैयार करें।"
            : "Tile multiple passport photos onto 4×6 inch or A4 sheets and export exact physical-size PDFs ready to print at 100% scale."}
        </p>
      </header>

      <AdSlot position="tool-below-intro" enabled={false} />

      <PassportStudioClient locale={locale} defaultTab="sheet" />

      <AdSlot position="tool-below-content" enabled={false} />
    </div>
  );
}
