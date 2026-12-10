import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AppShell from "@/components/app/AppShell";
import { DICT, LOCALES, isLocale } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/app">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: `${DICT[locale].title} — App`, robots: { index: false } };
}

export default async function Page({ params }: PageProps<"/[locale]/app">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <AppShell locale={locale} />;
}
