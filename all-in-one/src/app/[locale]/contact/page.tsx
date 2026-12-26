import { ChevronRight, Mail, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "pages.contact" });
  return { title: t("title"), description: t("description") };
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  setRequestLocale(locale);
  const nav = await getTranslations("nav");
  const t = await getTranslations("pages.contact");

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
        <span className="text-slate-900 dark:text-slate-200">{t("title")}</span>
      </nav>

      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          {t("description")}
        </p>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30]">
          <Mail className="h-5 w-5 text-sky-700 dark:text-sky-400" />
          <h2 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
            {t("emailLabel")}
          </h2>
          <p className="mt-1 text-sm font-medium text-sky-700 dark:text-sky-300">
            {t("emailValue")}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {t("responseTime")}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111c30]">
          <ShieldCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
          <h2 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
            {t("noteHeading")}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {t("noteBody")}
          </p>
        </div>
      </div>
    </article>
  );
}
