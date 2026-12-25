/**
 * 지도(디오라마·애니메이션 보기) 위를 달리는 차와 걷는 사람.
 * - 보고 있는 자리 둘레에만 둠: 확대하면 그 둘레로 모이고, 축소하면 넓게 퍼짐 (한 번에 그리는 수는 비슷)
 * - 멀리선 가벼운 모형(models.ts)을 조금 키워서, 가까이선 걸어보기의 차·사람 모형을 실제 크기로 (street/kit.pack, 처음 가까이 갔을 때 받음)
 * - 차: 오른쪽 통행, 차로·앞차 간격·신호 지킴. 갈림길에서 다음 길로 이어 달리고 지도 끝에서 사라짐
 * - 사람: 보도·골목·산책로·광장·모래사장. 거리 성격(zones)과 토지 용도로 많고 적음
 */
import * as THREE from "three";
import { loadDioKit, type DioKit } from "../street/assets";
import { crowdDepth, crowdMaterial, objectMaterial, Pool } from "../street/kitmat";
import { CAR } from "../street/layout";
import { U } from "../street/lit";
import { KINDS, stepOn, strideOf, styleOf } from "../street/walkers";
import { along, allowed, buildNet, inPoly, lanesOf, roadTop, type Net, type NetOpt } from "./graph";
import { buildMarks } from "./marks";
import { beamGeometry, beamMaterial, carGeometry, carMaterial, KIND_L, manGeometry, manMaterial, type Kind } from "./models";

export interface TrafficOpt extends NetOpt {
  /** 땅 높이 (길 띠를 뺀) */
  heightAt: (x: number, z: number) => number;
  /** 청계천 물가처럼 길보다 낮은 바닥 (없으면 null) */
  floor: (x: number, z: number) => number | null;
  /** 실제 지형이라 길 띠를 더 띄운 지역 */
  dem: boolean;
  /** 비탈이 있는 지역 (차가 앞뒤로 기욺) */
  rough: boolean;
  low: boolean;
  /** 강원·제주 바닷가 모형 묶음 */
  coast: boolean;
}

const KIND: Kind[] = ["sedan", "suv", "van", "truck", "bus"];
const KIT: Record<Kind, string> = { sedan: "c_sedan", suv: "c_suv", van: "c_suv", truck: "c_truck", bus: "c_bus" };
const TOPS = ["#e6e1d6", "#cfd6dc", "#5f7fa0", "#2f3f57", "#26282c", "#d9c7a2", "#c99b7a", "#a9bfa1", "#b04a42", "#f0e6c0", "#f1efe9", "#d8892f", "#3d7c74", "#8d9aa8"].map((c) => new THREE.Color(c).toArray());
const LEGS = ["#1d2026", "#2a3142", "#35425a", "#4a5b75", "#3c3a37", "#8b8067", "#c2b9a5"].map((c) => new THREE.Color(c).toArray());
const HAIR = ["#0d0b0a", "#15100d", "#2a1c14", "#3a2c22"].map((c) => new THREE.Color(c).toArray());
/** 위에서 내려다보면 아스팔트에 묻히는 검은 차는 줄이고 밝은 차를 조금 늘림 */
const PAINTS = ["#f2f2ef", "#f4f3ee", "#e9ebec", "#c9cdd1", "#a9afb5", "#f2f2ef", "#2a2d33", "#5b626b", "#33507e", "#a32622", "#d9b13b", "#4f7f74"].map((c) => new THREE.Color(c).toArray());
/** 모자 쓴 사람 (위에서 보면 머리만 보여 모두 까맣게 되지 않게) */
const HATS = ["#e8e2d4", "#c9a06a", "#b8483c", "#3f5f8c", "#d8d4cc"].map((c) => new THREE.Color(c).toArray());
const BUSES = ["#1f5fa8", "#2f7d46", "#1f5fa8", "#b8322c"].map((c) => new THREE.Color(c).toArray());
const TAXI = [new THREE.Color("#c4682a").toArray(), new THREE.Color("#c9ccce").toArray()];
/** 거리 사람 모형: 흔한 옷차림 위주 (한복은 궁궐 둘레라 여기선 뺌) */
const WHO = ["p_hoodie_m", "p_dress_f", "p_tourist_m", "p_puffer_f", "p_coat_f", "p_puffer_m", "p_suit_m", "p_hoodie_m"];

interface Car {
  e: number; // 길 번호×2 + 방향
  lane: number;
  s: number;
  v: number;
  /** 다음 길, 다음 차로 (-1 = 끝) */
  n: number;
  nl: number;
  /** 갈림길을 도는 곡선: x0,z0, x1,z1, x2,z2, x3,z3, 길이 */
  q: Float64Array;
  kind: Kind;
  col: number[];
  k: number; // 성격 (빠르기)
  a: number; // 나타나는 정도
  stale: boolean;
  roll: number;
  x: number;
  y: number;
  z: number;
  ry: number;
  rx: number;
  /** 막 나타남 (높이를 바로 맞춤) */
  fresh: boolean;
}
interface Man {
  e: number; // 길 번호×2 + 방향, 광장이면 -1-번호
  side: number;
  off: number;
  s: number;
  n: number;
  /** 갈림길을 건너는 곧은 길: x0,z0,x1,z1 */
  q: Float64Array;
  hop: number;
  v: number;
  wait: number;
  a: number;
  stale: boolean;
  /** 같이 걷는 사람 수 (1~3) */
  n1: number;
  seed: number;
  ph: number;
  am: number;
  id: number;
  lean: number;
  x: number;
  y: number;
  z: number;
  ry: number;
}

