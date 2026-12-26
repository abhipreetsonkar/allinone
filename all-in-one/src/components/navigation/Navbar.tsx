"use client";

import { Grid2X2, Layers, Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const PRIMARY_LINKS = [
  { href: "/tools", key: "allTools" },
  { href: "/file-transfer", key: "fileTransfer" },
  { href: "/pdf-tools", key: "pdfTools" },
  { href: "/image-tools", key: "imageTools" },
  { href: "/passport-photo", key: "passportPhoto" },
  { href: "/printing-tools", key: "printingTools" },
  { href: "/calculators", key: "calculators" },
] as const;

export function Navbar() {
  const t = useTranslations("nav");
  const brand = useTranslations("brand");
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm dark:border-slate-800/80 dark:bg-[#0b1220]/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-90 dark:text-white"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#0f2744] text-white dark:bg-sky-500 dark:text-slate-950">
            <Layers className="h-5 w-5" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-sm font-bold tracking-tight sm:text-base">
              {brand("name")}
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:block">
              50+ Utilities
            </span>
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {PRIMARY_LINKS.map((item) => {
            const active =
              pathname === item.href ||
              pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-slate-100 text-[#0f2744] dark:bg-slate-800 dark:text-sky-300"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
                }`}
              >
                {t(item.key)}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher label={t("switchLanguage")} />
          <ThemeToggle label={t("toggleTheme")} />
          <button
            id="mobile-menu-toggle"
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? t("close") : t("menu")}
            aria-expanded={menuOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#0b1220] lg:hidden">
          <nav aria-label="Mobile navigation" className="grid grid-cols-1 gap-1">
            <Link
              href="/tools"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0f2744] hover:bg-slate-100 dark:text-sky-300 dark:hover:bg-slate-800"
            >
              <Grid2X2 className="h-4 w-4" />
              {t("allTools")}
            </Link>
            {PRIMARY_LINKS.filter((l) => l.href !== "/tools").map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t(item.key)}
              </Link>
            ))}
            <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
            <Link
              href="/document-tools"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t("documentTools")}
            </Link>
            <div className="flex gap-2 pt-1">
              <Link
                href="/about"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                {t("about")}
              </Link>
              <Link
                href="/contact"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                {t("contact")}
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
