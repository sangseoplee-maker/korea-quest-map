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

type Mode = "one" | "six" | "min";
const MODE_KEY = "kqm-ticker";

const TX: Record<Locale, { title: string; more: string; less: string; min: string; open: string }> = {
  ko: { title: "실시간 소식", more: "6줄로 보기", less: "한 줄로 보기", min: "접기", open: "실시간 소식 펼치기" },
  en: { title: "Live now", more: "Show 6 lines", less: "Show one line", min: "Collapse", open: "Show live news" },
  zh: { title: "实时动态", more: "显示6条", less: "只显示1条", min: "收起", open: "展开实时动态" },
  ja: { title: "いまの情報", more: "6行で見る", less: "1行で見る", min: "たたむ", open: "いまの情報を開く" },
};

/** 보기 방식: 한 줄(기본) · 6줄 · 접힘(작은 버튼만 — 눌러 다시 펼침). 고른 것은 기억 */
export default function LiveTicker({ items, locale, onShow }: { items: FeedItem[]; locale: Locale; onShow: (pinId: string | null) => void }) {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [mode, setModeS] = useState<Mode>(() => {
    if (typeof window === "undefined") return "one";
    const v = window.localStorage.getItem(MODE_KEY);
    return v === "six" || v === "min" ? v : "one";
  });
  const setMode = (m: Mode) => {
    setModeS(m);
    setHover(null);
    try {
      window.localStorage.setItem(MODE_KEY, m);
    } catch {}
  };
  const n = items.length;
  const cur = n ? items[i % n] : null;
  const list = mode === "six" ? Array.from({ length: Math.min(6, n) }, (_, k) => items[(i + k) % n]) : [];
  // 6초마다 다음 소식 (마우스를 올리면 멈춤). 6줄 보기에서는 한 칸씩 올라감
  useEffect(() => {
    if (n < 2 || hold || mode === "min" || (mode === "six" && n <= 6)) return;
    const id = window.setInterval(() => setI((x) => x + 1), 6000);
    return () => window.clearInterval(id);
  }, [n, hold, mode]);
  const hiPin = mode === "min" ? null : mode === "six" ? (list.find((x) => x.key === hover) ?? list[0])?.pinId ?? null : cur?.pinId ?? null;
  useEffect(() => {
    onShow(hiPin);
  }, [hiPin, onShow]);
  if (!cur) return null;
  const T = TX[locale];
  if (mode === "min")
    return (
      <button className={`${s.hud} ${s.tickerMin}`} onClick={() => setMode("one")} aria-label={T.open} title={T.open}>
        <span className={s.tickerLive} aria-hidden>
          <i />
        </span>
        <b>{T.title}</b>
        <em>{n}</em>
        <span aria-hidden>▴</span>
      </button>
    );
  const tools = (
    <span className={s.tickerTools}>
      {mode === "one" && n > 1 && (
        <button className={s.tickerNext} onClick={() => setI((x) => x + 1)} aria-label="next">
          {(i % n) + 1}/{n} ›
        </button>
      )}
      {n > 1 && (
        <button className={s.tickerX} onClick={() => setMode(mode === "six" ? "one" : "six")} aria-label={mode === "six" ? T.less : T.more} title={mode === "six" ? T.less : T.more}>
          {mode === "six" ? "▾" : "▴"}
        </button>
      )}
      <button className={s.tickerX} onClick={() => setMode("min")} aria-label={T.min} title={T.min}>
        –
      </button>
    </span>
  );
  if (mode === "six")
    return (
      <div className={`${s.hud} ${s.tickerSix}`} onMouseEnter={() => setHold(true)} onMouseLeave={() => (setHold(false), setHover(null))} role="status" aria-live="polite">
        <div className={s.tickerHead}>
          <span className={s.tickerLive} aria-hidden>
            <i />
            {T.title}
          </span>
          <small>{n}</small>
          {tools}
        </div>
        {list.map((x) => (
          <button key={x.key} className={`${s.tickerItem} ${(hover ?? list[0].key) === x.key ? s.tickerRowOn : ""}`} onClick={x.go} onMouseEnter={() => setHover(x.key)} onFocus={() => setHover(x.key)}>
            <span aria-hidden>{x.icon}</span>
            <em>{x.tag}</em>
            <b>{x.text}</b>
            {x.sub && <small>{x.sub}</small>}
          </button>
        ))}
      </div>
    );
  return (
    <div className={`${s.hud} ${s.ticker}`} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} role="status" aria-live="polite">
      <span className={s.tickerLive} aria-hidden>
        <i />
        {T.title}
      </span>
      <button key={cur.key} className={s.tickerItem} onClick={cur.go}>
        <span aria-hidden>{cur.icon}</span>
        <em>{cur.tag}</em>
        <b>{cur.text}</b>
        {cur.sub && <small>{cur.sub}</small>}
      </button>
      {tools}
    </div>
  );
}
