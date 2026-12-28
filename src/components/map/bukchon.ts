/**
 * 북촌 한옥마을 (가회동 31번지 일대, 북촌로11길): 실제 건물 윤곽·길·땅 높이 위에 한옥을 한 채씩 지은 동네 (hanokTown.ts).
 * - 자리·모양·비탈은 실제 자료(OSM 윤곽, AWS 고도), 담·창살·기와의 생김은 위키미디어 공용의 북촌로11길 사진을 보고 그림 (사진을 무늬로 쓰지 않음)
 * - 집마다의 창·대문·마당 살림은 자리로 정한 것: 실제 집을 하나하나 조사한 것이 아님
 * - 창과 지도가 같은 집을 씀. 동네를 줄여 꾸민 장면이 아니므로 SCENE_ONLY(핀만)에 넣지 않는다 (12월에 그 목록에 들어가 지도에서 사라졌던 곳)
 */
import * as THREE from "three";
import { dioCtx } from "./dioramaKit";
import type { DioModel } from "./dioramaModels";
import { slice, type SliceCtx } from "./dioramaSlice";
import { Acc, hanokShaped, hanokTown, laneStrip, lathe, polyMid, type Lane, type Lod, type TownOut } from "./hanokTown";
import { townMaterials } from "./hanokTownMaterials";

type P2 = [number, number];
/** 이름난 비탈 골목(북촌로11길)의 가운데쯤 */
const PIN: P2 = [37.5826, 126.983], MID: P2 = [30, -35], R = 70;
const AT: P2 = [PIN[0] - MID[1] / 110540, PIN[1] + MID[0] / (111320 * Math.cos((PIN[0] * Math.PI) / 180))];
/** 골목 북쪽 끝(위)과 남쪽 끝(아래), 핀에서 잰 미터 */
const ALLEY: [P2, P2] = [[31.9, -86.1], [64.4, 16.4]];

const small = () => typeof window !== "undefined" && Math.min(window.innerWidth, window.innerHeight) < 700;
const segD = (x: number, z: number, [a, b]: [P2, P2]) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};

const isHome = (p: number[], b: number[]) => b[1] !== 2 && hanokShaped(p);

/** 지도 자료에서 둘레 건물·길을 조각 좌표로 */
function survey(c: { data: Pick<SliceCtx["data"], "b" | "r">; off: P2 }, r: number) {
  const homes: number[][] = [], others: number[][] = [], lanes: Lane[] = [];
  for (const b of c.data.b) {
    const p = b.slice(2).map((v, k) => v - c.off[k % 2]);
    let near = false;
    for (let i = 0; i + 1 < p.length; i += 2) if (Math.abs(p[i]) < r && Math.abs(p[i + 1]) < r) near = true;
    if (near) (isHome(p, b) ? homes : others).push(p);
  }
  for (const q of c.data.r) {
    const p: P2[] = [];
    for (let i = 1; i + 1 < q.length; i += 2) p.push([q[i] - c.off[0], q[i + 1] - c.off[1]]);
    if (p.some(([x, z]) => Math.abs(x) < r + 20 && Math.abs(z) < r + 20)) lanes.push({ p, w: q[0] >= 8 ? q[0] : 3 });
  }
  return { homes, others, lanes };
}

function pave(c: { g: THREE.Object3D; H: SliceCtx["H"]; r: number }, lanes: Lane[], solid: number[][], M: ReturnType<typeof townMaterials>) {
  const A = new Acc(), J = new Acc();
  let k = 0;
  const ends: P2[] = [];
  for (const l of lanes) {
    if (l.w >= 8) continue;
    laneStrip(A, l.p, c.H, solid, { max: 2.7, min: 1.1, lift: 0.05 + (k++ % 5) * 0.004, r: c.r - 0.05, v0: k * 0.37 });
    ends.push(l.p[0], l.p[l.p.length - 1]);
  }
  // 갈림목: 아스팔트를 덧댐
  const seen: P2[] = [];
  for (const [x, z] of ends) {
    if (Math.max(Math.abs(x), Math.abs(z)) > c.r - 2 || seen.some((q) => Math.hypot(q[0] - x, q[1] - z) < 2)) continue;
    seen.push([x, z]);
    const n = 14, q = J.v(x, c.H(x, z) + 0.085, z, 0, 1, 0, 0, 0);
    const ring = Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2, a = x + Math.cos(t) * 1.5, b = z + Math.sin(t) * 1.5;
      return J.v(a, c.H(a, b) + 0.078, b, 0, 1, 0, (a - x) / 3, (b - z) / 3);
    });
    for (let i = 0; i < n; i++) J.tri(q, ring[(i + 1) % n], ring[i]);
  }
  for (const m of [A.mesh(M.alley, "HT_alley"), J.mesh(M.asphalt, "HT_asphalt")]) {
    if (!m) continue;
    m.castShadow = false;
    c.g.add(m);
  }
}

