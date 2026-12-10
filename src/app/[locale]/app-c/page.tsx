import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Shell from "@/components/app/c/QuestDeck";
import { DICT, LOCALES, isLocale } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/app-c">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: `${DICT[locale].title} — App C`, robots: { index: false } };
}

export default async function Page({ params }: PageProps<"/[locale]/app-c">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <Shell locale={locale} />;
}
