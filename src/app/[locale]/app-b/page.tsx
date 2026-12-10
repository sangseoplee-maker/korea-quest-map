import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Shell from "@/components/app/b/EasyShell";
import { DICT, LOCALES, isLocale } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/app-b">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: `${DICT[locale].title} — App B`, robots: { index: false } };
}

export default async function Page({ params }: PageProps<"/[locale]/app-b">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <Shell locale={locale} />;
}
