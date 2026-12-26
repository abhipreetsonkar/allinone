import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { AdSlot } from "@/components/ads/AdSlot";
import { ToolDirectory } from "@/components/tool-cards/ToolDirectory";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "nav" });
  return {
    title: t("allTools"),
  };
}

export default async function AllToolsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const { locale: rawLocale } = await params;
  const { category } = await searchParams;
  const locale: Locale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;
  setRequestLocale(locale);

  const nav = await getTranslations("nav");
  const hero = await getTranslations("hero");
  const sections = await getTranslations("sections");
  const catT = await getTranslations("categoryPage");

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {nav("allTools")}
        </h1>
        <p className="mt-2.5 text-base text-slate-600 dark:text-slate-300">
          {sections("categoriesSubtitle")}
        </p>
      </header>

      <ToolDirectory
        locale={locale}
        initialCategory={category || "all"}
        searchPlaceholder={nav("searchPlaceholder")}
        allCategoriesLabel={sections("allCategories")}
        noResultsLabel={hero("noResults")}
        deferredLabel={catT("deferredBadge")}
        phaseTemplate={catT("readyBadge", { phase: "{phase}" })}
        filterLabel={sections("filterLabel")}
      />

      <AdSlot position="directory-mid" enabled={false} />
    </div>
  );
}
