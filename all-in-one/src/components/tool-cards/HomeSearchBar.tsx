"use client";

import { ArrowRight, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { pickText, TOOLS } from "@/lib/catalog";
import { getToolHref } from "@/lib/toolRoutes";

interface HomeSearchBarProps {
  locale: Locale;
  placeholder: string;
  noResults: string;
}

export function HomeSearchBar({
  locale,
  placeholder,
  noResults,
}: HomeSearchBarProps) {
  const [query, setQuery] = useState("");

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return TOOLS.filter(
      (tool) =>
        tool.name.en.toLowerCase().includes(q) ||
        tool.name.hi.toLowerCase().includes(q) ||
        tool.description.en.toLowerCase().includes(q) ||
        tool.description.hi.toLowerCase().includes(q) ||
        tool.slug.toLowerCase().includes(q),
    ).slice(0, 6);
  }, [query]);

  return (
    <div className="relative mx-auto w-full max-w-2xl">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <input
          id="hero-tool-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-12 pr-4 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-4 focus:ring-sky-500/15 dark:border-slate-700 dark:bg-[#111c30] dark:text-white dark:placeholder:text-slate-400 sm:text-base"
        />
      </div>

      {query.trim().length > 0 && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-lg dark:border-slate-700 dark:bg-[#111c30]">
          {matches.length === 0 ? (
            <p className="px-4 py-4 text-sm text-slate-600 dark:text-slate-400">
              {noResults}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {matches.map((tool) => (
                  <li key={tool.slug}>
                    <Link
                      href={getToolHref(tool)}
                      onClick={() => setQuery("")}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {pickText(tool.name, locale)}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {pickText(tool.description, locale)}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
                    </Link>
                  </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