/** 사람·차를 놓을 수 있는 자리들 */
class Spots {
  x: number[] = [];
  z: number[] = [];
  w: number[] = [];
  /** 길 번호×2 (광장은 -1-번호), 그 위의 자리 */
  e: number[] = [];
  s: number[] = [];
  private pick: number[] = [];
  private sum: number[] = [];
  total = 0;
  add(x: number, z: number, w: number, e: number, s: number) {
    this.x.push(x);
    this.z.push(z);
    this.w.push(w);
    this.e.push(e);
    this.s.push(s);
  }
  region(cx: number, cz: number, r: number) {
    this.pick = [];
    this.sum = [];
    let t = 0;
    for (let i = 0; i < this.x.length; i++) {
      const dx = this.x[i] - cx, dz = this.z[i] - cz;
      if (dx * dx + dz * dz > r * r) continue;
      t += this.w[i];
      this.pick.push(i);
      this.sum.push(t);
    }
    this.total = t;
  }
  draw(u: number) {
    if (!this.pick.length) return -1;
    const t = u * this.total;
    let lo = 0, hi = this.pick.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (this.sum[m] < t) lo = m + 1;
      else hi = m;
    }
    return this.pick[lo];
  }
}

const P = new Float64Array(4), Q = new Float64Array(4);
const smooth = (x: number, a: number, b: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const turnTo = (a: number, b: number, k: number) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
};

export class Traffic {
  readonly group = new THREE.Group();
  readonly net: Net;
  private cars: Car[] = [];
  private men: Man[] = [];
  private carSpots = new Spots();
  private manSpots = new Spots();
  private farCar: Record<Kind, Pool>;
  private farMan: Pool;
  private beam: Pool;
  private kitPools = new Map<string, Pool>();
  private kit: DioKit | null = null;
  private asked = false;
  private mats: THREE.Material[] = [];
  private uNight = { value: 0 };
  private uView = { value: 1 };
  private seed = 20251;
  private cx = 1e9;
  private cz = 1e9;
  private R = 0;
  private farCap = 440;
  private nCar = 0;
  private nMan = 0;
  private t = 0;
  private frame = 0;
  /** 길마다 양쪽 보도 자리 (6m 마다 길 가운데에서의 거리) */
  private offs = new Map<number, Float32Array>();
  private lists = new Map<number, Car[]>();
  private dead = false;
  /** 지형·언덕 지역의 길 윗면 높이 */
  private top: ReturnType<typeof roadTop> | null = null;

  constructor(private o: TrafficOpt) {
    const net = (this.net = buildNet(o));
    const night = this.uNight;
    const up = o.dem ? 0.9 : 0, ground = (x: number, z: number) => o.heightAt(x, z) + up;
    if (o.rough) this.top = roadTop(ground);
    this.group.add(buildMarks(net, ground, this.top, (x, z) => o.taken(x, z), this.uView));
    const cm = carMaterial(night), mm = manMaterial(), bm = beamMaterial(night);
    this.mats.push(cm, mm, bm);
    const cap = o.low ? 220 : 440;
    this.farCar = Object.fromEntries(KIND.map((k) => [k, new Pool(carGeometry(k), cm, k === "sedan" || k === "suv" ? cap : 130, { iT: 3 }, true)])) as Record<Kind, Pool>;
    this.farMan = new Pool(manGeometry(), mm, o.low ? 760 : 1500, { iT: 3, iB: 3, iH: 3, iS: 2 }, true);
    this.beam = new Pool(beamGeometry(), bm, cap, {}, false);
    this.beam.mesh.receiveShadow = false;
    this.beam.mesh.renderOrder = 2;
    for (const p of [...Object.values(this.farCar), this.farMan, this.beam]) this.group.add(p.mesh);
    // 놓을 자리: 차는 큰길일수록, 사람은 거리 성격대로
    net.edges.forEach((e, i) => {
      if (e.car && e.w < 24)
        for (let s = 7; s < e.len; s += 14) {
          along(e, 0, s, 0, P);
          this.carSpots.add(P[0], P[1], e.w >= 18 ? 1.5 : e.w >= 14 ? 1.1 : e.w >= 11 ? 0.8 : e.w >= 8 ? 0.35 : 0.16, i * 2, s);
        }
      if (e.walk)
        for (let s = 4; s < e.len; s += 9) {
          along(e, 0, s, 0, P);
          if (!o.taken(P[0], P[1])) this.manSpots.add(P[0], P[1], e.busy, i * 2, s);
        }
    });
    net.polys.forEach((p, i) => {
      for (let k = 0; k < p.pts.length; k += 2) this.manSpots.add(p.pts[k], p.pts[k + 1], p.busy, -1 - i, k);
    });
  }

  private rnd() {
    return (this.seed = (this.seed * 16807) % 2147483647) / 2147483647;
  }

