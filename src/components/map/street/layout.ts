/**
 * 거리 물건 자리 잡기: 가로수·가로등·신호등·볼라드·전봇대·벤치·버스 정류장·세워 둔 차…
 * 지도 데이터엔 없는 것들이라 "연석에서 0.7m, 7m 간격" 같은 실제 거리의 규칙으로 놓음 (같은 자리는 늘 같은 물건).
 * 자리는 한 번에 다 정해 칸(32m)에 담아 두고, 걷는 사람 둘레 것만 인스턴스로 그림.
 */
import { at, hash, type Line, type StreetField } from "./field";
import type { Stop } from "./marks";
import type { AcSpot, ShopSpot } from "./facade";

export interface Item {
  k: string; // 모형 이름
  x: number;
  y: number;
  z: number;
  ry: number;
  s: number;
  a: [number, number, number, number]; // iA
  t: [number, number, number]; // iT
  ns?: boolean; // 신호등: 남북 방향 차로를 보는가
  r?: number; // 부딪히는 반지름
  lim?: number; // 이보다 멀면 그리지 않음
}
const CELL = 32;
export class Spots {
  private g = new Map<number, Item[]>();
  n = 0;
  /** 물건을 두지 않는 자리 */
  constructor(private skip?: (x: number, z: number) => boolean) {}
  add(i: Item) {
    if (this.skip?.(i.x, i.z)) return;
    const k = (Math.floor(i.x / CELL) + 512) * 1024 + Math.floor(i.z / CELL) + 512;
    const l = this.g.get(k);
    if (l) l.push(i);
    else this.g.set(k, [i]);
    this.n++;
  }
  near(x: number, z: number, R: number, cb: (i: Item, d: number) => void) {
    for (let gx = Math.floor((x - R) / CELL); gx <= Math.floor((x + R) / CELL); gx++)
      for (let gz = Math.floor((z - R) / CELL); gz <= Math.floor((z + R) / CELL); gz++) {
        const l = this.g.get((gx + 512) * 1024 + gz + 512);
        if (!l) continue;
        for (const i of l) {
          const d = Math.hypot(i.x - x, i.z - z);
          if (d < R) cb(i, d);
        }
      }
  }
}

/** 차 색: 한국 길에 흔한 흰·검·회·은색이 대부분 */
export const PAINT: [number, number, number][] = [
  [0.78, 0.78, 0.76], [0.8, 0.8, 0.79], [0.72, 0.72, 0.7], [0.012, 0.012, 0.014], [0.018, 0.019, 0.022], [0.09, 0.095, 0.1], [0.19, 0.2, 0.21], [0.42, 0.43, 0.44], [0.02, 0.035, 0.09], [0.24, 0.02, 0.02], [0.05, 0.08, 0.07], [0.3, 0.27, 0.22],
];
export const paint = (h: number) => PAINT[Math.floor(h * h * 0.999 * PAINT.length)];
/** 차마다 앞바퀴 z, 뒷바퀴 z, 바퀴 반지름, 앞뒤 반길이 */
export const CAR: Record<string, { f: number; r: number; R: number; L: number }> = {
  c_sedan: { f: 1.44, r: -1.42, R: 0.338, L: 2.45 },
  c_suv: { f: 1.36, r: -1.32, R: 0.362, L: 2.25 },
  c_kei: { f: 1.24, r: -1.24, R: 0.29, L: 1.8 },
  c_truck: { f: 1.72, r: -1.05, R: 0.33, L: 2.55 },
  c_bus: { f: 3.0, r: -2.75, R: 0.48, L: 5.5 },
};

export interface Placed {
  props: Spots;
  trees: Spots;
  wires: { x: number; y: number; z: number; ry: number; line: number }[];
}

