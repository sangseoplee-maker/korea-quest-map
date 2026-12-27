"use client";
// 해가 지나는 길: 해(밤엔 달)를 옆으로 끌면 시각이 바뀜. 실제로는 투명한 range 입력이라 자판·화면 읽기로도 됨
import { nightOf, orb, type Sun } from "./sky";
import { useLx } from "./text";
import s from "./Arc.module.css";

const PATH = Array.from({ length: 41 }, (_, i) => `${i ? "L" : "M"}${i * 2.5} ${(50 - Math.sin((Math.PI * i) / 40) * 50).toFixed(2)}`).join("");

export function Arc({ t, sun, onT, now, className = "" }: { t: number; sun: Sun; onT: (t: number) => void; now?: boolean; className?: string }) {
  const x = useLx(), at = orb(t, sun), shown = Math.round(t / 5) * 5, say = x.time(now ? t : shown);
  return (
    <div className={`${s.arc} ${className}`} data-r={at.x > 0.6 ? "" : undefined} style={{ "--x": at.x.toFixed(4), "--y": at.y.toFixed(4), "--night": nightOf(t, sun).toFixed(3) } as React.CSSProperties}>
      <svg viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true">
        <path d={PATH} />
      </svg>
      <div className={s.orb} aria-hidden="true">
        <i className={s.sun} />
        <i className={s.moon} />
        <span>{now ? x.nowIs(say) : say}</span>
      </div>
      <input type="range" min={sun.from} max={sun.to} step={5} value={shown} aria-label={x.timeSet} aria-valuetext={say} onChange={(e) => onT(Number(e.target.value))} />
    </div>
  );
}
