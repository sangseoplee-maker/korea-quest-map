"use client";
/** 둘레길·등산로 목록: 고르면 지도에서 그 길만 또렷해지고 화면이 그 길에 맞춰짐 (자료 lib/trails.ts) */
import { useState } from "react";
import { getArea } from "@/lib/areas";
import type { Locale } from "@/lib/i18n";
import { seoulCourses, type TrailData, type TrailKind, type TrailLine } from "@/lib/trails";
import q from "./QuestMap.module.css";
import s from "./Trail.module.css";

type L4<A extends unknown[] = []> = Record<Locale, A extends [] ? string : (...a: A) => string>;
export const TRAIL_T = {
  chip: { ko: "둘레길·등산로", en: "Trails", zh: "步道·登山路", ja: "トレイル・登山道" } as L4,
  close: { ko: "닫기", en: "Close", zh: "关闭", ja: "閉じる" } as L4,
  all: { ko: "모두 보기", en: "Show all", zh: "显示全部", ja: "すべて表示" } as L4,
  here: { ko: (k) => `이 지도에서 ${k}km`, en: (k) => `${k} km on this map`, zh: (k) => `本地图内${k}公里`, ja: (k) => `この地図内 ${k}km` } as L4<[string]>,
  next: { ko: "이어지는 지도", en: "Continues on", zh: "相连的地图", ja: "続きの地図" } as L4,
  walks: { ko: "이어 걷는 길", en: "Long walks", zh: "长距离步道", ja: "ロングトレイル" } as L4,
  hikes: { ko: "등산로·숲길", en: "Hiking and forest paths", zh: "登山路·林荫路", ja: "登山道・森の道" } as L4,
  peaks: { ko: "봉우리", en: "Peaks", zh: "山峰", ja: "山頂" } as L4,
  seoul: { ko: "서울둘레길을 볼 수 있는 지도", en: "Maps with the Seoul Trail", zh: "可查看首尔环山路的地图", ja: "ソウル・トゥルレギルが見られる地図" } as L4,
  site: { ko: "공식 안내", en: "Official site", zh: "官方网站", ja: "公式サイト" } as L4,
  note: {
    ko: "해가 지기 전에 내려오세요. 국립공원은 입산 시간과 통제 구간이 바뀌니 가기 전에 공식 안내를 확인하세요. 길 위치: © OpenStreetMap 기여자",
    en: "Be off the mountain before dark. National parks set entry times and close sections, so check the official notice first. Trail data © OpenStreetMap contributors",
    zh: "请在天黑前下山。国立公园有入山时间限制，部分路段会封闭，出发前请查看官方公告。路线数据 © OpenStreetMap 贡献者",
    ja: "日が暮れる前に下山してください。国立公園は入山時間や通行止め区間が変わるので、出発前に公式案内を確認してください。経路データ © OpenStreetMap contributors",
  } as L4,
};
/** 길 묶음의 공식 안내 */
const SITE: Partial<Record<TrailKind, string>> = {
  seoul: "https://gil.seoul.go.kr/",
  wall: "https://seoulcitywall.seoul.go.kr/",
  bukhan: "https://www.knps.or.kr/",
  olle: "https://www.jejuolle.org/",
};
const nameOf = (id: string, l: Locale) => getArea(id).name[l].split(/\s*[·・]\s*/)[0];

export default function TrailPanel({ data, lines, area, locale: l, pick, onPick, onPeak, onArea, onClose }: { data: TrailData; lines: TrailLine[]; area: string; locale: Locale; pick: string | null; onPick: (t: TrailLine | null) => void; onPeak: (lat: number, lon: number) => void; onArea: (id: string) => void; onClose: () => void }) {
  const [more, setMore] = useState(false);
  const routes = lines.filter((t) => t.kind !== "path"), hikes = lines.filter((t) => t.kind === "path"), peaks = data.areas[area]?.peaks ?? [];
  const seoul = !getArea(area).city ? seoulCourses(data) : [];
  const row = (t: TrailLine) => {
    const on = pick === t.id;
    return (
      <li key={t.id} className={on ? s.on : ""}>
        <button className={s.row} aria-pressed={on} onClick={() => onPick(on ? null : t)}>
          <i className={t.dash ? s.dash : s.line} style={{ color: t.color }} aria-hidden />
          <b>{t.name[l]}</b>
          <small>{TRAIL_T.here[l](t.km.toFixed(1))}</small>
        </button>
        {on && (t.also.length > 0 || (t.kind !== "path" && SITE[t.kind])) && (
          <div className={s.also}>
            {t.also.length > 0 && <small>{TRAIL_T.next[l]}</small>}
            {t.also.map((a) => (
              <button key={a} onClick={() => onArea(a)}>
                {nameOf(a, l)} ›
              </button>
            ))}
            {t.kind !== "path" && SITE[t.kind] && (
              <a href={SITE[t.kind]} target="_blank" rel="noopener noreferrer">
                {TRAIL_T.site[l]} ↗
              </a>
            )}
          </div>
        )}
      </li>
    );
  };
  return (
    <section className={`${q.hud} ${s.panel}`} aria-label={TRAIL_T.chip[l]}>
      <header>
        <b>🥾 {TRAIL_T.chip[l]}</b>
        {pick && <button onClick={() => onPick(null)}>{TRAIL_T.all[l]}</button>}
        <button className={s.x} onClick={onClose} aria-label={TRAIL_T.close[l]}>
          ✕
        </button>
      </header>
      <div className={s.body}>
        {routes.length > 0 && (
          <>
            <h5>{TRAIL_T.walks[l]}</h5>
            <ul>{routes.map(row)}</ul>
          </>
        )}
        {hikes.length > 0 && (
          <>
            <h5>{TRAIL_T.hikes[l]}</h5>
            <ul>{hikes.map(row)}</ul>
          </>
        )}
        {peaks.length > 0 && (
          <>
            <h5>{TRAIL_T.peaks[l]}</h5>
            <div className={s.peaks}>
              {peaks.map((p) => (
                <button key={`${p.lat},${p.lon}`} onClick={() => onPeak(p.lat, p.lon)}>
                  ▲ {p.n[l]} {p.m ? <small>{p.m}m</small> : null}
                </button>
              ))}
            </div>
          </>
        )}
        {seoul.length > 0 && (
          <>
            <button className={s.more} aria-expanded={more} onClick={() => setMore(!more)}>
              {TRAIL_T.seoul[l]} <span aria-hidden>{more ? "▴" : "▾"}</span>
            </button>
            {more && (
              <ul>
                {seoul.map((c) => (
                  <li key={c.id}>
                    <div className={s.course}>
                      <b>{c.n[l]}</b>
                      {c.areas.map((a) => (
                        <button key={a} disabled={a === area} onClick={() => onArea(a)}>
                          {nameOf(a, l)} {a === area ? "" : "›"}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <p className={s.note}>{TRAIL_T.note[l]}</p>
      </div>
    </section>
  );
}
