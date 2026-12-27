"use client";
// 하루 추천(하늘): 해를 끌면 그 시각에 가 있을 곳이 나오고, 아래로 내려 보면 곳마다의 시각으로 하늘이 바뀜
import { useEffect, useRef } from "react";
import { photoOf } from "@/lib/photos";
import { calm } from "../motion";
import { Photo } from "../Photo";
import { useUi } from "../uiText";
import u from "../ui.module.css";
import { Arc } from "./Arc";
import type { DayProps } from "./DayLine";
import { glideSky, setSky, skyLive, skyT, useSky } from "./skyNow";
import { useLx } from "./text";
import s from "./Sky.module.css";

export function DaySky({ lib, list, p, pick, at, open, draw, note }: DayProps) {
  const { l, v } = useUi(), x = useLx(), { t, live, sun } = useSky();
  const box = useRef<HTMLDivElement>(null), legs = lib.planLegs(p);
  let k = at.findIndex((a, i) => t < (at[i + 1] ?? Infinity) && t >= a - (i ? 0 : 9999));
  if (k < 0) k = 0;
  const now = p.steps[k], key = at.join();
  // 내려 보면 화면 가운데에 온 곳의 시각으로
  useEffect(() => {
    const el = box.current, sc = el?.closest<HTMLElement>("[data-scroll]");
    if (!el || !sc) return;
    const A = key.split(",").map(Number);
    let base: number | null = null, raf = 0;
    const run = () => {
      raf = 0;
      const top = sc.scrollTop, H = sc.clientHeight, y0 = sc.getBoundingClientRect().top;
      if (top < 24) {
        if (base != null) glideSky(base < 0 ? undefined : base, 260);
        base = null;
        return;
      }
      if (base == null) base = skyLive() ? -1 : skyT();
      const L = [...el.querySelectorAll<HTMLElement>("li")].map((e) => {
        const r = e.getBoundingClientRect();
        return r.top - y0 + top + r.height * 0.3;
      });
      const eye = top + H * 0.5, i = L.findIndex((n) => n > eye);
      if (i === 0) {
        const f = Math.min(1, Math.max(0, (eye - H * 0.5) / Math.max(1, L[0] - H * 0.5)));
        const from = base < 0 ? skyT() : base;
        return setSky(base < 0 ? from + (A[0] - from) * Math.min(1, f * 0.4) : from + (A[0] - from) * f);
      }
      if (i < 0) return setSky(A[A.length - 1]);
      const f = (eye - L[i - 1]) / Math.max(1, L[i] - L[i - 1]);
      setSky(L[i] - L[i - 1] < 4 ? A[i] : A[i - 1] + (A[i] - A[i - 1]) * f);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };
    sc.addEventListener("scroll", on, { passive: true });
    return () => {
      sc.removeEventListener("scroll", on);
      cancelAnimationFrame(raf);
    };
  }, [key]);
  return (
    <section ref={box} data-clear aria-label={lib.THEME[p.theme].name[l]}>
      <div className={s.dial}>
        <Arc t={t} sun={sun} now={live} onT={setSky} className={s.arc} />
        <button type="button" className={`${s.at} ${u.press}`} onClick={(e) => open(now, k, e.currentTarget)}>
          <span>{v.clock(at[k])}</span>
          <b>{now.name[l]}</b>
          <span>{now.roles.map((r) => lib.ROLE[r].tag[l]).join(", ")}</span>
        </button>
      </div>
      <div className={s.down}>
        {list.length > 1 && (
          <div className={s.plans} role="group" aria-label={x.planPick}>
            {list.map((q) => (
              <button
                type="button"
                key={q.id}
                aria-pressed={q === p}
                onClick={(e) => {
                  e.currentTarget.scrollIntoView({ inline: "center", block: "nearest", behavior: calm() ? "auto" : "smooth" });
                  pick(list.indexOf(q));
                }}
              >
                {lib.THEME[q.theme].name[l]}
              </button>
            ))}
          </div>
        )}
        <ol className={s.day}>
          {p.steps.map((q, i) => (
            <li key={`${p.id}-${i}`}>
              <button type="button" className={u.press} onClick={(e) => open(q, i, e.currentTarget)}>
                <time>{v.clock(at[i])}</time>
                <b>{q.name[l]}</b>
                <span>{q.roles.map((r) => lib.ROLE[r].tag[l]).join(", ")}</span>
                <span className={s.im} data-im>
                  <Photo src={photoOf(q.id)} name={q.name[l]} tone="rgb(255 255 255 / .16)" />
                </span>
              </button>
              {legs[i] && <p>{x.next(legs[i].min, legs[i].trail ? "t" : legs[i].walk ? "w" : "r")}</p>}
            </li>
          ))}
        </ol>
        <div className={`${u.acts} ${s.acts}`}>
          <button type="button" className={u.cta} onClick={draw}>
            {v.draw}
          </button>
        </div>
        <p className={`${u.fine} ${u.pad}`} style={{ paddingTop: 12 }}>
          {note}
        </p>
      </div>
    </section>
  );
}