  setNight(n: number) {
    this.uNight.value = n;
  }

  // ───────── 차
  private spawnCar(c: Car | null, quick: boolean): Car | null {
    for (let k = 0; k < 6; k++) {
      const i = this.carSpots.draw(this.rnd());
      if (i < 0) return null;
      const ei = this.carSpots.e[i] >> 1, e = this.net.edges[ei];
      const d = e.dual ? (e.dual > 0 ? 0 : 1) : this.rnd() < 0.5 ? 0 : 1, L = lanesOf(e);
      const lane = Math.floor(this.rnd() * L.length), key = ei * 2 + d, s = d ? e.len - this.carSpots.s[i] : this.carSpots.s[i];
      if ((this.lists.get(key) ?? []).some((x) => x !== c && x.lane === lane && Math.abs(x.s - s) < 11)) continue;
      const h = this.rnd(), big = e.w >= 14;
      const kind: Kind = big && lane === L.length - 1 && h < 0.13 ? "bus" : h < 0.52 ? "sedan" : h < 0.82 ? "suv" : h < 0.92 ? "van" : "truck";
      const t = this.rnd(), col = kind === "bus" ? BUSES[Math.floor(t * 4)] : kind === "sedan" && t < 0.34 ? TAXI[t < 0.17 ? 0 : 1] : kind === "truck" ? [[0.8, 0.8, 0.8], [0.1, 0.2, 0.45], [0.75, 0.76, 0.78]][Math.floor(t * 3)] : PAINTS[Math.floor(this.rnd() * PAINTS.length)];
      const n = c ?? ({ q: new Float64Array(9), roll: 0 } as Car);
      Object.assign(n, { e: key, lane, s, v: 7, kind, col, k: 0.86 + this.rnd() * 0.3, a: quick ? 1 : 0, stale: false, x: 1e9, y: 0, rx: 0, ry: 0, fresh: true });
      this.plan(n);
      along(e, d, s, L[lane], P);
      n.x = P[0];
      n.z = P[1];
      n.ry = Math.atan2(P[2], P[3]);
      const l = this.lists.get(key);
      if (l) l.push(n);
      else this.lists.set(key, [n]);
      return n;
    }
    return null;
  }

  /** 다음에 갈 길과 도는 곡선 정하기 */
  private plan(c: Car) {
    const { edges, knots } = this.net, ei = c.e >> 1, d = c.e & 1, e = edges[ei], K = knots[d ? e.a : e.b];
    along(e, d, e.len, 0, P);
    let best = -1, sum = 0;
    for (const k of K.out) {
      const f = edges[k >> 1];
      if (k >> 1 === ei || !allowed(f, k & 1) || f.len < 3) continue;
      along(f, k & 1, 0, 0, Q);
      const cos = P[2] * Q[2] + P[3] * Q[3];
      if (cos < -0.6) continue;
      const w = (cos > 0.8 ? 6 : cos > 0.3 ? 2 : 1) * Math.min(1.6, f.w / e.w) ** 2 * (f.w < 8 && e.w >= 14 ? 0.3 : 1);
      sum += w;
      if (this.rnd() * sum < w) best = k;
    }
    c.n = best;
    c.q[8] = 0;
    if (best < 0) return;
    const f = edges[best >> 1], A = lanesOf(e), B = lanesOf(f), cut = e.cut[d ? 0 : 1], cut2 = f.cut[best & 1 ? 1 : 0];
    along(f, best & 1, 0, 0, Q);
    const cr = P[2] * Q[3] - P[3] * Q[2]; // + 오른쪽으로 꺾음
    c.nl = cr > 0.4 ? B.length - 1 : cr < -0.4 ? 0 : Math.min(B.length - 1, Math.round((c.lane / Math.max(1, A.length - 1)) * (B.length - 1)));
    along(e, d, e.len - cut, A[c.lane], P);
    along(f, best & 1, cut2, B[c.nl], Q);
    const D = Math.hypot(Q[0] - P[0], Q[1] - P[1]), h = D * 0.4;
    c.q.set([P[0], P[1], P[0] + P[2] * h, P[1] + P[3] * h, Q[0] - Q[2] * h, Q[1] - Q[3] * h, Q[0], Q[1], Math.max(0.01, D * (1 + 0.12 * Math.min(1, Math.abs(cr))))]);
  }

  private green(sig: number, ang: number) {
    const S = this.net.sigs[sig], main = Math.abs(Math.cos(ang - S.ang)) > 0.7, T = 44, u = (this.t + S.off) % T, m = S.share * (T - 6);
    return main ? u < m : u > m + 3 && u < T - 3;
  }

