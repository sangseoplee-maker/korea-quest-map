/**
 * 물가 셈: 지도의 물 다각형(바다·한강·호수)에서 "여기서 물가까지 몇 m, 그 물가가 모래사장인가"를 구하는 곳.
 * 거리는 4m 칸에 미리 담아 두고(물이 음수), 물가 가까이(9m 안)에서만 정확히 다시 셈.
 */
import * as THREE from "three";
import type { AreaData } from "../areaData";

const C = 4; // 칸 크기(m)
const CAP = 60;
/** 물 높이 (거리 바닥 0.5에서 1m 남짓 아래) */
export const WATER_Y = -0.55;

export type Mask = { x0: number; z0: number; cell: number; n: number; m: number; v: Uint8Array };
/** 다각형들을 칸 그림으로 (짝홀 규칙, 줄마다 한 번에 — 꼭짓점 많은 바다도 빠르게). val로 덮어씀 */
export function rasterize(k: Mask, polys: number[][], val: number, off = 0) {
  for (const p of polys) {
    const N = p.length;
    let z0 = 1e9, z1 = -1e9;
    for (let i = off + 1; i < N; i += 2) {
      z0 = Math.min(z0, p[i]);
      z1 = Math.max(z1, p[i]);
    }
    const j0 = Math.max(0, Math.floor((z0 - k.z0) / k.cell)), j1 = Math.min(k.m - 1, Math.ceil((z1 - k.z0) / k.cell));
    for (let j = j0; j <= j1; j++) {
      const z = k.z0 + j * k.cell;
      const xs: number[] = [];
      for (let i = off, q = N - 2; i + 1 < N; q = i, i += 2) {
        const zi = p[i + 1], zq = p[q + 1];
        if (zi > z !== zq > z) xs.push(((p[q] - p[i]) * (z - zi)) / (zq - zi) + p[i]);
      }
      xs.sort((a, b) => a - b);
      for (let t = 0; t + 1 < xs.length; t += 2) {
        const i0 = Math.max(0, Math.ceil((xs[t] - k.x0) / k.cell)), i1 = Math.min(k.n - 1, Math.floor((xs[t + 1] - k.x0) / k.cell));
        if (i1 >= i0) k.v.fill(val, j * k.n + i0, j * k.n + i1 + 1);
      }
    }
  }
}

const inP = (p: number[], x: number, z: number) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i + 1 < p.length; j = i, i += 2) {
    const zi = p[i + 1], zj = p[j + 1];
    if (zi > z !== zj > z && x < ((p[j] - p[i]) * (z - zi)) / (zj - zi) + p[i]) c = !c;
  }
  return c;
};
type Box = { p: number[]; x0: number; x1: number; z0: number; z1: number };
const box = (p: number[]): Box => {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i + 1 < p.length; i += 2) {
    x0 = Math.min(x0, p[i]);
    x1 = Math.max(x1, p[i]);
    z0 = Math.min(z0, p[i + 1]);
    z1 = Math.max(z1, p[i + 1]);
  }
  return { p, x0, x1, z0, z1 };
};

export class Shore {
  readonly polys: number[][];
  readonly land: number[][];
  private bx: Box[];
  private lx: Box[];
  private n: number;
  private m: number;
  private x0: number;
  private z0: number;
  private D: Float32Array; // 물가까지 (물 -)
  private S: Float32Array; // 모래사장 정도 0~1
  private seg: number[] = [];
  private g = new Map<number, number[]>();
  /** 모래사장 물가 토막: ax, az, bx, bz, 땅 쪽 방향 */
  readonly beach: number[][] = [];
  /** 바다처럼 큰 물이 있는가 (파도 크기) */
  readonly open: boolean;

  /** 물 높이 칸 그림 (실제 지형 지역만: 연못·냇물은 바다보다 높은 데 있음) */
  private L: Float32Array | null = null;
  /** 물 다각형마다: 평평한 물의 높이, 비탈진 냇물이면 null */
  readonly flat: (number | null)[] = [];
  /** 바다인가 */
  readonly sea: boolean[] = [];

