"use client";
/** 하루 추천: 지역에 들어오면 뜨는 말풍선(PlanBubble)과 '🧭 하루 추천' 목록(PlanPanel). 문장·순서는 lib/dayPlans.ts에 미리 써 둔 것 */
import { useEffect, useRef, useState } from "react";
import { getArea } from "@/lib/areas";
import type { DayPlan, PlanStep } from "@/lib/dayPlans";
import type { Locale } from "@/lib/i18n";
import q from "./QuestMap.module.css";
import s from "./DayPlan.module.css";

export type PlanLib = typeof import("@/lib/dayPlans");

const T = {
  title: { ko: "하루 추천", en: "Day plans", zh: "一日推荐", ja: "おすすめコース" },
  head: { ko: (a: string) => `${a} 하루 추천`, en: (a: string) => `Day plans: ${a}`, zh: (a: string) => `${a}一日推荐`, ja: (a: string) => `${a}のおすすめコース` },
  bub: { ko: (a: string) => `${a}, 이렇게 둘러보면 어때요?`, en: (a: string) => `A plan for ${a}`, zh: (a: string) => `${a}这样玩怎么样？`, ja: (a: string) => `${a}、こんな回り方はいかが？` },
  sub: { ko: "지금 시간·날씨에 맞는 것부터 보여 드려요.", en: "Sorted by what suits the time and weather right now.", zh: "按现在的时间和天气，把合适的排在前面。", ja: "今の時間と天気に合うものから順に並べています。" },
  draw: { ko: "지도에 그리기", en: "Draw on map", zh: "画在地图上", ja: "地図に描く" },
  next: { ko: "다른 추천", en: "Another idea", zh: "换一个", ja: "ほかの案" },
  all: { ko: (n: number) => `모두 보기 ${n}`, en: (n: number) => `See all ${n}`, zh: (n: number) => `全部${n}个`, ja: (n: number) => `すべて見る ${n}` },
  steps: { ko: "순서 보기", en: "Show stops", zh: "查看顺序", ja: "順番を見る" },
  fold: { ko: "접기", en: "Hide stops", zh: "收起", ja: "たたむ" },
  hours: { ko: (h: string) => `약 ${h}시간`, en: (h: string) => `about ${h} hr`, zh: (h: string) => `约${h}小时`, ja: (h: string) => `約${h}時間` },
  walk: { ko: (k: string) => `걷기 ${k}km`, en: (k: string) => `${k} km on foot`, zh: (k: string) => `步行${k}公里`, ja: (k: string) => `徒歩${k}km` },
  ride: { ko: "차·대중교통 이동 있음", en: "includes a ride", zh: "中途需乘车", ja: "途中で乗り物あり" },
  legW: { ko: (n: number) => `걸어서 ${n}분`, en: (n: number) => `${n} min walk`, zh: (n: number) => `步行${n}分钟`, ja: (n: number) => `徒歩${n}分` },
  legT: { ko: (n: number) => `산길로 ${n}분쯤`, en: (n: number) => `about ${n} min on the trail`, zh: (n: number) => `山路约${n}分钟`, ja: (n: number) => `山道で約${n}分` },
  legR: { ko: (n: number) => `차·대중교통 ${n}분쯤`, en: (n: number) => `about ${n} min by bus, subway or taxi`, zh: (n: number) => `乘车约${n}分钟`, ja: (n: number) => `バス・地下鉄・タクシーで約${n}分` },
  other: { ko: (a: string) => `${a} 지도로`, en: (a: string) => `Open ${a}`, zh: (a: string) => `打开${a}地图`, ja: (a: string) => `${a}の地図へ` },
  eat: { ko: "근처 맛집", en: "Eat nearby", zh: "附近美食", ja: "近くの店" },
  shut: { ko: (n: string, d: string) => `${n}: ${d}요일에는 보통 쉬어요`, en: (n: string, d: string) => `${n} is usually closed on ${d}`, zh: (n: string, d: string) => `${n}：通常${d}休息`, ja: (n: string, d: string) => `${n}：${d}は休みのことが多いです` },
  mon: { ko: (a: number, b: number) => `${a}~${b}월에 어울려요`, en: (a: number, b: number) => `Best from ${MON[a - 1]} to ${MON[b - 1]}`, zh: (a: number, b: number) => `适合${a}~${b}月`, ja: (a: number, b: number) => `${a}〜${b}月向き` },
  note: { ko: "시간은 어림이에요. 여는 시간과 쉬는 날은 가기 전에 한 번 더 확인해 주세요.", en: "Times are estimates. Please check opening hours and closing days before you go.", zh: "时间仅供参考，出发前请再确认营业时间和休息日。", ja: "時間は目安です。営業時間と定休日は、お出かけ前にご確認ください。" },
  close: { ko: "닫기", en: "Close", zh: "关闭", ja: "閉じる" },
};
/** 지역 이름의 첫머리만: '경복궁·북촌·인사동' → '경복궁' */
const nameOf = (id: string, l: Locale) => getArea(id).name[l].split(/\s*[·・]\s*/)[0];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY: Record<Locale, string[]> = {
  ko: ["일", "월", "화", "수", "목", "금", "토"],
  en: ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"],
  zh: ["周日", "周一", "周二", "周三", "周四", "周五", "周六"],
  ja: ["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"],
};
/** 한국 날짜(YYYY-MM-DD)의 요일 */
const dowOf = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();

