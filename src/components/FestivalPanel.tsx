"use client";

import { getArea } from "@/lib/areas";
import { eventTitle, period } from "@/lib/events";
import { daysUntil, spotState, type FestSpot, type Festival } from "@/lib/festival";
import type { Locale } from "@/lib/i18n";
import s from "./QuestMap.module.css";

const TX: Record<Locale, { on: string; soon: (n: number) => string; done: string; go: string; here: string; site: string; spots: (n: number) => string; starts: (n: number) => string; close: string; src: string }> = {
  ko: { on: "진행 중", soon: (n) => (n <= 0 ? "오늘 시작" : `D-${n}`), done: "끝남", go: "지도에서 보기", here: "지금 보는 지역", site: "공식 누리집", spots: (n) => `오늘 ${n}곳에서 진행 중`, starts: (n) => `${n}일 뒤 시작`, close: "닫기", src: "일정: 서울시 발표 · 날씨·현장 사정으로 바뀔 수 있어요" },
  en: { on: "On now", soon: (n) => (n <= 0 ? "Starts today" : `in ${n}d`), done: "Ended", go: "Show on map", here: "This area", site: "Official site", spots: (n) => `On now at ${n} venues`, starts: (n) => `Starts in ${n} days`, close: "Close", src: "Schedule: Seoul Metropolitan Government · may change with weather" },
  zh: { on: "进行中", soon: (n) => (n <= 0 ? "今天开始" : `${n}天后`), done: "已结束", go: "在地图上看", here: "当前地区", site: "官方网站", spots: (n) => `今天${n}处进行中`, starts: (n) => `${n}天后开始`, close: "关闭", src: "日程：首尔市公布 · 可能因天气调整" },
  ja: { on: "開催中", soon: (n) => (n <= 0 ? "今日から" : `あと${n}日`), done: "終了", go: "地図で見る", here: "表示中のエリア", site: "公式サイト", spots: (n) => `今日${n}か所で開催中`, starts: (n) => `${n}日後に開始`, close: "閉じる", src: "日程：ソウル市発表・天候などで変更あり" },
};

/** 축제 패널: 행사장마다 오늘 하는 것 → 지도에서 보기 */
export default function FestivalPanel({ fest, today, locale, areaId, onGo, onClose }: { fest: Festival; today: string; locale: Locale; areaId: string; onGo: (sp: FestSpot) => void; onClose: () => void }) {
  const T = TX[locale];
  const rows = fest.spots
    .map((sp) => ({ sp, st: spotState(sp, today) }))
    .filter((r) => !r.st.done)
    .sort((a, b) => Number(b.st.on.length > 0) - Number(a.st.on.length > 0) || Number(b.sp.area === areaId) - Number(a.sp.area === areaId) || (a.st.next?.s ?? "").localeCompare(b.st.next?.s ?? ""));
  const onCount = rows.filter((r) => r.st.on.length).length;
  const startIn = daysUntil(fest.s, today);
  return (
    <section className={`${s.hud} ${s.dex} ${s.fest}`}>
      <button className={s.x} onClick={onClose} aria-label={T.close}>
        ✕
      </button>
      <h4>
        {fest.emoji} {fest.name[locale]}
      </h4>
      <p className={s.festSub}>
        <b>{startIn > 0 ? T.starts(startIn) : T.spots(onCount)}</b>
        <span>
          {period({ s: fest.s, e: fest.e } as never)} ·{" "}
          <a href={fest.url} target="_blank" rel="noopener noreferrer">
            {T.site} ↗
          </a>
        </span>
      </p>
      <ul className={s.festSpots}>
        {rows.map(({ sp, st }) => (
          <li key={sp.id} className={st.on.length ? s.festLive : ""}>
            <div className={s.festHead}>
              <span className={s.festIco} aria-hidden>
                {sp.icon}
              </span>
              <div>
                <b>{sp.name[locale]}</b>
                <small>
                  {getArea(sp.area).name[locale]}
                  {sp.area === areaId && <em> · {T.here}</em>}
                </small>
              </div>
              <button className={s.festGo} onClick={() => onGo(sp)}>
                {T.go} ›
              </button>
            </div>
            <ul>
              {st.evs
                .filter((e) => e.e >= today)
                .map((e) => {
                  const on = e.s <= today;
                  return (
                    <li key={e.id}>
                      <span className={on ? s.festOnTag : s.festSoonTag}>{on ? T.on : T.soon(daysUntil(e.s, today))}</span>
                      <span>{eventTitle(e, locale)}</span>
                      <small>{period(e)}</small>
                    </li>
                  );
                })}
            </ul>
          </li>
        ))}
      </ul>
      <small className={s.src}>{fest.src?.[locale] ?? T.src}</small>
    </section>
  );
}