export function placeStreet(f: StreetField, stops: Stop[], heightAt: (x: number, z: number) => number, y0: number, treeSpots: { x: number; z: number; pine?: boolean }[]): Placed {
  const { over, opt: { lanes } } = f;
  const no = over || lanes ? (x: number, z: number) => (!!over && over.step(x, z) !== null) || !!lanes?.inside(x, z, 0.6) : undefined; // 청계천 다리·물가 보도·광장과 시장 안엔 제 물건이 있음
  const props = new Spots(no), trees = new Spots(lanes ? (x, z) => no!(x, z) || lanes.inside(x, z, 3) : no); // 나뭇가지가 시장 지붕을 뚫지 않게
  const wires: Placed["wires"] = [];
  const r = new Float64Array(4);
  const floor = (x: number, z: number) => y0 + heightAt(x, z) + f.step(x, z);
  // 청계천 다리·물길 자리와 물 위에는 물건을 놓지 않음
  const dry = (x: number, z: number) => f.land(x, z, false) > 0.8;
  const put = (k: string, x: number, z: number, ry: number, s = 1, o: Partial<Item> = {}) => (dry(x, z) || (k === "s_lamp" && f.deck(x, z) < -0.1)) && props.add({ k, x, y: floor(x, z), z, ry, s, a: [0, 0, hash(Math.round(x * 7) + Math.round(z * 131)), 0], t: [1, 1, 1], ...o });
  const nearStop = (x: number, z: number, d: number) => stops.some((s) => Math.abs(s.x - x) < d && Math.abs(s.z - z) < d);
  /** 연석 자리: 선에서 옆으로 나가며 차도가 끝나는 곳 (없으면 -1) */
  const curb = (px: number, pz: number, nx: number, nz: number, hw: number) => {
    let prev = f.carriage(px + nx * (hw - 1.5), pz + nz * (hw - 1.5));
    for (let o = hw - 1.2; o < hw + 4; o += 0.3) {
      const c = f.carriage(px + nx * o, pz + nz * o);
      if (prev < 0 && c >= 0) return o - 0.3 * (c / (c - prev));
      prev = c;
    }
    return -1;
  };
  const tree = (kind: string, x: number, z: number, s: number) => {
    if (!dry(x, z) || f.sandy(x, z)) return;
    const h = hash(Math.round(x * 10) * 31 + Math.round(z * 10));
    const v = kind === "zelkova" || kind === "citrus" ? 0 : h < 0.5 ? 0 : 1;
    trees.add({ k: "t_" + kind + v, x, y: y0 + heightAt(x, z) + f.step(x, z) - 0.02, z, ry: h * 40, s: s * (0.86 + 0.26 * hash(Math.round(h * 1e5))), a: [kind === "ginkgo" ? 0 : kind === "zelkova" ? 1 : 2, h, 1, 0], t: [1, 1, 1] });
  };

  f.lines.forEach((l, li) => {
    if (l.len < 10) return;
    if (l.cls >= 2) {
      const sides = l.dual ? [l.dual > 0 ? -1 : 1] : [-1, 1]; // +1 = 왼쪽
      for (const sd of sides) {
        let nextTree = 3 + hash(li * 3 + sd) * 5, nextLamp = 8 + hash(li * 5 + sd) * 12, nextMisc = 14 + hash(li * 7 + sd) * 30, nextBus = 60 + hash(li * 11 + sd) * 160;
        for (let s = 1; s < l.len - 1; s += 1) {
          const wantT = s >= nextTree, wantL = s >= nextLamp, wantM = s >= nextMisc, wantB = l.cls === 3 && s >= nextBus;
          if (!wantT && !wantL && !wantM && !wantB) continue;
          const p = at(l, s);
          const nx = p.dz * sd, nz = -p.dx * sd;
          const o = curb(p.x, p.z, nx, nz, l.hw);
          if (o < 0) continue;
          const zn = f.zone(p.x + nx * o, p.z + nz * o);
          const X = (d: number) => p.x + nx * (o + d), Z = (d: number) => p.z + nz * (o + d);
          f.roads(X(0.7), Z(0.7), r);
          const free = f.wall(X(0.7), Z(0.7)) > 1.3 && r[1] > 2.2 && f.building(X(0.7), Z(0.7)) < 0;
          const toRoad = Math.atan2(-nx, -nz);
          const corner = nearStop(X(0), Z(0), 9);
          if (!free) continue;
          const open_ = !!f.rural && f.rural.town(p.x, p.z) < 0.25;
          if (open_ && wantM) {
            nextMisc = s + 60; // 들판엔 벤치·쓰레기통이 없음
            if (!wantT && !wantL && !wantB) continue;
          }
          if (open_ && wantL) {
            nextLamp = s + 55;
            if (hash(li * 71 + s) < 0.5) continue;
          }
          if (wantB && !corner && f.wall(X(2), Z(2)) > 2.2) {
            put("s_busstop", X(1.75), Z(1.75), toRoad, 1, { r: 0 });
            nextBus = s + 320;
            nextTree = Math.max(nextTree, s + 6);
            continue;
          }
          if (wantL && !corner) {
            put(zn.lamp === "lantern" ? "s_lantern" : "s_lamp", X(0.55), Z(0.55), toRoad, 1, { r: 0.15 });
            nextLamp = s + (zn.lamp === "lantern" ? 20 : 29);
            nextTree = Math.max(nextTree, s + 2.6);
            continue;
          }
          if (wantT) {
            nextTree = s + 6.4 + hash(li * 97 + s) * 1.8;
            if (f.rural && f.rural.town(p.x, p.z) < 0.35) nextTree += 7; // 들길엔 드문드문
            if (zn.tree !== "none" && !corner && hash(li * 31 + s * 7) > 0.07) {
              tree(zn.tree, X(0.8), Z(0.8), zn.tree === "pine" ? 0.8 : l.cls === 3 ? 0.98 : 0.8);
              continue;
            }
          }
          if (wantM && !corner) {
            nextMisc = s + 16 + hash(li * 13 + s) * 34;
            const h = hash(li * 41 + s * 3);
            const wide = f.wall(X(2.6), Z(2.6)) > 2.4;
            if (h < 0.24 && wide) put("s_bench", X(1.0), Z(1.0), toRoad + Math.PI, 1, { r: 0.6 });
            else if (h < 0.4) put("s_bin", X(0.6), Z(0.6), toRoad, 1, { r: 0.4 });
            else if (h < 0.56) put("s_cabinet", X(0.75), Z(0.75), toRoad, 1, { r: 0.6 });
            else if (h < 0.7 && wide) for (let q = 0; q < 5; q++) put("s_bike", X(0.95) + p.dx * (q * 0.62), Z(0.95) + p.dz * (q * 0.62), toRoad + 0.25, 1, { t: q % 2 ? [0.1, 0.42, 0.2] : [0.7, 0.72, 0.7], r: 0.3 });
            else if (h < 0.8) put("s_planter", X(0.7), Z(0.7), toRoad, 1, { r: 0.5 });
          }
        }
      }
      return;
    }
    if (l.cls < 0) return;
    // 이면도로·골목: 전봇대, 세워 둔 차, 돌벤치
    let nextPole = 6 + hash(li * 19) * 14, nextCar = 8 + hash(li * 23) * 10, nextLan = 10 + hash(li * 29) * 8;
    const psd = hash(li * 37) < 0.5 ? 1 : -1;
    for (let s = 2; s < l.len - 2; s += 1) {
      if (s < nextPole && s < nextCar && s < nextLan) continue;
      const p = at(l, s);
      const zn = f.zone(p.x, p.z);
      const ang = Math.atan2(p.dx, p.dz);
      if (s >= nextPole) {
        nextPole = s + 27 + hash(li * 43 + s) * 7;
        if (zn.poles) {
          let ok = false;
          for (const sd of [psd, -psd]) {
            for (let d = l.hw + 0.5; d > l.hw - 1.6 && !ok; d -= 0.35) {
              const x = p.x + p.dz * sd * d, z = p.z - p.dx * sd * d;
              if (f.wall(x, z) < 0.32 || f.building(x, z) >= 0 || f.carriage(x, z) < 0.35) continue;
              put("s_pole", x, z, ang, 1, { r: 0.2 });
              if (dry(x, z)) wires.push({ x, y: floor(x, z), z, ry: ang, line: li * 2 + (sd > 0 ? 1 : 0) });
              ok = true;
            }
            if (ok) break;
          }
        }
      }
      if (s >= nextLan) {
        nextLan = s + 17;
        if (!zn.poles && zn.lamp === "lantern")
          for (const sd of [psd, -psd]) {
            const d = l.hw + 0.15, x = p.x + p.dz * sd * d, z = p.z - p.dx * sd * d;
            if (f.wall(x, z) < 0.35 || f.building(x, z) >= 0 || f.carriage(x, z) < 0.5) continue;
            put("s_lantern", x, z, ang, zn.craft ? 1 : 0.9, { r: 0.15 });
            break;
          }
      }
      if (s >= nextCar) {
        nextCar = s + 5.4 + hash(li * 47 + s) * (zn.poles ? 16 : 40);
        if (zn.craft || zn.nocar || l.cls < 1) continue;
        const h = hash(li * 53 + s);
        if (f.rural && f.rural.town(p.x, p.z) < 0.3) {
          nextCar += 45; // 들길 가엔 어쩌다 한 대
          if (hash(li * 83 + s) < 0.6) continue;
        }
        const sd = h < 0.72 ? -psd : psd;
        const nm = h < 0.36 ? "c_sedan" : h < 0.66 ? "c_suv" : h < 0.86 ? "c_kei" : "c_truck";
        const C = CAR[nm];
        let ok = true;
        const d = l.hw - 0.75;
        const x = p.x + p.dz * sd * d, z = p.z - p.dx * sd * d;
        for (const e of [-C.L, 0, C.L]) {
          const qx = x + p.dx * e, qz = z + p.dz * e;
          if (f.wall(qx, qz) < 1.12 || f.building(qx, qz) >= 0 || f.carriage(qx, qz) < 1.5) ok = false;
        }
        if (!ok) continue;
        const q = hash(li * 59 + s);
        put(nm, x, z, ang + (q < 0.5 ? 0 : Math.PI), 1, { a: [q * 6, 0, q, C.f], t: nm === "c_truck" ? [0.72, 0.74, 0.76] : paint(hash(li * 61 + s)), r: 1.0 });
      }
    }
  });

  // 신호등·횡단보도 볼라드
  const done: [number, number][] = [];
  for (const s of stops) {
    const rx = -s.dz, rz = s.dx;
    const o = curb(s.x, s.z, rx, rz, s.hw);
    if (o < 0) continue;
    const x = s.x + rx * (o + 0.75) + s.dx * 5.6, z = s.z + rz * (o + 0.75) + s.dz * 5.6;
    if (f.wall(x, z) < 0.7 || f.carriage(x, z) < 0.35 || done.some((d) => Math.hypot(d[0] - x, d[1] - z) < 5)) continue;
    done.push([x, z]);
    put("s_signal", x, z, Math.atan2(-rx, -rz), 1, { ns: s.ns, r: 0.2 });
    for (const sd of [1, -1])
      for (const e of [0.4, 2.0, 3.6, 5.2]) {
        const cx = s.x + s.dx * e, cz = s.z + s.dz * e;
        const c = curb(cx, cz, rx * sd, rz * sd, sd > 0 ? s.hw : Math.max(2, s.hw));
        if (c < 0) continue;
        const bx = cx + rx * sd * (c + 0.45), bz = cz + rz * sd * (c + 0.45);
        if (f.wall(bx, bz) > 0.5 && f.building(bx, bz) < 0) put(["city", "home", "shops", "works", "school"].includes(f.zone(bx, bz).id) ? "s_bollard2" : "s_bollard", bx, bz, 0, 1, { r: 0.16 });
      }
  }
  // 공원·궁 안 나무 (지도와 같은 자리)
  for (const t of treeSpots) {
    if (f.building(t.x, t.z) >= 0 || f.wall(t.x, t.z) < 1.6 || f.court(t.x, t.z)) continue;
    f.roads(t.x, t.z, r);
    if (Math.min(r[0], r[1]) < 1.2) continue;
    const h = hash(Math.abs(Math.round(t.x * 3) * 17 + Math.round(t.z * 3)));
    if (f.rural) {
      if (f.rural.nature(t.x, t.z) === 3 || f.rural.nature(t.x, t.z) === 4) continue;
      tree(f.rural.jeju ? (t.pine || h < 0.3 ? "pine" : f.zone(t.x, t.z).tree === "palm" && h < 0.55 ? "palm" : "ever") : t.pine || h < 0.7 ? "pine" : "zelkova", t.x, t.z, 0.8 + 0.3 * h);
      continue;
    }
    tree(t.pine || h < 0.42 ? "pine" : h < 0.8 ? "zelkova" : "ginkgo", t.x, t.z, 0.8 + 0.3 * h);
  }
  return { props, trees, wires };
}

