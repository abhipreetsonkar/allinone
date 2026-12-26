import { ChevronRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

interface LegalSection {
  heading: string;
  body: string;
}

interface LegalPageShellProps {
  title: string;
  description: string;
  sections: LegalSection[];
}

export async function LegalPageShell({
  title,
  description,
  sections,
}: LegalPageShellProps) {
  const nav = await getTranslations("nav");
  const lastUpdated = await getTranslations();

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        <Link href="/" className="hover:text-sky-700 dark:hover:text-sky-300">
          {nav("home")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-slate-900 dark:text-slate-200">{title}</span>
      </nav>

      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          {description}
        </p>
        <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
          {lastUpdated("lastUpdated")}
        </p>
      </header>

      <div className="mt-8 space-y-8">
        {sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              {section.heading}
            </h2>
            <p className="mt-2.5 text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </article>
  );
}
