/**
 * 시장 통로 셈: 지역 지도에서 시장 길을 찾아
 * - 통로와 겹치는 건물을 잘라 길을 내고, 가게 칸(bay)을 양옆에 나누고, 뒤가 빈 자리엔 시장 건물을 세움
 * - 통로를 지나던 찻길은 걷는 길로 바꿈 (시장 안엔 차가 없음)
 * 모두 걸어보기에서만 쓰는 복사본에 하는 일이고, 지도 자료는 그대로 둠.
 */
import type { AreaData } from "../../areaData";
import { toLocal } from "@/lib/areas";
import { hash, inPoly } from "../field";
import type { Trade } from "./board";
import { MARKETS, type LaneDef, type MarketDef, type RoofKind } from "./list";

export interface Bay {
  lane: Lane;
  /** 어느 쪽 (+1 왼쪽 −1 오른쪽, 0 가운데 좌판) */
  sd: number;
  /** 통로를 따라 잰 가운데 자리와 너비 */
  s: number;
  w: number;
  /** 가게 깊이 (0이면 난전), 통로로 내민 진열 깊이 */
  D: number;
  disp: number;
  trade: Trade;
  /** 씨앗 */
  k: number;
  /** 앞선 가운데 자리와 방향 (손님 쪽을 봄) */
  x: number;
  z: number;
  ry: number;
  /** 옆 칸이 없어 옆벽이 드러나는 쪽 */
  l: boolean;
  r: boolean;
  /** 가운데 놓이는 것의 종류 */
  mid?: "isle" | "cart" | "bench";
}
export interface Lane {
  m: MarketDef;
  d: LaneDef;
  id: number;
  pts: number[];
  cum: number[];
  len: number;
  half: number;
  /** 가게 앞선까지 (좌대 시장은 좌대 앞까지) */
  front: number;
  D: number;
  roof: RoofKind;
  bays: Bay[];
  /** 지붕·바닥을 끊는 자리 (큰길이 지나감) */
  breaks: [number, number][];
  /** 둘레 네모 [x0, z0, x1, z1] */
  box: [number, number, number, number];
}
type V2 = [number, number];
const HALF: Record<number, number> = { 18: 8.2, 14: 6.8, 11: 4.3, 8: 3.1, 7: 2.9, 6: 2.6, 5: 1.9, 3: 1.3 };

