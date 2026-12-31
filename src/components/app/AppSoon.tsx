"use client";
// "앱은 1월 중 출시 예정" 예고. 웹에서만 보이고(스토어 앱 안에서는 안 보임), 1월이 지나면 저절로 사라짐
import { useSyncExternalStore } from "react";
import type { Locale } from "@/lib/i18n";
import { isNative } from "@/lib/native";

const TX: Record<Locale, [title: string, body: string]> = {
  ko: ["앱은 1월 중 출시 예정이에요", "아이폰과 안드로이드 앱으로 나와요. 지금은 웹에서 바로 쓸 수 있어요."],
  en: ["The app is coming in January", "For iPhone and Android. For now, use it right here on the web."],
  zh: ["App预计1月内上线", "将推出iPhone和Android版。现在可直接在网页上使用。"],
  ja: ["アプリは1月中に公開予定です", "iPhoneとAndroidで使えるようになります。今はウェブでそのまま使えます。"],
};
const UNTIL = Date.parse("2027-02-01T00:00:00+09:00");
const never = () => () => {};
const show = () => !isNative() && Date.now() < UNTIL;

/** full = 설명까지 (내 정보), 없으면 한 줄만 (첫 화면) */
export function AppSoon({ locale, className, full }: { locale: Locale; className?: string; full?: boolean }) {
  // 미리 만든 화면(서버)에는 넣지 않음: 스토어 앱에서 잠깐이라도 보이지 않게
  const on = useSyncExternalStore(never, show, () => false);
  if (!on) return null;
  const [title, body] = TX[locale];
  return full ? (
    <section className={className}>
      <b>{title}</b>
      <p>{body}</p>
    </section>
  ) : (
    <p className={className}>{title}</p>
  );
}
