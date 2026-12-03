"use client";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { gmapsOn, googleRating, miniMap, type GRating } from "@/lib/gmaps";
import s from "./QuestMap.module.css";

const TX: Record<Locale, { show: string; loading: string; none: string; fail: string; open: string; reviews: string; policy: string; noKey: string }> = {
  ko: { show: "Google 평점 보기", loading: "Google에서 찾는 중…", none: "Google 지도에서 이 식당을 찾지 못했어요", fail: "지금은 Google 평점을 불러올 수 없어요", open: "Google 지도에서 리뷰 보기", reviews: "리뷰 {n}개", policy: "평점·리뷰는 Google 사용자가 남긴 것이에요", noKey: "Google 지도에서 평점 보기" },
  en: { show: "Show Google rating", loading: "Looking it up on Google…", none: "Couldn't find this place on Google Maps", fail: "Google rating isn't available right now", open: "Read reviews on Google Maps", reviews: "{n} reviews", policy: "Ratings and reviews come from Google users", noKey: "See rating on Google Maps" },
  zh: { show: "查看Google评分", loading: "正在Google上查找…", none: "在Google地图上没有找到这家店", fail: "暂时无法获取Google评分", open: "在Google地图上看评论", reviews: "{n}条评论", policy: "评分与评论来自Google用户", noKey: "在Google地图上看评分" },
  ja: { show: "Googleの評価を見る", loading: "Googleで検索中…", none: "Googleマップでこの店が見つかりませんでした", fail: "今はGoogleの評価を読み込めません", open: "Googleマップでレビューを見る", reviews: "レビュー{n}件", policy: "評価・レビューはGoogleユーザーによるものです", noKey: "Googleマップで評価を見る" },
};
const GLANG: Record<Locale, string> = { ko: "ko", en: "en", zh: "zh-CN", ja: "ja" };

/** 식당 카드의 Google 평점: 누를 때만 불러오고 저장하지 않음. 작은 Google 지도와 함께 표시 */
export default function GoogleRating({ name, lat, lon, locale, fallbackUrl }: { name: string; lat: number; lon: number; locale: Locale; fallbackUrl: string }) {
  const T = TX[locale];
  const [st, setSt] = useState<"idle" | "loading" | "done" | "none" | "fail">("idle");
  const [r, setR] = useState<GRating | null>(null);
  const mapEl = useRef<HTMLDivElement>(null);
  const key = `${name}@${lat},${lon}`;
  const [shownFor, setShownFor] = useState(key);
  if (shownFor !== key) {
    // 다른 식당을 열면 처음 상태로
    setShownFor(key);
    setSt("idle");
    setR(null);
  }
  useEffect(() => {
    if (st === "done" && r && mapEl.current) void miniMap(mapEl.current, r.lat, r.lon, GLANG[locale]).catch(() => {});
  }, [st, r, locale]);

  if (!gmapsOn())
    return (
      <p className={s.gRate}>
        <a href={fallbackUrl} target="_blank" rel="noopener noreferrer">⭐ {T.noKey}</a>
      </p>
    );
  if (st === "idle")
    return (
      <button
        className={s.gRateBtn}
        onClick={() => {
          setSt("loading");
          googleRating(name, lat, lon, GLANG[locale])
            .then((x) => {
              setR(x);
              setSt(x ? "done" : "none");
            })
            .catch(() => setSt("fail"));
        }}
      >
        ⭐ {T.show}
      </button>
    );
  if (st === "loading") return <p className={s.meta}>⏳ {T.loading}</p>;
  if (st === "none" || st === "fail")
    return (
      <p className={s.meta}>
        {st === "none" ? T.none : T.fail} ·{" "}
        <a href={fallbackUrl} target="_blank" rel="noopener noreferrer">{T.noKey}</a>
      </p>
    );
  return (
    <div className={s.gBox}>
      <div ref={mapEl} className={s.gMap} />
      <div className={s.gInfo}>
        {r?.rating != null ? (
          <b className={s.gScore}>
            <span aria-hidden>★</span> {r.rating.toFixed(1)}
          </b>
        ) : (
          <b className={s.gScore}>–</b>
        )}
        {r?.count != null && <span>{T.reviews.replace("{n}", r.count.toLocaleString())}</span>}
        <span className={s.gBrand}>Google</span>
      </div>
      {r?.url && (
        <a href={r.url} target="_blank" rel="noopener noreferrer">
          {T.open}
        </a>
      )}
      <small className={s.src}>{T.policy}</small>
    </div>
  );
}
