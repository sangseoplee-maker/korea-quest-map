"use client";
// 구간 고르기: 고른 단추로 바탕(또는 밑줄)이 미끄러져 감.
// 바탕은 '고른 모습'으로 칠한 줄을 통째로 겹쳐 두고 고른 칸만 오려 보여 줌 → 바탕과 글자색이 어긋나지 않음
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { calm } from "./motion";
import u from "./ui.module.css";

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Seg<K extends string>({ items, value, onPick, label, className = "", line }: { items: { k: K; n: ReactNode }[]; value: K; onPick: (k: K) => void; label: string; className?: string; line?: boolean }) {
  const host = useRef<HTMLDivElement>(null), first = useRef(true);
  const put = (quiet: boolean) => {
    const el = host.current, lit = el?.querySelector<HTMLElement>("[data-lit]"), b = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!el || !lit || !b?.offsetWidth) return;
    const x = b.offsetLeft, y = b.offsetTop, w = b.offsetWidth;
    if (quiet) lit.style.transition = "none";
    if (line) lit.style.transform = `translateX(${x}px) scaleX(${w / 100})`;
    else lit.style.clipPath = `inset(${y}px ${lit.offsetWidth - x - w}px ${lit.offsetHeight - y - b.offsetHeight}px ${x}px round 99px)`;
    if (quiet) {
      void lit.offsetWidth;
      lit.style.transition = "";
    } else if (el.scrollWidth > el.clientWidth + 2) el.scrollTo({ left: x - (el.clientWidth - w) / 2, behavior: calm() ? "auto" : "smooth" });
  };
  useLayout(() => {
    put(first.current);
    first.current = false;
  }, [value, items.length]);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const ro = new ResizeObserver(() => put(true)); // 숨어 있다 보일 때·글꼴이 바뀔 때
    ro.observe(el);
    el.querySelectorAll("button").forEach((b) => ro.observe(b));
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);
  return (
    <div ref={host} className={`${line ? u.line : u.seg} ${className}`} role="group" aria-label={label}>
      {items.map((x) => (
        <button type="button" key={x.k} aria-pressed={x.k === value} onClick={() => x.k !== value && onPick(x.k)}>
          {x.n}
        </button>
      ))}
      <span data-lit aria-hidden="true">
        {!line && items.map((x) => <b key={x.k}>{x.n}</b>)}
      </span>
    </div>
  );
}

/** 숫자가 바뀌면 위로 넘어감 */
export function Roll({ v }: { v: number | string }) {
  return (
    <span className={u.num}>
      <span key={v} className={u.numIn}>
        {v}
      </span>
    </span>
  );
}

export const X = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 5l14 14M19 5L5 19" />
  </svg>
);
