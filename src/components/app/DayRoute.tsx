"use client";
// 관광정보 맨 위: 하루 추천을 지하철 노선처럼 옆으로 밀며 훑음 (미리 써 둔 순서 lib/dayPlans.ts, AI 없음)
import { useEffect, useRef, useState, type ReactNode } from "react";
import { getArea } from "@/lib/areas";
import type { AnyCourse } from "@/lib/courses";
import type { DayPlan, PlanStep } from "@/lib/dayPlans";
import { photoNote, photoOf } from "@/lib/photos";
import { useLook } from "@/lib/look";
import { PLACES } from "@/lib/places";
import { pickL } from "./appText";
import { useDetail } from "./Detail";
import { DayLine } from "./look/DayLine";
import { DaySky } from "./look/DaySky";
import { useSkin } from "./look/skin";
import { calm, OUT, play } from "./motion";
import { Photo } from "./Photo";
import { areaHead, useUi } from "./uiText";
import u from "./ui.module.css";
import s from "./Info.module.css";

type Lib = typeof import("@/lib/dayPlans") & { planClock: (p: DayPlan, month: number) => number[] };
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** 한 번 받은 코스 자료는 들고 있음 (날씨가 와서 다시 그릴 때 잠깐 비지 않게) */
let LIB: Lib | null = null;

