import type { Metadata, Viewport } from "next";
import { Noto_Sans_Bengali, Noto_Sans_JP, Plus_Jakarta_Sans } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import "./globals.css";

// Self-hosted at build time: no render-blocking request to Google Fonts and no layout shift.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-jakarta",
});
// Plus Jakarta Sans has no Bangla or Japanese letters; these fill in, loaded only when used.
const bengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  preload: false,
  variable: "--font-bengali",
});
const japanese = Noto_Sans_JP({
  weight: ["400", "500", "700", "800"],
  display: "swap",
  preload: false,
  variable: "--font-japanese",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: { default: t("title"), template: "%s · SME Connect" },
    description: t("description"),
    icons: { icon: "/images/logo.svg" },
  };
}

export const viewport: Viewport = {
  themeColor: "#f8f9ff",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  return (
    <html lang={locale} className={`${jakarta.variable} ${bengali.variable} ${japanese.variable}`}>
      <body>
        <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Dhaka">
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
