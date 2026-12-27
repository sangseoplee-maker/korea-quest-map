"use client";
// 내 여행: 준비 → 여행 중 → 돌아와서. 여행 날짜에 맞는 단계가 저절로 먼저 열리고, 다른 단계도 눌러 볼 수 있음.
// 날마다 갈 곳은 lib/trip.ts가 고름(이 기기에만 저장). 할 일 표시는 localStorage kqm-trip-check
import { useEffect, useMemo, useState } from "react";
import type { StampRow } from "../StampLog";
import type { BoardKey } from "@/lib/boards";
import { TONE } from "@/lib/boards";
import { CITIES } from "@/lib/cities";
import { todayKST, type CultureEvent } from "@/lib/events";
import { useLook } from "@/lib/look";
import { photoOf } from "@/lib/photos";
import type { Place } from "@/lib/places";
import type { TripStop } from "@/lib/protoData";
import { daysBetween, loadTrip, planTrip, TRIP_KEY, type Trip, type TripDay } from "@/lib/trip";
import type { YtSpot } from "@/lib/youtubers";
import { areaNameL, pickL } from "./appText";
import { useBt } from "./board/text";
import { useJt, type Phase } from "./journeyText";
import type { MeLink } from "./links";
import { OUT, play } from "./motion";
import { Photo } from "./Photo";
import { Seg } from "./Seg";
import { areaHead, useUi } from "./uiText";
import u from "./ui.module.css";
import s from "./Journey.module.css";

export interface TripLink {
  events: CultureEvent[];
  yts: YtSpot[];
  onPlace: (p: Place) => void;
  onDay: (d: TripDay, title: string) => void;
}
/** 단계마다 앞에 둘 게시판 */
const SET: Record<Phase, BoardKey[]> = { pre: ["tip", "ask", "meet"], on: ["now", "food", "spot"], after: ["trip", "food", "spot"] };
/** 할 일마다 도움 되는 게시판 */
const HELP: BoardKey[] = ["tip", "ask", "tip", "food", "tip"];
const CHECK_KEY = "kqm-trip-check";
const readCheck = (): number[] => {
  try {
    const L = JSON.parse(localStorage.getItem(CHECK_KEY) || "[]") as unknown;
    return Array.isArray(L) ? L.filter((x): x is number => typeof x === "number") : [];
  } catch {
    return [];
  }
};
const kstDay = (ms: number) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);

