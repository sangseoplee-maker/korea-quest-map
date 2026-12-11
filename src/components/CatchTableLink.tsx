import type { Locale } from "@/lib/i18n";
import s from "./QuestMap.module.css";

const TX: Record<Locale, string> = {
  ko: "캐치테이블에서 예약 찾기",
  en: "Find a table on CatchTable",
  zh: "在CatchTable查找预约",
  ja: "CatchTableで予約を探す",
};

/**
 * 식당 카드: 캐치테이블에서 예약 찾기 — 그 식당 이름으로 검색을 열기만 함.
 * 캐치테이블 목록·정보는 약관상 긁거나 저장하지 않음 (검색 결과 첫 줄이 보통 그 식당의 예약 페이지).
 */
export default function CatchTableLink({ name, locale }: { name: string; locale: Locale }) {
  const q = encodeURIComponent(`캐치테이블 ${name}`);
  return (
    <a className={s.ctLine} href={`https://www.google.com/search?q=${q}`} target="_blank" rel="noopener noreferrer">
      <span className={s.ctMark} aria-hidden>
        C
      </span>
      {TX[locale]} <span className={s.gGo}>›</span>
    </a>
  );
}
