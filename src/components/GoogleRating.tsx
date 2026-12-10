"use client";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { gmapsOn, googleRating, type GRating } from "@/lib/gmaps";
import s from "./QuestMap.module.css";

const TX: Record<Locale, { reviews: string; open: string; none: string }> = {
  ko: { reviews: "리뷰 {n}", open: "Google 지도에서 보기", none: "평점 보기" },
  en: { reviews: "{n} reviews", open: "Open in Google Maps", none: "Rating on" },
  zh: { reviews: "{n}条评论", open: "在Google地图中查看", none: "查看评分" },
  ja: { reviews: "レビュー{n}件", open: "Googleマップで見る", none: "評価を見る" },
};
const GLANG: Record<Locale, string> = { ko: "ko", en: "en", zh: "zh-CN", ja: "ja" };

/**
 * 장소 카드 제목 아래 Google 평점 한 줄: 카드를 열면 바로 그 자리에서 불러옴 (저장 안 함), 누르면 Google 지도로.
 * Google 정책상 우리 지도의 핀 위에는 올리지 않고, 카드 안에 Google 표시와 함께만 보여 줌.
 */
export default function GoogleRating({ name, lat, lon, locale, fallbackUrl }: { name: string; lat: number; lon: number; locale: Locale; fallbackUrl: string }) {
  const T = TX[locale];
  const key = `${name}@${lat},${lon}`;
  const [res, setRes] = useState<{ key: string; r: GRating | null } | null>(null);

  useEffect(() => {
    if (!gmapsOn()) return;
    let dead = false;
    // 잠깐 머무를 때만 부르도록 살짝 늦춤 (카드를 휙휙 넘길 때 요금 아끼기)
    const t = window.setTimeout(() => {
      googleRating(name, lat, lon, GLANG[locale])
        .then((r) => !dead && setRes({ key, r }))
        .catch(() => !dead && setRes({ key, r: null }));
    }, 350);
    return () => {
      dead = true;
      window.clearTimeout(t);
    };
  }, [key, name, lat, lon, locale]);

  const r = res?.key === key ? res.r : undefined; // undefined = 불러오는 중
  const href = r?.url ?? fallbackUrl;
  return (
    <a className={s.gLine} href={href} target="_blank" rel="noopener noreferrer" aria-label={T.open}>
      {gmapsOn() && r === undefined ? (
        <span className={s.gWait}>★ ···</span>
      ) : r?.rating != null ? (
        <>
          <span className={s.gStar} aria-hidden>
            ★
          </span>
          <b>{r.rating.toFixed(1)}</b>
          {r.count != null && <span className={s.gCount}>({T.reviews.replace("{n}", r.count.toLocaleString())})</span>}
        </>
      ) : (
        <span className={s.gCount}>{T.none}</span>
      )}
      <span className={s.gLogo}>
        <i style={{ color: "#4285F4" }}>G</i>
        <i style={{ color: "#EA4335" }}>o</i>
        <i style={{ color: "#FBBC05" }}>o</i>
        <i style={{ color: "#4285F4" }}>g</i>
        <i style={{ color: "#34A853" }}>l</i>
        <i style={{ color: "#EA4335" }}>e</i>
      </span>
      <span className={s.gGo} aria-hidden>
        ›
      </span>
    </a>
  );
}