/**
 * 휑한 빈터 채우기 (144m 칸마다, 걷는 사람이 가까워지면): 주차장엔 줄 맞춰 세운 차, 넓은 포장 마당엔 나무·벤치·세워 둔 차.
 * 지도에 아무것도 없는 넓은 콘크리트 땅이 실제로는 대개 주차장·조경 마당이라.
 */
export function dressLots(f: StreetField, x0: number, z0: number, T: number, heightAt: (x: number, z: number) => number, y0: number, P: Placed) {
  const r = new Float64Array(4), pt = new Float64Array(2);
  const free = (x: number, z: number, m: number) => {
    if (Math.abs(x) > f.hw - 3 || Math.abs(z) > f.hd - 3 || f.wall(x, z) < m || f.building(x, z) >= 0 || f.cleared(x, z)) return false;
    f.roads(x, z, r);
    if (r[0] < m + 1.2 || r[1] < m + 0.6 || f.land(x, z, false) < m + 1) return false;
    f.path(x, z, pt);
    return pt[0] > m * 0.6 && !f.inside("g", x, z) && !f.inside("h", x, z) && !f.sandy(x, z);
  };
  const y = (x: number, z: number) => y0 + heightAt(x, z) + f.step(x, z);
  const car = (x: number, z: number, a: number, s: number) => {
    const h = hash(s), nm = h < 0.42 ? "c_sedan" : h < 0.74 ? "c_suv" : h < 0.92 ? "c_kei" : "c_truck", q = hash(s + 7);
    P.props.add({ k: nm, x, y: y(x, z), z, ry: a + (q < 0.5 ? 0 : Math.PI), s: 1, a: [q * 6, 0, q, CAR[nm].f], t: nm === "c_truck" ? [0.72, 0.74, 0.76] : paint(hash(s + 3)), r: 1.0 });
  };
  const seed = (x: number, z: number) => Math.abs(Math.round(x * 3) * 7919 + Math.round(z * 3));
  const G_ = 13;
  for (let x = x0 + G_ / 2; x < x0 + T; x += G_)
    for (let z = z0 + G_ / 2; z < z0 + T; z += G_) {
      const s = seed(x, z), px = x + (hash(s) - 0.5) * 5, pz = z + (hash(s + 1) - 0.5) * 5;
      const park = f.inside("p", px, pz);
      if (!free(px, pz, park ? 2.6 : 3.7)) continue;
      const u = f.use(px, pz), zn = f.zone(px, pz), h = hash(s + 2);
      if (f.opt.dem && !park && (f.rural ? f.rural.nature(px, pz) !== 0 : f.wild(px, pz, 0, 20, 9))) continue; // 산자락 풀밭
      if (!park && (u === 5 || (u === 4 && h < 0.8))) continue; // 공사장·운동장은 비워 둠
      if (park || (h > 0.74 && !zn.nocar && zn.id !== "museum" && !f.inside("q", px, pz))) {
        // 두세 대씩 나란히 (둘레 길 방향이 아니라 네모 격자에 맞춤)
        const a = hash(Math.round(px / 60) * 31 + Math.round(pz / 60)) < 0.5 ? 0 : Math.PI / 2;
        const cx = Math.cos(a), cz = -Math.sin(a);
        for (let q = -1; q <= 1; q++) {
          const qx = px + cx * q * 2.55, qz = pz + cz * q * 2.55;
          if (hash(s + 11 + q) < (park ? 0.74 : 0.6) && free(qx, qz, 1.9)) car(qx, qz, a, s + 20 + q);
        }
      } else if (h < 0.46) {
        const kd = f.rural ? (f.rural.jeju ? (zn.tree === "palm" && h < 0.2 ? "palm" : h < 0.36 ? "ever" : h < 0.42 ? "citrus" : "pine") : h < 0.3 ? "pine" : "zelkova") : h < 0.2 ? "zelkova" : h < 0.34 ? "ginkgo" : "pine", v = hash(s + 4);
        P.trees.add({ k: "t_" + kd + (kd === "zelkova" || kd === "citrus" || v < 0.5 ? 0 : 1), x: px, y: y(px, pz) - 0.02, z: pz, ry: v * 40, s: 0.62 + 0.3 * hash(s + 5), a: [kd === "ginkgo" ? 0 : kd === "zelkova" ? 1 : 2, v, 1, 0], t: [1, 1, 1] });
        if (hash(s + 6) < 0.3) P.props.add({ k: "s_bench", x: px + 1.7, y: y(px + 1.7, pz), z: pz, ry: Math.PI / 2, s: 1, a: [0, 0, v, 0], t: [1, 1, 1], r: 0.6 });
      } else if (h < 0.52) P.props.add({ k: "s_planter", x: px, y: y(px, pz), z: pz, ry: 0, s: 1, a: [0, 0, h, 0], t: [1, 1, 1], r: 0.5 });
    }
}

