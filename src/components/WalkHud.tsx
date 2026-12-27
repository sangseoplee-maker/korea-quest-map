"use client";
/** 걸어보기 화면: 지금 지역 미니맵(내 위치·보는 쪽·쿠폰)과 쿠폰 줍기 단추 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { AreaData } from "./map/areaData";
import type { DropItem } from "@/lib/drops";
import s from "./WalkHud.module.css";

type L = "ko" | "en" | "zh" | "ja";
const T = {
  map: { ko: "지금 지역에서 내 위치 · 누르면 크게", en: "Where I am in this area · tap to enlarge", zh: "我在当前区域的位置 · 点击放大", ja: "この地域での現在地・タップで拡大" },
  small: { ko: "작게", en: "Smaller", zh: "缩小", ja: "小さく" },
  pick: { ko: "줍기", en: "Pick up", zh: "捡起", ja: "拾う" },
};
export interface Spot {
  x: number;
  z: number;
  face: number;
  cam: number;
  drops: number[][];
  /** 쿠폰 나눠 주는 사람 */
  gifts?: number[][];
  /** 길잡이가 가리키는 곳 */
  goal?: number[];
}
export interface MapInfo {
  id: string;
  data: AreaData;
  hw: number;
  hd: number;
  /** 이름난 곳 [x, z, 이름] */
  names: [number, number, string][];
}

/** 지역 지도 한 장을 그려 둠 (북쪽이 위) */
function paint(m: MapInfo, px: number, night: boolean) {
  const k = px / (m.hw * 2), c = document.createElement("canvas");
  c.width = Math.round(m.hw * 2 * k);
  c.height = Math.round(m.hd * 2 * k);
  const g = c.getContext("2d")!;
  const C = night
    ? { land: "#262d3a", sand: "#4a4536", green: "#28412f", water: "#1b3f63", road: "#4a5568", main: "#66738a", path: "#3b4556", bld: "#3a4354", old: "#6a5136", plaza: "#343d4c" }
    : { land: "#eceae4", sand: "#f1e2bd", green: "#bfdcae", water: "#8cc3ea", road: "#ffffff", main: "#ffe3a3", path: "#d6cfc0", bld: "#cbc6bc", old: "#d8b68a", plaza: "#e0dbcf" };
  g.fillStyle = C.land;
  g.fillRect(0, 0, c.width, c.height);
  g.setTransform(k, 0, 0, k, c.width / 2, c.height / 2);
  g.lineCap = g.lineJoin = "round";
  const poly = (list: number[][] | undefined, col: string, from = 0, only?: (p: number[]) => boolean) => {
    if (!list) return;
    g.fillStyle = col;
    g.beginPath();
    for (const p of list) {
      if (only && !only(p)) continue;
      for (let i = from; i + 1 < p.length; i += 2) {
        if (i === from) g.moveTo(p[i], p[i + 1]);
        else g.lineTo(p[i], p[i + 1]);
      }
      g.closePath();
    }
    g.fill();
  };
  const D = m.data;
  poly(D.f, C.green, 1, (p) => p[0] <= 4);
  poly(D.g, C.green);
  poly(D.w, C.water);
  poly(D.l, C.land);
  poly(D.u, C.sand, 1, (p) => p[0] === 6);
  poly(D.q, C.plaza);
  const line = (list: number[][] | undefined, col: string, from: number, w: (p: number[]) => number) => {
    if (!list) return;
    g.strokeStyle = col;
    for (const p of list) {
      const lw = w(p);
      if (!lw) continue;
      g.lineWidth = Math.max(lw, 1.1 / k);
      g.beginPath();
      for (let i = from; i + 1 < p.length; i += 2) {
        if (i === from) g.moveTo(p[i], p[i + 1]);
        else g.lineTo(p[i], p[i + 1]);
      }
      g.stroke();
    }
  };
  line(D.k, C.path, 0, () => 2);
  poly(D.b, C.bld, 2, (p) => p[1] === 0);
  poly(D.b, C.old, 2, (p) => p[1] === 1);
  line(D.r, C.road, 1, (p) => (p[0] < 11 ? Math.max(3, p[0]) : 0));
  line(D.r, C.main, 1, (p) => (p[0] >= 11 ? p[0] : 0));
  return c;
}

