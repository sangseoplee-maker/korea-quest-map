"use client";

import { useEffect, useState } from "react";
import { loadDetail, translateUrl, type PlaceDetail } from "@/lib/details";
import { GUIDES, wikiUrl } from "@/lib/guides";
import type { Locale } from "@/lib/i18n";
import { placeStats, type PlaceStats } from "@/lib/community";
import s from "./QuestMap.module.css";

/**
 * 장소 시트 아래쪽: ⭐ 리뷰 게시판 바로가기 · 🎧 가이드 해설(큐레이션 명소) · 📖 자세히(관광공사 소개) · 📚 더 알아보기 링크
 */
const TX = {
  ko: {
    iT: "이용 시간", iR: "쉬는 날", iF: "요금", iP: "주차", iM: "대표 메뉴", iSrc: "관광공사 소개정보 · 방문 전 확인",
    reviews: "리뷰·질문", first: "첫 리뷰 남기기", guide: "가이드 해설", see: "꼭 볼 것", tip: "관람 팁", more: "자세히 보기", less: "접기",
    about: "관광공사 소개", koOnly: "한국어 설명만 있어요", translate: "번역해서 보기", home: "홈페이지", learn: "더 알아보기",
    wiki: "위키백과", visit: "VisitKorea", ency: "민족문화대백과", audio: "오디오 가이드 (오디 앱)", src: "설명 출처: 한국관광공사",
  },
  en: {
    iT: "Hours", iR: "Closed", iF: "Fees", iP: "Parking", iM: "Signature dish", iSrc: "Korea Tourism Org. info (in Korean) · check before you go",
    reviews: "Reviews & Q&A", first: "Write the first review", guide: "Guide's story", see: "Don't miss", tip: "Visitor tip", more: "Read more", less: "Show less",
    about: "About (Korea Tourism Org.)", koOnly: "Description available in Korean only", translate: "Translate", home: "Website", learn: "Learn more",
    wiki: "Wikipedia", visit: "VisitKorea", ency: "Encyclopedia of Korean Culture", audio: "Audio guide (Odii app)", src: "Description: Korea Tourism Organization",
  },
  zh: {
    iT: "开放时间", iR: "休息日", iF: "费用", iP: "停车", iM: "招牌菜", iSrc: "韩国观光公社信息（韩文）· 出发前请确认",
    reviews: "点评·提问", first: "写下第一条点评", guide: "导游讲解", see: "必看", tip: "参观提示", more: "展开详情", less: "收起",
    about: "韩国观光公社介绍", koOnly: "仅有韩文介绍", translate: "翻译查看", home: "官网", learn: "了解更多",
    wiki: "维基百科", visit: "VisitKorea", ency: "韩国民族文化大百科", audio: "语音导览（Odii应用）", src: "介绍来源：韩国观光公社",
  },
  ja: {
    iT: "利用時間", iR: "休業日", iF: "料金", iP: "駐車", iM: "代表メニュー", iSrc: "韓国観光公社の情報（韓国語）・訪問前にご確認を",
    reviews: "レビュー・質問", first: "最初のレビューを書く", guide: "ガイド解説", see: "見どころ", tip: "観覧のヒント", more: "詳しく見る", less: "閉じる",
    about: "韓国観光公社の紹介", koOnly: "韓国語の説明のみです", translate: "翻訳して見る", home: "公式サイト", learn: "もっと知る",
    wiki: "ウィキペディア", visit: "VisitKorea", ency: "韓国民族文化大百科", audio: "オーディオガイド（Odiiアプリ）", src: "説明出典：韓国観光公社",
  },
};

export interface PlaceInfoPin {
  id: string;
  name: string;
  nameKo: string;
  culture: boolean; // 역사·문화 (박물관·미술관 포함)
  tourId?: string; // 관광공사 장소 id (상세 설명 파일)
  enCid?: number; // 영문 서비스 콘텐츠 id (VisitKorea 영문 페이지)
}