  private stepCars(dt: number, scale: number, pace: number) {
    const { edges, knots } = this.net;
    this.lists.clear();
    for (const c of this.cars) {
      const l = this.lists.get(c.e);
      if (l) l.push(c);
      else this.lists.set(c.e, [c]);
    }
    for (const l of this.lists.values()) l.sort((a, b) => b.s - a.s);
    for (const [key, l] of this.lists) {
      const e = edges[key >> 1], d = key & 1, endCut = e.cut[d ? 0 : 1], body = e.len - endCut, K = knots[d ? e.a : e.b];
      const top = (e.w >= 20 ? 20 : e.w >= 18 ? 13.5 : e.w >= 14 ? 12 : e.w >= 11 ? 9.5 : e.w >= 8 ? 7 : 5.5) * pace;
      const far = knots[d ? e.b : e.a];
      const stop = K.sig >= 0 && far.sig !== K.sig && e.w >= 8 ? body - (e.w >= 11 && e.len > endCut + 14 ? 7 : 1) : -1;
      along(e, d, body, 0, P);
      const go = stop >= 0 ? this.green(K.sig, Math.atan2(P[3], P[2])) : true;
      l.forEach((c, i) => {
        const len = KIND_L[c.kind] * scale;
        let want = top * c.k, gap = 1e9, lead = 0;
        // 앞차 (같은 차로, 갈림길을 도는 중이어도)
        for (let j = i - 1; j >= 0; j--)
          if (l[j].lane === c.lane) {
            gap = l[j].s - c.s - (KIND_L[l[j].kind] * scale + len) / 2;
            lead = l[j].v;
            break;
          }
        if (gap > 1e8 && c.n >= 0) {
          const nx = this.lists.get(c.n), f = edges[c.n >> 1];
          if (nx)
            for (let j = nx.length - 1; j >= 0; j--)
              if (nx[j].lane === c.nl && nx[j] !== c) {
                gap = body + c.q[8] - c.s + nx[j].s - f.cut[c.n & 1 ? 1 : 0] - (KIND_L[nx[j].kind] * scale + len) / 2;
                lead = nx[j].v;
                break;
              }
        }
        if (!go && c.s + len / 2 < stop + 2) {
          const g = stop - c.s - len / 2;
          if (g < gap) {
            gap = g;
            lead = 0;
          }
        }
        // 꺾을 때 늦춤
        if (c.n >= 0) {
          const bend = Math.abs((c.q[2] - c.q[0]) * (c.q[7] - c.q[5]) - (c.q[3] - c.q[1]) * (c.q[6] - c.q[4])) / ((c.q[8] * 0.4) ** 2 + 0.01);
          if (bend > 0.35) want = Math.min(want, 5.2 * pace + Math.max(0, body - c.s) * 0.45);
        }
        // 앞이 막히면 멈출 수 있게 (여유 거리 + 앞차 빠르기)
        const s0 = 1.6 * scale, room = Math.max(0, gap - s0), safe = Math.sqrt(lead * lead + 2 * 3.4 * room);
        want = Math.min(want, safe, room / 0.35);
        c.v += Math.max(-9 * dt * pace, Math.min(2.6 * dt * pace, want - c.v));
        if (c.v < 0.05 && want < 0.05) c.v = 0;
        c.s += c.v * dt;
        c.roll += c.v * dt;
      });
    }
    const y0 = 0.62 + (this.o.dem ? 0.9 : 0);
    for (const c of this.cars) {
      let e = edges[c.e >> 1], d = c.e & 1, body = e.len - e.cut[d ? 0 : 1];
      if (c.n < 0 && c.s > e.len - 9) c.stale = true; // 지도 끝: 사라졌다 다른 곳에서
      if (c.n >= 0 && c.s >= body + c.q[8]) {
        const over = c.s - body - c.q[8];
        c.e = c.n;
        c.lane = c.nl;
        e = edges[c.e >> 1];
        d = c.e & 1;
        c.s = e.cut[d ? 1 : 0] + over;
        body = e.len - e.cut[d ? 0 : 1];
        this.plan(c);
      }
      const on = c.s <= body || c.n < 0, off = lanesOf(e)[Math.min(c.lane, 9)] ?? 1.5;
      if (on) {
        along(e, d, Math.min(c.s, e.len), off, P);
      } else {
        const u = Math.min(1, (c.s - body) / c.q[8]), v = 1 - u, q = c.q, a = v * v * v, b = 3 * v * v * u, g = 3 * v * u * u, h = u * u * u;
        P[0] = q[0] * a + q[2] * b + q[4] * g + q[6] * h;
        P[1] = q[1] * a + q[3] * b + q[5] * g + q[7] * h;
        P[2] = (q[2] - q[0]) * v * v + 2 * (q[4] - q[2]) * v * u + (q[6] - q[4]) * u * u;
        P[3] = (q[3] - q[1]) * v * v + 2 * (q[5] - q[3]) * v * u + (q[7] - q[5]) * u * u;
      }
      c.x = P[0];
      c.z = P[1];
      c.ry = turnTo(c.ry, Math.atan2(P[2], P[3]), Math.min(1, dt * 9));
      if (this.o.rough) {
        const r = KIND_L[c.kind] * 0.32, u = d ? e.len - c.s : c.s, g = d ? -1 : 1, up = this.o.dem ? 0.9 : 0;
        const at = (k: number) => (on && this.top ? this.top(e, u + k * r * g, off * g) : this.o.heightAt(c.x + Math.sin(c.ry) * r * k, c.z + Math.cos(c.ry) * r * k) + up);
        const f = at(1), b = at(-1), y = (f + b) / 2 + 0.62, q = c.fresh ? 1 : Math.min(1, dt * 7);
        c.y += (y - c.y) * q; // 갈림길에서 높이가 튀지 않게
        c.rx += (Math.atan2(f - b, r * 2) - c.rx) * q;
        c.fresh = false;
      } else c.y = this.o.heightAt(c.x, c.z) + y0;
    }
  }

