/**
 * 둘레길·등산로·봉우리 (public/trails.json, scripts/build-trails.mjs 가 OpenStreetMap에서 만듦)
 * 선은 지도 위에(map/trailLayer.ts), 목록은 TrailPanel.tsx
 */
import type { Locale } from "./i18n";
import { dataFetch } from "./offline";

export type TrailKind = "seoul" | "wall" | "bukhan" | "galmaet" | "haeparang" | "namparang" | "olle" | "baugil" | "etc";
type Name = Record<Locale, string>;
export interface TrailData {
  v: number;
  routes: Record<string, { n: Name; kind: TrailKind; no?: string }>;
  areas: Record<string, { routes: { r: string; km: number; p: number[][] }[]; paths: { n: Name; km: number; p: number[][] }[]; peaks: { n: Name; m?: number; lat: number; lon: number }[] }>;
}
/** 지도에 그릴 길 하나 */
export interface TrailLine {
  id: string;
  name: Name;
  /** 이름표용 짧은 이름 ('서울둘레길 10코스') */
  tag: Name;
  kind: TrailKind | "path";
  color: string;
  dash: boolean;
  km: number;
  /** [위도, 경도, 위도, 경도 …] 줄들 */
  p: number[][];
  /** 이름표 자리 */
  at: { lat: number; lon: number };
  /** 이어지는 다른 지역 지도 */
  also: string[];
}

/** 길 묶음마다 색 (흰 테두리 위에 얹음) */
export const TRAIL_COLOR: Record<TrailKind | "path", string> = {
  seoul: "#f0640f",
  wall: "#7a45cf",
  bukhan: "#12894e",
  galmaet: "#0f78c4",
  haeparang: "#0a8f96",
  namparang: "#0a8f96",
  olle: "#2663eb",
  baugil: "#b8322a",
  etc: "#96540f",
  path: "#d23a34",
};

let once: Promise<TrailData | null> | undefined;
export function loadTrails(): Promise<TrailData | null> {
  return (once ??= dataFetch("/trails.json")
    .then((r) => (r.ok ? (r.json() as Promise<TrailData>) : null))
    .catch(() => null)
    .then((d) => (d?.v === 2 ? d : null))
    .then((d) => {
      if (!d) once = undefined;
      return d;
    }));
}

const len = (p: number[]) => {
  let s = 0;
  for (let i = 0; i + 3 < p.length; i += 2) s += Math.hypot((p[i + 3] - p[i + 1]) * 88300, (p[i + 2] - p[i]) * 110540);
  return s;
};
/** 가장 긴 줄의 가운데 */
function middle(lines: number[][]) {
  const p = lines.reduce((a, b) => (len(b) > len(a) ? b : a));
  let left = len(p) / 2;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const L = Math.hypot((p[i + 3] - p[i + 1]) * 88300, (p[i + 2] - p[i]) * 110540);
    if (left <= L) {
      const k = L ? left / L : 0;
      return { lat: p[i] + (p[i + 2] - p[i]) * k, lon: p[i + 1] + (p[i + 3] - p[i + 1]) * k };
    }
    left -= L;
  }
  return { lat: p[0], lon: p[1] };
}

/** 이 지역 지도에 그릴 길들: 이름난 둘레길 먼저, 그다음 등산로 */
export function trailLines(d: TrailData, area: string): TrailLine[] {
  const a = d.areas[area];
  if (!a) return [];
  const short = (n: Name): Name => Object.fromEntries(Object.entries(n).map(([k, v]) => [k, v.split(" · ")[0]])) as Name;
  return [
    ...a.routes.map((l) => {
      const r = d.routes[l.r];
      return { id: l.r, name: r.n, tag: short(r.n), kind: r.kind, color: TRAIL_COLOR[r.kind], dash: false, km: l.km, p: l.p, at: middle(l.p), also: Object.keys(d.areas).filter((k) => k !== area && d.areas[k].routes.some((x) => x.r === l.r)) };
    }),
    ...a.paths.map((l, i) => ({ id: `p${i}`, name: l.n, tag: l.n, kind: "path" as const, color: TRAIL_COLOR.path, dash: true, km: l.km, p: l.p, at: middle(l.p), also: [] })),
  ];
}
/** 우리 지도에 들어 있는 서울둘레길 코스: 번호 → 지나는 지역 */
export function seoulCourses(d: TrailData) {
  return Object.entries(d.routes)
    .filter(([, r]) => r.kind === "seoul" && r.no)
    .map(([id, r]) => ({ id, no: Number(r.no), n: r.n, areas: Object.keys(d.areas).filter((k) => d.areas[k].routes.some((x) => x.r === id)) }))
    .sort((a, b) => a.no - b.no);
}