/** 산자락 숲: 지도엔 나무가 드문드문이라, 걷는 사람 둘레의 비탈·숲 바닥에만 그때그때 심음 (등산로·길·집 둘레는 비움) */
export const WOOD = 96;
export function plantWoods(f: StreetField, cx: number, cz: number, heightAt: (x: number, z: number) => number, y0: number, P: Placed) {
  const G_ = f.rural ? 8 : 9.6, r = new Float64Array(4), pt = new Float64Array(2), H = f.opt.heightAt, R = f.rural;
  for (let i = 0; i < WOOD / G_; i++)
    for (let j = 0; j < WOOD / G_; j++) {
      const s = Math.abs((cx * 7919 + i * 31 + cz * 104729 + j * 577) | 0);
      const x = cx * WOOD + (i + 0.1 + 0.8 * hash(s)) * G_, z = cz * WOOD + (j + 0.1 + 0.8 * hash(s + 1)) * G_;
      if (Math.abs(x) > f.hw - 2 || Math.abs(z) > f.hd - 2) continue;
      const hy = heightAt(x, z), sl = Math.hypot(H(x + 8, z) - H(x - 8, z), H(x, z + 8) - H(x, z - 8)) / 16;
      const h = hash(s + 2);
      if (R) {
        // 숲은 빽빽이, 억새 언덕·바위 비탈엔 드문드문
        const q = R.nature(x, z), p = q === 1 ? 0.9 : q === 2 ? 0.025 : q === 8 ? 0.12 : 0;
        if (h > p * (sl > 0.72 ? 0.3 : 1)) continue;
      } else if (h > (sl > 0.12 ? 0.86 : 0.12) || (sl > 0.95 && h > 0.25)) continue; // 평평한 풀밭과 바위 벼랑엔 드물게
      f.roads(x, z, r);
      if (Math.min(r[0], r[1]) < (R ? 2.2 : 3) || f.wall(x, z) < (R ? 2.4 : 3.8) || (R && f.shore && f.sandy(x, z)) || f.building(x, z) >= 0 || f.cleared(x, z) || f.land(x, z, false) < 1.5) continue;
      if (!R && !f.inside("g", x, z) && !f.wild(x, z, hy, r[0], 9)) continue;
      f.path(x, z, pt);
      if (pt[0] < 1.6) continue;
      // 산등성이 쪽은 소나무, 아래쪽은 참나무 숲 (느티나무 모형)
      const v = hash(s + 3), pine = hash(Math.floor(x / 60) * 13 + Math.floor(z / 60) * 57) * 0.7 + v * 0.3 > 0.55;
      if (R?.jeju) {
        // 곶자왈·오름: 늘푸른나무와 해송, 한라산 위쪽은 잎 진 나무도
        const kd = hy > 700 && v < 0.5 ? "zelkova0" : (pine ? "pine" : "ever") + (v < 0.5 ? 0 : 1);
        P.trees.add({ k: "t_" + kd, x, y: y0 + hy - 0.12, z, ry: v * 40, s: (kd.startsWith("ever") ? 0.85 : 0.62) + 0.4 * hash(s + 4), a: [2, v, 1, 0], t: [1, 1, 1], lim: 330 });
        continue;
      }
      P.trees.add({ k: pine ? "t_pine" + (v < 0.5 ? 0 : 1) : "t_zelkova0", x, y: y0 + hy - 0.12, z, ry: v * 40, s: 0.66 + 0.42 * hash(s + 4), a: [pine ? 2 : 1, v, 1, 0], t: [1, 1, 1], lim: 330 });
    }
}