/** 골목의 사람·마당의 나무 */
function life(c: SliceCtx, town: TownOut, line: [P2, P2], clay: THREE.Material) {
  const { rnd, spots } = c, [a, b] = line, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
  for (const [x, y, z, ar] of town.yards) {
    if (ar < 8 || rnd() > (small() ? 0.2 : 0.36)) continue;
    const h = 2.6 + rnd() * 1.9;
    c.b.tree(x + (rnd() - 0.5) * 0.8, y, z + (rnd() - 0.5) * 0.8, ar > 16 ? h + 0.8 : h, rnd() < 0.6 ? "pine" : "leaf");
    if (ar > 14 && segD(x, z, line) < 20) c.b.tree(x + 1.1, y, z - 0.9, 0.6 + rnd() * 0.5, "bush");
  }
  // 대문 옆 화분
  const pots = new Acc();
  for (const [x, , z, q] of town.gates) {
    if (segD(x, z, line) > 12 || rnd() > 0.6) continue;
    const s = rnd() < 0.5 ? 1 : -1;
    for (const [k, h] of [[1.35, 0.55 + rnd() * 0.3], [1.78, 0.4 + rnd() * 0.25]] as const) {
      const a = x + Math.cos(q) * s * k - Math.sin(q) * 0.78, b = z - Math.sin(q) * s * k - Math.cos(q) * 0.78, g = c.H(a, b) + 0.04, r = h * 0.3;
      lathe(pots, a, g, b, [[r * 0.72, 0], [r, r * 1.5], [r * 1.1, r * 1.55], [r * 1.08, r * 1.75], [r * 0.9, r * 1.7], [0, r * 1.6]], 12);
      c.b.tree(a, g + r * 1.2, b, h, "bush");
    }
  }
  const pm = pots.mesh(clay, "HT_pots");
  if (pm) c.g.add(pm);
  // 골목을 오르내리는 사람과 서서 사진 찍는 사람
  for (let i = 0; i < 11; i++) {
    const s = (rnd() < 0.5 ? -1 : 1) * (0.35 + rnd() * 0.75), p: number[] = [];
    for (let t = 3; t < L - 3; t += 3) {
      const x = a[0] + (dx * t) / L + nx * s, z = a[1] + (dz * t) / L + nz * s;
      if (Math.max(Math.abs(x), Math.abs(z)) < c.r - 1) p.push(x, c.H(x, z) + 0.06, z);
    }
    if (rnd() < 0.5) {
      const q: number[] = [];
      for (let k = p.length - 3; k >= 0; k -= 3) q.push(p[k], p[k + 1], p[k + 2]);
      p.splice(0, p.length, ...q);
    }
    spots.walks!.push({ p, sp: 0.6 + rnd() * 0.4, s: rnd() * L, v: rnd(), who: HANBOK[i % 5] });
  }
  // r = 골목 아래쪽(0)에서 잰 보는 방향
  for (const [t, s, r, who] of [[0.2, 0.95, 3.0, "p_hanbok_f"], [0.205, 0.4, 3.3, "p_hanbok_f"], [0.245, 0.75, 0.1, ""], [0.36, -1.0, 2.6, ""], [0.5, 0.9, 3.0, "p_hanbok_f"], [0.505, 0.35, 3.2, "p_hanbok_f"], [0.545, 0.6, 0, ""], [0.7, -0.9, 0.2, ""], [0.84, 0.6, 0.1, "p_hanbok_f"], [0.845, 1.2, -0.2, "p_hanbok_f"]] as const) {
    const x = a[0] + dx * t + nx * s, z = a[1] + dz * t + nz * s, y = c.H(x, z) + 0.06, q = r + Math.atan2(dx, dz);
    spots.walks!.push({ p: [x, y, z, x + Math.sin(q), y, z + Math.cos(q)], sp: 0, s: 0, v: rnd(), who: who || undefined });
  }
}
/** 북촌은 한복 차림이 많은 곳: 걷는 사람 다섯 가운데 둘 */
const HANBOK = ["p_hanbok_f", undefined, "p_hanbok_f", undefined, undefined];

