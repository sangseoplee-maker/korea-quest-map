import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AppShell from "@/components/app/old/AppShell";
import { DICT, LOCALES, isLocale } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/app-old">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = DICT[locale];
  return { title: `${d.title} — 이전 화면`, robots: { index: false } }; // 새 화면으로 바꾸기 전 버전 보관
}

export default async function Page({ params }: PageProps<"/[locale]/app-old">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <AppShell locale={locale} seg="app-old/" />;
}
