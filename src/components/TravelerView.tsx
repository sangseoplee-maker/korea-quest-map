"use client";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { findWv, loadWikivoyage, wvUrl, type WvItem } from "@/lib/wikivoyage";
import { gmapsOn, googleReviews, type GReview } from "@/lib/gmaps";
import { translateUrl } from "@/lib/details";
import s from "./QuestMap.module.css";

/**
 * 장소 카드 '🌍 외국인 여행자 시각':
 * - 영어 위키보야주 소개(CC BY-SA 4.0, 미리 받아 둠) — 문서 링크·라이선스 표시
 * - Google 영어 리뷰: 누를 때만 그 자리에서 불러옴(저장 안 함), 작성자·Google 표시와 함께. 원문이 한국어가 아닌 리뷰 먼저
 */
const TX: Record<Locale, Record<string, string>> = {
  ko: { title: "외국인 여행자 시각", wv: "위키보야주 여행 가이드", tr: "번역해서 보기", hours: "시간", price: "가격", gBtn: "Google 영어 리뷰 보기", gWait: "불러오는 중…", gNone: "리뷰를 찾지 못했어요", gMore: "Google 지도에서 리뷰 더 보기", orig: "원문", via: "번역: Google" },
  en: { title: "Through travelers' eyes", wv: "Wikivoyage travel guide", tr: "Translate", hours: "Hours", price: "Price", gBtn: "Show Google reviews (English)", gWait: "Loading…", gNone: "No reviews found", gMore: "More reviews on Google Maps", orig: "Original", via: "Translated by Google" },
  zh: { title: "外国游客视角", wv: "Wikivoyage 旅行指南", tr: "翻译查看", hours: "时间", price: "价格", gBtn: "查看 Google 英文评论", gWait: "加载中…", gNone: "未找到评论", gMore: "在 Google 地图查看更多评论", orig: "原文", via: "翻译：Google" },
  ja: { title: "外国人旅行者の視点", wv: "Wikivoyage 旅行ガイド", tr: "翻訳して見る", hours: "時間", price: "料金", gBtn: "Google 英語レビューを見る", gWait: "読み込み中…", gNone: "レビューが見つかりません", gMore: "Google マップでレビューをもっと見る", orig: "原文", via: "翻訳：Google" },
};
const LANG: Record<string, Record<Locale, string>> = {
  en: { ko: "영어", en: "English", zh: "英语", ja: "英語" },
  ja: { ko: "일본어", en: "Japanese", zh: "日语", ja: "日本語" },
  zh: { ko: "중국어", en: "Chinese", zh: "中文", ja: "中国語" },
  ko: { ko: "한국어", en: "Korean", zh: "韩语", ja: "韓国語" },
  fr: { ko: "프랑스어", en: "French", zh: "法语", ja: "フランス語" },
  de: { ko: "독일어", en: "German", zh: "德语", ja: "ドイツ語" },
  es: { ko: "스페인어", en: "Spanish", zh: "西班牙语", ja: "スペイン語" },
};
const langName = (c: string | undefined, l: Locale) => (c ? (LANG[c.slice(0, 2)]?.[l] ?? c) : "");

export default function TravelerView({ name, nameKo, lat, lon, locale, google }: { name: string; nameKo: string; lat: number; lon: number; locale: Locale; google: boolean }) {
  const T = TX[locale];
  const key = `${nameKo}@${lat},${lon}`;
  const [wv, setWv] = useState<{ key: string; it: WvItem | null } | null>(null);
  const [gr, setGr] = useState<{ key: string; st: "wait" | "done"; url?: string; list: GReview[] } | null>(null);

  useEffect(() => {
    let dead = false;
    void loadWikivoyage().then((f) => !dead && setWv({ key, it: findWv(f.items, { name, nameKo, lat, lon }) ?? null }));
    return () => {
      dead = true;
    };
  }, [key, name, nameKo, lat, lon]);

  const it = wv?.key === key ? wv.it : null;
  const g = gr?.key === key ? gr : null;
  const showG = google && gmapsOn();
  if (!it && !showG) return null;

  const loadG = () => {
    setGr({ key, st: "wait", list: [] });
    googleReviews(nameKo || name, lat, lon, "en")
      .then((r) => setGr({ key, st: "done", url: r?.url, list: r?.reviews ?? [] }))
      .catch(() => setGr({ key, st: "done", list: [] }));
  };

  return (
    <div className={s.travBox}>
      <h6>🌍 {T.title}</h6>
      {it && (
        <div className={s.travWv}>
          <p>
            <b>🧳 {it.n}</b>
            {it.alt && it.alt !== it.n ? <small> ({it.alt})</small> : null}
          </p>
          <p className={s.travText} lang="en">
            {it.c}
          </p>
          {(it.h || it.p) && (
            <p className={s.travMeta} lang="en">
              {it.h && (
                <>
                  🕘 {T.hours}: {it.h}
                  {it.p ? " · " : ""}
                </>
              )}
              {it.p && (
                <>
                  🎟️ {T.price}: {it.p}
                </>
              )}
            </p>
          )}
          <small className={s.src}>
            {locale !== "en" && (
              <>
                <a href={translateUrl(it.c, locale)} target="_blank" rel="noopener noreferrer">
                  {T.tr}
                </a>
                {" · "}
              </>
            )}
            <a href={wvUrl(it.a)} target="_blank" rel="noopener noreferrer">
              {T.wv}: {it.a}
            </a>
            {" · "}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">
              CC BY-SA 4.0
            </a>
          </small>
        </div>
      )}
      {showG && !g && (
        <button className={s.travBtn} onClick={loadG}>
          💬 {T.gBtn}
        </button>
      )}
      {g?.st === "wait" && <p className={s.travMeta}>{T.gWait}</p>}
      {g?.st === "done" && (
        <div className={s.travRev}>
          {!g.list.length && <p className={s.travMeta}>{T.gNone}</p>}
          {g.list.slice(0, 5).map((r, i) => (
            <div key={i} className={s.travOne}>
              <p className={s.travMeta}>
                {r.rating != null && <b className={s.gStar}>{"★".repeat(Math.round(r.rating))}</b>}{" "}
                {r.authorUri ? (
                  <a href={r.authorUri} target="_blank" rel="noopener noreferrer">
                    {r.author}
                  </a>
                ) : (
                  r.author
                )}
                {r.when && <> · {r.when}</>}
                {r.origLang && !r.origLang.startsWith("ko") && (
                  <span className={s.travLang}>
                    {T.orig} {langName(r.origLang, locale)}
                  </span>
                )}
              </p>
              <p className={s.travText} lang={r.lang}>
                {r.text.length > 420 ? `${r.text.slice(0, 400)}…` : r.text}
              </p>
              {r.lang && r.origLang && r.lang !== r.origLang && <small className={s.src}>{T.via}</small>}
            </div>
          ))}
          <small className={s.src}>
            {g.url && (
              <a href={g.url} target="_blank" rel="noopener noreferrer">
                {T.gMore}
              </a>
            )}{" "}
            · Google
          </small>
        </div>
      )}
    </div>
  );
}