/** 통로 위 s미터 자리: [x, z, 방향 x, 방향 z] */
export function on(l: { pts: number[]; cum: number[] }, s: number): [number, number, number, number] {
  const c = l.cum;
  let k = 1;
  while (k < c.length - 1 && c[k] < s) k++;
  const L = c[k] - c[k - 1] || 1, u = (s - c[k - 1]) / L, p = l.pts, i = (k - 1) * 2;
  const dx = (p[i + 2] - p[i]) / L, dz = (p[i + 3] - p[i + 1]) / L;
  return [p[i] + dx * L * u, p[i + 1] + dz * L * u, dx, dz];
}
/** 통로 둘레 네모에서 m 안인가 (먼 것은 빨리 거름) */
const nearBox = (l: Lane, x: number, z: number, m: number) => x > l.box[0] - m && z > l.box[1] - m && x < l.box[2] + m && z < l.box[3] + m;
/** 통로에서 잰 자리: [앞으로 s, 옆으로 o (왼쪽 +)]. 끝을 벗어나면 s가 0보다 작거나 len보다 큼 */
export function off(l: Lane, x: number, z: number): [number, number] {
  let best = 1e9, S = -1e9, O = 1e9;
  const p = l.pts;
  for (let i = 0, k = 0; i + 3 < p.length; i += 2, k++) {
    const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
    const t = (x - p[i]) * ux + (z - p[i + 1]) * uz, t0 = Math.max(i ? 0 : -1e9, Math.min(i + 5 > p.length ? 1e9 : L, t));
    const q = Math.max(0, Math.min(L, t)), d = Math.hypot(p[i] + ux * q - x, p[i + 1] + uz * q - z);
    if (d < best) {
      best = d;
      S = l.cum[k] + t0;
      O = (x - p[i]) * uz - (z - p[i + 1]) * ux;
      if (t0 !== t) O = Math.sign(O || 1) * d;
    }
  }
  return [S, O];
}
/** 다각형에서 nx·x + nz·z >= d 쪽만 */
function half(p: number[], nx: number, nz: number, d: number) {
  const out: number[] = [];
  const put = (x: number, z: number) => {
    const n = out.length;
    if (!n || Math.hypot(out[n - 2] - x, out[n - 1] - z) > 0.05) out.push(x, z);
  };
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const a = nx * p[j] + nz * p[j + 1] - d, b = nx * p[i] + nz * p[i + 1] - d;
    if (a >= 0 !== b >= 0) put(p[j] + ((p[i] - p[j]) * a) / (a - b), p[j + 1] + ((p[i + 1] - p[j + 1]) * a) / (a - b));
    if (b >= 0) put(p[i], p[i + 1]);
  }
  if (out.length > 3 && Math.hypot(out[0] - out[out.length - 2], out[1] - out[out.length - 1]) < 0.05) out.length -= 2;
  return out.length >= 6 ? out : null;
}
const areaOf = (p: number[]) => {
  let a = 0;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1];
  return Math.abs(a) / 2;
};
const roundOf = (p: number[]) => {
  let l = 0;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) l += Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1]);
  return l;
};
const boxOf = (p: number[]): [number, number, number, number] => {
  const b: [number, number, number, number] = [1e9, 1e9, -1e9, -1e9];
  for (let i = 0; i + 1 < p.length; i += 2) {
    b[0] = Math.min(b[0], p[i]);
    b[1] = Math.min(b[1], p[i + 1]);
    b[2] = Math.max(b[2], p[i]);
    b[3] = Math.max(b[3], p[i + 1]);
  }
  return b;
};
interface Rect {
  x: number;
  z: number;
  ux: number;
  uz: number;
  a: number;
  b0: number;
  b1: number;
}
/** 네모 안인가: 옆으로 a, 뒤로 b0~b1 */
const inR = (r: Rect, x: number, z: number, pad = 0) => {
  const dx = x - r.x, dz = z - r.z, p = dx * r.ux + dz * r.uz, q = dx * -r.uz + dz * r.ux;
  return Math.abs(p) < r.a + pad && q > r.b0 - pad && q < r.b1 + pad;
};

export class Lanes {
  readonly lanes: Lane[] = [];
  readonly data: AreaData;
  /** 길 선 → 사람이 다니는 띠 [안, 밖] */
  readonly free = new Map<number[], [number, number]>();
  /** 시장이 차지한 자리 (빈 터 채우기에서 뺌) */
  readonly polys: number[][] = [];

