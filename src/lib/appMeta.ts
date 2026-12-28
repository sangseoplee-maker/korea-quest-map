import type { Metadata } from "next";
import { DICT, type Locale } from "./i18n";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** 화면 말에 맞는 앱 이름·부제. 홈 화면에 추가할 때 이름도 한국어는 '마이투어맵', 나머지는 'Live Tourist Map' */
export function appMeta(locale: Locale): Metadata {
  const d = DICT[locale];
  return {
    title: `${d.title} — ${d.tagline}`,
    description: d.tagline,
    manifest: `${BASE}/manifest${locale === "ko" ? ".ko" : ""}.webmanifest`,
    appleWebApp: { capable: true, title: d.title, statusBarStyle: "default" },
  };
}