/** 가게 앞 물건·실외기 (건물 벽을 지을 때마다) */
export function placeShops(f: StreetField, shops: ShopSpot[], acs: AcSpot[], heightAt: (x: number, z: number) => number, y0: number, props: Spots) {
  for (const a of acs) props.add({ k: "s_ac", x: a.x + a.nx * 0.27, y: a.y, z: a.z + a.nz * 0.27, ry: Math.atan2(a.nx, a.nz), s: 1, a: [0, 0, 0, 0], t: [1, 1, 1] });
  for (const o of shops) {
    if (o.big) continue;
    const h = (j: number) => hash(Math.floor(o.seed * 1e6) + j * 211);
    const ry = Math.atan2(o.nx, o.nz), ux = o.nz, uz = -o.nx;
    const place = (k: string, along: number, out: number, extra: Partial<Item> = {}) => {
      const x = o.x + ux * along + o.nx * out, z = o.z + uz * along + o.nz * out;
      if (f.building(x, z) >= 0 || f.carriage(x, z) < 0.5) return;
      props.add({ k, x, y: y0 + heightAt(x, z) + f.step(x, z), z, ry: ry + (h(9) - 0.5) * 0.3, s: 1, a: [0, 0, h(7), 0], t: [1, 1, 1], r: 0.4, ...extra });
    };
    if (h(1) < (o.craft ? 0.4 : 0.18)) place("s_planter", (h(2) - 0.5) * o.w * 0.8, 0.42);
    if (h(3) < (o.craft ? 0.3 : 0.16)) place("s_aframe", (h(4) - 0.5) * o.w * 0.7, 0.85, { r: 0.3 });
    if (o.craft && h(5) < 0.1) place("s_stonebench", (h(6) - 0.5) * o.w * 0.5, 0.5, { r: 0.5 });
    if (!o.craft && h(8) < 0.12) place("c_scooter", (h(6) - 0.5) * o.w * 0.6, 0.75, { ry: ry + 1.3, r: 0.4 });
  }
}
export type { Line };
