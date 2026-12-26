import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { getToolsByCategory, pickText } from "@/lib/catalog";
import { getToolHref } from "@/lib/toolRoutes";
import { AdSlot } from "@/components/ads/AdSlot";
import { ConverterWorkspace } from "@/components/converter/ConverterWorkspace";

export function generateStaticParams() {
  const tools = getToolsByCategory("pdf-tools");
  return routing.locales.flatMap((locale) =>
    tools.map((tool) => ({ locale, slug: tool.slug })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale: Locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  const tool = getToolsByCategory("pdf-tools").find((t) => t.slug === slug);
  if (!tool) return {};
  return {
    title: pickText(tool.name, locale),
    description: pickText(tool.description, locale),
    alternates: {
      languages: {
        en: `/pdf-tools/${slug}`,
        hi: `/hi/pdf-tools/${slug}`,
        "x-default": `/pdf-tools/${slug}`,
      },
    },
  };
}

export default async function PdfToolDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale: Locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  setRequestLocale(locale);
  const hi = locale === "hi";

  const tools = getToolsByCategory("pdf-tools");
  const tool = tools.find((t) => t.slug === slug);
  if (!tool) notFound();

  const nav = await getTranslations("nav");
  const related = tools.filter((t) => t.slug !== slug).slice(0, 4);
  const isMulti = slug === "merge-pdf" || slug === "jpg-to-pdf";
  const accept = slug === "jpg-to-pdf" ? "image/jpeg,image/png,image/webp" : "application/pdf";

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
        <Link href="/pdf-tools" className="hover:text-sky-700 dark:hover:text-sky-300">
          {nav("pdfTools")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-slate-900 dark:text-slate-200">{pickText(tool.name, locale)}</span>
      </nav>

      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {pickText(tool.name, locale)}
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          {pickText(tool.description, locale)}
        </p>
      </header>

      <AdSlot position="tool-below-intro" enabled={false} />

      <ConverterWorkspace
        toolSlug={tool.slug}
        locale={locale}
        multiple={isMulti}
        accept={accept}
        maxSizeMb={tool.maxFileSizeMb}
      />

      <section className="mt-12 space-y-6 border-t border-slate-200 pt-8 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {hi ? "उपयोग करने का तरीका" : "How to Use"}
          </h2>
          <ol className="mt-3 list-inside list-decimal space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            {hi ? (
              <>
                <li>अपनी {slug === "jpg-to-pdf" ? "इमेज" : "PDF"} फ़ाइल अपलोड करें।</li>
                <li>उपलब्ध विकल्प (जैसे कोण, पासवर्ड या पेज संख्या) चुनें।</li>
                <li>प्रोसेस पूरा होते ही परिणाम डाउनलोड करें।</li>
              </>
            ) : (
              <>
                <li>Upload your {slug === "jpg-to-pdf" ? "image" : "PDF"} file(s) using the box above.</li>
                <li>Adjust any available options such as angle, quality, pages, or password.</li>
                <li>Wait a few seconds for background processing and download your output.</li>
              </>
            )}
          </ol>
        </div>

        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {hi ? "संबंधित PDF टूल्स" : "Related PDF Tools"}
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((r) => (
              <Link
                key={r.slug}
                href={getToolHref(r)}
                className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm font-semibold text-slate-800 hover:border-sky-300 hover:text-sky-700 dark:border-slate-800 dark:bg-[#111c30] dark:text-slate-200"
              >
                {pickText(r.name, locale)}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <AdSlot position="tool-below-content" enabled={false} />
    </div>
  );
}
