"use client";
// 구간 고르기: 고른 단추로 바탕(또는 밑줄)이 미끄러져 감
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import u from "./ui.module.css";

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Seg<K extends string>({ items, value, onPick, label, className = "", line }: { items: { k: K; n: ReactNode }[]; value: K; onPick: (k: K) => void; label: string; className?: string; line?: boolean }) {
  const host = useRef<HTMLDivElement>(null), first = useRef(true);
  const put = (quiet: boolean) => {
    const el = host.current, ind = el?.firstElementChild as HTMLElement | null, b = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!el || !ind || !b?.offsetWidth) return;
    if (quiet) ind.style.transition = "none";
    ind.style.width = `${b.offsetWidth}px`;
    ind.style.transform = `translateX(${b.offsetLeft}px)`;
    if (quiet) {
      void ind.offsetWidth;
      ind.style.transition = "";
    } else {
      const to = b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2;
      if (el.scrollWidth > el.clientWidth + 2) el.scrollTo({ left: to, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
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
  }, [items.length]);
  return (
    <div ref={host} className={`${line ? u.line : u.seg} ${className}`} role="group" aria-label={label}>
      <i aria-hidden />
      {items.map((x) => (
        <button type="button" key={x.k} aria-pressed={x.k === value} onClick={() => x.k !== value && onPick(x.k)}>
          {x.n}
        </button>
      ))}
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
