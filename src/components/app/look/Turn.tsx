"use client";
// 모형 그림: Fig = 멈춘 그림(안 가 본 곳은 하얀 석고), Turn = 옆으로 밀면 도는 모형(그림 24장을 한 장에 모은 것)
import { useEffect, useRef } from "react";
import { calm } from "../motion";
import { MODEL } from "./models";
import { useLx } from "./text";
import s from "./Turn.module.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "", V = process.env.NEXT_PUBLIC_BUILD_ID ?? "1";
const N = 24;
export const figSrc = (id: string) => `${BASE}/looks/m/${id}.webp?v=${V}`;

export function Fig({ id, raw, className = "", eager }: { id: string; raw?: boolean; className?: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기라 next/image 최적화가 없음
    <img className={`${s.fig} ${raw ? s.raw : ""} ${className}`} src={figSrc(id)} alt="" loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} style={{ aspectRatio: MODEL[id][0] }} />
  );
}

export function Turn({ id, name, raw, className = "" }: { id: string; name: string; raw?: boolean; className?: string }) {
  const x = useLx();
  const box = useRef<HTMLDivElement>(null), sheet = useRef<HTMLElement>(null);
  const [r, , , turns] = MODEL[id];
  const go = useRef({ f: 0, v: 0, raf: 0, grab: null as { id: number; x: number; f: number } | null });
  const show = () => {
    const el = sheet.current, n = ((Math.round(go.current.f) % N) + N) % N;
    if (el) el.style.backgroundPosition = `${(n % 6) * 20}% ${Math.floor(n / 6) * (100 / 3)}%`;
    box.current?.setAttribute("aria-valuenow", String(n * 15));
  };
  useEffect(() => {
    const el = box.current, g = go.current;
    if (!el || !turns) return;
    let on = true;
    // 보일 때 받고, 다 받으면 살짝 돌아 '돌릴 수 있음'을 알림
    const io = new IntersectionObserver((e) => {
      if (!e.some((k) => k.isIntersecting)) return;
      io.disconnect();
      const im = new Image();
      im.src = `${BASE}/looks/t/${id}.avif?v=${V}`;
      im.decode().then(() => {
        if (!on || !sheet.current) return;
        sheet.current.style.backgroundImage = `url(${im.src})`;
        el.dataset.on = "";
        if (calm() || g.grab) return show();
        const t0 = performance.now();
        const spin = (t: number) => {
          const k = Math.min(1, Math.max(0, (t - t0) / 1100));
          g.f = -5 * (1 - k) ** 4;
          show();
          if (k < 1) g.raf = requestAnimationFrame(spin);
        };
        g.raf = requestAnimationFrame(spin);
      }, () => {}); // 못 받으면 멈춘 그림 그대로
    });
    io.observe(el);
    return () => {
      on = false;
      io.disconnect();
      cancelAnimationFrame(g.raf);
    };
  }, [id, turns]);
  const drift = () => {
    const g = go.current;
    cancelAnimationFrame(g.raf);
    if (calm()) return;
    const step = () => {
      g.v *= 0.93;
      g.f += g.v;
      show();
      if (Math.abs(g.v) > 0.02) g.raf = requestAnimationFrame(step);
    };
    g.raf = requestAnimationFrame(step);
  };
  if (!turns)
    return (
      <div className={`${s.turn} ${className}`} role="img" aria-label={x.model(name)} style={{ aspectRatio: r }}>
        <Fig id={id} raw={raw} eager />
      </div>
    );
  const up = (e: React.PointerEvent) => {
    if (e.pointerId !== go.current.grab?.id) return;
    go.current.grab = null;
    drift();
  };
  return (
    <div
      ref={box}
      className={`${s.turn} ${s.can} ${raw ? s.raw : ""} ${className}`}
      style={{ aspectRatio: r }}
      role="slider"
      tabIndex={0}
      aria-label={x.spin(name)}
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={0}
      onPointerDown={(e) => {
        const g = go.current;
        if (g.grab || e.button > 0) return;
        cancelAnimationFrame(g.raf);
        g.v = 0;
        g.grab = { id: e.pointerId, x: e.clientX, f: g.f };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const g = go.current;
        if (!g.grab || e.pointerId !== g.grab.id) return;
        const n = g.grab.f - (e.clientX - g.grab.x) / (e.currentTarget.clientWidth / 13);
        g.v = (n - g.f) * 0.6;
        g.f = n;
        show();
      }}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={(e) => {
        const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!d) return;
        e.preventDefault();
        cancelAnimationFrame(go.current.raf);
        go.current.f += d;
        show();
      }}
    >
      <Fig id={id} eager />
      <i ref={sheet} aria-hidden="true" />
    </div>
  );
}
