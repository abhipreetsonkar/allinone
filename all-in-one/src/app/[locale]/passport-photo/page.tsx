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
      ? "पासपोर्ट फोटो मेकर — 35×45 मिमी और प्रिंट शीट"
      : "Passport Photo Maker — 35×45 mm & Print Sheets",
    description: hi
      ? "भारतीय पासपोर्ट साइज़ (35×45 मिमी), पैन, स्टैम्प और कस्टम फोटो सीधे ब्राउज़र में 300 DPI पर बनाएं।"
      : "Create Indian passport photos (35×45 mm), PAN, stamp, and custom 300 DPI photos locally in your browser with zero sign-up.",
  };
}

export default async function PassportPhotoPage({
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
        <span className="text-slate-900 dark:text-slate-200">{nav("passportPhoto")}</span>
      </nav>

      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {hi ? "पासपोर्ट फोटो मेकर (300 DPI)" : "Passport Photo Maker (300 DPI)"}
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          {hi
            ? "साफ़ पोर्ट्रेट फोटो अपलोड करें, फेस गाइड से क्रॉप करें, बैकग्राउंड रंग बदलें और 4×6 या A4 प्रिंट शीट PDF तैयार करें।"
            : "Upload a portrait photo, align inside the face guide, adjust plain background colors, and export single 300 DPI photos or 4×6/A4 print sheets."}
        </p>
      </header>

      <AdSlot position="tool-below-intro" enabled={false} />

      <PassportStudioClient locale={locale} defaultTab="single" />

      <section className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
        {hi
          ? "महत्वपूर्ण: आधिकारिक पोर्टल और दूतावास के फोटो नियम बदल सकते हैं। आवेदन जमा करने से पहले नवीनतम दिशा-निर्देश जाँच लें।"
          : "Note: Passport and exam photo presets are convenience helpers. Always double-check the latest official portal or embassy requirements before submission."}
      </section>

      <AdSlot position="tool-below-content" enabled={false} />
    </div>
  );
}