export function WalkMap({ info, spot, locale, night }: { info: () => MapInfo | null; spot: () => Spot | null; locale: L; night: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLButtonElement>(null), was = useRef(0);
  const [big, setBig] = useState(false);
  // 커지고 작아질 때: 크기는 한 번에 바꾸고, 앞 크기에서 이어지는 것처럼 배율만 움직임
  useLayoutEffect(() => {
    const el = box.current!, w = el.offsetWidth, a = was.current;
    was.current = w;
    if (a && w && a !== w && !matchMedia("(prefers-reduced-motion: reduce)").matches) el.animate([{ transform: `scale(${a / w})` }, { transform: "none" }], { duration: big ? 240 : 180, easing: "cubic-bezier(.23,1,.32,1)" });
  }, [big]);
  const fns = useRef({ info, spot });
  useEffect(() => {
    fns.current = { info, spot };
  });
  useEffect(() => {
    let base: HTMLCanvasElement | null = null, m: MapInfo | null = null, raf = 0, last = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 90) return;
      last = now;
      const c = cv.current, p = fns.current.spot();
      if (!c || !p) return;
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      if (!m || !base) {
        m = fns.current.info();
        if (!m) return;
        base = paint(m, Math.min(1400, Math.max(c.clientWidth * dpr * (big ? 1 : 1.5), 200)), night);
      }
      const W = Math.round(c.clientWidth * dpr), H = Math.round((W * m.hd) / m.hw);
      if (c.width !== W || c.height !== H) {
        c.width = W;
        c.height = H;
      }
      const g = c.getContext("2d")!, k = W / (m.hw * 2), at = (x: number, z: number) => [W / 2 + x * k, H / 2 + z * k];
      g.imageSmoothingQuality = "high";
      g.drawImage(base, 0, 0, W, H);
      // 쿠폰
      const r = (big ? 3.4 : 1.7) * dpr;
      for (const [x, z] of p.drops) {
        const [u, v] = at(x, z);
        g.beginPath();
        g.arc(u, v, r, 0, 7);
        g.fillStyle = "#f59f00";
        g.fill();
        if (big) {
          g.lineWidth = dpr;
          g.strokeStyle = "#fff";
          g.stroke();
        }
      }
      // 쿠폰 나눠 주는 사람: 풍선
      for (const [x, z] of p.gifts ?? []) {
        const [u, v] = at(x, z), q = (big ? 5.2 : 3.6) * dpr;
        g.beginPath();
        g.moveTo(u, v);
        g.lineTo(u, v - q * 1.5);
        g.lineWidth = dpr;
        g.strokeStyle = night ? "#f1f3f5" : "#495057";
        g.stroke();
        g.beginPath();
        g.ellipse(u, v - q * 2.4, q * 0.88, q, 0, 0, 7);
        g.fillStyle = "#e03131";
        g.fill();
        g.lineWidth = 1.2 * dpr;
        g.strokeStyle = "#fff";
        g.stroke();
      }
      if (big) {
        // 이름난 곳: 겹치지 않는 것만
        const put: number[][] = [];
        g.font = `600 ${11 * dpr}px Pretendard, "Noto Sans KR", sans-serif`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.lineJoin = "round";
        for (const [x, z, n] of m.names) {
          const [u, v] = at(x, z), w = g.measureText(n).width / 2 + 3 * dpr, h = 8 * dpr;
          if (u - w < 0 || u + w > W || v < h * 2 || v > H - h * 2 || put.some((o) => Math.abs(o[0] - u) < o[2] + w && Math.abs(o[1] - v) < h * 2.6)) continue;
          put.push([u, v, w]);
          g.fillStyle = "#e8590c";
          g.beginPath();
          g.arc(u, v, 2.6 * dpr, 0, 7);
          g.fill();
          g.lineWidth = 3 * dpr;
          g.strokeStyle = night ? "rgba(10,14,22,.85)" : "rgba(255,255,255,.92)";
          g.strokeText(n, u, v - 10 * dpr);
          g.fillStyle = night ? "#f1f3f5" : "#212529";
          g.fillText(n, u, v - 10 * dpr);
        }
      }
      // 가려는 곳: 깃발 (지도 밖이면 가장자리에)
      if (p.goal) {
        const [gu, gv] = at(p.goal[0], p.goal[1]), q = 9 * dpr, u = Math.max(q, Math.min(W - q, gu)), v = Math.max(q * 1.4, Math.min(H - q, gv)), z = (big ? 1.25 : 1) * dpr;
        const [mu, mv] = at(p.x, p.z);
        g.setLineDash([4 * dpr, 4 * dpr]);
        g.lineWidth = 2 * dpr;
        g.strokeStyle = "#e03131";
        g.beginPath();
        g.moveTo(mu, mv);
        g.lineTo(u, v);
        g.stroke();
        g.setLineDash([]);
        g.beginPath();
        g.arc(u, v - 5 * z, 5.2 * z, Math.PI * 0.85, Math.PI * 0.15);
        g.lineTo(u, v + 3.4 * z);
        g.closePath();
        g.fillStyle = "#e03131";
        g.fill();
        g.lineWidth = 1.5 * dpr;
        g.strokeStyle = "#fff";
        g.stroke();
      }
      // 나: 보는 쪽 부채꼴 + 화살표
      const [u, v] = at(p.x, p.z), a = Math.atan2(Math.cos(p.cam), Math.sin(p.cam)), f = Math.atan2(Math.cos(p.face), Math.sin(p.face)), R = (big ? 44 : 23) * dpr;
      const gr = g.createRadialGradient(u, v, 0, u, v, R);
      gr.addColorStop(0, "rgba(28,126,214,.62)");
      gr.addColorStop(1, "rgba(28,126,214,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(u, v);
      g.arc(u, v, R, a - 0.55, a + 0.55);
      g.closePath();
      g.fill();
      const z = (big ? 9 : 6.5) * dpr;
      g.save();
      g.translate(u, v);
      g.rotate(f);
      g.beginPath();
      g.moveTo(z, 0);
      g.lineTo(-z * 0.72, z * 0.72);
      g.lineTo(-z * 0.34, 0);
      g.lineTo(-z * 0.72, -z * 0.72);
      g.closePath();
      g.lineWidth = 2.4 * dpr;
      g.strokeStyle = "#fff";
      g.stroke();
      g.fillStyle = "#1c7ed6";
      g.fill();
      g.restore();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [big, night]);
  return (
    <button ref={box} className={`${s.map} ${big ? s.big : ""}`} onClick={() => setBig(!big)} title={T[big ? "small" : "map"][locale]} aria-label={T[big ? "small" : "map"][locale]} aria-expanded={big}>
      <canvas ref={cv} />
      <i aria-hidden>N</i>
    </button>
  );
}

/** 쿠폰 앞에 서면 뜨는 '줍기' 단추 (자판 E·Space) */
export function WalkPick({ near, drops, busy, locale, onPick }: { near: () => string | null; drops: DropItem[]; busy: () => boolean; locale: L; onPick: (d: DropItem) => void }) {
  const [id, setId] = useState<string | null>(null);
  const fns = useRef({ near, busy });
  useEffect(() => {
    fns.current = { near, busy };
  });
  useEffect(() => {
    const h = window.setInterval(() => setId(fns.current.busy() ? null : fns.current.near()), 140);
    return () => window.clearInterval(h);
  }, []);
  const d = id ? drops.find((x) => x.id === id) : undefined;
  const go = useRef<() => void>(() => {});
  useEffect(() => {
    go.current = () => {
      if (!d) return;
      setId(null);
      onPick(d);
    };
  });
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.repeat || (t && /INPUT|TEXTAREA|BUTTON/.test(t.tagName)) || (e.code !== "KeyE" && e.code !== "Space")) return;
      e.preventDefault();
      go.current();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  if (!d) return null;
  return (
    <button className={s.pick} onClick={() => go.current()}>
      <span aria-hidden>🎟️</span>
      <span className={s.txt}>
        <small>{d.shop[locale] || d.shop.ko}</small>
        <b>{d.title[locale] || d.title.ko}</b>
      </span>
      <em>{T.pick[locale]}</em>
      <kbd aria-hidden>E</kbd>
    </button>
  );
}