  // ───────── 사람
  /** 길 옆 걷는 자리: 건물에 막히지 않는 만큼 바깥으로 (side = 길 방향에서 본 쪽) */
  private walkOff(ei: number, side: number, u: number) {
    const key = ei * 2 + (side > 0 ? 1 : 0);
    let t = this.offs.get(key);
    const e = this.net.edges[ei];
    if (!t) {
      const n = Math.max(2, Math.ceil(e.len / 6) + 1), h = e.w / 2;
      t = new Float32Array(n);
      const inner = e.dual && side === (e.dual > 0 ? -1 : 1);
      const cand = e.w <= 3 ? [0.55, 0.1] : e.w >= 11 ? (inner ? [h - 1] : [h + 1.9, h + 0.9, h - 0.3]) : e.w === 5 ? [h - 0.7, h - 1.5] : [h - 0.5, h - 1.3];
      for (let i = 0; i < n; i++) {
        t[i] = cand[cand.length - 1];
        for (const c of cand) {
          along(e, 0, (e.len * i) / (n - 1), side * c, Q);
          if (!this.net.solid(Q[0], Q[1]) && !this.net.solid(Q[0] + Q[3] * side * -0.5, Q[1] + Q[2] * side * 0.5)) {
            t[i] = c;
            break;
          }
        }
      }
      this.offs.set(key, t);
    }
    const f = Math.max(0, Math.min(t.length - 1.001, (u / e.len) * (t.length - 1))), i = Math.floor(f);
    return t[i] + (t[i + 1] - t[i]) * (f - i);
  }
  private manAt(m: Man, key: number, s: number, side: number, o: Float64Array) {
    const e = this.net.edges[key >> 1], d = key & 1, phys = d ? -side : side;
    return along(e, d, s, side * (this.walkOff(key >> 1, phys, d ? e.len - s : s) + m.off * (e.w <= 3 ? 0.4 : 1)), o);
  }

