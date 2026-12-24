/**
 * 빈 필지 채우기: OpenStreetMap에 건물이 덜 들어간 동네(골목 옆 절반~9할이 빈 곳)에서
 * 길가 빈 땅을 동네 성격에 맞는 보통 건물로 채움 — 걸어보기 장면에서만 쓰고, 지도 화면·저장 데이터에는 넣지 않음.
 *
 * 1.5m 칸 그림에 길·건물·공원·주차장·광장·물·학교·공사장을 칠해 두고, 길을 따라가며 그 칸이 다 빈 네모만 건물로 삼음
 * (길을 막거나 있는 건물과 겹치지 않음). 같은 자리는 늘 같은 건물.
 */
import { at, hash, type Line, type StreetField } from "./field";
import { rasterize, type Mask } from "./shore";
import type { StreetZone } from "./zones";

const C = 1.5;
/** 넓은 마당·광장이 제 모습인 곳은 채우지 않음 */
const KEEP = new Set(["museum", "ddp", "sac", "cheonggye", "osiria", "lotte"]);

export function infill(f: StreetField): number[][] {
  const { data, hw, hd } = f;
  const n = Math.ceil((2 * hw) / C) + 1, m = Math.ceil((2 * hd) / C) + 1;
  const M: Mask = { x0: -hw, z0: -hd, cell: C, n, m, v: new Uint8Array(n * m) };
  const strip = (p: number[], w: number) => {
    for (let i = 0; i + 3 < p.length; i += 2) {
      const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = Math.hypot(dx, dz);
      if (L < 0.05) continue;
      const ux = (dx / L) * w, uz = (dz / L) * w;
      rasterize(M, [[p[i] - ux - uz, p[i + 1] - uz + ux, p[i + 2] + ux - uz, p[i + 3] + uz + ux, p[i + 2] + ux + uz, p[i + 3] + uz - ux, p[i] - ux + uz, p[i + 1] - uz - ux]], 1);
    }
  };
  for (const k of ["g", "h", "q", "p", "w"] as const) rasterize(M, data[k] ?? [], 1);
  rasterize(M, (data.u ?? []).filter((u) => u[0] >= 4), 1, 1);
  rasterize(M, data.b, 1, 2);
  rasterize(M, f.opt.lanes?.polys ?? [], 1);
  /** 길 가운데에서 건물 앞선까지 */
  const front = (l: Line) => (l.cls === 3 ? l.hw + 4.2 : l.cls === 2 ? l.hw + 2.9 : l.cls >= 0 ? l.hw + 0.5 : 1.7);
  for (const l of f.lines) strip(l.pts, front(l) - 0.1);
  for (const l of data.c ?? []) strip(l, 2.2);
  for (const l of data.k ?? []) strip(l, 1.6);

  // 둘레 건물 수(동네인가)와 높은 아파트 단지
  const near = new Map<number, number[]>();
  const K = (x: number, z: number) => (Math.floor(x / 60) + 512) * 1024 + Math.floor(z / 60) + 512;
  data.b.forEach((b) => {
    let x = 0, z = 0;
    const c = (b.length - 2) / 2;
    for (let k = 2; k + 1 < b.length; k += 2) {
      x += b[k] / c;
      z += b[k + 1] / c;
    }
    const e = near.get(K(x, z)), v = [x, z, b[0]];
    if (e) e.push(...v);
    else near.set(K(x, z), v);
  });
  const around = (x: number, z: number) => {
    let c = 0, tall = false;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const l = near.get(K(x + i * 60, z + j * 60));
        if (!l) continue;
        for (let k = 0; k < l.length; k += 3) {
          const d = Math.hypot(l[k] - x, l[k + 1] - z);
          if (d < 80) c++;
          if (d < 55 && l[k + 2] > 34) tall = true;
        }
      }
    return { c, tall };
  };
  // 자리 성격은 8m 칸마다 한 번만 셈 (큰 동네는 이 셈이 준비 시간의 절반이었음)
  const sites = new Map<number, { zn: StreetZone; u: number; c: number; no: boolean }>();
  const site = (x: number, z: number) => {
    const gx = Math.round(x / 8), gz = Math.round(z / 8), k = (gx + 2048) * 4096 + gz + 2048;
    let e = sites.get(k);
    if (e) return e;
    const px = gx * 8, pz = gz * 8, zn = f.zone(px, pz), u = f.use(px, pz);
    let c = 0, no = KEEP.has(zn.id) || (!!f.shore && f.shore.d(px, pz) < (f.opt.city === "seoul" ? 24 : 34)) || (!!f.over && f.over.gap(px, pz) < 14) || f.cleared(px, pz);
    if (!no) {
      const a = around(px, pz);
      c = a.c;
      no = a.tall && u !== 2 && zn.look !== "young" && zn.look !== "market"; // 아파트 단지 마당
    }
    sites.set(k, (e = { zn, u, c, no }));
    return e;
  };
  /** 네모(가운데·방향·반너비·반깊이)가 다 비었나. 비었으면 칠함 */
  const take = (cx: number, cz: number, ux: number, uz: number, a: number, b: number) => {
    const na = Math.ceil((2 * a + 1) / 1.4), nb = Math.ceil((2 * b + 1) / 1.4), hit: number[] = [];
    for (let i = 0; i <= na; i++)
      for (let j = 0; j <= nb; j++) {
        const p = -a - 0.5 + ((2 * a + 1) * i) / na, q = -b - 0.35 + ((2 * b + 0.8) * j) / nb;
        const x = Math.round((cx + ux * p - uz * q + hw) / C), z = Math.round((cz + uz * p + ux * q + hd) / C);
        if (x < 2 || z < 2 || x > n - 3 || z > m - 3) return false;
        const k = z * n + x;
        if (M.v[k]) return false;
        hit.push(k);
      }
    for (const k of hit) M.v[k] = 1;
    return true;
  };

  const out: number[][] = [];
  const order = f.lines.map((_, i) => i).filter((i) => f.lines[i].cls >= 0 && f.lines[i].len > 9);
  order.sort((a, b) => f.lines[b].cls - f.lines[a].cls || a - b);
  for (const li of order) {
    const l = f.lines[li];
    for (const sd of [1, -1])
      for (const row of l.cls >= 1 ? [0, 1] : [0]) {
        for (let s = 2, t = 0; s < l.len - 2; t++) {
          const H = (k: number) => hash(li * 977 + (sd + 2) * 131 + row * 53 + t * 17 + k);
          const p = at(l, s), nx = p.dz * sd, nz = -p.dx * sd;
          const px = p.x + nx * (front(l) + 6), pz = p.z + nz * (front(l) + 6);
          const { zn, u, c, no } = site(px, pz);
          // 동네인가: 토지 용도가 주거·상업·공업이거나, 주택가 길이거나, 둘레에 건물이 있거나
          const town = zn.look === "choga" ? true : f.opt.dem ? c > 3 && l.w >= 6 : l.w === 5 ? (u > 0 && u < 4 && c > 1) || c > 4 : l.cls >= 2 ? (u > 0 && u < 4) || c > 3 : l.w >= 6 && l.w <= 8;
          if (!town || no || (zn.look === "glass" && l.cls >= 2) || H(1) < 0.06) {
            s += 9;
            continue;
          }
          const S = lotSize(l, zn, u, H);
          let done = 0;
          for (const [kw, kd] of [[1, 1], [0.72, 1], [0.62, 0.74], [0.46, 0.66]]) {
            const w = Math.max(5.2, S.w * kw), d = Math.max(5.4, S.d * kd), back = S.back + (row ? S.d + 2.2 + H(2) * 2 : 0);
            const q = at(l, Math.min(l.len, s + w / 2)), mx = q.dz * sd, mz = -q.dx * sd;
            if (s + w > l.len + 1.5) continue;
            const o = front(l) + back + d / 2, cx = q.x + mx * o, cz = q.z + mz * o;
            if (slope(f, cx, cz) > (f.opt.dem ? 0.26 : 0.5) || f.cleared(cx, cz)) break;
            if (!take(cx, cz, q.dx, q.dz, w / 2, d / 2)) continue;
            const A = w / 2, B = d / 2, P: number[] = [];
            const pt = (a: number, b: number) => P.push(+(cx + q.dx * a + mx * b).toFixed(1), +(cz + q.dz * a + mz * b).toFixed(1));
            // 넷 중 하나는 뒤쪽 모서리를 접은 ㄱ자 (네모만 줄지으면 장난감 같아서)
            pt(-A, -B);
            pt(A, -B);
            if (H(3) < 0.27 && w > 8 && d > 8) {
              pt(A, B * 0.2);
              pt(A * 0.3, B * 0.2);
              pt(A * 0.3, B);
            } else pt(A, B);
            pt(-A, B);
            out.push([S.h, 0, ...P]);
            done = w;
            break;
          }
          s += done ? done + 0.9 + H(4) * (l.cls >= 2 ? 1 : 1.6) : 3;
        }
      }
  }
  return out;
}

