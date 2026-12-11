"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import s from "./QuestMap.module.css";

/** 지도 아래 가운데에 돌아가며 뜨는 실시간 소식 한 줄 (제보 · 오늘 공연 · 새 장소 · 인기) */
export interface FeedItem {
  key: string;
  icon: string;
  tag: string; // 앞머리 (예: "지금 제보", "오늘")
  text: string;
  sub?: string; // 뒤에 흐리게 (몇 분 전, 장소 이름)
  pinId?: string; // 지도에서 깜빡일 핀
  go: () => void;
}

const TX: Record<Locale, { title: string; hide: string }> = {
  ko: { title: "실시간 소식", hide: "소식 숨기기" },
  en: { title: "Live now", hide: "Hide live news" },
  zh: { title: "实时动态", hide: "隐藏动态" },
  ja: { title: "いまの情報", hide: "情報を隠す" },
};

export default function LiveTicker({ items, locale, onShow, onHide }: { items: FeedItem[]; locale: Locale; onShow: (pinId: string | null) => void; onHide: () => void }) {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const n = items.length;
  const cur = n ? items[i % n] : null;
  // 6초마다 다음 소식 (마우스를 올리면 멈춤)
  useEffect(() => {
    if (n < 2 || hold) return;
    const id = window.setInterval(() => setI((x) => x + 1), 6000);
    return () => window.clearInterval(id);
  }, [n, hold]);
  useEffect(() => {
    onShow(cur?.pinId ?? null);
  }, [cur?.key, cur?.pinId, onShow]);
  if (!cur) return null;
  return (
    <div className={`${s.hud} ${s.ticker}`} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} role="status" aria-live="polite">
      <span className={s.tickerLive} aria-hidden>
        <i />
        {TX[locale].title}
      </span>
      <button key={cur.key} className={s.tickerItem} onClick={cur.go}>
        <span aria-hidden>{cur.icon}</span>
        <em>{cur.tag}</em>
        <b>{cur.text}</b>
        {cur.sub && <small>{cur.sub}</small>}
      </button>
      {n > 1 && (
        <button className={s.tickerNext} onClick={() => setI((x) => x + 1)} aria-label="next">
          {(i % n) + 1}/{n} ›
        </button>
      )}
      <button className={s.tickerX} onClick={onHide} aria-label={TX[locale].hide} title={TX[locale].hide}>
        ✕
      </button>
    </div>
  );
}
