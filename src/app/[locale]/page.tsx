import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QuestMap from "@/components/QuestMap";
import { appMeta } from "@/lib/appMeta";
import { LOCALES, isLocale } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return appMeta(locale);
}

export default async function Page({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <QuestMap locale={locale} />;
}