function slope(f: StreetField, x: number, z: number) {
  const H = f.opt.heightAt;
  return Math.hypot(H(x + 7, z) - H(x - 7, z), H(x, z + 7) - H(x, z - 7)) / 14;
}

/** 필지 크기와 건물 높이: 큰길일수록 크고 높게, 달동네는 작고 낮게 */
function lotSize(l: Line, z: StreetZone, use: number, H: (k: number) => number) {
  const r = (a: number, b: number, k: number) => a + (b - a) * H(k);
  let w: number, d: number, fl: number, back = r(0.2, 1.1, 14);
  if (z.look === "village" || z.look === "jeju" || z.look === "choga") [w, d, fl, back] = [r(8, 12.5, 10), r(6.6, 8.6, 11), H(12) < 0.8 ? 1 : 2, r(2.4, 6, 14)];
  else if (z.look === "pastel" || z.look === "white") [w, d, fl] = [r(5.8, 8.6, 10), r(5.8, 8, 11), H(12) < 0.55 ? 1 : 2];
  else if (use === 3) [w, d, fl] = [r(14, 26, 10), r(11, 18, 11), H(12) < 0.5 ? 1 : 2 + Math.floor(H(13) * 2)];
  else if (l.cls === 3) [w, d, fl, back] = [r(13, 24, 10), r(12, 18, 11), 5 + Math.floor(H(12) * H(13) * 12), r(0, 1.6, 14)];
  else if (l.cls === 2) [w, d, fl] = [r(10, 17, 10), r(10, 14, 11), 3 + Math.floor(H(12) * 4)];
  else [w, d, fl] = [r(7.6, 13, 10), r(8, 11.5, 11), 2 + Math.floor(H(12) * (use === 1 || z.id === "home" ? 3 : 2.7))];
  let h = fl * 3.2 + 1;
  if (z.maxH && l.cls < 2) h = Math.min(h, z.maxH);
  return { w, d, h: Math.round(h * 10) / 10, back };
}
