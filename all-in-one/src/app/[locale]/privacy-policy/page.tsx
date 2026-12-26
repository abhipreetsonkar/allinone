import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { LegalPageShell } from "@/components/layout/LegalPageShell";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "pages.privacyPolicy" });
  return { title: t("title"), description: t("description") };
}

export default async function PrivacyPolicyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  setRequestLocale(locale);
  const messages = (await getMessages()) as {
    pages: {
      privacyPolicy: {
        title: string;
        description: string;
        sections: { heading: string; body: string }[];
      };
    };
  };
  const page = messages.pages.privacyPolicy;
  return (
    <LegalPageShell
      title={page.title}
      description={page.description}
      sections={page.sections}
    />
  );
}