  private spawnMan(m: Man | null, quick: boolean): Man | null {
    const i = this.manSpots.draw(this.rnd());
    if (i < 0) return null;
    const n = m ?? ({ q: new Float64Array(4), ph: 0 } as Man), ref = this.manSpots.e[i], r = this.rnd();
    Object.assign(n, { side: this.rnd() < 0.5 ? 1 : -1, off: (this.rnd() - 0.4) * 1.1, v: 0.95 + this.rnd() * 0.5, wait: 0, a: quick ? 1 : 0, stale: false, n1: r < 0.52 ? 1 : r < 0.92 ? 2 : 3, seed: this.rnd(), am: 0.8, id: 0, lean: 0, hop: 0, n: -1 });
    n.ph = this.rnd() * 6;
    if (ref < 0) {
      n.e = ref;
      n.x = this.manSpots.x[i];
      n.z = this.manSpots.z[i];
      n.ry = this.rnd() * 6;
      n.s = 0;
      this.stroll(n);
      if (this.rnd() < 0.35) n.wait = 3 + this.rnd() * 16;
    } else {
      const e = this.net.edges[ref >> 1], d = this.rnd() < 0.5 ? 0 : 1;
      if (e.dual) n.side = (d ? -1 : 1) * (e.dual > 0 ? 1 : -1); // 가운데 쪽 말고 바깥 보도로
      n.e = (ref >> 1) * 2 + d;
      n.s = d ? e.len - this.manSpots.s[i] : this.manSpots.s[i];
      this.manAt(n, n.e, n.s, n.side, P);
      n.x = P[0];
      n.z = P[1];
      n.ry = Math.atan2(P[2], P[3]);
      if (this.rnd() < 0.1) n.wait = 3 + this.rnd() * 14;
    }
    n.y = this.footY(n);
    return n;
  }
  /** 광장·모래사장: 다음에 걸어갈 자리 */
  private stroll(m: Man) {
    const p = this.net.polys[-1 - m.e], n = p.pts.length / 2;
    for (let k = 0; k < 8; k++) {
      const i = Math.floor(this.rnd() * n) * 2, x = p.pts[i], z = p.pts[i + 1], D = Math.hypot(x - m.x, z - m.z);
      if (D < 6 || D > 60) continue;
      let ok = true;
      for (const u of [0.25, 0.5, 0.75]) {
        const a = m.x + (x - m.x) * u, b = m.z + (z - m.z) * u;
        if (!inPoly(a, b, p.p) || this.net.solid(a, b)) ok = false;
      }
      if (!ok) continue;
      m.q.set([m.x, m.z, x, z]);
      m.hop = D;
      m.s = 0;
      return;
    }
    m.q.set([m.x, m.z, m.x, m.z]);
    m.hop = 0.01;
    m.s = 0;
    m.wait = 4 + this.rnd() * 8;
  }
  /** 갈림길에서 다음 길 고르기 + 건너갈 곧은 길 */
  private next(m: Man) {
    const { edges, knots } = this.net, ei = m.e >> 1, d = m.e & 1, e = edges[ei], K = knots[d ? e.a : e.b], cut = e.cut[d ? 0 : 1];
    along(e, d, e.len, 0, P);
    let best = m.e ^ 1, sum = 0, side = -m.side;
    for (const k of K.out) {
      const f = edges[k >> 1];
      if (k >> 1 === ei || !f.walk) continue;
      along(f, k & 1, 0, 0, Q);
      const cos = P[2] * Q[2] + P[3] * Q[3], w = (cos > 0.6 ? 4 : cos > -0.3 ? 1.6 : 0.3) * f.busy;
      sum += w;
      if (this.rnd() * sum < w) {
        best = k;
        side = f.dual ? ((k & 1 ? -1 : 1) * (f.dual > 0 ? 1 : -1)) : m.side;
      }
    }
    const f = edges[best >> 1];
    this.manAt(m, m.e, e.len - cut, m.side, P);
    const x = P[0], z = P[1];
    this.manAt(m, best, best === (m.e ^ 1) ? cut : f.cut[best & 1 ? 1 : 0], side, Q);
    m.q.set([x, z, Q[0], Q[1]]);
    m.hop = Math.max(0.01, Math.hypot(Q[0] - x, Q[1] - z));
    m.n = best;
    return side;
  }
  private footY(m: Man) {
    const f = this.o.floor(m.x, m.z);
    if (f !== null) return f;
    const lift = m.e < 0 ? 0.36 : 0.57;
    return this.o.heightAt(m.x, m.z) + lift + (this.o.dem ? 0.9 : 0) * (m.e < 0 ? 0 : 1);
  }
  private nextSide = 1;
  private stepMen(dt: number, scale: number, pace: number) {
    const T = this.kit?.walk, { edges } = this.net, slow = this.frame & 1;
    for (let i = 0; i < this.men.length; i++) {
      const m = this.men[i];
      let v = m.v * pace;
      if (m.wait > 0) {
        m.wait -= dt;
        v = 0;
      }
      const x0 = m.x, z0 = m.z, go = v * dt;
      if (go > 0) {
        m.s += go;
        if (m.e < 0) {
          const u = Math.min(1, m.s / m.hop);
          m.x = m.q[0] + (m.q[2] - m.q[0]) * u;
          m.z = m.q[1] + (m.q[3] - m.q[1]) * u;
          if (u >= 1) {
            if (this.rnd() < 0.45) m.wait = 3 + this.rnd() * 14;
            this.stroll(m);
          }
        } else {
          const e = edges[m.e >> 1], d = m.e & 1, body = e.len - e.cut[d ? 0 : 1];
          if (m.s <= body) {
            this.manAt(m, m.e, m.s, m.side, P);
            m.x = P[0];
            m.z = P[1];
          } else {
            if (m.n < 0) this.nextSide = this.next(m);
            const u = (m.s - body) / m.hop;
            if (u >= 1) {
              const back = m.n === (m.e ^ 1), side = back ? -m.side : edges[m.n >> 1].dual ? (m.n & 1 ? -1 : 1) * (edges[m.n >> 1].dual > 0 ? 1 : -1) : m.side;
              const f = edges[m.n >> 1];
              m.s = (back ? e.cut[d ? 0 : 1] : f.cut[m.n & 1 ? 1 : 0]) + (m.s - body - m.hop);
              m.e = m.n;
              m.side = side;
              m.n = -1;
              if (this.rnd() < 0.05) m.wait = 3 + this.rnd() * 9;
              this.manAt(m, m.e, m.s, m.side, P);
              m.x = P[0];
              m.z = P[1];
            } else {
              m.x = m.q[0] + (m.q[2] - m.q[0]) * u;
              m.z = m.q[1] + (m.q[3] - m.q[1]) * u;
            }
          }
        }
      }
      const dx = m.x - x0, dz = m.z - z0, D = Math.hypot(dx, dz);
      if (D > 1e-4 && D < 4) m.ry = turnTo(m.ry, Math.atan2(dx, dz), Math.min(1, dt * 5));
      if ((i & 1) === slow || D > 1) m.y = this.footY(m);
      if (T) stepOn(T, m, 0, D / scale, dt, 1);
      else {
        m.am += ((v / 1.25) - m.am) * Math.min(1, dt * 6);
        m.id = v ? 0 : 1;
        m.ph = (m.ph + (6.283 * D) / (1.32 * scale)) % 6.283;
      }
    }
  }

