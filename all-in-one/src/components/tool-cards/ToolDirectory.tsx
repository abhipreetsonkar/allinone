"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { Locale } from "@/i18n/routing";
import {
  CATEGORIES,
  pickText,
  TOOLS,
  type CategorySlug,
} from "@/lib/catalog";
import { ToolCard } from "@/components/tool-cards/ToolCard";

interface ToolDirectoryProps {
  locale: Locale;
  initialCategory?: string;
  searchPlaceholder: string;
  allCategoriesLabel: string;
  noResultsLabel: string;
  deferredLabel: string;
  phaseTemplate: string;
  filterLabel: string;
}

export function ToolDirectory({
  locale,
  initialCategory = "all",
  searchPlaceholder,
  allCategoriesLabel,
  noResultsLabel,
  deferredLabel,
  phaseTemplate,
  filterLabel,
}: ToolDirectoryProps) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>(initialCategory);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      const matchesCat =
        activeCategory === "all" || tool.categorySlug === (activeCategory as CategorySlug);
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        tool.name.en.toLowerCase().includes(q) ||
        tool.name.hi.toLowerCase().includes(q) ||
        tool.description.en.toLowerCase().includes(q) ||
        tool.description.hi.toLowerCase().includes(q) ||
        tool.slug.toLowerCase().includes(q)
      );
    });
  }, [query, activeCategory]);

  const filterCategories = CATEGORIES.filter((c) => c.slug !== "document-tools");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="tool-directory-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-[#111c30] dark:text-white dark:placeholder:text-slate-500"
          />
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-400">
          {filteredTools.length} / {TOOLS.length}
        </p>
      </div>

      <div
        role="group"
        aria-label={filterLabel}
        className="flex flex-wrap gap-2"
      >
        <button
          type="button"
          onClick={() => setActiveCategory("all")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            activeCategory === "all"
              ? "bg-[#0f2744] text-white dark:bg-sky-500 dark:text-slate-950"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111c30] dark:text-slate-200 dark:hover:bg-slate-800"
          }`}
        >
          {allCategoriesLabel}
        </button>
        {filterCategories.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            onClick={() => setActiveCategory(cat.slug)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeCategory === cat.slug
                ? "bg-[#0f2744] text-white dark:bg-sky-500 dark:text-slate-950"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111c30] dark:text-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            {pickText(cat.name, locale)}
          </button>
        ))}
      </div>

      {filteredTools.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600 dark:border-slate-700 dark:bg-[#111c30] dark:text-slate-400">
          {noResultsLabel}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredTools.map((tool) => (
            <ToolCard
              key={tool.slug}
              tool={tool}
              locale={locale}
              phaseLabel={phaseTemplate.replace("{phase}", String(tool.phase))}
              deferredLabel={deferredLabel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
