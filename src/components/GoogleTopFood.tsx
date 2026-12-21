"use client";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { gmapsOn, googleTopFood, TOP10_MIN_REVIEWS, TOP_MIN_RATING, TOP_MIN_REVIEWS, topMap, type TopMap, type TopSpot } from "@/lib/gmaps";
import s from "./GoogleTopFood.module.css";

const GLANG: Record<Locale, string> = { ko: "ko", en: "en", zh: "zh-CN", ja: "ja" };
// 처음엔 '맛집' 한 번 + 먹자골목 둘레, '더 찾기'를 누를 때마다 종류별로 한 번씩 (요금은 누른 만큼만)
const BASE_Q: Record<Locale, string> = { ko: "맛집", en: "best restaurants", zh: "美食 餐厅", ja: "グルメ レストラン" };
const MORE_Q: Record<Locale, string[]> = {
  ko: ["한식", "고기구이", "국수 냉면", "일식", "중식", "양식", "분식"],
  en: ["Korean food", "Korean BBQ", "noodles", "Japanese food", "Chinese food", "Western food", "street food"],
  zh: ["韩餐", "烤肉", "面条 冷面", "日料", "中餐", "西餐", "小吃"],
  ja: ["韓国料理", "焼肉", "麺 冷麺", "和食", "中華", "洋食", "粉食"],
};

export interface TopFoodProps {
  locale: Locale;
  T: { title: string; note: string; empty: string; noKey: string; more: string; close: string; reviews: string; ten: string; all: string; tenTitle: string; tenNote: string };
  areaName: string;
  box: number[]; // [남, 서, 북, 동]
  streets: { name: string; lat: number; lon: number }[]; // 먹자골목·음식거리
  night?: boolean;
  onClose: () => void;
}

/**
 * 구글 평점 맛집: 지역 안에서 Google 평점 4.3 이상 · 리뷰 100개 이상인 식당.
 * 'TOP 10' 탭(처음 보이는 탭): 같은 검색 결과에서 리뷰 30개 이상을 평점 높은 순(같으면 리뷰 많은 순) 10곳 — 검색을 더 하지 않음.
 * Google 약관에 맞춰 — 열 때만 그 자리에서 불러오고 저장하지 않음, 우리 3D 지도 핀이 아니라 이 패널의 Google 지도 위에만 표시.
 */
