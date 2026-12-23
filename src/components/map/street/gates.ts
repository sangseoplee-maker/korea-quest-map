/**
 * 궁궐 문과 통로: 걷는 길 선이 전각을 가로지르면 그 칸을 틔워 지나갈 수 있게 함.
 * 벽(hanok)·부딪힘과 바닥(field)이 같은 셈을 쓰도록 여기 한 곳에서만 정함.
 */
import { hanokUnits } from "../hanokKit";

/** 놓인 자리: 가운데와 긴 축 방향 (x' = 긴 축, z' = 앞뒤) */
export interface Frame {
  cx: number;
  cz: number;
  cs: number;
  sn: number;
}
export const toF = (f: Frame, x: number, z: number): [number, number] => {
  const dx = x - f.cx, dz = z - f.cz;
  return [dx * f.cs + dz * f.sn, -dx * f.sn + dz * f.cs];
};
export const fromF = (f: Frame, lx: number, lz: number): [number, number] => [f.cx + lx * f.cs - lz * f.sn, f.cz + lx * f.sn + lz * f.cs];
interface Rect extends Frame {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}
/** 회랑으로 둘린 정전 마당 (돌판을 깔고, 둘레 회랑은 마당 쪽을 틔움) */
export type Yard = Rect;
/** 거리 바닥보다 h만큼 높은 낮은 돌바닥. lay = 바닥 재질 번호 */
export interface Pad extends Rect {
  h: number;
  lay: number;
}
export const inRect = (r: Rect, x: number, z: number, m = 0) => {
  const [lx, lz] = toF(r, x, z);
  return lx > r.x0 - m && lx < r.x1 + m && lz > r.z0 - m && lz < r.z1 + m;
};

/** 전각 한 채(직사각형)의 통로. 채의 긴 쪽이 x', 앞뒤(±z')로 뚫림 */
export interface Pass extends Frame {
  /** 벽 반너비·반깊이, 지도 윤곽의 반깊이 */
  a: number;
  c: number;
  B: number;
  /** 칸 너비와 튼 칸들 [처음, 끝] */
  bw: number;
  runs: [number, number][];
  /** 큰 문(가운데 세 칸)인지 */
  gate: boolean;
  /** 회랑: 기둥만 서 있고 트인 쪽 (0이면 벽) */
  open: -1 | 0 | 1;
}
export type Unit = ReturnType<typeof hanokUnits>[number];
export const POST = 0.13; // 통로 옆 기둥 반지름만큼 안으로

const cut = (p: number[]) => hanokUnits(p).filter((u) => u.A > 1.1 && u.B > 0.9);
/** slim: 채로 나누기엔 얕은 궁궐 쪽문(앞뒤 2.8m가 안 됨)도 살짝 키워 한 채로 봄 */
export function unitsOf(b: number[], slim = false) {
  const p = b.slice(2), l = cut(p);
  if (l.length || !slim || p.length !== 8) return l;
  const cx = (p[0] + p[2] + p[4] + p[6]) / 4, cz = (p[1] + p[3] + p[5] + p[7]) / 4;
  const w = Math.min(Math.hypot(p[2] - p[0], p[3] - p[1]), Math.hypot(p[4] - p[2], p[5] - p[3]));
  return w < 2 ? l : cut(p.map((v, i) => (i % 2 ? cz + ((v - cz) * 2.85) / w : cx + ((v - cx) * 2.85) / w)));
}
/** 지도 윤곽에서 벽까지 들어온 크기 */
export const wallBox = (u: Unit, pal: number) => {
  const inset = pal ? 0.12 * u.B : 0.12;
  return { a: u.A - inset, c: u.B - inset };
};
/** 궁궐 전각 종류: 1 긴 행각, 2 전각·문(가운데 칸이 있게 홀수 칸) */
export const palOf = (u: Unit) => (u.A / u.B < 3.4 ? 2 : 1);
export const bays = (L: number, pal: number) => (pal > 1 ? 2 * Math.floor(L / 6.2) + 1 : Math.max(1, Math.floor(L / (pal ? 3.1 : 2.5) + 0.5)));
/** 회랑 안쪽 뒷벽이 들어온 두께, 회랑 바닥 높이 */
export const BACK = 0.16, PLINTH = 0.3, LEAF = 1.3; // LEAF 작은 문 문짝 너비

/** 지도에 걷는 길이 그려져 있지 않은 궁궐 문: [위도, 경도, 위도, 경도] 안팎을 잇는 짧은 선 */
export const DOORS: [number, number, number, number][] = [
  [37.578144, 126.979143, 37.578129, 126.979529], // 경복궁 건춘문
  [37.583438, 126.975545, 37.583637, 126.975493], // 경복궁 신무문
  [37.57772, 126.990018, 37.577985, 126.989943], // 창덕궁 돈화문
  [37.578475, 126.990327, 37.57854, 126.990655], // 창덕궁 진선문
  [37.578706, 126.9915, 37.578797, 126.991806], // 창덕궁 숙장문
  [37.578697, 126.991177, 37.57896, 126.991143], // 창덕궁 인정문
  [37.574394, 126.993708, 37.574277, 126.993648], // 종묘 정전 남신문
  [37.574588, 126.994481, 37.57454, 126.994627], // 종묘 정전 동문
  [37.575022, 126.993138, 37.574987, 126.993243], // 종묘 정전 서문
  [37.57558, 126.992504, 37.57547, 126.992427], // 종묘 영녕전 남신문
  [37.575608, 126.992894, 37.575546, 126.993032], // 종묘 영녕전 동문
  [37.575936, 126.992188, 37.575892, 126.992287], // 종묘 영녕전 서문
];