  // ───────── 어디에 얼마나
  private region(x: number, z: number, h: number) {
    const R = Math.min(2600, Math.max(130, h * 1.02));
    const first = this.R === 0;
    if (!first && Math.hypot(x - this.cx, z - this.cz) < this.R * 0.22 && R < this.R * 1.22 && R > this.R * 0.8) return;
    const old = this.R;
    this.cx = x;
    this.cz = z;
    this.R = R;
    this.carSpots.region(x, z, R);
    this.manSpots.region(x, z, R);
    const low = this.o.low ? 0.5 : 1, hour = this.uNight.value > 0.5 ? 0.72 : 1;
    this.nCar = Math.round(Math.min(this.farCap * low, this.carSpots.total * 0.5 * hour));
    this.nMan = Math.round(Math.min(900 * low, this.manSpots.total * 0.85 * hour));
    // 넓게 볼 때: 좁은 데 몰려 있던 것들을 나눠 흩음
    if (!first && R > old * 1.22) {
      const keep = (old * old) / (R * R);
      for (const a of [...this.cars, ...this.men]) if (this.rnd() > keep) a.stale = true;
    }
  }
  private populate(x: number, z: number, dt: number, all: boolean) {
    const far2 = (this.R * 1.35) ** 2, g = Math.min(1, dt / 0.45);
    const run = <T extends { x: number; z: number; a: number; stale: boolean }>(L: T[], want: number, make: (o: T | null, q: boolean) => T | null) => {
      let moves = all ? 1e9 : Math.max(4, Math.ceil(L.length / 18));
      while (L.length < want && moves-- > 0) {
        const n = make(null, all);
        if (!n) break;
        L.push(n);
      }
      for (let i = 0; i < L.length; i++) {
        const c = L[i], dx = c.x - x, dz = c.z - z;
        if (dx * dx + dz * dz > far2 && !c.stale) {
          c.stale = true;
          c.a = 0; // 화면 밖
        }
        if (c.stale || i >= want) {
          c.a -= g;
          if (c.a > 0 || moves <= 0) {
            c.a = Math.max(0, c.a);
            continue;
          }
          moves--;
          if (i >= want || !make(c, false)) {
            L[i] = L[L.length - 1];
            L.pop();
            i--;
          }
        } else if (c.a < 1) c.a = Math.min(1, c.a + g);
      }
    };
    run(this.cars, this.nCar, (o, q) => this.spawnCar(o, q));
    run(this.men, this.nMan, (o, q) => this.spawnMan(o, q));
  }

  /** 확대·축소에 따라 살짝 키움: 넓게 볼 때도 보이게 */
  private sizes(h: number): [number, number] {
    return [1 + 0.12 * smooth(h, 120, 320) + 0.95 * smooth(h, 320, 1300), 1 + 0.45 * smooth(h, 110, 300) + 1.75 * smooth(h, 300, 1300)];
  }

  update(dt: number, target: THREE.Vector3, h: number, cam: THREE.Camera, px: number) {
    if (this.dead) return;
    const first = this.R === 0;
    this.t += dt;
    this.frame++;
    this.uView.value = px;
    this.region(target.x, target.z, h);
    this.populate(target.x, target.z, dt, first);
    const [cs, ms] = this.sizes(h), pace = 1 + 0.35 * smooth(h, 500, 1500);
    this.stepCars(dt, cs, pace);
    this.stepMen(dt, ms, pace);
    if (h < 300 && !this.asked) {
      this.asked = true;
      loadDioKit(this.o.coast)
        .then((k) => !this.dead && this.useKit(k))
        .catch(() => undefined);
    }
    this.draw(cam, cs, ms, h);
  }

