import { ChevronRight, ShieldAlert } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import {
  DEFERRED_DOCUMENT_ITEMS,
  getCategoryBySlug,
  getToolsByCategory,
  pickText,
  type CategorySlug,
} from "@/lib/catalog";
import { AdSlot } from "@/components/ads/AdSlot";
import { CategoryIcon } from "@/components/tool-cards/CategoryIcon";
import { ToolCard } from "@/components/tool-cards/ToolCard";

interface CategoryShellPageProps {
  locale: Locale;
  categorySlug: CategorySlug;
  showDeferredDocuments?: boolean;
}

export async function CategoryShellPage({
  locale,
  categorySlug,
  showDeferredDocuments = false,
}: CategoryShellPageProps) {
  const nav = await getTranslations("nav");
  const sections = await getTranslations("sections");
  const catT = await getTranslations("categoryPage");

  const category = getCategoryBySlug(categorySlug);
  if (!category) return null;

  const tools = getToolsByCategory(categorySlug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        <Link href="/" className="hover:text-sky-700 dark:hover:text-sky-300">
          {nav("home")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href="/tools"
          className="hover:text-sky-700 dark:hover:text-sky-300"
        >
          {nav("allTools")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-slate-900 dark:text-slate-200">
          {pickText(category.name, locale)}
        </span>
      </nav>

      <header className="max-w-3xl">
        <div className="mb-4 inline-flex items-center gap-3">
          <span
            className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${category.accent}`}
          >
            <CategoryIcon name={category.icon} className="h-6 w-6" />
          </span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {pickText(category.name, locale)}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          {pickText(category.description, locale)}
        </p>
      </header>

      <AdSlot position="tool-below-intro" enabled={false} />

      <section className="mt-8">
        {showDeferredDocuments ? (
          <div className="space-y-6">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <p className="font-semibold">{catT("emptyTitle")}</p>
              <p className="mt-1 text-amber-900/80 dark:text-amber-200/80">
                {catT("emptyDesc")}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {DEFERRED_DOCUMENT_ITEMS.map((item) => (
                <div
                  key={item.slug}
                  className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111c30]"
                >
                  <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    {catT("deferredBadge")}
                  </span>
                  <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                    {pickText(item.name, locale)}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {pickText(item.description, locale)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {tools.map((tool) => (
              <ToolCard
                key={tool.slug}
                tool={tool}
                locale={locale}
                phaseLabel={catT("readyBadge", { phase: tool.phase })}
                deferredLabel={catT("deferredBadge")}
              />
            ))}
          </div>
        )}
      </section>

      <div className="mt-10 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" />
        <p>{sections("privacyNote")}</p>
      </div>

      <AdSlot position="tool-below-content" enabled={false} />
    </div>
  );
}
