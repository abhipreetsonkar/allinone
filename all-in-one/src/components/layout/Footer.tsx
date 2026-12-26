import { Layers } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function Footer() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const brand = await getTranslations("brand");
  const year = 2026;

  return (
    <footer className="border-t border-slate-200 bg-white pb-20 pt-12 dark:border-slate-800 dark:bg-[#0f172a] lg:pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-slate-900 dark:text-white"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0f2744] text-white dark:bg-sky-500 dark:text-slate-950">
                <Layers className="h-4 w-4" />
              </span>
              <span className="text-base font-bold tracking-tight">
                {brand("name")}
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {brand("shortDescription")}
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t("toolsHeading")}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link href="/file-transfer" className="hover:text-sky-700 dark:hover:text-sky-300">
                  {nav("fileTransfer")}
                </Link>
              </li>
              <li>
                <Link href="/pdf-tools" className="hover:text-sky-700 dark:hover:text-sky-300">
                  {nav("pdfTools")}
                </Link>
              </li>
              <li>
                <Link href="/image-tools" className="hover:text-sky-700 dark:hover:text-sky-300">
                  {nav("imageTools")}
                </Link>
              </li>
              <li>
                <Link href="/passport-photo" className="hover:text-sky-700 dark:hover:text-sky-300">
                  {nav("passportPhoto")}
                </Link>
              </li>
              <li>
                <Link href="/printing-tools" className="hover:text-sky-700 dark:hover:text-sky-300">
                  {nav("printingTools")}
                </Link>
              </li>
              <li>
                <Link href="/calculators" className="hover:text-sky-700 dark:hover:text-sky-300">
                  {nav("calculators")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t("companyHeading")}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link href="/tools" className="hover:text-sky-700 dark:hover:text-sky-300">
                  {nav("allTools")}
                </Link>
              </li>
              <li>
                <Link href="/document-tools" className="hover:text-sky-700 dark:hover:text-sky-300">
                  {nav("documentTools")}
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-sky-700 dark:hover:text-sky-300">
                  {nav("about")}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-sky-700 dark:hover:text-sky-300">
                  {nav("contact")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t("legalHeading")}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link href="/privacy-policy" className="hover:text-sky-700 dark:hover:text-sky-300">
                  {t("privacyPolicy")}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-sky-700 dark:hover:text-sky-300">
                  {t("terms")}
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="hover:text-sky-700 dark:hover:text-sky-300">
                  {t("disclaimer")}
                </Link>
              </li>
              <li>
                <Link href="/cookie-policy" className="hover:text-sky-700 dark:hover:text-sky-300">
                  {t("cookiePolicy")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>{t("copyright", { year })}</p>
          <p className="max-w-xl sm:text-right">{t("note")}</p>
        </div>
      </div>
    </footer>
  );
}
