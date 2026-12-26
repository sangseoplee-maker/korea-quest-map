"use client";
// 내 정보 › 🧳 내 여행 일정: 날짜·도시·묵는 곳·관심사 입력 → 날마다 갈 곳 추천 → 누르면 지도에서 그 장소·행사·동선
// 저장·추천 규칙은 src/lib/trip.ts. 지도로 가는 일은 QuestMap이 넘겨준 콜백이 함.
// '내 캘린더에 추가'는 코스·행사 캘린더 버튼(.ics)이 들어오면 calendarSlot 자리에 그대로 붙임.
import { useMemo, useState, type ReactNode } from "react";
import { AREAS } from "@/lib/areas";
import { CITIES, cityOf } from "@/lib/cities";
import { eventTitle, period, todayKST, type CultureEvent } from "@/lib/events";
import type { DictKey, Locale } from "@/lib/i18n";
import { CAT_ICON, type Category, type Place } from "@/lib/places";
import { addDays, daysBetween, loadTrip, MAX_DAYS, planTrip, saveTrip, type CityId, type Trip, type TripDay } from "@/lib/trip";
import { ytUrl, type YtSpot } from "@/lib/youtubers";
import { Ico } from "./Ico";
import s from "./QuestMap.module.css";
import tp from "./TripPlan.module.css";

const LIKES: Category[] = ["culture", "food", "cafe", "shop", "show", "nature", "view", "hiking", "fun"];

type Tx = {
  h: string; add: string; edit: string; del: string; delQ: string; save: string; cancel: string;
  city: string; from: string; to: string; stay: string; stayAny: string; likes: string; likesTip: string;
  nights: (n: number) => string; dday: (n: number) => string; onDay: (n: number) => string; done: string;
  day: (n: number) => string; route: string; course: string; events: string; tripEvents: string; food: string;
  closed: (names: string, day: string) => string; badDate: string; cut: (n: number) => string; site: string; video: string;
  local: string; note: string;
};
const TX: Record<Locale, Tx> = {
  ko: {
    h: "내 여행 일정", add: "＋ 여행 일정 넣기", edit: "고치기", del: "지우기", delQ: "여행 일정을 지울까요?", save: "저장하고 추천 보기", cancel: "취소",
    city: "어디로 가요? (여러 곳이면 가는 순서대로)", from: "가는 날", to: "오는 날", stay: "묵는 곳", stayAny: "아직 몰라요", likes: "관심 있는 것", likesTip: "고른 것을 먼저 추천해요",
    nights: (n) => (n ? `${n}박 ${n + 1}일` : "당일"), dday: (n) => `여행까지 D-${n}`, onDay: (n) => `여행 ${n}일차`, done: "다녀온 여행",
    day: (n) => `${n}일차`, route: "🗺️ 이날 동선 지도에서 보기", course: "추천 코스", events: "이날 행사", tripEvents: "여행 중 열리는 공연·축제", food: "유튜버 맛집",
    closed: (names, day) => `${names}은(는) ${day}요일 휴무라 뺐어요`, badDate: "오는 날이 가는 날보다 빨라요", cut: (n) => `${n}일까지만 추천해요`, site: "행사 안내", video: "영상",
    local: "이 기기에만 저장돼요", note: "장소를 누르면 지도에서 그 장소 카드가 열려요.",
  },
  en: {
    h: "My trip", add: "+ Add my trip dates", edit: "Edit", del: "Delete", delQ: "Delete your trip plan?", save: "Save & see picks", cancel: "Cancel",
    city: "Where to? (in travel order)", from: "From", to: "To", stay: "Staying in", stayAny: "Not sure yet", likes: "Interests", likesTip: "We suggest these first",
    nights: (n) => (n ? `${n} night${n > 1 ? "s" : ""}, ${n + 1} days` : "Day trip"), dday: (n) => `D-${n} to your trip`, onDay: (n) => `Trip day ${n}`, done: "Past trip",
    day: (n) => `Day ${n}`, route: "🗺️ Show this day's route", course: "Suggested route", events: "Events this day", tripEvents: "Shows & festivals during your trip", food: "YouTuber pick",
    closed: (names, day) => `${names}: closed on ${day}, left out`, badDate: "The end date is before the start date", cut: (n) => `Picks cover the first ${n} days`, site: "Event page", video: "Video",
    local: "Saved on this device only", note: "Tap a place to open it on the map.",
  },
  zh: {
    h: "我的行程", add: "+ 添加旅行日期", edit: "修改", del: "删除", delQ: "删除旅行行程吗？", save: "保存并查看推荐", cancel: "取消",
    city: "去哪里？（多个按顺序）", from: "出发", to: "返回", stay: "住宿地区", stayAny: "还没定", likes: "兴趣", likesTip: "优先推荐所选内容",
    nights: (n) => (n ? `${n}晚${n + 1}天` : "一日游"), dday: (n) => `距出发 D-${n}`, onDay: (n) => `旅行第${n}天`, done: "已结束的旅行",
    day: (n) => `第${n}天`, route: "🗺️ 在地图上看当天路线", course: "推荐路线", events: "当天活动", tripEvents: "旅行期间的演出·庆典", food: "博主美食",
    closed: (names, day) => `${names}：周${day}休息，已排除`, badDate: "返回日期早于出发日期", cut: (n) => `只推荐前${n}天`, site: "活动页面", video: "视频",
    local: "只保存在本设备", note: "点地点即可在地图上打开。",
  },
  ja: {
    h: "旅行の予定", add: "＋ 旅行の日程を入れる", edit: "編集", del: "削除", delQ: "旅行の予定を削除しますか？", save: "保存しておすすめを見る", cancel: "キャンセル",
    city: "行き先（複数なら行く順に）", from: "出発日", to: "帰る日", stay: "泊まる所", stayAny: "まだ未定", likes: "興味", likesTip: "選んだものを先におすすめ",
    nights: (n) => (n ? `${n}泊${n + 1}日` : "日帰り"), dday: (n) => `旅行まで D-${n}`, onDay: (n) => `旅行${n}日目`, done: "終わった旅行",
    day: (n) => `${n}日目`, route: "🗺️ この日のルートを地図で", course: "おすすめコース", events: "この日のイベント", tripEvents: "旅行中の公演・祭り", food: "YouTuberのお店",
    closed: (names, day) => `${names}は${day}曜休みのため外しました`, badDate: "帰る日が出発日より前です", cut: (n) => `最初の${n}日分をおすすめ`, site: "イベント案内", video: "動画",
    local: "この端末にだけ保存", note: "場所をタップすると地図で開きます。",
  },
};

