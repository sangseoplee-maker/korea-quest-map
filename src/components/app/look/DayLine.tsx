"use client";
// 하루 추천을 노선으로: 곳마다 역 하나, 선이 위(넓은 화면은 왼쪽)에서부터 그어짐.
// 추천 디자인은 역마다 모형을, 노선 디자인은 둥근 사진을 세움
import { useEffect, useRef, type ReactNode } from "react";
import type { DayPlan, PlanStep } from "@/lib/dayPlans";
import { photoOf } from "@/lib/photos";
import { calm, IO, OUT, play } from "../motion";
import { Photo } from "../Photo";
import { useUi } from "../uiText";
import u from "../ui.module.css";
import { areaTone, fitN, modelOf } from "./models";
import { useLx } from "./text";
import { Fig } from "./Turn";
import s from "./Day.module.css";

export interface DayProps {
  area: string;
  lib: typeof import("@/lib/dayPlans");
  list: DayPlan[];
  p: DayPlan;
  pick: (i: number) => void;
  at: number[];
  open: (x: PlanStep, k: number, el: HTMLElement) => void;
  draw: () => void;
  note: ReactNode;
}
const LINE = ["#f0661a", "#0a5cc0", "#0a8f4d", "#8a4fb0", "#d02a4a"];

export function DayLine({ look, area, lib, list, p, pick, at, open, draw, note }: DayProps & { look: "mix" | "line" }) {
  const { l, v } = useUi(), x = useLx();
  const box = useRef<HTMLOListElement>(null), first = useRef(true);
  const legs = lib.planLegs(p);
  const order = [...list].sort((a, b) => a.id.localeCompare(b.id)); // 노선 색은 코스마다 늘 같게
  const hue = (q: DayPlan) => LINE[order.indexOf(q) % LINE.length];
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (first.current) {
      first.current = false;
      return;
    }
    const wide = getComputedStyle(el).display === "grid";
    [...el.children].forEach((li, k) => {
      const seg = li.querySelector<HTMLElement>("[data-seg]"), d = 40 + k * 70;
      li.querySelectorAll("[data-in]").forEach((e) => play(e, [{ opacity: 0, transform: wide ? "translateY(8px)" : "translateX(14px)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: Math.min(d, 420), easing: OUT, fill: "backwards" }));
      if (seg && !calm()) seg.animate([{ transform: wide ? "scaleX(0)" : "scaleY(0)" }, { transform: "none" }], { duration: 260, delay: d, easing: IO, fill: "backwards" });
    });
  }, [p.id]);
  return (
    <section className={s.day} data-look={look} style={look === "mix" ? areaTone(area) : ({ "--c": hue(p), "--t": "#fff" } as React.CSSProperties)} aria-label={lib.THEME[p.theme].name[l]}>
      {list.length > 1 ? (
        <div className={s.plans} role="group" aria-label={x.planPick}>
          {list.map((q) => (
            <button
              type="button"
              key={q.id}
              aria-pressed={q === p}
              style={look === "line" ? ({ "--c": hue(q) } as React.CSSProperties) : undefined}
              onClick={(e) => {
                e.currentTarget.scrollIntoView({ inline: "center", block: "nearest", behavior: calm() ? "auto" : "smooth" });
                pick(list.indexOf(q));
              }}
            >
              {lib.THEME[q.theme].name[l]}
            </button>
          ))}
        </div>
      ) : (
        <h2 className={s.one}>{lib.THEME[p.theme].name[l]}</h2>
      )}
      <ol ref={box} className={s.line} style={{ "--n": p.steps.length } as React.CSSProperties}>
        {p.steps.map((q, k) => {
          const m = look === "mix" ? modelOf(q.id) : undefined, leg = legs[k];
          return (
            <li key={`${p.id}-${k}`}>
              {k < p.steps.length - 1 && <i className={s.seg} data-seg aria-hidden="true" />}
              <button type="button" className={u.press} onClick={(e) => open(q, k, e.currentTarget)}>
                <span className={s.dot} aria-hidden="true" />
                <time data-in>{v.clock(at[k])}</time>
                <b data-in data-long={l === "en" && fitN(q.name[l]) > 7.8 ? "w" : fitN(q.name[l]) > 5.5 || undefined}>
                  {q.name[l]}
                </b>
                <span className={s.does} data-in>
                  {q.roles.map((r) => lib.ROLE[r].tag[l]).join(", ")}
                </span>
                {m ? (
                  <span className={s.fig} data-in>
                    <Fig id={m} />
                  </span>
                ) : (
                  <span className={s.im} data-im data-in>
                    <Photo src={photoOf(q.id)} name={q.name[l]} tone="var(--c)" />
                  </span>
                )}
              </button>
              {leg && <p className={s.leg}>{x.next(leg.min, leg.trail ? "t" : leg.walk ? "w" : "r")}</p>}
            </li>
          );
        })}
      </ol>
      <div className={`${u.acts} ${u.pad} ${s.acts}`}>
        <button type="button" className={`${u.cta} ${u.dark}`} onClick={draw}>
          {v.draw}
        </button>
      </div>
      <p className={`${u.fine} ${u.pad} ${s.note}`}>{note}</p>
    </section>
  );
}
