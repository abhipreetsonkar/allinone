import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { AdSlot } from "@/components/ads/AdSlot";
import { FileTransferClient } from "@/components/uploader/FileTransferClient";
import { getTransferLimits } from "@/modules/files/settings";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  const hi = locale === "hi";
  return {
    title: hi
      ? "फ़ाइल ट्रांसफ़र — QR कोड और एक्सपायरी लिंक से फ़ाइल शेयर करें"
      : "File Transfer — Share Files with QR & Expiring Links",
    description: hi
      ? "बिना अकाउंट बनाए फोन और लैपटॉप के बीच सुरक्षित रूप से फ़ाइलें ट्रांसफ़र करें। पासवर्ड, डाउनलोड सीमा और ऑटो-डिलीट सुविधा के साथ।"
      : "Send files between phone and laptop with zero registration. Supports private expiring links, QR codes, passwords, download limits, and one-time links.",
  };
}

export default async function FileTransferPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale: Locale = hasLocale(routing.locales, raw)
    ? raw
    : routing.defaultLocale;
  setRequestLocale(locale);
  const hi = locale === "hi";

  const nav = await getTranslations("nav");
  const limits = await getTransferLimits();

  const faqs = hi
    ? [
        {
          q: "क्या फ़ाइल भेजने या डाउनलोड करने के लिए अकाउंट चाहिए?",
          a: "नहीं। आप और प्राप्तकर्ता दोनों बिना किसी साइन-अप के तुरंत फ़ाइल ट्रांसफ़र कर सकते हैं।",
        },
        {
          q: "मेरी अपलोड की गई फ़ाइलें कब डिलीट होती हैं?",
          a: "आपके चुने हुए समय (1 घंटे से 7 दिन) के समाप्त होते ही या वन-टाइम लिंक उपयोग होने के बाद हमारा क्लीनअप वर्कर फ़ाइल को प्राइवेट स्टोरेज और डेटाबेस दोनों से स्थायी रूप से हटा देता है।",
        },
        {
          q: "कौन-सी फ़ाइलें सुरक्षा के लिए ब्लॉक की जाती हैं?",
          a: "EXE, BAT, SH, PHP, JS, HTML और SVG जैसी निष्पादन योग्य फ़ाइलें स्वीकार नहीं की जातीं। हर अपलोड के बाद असली फ़ाइल सिग्नेचर (magic bytes) भी जाँचा जाता है।",
        },
      ]
    : [
        {
          q: "Do visitors need an account to send or receive files?",
          a: "No. Both sender and recipient can transfer files immediately with zero registration.",
        },
        {
          q: "Are expired files actually deleted?",
          a: "Yes. Our scheduled cleanup worker deletes expired or revoked objects directly from private Cloudflare R2 storage before removing their metadata rows.",
        },
        {
          q: "Which file types are blocked?",
          a: "Executable and active web formats such as EXE, BAT, SH, PHP, JS, HTML, and SVG are strictly blocked. Real magic-byte signatures are verified after upload.",
        },
      ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        <Link href="/" className="hover:text-sky-700 dark:hover:text-sky-300">
          {nav("home")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-slate-900 dark:text-slate-200">
          {nav("fileTransfer")}
        </span>
      </nav>

      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {hi ? "निजी फ़ाइल ट्रांसफ़र और QR शेयर" : "Private File Transfer & QR Share"}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          {hi
            ? "एक डिवाइस से दूसरे डिवाइस पर फ़ाइलें तुरंत भेजें। एक बार में 10 फ़ाइलें जोड़ें, पासवर्ड या वन-टाइम लिंक लगाएं और QR कोड स्कैन करके डाउनलोड करें।"
            : "Send files between devices in seconds. Bundle up to 10 files, set expiry, add an optional password or one-time download limit, and share via link or QR code."}
        </p>
      </header>

      <AdSlot position="tool-below-intro" enabled={false} />

      <FileTransferClient
        locale={locale}
        maxUploadMb={limits.maxUploadMb}
        allowedExpirationsHours={limits.allowedExpirationsHours}
      />

      {/* Original Guide & FAQ (SEO & AdSense Ready, away from action buttons) */}
      <section className="mt-14 space-y-8 border-t border-slate-200 pt-10 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {hi ? "उपयोग करने का तरीका" : "How to Transfer Files"}
          </h2>
          <ol className="mt-3 list-inside list-decimal space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {hi ? (
              <>
                <li>एक या अधिक सुरक्षित फ़ाइलें चुनें या बॉक्स में ड्रैग करें।</li>
                <li>ऑटो-डिलीट समय, वैकल्पिक पासवर्ड या वन-टाइम डाउनलोड विकल्प सेट करें।</li>
                <li>लिंक या QR कोड बनाएं और दूसरे डिवाइस से खोलकर तुरंत डाउनलोड करें।</li>
              </>
            ) : (
              <>
                <li>Select or drop up to 10 supported files inside the upload box.</li>
                <li>Choose an auto-delete window and optional password, download limit, or one-time link.</li>
                <li>Copy the generated link or scan the QR code on your other device to download.</li>
              </>
            )}
          </ol>
        </div>

        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {hi ? "अक्सर पूछे जाने वाले प्रश्न" : "Frequently Asked Questions"}
          </h2>
          <div className="mt-4 space-y-4">
            {faqs.map((faq) => (
              <div
                key={faq.q}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111c30]"
              >
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {faq.q}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <AdSlot position="tool-below-content" enabled={false} />
    </div>
  );
}
