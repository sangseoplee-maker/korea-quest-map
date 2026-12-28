// 요금과 시간을 언어에 맞게 적기
import type { Locale } from "@/lib/i18n";

export const comma = (n: number) => n.toLocaleString("en-US");
export const WON: Record<Locale, (n: number) => string> = {
  ko: (n) => `${comma(n)}원`,
  en: (n) => `₩${comma(n)}`,
  zh: (n) => `${comma(n)}韩元`,
  ja: (n) => `${comma(n)}ウォン`,
};
const join = (h: string, m: string, gap: string) => (min: number) => [Math.floor(min / 60) && `${Math.floor(min / 60)}${h}`, min % 60 && `${min % 60}${m}`].filter(Boolean).join(gap);
/** 분 → '2시간 11분' */
export const HM: Record<Locale, (min: number) => string> = { ko: join("시간", "분", " "), en: join("\u00a0h", "\u00a0min", " "), zh: join("小时", "分钟", ""), ja: join("時間", "分", "") };
