import { Clock, Wrench } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getCategoryBySlug, pickText, type ToolDef } from "@/lib/catalog";
import { getToolHref } from "@/lib/toolRoutes";
import { CategoryIcon } from "@/components/tool-cards/CategoryIcon";

interface ToolCardProps {
  tool: ToolDef;
  locale: Locale;
  phaseLabel: string;
  deferredLabel: string;
}

export function ToolCard({
  tool,
  locale,
  phaseLabel,
  deferredLabel,
}: ToolCardProps) {
  const category = getCategoryBySlug(tool.categorySlug);
  const href = getToolHref(tool);

  return (
    <Link
      href={href}
      className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-sm dark:border-slate-800 dark:bg-[#111c30] dark:hover:border-sky-700"
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            category?.accent ??
            "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          }`}
        >
          {category ? (
            <CategoryIcon name={category.icon} className="h-4 w-4" />
          ) : (
            <Wrench className="h-4 w-4" />
          )}
        </span>

        {tool.isDeferred ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            <Clock className="h-3 w-3" />
            {deferredLabel}
          </span>
        ) : (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {phaseLabel}
          </span>
        )}
      </div>

      <h3 className="mt-3 text-sm font-semibold text-slate-900 group-hover:text-sky-700 dark:text-white dark:group-hover:text-sky-300">
        {pickText(tool.name, locale)}
      </h3>

      <p className="mt-1 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        {pickText(tool.description, locale)}
      </p>
    </Link>
  );
}