function Meta({ lib, plan, l }: { lib: PlanLib; plan: DayPlan; l: Locale }) {
  const st = lib.planStats(plan);
  return (
    <small className={s.meta}>
      ⏱ {T.hours[l](String(st.minutes / 60))}
      {st.walk > 0 && ` · 🚶 ${T.walk[l]((st.walk / 1000).toFixed(1))}`}
      {st.ride && ` · 🚇 ${T.ride[l]}`}
    </small>
  );
}
function Warn({ lib, plan, today, l }: { lib: PlanLib; plan: DayPlan; today: string; l: Locale }) {
  const dow = dowOf(today), shut = lib.closedToday(plan, dow), off = !lib.inSeason(plan, Number(today.slice(5, 7)));
  if (!shut && !off) return null;
  return (
    <small className={s.warn}>
      {shut && <span>⚠️ {T.shut[l](shut.name[l], DAY[l][dow])}</span>}
      {off && plan.months && <span>🗓️ {T.mon[l](plan.months[0], plan.months[1])}</span>}
    </small>
  );
}

/** 지역에 들어오면 한 번 뜨는 말풍선. 만지지 않으면 20초 뒤 접힘 */
export function PlanBubble({ lib, plans, area, today, locale: l, onDraw, onAll, onClose }: { lib: PlanLib; plans: DayPlan[]; area: string; today: string; locale: Locale; onDraw: (p: DayPlan) => void; onAll: () => void; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const fn = useRef(onClose);
  useEffect(() => {
    fn.current = onClose;
  });
  useEffect(() => {
    if (hold) return;
    const h = window.setTimeout(() => fn.current(), 20000);
    return () => window.clearTimeout(h);
  }, [hold, i]);
  const p = plans[i % plans.length];
  if (!p) return null;
  return (
    <section className={`${q.hud} ${s.bub}`} aria-label={T.title[l]} onPointerEnter={() => setHold(true)} onPointerDown={() => setHold(true)} onFocusCapture={() => setHold(true)}>
      <header>
        <b>🧭 {T.bub[l](nameOf(area, l))}</b>
        <button className={s.x} onClick={onClose} aria-label={T.close[l]}>
          ✕
        </button>
      </header>
      <span className={s.theme}>
        {lib.THEME[p.theme].icon} {lib.THEME[p.theme].name[l]}
      </span>
      <p className={s.say} aria-live="polite">
        {lib.planSay(p, l)}
      </p>
      <Meta lib={lib} plan={p} l={l} />
      <Warn lib={lib} plan={p} today={today} l={l} />
      <div className={s.acts}>
        <button className={s.main} onClick={() => onDraw(p)}>
          🗺️ {T.draw[l]}
        </button>
        {plans.length > 1 && (
          <button onClick={() => (setHold(true), setI(i + 1))}>
            ↻ {T.next[l]}
          </button>
        )}
        <button onClick={onAll}>{T.all[l](plans.length)}</button>
      </div>
    </section>
  );
}

export interface PlanFood {
  id: string;
  name: string;
  icon: string;
}
/** 이 지역 하루 추천 모두: 문장 + 순서(할 일·이동·근처 맛집) */
export function PlanPanel({
  lib,
  plans,
  area,
  today,
  locale: l,
  food,
  onDraw,
  onStep,
  onFood,
  onClose,
}: {
  lib: PlanLib;
  plans: DayPlan[];
  area: string;
  today: string;
  locale: Locale;
  /** 점심·저녁 자리 근처 맛집 (우리 지도 핀) */
  food: (at: PlanStep) => PlanFood[];
  onDraw: (p: DayPlan) => void;
  onStep: (s: PlanStep) => void;
  onFood: (id: string) => void;
  onClose: () => void;
}) {
  const [open, setOpen] = useState<string | null>(plans[0]?.id ?? null);
  return (
    <section className={`${q.hud} ${q.dex} ${s.panel}`}>
      <button className={q.x} onClick={onClose} aria-label={T.close[l]}>
        ✕
      </button>
      <h4>
        🧭 {T.head[l](nameOf(area, l))}
      </h4>
      <p className={s.sub}>{T.sub[l]}</p>
      <ul className={s.list}>
        {plans.map((p) => {
          const on = open === p.id, legs = on ? lib.planLegs(p) : [];
          return (
            <li key={p.id} className={on ? s.on : ""}>
              <span className={s.theme}>
                {lib.THEME[p.theme].icon} {lib.THEME[p.theme].name[l]}
              </span>
              <p className={s.say}>{lib.planSay(p, l)}</p>
              <Meta lib={lib} plan={p} l={l} />
              <Warn lib={lib} plan={p} today={today} l={l} />
              {on && (
                <ol className={s.steps}>
                  {p.steps.map((x, i) => {
                    const eat = x.inside && x.roles.some((r) => r === "l" || r === "d") ? food(x) : [];
                    return (
                      <li key={`${x.id}-${i}`}>
                        {i > 0 && (
                          <small className={s.leg}>
                            {legs[i - 1].trail ? "🥾" : legs[i - 1].walk ? "🚶" : "🚇"} {(legs[i - 1].trail ? T.legT : legs[i - 1].walk ? T.legW : T.legR)[l](legs[i - 1].min)}
                          </small>
                        )}
                        <button className={s.step} onClick={() => onStep(x)}>
                          <em>{i + 1}</em>
                          <b>{x.name[l]}</b>
                          <span>
                            {x.roles.map((r) => `${lib.ROLE[r].i} ${lib.ROLE[r].tag[l]}`).join(" · ")}
                            {!x.inside && x.area && <i>{T.other[l](nameOf(x.area, l))} ›</i>}
                          </span>
                        </button>
                        {eat.length > 0 && (
                          <div className={s.eat}>
                            <small>{T.eat[l]}</small>
                            {eat.map((f) => (
                              <button key={f.id} onClick={() => onFood(f.id)}>
                                {f.icon} {f.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
              <div className={s.acts}>
                <button className={s.main} onClick={() => onDraw(p)}>
                  🗺️ {T.draw[l]}
                </button>
                <button aria-expanded={on} onClick={() => setOpen(on ? null : p.id)}>
                  {on ? T.fold[l] : T.steps[l]} <span aria-hidden>{on ? "▴" : "▾"}</span>
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <small className={q.src}>{T.note[l]}</small>
    </section>
  );
}
