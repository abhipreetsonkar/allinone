import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { AdSlot } from "@/components/ads/AdSlot";
import { CalculatorsClient } from "@/components/converter/CalculatorsClient";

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
      ? "कैलकुलेटर — प्रतिशत, उम्र और यूनिट कन्वर्टर"
      : "Calculators — Percentage, Age & Unit Converter",
    description: hi
      ? "बिना लॉगिन तुरंत चलने वाले प्रतिशत कैलकुलेटर, उम्र कैलकुलेटर और भारतीय यूनिट कन्वर्टर (गज, वर्ग फुट, एकड़)।"
      : "Instant zero-registration percentage calculator, exact age calculator, and unit converter including Indian area units (sq ft, gaj, acre).",
  };
}

export default async function CalculatorsPage({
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
        <span className="text-slate-900 dark:text-slate-200">{nav("calculators")}</span>
      </nav>

      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {hi ? "दैनिक कैलकुलेटर और कन्वर्टर" : "Everyday Calculators & Unit Converter"}
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          {hi
            ? "सभी गणनाएँ सीधे आपके डिवाइस पर तुरंत होती हैं — कोई डेटा सर्वर पर नहीं जाता।"
            : "All calculations run instantly inside your browser with zero server delay."}
        </p>
      </header>

      <AdSlot position="tool-below-intro" enabled={false} />
      <CalculatorsClient locale={locale} />
      <AdSlot position="tool-below-content" enabled={false} />
    </div>
  );
}
