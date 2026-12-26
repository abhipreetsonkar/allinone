"use client";

import { FileText, Grid2X2, Home, Share2, UserSquare2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const MOBILE_TABS = [
  { href: "/", key: "home", icon: Home },
  { href: "/tools", key: "allTools", icon: Grid2X2 },
  { href: "/file-transfer", key: "fileTransfer", icon: Share2 },
  { href: "/pdf-tools", key: "pdfTools", icon: FileText },
  { href: "/passport-photo", key: "passportPhoto", icon: UserSquare2 },
] as const;

export function MobileBottomNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <nav
      aria-label="Quick mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm dark:border-slate-800 dark:bg-[#0b1220]/95 lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {MOBILE_TABS.map(({ href, key, icon: Icon }) => {
          const active =
            href === "/"
              ? pathname === "/"
              : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center gap-1 px-1 py-2.5 text-[11px] font-medium transition-colors ${
                active
                  ? "text-sky-700 dark:text-sky-300"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate max-w-full">{t(key)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