export default function GoogleTopFood({ locale, T, areaName, box, streets, night, onClose }: TopFoodProps) {
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<TopMap | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const [spots, setSpots] = useState<TopSpot[]>([]);
  const [busy, setBusy] = useState(gmapsOn());
  const [failed, setFailed] = useState(false);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [ten, setTen] = useState(true); // 구글 TOP 10 탭
  const lang = GLANG[locale];
  // 모은 곳(리뷰 30↑, 평점순) → TOP 10 탭은 앞 10곳, 전체 탭은 리뷰 100↑
  const shown = ten ? spots.slice(0, 10) : spots.filter((p) => p.count >= TOP_MIN_REVIEWS);

  const add = (more: TopSpot[]) =>
    setSpots((cur) => {
      const m = new Map(cur.map((x) => [x.id, x]));
      for (const p of more) m.set(p.id, p);
      return [...m.values()].sort((a, b) => b.rating - a.rating || b.count - a.count);
    });

  useEffect(() => {
    if (!gmapsOn() || !mapEl.current) return;
    let dead = false;
    const el = mapEl.current;
    const first = [
      googleTopFood(BASE_Q[locale], lang, box),
      ...streets.slice(0, 2).map((f) => googleTopFood(BASE_Q[locale], lang, box, { lat: f.lat, lon: f.lon, r: 300 })),
    ];
    void topMap(el, box, lang)
      .then((m) => {
        if (!dead) mapRef.current = m;
      })
      .catch(() => {});
    void Promise.allSettled(first).then((rs) => {
      if (dead) return;
      const ok = rs.filter((r): r is PromiseFulfilledResult<TopSpot[]> => r.status === "fulfilled");
      if (!ok.length) setFailed(true);
      add(ok.flatMap((r) => r.value));
      setBusy(false);
    });
    return () => {
      dead = true;
    };
    // 지역을 바꾸면 패널을 닫았다 다시 여니 처음 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 목록이 바뀌면 지도 번호도 다시
  useEffect(() => {
    mapRef.current?.show(shown, (id) => {
      setPicked(id);
      listRef.current?.querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- shown은 spots·ten에서 나옴
  }, [spots, busy, ten]);

  const more = () => {
    const q = MORE_Q[locale][step];
    if (!q) return;
    setStep(step + 1);
    setBusy(true);
    void googleTopFood(q, lang, box)
      .then(add)
      .catch(() => {})
      .finally(() => setBusy(false));
  };

  return (
    <div className={`${s.wrap} ${night ? s.dark : ""}`} role="dialog" aria-label={T.title}>
      <header className={s.head}>
        <div>
          <b>{ten ? `👑 ${T.tenTitle}` : `⭐ ${T.title}`}</b>
          <small>{areaName}</small>
        </div>
        <button className={s.x} onClick={onClose} aria-label={T.close}>
          ✕
        </button>
      </header>
      {!gmapsOn() ? (
        <p className={s.msg}>{T.noKey}</p>
      ) : (
        <>
          <div className={s.tabs} role="tablist">
            <button role="tab" aria-selected={ten} className={ten ? s.tabOn : ""} onClick={() => setTen(true)}>
              👑 {T.ten}
            </button>
            <button role="tab" aria-selected={!ten} className={!ten ? s.tabOn : ""} onClick={() => setTen(false)}>
              ⭐ {T.all}
            </button>
          </div>
          <div ref={mapEl} className={s.map} />
          <p className={s.note}>{ten ? T.tenNote : T.note}</p>
          <ol className={s.list} ref={listRef}>
            {shown.map((p, i) => (
              <li key={p.id} data-id={p.id} className={picked === p.id ? s.on : ""}>
                <button
                  className={`${s.num} ${ten && i < 3 ? s[`medal${i + 1}`] : ""}`}
                  onClick={() => {
                    setPicked(p.id);
                    mapRef.current?.focus(p);
                  }}
                  aria-label={p.name}
                >
                  {i + 1}
                </button>
                <a href={p.url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name)}`} target="_blank" rel="noopener noreferrer">
                  <span className={s.name}>{p.name}</span>
                  <span className={s.meta}>
                    <span className={s.star}>★</span> <b>{p.rating.toFixed(1)}</b> ({T.reviews.replace("{n}", p.count.toLocaleString())}){p.type ? ` · ${p.type}` : ""}
                  </span>
                </a>
              </li>
            ))}
          </ol>
          {!busy && !shown.length && <p className={s.msg}>{failed ? T.noKey : T.empty}</p>}
          <footer className={s.foot}>
            <span className={s.rule}>
              ★ {ten ? "4.5" : TOP_MIN_RATING}+ · {T.reviews.replace("{n}", `${ten ? TOP10_MIN_REVIEWS : TOP_MIN_REVIEWS}+`)}
            </span>
            {busy ? (
              <span className={s.wait}>···</span>
            ) : (
              step < MORE_Q[locale].length && (
                <button className={s.more} onClick={more}>
                  {T.more} · {MORE_Q[locale][step]}
                </button>
              )
            )}
            <span className={s.gLogo} aria-label="Google">
              <i style={{ color: "#4285F4" }}>G</i>
              <i style={{ color: "#EA4335" }}>o</i>
              <i style={{ color: "#FBBC05" }}>o</i>
              <i style={{ color: "#4285F4" }}>g</i>
              <i style={{ color: "#34A853" }}>l</i>
              <i style={{ color: "#EA4335" }}>e</i>
            </span>
          </footer>
        </>
      )}
    </div>
  );
}