export default function PlaceInfo({ locale, pin, tick, onBoard }: { locale: Locale; pin: PlaceInfoPin; tick: number; onBoard: () => void }) {
  const T = TX[locale];
  const [stats, setStats] = useState<PlaceStats | null>(null);
  const [detail, setDetail] = useState<PlaceDetail | null>(null);
  const [openG, setOpenG] = useState(false);
  const [openD, setOpenD] = useState(false);
  const guide = GUIDES[pin.id];

  useEffect(() => {
    let stop = false;
    void placeStats(pin.id, tick > 0).then((v) => !stop && setStats(v)).catch(() => undefined);
    return () => {
      stop = true;
    };
  }, [pin.id, tick]);
  useEffect(() => {
    let stop = false;
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- 다른 장소로 바뀌면 이전 설명을 지움 */
    setDetail(null);
    setOpenG(false);
    setOpenD(false);
    if (pin.tourId) void loadDetail(pin.tourId).then((d) => !stop && setDetail(d));
    return () => {
      stop = true;
    };
  }, [pin.id, pin.tourId]);

  const text = detail?.o[locale] || "";
  const fallback = !text ? detail?.o.ko || detail?.o.en || "" : "";
  const overview = text || fallback;
  const short = overview.length > 220 ? `${overview.slice(0, 200).trim()}…` : overview;

  return (
    <div className={s.pinfo}>
      <button className={s.reviewBtn} onClick={onBoard}>
        {stats && stats.ratings > 0 ? (
          <>
            <b>★ {stats.avg?.toFixed(1)}</b> <small>({stats.ratings})</small>
          </>
        ) : (
          <span>⭐</span>
        )}
        <span>{stats && stats.posts > 0 ? `${T.reviews} ${stats.posts}` : T.first}</span>
        <span aria-hidden>›</span>
      </button>

      {guide && (
        <div className={s.guideBox}>
          <button className={s.foldBtn} onClick={() => setOpenG(!openG)} aria-expanded={openG}>
            🎧 <b>{T.guide}</b> <span aria-hidden>{openG ? "▲" : "▼"}</span>
          </button>
          {!openG && <p className={s.fold}>{guide.story[locale].slice(0, 90)}…</p>}
          {openG && (
            <>
              <p>{guide.story[locale]}</p>
              <h6>👀 {T.see}</h6>
              <ul>
                {guide.see.map((x, i) => (
                  <li key={i}>{x[locale]}</li>
                ))}
              </ul>
              {guide.tip && (
                <>
                  <h6>💡 {T.tip}</h6>
                  <p>{guide.tip[locale]}</p>
                </>
              )}
            </>
          )}
        </div>
      )}

      {overview && (
        <div className={s.guideBox}>
          <button className={s.foldBtn} onClick={() => setOpenD(!openD)} aria-expanded={openD}>
            📖 <b>{guide ? T.about : T.more}</b> <span aria-hidden>{openD ? "▲" : "▼"}</span>
          </button>
          {fallback && <small className={s.meta}>🌐 {T.koOnly} · <a href={translateUrl(fallback, locale)} target="_blank" rel="noopener noreferrer">{T.translate}</a></small>}
          <p className={s.fold}>{openD ? overview : short}</p>
          {openD && <small className={s.src}>{T.src}</small>}
        </div>
      )}

      {detail?.i && Object.keys(detail.i).length > 0 && (
        <div className={s.guideBox}>
          <ul className={s.introList}>
            {(["t", "r", "f", "m", "p"] as const).map((k) =>
              detail.i?.[k] ? (
                <li key={k}>
                  <b>{{ t: "🕘", r: "🚫", f: "🎟️", m: "🍲", p: "🅿️" }[k]} {T[`i${k.toUpperCase()}` as "iT"]}</b> {detail.i[k]}
                </li>
              ) : null,
            )}
          </ul>
          <small className={s.src}>{T.iSrc}</small>
        </div>
      )}

      {(pin.culture || detail?.h) && (
        <div className={s.maps}>
          <span>📚 {T.learn}</span>
          {detail?.h && (
            <a href={detail.h} target="_blank" rel="noopener noreferrer">
              🏠 {T.home}
            </a>
          )}
          {pin.culture && (
            <>
              <a href={wikiUrl(guide?.wiki?.[locale] || pin.name, locale)} target="_blank" rel="noopener noreferrer">
                {T.wiki}
              </a>
              {pin.enCid && (
                <a href={`https://english.visitkorea.or.kr/enu/ATR/SI_EN_3_1_1_1.jsp?cid=${pin.enCid}`} target="_blank" rel="noopener noreferrer">
                  {T.visit}
                </a>
              )}
              {locale === "ko" && (
                <a href={`https://www.google.com/search?q=${encodeURIComponent(`site:encykorea.aks.ac.kr ${pin.nameKo.split(/[·(]/)[0].trim()}`)}`} target="_blank" rel="noopener noreferrer">
                  {T.ency}
                </a>
              )}
              <a href={odiiUrl()} target="_blank" rel="noopener noreferrer">
                🎧 {T.audio}
              </a>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// 한국관광공사 오디오 가이드 앱 '오디'
function odiiUrl() {
  if (typeof navigator !== "undefined" && /android/i.test(navigator.userAgent)) return "https://play.google.com/store/search?q=%EC%98%A4%EB%94%94%20%EC%98%A4%EB%94%94%EC%98%A4%EA%B0%80%EC%9D%B4%EB%93%9C&c=apps";
  return "https://apps.apple.com/kr/app/id739645554";
}
