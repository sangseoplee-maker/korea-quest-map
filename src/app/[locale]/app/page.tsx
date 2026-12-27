import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AppShell from "@/components/app/AppShell";
import { introScript } from "@/lib/introGate";
import { DICT, LOCALES, isLocale } from "@/lib/i18n";
import { lookScript } from "@/lib/lookScript";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/app">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = DICT[locale];
  return { title: `${d.title} — ${d.tagline}`, description: d.tagline };
}

export default async function Page({ params }: PageProps<"/[locale]/app">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <>
      {/* 화면 프로그램을 다 받기 전부터: 고른 화면 디자인으로, 첫 방문이면 첫 화면까지 보이게 */}
      <script dangerouslySetInnerHTML={{ __html: lookScript() + introScript() }} />
      <AppShell locale={locale} />
    </>
  );
}