  // ───────── 그리기
  private useKit(k: DioKit) {
    const cm = crowdMaterial(k), cd = crowdDepth(k.walk), om = objectMaterial();
    this.mats.push(cm, cd, om);
    const made = new Map<THREE.BufferGeometry, Pool>(); // 같은 모형(남·여)을 쓰는 종류는 한 묶음으로
    const add = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material, cap: number, attrs: Record<string, number>, dep?: THREE.Material) => {
      const p = made.get(geo) ?? new Pool(geo, mat, cap, attrs, true, dep);
      this.kitPools.set(name, p);
      if (made.has(geo)) return;
      made.set(geo, p);
      this.group.add(p.mesh);
    };
    for (const w of new Set(WHO)) {
      const L = k.kit.get(w);
      if (!L) continue;
      add(w + 1, L[1].geo, cm, 130, { iA: 4, iG: 4, iT: 3, iB: 3, iH: 3 }, cd);
      add(w + 2, L[2].geo, cm, 520, { iA: 4, iG: 4, iT: 3, iB: 3, iH: 3 }, cd);
    }
    for (const w of new Set(Object.values(KIT))) {
      const L = k.kit.get(w);
      if (L) add(w, L[Math.min(L.length - 1, 1)].geo, om, 60, { iA: 4, iT: 3, iW: 3 });
    }
    // 걸어보기에서 남은 가로등·시장 지붕 값이 여기 비치지 않게
    this.kit = k;
  }

  private draw(cam: THREE.Camera, cs: number, ms: number, h: number) {
    const E = cam.position, kit = this.kit, near = !!kit && h < 340;
    if (near) {
      U.uTime.value = this.t;
      U.uEye.value.copy(E);
      U.uNight.value = this.uNight.value;
      U.uWet.value = U.uSnow.value = 0;
      for (const v of U.uLamp.value) v.set(0, -999, 0, 0);
      for (const v of U.uHallP.value) v.set(0, 0, 0, 0);
    }
    const shadeC = h < 900, shadeM = h < 520;
    for (const p of [...Object.values(this.farCar), this.farMan, this.beam, ...this.kitPools.values()]) p.reset();
    const nC = near ? 150 : 0, nM = near ? 125 : 0;
    const d2 = (x: number, y: number, z: number) => (x - E.x) ** 2 + (y - E.y) ** 2 + (z - E.z) ** 2;
    const night = this.uNight.value > 0.3;
    for (const c of this.cars) {
      const s = cs * Math.max(0.01, c.a), kp = nC && d2(c.x, c.y, c.z) < nC * nC ? this.kitPools.get(KIT[c.kind]) : undefined;
      let pool: Pool, i: number;
      if (kp && kp.n < kp.cap) {
        const G = CAR[KIT[c.kind]];
        pool = kp;
        i = kp.add(c.x, c.y, c.z, c.ry, s, { iA: [(c.roll / G.R) % 6.2832, 0, c.k, G.f], iT: c.col, iW: [G.r, G.R, 0] });
      } else {
        pool = this.farCar[c.kind];
        i = pool.add(c.x, c.y, c.z, c.ry, s, { iT: c.col });
      }
      if (i >= 0 && Math.abs(c.rx) > 0.004) this.tilt(pool, i, c.ry, c.rx, s);
      if (night) {
        const L = KIND_L[c.kind] * 0.5 * cs, b = this.beam.add(c.x + Math.sin(c.ry) * L, c.y + 0.1, c.z + Math.cos(c.ry) * L, c.ry, 1, {});
        if (b >= 0) {
          const a = this.beam.mesh.instanceMatrix.array as Float32Array, k = b * 16, w = 5.4 * cs * c.a, l = 13 * cs * c.a;
          for (const q of [0, 1, 2]) {
            a[k + q] *= w;
            a[k + 8 + q] *= l;
          }
          a[k + 9] = Math.sin(c.rx) * l;
        }
      }
    }
    for (const m of this.men) {
      const fx = Math.sin(m.ry), fz = Math.cos(m.ry), close = nM && d2(m.x, m.y, m.z);
      for (let j = 0; j < m.n1; j++) {
        // 같이 걷는 사람은 옆으로 나란히
        const o = j ? (j === 1 ? 0.62 : -0.62) * ms : 0, b = j === 2 ? -0.35 * ms : 0, sd = (m.seed * (1 + j * 7.13) + j * 0.31) % 1;
        const x = m.x - fz * o + fx * b, z = m.z + fx * o + fz * b, ry = m.id > 0.5 && m.n1 > 1 ? m.ry + (j ? -1.1 : 0.9) : m.ry;
        const T = TOPS[Math.floor(sd * 7919) % TOPS.length], B = LEGS[Math.floor(sd * 6131) % LEGS.length], hat = (sd * 53) % 1 < 0.28, H = HAIR[Math.floor(sd * 997) % HAIR.length];
        const s = ms * (0.94 + sd * 0.1) * Math.max(0.01, m.a);
        if (close && close < nM * nM && kit) {
          const who = WHO[Math.floor(sd * 4591) % WHO.length], lod = close < 45 * 45 ? 1 : 2;
          const p = this.kitPools.get(who + lod);
          if (p && p.n < p.cap) {
            const [w, idle] = styleOf(KINDS.indexOf(who), sd), k = strideOf(kit.walk, 0, m.am * 1.25) / strideOf(kit.walk, w, m.am * 1.25);
            p.add(x, m.y, z, ry, s, { iA: [m.ph * k + sd * 6, m.am, sd, m.id], iG: [w, idle, 0, 0], iT: T, iB: B, iH: H });
            continue;
          }
        }
        this.farMan.add(x, m.y, z, ry, s, { iT: T, iB: B, iH: hat ? HATS[Math.floor(sd * 311) % HATS.length] : H, iS: [m.ph + sd * 6, m.am * (1 - m.id)] });
      }
    }
    for (const p of Object.values(this.farCar)) p.mesh.castShadow = shadeC;
    this.farMan.mesh.castShadow = shadeM;
    for (const p of [...Object.values(this.farCar), this.farMan, this.beam, ...this.kitPools.values()]) p.flush();
  }
  /** 비탈길: 앞뒤로 기울임 */
  private tilt(p: Pool, i: number, ry: number, rx: number, s: number) {
    const a = p.mesh.instanceMatrix.array as Float32Array, o = i * 16, q = Math.sin(ry), c = Math.cos(ry), sp = Math.sin(rx) * s, cp = Math.cos(rx) * s;
    a[o + 4] = -q * sp;
    a[o + 5] = cp;
    a[o + 6] = -c * sp;
    a[o + 8] = q * cp;
    a[o + 9] = sp;
    a[o + 10] = c * cp;
  }

  stats() {
    const stop = this.cars.filter((c) => c.v < 0.3).length;
    return { edges: this.net.edges.length, sigs: this.net.sigs.length, polys: this.net.polys.length, trees: this.net.trees.length / 2, R: Math.round(this.R), cars: this.cars.length, stop, men: this.men.length, far: this.farMan.n, kit: [...this.kitPools].filter(([, p]) => p.n).map(([k, p]) => k + ":" + p.n).join(" ") };
  }

  dispose() {
    this.dead = true;
    this.group.removeFromParent();
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    });
    for (const p of [...Object.values(this.farCar), this.farMan, this.beam, ...this.kitPools.values()]) p.dispose();
    for (const m of this.mats) m.dispose();
  }
}
