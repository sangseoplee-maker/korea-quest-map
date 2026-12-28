/**
 * 강원 동해안·제주의 마을과 들판: "여기가 읍내인가, 숲·밭·귤밭·억새인가"를 셈하고, 길가 담과 밭담을 세울 자리를 정함.
 * 지도(OpenStreetMap)에 숲·밭이 적힌 곳은 그대로, 안 적힌 들판은 그 고장에 흔한 모습(제주: 돌담 두른 밭과 귤밭, 강원: 논밭과 솔숲)으로 봄.
 */
import { hash, inPoly, sm, type StreetField } from "./field";

/** 자연 종류: 0 동네 1 숲 2 억새·풀밭 3 밭 4 귤밭·과수원 6 바위 7 논 8 잔디(공원) */
export type Nature = 0 | 1 | 2 | 3 | 4 | 6 | 7 | 8;
/** 담 한 줄: 점들(x, z …), 높이, 종류(1 현무암 돌담 2 시멘트 담 3 자연석 담) */
export interface Fence {
  p: number[];
  h: number;
  k: 1 | 2 | 3;
}
const TC = 12;
const GX = 46, GZ = 34; // 밭 한 뙈기

export class Rural {
  readonly jeju: boolean;
  private n: number;
  private m: number;
  private T: Float32Array;
  private polys: { k: number; p: number[]; x0: number; x1: number; z0: number; z1: number }[] = [];
  private g = new Map<number, number[]>();