  /** H: 실제 지형 지역의 땅 높이 (거리 바닥에서). 이 지역은 물이 없어도 바깥 바다 때문에 만듦 */
  /** joined: 두 지역을 이어 붙인 자료 — 넓은 물은 지도 끝에 닿지 않아도 바다 */
  static make(data: AreaData, hw: number, hd: number, skip: (p: number[]) => boolean, beach: boolean, H?: (x: number, z: number) => number, joined = false): Shore | null {
    const seen = new Set<string>();
    const polys = (data.w ?? []).filter((p) => {
      if (p.length < 6 || skip(p)) return false;
      const k = p.length + ":" + Math.round(p[0]) + ":" + Math.round(p[1]) + ":" + Math.round(p[p.length >> 2 << 1]);
      if (seen.has(k)) return false; // 같은 연못이 두 번 든 것
      seen.add(k);
      return true;
    });
    return polys.length || H ? new Shore(polys, data, hw, hd, beach, H, joined) : null;
  }

  private constructor(polys: number[][], data: AreaData, readonly hw: number, readonly hd: number, beach: boolean, H?: (x: number, z: number) => number, private joined = false) {
    this.polys = polys;
    this.land = data.l ?? [];
    this.bx = polys.map(box);
    this.lx = this.land.map(box);
    this.x0 = -hw - 12;
    this.z0 = -hd - 12;
    this.n = Math.ceil((-2 * this.x0) / C) + 1;
    this.m = Math.ceil((-2 * this.z0) / C) + 1;
    const N = this.n * this.m;
    const D = (this.D = new Float32Array(N).fill(CAP));
    const F = new Float32Array(N);
    const sand = (data.u ?? []).filter((u) => beach && u[0] === 6).map((u) => box(u.slice(1)));
    const onSand = (x: number, z: number) => sand.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && inP(b.p, x, z));
    let big = 0;
    for (const p of [...polys, ...this.land]) {
      const b = box(p);
      big = Math.max(big, (b.x1 - b.x0) * (b.z1 - b.z0));
      // 바다는 늘 지도 끝에 닿음 — 공원 연못가의 모래밭(부산시민공원)은 해변이 아님
      const sea = b.x0 < 3 - hw || b.x1 > hw - 3 || b.z0 < 3 - hd || b.z1 > hd - 3 || !polys.includes(p) || (joined && (b.x1 - b.x0) * (b.z1 - b.z0) > 2e5);
      for (let i = 0, j = p.length - 2; i + 1 < p.length; j = i, i += 2) {
        const ax = p[j], az = p[j + 1], bx = p[i], bz = p[i + 1];
        const L = Math.hypot(bx - ax, bz - az);
        if (L < 0.05) continue;
        const e = (v: number, w: number, m: number) => Math.abs(v) > m - 3 && Math.abs(w) > m - 3 && v * w > 0;
        if (e(ax, bx, hw) || e(az, bz, hd)) continue; // 지도 끝에서 잘린 변은 물가가 아님
        const nx = (bz - az) / L, nz = -(bx - ax) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2;
        const l = this.water(mx + nx * 0.8, mz + nz * 0.8), r = this.water(mx - nx * 0.8, mz - nz * 0.8);
        if (l === r) continue; // 물끼리 맞닿은 변
        // 긴 변은 토막마다 모래사장인지 따로 봄
        const k = Math.max(1, Math.round(L / 24)), s = l ? -1 : 1;
        for (let q = 0; q < k; q++) {
          const cx = ax + ((bx - ax) * q) / k, cz = az + ((bz - az) * q) / k, dx = ax + ((bx - ax) * (q + 1)) / k, dz = az + ((bz - az) * (q + 1)) / k;
          const ex = (cx + dx) / 2, ez = (cz + dz) / 2;
          const sd = sea && [3, 8, 14, 24, 36].some((t) => onSand(ex + nx * s * t, ez + nz * s * t));
          if (sd) this.beach.push([cx, cz, dx, dz, nx * s, nz * s]);
          this.add(cx, cz, dx, dz, sd ? 1 : 0, D, F);
        }
      }
    }
    this.open = big > 9e5;
    const mk: Mask = { x0: this.x0, z0: this.z0, cell: C, n: this.n, m: this.m, v: new Uint8Array(N) };
    rasterize(mk, polys, 1);
    rasterize(mk, this.land, 0);
    for (let k = 0; k < N; k++) if (mk.v[k]) D[k] = -D[k];
    this.S = this.blur(F);
    if (H) this.levels(H);
    else polys.forEach(() => (this.flat.push(WATER_Y), this.sea.push(true)));
  }

  /** 물 높이 정하기: 지도 끝에 닿는 낮은 물은 바다, 못은 둘레에서 가장 낮은 땅 아래로 평평하게, 냇물은 땅을 따라 흘러내림 */
  private levels(H: (x: number, z: number) => number) {
    const { n, m, hw, hd } = this;
    const L = (this.L = new Float32Array(n * m).fill(WATER_Y));
    const at = (h: number) => Math.max(WATER_Y, 0.5 + h - 1.25);
    this.polys.forEach((p, i) => {
      const hs: number[] = [], b = this.bx[i];
      const edge = b.x0 < 3 - hw || b.x1 > hw - 3 || b.z0 < 3 - hd || b.z1 > hd - 3 || this.joined;
      const V: [number, number, number][] = [];
      for (let k = 0; k + 1 < p.length; k += 2) {
        if (Math.abs(p[k]) > hw - 3 || Math.abs(p[k + 1]) > hd - 3) continue;
        const h = H(p[k], p[k + 1]);
        hs.push(h);
        V.push([p[k], p[k + 1], h]);
      }
      hs.sort((a, c) => a - c);
      const q = (t: number) => hs[Math.floor((hs.length - 1) * t)] ?? 0;
      let area = 0, round = 0;
      for (let k = 0, j = p.length - 2; k + 1 < p.length; j = k, k += 2) {
        area += p[j] * p[k + 1] - p[k] * p[j + 1];
        round += Math.hypot(p[k] - p[j], p[k + 1] - p[j + 1]);
      }
      const wide = Math.abs(area) / Math.max(1, round); // 평균 너비의 절반쯤
      // 절벽 바닷가는 둘레 땅이 높게 읽히므로, 아주 넓은 물은 가장 낮은 곳만 봄
      const sea = edge && (q(0.25) < 1.7 || (wide > 60 && q(0.04) < 4)) && (b.x1 - b.x0) * (b.z1 - b.z0) > 2e5;
      this.sea.push(sea);
      if (sea) return void this.flat.push(WATER_Y);
      // 넓은 못(평균 너비 40m 넘음)은 둘레가 가팔라도 늘 평평
      const flat = q(0.85) - q(0.1) < 5 || wide > 20 ? at(q(0.12)) : null;
      while (V.length > 160) for (let k = V.length - 1; k > 0; k -= 2) V.splice(k, 1);
      this.flat.push(flat);
      // 물 안쪽과 둘레 12m
      const i0 = Math.max(0, Math.floor((b.x0 - 14 - this.x0) / C)), i1 = Math.min(n - 1, Math.ceil((b.x1 + 14 - this.x0) / C));
      const j0 = Math.max(0, Math.floor((b.z0 - 14 - this.z0) / C)), j1 = Math.min(m - 1, Math.ceil((b.z1 + 14 - this.z0) / C));
      const T = new Float32Array((i1 - i0 + 1) * (j1 - j0 + 1)), w = i1 - i0 + 1;
      for (let j = j0; j <= j1; j++)
        for (let k = i0; k <= i1; k++) {
          let y = flat;
          if (this.D[j * n + k] >= 14) continue;
          if (y === null) {
            // 가까운 물가 땅들의 높이 (거리로 무게)
            let s = 0, c = 0;
            const x = this.x0 + k * C, z = this.z0 + j * C;
            for (const v of V) {
              const g = 1 / (4 + (v[0] - x) ** 2 + (v[1] - z) ** 2) ** 1.5;
              s += v[2] * g;
              c += g;
            }
            y = at(c ? Math.min(s / c, H(x, z) + 0.4) : 0);
          }
          T[(j - j0) * w + k - i0] = y;
        }
      for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) if (this.D[j * n + k] < 14) L[j * n + k] = Math.max(L[j * n + k], T[(j - j0) * w + k - i0]);
    });
  }
  /** 바다보다 높은 냇물·못까지 거리 (R보다 멀면 R) */
  upland(x: number, z: number, R: number) {
    let q = R * R;
    this.polys.forEach((p, i) => {
      const f = this.flat[i], b = this.bx[i], r = Math.sqrt(q);
      if (this.sea[i] || (typeof f === "number" && f < WATER_Y + 0.2) || x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) return;
      for (let k = 0, j = p.length - 2; k + 1 < p.length; j = k, k += 2) {
        const dx = p[k] - p[j], dz = p[k + 1] - p[j + 1], t = Math.max(0, Math.min(1, ((x - p[j]) * dx + (z - p[j + 1]) * dz) / (dx * dx + dz * dz || 1)));
        q = Math.min(q, (p[j] + dx * t - x) ** 2 + (p[j + 1] + dz * t - z) ** 2);
      }
    });
    return Math.sqrt(q);
  }
  /** 그 자리에서 가까운 물의 높이 */
  level(x: number, z: number) {
    return this.L ? this.bil(this.L, x, z) : WATER_Y;
  }

  private add(ax: number, az: number, bx: number, bz: number, s: number, D: Float32Array, F: Float32Array) {
    const id = this.seg.length;
    this.seg.push(ax, az, bx, bz);
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    const dist = (x: number, z: number) => {
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      return Math.hypot(ax + dx * t - x, az + dz * t - z);
    };
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - CAP - this.x0) / C)), i1 = Math.min(this.n - 1, Math.ceil((Math.max(ax, bx) + CAP - this.x0) / C));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - CAP - this.z0) / C)), j1 = Math.min(this.m - 1, Math.ceil((Math.max(az, bz) + CAP - this.z0) / C));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const d = dist(this.x0 + i * C, this.z0 + j * C), k = j * this.n + i;
        if (d < D[k]) {
          D[k] = d;
          F[k] = s;
        }
      }
    for (let gx = Math.floor((Math.min(ax, bx) - 12) / 16); gx <= Math.floor((Math.max(ax, bx) + 12) / 16); gx++)
      for (let gz = Math.floor((Math.min(az, bz) - 12) / 16); gz <= Math.floor((Math.max(az, bz) + 12) / 16); gz++) {
        const k = (gx + 2048) * 4096 + gz + 2048;
        const l = this.g.get(k);
        if (l) l.push(id);
        else this.g.set(k, [id]);
      }
  }
  /** 모래사장 끝이 뚝 끊기지 않게 부드럽게 */
  private blur(F: Float32Array) {
    const { n, m } = this;
    let a: Float32Array = F, b: Float32Array = new Float32Array(F.length);
    for (let pass = 0; pass < 4; pass++) {
      const s = pass % 2 ? n : 1;
      for (let j = 0; j < m; j++)
        for (let i = 0; i < n; i++) {
          const k = j * n + i;
          let v = 0, c = 0;
          for (let t = -2; t <= 2; t++) {
            const q = pass % 2 ? j + t : i + t;
            if (q < 0 || q >= (pass % 2 ? m : n)) continue;
            v += a[k + t * s];
            c++;
          }
          b[k] = v / c;
        }
      [a, b] = [b, a];
    }
    return a;
  }
  private bil(A: Float32Array, x: number, z: number) {
    const fx = Math.max(0, Math.min(this.n - 1.001, (x - this.x0) / C)), fz = Math.max(0, Math.min(this.m - 1.001, (z - this.z0) / C));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * this.n + i;
    return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + this.n] * (1 - u) + A[k + this.n + 1] * u) * v;
  }

  /** 물가 토막들 [ax, az, bx, bz] */
  *edges(): Generator<[number, number, number, number]> {
    for (let i = 0; i + 3 < this.seg.length; i += 4) yield [this.seg[i], this.seg[i + 1], this.seg[i + 2], this.seg[i + 3]];
  }
  water(x: number, z: number) {
    const hit = (l: Box[]) => l.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && inP(b.p, x, z));
    return hit(this.bx) && !(this.lx.length && hit(this.lx));
  }
  /** 물가까지 거리 (물 안쪽이 음수, ±60m까지) */
  d(x: number, z: number) {
    const v = this.bil(this.D, x, z);
    if (Math.abs(v) > 9) return v;
    const l = this.g.get((Math.floor(x / 16) + 2048) * 4096 + Math.floor(z / 16) + 2048);
    if (!l) return v;
    let q = 1e9;
    const S = this.seg;
    for (const i of l) {
      const ax = S[i], az = S[i + 1], dx = S[i + 2] - ax, dz = S[i + 3] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const ex = ax + dx * t - x, ez = az + dz * t - z;
      q = Math.min(q, ex * ex + ez * ez);
    }
    q = Math.sqrt(q);
    return this.water(x, z) ? -q : q;
  }
  sand(x: number, z: number) {
    return this.bil(this.S, x, z);
  }
  /** 셰이더에 줄 그림: R 물가까지(물 쪽 0~60m), G 모래사장 */
  texture() {
    const px = new Uint8Array(this.D.length * 2);
    for (let k = 0; k < this.D.length; k++) {
      px[k * 2] = Math.max(0, Math.min(255, Math.round(128 - this.D[k] * 2.1)));
      px[k * 2 + 1] = Math.round(this.S[k] * 255);
    }
    const t = new THREE.DataTexture(px, this.n, this.m, THREE.RGFormat, THREE.UnsignedByteType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.unpackAlignment = 1;
    t.needsUpdate = true;
    return { t, rect: new THREE.Vector4(this.x0 - C / 2, this.z0 - C / 2, this.n * C, this.m * C) };
  }
}