export function DayRoute({ area, wet, onDraw, acts }: { area: string; wet: boolean; onDraw: (c: AnyCourse) => void; acts: (p: { id: string; name: string; ko: string; area: string; lat: number; lon: number }) => ReactNode }) {
  const { l, v } = useUi(), look = useLook(), skin = useSkin();
  const [lib, setLib] = useState(LIB);
  const [now] = useState(() => new Date(Date.now() + 9 * 3600e3));
  const [i, setI] = useState(0);
  const box = useRef<HTMLDivElement>(null), rail = useRef<HTMLDivElement>(null);
  const detail = useDetail();
  useEffect(() => {
    let on = true;
    void Promise.all([import("@/lib/dayPlans"), import("@/lib/planClock")])
      .then(([a, b]) => {
        LIB ??= { ...a, planClock: b.planClock } as Lib;
        if (on) setLib(LIB);
      })
      .catch(() => {});
    return () => {
      on = false;
    };
  }, []);

  // 민 만큼 빨간 선이 다음 역까지 이어지고, 사진은 살짝 늦게 따라옴
  const paint = () => {
    const el = rail.current;
    if (!el) return;
    const S = [...el.querySelectorAll<HTMLElement>("[data-stop]")];
    if (!S.length) return;
    const max = el.scrollWidth - el.clientWidth, p = max > 4 ? clamp(el.scrollLeft / max) : 0, quiet = calm();
    const bar = el.querySelector<HTMLElement>("[data-bar]");
    if (bar) {
      bar.style.width = `${S[S.length - 1].offsetLeft}px`;
      (bar.firstElementChild as HTMLElement).style.transform = `scaleX(${p})`;
    }
    S.forEach((x, k) => {
      x.toggleAttribute("data-on", k <= p * (S.length - 1) + 0.02);
      const im = x.querySelector("img");
      if (im && !quiet) im.style.transform = `translateX(${-9 + clamp(((x.offsetLeft + x.offsetWidth / 2 - el.scrollLeft) / el.clientWidth - 0.5) * 9, -9, 9)}%)`;
    });
  };
  const list = lib ? lib.plansNow(area, { date: now.toISOString().slice(0, 10), hour: now.getUTCHours(), wet, fresh: true }) : [];
  const p = list[i % Math.max(1, list.length)];
  const pid = p?.id;
  const seen = useRef<string | undefined>(undefined);
  useEffect(() => {
    const el = rail.current;
    if (!el || !pid) return;
    el.scrollLeft = 0;
    paint();
    if (seen.current)
      box.current?.querySelectorAll("[data-in]").forEach((x, k) => play(x, [{ opacity: 0, transform: "translateX(22px)" }, { opacity: 1, transform: "none" }], { duration: 280, delay: Math.min(Math.max(0, k - 1), 5) * 40, easing: OUT, fill: "backwards" }));
    seen.current = pid;
    const ro = new ResizeObserver(paint);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pid]);
  if (!lib) return <div className={s.wait} />;
  if (!p) return null;

  const month = now.getUTCMonth() + 1, dow = now.getUTCDay();
  const at = lib.planClock(p, month), legs = lib.planLegs(p), st = lib.planStats(p), shut = lib.closedToday(p, dow);
  const other = () => {
    box.current?.querySelectorAll("[data-in]").forEach((x) => play(x, [{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: "forwards" }));
    window.setTimeout(() => setI((k) => (k + 1) % list.length), 110);
  };
  const open = (x: PlanStep, k: number, el: HTMLElement) => {
    const pl = PLACES.find((q) => q.id === x.id), leg = legs[k - 1];
    detail.open({
      ...skin(x.id, x.name[l]),
      src: el.querySelector<HTMLElement>("[data-im]"),
      label: x.name[l],
      img: photoOf(x.id),
      note: photoNote(x.id),
      body: (
        <>
          <h2>{x.name[l]}</h2>
          <p>
            <b>{v.clock(at[k])}</b>, {x.roles.map((r) => lib.ROLE[r].tag[l]).join(", ")}
          </p>
          {pl && <p>{pickL(pl.desc, l)}</p>}
          {leg && <p className={u.fine}>{v.leg(leg.min, leg.trail ? "t" : leg.walk ? "w" : "r")}</p>}
          {!x.inside && x.area && <p className={u.fine}>{v.outside(areaHead(getArea(x.area).name[l]))}</p>}
          {acts({ id: x.id, name: x.name[l], ko: x.name.ko, area: x.area || area, lat: x.lat, lon: x.lon })}
        </>
      ),
    });
  };
  const note = (
    <>
      {shut && <b>{v.shut(shut.name[l], v.days[dow])} </b>}
      {!lib.inSeason(p, month) && p.months && <b>{v.season(p.months[0], p.months[1])} </b>}
      {st.ride && `${v.ride}. `}
      {v.timeNote}
    </>
  );
  if (look !== "basic" && look !== "clean") {
    const day = { area, lib, list, p, pick: setI, at, open, draw: () => onDraw(lib.planCourse(p)), note };
    return look === "sky" ? <DaySky {...day} /> : <DayLine look={look} {...day} />;
  }
  return (
    <section ref={box} aria-label={lib.THEME[p.theme].name[l]}>
      <div className={s.planH} data-in>
        <h2>{lib.THEME[p.theme].name[l]}</h2>
        <p className={u.fine}>
          {v.hours(st.minutes)}
          {st.walk > 0 && (
            <>
              <br />
              {v.walkKm((st.walk / 1000).toFixed(1))}
            </>
          )}
        </p>
      </div>
      <div ref={rail} className={`${u.rail} ${s.route}`} onScroll={paint}>
        <div className={s.track} key={p.id}>
          <div className={s.bar} data-bar>
            <i />
          </div>
          {p.steps.map((x, k) => (
            <button type="button" key={`${x.id}-${k}`} className={`${s.stop} ${u.press}`} data-stop data-in onClick={(e) => open(x, k, e.currentTarget)}>
              <span className={s.dot} />
              <time>{v.clock(at[k])}</time>
              <span className={s.im} data-im>
                <Photo src={photoOf(x.id)} name={x.name[l]} />
              </span>
              <b>{x.name[l]}</b>
              <span className={s.does}>{x.roles.map((r) => lib.ROLE[r].tag[l]).join(", ")}</span>
            </button>
          ))}
        </div>
      </div>
      <div className={`${u.acts} ${u.pad} ${s.planActs}`}>
        <button type="button" className={`${u.cta} ${u.dark}`} onClick={() => onDraw(lib.planCourse(p))}>
          {v.draw}
        </button>
        {list.length > 1 && (
          <button type="button" className={`${u.cta} ${u.line2}`} onClick={other}>
            {v.other}
          </button>
        )}
      </div>
      <p className={`${u.fine} ${u.pad} ${s.planNote}`}>{note}</p>
    </section>
  );
}