  static make(data: AreaData, origin: [number, number], hw: number, hd: number) {
    const L = new Lanes(data, origin, hw, hd);
    return L.lanes.length ? L : null;
  }
  private constructor(data: AreaData, origin: [number, number], private hw: number, private hd: number) {
    this.data = data;
    for (const m of MARKETS) {
      const [cx, cz] = toLocal(m.at[0], m.at[1], origin);
      if (Math.abs(cx) > hw + 120 || Math.abs(cz) > hd + 120) continue;
      for (const d of m.lanes) this.clip(m, d, cx, cz);
    }
    if (!this.lanes.length) return;
    this.roads();
    this.wet = (data.w ?? []).filter((w) => {
      const b = boxOf(w);
      return this.lanes.some((l) => l.box[0] - 16 < b[2] && l.box[2] + 16 > b[0] && l.box[1] - 16 < b[3] && l.box[3] + 16 > b[1]);
    });
    for (const l of this.lanes) this.divide(l);
    this.cross();
    const b = this.cut();
    b.push(...this.fill(b));
    this.data = { ...data, b, r: this.r2 };
  }
  /** 지도 안에 든 부분만 */
  private clip(m: MarketDef, d: LaneDef, cx: number, cz: number) {
    let pts: number[] = [];
    const X = this.hw - 5, Z = this.hd - 5, ok = (x: number, z: number) => Math.abs(x) < X && Math.abs(z) < Z;
    const flush = () => {
      const cum = [0];
      for (let i = 2; i + 1 < pts.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
      const len = cum[cum.length - 1], half = d.w / 2;
      const flat = d.m === "ground" || d.m === "stand" || d.m === "cart2";
      if (len > 12) this.lanes.push({ m, d, id: this.lanes.length, pts, cum, len, half, front: d.m === "stand" ? 1.95 : half, D: flat ? 0 : d.r === "hall" || m.roof === "hall" ? 2.2 : (d.r ?? m.roof) === "open" ? 2 : 2.5, roof: d.r ?? m.roof, bays: [], breaks: [], box: boxOf(pts) });
      pts = [];
    };
    for (let i = 0; i + 1 < d.p.length; i += 2) {
      const x = d.p[i] + cx, z = d.p[i + 1] + cz;
      if (i) {
        // 지도 밖으로 나가는 선은 가장자리에서 끊음
        const x0 = d.p[i - 2] + cx, z0 = d.p[i - 1] + cz, n = Math.ceil(Math.hypot(x - x0, z - z0));
        let was = ok(x0, z0);
        for (let k = 1; k <= n; k++) {
          const px = x0 + ((x - x0) * k) / n, pz = z0 + ((z - z0) * k) / n, now = ok(px, pz);
          if (now && !was) pts.push(px, pz);
          else if (!now && was) {
            pts.push(px, pz);
            flush();
          }
          was = now;
        }
      }
      if (ok(x, z)) pts.push(x, z);
    }
    flush();
  }

  /** 통로 안을 지나는 길은 지우고(큰길은 그대로), 통로를 걷는 길로 넣음 */
  private r2: number[][] = [];
  /** 큰길·옆 골목 선분 [ax, az, bx, bz, 반너비, 큰길] */
  private sg = new Map<number, [number, number, number, number, number, boolean][]>();
  private key = (x: number, z: number) => (Math.floor(x / 16) + 1024) * 4096 + Math.floor(z / 16) + 1024;
  /** 시장 둘레 길만 16m 칸에 담음 */
  private seg(s: [number, number, number, number, number, boolean]) {
    const b = boxOf(s.slice(0, 4) as number[]), m = 13;
    if (!this.lanes.some((l) => l.box[0] - 24 < b[2] && l.box[2] + 24 > b[0] && l.box[1] - 24 < b[3] && l.box[3] + 24 > b[1])) return;
    for (let i = Math.floor((b[0] - m) / 16); i <= Math.floor((b[2] + m) / 16); i++)
      for (let j = Math.floor((b[1] - m) / 16); j <= Math.floor((b[3] + m) / 16); j++) {
        if (dist(i * 16 + 8, j * 16 + 8, s[0], s[1], s[2], s[3]) > 11.4 + m) continue;
        const k = this.key(i * 16 + 1, j * 16 + 1);
        (this.sg.get(k) ?? this.sg.set(k, []).get(k)!).push(s);
      }
  }
  private segsAt(x: number, z: number) {
    return this.sg.get(this.key(x, z)) ?? [];
  }
  private roads() {
    const joints: Map<number, V2[]> = new Map(), out = this.r2;
    for (const r of this.data.r) {
      const w = r[0], big = w >= 10;
      let cur: number[] = [];
      const end = () => {
        if (cur.length >= 4 && Math.hypot(cur[0] - cur[cur.length - 2], cur[1] - cur[cur.length - 1]) + cur.length > 7) {
          out.push([w, ...cur]);
          for (let i = 0; i + 3 < cur.length; i += 2) this.seg([cur[i], cur[i + 1], cur[i + 2], cur[i + 3], HALF[w] ?? w * 0.42, big]);
        }
        cur = [];
      };
      const inside = (x: number, z: number, dx: number, dz: number) => {
        for (const l of this.lanes) {
          if (w >= 14 || !nearBox(l, x, z, 9)) continue;
          const [s, o] = off(l, x, z), D = l.d.m === "stand" ? 0 : l.D;
          if (s < -0.4 || s > l.len + 0.4 || Math.abs(o) > l.half + D + 0.4) continue;
          const [, , ux, uz] = on(l, Math.max(0, Math.min(l.len, s)));
          const along = Math.abs(ux * dx + uz * dz);
          if (big ? along > 0.95 && Math.abs(o) < 2.5 : Math.abs(o) < l.half + 0.6 || along < 0.8) return l;
        }
        return null;
      };
      let was: Lane | null = null;
      for (let i = 1; i + 3 < r.length; i += 2) {
        const ax = r[i], az = r[i + 1], bx = r[i + 2], bz = r[i + 3], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.5)), dx = (bx - ax) / (L || 1), dz = (bz - az) / (L || 1);
        for (let k = i > 1 ? 1 : 0; k <= n; k++) {
          const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n, now = inside(x, z, dx, dz);
          if (now ? !was : was || !cur.length || k === n) {
            const lane = now ?? was;
            cur.push(x, z);
            // 끊긴 골목 끝을 통로에 이어 줌
            if (lane && (now || was)) {
              const [s] = off(lane, x, z), q = on(lane, Math.max(0, Math.min(lane.len, s)));
              const j = joints.get(lane.id) ?? [];
              j.push([Math.max(0, Math.min(lane.len, s)), 0]);
              joints.set(lane.id, j);
              if (Math.hypot(q[0] - x, q[1] - z) > 1) out.push([3, x, z, q[0], q[1]]);
            }
          }
          if (now && !was) end();
          was = now;
        }
      }
      end();
    }
    // 통로끼리 만나는 자리
    for (const a of this.lanes)
      for (const b of this.lanes) {
        if (a === b) continue;
        for (const s of [0, a.len]) {
          const [x, z] = on(a, s), [t, o] = off(b, x, z);
          if (t > -3 && t < b.len + 3 && Math.abs(o) < b.half + b.D + 1) {
            const u = Math.max(0, Math.min(b.len, t)), q = on(b, u), j = joints.get(b.id) ?? [];
            j.push([u, 0]);
            joints.set(b.id, j);
            if (Math.hypot(q[0] - x, q[1] - z) > 1) out.push([3, x, z, q[0], q[1]]);
          }
        }
      }
    for (const l of this.lanes) {
      const S = [...l.cum, ...(joints.get(l.id) ?? []).map((v) => v[0])].sort((p, q) => p - q);
      const r = [3];
      let last = -9;
      for (const s of S) {
        if (s - last < 0.7 && s < l.len - 0.01) continue;
        const [x, z] = on(l, s);
        r.push(x, z);
        last = s;
      }
      const mid = l.d.m === "isle" ? 1.75 : l.d.m === "bench" ? 1.3 : l.d.m === "cart" ? 0.9 : 0.3;
      this.free.set(r, [mid, Math.max(mid + 0.4, l.front - (l.d.m === "stand" ? 0.5 : l.d.m === "ground" ? 2.0 : 1.55))]);
      out.push(r);
      // 큰길이 가로지르면 지붕을 끊음
      let from = -1;
      for (let s = 0; s <= l.len + 0.5; s += 0.5) {
        const [x, z] = on(l, Math.min(s, l.len)), hit = s <= l.len && this.segsAt(x, z).some(([ax, az, bx, bz, h, big]) => big && dist(x, z, ax, az, bx, bz) < h + 2.6);
        if (hit && from < 0) from = s;
        else if (!hit && from >= 0) {
          l.breaks.push([from - 0.5, s]);
          from = -1;
        }
      }
    }
  }
  private taken: Rect[] = [];
  private wet: number[][] = [];
  /** 가게 칸이 설 수 있나 (다른 통로·골목·물·먼저 놓인 칸과 겹치지 않게) */
  private room(l: Lane, r: Rect, self: boolean) {
    const taken = this.taken.filter((t) => Math.abs(t.x - r.x) + Math.abs(t.z - r.z) < 14);
    for (const u of [-1, -0.34, 0.34, 1])
      for (const v of [0.05, 0.5, 1]) {
        const p = u * (r.a - 0.05), q = r.b0 + (r.b1 - r.b0) * v, x = r.x + r.ux * p - r.uz * q, z = r.z + r.uz * p + r.ux * q;
        if (Math.abs(x) > this.hw - 3 || Math.abs(z) > this.hd - 3) return false;
        for (const o of this.lanes) {
          if ((o === l && self) || !nearBox(o, x, z, 9)) continue;
          const [s, t] = off(o, x, z);
          if (s > -1.2 && s < o.len + 1.2 && Math.abs(t) < (o === l ? o.front - 0.3 : o.d.m === "stand" ? o.front : o.half + 0.1)) return false;
        }
        for (const [ax, az, bx, bz, h, big] of this.segsAt(x, z)) if (dist(x, z, ax, az, bx, bz) < h + (big ? 1.6 : 0.25)) return false;
        if (this.wet.some((w) => inPoly(w, x, z))) return false;
        if (taken.some((t) => inR(t, x, z, -0.04))) return false;
      }
    return !taken.some((t) => inR(r, t.x - t.uz * 0.3, t.z + t.ux * 0.3, -0.05));
  }
  /** 양옆을 가게 칸으로 나눔 */
  private divide(l: Lane) {
    const { d } = l, K = (i: number) => hash(l.id * 7919 + i * 131 + l.m.id.length * 17);
    const run = d.m === "isle" && d.side ? d.side : d.t;
    const cutAt = (s: number, w: number) => l.breaks.some(([a, b]) => s + w / 2 > a && s - w / 2 < b);
    for (const sd of d.one ? [1] : [1, -1]) {
      let i = 0;
      for (let s = 0.35; s < l.len - 1.6; ) {
        const h = K(i * 3 + (sd > 0 ? 0 : 1) + 11), stall = d.m === "stand" || d.m === "ground" || d.m === "cart2";
        const W = d.m === "cart2" ? 3.1 : stall ? 2.6 + h * 1.2 : 2.7 + h * 1.1;
        // 같은 물건을 두세 칸 잇고 다음 물건으로
        const j = Math.floor(s / (stall ? 8.5 : 6.6)) + (sd > 0 ? 0 : 3);
        const trade = run[(j + (sd > 0 ? 0 : 2)) % run.length];
        const [x, z, ux, uz] = on(l, s + W / 2), F = d.m === "stand" ? l.front : l.half;
        const nx = uz * sd, nz = -ux * sd; // 바깥쪽
        // 네모의 b축(−uz, ux)이 바깥을 보게
        const R = (D: number): Rect => ({ x: x + nx * F, z: z + nz * F, ux: nz, uz: -nx, a: W / 2, b0: 0, b1: D });
        i++;
        if (cutAt(s + W / 2, W)) {
          s += 0.8;
          continue;
        }
        let D = -1;
        for (const q of l.D ? [l.D, l.D * 0.66, 0.9] : [0.4]) {
          const r = R(d.m === "stand" ? l.half - F : q);
          if (!this.room(l, r, false)) continue;
          this.taken.push(r);
          D = l.D ? q : 0;
          break;
        }
        if (D < 0) {
          s += 0.8;
          continue;
        }
        const need = d.m === "isle" ? 3 : d.m === "cart" ? 2.4 : d.m === "bench" ? 2.6 : 1.35;
        const disp = stall ? (d.m === "ground" ? Math.min(1.7, F - 1.6) : 0) : Math.max(0.25, Math.min(DISP[trade] ?? 0.8, F - need));
        l.bays.push({ lane: l, sd, s: s + W / 2, w: W, D, disp, trade, k: l.id * 1000 + i * 2 + (sd > 0 ? 1 : 0), x: x + nx * F, z: z + nz * F, ry: Math.atan2(-nx, -nz), l: true, r: true });
        s += W + (stall ? (d.m === "cart2" ? 0.7 : 0.25) : 0);
      }
    }
    // 이웃 칸
    for (const a of l.bays) for (const b of l.bays) if (a !== b && a.sd === b.sd && Math.abs(Math.abs(a.s - b.s) - (a.w + b.w) / 2) < 0.12) {
      if (b.s > a.s === a.sd > 0) a.r = false;
      else a.l = false;
    }
    // 가운데
    const mid = d.m;
    if (mid !== "isle" && mid !== "cart" && mid !== "bench") return;
    const list = mid === "cart" ? (d.cart ?? d.t) : d.t;
    const W = mid === "isle" ? 3.3 : mid === "cart" ? 2.1 : 2.6;
    let n = 0;
    for (let s = mid === "isle" ? 3 : 7; s + W < l.len - 2.5; ) {
      const c = s + W / 2, [x, z, ux, uz] = on(l, c), r: Rect = { x, z, ux, uz, a: W / 2 + 0.8, b0: -1.3, b1: 1.3 };
      const [ax, az] = on(l, s), bend = Math.abs((x - ax) * uz - (z - az) * ux) > 0.12;
      if (cutAt(c, W + 3) || bend || this.lanes.some((o) => o !== l && nearBox(o, x, z, 9) && Math.abs(off(o, x, z)[1]) < o.half + W / 2 + 0.7 && within(o, x, z)) || !this.roomMid(r)) {
        s += 1;
        continue;
      }
      l.bays.push({ lane: l, sd: 0, s: c, w: W, D: 0, disp: 0, trade: list[Math.floor(n / (mid === "isle" ? 2 : 1)) % list.length], k: l.id * 1000 + 500 + n, x, z, ry: Math.atan2(-uz, ux) + (n % 2 && mid === "cart" ? Math.PI : 0), l: true, r: true, mid });
      n++;
      s += W + (mid === "isle" ? (n % 4 ? 0.35 : 2.4) : mid === "cart" ? 7 + K(n + 900) * 8 : 9 + K(n + 900) * 5);
    }
  }
  /** 먹자골목이 엇갈리는 네거리 한가운데 좌판 */
  private cross() {
    for (const a of this.lanes)
      for (const b of this.lanes) {
        if (a.id >= b.id || a.m !== b.m || a.half < 3.6 || b.half < 3.6 || (a.d.m !== "isle" && b.d.m !== "isle")) continue;
        let was = 0;
        for (let s = 0; s <= a.len; s += 0.5) {
          const [x, z, ux, uz] = on(a, s), [t, o] = off(b, x, z), sg = Math.sign(o);
          if (was && sg !== was && s > 6 && s < a.len - 6 && t > 6 && t < b.len - 6 && !a.bays.some((q) => q.mid && Math.hypot(q.x - x, q.z - z) < 3.4) && !b.bays.some((q) => q.mid && Math.hypot(q.x - x, q.z - z) < 3.4)) {
            const l = a.d.m === "isle" ? a : b;
            l.bays.push({ lane: l, sd: 0, s: l === a ? s : t, w: 2.5, D: 0, disp: 0, trade: l.d.t[(a.id + b.id) % l.d.t.length], k: a.id * 1000 + 900 + b.id, x, z, ry: Math.atan2(-uz, ux), l: true, r: true, mid: "isle" });
          }
          was = sg || was;
        }
      }
  }
  private roomMid(r: Rect) {
    for (const [ax, az, bx, bz, h] of this.segsAt(r.x, r.z)) if (dist(r.x, r.z, ax, az, bx, bz) < h + r.a) return false;
    return true;
  }

  /** 통로마다 비울 네모들 (가게 깊이까지) */
  private strips(l: Lane) {
    const out: Rect[] = [], p = l.pts, D = l.d.m === "stand" ? 0.2 : l.D ? l.D : 0.3;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = Math.hypot(dx, dz);
      if (L < 0.3) continue;
      const e0 = i ? 0.6 : 0, e1 = i + 5 < p.length ? 0.6 : 0, W = l.half + D, w1 = l.d.one ? l.half : W;
      // one: 왼쪽(+)에만 가게
      out.push({ x: p[i] + (dx / L) * ((L + e1 - e0) / 2), z: p[i + 1] + (dz / L) * ((L + e1 - e0) / 2), ux: dx / L, uz: dz / L, a: (L + e0 + e1) / 2, b0: -W, b1: w1 });
    }
    return out;
  }
  private cut() {
    // 시장 둘레 건물만 자르고 나머지는 그대로
    const far: number[][] = [];
    let any = this.data.b.filter((b) => {
      const q = boxOf(b.slice(2)), hit = this.lanes.some((l) => l.box[0] - 9 < q[2] && l.box[2] + 9 > q[0] && l.box[1] - 9 < q[3] && l.box[3] + 9 > q[1]);
      if (!hit) far.push(b);
      return hit;
    });
    for (const l of this.lanes)
      for (const r of this.strips(l)) {
        const nx = -r.uz, nz = r.ux, o = nx * r.x + nz * r.z, t = r.ux * r.x + r.uz * r.z, R = Math.hypot(r.a, r.b1, r.b0);
        const c = (p: number, q: number): V2 => [r.x + r.ux * p + nx * q, r.z + r.uz * p + nz * q];
        this.polys.push([...c(-r.a, r.b0), ...c(r.a, r.b0), ...c(r.a, r.b1), ...c(-r.a, r.b1)]);
        any = any.flatMap((b) => {
          let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
          for (let k = 2; k + 1 < b.length; k += 2) {
            x0 = Math.min(x0, b[k]);
            x1 = Math.max(x1, b[k]);
            z0 = Math.min(z0, b[k + 1]);
            z1 = Math.max(z1, b[k + 1]);
          }
          if (x0 > r.x + R || x1 < r.x - R || z0 > r.z + R || z1 < r.z - R) return [b];
          const p = b.slice(2), mid = half(p, nx, nz, o + r.b0), core = mid && half(mid, -nx, -nz, -(o + r.b1));
          const hit = core && half(core, r.ux, r.uz, t - r.a), both = hit && half(hit, -r.ux, -r.uz, -(t + r.a));
          if (!both || areaOf(both) < 0.4) return [b];
          if (b[1] === 2 || (l.d.m === "stand" && areaOf(both) > areaOf(p) * 0.25)) return []; // 지붕만 있는 차양·장옥은 시장 지붕으로 대신
          const rest = [half(p, nx, nz, o + r.b1), half(p, -nx, -nz, -(o + r.b0)), half(core!, -r.ux, -r.uz, -(t - r.a)), half(core!, r.ux, r.uz, t + r.a)];
          return rest.filter((v): v is number[] => !!v && areaOf(v) > 8 && areaOf(v) / roundOf(v) > 0.55).map((v) => [b[0], b[1] === 1 ? 0 : b[1], ...v]);
        });
      }
    return far.concat(any);
  }
  /** 가게 뒤가 빈 자리엔 두세 층 시장 건물을 세움 (지도에 건물이 빠진 동네) */
  private fill(b: number[][]) {
    const out: number[][] = [], G = new Map<number, number[][]>(), K = (x: number, z: number) => (Math.floor(x / 40) + 512) * 1024 + Math.floor(z / 40) + 512;
    const reg = (p: number[]) => {
      const ks = new Set<number>();
      for (let k = 2; k + 1 < p.length; k += 2) for (const [i, j] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]]) ks.add(K(p[k] + i, p[k + 1] + j));
      ks.forEach((k) => (G.get(k) ?? G.set(k, []).get(k)!).push(p));
    };
    b.forEach(reg);
    const busy = (x: number, z: number) => (G.get(K(x, z)) ?? []).some((p) => inPoly(p, x, z, 2));
    for (const l of this.lanes) {
      if (!l.D || l.d.para) continue;
      for (const sd of l.d.one ? [1] : [1, -1]) {
        const L = l.bays.filter((q) => q.sd === sd && q.D > 1.5);
        for (let i = 0; i < L.length; ) {
          let n = 1;
          while (n < 4 && i + n < L.length && L[i + n].s - L[i + n - 1].s < 4.2 && Math.abs(Math.sin(L[i + n].ry - L[i].ry)) < 0.06) n++;
          for (; n > 0; n--) {
            const a = L[i], e = L[i + n - 1], s0 = a.s - a.w / 2, s1 = e.s + e.w / 2, [x, z, ux, uz] = on(l, (s0 + s1) / 2), nx = uz * sd, nz = -ux * sd;
            const hw = (s1 - s0) / 2 - 0.03, b0 = l.half + Math.min(...L.slice(i, i + n).map((q) => q.D)) + 0.02, h = hash(a.k * 31);
            const c = (p: number, q: number): V2 => [x + ux * p + nx * q, z + uz * p + nz * q];
            let D = 0;
            for (const q of [7, 5, 3.2]) {
              let ok = true;
              for (let u = -1; u <= 1 && ok; u += 0.25)
                for (let v = 0.12; v <= 1.05 && ok; v += 0.22) {
                  const [px, pz] = c(u * hw, b0 + v * q);
                  if (Math.abs(px) > this.hw - 2 || Math.abs(pz) > this.hd - 2 || busy(px, pz) || this.lanes.some((o) => o !== l && nearBox(o, px, pz, 9) && within(o, px, pz) && Math.abs(off(o, px, pz)[1]) < o.half + (o.d.m === "stand" ? 0 : o.D))) ok = false;
                  else if (this.segsAt(px, pz).some(([ax, az, bx, bz, r]) => dist(px, pz, ax, az, bx, bz) < r + 0.5) || this.wet.some((w) => inPoly(w, px, pz))) ok = false;
                }
              if (ok) {
                D = q;
                break;
              }
            }
            if (!D) continue;
            const p = [6.6 + Math.floor(h * 2.4) * 2.9, 0, ...c(-hw, b0), ...c(hw, b0), ...c(hw, b0 + D), ...c(-hw, b0 + D)].map((v) => +v.toFixed(2));
            out.push(p);
            reg(p);
            break;
          }
          i += Math.max(1, n);
        }
      }
    }
    return out;
  }

  /** 가장 가까운 통로: 통로·앞으로 s·옆으로 o */
  near(x: number, z: number, R = 60, ok?: (l: Lane) => boolean) {
    let best: { l: Lane; s: number; o: number; d: number } | null = null;
    for (const l of this.lanes) {
      if (!nearBox(l, x, z, R + 6) || (ok && !ok(l))) continue;
      const [s, o] = off(l, x, z), e = Math.max(0, -s, s - l.len), d = Math.hypot(Math.max(0, Math.abs(o) - l.half), e);
      if (d < (best?.d ?? R)) best = { l, s, o, d };
    }
    return best;
  }
  /** 시장 안인가 (가게 깊이 + pad까지) */
  inside(x: number, z: number, pad = 0) {
    for (const l of this.lanes) {
      if (!nearBox(l, x, z, 9 + pad)) continue;
      const [s, o] = off(l, x, z);
      if (s > -pad && s < l.len + pad && (l.d.one && o < 0 ? -o < l.half + pad : Math.abs(o) < l.half + l.D + pad)) return true;
    }
    return false;
  }
  /** 사람이 다니는 너비 안인가 */
  walk(x: number, z: number, pad = 0) {
    for (const l of this.lanes) {
      if (!nearBox(l, x, z, 9)) continue;
      const [s, o] = off(l, x, z);
      if (s > 0 && s < l.len && Math.abs(o) < l.front + pad) return l;
    }
    return null;
  }
}
const within = (l: Lane, x: number, z: number) => {
  const [s] = off(l, x, z);
  return s > -0.5 && s < l.len + 0.5;
};
export function dist(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
}
/** 업종마다 통로로 내미는 진열 깊이 */
const DISP: Partial<Record<Trade, number>> = {
  veg: 1.25, fruit: 1.25, tangerine: 1.25, fish: 1.2, crab: 1.1, dryfish: 1.05, grain: 1.05, chili: 1.05, banchan: 0.95, tteok: 0.85, meat: 0.75, jeon: 1.05, gimbap: 0.8, sundae: 0.9, yukhoe: 0.7, noodle: 0.8, bunsik: 0.9, fried: 0.9, mandu: 0.9, hotteok: 0.9,
  fabric: 0.8, hanbok: 0.6, bed: 0.9, clothes: 1.0, shoes: 0.95, kitchen: 1.0, flower: 1.2, snack: 1.0,
};