  constructor(private f: StreetField) {
    this.jeju = f.opt.city === "jeju";
    this.n = Math.ceil((2 * f.hw) / TC) + 3;
    this.m = Math.ceil((2 * f.hd) / TC) + 3;
    // 읍내인 정도: 둘레 45m 안 건물 수 (큰 건물은 여러 채로)
    const T = (this.T = new Float32Array(this.n * this.m));
    for (const b of f.data.b) {
      let x = 0, z = 0, a = 0;
      const c = (b.length - 2) / 2;
      for (let k = 2, j = b.length - 2; k + 1 < b.length; j = k, k += 2) {
        x += b[k] / c;
        z += b[k + 1] / c;
        a += b[j] * b[k + 1] - b[k] * b[j + 1];
      }
      const w = Math.min(4, 0.6 + Math.abs(a) / 2 / 260), R = 52;
      for (let i = Math.max(0, Math.floor((x - R + f.hw) / TC)); i <= Math.min(this.n - 1, (x + R + f.hw) / TC + 1); i++)
        for (let j = Math.max(0, Math.floor((z - R + f.hd) / TC)); j <= Math.min(this.m - 1, (z + R + f.hd) / TC + 1); j++) T[j * this.n + i] += w * (1 - sm(20, R, Math.hypot(i * TC - f.hw - x, j * TC - f.hd - z)));
    }
    for (const v of f.data.f ?? []) {
      const p = v.slice(1);
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let i = 0; i + 1 < p.length; i += 2) {
        x0 = Math.min(x0, p[i]);
        x1 = Math.max(x1, p[i]);
        z0 = Math.min(z0, p[i + 1]);
        z1 = Math.max(z1, p[i + 1]);
      }
      const id = this.polys.push({ k: v[0], p, x0, x1, z0, z1 }) - 1;
      for (let i = Math.floor(x0 / 32); i <= Math.floor(x1 / 32); i++)
        for (let j = Math.floor(z0 / 32); j <= Math.floor(z1 / 32); j++) {
          const q = (i + 2048) * 4096 + j, l = this.g.get(q);
          if (l) l.push(id);
          else this.g.set(q, [id]);
        }
    }
  }
  private Q: Float32Array | null = null;
  /** 항구·읍내 바닷가인 정도: 여기선 땅을 안벽 높이로 낮춤 (지형 자료는 방파제·선창을 몇 미터씩 높게 읽음). 명소 모형 둘레는 그대로 */
  quay(x: number, z: number) {
    const f = this.f, { n, m } = this;
    if (!this.Q) {
      let A = new Float32Array(n * m);
      const S = f.shore!, near = (px: number, pz: number) => f.cleared(px, pz) || [[26, 0], [-26, 0], [0, 26], [0, -26]].some(([a, b]) => f.cleared(px + a, pz + b));
      for (let j = 0; j < m; j++)
        for (let i = 0; i < n; i++) {
          const px = i * TC - f.hw, pz = j * TC - f.hd;
          if (S.d(px, pz) > 70 || near(px, pz)) continue;
          A[j * n + i] = (f.zone(px, pz).boats ? 1 : this.town(px, pz)) * sm(4, 48, S.upland(px, pz, 120) - Math.max(0, S.d(px, pz))); // 냇물(산지천 등) 둘레는 바다 높이로 낮추지 않음
        }
      for (const l of f.data.x ?? []) {
        if (l[0] !== 3) continue;
        for (let k = 1; k + 3 < l.length; k += 2) {
          const L = Math.hypot(l[k + 2] - l[k], l[k + 3] - l[k + 1]);
          for (let s = 0; s <= L; s += 9) {
            const px = l[k] + ((l[k + 2] - l[k]) * s) / (L || 1), pz = l[k + 1] + ((l[k + 3] - l[k + 1]) * s) / (L || 1);
            const i = Math.round((px + f.hw) / TC), j = Math.round((pz + f.hd) / TC);
            for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (i + a >= 0 && i + a < n && j + b >= 0 && j + b < m && !near(px + a * TC, pz + b * TC)) A[(j + b) * n + i + a] = 1;
          }
        }
      }
      for (let pass = 0; pass < 2; pass++) {
        const B = new Float32Array(n * m);
        for (let j = 1; j + 1 < m; j++)
          for (let i = 1; i + 1 < n; i++) {
            let v = 0;
            for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) v += A[(j + b) * n + i + a];
            B[j * n + i] = v / 9;
          }
        A = B;
      }
      this.Q = A;
    }
    const u = Math.max(0, Math.min(n - 1.001, (x + f.hw) / TC)), v = Math.max(0, Math.min(m - 1.001, (z + f.hd) / TC));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * n + i, T = this.Q;
    return (T[k] * (1 - a) + T[k + 1] * a) * (1 - b) + (T[k + n] * (1 - a) + T[k + n + 1] * a) * b;
  }
  /** 읍내인 정도 0(들판)~1(읍내): 보도·연석·포장 마당은 읍내에만 */
  town(x: number, z: number) {
    const u = Math.max(0, Math.min(this.n - 1.001, (x + this.f.hw) / TC)), v = Math.max(0, Math.min(this.m - 1.001, (z + this.f.hd) / TC));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * this.n + i, T = this.T;
    return sm(2.2, 5.2, (T[k] * (1 - a) + T[k + 1] * a) * (1 - b) + (T[k + this.n] * (1 - a) + T[k + this.n + 1] * a) * b);
  }
  /** 지도에 적힌 종류 (없으면 0). 겹치면 작은 것 */
  mapped(x: number, z: number): number {
    const l = this.g.get((Math.floor(x / 32) + 2048) * 4096 + Math.floor(z / 32));
    if (l)
      for (let i = l.length - 1; i >= 0; i--) {
        const q = this.polys[l[i]];
        if (x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 && inPoly(q.p, x, z)) return q.k === 5 ? 3 : q.k;
      }
    return 0;
  }
  slope(x: number, z: number) {
    const H = this.f.opt.heightAt;
    return Math.hypot(H(x + 9, z) - H(x - 9, z), H(x, z + 9) - H(x, z - 9)) / 18;
  }
  /** 밭 뙈기 칸 [칸 x, 칸 z, 칸 안 0~1 x, z] — 바깥 풍경(backdrop) 밭 무늬와 같은 비뚤어진 격자 */
  cell(x: number, z: number): [number, number, number, number] {
    const u = (x * 0.94 + z * 0.34) / GX + Math.sin(z * 0.011) * 0.35, v = (z * 0.94 - x * 0.34) / GZ + Math.sin(x * 0.009) * 0.4;
    const i = Math.floor(u), j = Math.floor(v);
    return [i, j, u - i, v - j];
  }
  /** 이 밭 뙈기에 유채가 피었는가 */
  bloom(x: number, z: number) {
    const [i, j] = this.cell(x, z);
    return hash(Math.abs(i * 1213 + j * 3571) + 9) < 0.6;
  }
  nature(x: number, z: number, t = this.town(x, z)): Nature {
    if (this.f.opt.lanes?.inside(x, z, 14)) return 0; // 장터 둘레엔 밭·억새 없음
    const m = this.mapped(x, z);
    if (m === 1 && t > 0.6 && this.f.wall(x, z, false) < 3.9) return 0;
    if (m) return m as Nature;
    const s = this.slope(x, z), wild = this.f.zone(x, z).wild;
    if (this.f.inside("g", x, z)) return s > 0.3 ? 1 : 8;
    if (t > 0.3 && s < 0.45) return 0;
    if (s > (this.jeju ? 0.3 : 0.22)) return wild === "meadow" && s < 0.75 ? 2 : 1;
    if (wild === "meadow") return 2;
    if (wild === "wood") return 1;
    const y = this.f.opt.heightAt(x, z);
    if (this.jeju ? y > 420 : y > 60) return this.jeju && y > 420 && y < 900 && !wild ? 2 : 1;
    const [i, j] = this.cell(x, z), h = hash(Math.abs(i * 7919 + j * 104729) + 5);
    if (this.jeju) {
      const south = wild === "citrus" ? 0.62 : wild === "field" ? 0.06 : 0.22;
      return h < south ? 4 : h < 0.82 ? 3 : h < 0.93 ? 2 : 1;
    }
    return h < 0.34 ? 7 : h < 0.72 ? 3 : h < 0.86 ? 8 : 1;
  }

  // ───────── 담: 줄마다 할 일로 나눠 두고, 걷는 둘레에 들어온 것만 지음 (제주 밭담은 지역 하나에 수백 km)
  private units: { x0: number; x1: number; z0: number; z1: number; run: () => void; done?: boolean }[] = [];
  private ug = new Map<number, number[]>();
  private occ = new Set<number>();
  private out: Fence[] = [];
  private unit(x0: number, x1: number, z0: number, z1: number, run: () => void) {
    const id = this.units.push({ x0, x1, z0, z1, run }) - 1;
    for (let i = Math.floor(x0 / 128); i <= Math.floor(x1 / 128); i++)
      for (let j = Math.floor(z0 / 128); j <= Math.floor(z1 / 128); j++) {
        const k = (i + 512) * 1024 + j + 512, l = this.ug.get(k);
        if (l) l.push(id);
        else this.ug.set(k, [id]);
      }
  }
  /** 둘레 R m 안의 아직 안 지은 담을 ms 동안 정함. 더 남았으면 done = false */
  near(x: number, z: number, R: number, ms: number): { list: Fence[]; done: boolean } {
    this.out = [];
    const t = performance.now();
    let done = true;
    for (let i = Math.floor((x - R) / 128); i <= Math.floor((x + R) / 128) && done; i++)
      for (let j = Math.floor((z - R) / 128); j <= Math.floor((z + R) / 128) && done; j++)
        for (const id of this.ug.get((i + 512) * 1024 + j + 512) ?? []) {
          const u = this.units[id];
          if (u.done || Math.hypot(Math.max(u.x0 - x, 0, x - u.x1), Math.max(u.z0 - z, 0, z - u.z1)) > R) continue;
          if (performance.now() - t > ms) {
            done = false;
            break;
          }
          u.done = true;
          u.run();
        }
    return { list: this.out, done };
  }
  private rt = new Float64Array(4);
  private pt = new Float64Array(2);
  private free(x: number, z: number, own: number) {
    const f = this.f, r = this.rt;
    if (Math.abs(x) > f.hw - 2 || Math.abs(z) > f.hd - 2) return false;
    f.roads(x, z, r);
    if (f.opt.lanes?.inside(x, z, 14)) return false; // 장터 앞은 트여 있게
    if (r[0] < 2.3 || r[1] < own || f.building(x, z) >= 0 || f.wall(x, z, false) < 0.7 || f.cleared(x, z)) return false;
    if (f.shore && (f.land(x, z) < 2.5 || f.sandy(x, z))) return false;
    f.path(x, z, this.pt);
    return this.pt[0] > 0.9 && !f.inside("p", x, z) && !f.inside("q", x, z);
  }
  /** 선을 따라 1m씩 걸으며 빈 곳만 이음. gap m쯤마다 드나들 틈 */
  private trace(pts: [number, number][], own: number, h: number, k: Fence["k"], keep: (x: number, z: number) => boolean, seed: number, gap: number) {
    const K = (x: number, z: number) => (Math.round(x / 1.3) + 4096) * 8192 + Math.round(z / 1.3) + 4096;
    let run: number[] = [], n = 0, open = 0, q = 0;
    const flush = () => {
      if (run.length >= 8) {
        const p = run;
        this.out.push({ p, h, k });
        for (let i = 0; i + 1 < p.length; i += 2) this.occ.add(K(p[i], p[i + 1]));
        for (let i = 0; i + 3 < p.length; i += 4) {
          const j = Math.min(i + 4, p.length - 2);
          this.f.addWall(p[i], p[i + 1], p[j], p[j + 1], h + (k === 1 ? 0.06 : 0)); // 돌담 윗선은 들쭉날쭉
        }
      }
      run = [];
      n = 0;
    };
    for (const [x, z] of pts) {
      if (open > 0) {
        open--;
        continue;
      }
      // 이미 담이 있는 줄(이웃 밭과 맞닿은 변)은 건너뜀
      if (this.occ.has(K(x, z)) || !this.free(x, z, own) || !keep(x, z)) {
        flush();
        continue;
      }
      run.push(x, z);
      if (++n > gap * (0.6 + 0.8 * hash(seed + ++q))) {
        flush();
        open = 3;
      }
    }
    flush();
  }
  /** 담 세울 자리를 줄마다 할 일로 (길·건물을 다 셈한 뒤에) */
  plan() {
    const f = this.f;
    // 1. 마을 골목·들길 가장자리
    f.lines.forEach((l, li) => {
      if (l.cls < 0 || l.cls > 1 || l.len < 8 || f.bridges.has(li)) return;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let i = 0; i + 1 < l.pts.length; i += 2) {
        x0 = Math.min(x0, l.pts[i]);
        x1 = Math.max(x1, l.pts[i]);
        z0 = Math.min(z0, l.pts[i + 1]);
        z1 = Math.max(z1, l.pts[i + 1]);
      }
      this.unit(x0, x1, z0, z1, () => {
        for (const sd of [1, -1]) {
          const pts: [number, number][] = [];
          for (let i = 0; i + 3 < l.pts.length; i += 2) {
            const ax = l.pts[i], az = l.pts[i + 1], dx = l.pts[i + 2] - ax, dz = l.pts[i + 3] - az, L = Math.hypot(dx, dz);
            for (let s = 0; s < L; s += 1) pts.push([ax + (dx * s) / L + (dz / L) * sd * (l.hw + 0.62), az + (dz * s) / L - (dx / L) * sd * (l.hw + 0.62)]);
          }
          const h0 = hash(li * 31 + sd + 7);
          this.trace(pts, 0.5, this.jeju ? 1.05 + 0.45 * h0 : 1.25 + 0.4 * h0, this.jeju ? 1 : h0 < 0.3 || f.zone(pts[0]?.[0] ?? 0, pts[0]?.[1] ?? 0).look === "choga" ? 3 : 2, (x, z) => {
            const t = this.town(x, z), zn = f.zone(x, z);
            if (zn.fence === 0) return false;
            if (t > 0.3) {
              // 마을: 가까이 집이 있는 마당 앞에만 (읍내 상가 골목엔 없음)
              if (zn.look !== "jeju" && zn.look !== "village" && zn.look !== "choga") return false;
              for (const [a, b] of [[9, 0], [-9, 0], [0, 9], [0, -9], [5, 5], [-5, 5], [5, -5], [-5, -5]]) if (f.building(x + a, z + b) >= 0) return hash(li * 17 + sd + 3) < (zn.look === "choga" ? 1 : 0.72);
              return false;
            }
            const q = this.nature(x, z, t);
            return this.jeju ? q === 3 || q === 4 || q === 7 || (q === 2 && h0 < 0.5) : false;
          }, li * 131 + sd, 15);
        }
      });
    });
    if (!this.jeju) return;
    // 2. 지도에 적힌 밭·과수원 둘레
    for (const q of this.polys) {
      if (q.k !== 3 && q.k !== 4 && q.k !== 7) continue;
      this.unit(q.x0, q.x1, q.z0, q.z1, () => {
        const pts: [number, number][] = [];
        for (let i = 0, j = q.p.length - 2; i + 1 < q.p.length; j = i, i += 2) {
          const ax = q.p[j], az = q.p[j + 1], dx = q.p[i] - ax, dz = q.p[i + 1] - az, L = Math.hypot(dx, dz);
          for (let s = 0; s < L; s += 1.2) pts.push([ax + (dx * s) / L, az + (dz * s) / L]);
        }
        this.trace(pts, 1.2, 0.95 + 0.4 * hash(q.p.length * 7 + Math.abs(Math.round(q.x0))), 1, () => true, Math.abs(Math.round(q.x0 * 3 + q.z0)), 34);
      });
    }
    // 3. 안 적힌 들판: 밭 뙈기 경계선
    const inv = (u: number, v: number): [number, number] => {
      // cell()의 역: 몇 번 되풀어 맞춤
      let x = u * GX * 0.94 - v * GZ * 0.34, z = u * GX * 0.34 + v * GZ * 0.94;
      for (let k = 0; k < 5; k++) {
        const U = u - Math.sin(z * 0.011) * 0.35, V = v - Math.sin(x * 0.009) * 0.4;
        x = U * GX * 0.94 - V * GZ * 0.34;
        z = U * GX * 0.34 + V * GZ * 0.94;
      }
      return [x, z];
    };
    const field = (x: number, z: number) => {
      if (this.mapped(x, z) || this.town(x, z) > 0.25) return false;
      const q = this.nature(x, z, 0);
      return q === 3 || q === 4 || q === 7;
    };
    const R = Math.hypot(f.hw, f.hd), ni = Math.ceil(R / GX) + 1, nj = Math.ceil(R / GZ) + 1;
    for (let i = -ni; i <= ni; i++)
      for (let j = -nj; j <= nj; j++)
        for (const e of [0, 1]) {
          const a = inv(i, j), b = inv(i + (e ? 1 : 0), j + (e ? 0 : 1));
          const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), z0 = Math.min(a[1], b[1]), z1 = Math.max(a[1], b[1]);
          if (x0 > f.hw || x1 < -f.hw || z0 > f.hd || z1 < -f.hd) continue;
          const h = hash(Math.abs(i * 311 + j * 73 + e * 17) + 11);
          if (h < 0.14) continue; // 두 뙈기를 튼 밭
          this.unit(x0, x1, z0, z1, () => {
            const pts: [number, number][] = [];
            for (let s = 0; s <= 1; s += e ? 0.026 : 0.035) pts.push(inv(i + (e ? s : 0), j + (e ? 0 : s)));
            this.trace(pts, 1.3, 0.8 + 0.45 * h, 1, (x, z) => field(x + 1, z) || field(x - 1, z), Math.abs(i * 7 + j), 30);
          });
        }
  }
}
