import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DemoShell from "@/components/app/DemoShell";
import { DICT, LOCALES, isLocale } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/demo">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: `${DICT[locale].title} — Demo`, robots: { index: false } };
}

export default async function Page({ params }: PageProps<"/[locale]/demo">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <DemoShell locale={locale} />;
}
