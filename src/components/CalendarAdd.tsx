"use client";
// 📅 코스·행사 "내 캘린더에 추가" (리포트 '출시 전 추가 기능' 2순위, 캘린더 연동의 가벼운 판)
// 로그인·구글 검증 없이: .ics 파일(휴대폰 캘린더) 또는 Google 캘린더 추가 링크. 앱에서는 기기 일정 추가 화면(플러그인이 있을 때).
// 코스: 날짜·출발 시각을 고르면 장소마다 머무는 시간 + 걷는 시간으로 시각표를 만들어
//   .ics = 장소마다 일정 하나씩, Google·기기 = 코스 전체 한 일정(메모에 시각표)
// 행사: 갈 날짜(행사 기간 안)를 골라 종일 일정 하나
// 문구는 이 파일 안에서 4개 언어로 (i18n.ts를 건드리지 않음)
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { addNative, googleCalUrl, kst, kstHM, nativeCalendar, openExternal, openIcs, isNativeApp, type CalEvent } from "@/lib/calendar";
import type { CourseStop } from "@/lib/courses";
import { eventPlace, eventTitle, todayKST, type CultureEvent } from "@/lib/events";
import type { Locale } from "@/lib/i18n";
import c from "./CalendarAdd.module.css";

const T: Record<
  Locale,
  { btn: string; title: string; date: string; time: string; ics: string; icsNote: string; google: string; device: string; plan: string; one: string; tip: string; app: string; walk: string }
> = {
  ko: { btn: "내 캘린더에 추가", title: "캘린더에 추가", date: "날짜", time: "출발 시각", ics: "휴대폰 캘린더 (.ics)", icsNote: "장소마다 일정이 하나씩 들어가요", google: "Google 캘린더", device: "기기 캘린더에 추가", plan: "예상 시각표", one: "Google 캘린더는 코스 전체를 일정 하나로 넣고, 시각표는 메모에 적어요", tip: "시각은 걷는 시간을 어림한 값이에요", app: "마이투어맵", walk: "걷기" },
  en: { btn: "Add to my calendar", title: "Add to calendar", date: "Date", time: "Start time", ics: "Phone calendar (.ics)", icsNote: "Adds one event per stop", google: "Google Calendar", device: "Add to device calendar", plan: "Estimated schedule", one: "Google Calendar gets the whole course as one event, with the schedule in its notes", tip: "Times include estimated walking", app: "Live Tourist Map", walk: "walk" },
  zh: { btn: "加入我的日历", title: "加入日历", date: "日期", time: "出发时间", ics: "手机日历 (.ics)", icsNote: "每个地点各加一个日程", google: "Google 日历", device: "加入手机日历", plan: "预计时间表", one: "Google 日历会把整条路线作为一个日程，时间表写在备注里", tip: "时间含估算的步行时间", app: "Live Tourist Map", walk: "步行" },
  ja: { btn: "カレンダーに追加", title: "カレンダーに追加", date: "日付", time: "出発時刻", ics: "スマホのカレンダー (.ics)", icsNote: "スポットごとに予定を1件ずつ追加します", google: "Google カレンダー", device: "端末のカレンダーに追加", plan: "予定表（目安）", one: "Google カレンダーにはコース全体を1件で入れ、時刻表はメモに書きます", tip: "時刻は徒歩時間の目安を含みます", app: "Live Tourist Map", walk: "徒歩" },
};

const pickName = (n: Partial<Record<Locale, string>>, l: Locale) => n[l] || n.en || n.ko || n.ja || n.zh || "";
const distM = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);
/** 걷는 시간(분): 직선 × 1.3 ÷ 분당 67m, 5분 단위 (courses.ts courseStats와 같은 어림) */
const walkMin = (a: CourseStop, b: CourseStop) => Math.max(5, Math.round((distM(a, b) * 1.3) / 67 / 5) * 5);

/** 코스 시각표: 장소마다 도착·떠나는 시각 */
export function courseSchedule(stops: CourseStop[], date: string, start: string) {
  let t = kst(date, start);
  return stops.map((s, i) => {
    if (i > 0) t += walkMin(stops[i - 1], s) * 60e3;
    const from = t;
    t += s.stay * 60e3;
    return { s, from, to: t };
  });
}

type Props =
  | { kind: "course"; locale: Locale; name: string; emoji?: string; tip?: string; stops: CourseStop[]; id: string; className?: string; label?: string }
  | { kind: "event"; locale: Locale; e: CultureEvent; className?: string; label?: string };