/** 12/24 (목) */
function md(d: string, l: Locale, withDow = true) {
  try {
    const dt = new Date(`${d}T00:00:00Z`);
    const m = `${dt.getUTCMonth() + 1}/${dt.getUTCDate()}`;
    return withDow ? `${m} (${dt.toLocaleDateString(l, { weekday: "short", timeZone: "UTC" })})` : m;
  } catch {
    return d;
  }
}
const dowName = (d: string, l: Locale) => {
  try {
    return new Date(`${d}T00:00:00Z`).toLocaleDateString(l, { weekday: l === "en" ? "long" : "narrow", timeZone: "UTC" });
  } catch {
    return "";
  }
};

export default function TripPlan({
  locale, t, events, yts, defaultLikes, onPlace, onEvent, onYt, onDay, calendarSlot, bare,
}: {
  locale: Locale;
  t: (k: DictKey) => string;
  events: CultureEvent[];
  yts: YtSpot[];
  defaultLikes?: string[]; // 계정 관심사 (처음 넣을 때 미리 골라 둠)
  onPlace: (p: Place) => void;
  onEvent: (e: CultureEvent) => void;
  onYt: (v: YtSpot) => void;
  onDay: (d: TripDay, title: string) => void;
  /** 나중에: 여행 일정을 내 캘린더에 넣는 버튼 (.ics) */
  calendarSlot?: (trip: Trip) => ReactNode;
  /** 새 내 정보 탭: 제목·테두리는 바깥 창이 그림 */
  bare?: boolean;
}) {
  const T = TX[locale], box = bare ? `${tp.box} ${tp.bare}` : tp.box;
  const [today] = useState(todayKST);
  const [trip, setTrip] = useState<Trip | null>(() => (typeof window === "undefined" ? null : loadTrip()));
  const [form, setForm] = useState<Trip | null>(null);
  const [open, setOpen] = useState<number | null>(null); // 펼친 날 (null = 자동)

  const plan = useMemo(() => (trip ? planTrip(trip, events, yts) : null), [trip, events, yts]);
  const areaName = (id: string) => AREAS.find((a) => a.id === id)?.name[locale] ?? id;
  const cityName = (c: CityId) => CITIES.find((x) => x.id === c)?.name[locale] ?? c;

  const startForm = () => {
    const likes = (defaultLikes ?? []).filter((x): x is Category => (LIKES as string[]).includes(x));
    setForm(trip ? { ...trip } : { cities: ["seoul"], start: addDays(today, 7), end: addDays(today, 9), likes });
  };

  if (form) {
    const bad = daysBetween(form.start, form.end) < 0;
    const stays = AREAS.filter((a) => form.cities.includes(cityOf(a)));
    const set = (p: Partial<Trip>) => setForm({ ...form, ...p });
    return (
      <div className={box}>
        {!bare && <h5>🧳 {T.h}</h5>}
        <div className={tp.field}>
          <span>{T.city}</span>
          <div className={s.avChips} style={{ flexWrap: "wrap" }}>
            {CITIES.map((c) => {
              const i = form.cities.indexOf(c.id);
              return (
                <button
                  key={c.id}
                  className={i >= 0 ? s.on : ""}
                  aria-pressed={i >= 0}
                  onClick={() => {
                    const cities = i >= 0 ? form.cities.filter((x) => x !== c.id) : [...form.cities, c.id];
                    const st = form.stay && cities.includes(cityOf(AREAS.find((a) => a.id === form.stay))) ? form.stay : undefined;
                    set({ cities, stay: st });
                  }}
                >
                  {i >= 0 && form.cities.length > 1 ? `${i + 1}. ` : ""}
                  {c.name[locale]}
                </button>
              );
            })}
          </div>
        </div>
        <div className={tp.dates}>
          <label className={tp.field}>
            <span>{T.from}</span>
            <input type="date" value={form.start} onChange={(e) => e.target.value && set({ start: e.target.value, end: daysBetween(e.target.value, form.end) < 0 ? e.target.value : form.end })} />
          </label>
          <label className={tp.field}>
            <span>{T.to}</span>
            <input type="date" value={form.end} min={form.start} onChange={(e) => e.target.value && set({ end: e.target.value })} />
          </label>
        </div>
        {bad && <p className={tp.warn}>{T.badDate}</p>}
        <label className={tp.field}>
          <span>{T.stay}</span>
          <select value={form.stay ?? ""} onChange={(e) => set({ stay: e.target.value || undefined })}>
            <option value="">{T.stayAny}</option>
            {form.cities.map((c) => (
              <optgroup key={c} label={cityName(c)}>
                {stays
                  .filter((a) => cityOf(a) === c)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name[locale]}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className={tp.field}>
          <span>
            {T.likes} <small>· {T.likesTip}</small>
          </span>
          <div className={s.avChips} style={{ flexWrap: "wrap" }}>
            {LIKES.map((c) => {
              const on = form.likes.includes(c);
              return (
                <button key={c} className={on ? s.on : ""} aria-pressed={on} onClick={() => set({ likes: on ? form.likes.filter((x) => x !== c) : [...form.likes, c] })}>
                  <Ico i={CAT_ICON[c]} /> {t(c as DictKey)}
                </button>
              );
            })}
          </div>
        </div>
        <div className={s.actions}>
          <button className={s.alt} onClick={() => setForm(null)}>
            {T.cancel}
          </button>
          <button
            className={s.primary}
            disabled={bad || !form.cities.length}
            onClick={() => {
              saveTrip(form);
              setTrip(form);
              setForm(null);
              setOpen(null);
            }}
          >
            {T.save}
          </button>
        </div>
        <p className={tp.fine}>{T.local}</p>
      </div>
    );
  }

  if (!trip || !plan) {
    return (
      <div className={box}>
        {!bare && <h5>🧳 {T.h}</h5>}
        <button className={tp.addBtn} onClick={startForm}>
          {T.add}
        </button>
      </div>
    );
  }

  const nights = Math.max(0, daysBetween(trip.start, trip.end));
  const toGo = daysBetween(today, trip.start);
  const dayNow = daysBetween(trip.start, today) + 1; // 여행 중이면 몇 일차
  const status = toGo > 0 ? T.dday(toGo) : trip.end >= today ? T.onDay(dayNow) : T.done;
  const auto = toGo <= 0 && trip.end >= today ? dayNow : 1;
  const shown = open ?? auto;

  return (
    <div className={box}>
      <h5>
        {!bare && `🧳 ${T.h} `}
        <small className={tp.badge}>{status}</small>
      </h5>
      <p className={tp.sum}>
        <b>{trip.cities.map(cityName).join(" → ")}</b> · {md(trip.start, locale)} – {md(trip.end, locale)} · {T.nights(nights)}
        {trip.stay ? ` · 🏨 ${areaName(trip.stay)}` : ""}
      </p>
      <div className={tp.tools}>
        <button onClick={startForm}>✏️ {T.edit}</button>
        <button
          onClick={() => {
            if (!window.confirm(T.delQ)) return;
            saveTrip(null);
            setTrip(null);
          }}
        >
          🗑️ {T.del}
        </button>
        {calendarSlot?.(trip)}
      </div>
      <p className={tp.fine}>{T.note}</p>
      {plan.cut && <p className={tp.fine}>{T.cut(MAX_DAYS)}</p>}

      <ol className={tp.days}>
        {plan.days.map((d) => {
          const isOpen = shown === d.n;
          const isToday = d.date === today;
          const closedNames = d.closed.map((p) => p.name[locale]).join(", ");
          return (
            <li key={d.date} className={isToday ? tp.today : ""}>
              <button className={tp.dayHead} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? 0 : d.n)}>
                <b>{T.day(d.n)}</b>
                <span>{md(d.date, locale)}</span>
                <em>{areaName(d.area)}</em>
                <i aria-hidden>{isOpen ? "▾" : "▸"}</i>
              </button>
              {isOpen && (
                <div className={tp.dayBody}>
                  <ul className={tp.list}>
                    {d.places.map((p) => (
                      <li key={p.id}>
                        <button onClick={() => onPlace(p)}>
                          <span className={tp.ico} aria-hidden>
                            <Ico i={CAT_ICON[p.cat]} />
                          </span>
                          <span className={tp.txt}>
                            <b>
                              {p.tier === 1 ? "⭐ " : ""}
                              {p.name[locale]}
                            </b>
                            <small>{p.desc[locale]}</small>
                          </span>
                          <i aria-hidden>›</i>
                        </button>
                      </li>
                    ))}
                    {d.food && (
                      <li>
                        <button onClick={() => onYt(d.food!)}>
                          <span className={tp.ico} aria-hidden>
                            📺
                          </span>
                          <span className={tp.txt}>
                            <b>{locale === "ko" ? d.food.n.ko : d.food.n.en || d.food.n.ko}</b>
                            <small>{T.food}</small>
                          </span>
                          <i aria-hidden>›</i>
                        </button>
                        {d.food.v[0] && (
                          <a className={tp.ext} href={ytUrl(d.food.v[0].id)} target="_blank" rel="noopener noreferrer">
                            ▶ {T.video}
                          </a>
                        )}
                      </li>
                    )}
                  </ul>
                  {d.places.length >= 2 && (
                    <button className={tp.route} onClick={() => onDay(d, `${T.day(d.n)} · ${areaName(d.area)}`)}>
                      {T.route}
                    </button>
                  )}
                  {d.course && (
                    <p className={tp.fine}>
                      {T.course}: {d.course.emoji} {d.course.name[locale]}
                    </p>
                  )}
                  {closedNames && <p className={tp.fine}>🚪 {T.closed(closedNames, dowName(d.date, locale))}</p>}
                  {d.events.length > 0 && (
                    <>
                      <h6>🎫 {T.events}</h6>
                      <EventList list={d.events} locale={locale} onEvent={onEvent} site={T.site} />
                    </>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {plan.events.length > 0 && (
        <>
          <h6>🎉 {T.tripEvents}</h6>
          <EventList list={plan.events} locale={locale} onEvent={onEvent} site={T.site} />
        </>
      )}
    </div>
  );
}

function EventList({ list, locale, onEvent, site }: { list: CultureEvent[]; locale: Locale; onEvent: (e: CultureEvent) => void; site: string }) {
  return (
    <ul className={tp.list}>
      {list.map((e) => (
        <li key={e.id}>
          <button onClick={() => onEvent(e)}>
            <span className={tp.ico} aria-hidden>
              {e.type === "festival" ? "🎉" : "🎫"}
            </span>
            <span className={tp.txt}>
              <b>{eventTitle(e, locale)}</b>
              <small>{period(e)}</small>
            </span>
            <i aria-hidden>›</i>
          </button>
          {e.url && /^https?:\/\//.test(e.url) && (
            <a className={tp.ext} href={e.url} target="_blank" rel="noopener noreferrer">
              ↗ {site}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
