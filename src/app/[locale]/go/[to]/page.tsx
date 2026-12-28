import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GO_IDS, isGo } from "@/components/app/go/facts";
import GoPage from "@/components/app/go/GoPage";
import { GO_LIST } from "@/components/app/go/list";
import { appMeta } from "@/lib/appMeta";
import { DICT, LOCALES, isLocale } from "@/lib/i18n";
import { lookScript } from "@/lib/lookScript";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => GO_IDS.map((to) => ({ locale, to })));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/go/[to]">): Promise<Metadata> {
  const { locale, to } = await params;
  if (!isLocale(locale) || !isGo(to)) return {};
  const [title, description] = GO_LIST[locale].row[to];
  return { ...appMeta(locale), title: `${title}, ${DICT[locale].title}`, description };
}

export default async function Page({ params }: PageProps<"/[locale]/go/[to]">) {
  const { locale, to } = await params;
  if (!isLocale(locale) || !isGo(to)) notFound();
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: lookScript() }} />
      <GoPage locale={locale} id={to} />
    </>
  );
}
