import {
  ArrowRight,
  Clock,
  Languages,
  Printer,
  ShieldCheck,
  Upload,
  UserX,
} from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import {
  CATEGORIES,
  getPopularTools,
  getToolsByCategory,
} from "@/lib/catalog";
import { AdSlot } from "@/components/ads/AdSlot";
import { CategoryCard } from "@/components/tool-cards/CategoryCard";
import { HomeSearchBar } from "@/components/tool-cards/HomeSearchBar";
import { ToolCard } from "@/components/tool-cards/ToolCard";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;
  setRequestLocale(locale);

  const hero = await getTranslations("hero");
  const nav = await getTranslations("nav");
  const trust = await getTranslations("trust");
  const sections = await getTranslations("sections");
  const stats = await getTranslations("homeStats");
  const catT = await getTranslations("categoryPage");

  const popularTools = getPopularTools();

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0f172a]">
        <div className="mx-auto max-w-5xl px-4 py-14 text-center sm:px-6 sm:py-20 lg:px-8">
          <h1 className="mx-auto max-w-3xl text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl sm:leading-[1.12]">
            {hero("title")}
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
            {hero("subtitle")}
          </p>

          <div className="mt-8">
            <HomeSearchBar
              locale={locale}
              placeholder={nav("searchPlaceholder")}
              noResults={hero("noResults")}
            />
          </div>

          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              id="hero-explore-tools-btn"
              href="/tools"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f2744] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1e3a8a] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 sm:w-auto"
            >
              {hero("primaryCta")}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              id="hero-transfer-file-btn"
              href="/file-transfer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 sm:w-auto"
            >
              <Upload className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              {hero("secondaryCta")}
            </Link>
          </div>

          <dl className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-6 border-t border-slate-200 pt-8 dark:border-slate-800 sm:grid-cols-4">
            <div>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {stats("targetTools")}
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#0f2744] dark:text-sky-300">
                50+
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {stats("visitorAccounts")}
              </dt>
              <dd className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                0
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {stats("languages")}
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#0f2744] dark:text-sky-300">
                EN + HI
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {stats("availability")}
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#0f2744] dark:text-sky-300">
                24/7
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <AdSlot position="homepage-below-hero" enabled={false} />

      {/* Category Modules */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {sections("categoriesTitle")}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
              {sections("categoriesSubtitle")}
            </p>
          </div>
          <Link
            href="/tools"
            className="inline-flex items-center gap-1 text-sm font-semibold text-sky-700 hover:underline dark:text-sky-400"
          >
            {sections("viewAll")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((category) => {
            const count = getToolsByCategory(category.slug).length;
            return (
              <CategoryCard
                key={category.slug}
                category={category}
                toolCount={count}
                countLabel={sections("toolsCount", { count })}
                locale={locale}
              />
            );
          })}
        </div>
      </section>

      {/* Popular Utilities */}
      <section className="border-y border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0f172a]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {sections("popularTitle")}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
            {sections("popularSubtitle")}
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {popularTools.map((tool) => (
              <ToolCard
                key={tool.slug}
                tool={tool}
                locale={locale}
                phaseLabel={catT("readyBadge", { phase: tool.phase })}
                deferredLabel={catT("deferredBadge")}
              />
            ))}
          </div>
        </div>
      </section>

      <AdSlot position="homepage-mid" enabled={false} />

      {/* Trust & How It Works */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111c30]">
            <UserX className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              {trust("noAccountTitle")}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {trust("noAccountDesc")}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111c30]">
            <Clock className="h-5 w-5 text-sky-700 dark:text-sky-400" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              {trust("autoDeleteTitle")}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {trust("autoDeleteDesc")}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111c30]">
            <Languages className="h-5 w-5 text-[#0f2744] dark:text-sky-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              {trust("bilingualTitle")}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {trust("bilingualDesc")}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111c30]">
            <Printer className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              {trust("printReadyTitle")}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {trust("printReadyDesc")}
            </p>
          </div>
        </div>

        <div className="mt-14 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30] sm:p-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {sections("howTitle")}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              {sections("howSubtitle")}
            </p>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div>
              <h3 className="text-base font-semibold text-[#0f2744] dark:text-sky-300">
                {sections("step1Title")}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {sections("step1Desc")}
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#0f2744] dark:text-sky-300">
                {sections("step2Title")}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {sections("step2Desc")}
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#0f2744] dark:text-sky-300">
                {sections("step3Title")}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {sections("step3Desc")}
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-start gap-2.5 border-t border-slate-200 pt-5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <p>{sections("privacyNote")}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