/** 끝이 맞닿은 길 선을 이어 붙임 (문 한가운데서 끊긴 선도 앞뒤로 지나간 것으로 보이게) */
export function joined(lines: { pts: number[]; cls: number }[]): { pts: number[] }[] {
  const key = (x: number, z: number) => Math.round(x * 2) + "," + Math.round(z * 2);
  const ends = new Map<string, { l: number; head: boolean }[]>();
  lines.forEach(({ pts: p, cls }, l) => {
    if (cls >= 0) return;
    for (const [k, head] of [[key(p[0], p[1]), true], [key(p[p.length - 2], p[p.length - 1]), false]] as const) ends.set(k, [...(ends.get(k) ?? []), { l, head }]);
  });
  const flip = (p: number[]) => {
    const r: number[] = [];
    for (let i = p.length - 2; i >= 0; i -= 2) r.push(p[i], p[i + 1]);
    return r;
  };
  /** p의 끝에서 가장 곧게 이어지는 선을 덧붙임 */
  const grow = (p: number[], used: Set<number>) => {
    for (let n = 0; n < 3; n++) {
      const e = p.length, x = p[e - 2], z = p[e - 1], dx = x - p[e - 4], dz = z - p[e - 3], L = Math.hypot(dx, dz) || 1;
      let best: number[] | null = null, bl = -1, bc = 0.5;
      for (const { l, head } of ends.get(key(x, z)) ?? []) {
        if (used.has(l)) continue;
        const q = head ? lines[l].pts : flip(lines[l].pts), ex = q[2] - q[0], ez = q[3] - q[1], c = (ex * dx + ez * dz) / L / (Math.hypot(ex, ez) || 1);
        if (c > bc) [best, bl, bc] = [q, l, c];
      }
      if (!best) break;
      used.add(bl);
      p = [...p, ...best.slice(2)];
    }
    return p;
  };
  return lines.map((l, i) => {
    if (l.cls >= 0 || l.pts.length > 40) return l;
    const used = new Set([i]);
    return { pts: flip(grow(flip(grow(l.pts, used)), used)) };
  });
}

/** 채 하나를 앞뒤로 가로지르는 길을 찾아 틀 칸을 정함 */
export function passOf(u: Unit, lines: { pts: number[] }[], yards: Yard[]): Pass | null {
  const { a, c } = wallBox(u, 1), cs = Math.cos(u.ang), sn = Math.sin(u.ang);
  const n = bays(a * 2, palOf(u)), bw = (a * 2) / n;
  const open = new Set<number>();
  const R = Math.hypot(a, c) + 1;
  for (const l of lines) {
    const p = l.pts;
    let side = 0, sx = 0;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const x0 = p[i] - u.cx, z0 = p[i + 1] - u.cz, x1 = p[i + 2] - u.cx, z1 = p[i + 3] - u.cz;
      if (Math.min(x0, x1) > R || Math.max(x0, x1) < -R || Math.min(z0, z1) > R || Math.max(z0, z1) < -R) {
        side = 0;
        continue;
      }
      const ax = x0 * cs + z0 * sn, az = -x0 * sn + z0 * cs, bx = x1 * cs + z1 * sn, bz = -x1 * sn + z1 * cs;
      const hits: [number, number, number][] = [];
      for (const s of [1, -1]) {
        const d = bz - az;
        if (Math.abs(d) < 1e-6) continue;
        const t = (s * c - az) / d;
        if (t >= 0 && t < 1) hits.push([t, s, ax + (bx - ax) * t]);
      }
      hits.sort((q, w) => q[0] - w[0]);
      for (const [, s, x] of hits) {
        if (Math.abs(x) > a - 0.3) side = 0; // 옆으로 비껴감
        else {
          if (side === -s && Math.abs(x - sx) < bw * 2.5) {
            const m = (x + sx) / 2, k = Math.max(0, Math.min(n - 1, Math.floor((m + a) / bw)));
            open.add(k);
          }
          side = s;
          sx = x;
        }
      }
    }
  }
  const f = { cx: u.cx, cz: u.cz, cs, sn };
  let side: -1 | 0 | 1 = 0;
  if (a / c > 2.2)
    for (const y of yards) for (const s of [1, -1] as const) if (!inRect(y, u.cx, u.cz, -1) && inRect(y, ...fromF(f, 0, s * (c + 1.6)), 0.4)) side = s;
  if (!open.size && !side) return null;
  const mid = (n - 1) / 2;
  const gate = !side && palOf(u) > 1 && n >= 3 && c >= 2.4 && [...open].some((k) => Math.abs(k - mid) <= 1);
  if (gate) {
    open.clear(); // 큰 문은 가운데 세 칸만
    for (let k = mid - 1; k <= mid + 1; k++) open.add(k);
  }
  const ks = [...open].sort((x, y) => x - y), runs: [number, number][] = [];
  for (const k of ks) {
    const l = runs[runs.length - 1];
    if (l && k <= l[1] + 1) l[1] = k;
    else runs.push([k, k]);
  }
  return { ...f, a, c, B: u.B, bw, runs, gate, open: side };
}

/** 통로 안인가 (앞뒤 문턱 0.9m까지, m만큼 넓게) */
export function inPass(p: Pass, x: number, z: number, m = 0) {
  const [l0, lz] = toF(p, x, z), lx = l0 + p.a;
  if (Math.abs(lz) > p.B + 0.9) return false;
  if (p.open && lz * p.open > BACK - p.c && Math.abs(l0) < p.a + 0.05) return true;
  for (const [k0, k1] of p.runs) if (lx > k0 * p.bw + POST - m && lx < (k1 + 1) * p.bw - POST + m) return true;
  return false;
}