export function Journey({ me, stamps, trip: link }: { me: MeLink; stamps: StampRow[]; trip: TripLink }) {
  const { l } = useUi(), J = useJt(), T = useBt(), look = useLook();
  const [today] = useState(todayKST), [trip, setTrip] = useState<Trip | null>(loadTrip), [did, setDid] = useState(readCheck);
  const [pick, setPick] = useState<Phase | null>(null);
  useEffect(() => {
    const on = () => {
      setTrip(loadTrip());
      setPick(null);
    };
    window.addEventListener(TRIP_KEY, on);
    return () => window.removeEventListener(TRIP_KEY, on);
  }, []);
  const plan = useMemo(() => (trip ? planTrip(trip, link.events, link.yts) : null), [trip, link.events, link.yts]);
  const toGo = trip ? daysBetween(today, trip.start) : 0;
  const auto: Phase = !trip || toGo > 0 ? "pre" : trip.end >= today ? "on" : "after";
  const ph = pick ?? auto;

  const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString(l, { month: "long", day: "numeric", weekday: "short", timeZone: "UTC" });
  const city = trip ? trip.cities.map((c) => CITIES.find((x) => x.id === c)?.name[l] ?? c).join(", ") : "";
  const area = (id: string) => areaHead(areaNameL(id, l));

  // 여행 중: 오늘(아직이면 첫날) 갈 곳 가운데 도장을 안 찍은 첫 곳이 '다음'
  const live = plan?.days.find((d) => d.date === today) ?? plan?.days[0];
  const got = (p: Place) => stamps.some((r) => r.id === p.id && (auto !== "on" || !r.at || kstDay(r.at) >= trip!.start));
  const left = live?.places.filter((p) => !got(p)) ?? [], next = left[0];

  // 돌아와서: 여행 기간(없으면 요 두 주)에 찍은 도장을 날짜별로
  const back = useMemo(() => {
    const from = trip && toGo <= 0 ? trip.start : new Date(Date.parse(today) - 14 * 864e5).toISOString().slice(0, 10), to = trip && toGo <= 0 ? trip.end : today;
    const by = new Map<string, StampRow[]>();
    stamps
      .filter((r) => r.at && kstDay(r.at) >= from && kstDay(r.at) <= to)
      .sort((a, b) => a.at! - b.at!)
      .forEach((r) => by.set(kstDay(r.at!), [...(by.get(kstDay(r.at!)) ?? []), r]));
    return [...by];
  }, [stamps, trip, toGo, today]);

  const step = (k: Phase) => {
    setPick(k);
    requestAnimationFrame(() => {
      const el = document.querySelector(`[data-phase="${k}"]`);
      if (el) play(el, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: OUT });
    });
  };
  const tick = (i: number) => {
    const n = did.includes(i) ? did.filter((x) => x !== i) : [...did, i];
    setDid(n);
    try {
      localStorage.setItem(CHECK_KEY, JSON.stringify(n));
    } catch {}
  };
  const make = (
    <button type="button" className={`${u.cta} ${u.press}`} onClick={() => me.open("trip")}>
      {trip ? J.all : J.make}
    </button>
  );

  return (
    <section className={s.trip}>
      <header>
        <h2>{trip && plan ? J.title(city, daysBetween(trip.start, trip.end) + 1) : J.h}</h2>
        {trip && <p>{toGo > 0 ? J.from(day(trip.start), toGo) : auto === "on" ? J.today : J.past(day(trip.end))}</p>}
      </header>
      <Seg label={J.h} className={s.ph} value={ph} line={look === "mix" || look === "line"} onPick={step} items={(["pre", "on", "after"] as Phase[]).map((k) => ({ k, n: J.ph[k] }))} />

      <div data-phase={ph}>
        {ph !== "after" && !trip && (
          <div className={s.none}>
            <h3>{J.none}</h3>
            <p>{J.noneP}</p>
            {make}
          </div>
        )}
        {ph === "pre" && plan && (
          <>
            <div className={s.days}>
              {plan.days.map((d) => (
                <article key={d.date}>
                  <h3>
                    {J.day(d.n)}
                    <small>
                      {day(d.date)}, {area(d.area)}
                    </small>
                  </h3>
                  <div className={s.shots}>
                    {d.places.map((p) => (
                      <button type="button" key={p.id} className={u.press} onClick={() => link.onPlace(p)}>
                        <Photo src={photoOf(p.id)} name={pickL(p.name, l)} />
                        <span>{pickL(p.name, l)}</span>
                      </button>
                    ))}
                  </div>
                  {d.places.length > 1 && (
                    <button type="button" className={u.text} onClick={() => link.onDay(d, `${J.day(d.n)}, ${area(d.area)}`)}>
                      {J.draw}
                    </button>
                  )}
                </article>
              ))}
            </div>
            {make}
          </>
        )}
        {ph === "pre" && (
          <div className={s.check}>
            <h3>
              {J.checkH}
              <small>{J.checkN(did.length, J.check.length)}</small>
            </h3>
            {J.check.map((c, i) => (
              <div key={c}>
                <label>
                  <input type="checkbox" checked={did.includes(i)} onChange={() => tick(i)} />
                  <span>{c}</span>
                </label>
                {me.board && (
                  <button type="button" className={u.text} onClick={() => me.board!(HELP[i])}>
                    {T.meta[HELP[i]].n}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {ph === "on" && live && (
          <div className={s.live}>
            {auto === "pre" && <p className={u.fine}>{J.notYet(day(trip!.start))}</p>}
            <p>{next ? J.next : J.done}</p>
            <strong>{next ? pickL(next.name, l) : J.doneP(live.places.length)}</strong>
            <ol className={s.track} aria-hidden="true">
              {live.places.map((p) => (
                <li key={p.id} data-got={got(p) ? "" : undefined} data-next={p === next ? "" : undefined} />
              ))}
            </ol>
            {next && (
              <>
                <button type="button" className={`${s.shot} ${u.press}`} onClick={() => link.onPlace(next)}>
                  <Photo src={photoOf(next.id)} name={pickL(next.name, l)} />
                </button>
                <p>{pickL(next.desc, l)}</p>
                <div className={u.acts}>
                  <button type="button" className={`${u.cta} ${u.press}`} onClick={() => link.onPlace(next)}>
                    {J.see}
                  </button>
                  {live.places.length > 1 && (
                    <button type="button" className={`${u.cta} ${u.line2}`} onClick={() => link.onDay(live, `${J.day(live.n)}, ${area(live.area)}`)}>
                      {J.draw}
                    </button>
                  )}
                </div>
                <p className={u.fine}>{J.stampTip}</p>
              </>
            )}
            {left.length > 1 && (
              <div className={s.left}>
                <h3>{J.left}</h3>
                {left.slice(1).map((p) => (
                  <button type="button" key={p.id} onClick={() => link.onPlace(p)}>
                    {pickL(p.name, l)}
                  </button>
                ))}
              </div>
            )}
            {!next && me.story && (
              <button type="button" className={`${u.cta} ${u.press}`} onClick={() => step("after")}>
                {J.write}
              </button>
            )}
          </div>
        )}

        {ph === "after" && (
          <div className={s.back}>
            <h3>{J.backH}</h3>
            <p>{back.length ? J.backP : J.backNone}</p>
            {back.map(([d, L]) => (
              <div key={d}>
                <b>{day(d)}</b>
                <div className={s.shots}>
                  {L.map((r) => (
                    <span key={r.id}>
                      <Photo src={photoOf(r.id)} name={r.name} />
                      <span>{r.name}</span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
            {me.story && (
              <button type="button" className={`${u.cta} ${u.press}`} onClick={() => me.story!(back.map(([, L]) => L.map((r): TripStop => ({ id: r.id, name: r.name }))))}>
                {J.write}
              </button>
            )}
          </div>
        )}

        {me.board && (
          <div className={s.talk}>
            <h3>{J.talkH[ph]}</h3>
            {SET[ph].map((k) => (
              <button type="button" key={k} className={u.press} style={{ "--c": TONE[k] } as React.CSSProperties} onClick={() => me.board!(k)}>
                <b>{T.meta[k].n}</b>
                <small>{T.meta[k].d}</small>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
