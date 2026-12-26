import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { pickText, type CategoryDef } from "@/lib/catalog";
import { CategoryIcon } from "@/components/tool-cards/CategoryIcon";

interface CategoryCardProps {
  category: CategoryDef;
  toolCount: number;
  countLabel: string;
  locale: Locale;
}

export function CategoryCard({
  category,
  toolCount,
  countLabel,
  locale,
}: CategoryCardProps) {
  return (
    <Link
      href={category.route}
      className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md dark:border-slate-800 dark:bg-[#111c30] dark:hover:border-sky-700"
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${category.accent}`}
        >
          <CategoryIcon name={category.icon} className="h-5 w-5" />
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {toolCount > 0 ? countLabel : "v1.2"}
        </span>
      </div>

      <h3 className="mt-4 text-base font-semibold text-slate-900 group-hover:text-[#0f2744] dark:text-white dark:group-hover:text-sky-300">
        {pickText(category.name, locale)}
      </h3>

      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {pickText(category.description, locale)}
      </p>

      <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400">
        {locale === "hi" ? "खोलें" : "Explore"}
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