/** 지도(디오라마 보기)에 놓는 같은 동네: 원점은 이름난 골목 한가운데. 집은 실제 윤곽 자리마다, 원래 상자 집은 clears 로 지움 */
const SPOT: P2 = [48.1, -34.9], MAP_R = 88;
function onMap(night: boolean): DioModel {
  const { land, H } = dioCtx, group = new THREE.Group();
  if (!land || !H) return { group, noMap: true };
  const M = townMaterials(night, true), off: P2 = [land.off[0] + SPOT[0], land.off[1] + SPOT[1]], h0 = H(SPOT[0], SPOT[1]), ground = (x: number, z: number) => H(SPOT[0] + x, SPOT[1] + z) - h0;
  const all = survey({ data: land, off }, MAP_R + 20);
  const homes = all.homes.filter((p) => Math.hypot(...polyMid(p)) < MAP_R), others = [...all.others, ...all.homes.filter((p) => Math.hypot(...polyMid(p)) >= MAP_R)];
  const town = hanokTown({ polys: homes, others, H: ground, lanes: all.lanes, mats: M, lod: () => 2 });
  group.add(town.group);
  pave({ g: group, H: ground, r: MAP_R * 0.8 }, all.lanes, [...homes, ...others], M);
  group.traverse((o) => (o.userData.lmPart = true));
  const clears: [number, number, number][] = [];
  for (const p of homes) {
    // 지도 쪽은 집 가운데를 점 평균으로도, 네모 가운데로도 셈
    const [x, z] = polyMid(p), u = p.filter((_, i) => !(i % 2)), v = p.filter((_, i) => i % 2);
    clears.push([x, z, 0.8], [(Math.min(...u) + Math.max(...u)) / 2, (Math.min(...v) + Math.max(...v)) / 2, 0.8]);
  }
  const at: P2 = [PIN[0] - SPOT[1] / 110540, PIN[1] + SPOT[0] / (111320 * Math.cos((PIN[0] * Math.PI) / 180))];
  return { group, homes: true, free: true, path: 0, spot: at, pin: 9, ground: () => 0, keep: [50, 60], feet: [], clears };
}

export function bukchon(night: boolean): DioModel {
  if (dioCtx.map) return onMap(night);
  const phone = small(), M = townMaterials(night, phone), line: [P2, P2] = [[ALLEY[0][0] - MID[0], ALLEY[0][1] - MID[1]], [ALLEY[1][0] - MID[0], ALLEY[1][1] - MID[1]]];
  const near = phone ? 6.5 : 13, low = phone ? 16 : 27;
  const lod = (x: number, z: number): Lod => {
    const d = segD(x, z, line);
    return d < near ? 0 : d < low ? 1 : 2;
  };
  const m = slice(night, {
    area: "gyeongbok",
    at: AT,
    r: R,
    dem: "bukchon",
    mine: (p, b) => isHome(p, b),
    bare: "#8f887c",
    grass: "#7f9358",
    wood: 0.4,
    street: null,
    cars: 0,
    people: phone ? 0.08 : 0.2,
    top: 14,
    paint: (x, z, area) => (["#cdc3b1", "#bfb4a2", "#d6cdbd", "#a9a095"].map((q) => [q, "#8d8a83"] as [string, string])[Math.abs(Math.round(x + z + area)) % 4]),
    cam: { yaw: 0.31, m: 76, lift: 0.4, at: [15.5, -1, 6.5] },
    extra: (c) => {
      const { homes, others, lanes } = survey(c, c.r + 1), solid = [...homes, ...others];
      const town = hanokTown({ polys: homes, others, H: c.H, lanes, mats: M, lod, r: c.r });
      c.g.add(town.group);
      pave(c, lanes, solid, M);
      life(c, town, line, M.clay);
    },
  });
  const drop = m.dispose;
  m.dispose = () => {
    drop?.();
    M.dispose();
  };
  return m;
}