export default function CalendarAdd(props: Props) {
  const { locale } = props;
  const t = T[locale] ?? T.ko;
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={props.className ?? c.btn}
        aria-haspopup="dialog"
        onPointerDown={(ev) => ev.stopPropagation()}
        onClick={(ev) => {
          ev.stopPropagation();
          setOpen(true);
        }}
      >
        {props.label ?? `📅 ${t.btn}`}
      </button>
      {open && <CalendarSheet {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

function CalendarSheet(props: Props & { onClose: () => void }) {
  const { locale, onClose } = props;
  const t = T[locale] ?? T.ko;
  const [today] = useState(todayKST);
  const isEvent = props.kind === "event";
  const ev = isEvent ? props.e : null;
  // 행사: 오늘과 시작일 중 늦은 날 (기간 안), 코스: 내일
  const [date, setDate] = useState(() => (ev ? (ev.s > today ? ev.s : today) : new Date(Date.parse(`${today}T00:00:00Z`) + 864e5).toISOString().slice(0, 10)));
  const [start, setStart] = useState("10:00");
  const [native] = useState(nativeCalendar);
  const [inApp] = useState(isNativeApp);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const plan = useMemo(() => (props.kind === "course" && date && start ? courseSchedule(props.stops, date, start) : []), [props, date, start]);

  // 넣을 일정들
  const { title, perStop, whole, file } = useMemo(() => {
    if (props.kind === "event") {
      const e = props.e;
      const name = eventTitle(e, locale);
      const place = eventPlace(e, locale);
      const one: CalEvent = { title: `🎤 ${name}`, start: date, end: date, location: place, details: `${t.app}`, url: e.url };
      return { title: name, perStop: [one], whole: one, file: `event-${e.id}` };
    }
    const cname = `${props.emoji ?? "🚶"} ${props.name}`;
    const list = plan.map(({ s, from, to }, i): CalEvent => ({
      title: `${cname} ${i + 1}/${plan.length} · ${pickName(s.name, locale)}`,
      start: from,
      end: to,
      location: s.name.ko || pickName(s.name, locale),
      details: [i === 0 && props.tip ? props.tip : "", t.app].filter(Boolean).join("\n"),
    }));
    const lines = plan.map(({ s, from }, i) => `${kstHM(from)} ${i + 1}. ${pickName(s.name, locale)}${s.name.ko && locale !== "ko" ? ` (${s.name.ko})` : ""}`);
    const whole: CalEvent = {
      title: cname,
      start: plan[0]?.from ?? kst(date, start),
      end: plan[plan.length - 1]?.to ?? kst(date, start) + 3600e3,
      location: plan[0] ? plan[0].s.name.ko || pickName(plan[0].s.name, locale) : undefined,
      details: [lines.join("\n"), props.tip, `${t.tip}. ${t.app}`].filter(Boolean).join("\n\n"),
    };
    return { title: props.name, perStop: list, whole, file: `course-${props.id}` };
  }, [props, plan, date, start, locale, t]);

  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  const ready = !!date && (isEvent || !!start);
  return createPortal(
    <div className={c.backdrop} onClick={onClose} onPointerDown={stop} onPointerUp={stop}>
      <div className={c.sheet} role="dialog" aria-label={`${title} · ${t.title}`} onClick={stop}>
        <div className={c.head}>
          <b>📅 {title}</b>
          <button className={c.close} onClick={onClose} aria-label="close">
            ✕
          </button>
        </div>
        <div className={c.pick}>
          <label>
            <span>{t.date}</span>
            <input type="date" value={date} min={ev ? (ev.s > today ? ev.s : today) : today} max={ev?.e} onChange={(e) => setDate(e.target.value)} />
          </label>
          {!isEvent && (
            <label>
              <span>{t.time}</span>
              <input type="time" value={start} step={900} onChange={(e) => setStart(e.target.value)} />
            </label>
          )}
        </div>
        {plan.length > 0 && (
          <div className={c.plan}>
            <h5>{t.plan}</h5>
            <ol>
              {plan.map(({ s, from, to }) => (
                <li key={s.id}>
                  <time>
                    {kstHM(from)}–{kstHM(to)}
                  </time>
                  <span>{pickName(s.name, locale)}</span>
                </li>
              ))}
            </ol>
            <small>ⓘ {t.tip}</small>
          </div>
        )}
        <div className={c.apps}>
          {native && (
            <button className={c.device} disabled={!ready} onClick={() => void addNative(native, whole).then(onClose, () => {})}>
              📱 {t.device}
            </button>
          )}
          {!inApp && (
            <button className={c.ics} disabled={!ready} onClick={() => openIcs(perStop, file)}>
              📱 {t.ics}
            </button>
          )}
          <button className={c.google} disabled={!ready} onClick={() => openExternal(googleCalUrl(whole))}>
            <span className={c.logoG}>G</span>
            {t.google}
          </button>
        </div>
        {!isEvent && <small className={c.note}>ⓘ {inApp ? t.one : `${t.icsNote}. ${t.one}`}</small>}
      </div>
    </div>,
    document.body,
  );
}
