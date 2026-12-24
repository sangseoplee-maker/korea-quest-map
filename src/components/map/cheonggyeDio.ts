/**
 * 청계천 디오라마 창 둘: 청계광장(폭포·스프링·모전교), 청계천(나래교~버들다리)
 * 지도와 같은 물길(cheonggyeStream)을 실물 크기로 짓고, 둘레 길·건물은 OpenStreetMap 윤곽을 길쭉한 네모로 오려 세움.
 * 건물 높이는 지역 자료(public/areas)의 값 그대로 — 실측이 없는 건물은 추정값. 외벽 무늬는 창 간격만 맞춘 일반 무늬이고 간판엔 상호를 넣지 않음.
 */
import * as THREE from "three";
import TOWN from "@/data/cheonggyeTown.json";
import CG from "@/data/cheonggye.json";
import { fromLocal, toLocal } from "@/lib/areas";
import type { DioModel } from "./dioramaModels";
import { dioCtx, rng } from "./dioramaKit";
import { relief } from "./cheonggyeMats";
import { buildCheonggye, FALL_G, pt, Y } from "./cheonggyeStream";

/** g·z 가운데, h 물길 방향 반길이, w 가로 반너비, b 건물, r 길 */
type Town = { g: number; z: number; h: number; w: number; b: number[][]; r: number[][] };

const TOP = 0.55, BASE = -5.7; // 거리 바닥 · 받침 바닥 (지도와 같은 기준: 거리 0.55)

interface Face {
  bay: number;
  floor: number;
  wall: [number, number, number];
  win: [number, number, number];
  /** 창 너비·높이 비율, 가로로 이어진 띠창 */
  ww: number;
  wh: number;
  band?: boolean;
  gloss: number;
}
const FACES: Record<string, Face> = {
  glass: { bay: 1.5, floor: 3.9, wall: [150, 166, 174], win: [122, 146, 158], ww: 0.94, wh: 0.8, gloss: 0.22 },
  grid: { bay: 3.2, floor: 3.8, wall: [214, 210, 202], win: [98, 116, 130], ww: 0.66, wh: 0.56, gloss: 0.6 },
  stone: { bay: 3.6, floor: 3.9, wall: [186, 178, 168], win: [88, 104, 118], ww: 0.5, wh: 0.6, gloss: 0.7 },
  strip: { bay: 4.2, floor: 3.4, wall: [222, 218, 210], win: [106, 124, 136], ww: 1, wh: 0.5, band: true, gloss: 0.7 },
  tile: { bay: 2.8, floor: 3.2, wall: [198, 184, 170], win: [94, 108, 120], ww: 0.6, wh: 0.5, gloss: 0.8 },
};

function faceMat(f: Face, seed: number, night: boolean) {
  const n = 8, r = rng(seed), tint = Array.from({ length: n * n }, r);
  const m = new THREE.MeshStandardMaterial({
    ...relief(256, 256, [f.bay * n, f.floor * n], 0.12, (u, v) => {
      const i = Math.floor(u * n), j = Math.floor(v * n), x = u * n - i, y = v * n - j;
      const w = (f.band || Math.abs(x - 0.5) < f.ww / 2) && Math.abs(y - 0.5) < f.wh / 2;
      const mull = f.band && Math.abs(x - 0.5) > 0.46, t = (tint[j * n + i] - 0.5) * 34;
      if (w && !mull) return { r: f.win[0] + t, g: f.win[1] + t, b: f.win[2] + t, h: 0 };
      const d = y < 0.06 ? -14 : 0;
      return { r: f.wall[0] + d, g: f.wall[1] + d, b: f.wall[2] + d, h: 1 };
    }),
    roughness: f.gloss,
    metalness: f.gloss < 0.4 ? 0.25 : 0,
    vertexColors: true,
  });
  if (night) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d")!;
    x.fillStyle = "#000";
    x.fillRect(0, 0, 256, 256);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        if (r() > 0.42) continue;
        x.fillStyle = ["#ffd89a", "#ffe9c4", "#dfe9ff"][Math.floor(r() * 3)];
        x.globalAlpha = 0.45 + r() * 0.55;
        x.fillRect(((i + 0.5 - f.ww / 2) / n) * 256 + 1, ((j + 0.5 - f.wh / 2) / n) * 256 + 1, (f.ww / n) * 256 - 2, (f.wh / n) * 256 - 2);
      }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.copy(m.map!.repeat);
    t.colorSpace = THREE.SRGBColorSpace;
    m.emissive.set("#ffffff");
    m.emissiveMap = t;
    m.emissiveIntensity = 0.9;
  }
  return m;
}

/** 1층 가게 띠: 유리문·차양·빈 간판 (상호 없음) */
function shopMat(night: boolean) {
  const c = document.createElement("canvas"), e = document.createElement("canvas"), r = rng(17);
  c.width = e.width = 1024;
  c.height = e.height = 128;
  const x = c.getContext("2d")!, q = e.getContext("2d")!;
  x.fillStyle = "#8d867b";
  x.fillRect(0, 0, 1024, 128);
  q.fillStyle = "#000";
  q.fillRect(0, 0, 1024, 128);
  const sign = ["#3f6f86", "#a8483a", "#c9a24a", "#5b7f58", "#d9d6cc", "#6d5a7a", "#2f4a63", "#b9673c"];
  for (let i = 0; i < 12; i++) {
    const a = (i * 1024) / 12, w = 1024 / 12;
    x.fillStyle = sign[Math.floor(r() * sign.length)];
    x.fillRect(a + 3, 6, w - 6, 26);
    x.fillStyle = r() < 0.75 ? "#39464e" : "#a3a7a6"; // 유리문 또는 내린 셔터
    x.fillRect(a + 5, 40, w - 10, 84);
    x.fillStyle = "rgba(220,230,232,0.35)";
    x.fillRect(a + w / 2 - 1.5, 40, 3, 84);
    if (r() < 0.65) {
      q.fillStyle = r() < 0.5 ? "#ffdfa8" : "#fff1d6";
      q.fillRect(a + 5, 40, w - 10, 84);
      q.fillRect(a + 3, 6, w - 6, 26);
    }
  }
  const tex = (k: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(k);
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(1 / 44, 1 / 4.2);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const m = new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.6, vertexColors: true });
  if (night) {
    m.emissive.set("#ffffff");
    m.emissiveMap = tex(e);
    m.emissiveIntensity = 0.75;
  }
  return m;
}

class Bag {
  private m = new Map<THREE.Material, { p: number[]; n: number[]; u: number[]; c: number[] }>();
  tri(mt: THREE.Material, v: [number, number, number][], n: [number, number, number], u: [number, number][], c: THREE.Color) {
    let b = this.m.get(mt);
    if (!b) this.m.set(mt, (b = { p: [], n: [], u: [], c: [] }));
    for (let i = 0; i < 3; i++) {
      b.p.push(...v[i]);
      b.n.push(...n);
      b.u.push(...u[i]);
      b.c.push(c.r, c.g, c.b);
    }
  }
  /** a→b 바닥선 위로 y0~y1 벽 (바깥 = n) */
  wall(mt: THREE.Material, a: [number, number], b: [number, number], y0: number, y1: number, s: number, c: THREE.Color, v0 = 0, flip = false) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const n: [number, number, number] = [((b[1] - a[1]) / l) * (flip ? -1 : 1), 0, (-(b[0] - a[0]) / l) * (flip ? -1 : 1)];
    const P: [number, number, number][] = [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]];
    const U: [number, number][] = [[s, v0], [s + l, v0], [s + l, v0 + y1 - y0], [s, v0 + y1 - y0]];
    for (const o of flip ? [[0, 1, 2], [0, 2, 3]] : [[0, 2, 1], [0, 3, 2]]) this.tri(mt, o.map((i) => P[i]), n, o.map((i) => U[i]), c);
  }
  flat(mt: THREE.Material, poly: [number, number][], y: number, c: THREE.Color) {
    const v2 = poly.map((p) => new THREE.Vector2(p[0], p[1]));
    for (const t of THREE.ShapeUtils.triangulateShape(v2, [])) {
      const [a, b, d] = t.map((i) => poly[i]);
      const up = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]) < 0;
      const o = up ? [a, b, d] : [a, d, b];
      this.tri(mt, o.map((p) => [p[0], y, p[1]]), [0, 1, 0], o.map((p) => [p[0], p[1]]), c);
    }
  }
  build() {
    return [...this.m].map(([mt, b]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(b.u, 2));
      g.setAttribute("color", new THREE.Float32BufferAttribute(b.c, 3));
      return new THREE.Mesh(g, mt);
    });
  }
}

const WHITE = new THREE.Color("#ffffff");

function town(b: Bag, T: Town, night: boolean) {
  const mats = Object.fromEntries(Object.entries(FACES).map(([k, f], i) => [k, faceMat(f, 40 + i, night)]));
  const shop = shopMat(night), roof = new THREE.MeshStandardMaterial({ color: "#a7a8a4", roughness: 0.95, vertexColors: true });
  for (const m of [...Object.values(mats), shop, roof]) m.shadowSide = THREE.FrontSide; // 바닥이 없는 상자라 앞면으로 그림자
  T.b.forEach((v, i) => {
    const r = rng(i * 131 + 7), [h] = v;
    let p: [number, number][] = [];
    for (let k = 2; k < v.length; k += 2) p.push([v[k], v[k + 1]]);
    const ar = p.reduce((s, a, k) => s + a[0] * p[(k + 1) % p.length][1] - p[(k + 1) % p.length][0] * a[1], 0) / 2;
    if (ar < 0) p = p.reverse(); // 바깥이 늘 같은 쪽
    // 윤곽이 겹친 건물끼리 벽이 딱 붙어 어른거리지 않게 조금씩 다르게 줄임
    const ox = p.reduce((q, a) => q + a[0], 0) / p.length, oz = p.reduce((q, a) => q + a[1], 0) / p.length, k0 = 1 - ((i * 7) % 9) * 0.0025;
    p = p.map(([x, z]) => [ox + (x - ox) * k0, oz + (z - oz) * k0]);
    const kind = h > 60 ? (r() < 0.62 ? "glass" : "stone") : h > 26 ? ["glass", "grid", "stone", "strip"][Math.floor(r() * 4)] : ["strip", "grid", "tile", "tile"][Math.floor(r() * 4)];
    const tone = 0.86 + r() * 0.24, c = new THREE.Color(tone * (1 + (r() - 0.5) * 0.08), tone, tone * (1 - r() * 0.07));
    const y1 = TOP + h, g1 = Math.min(TOP + (h > 26 ? 5 : 3.9), y1 - 1), rim = 0.9;
    let s = 0;
    p.forEach((a, k) => {
      const d = p[(k + 1) % p.length], l = Math.hypot(d[0] - a[0], d[1] - a[1]);
      b.wall(shop, a, d, TOP, g1, s, WHITE, 4.2 - (g1 - TOP) > 0 ? 0 : 4.2 - (g1 - TOP), false);
      b.wall(mats[kind], a, d, g1, y1, s, c, 0, false);
      b.wall(roof, a, d, y1 - rim, y1, s, c, 0, true); // 옥상 난간 안쪽
      s += l;
    });
    b.flat(roof, p, y1 - rim, c);
    // 옥상 기계실·물탱크
    const cx = ox, cz = oz, c2 = c.clone().multiplyScalar(0.8), area = Math.abs(ar);
    if (area > 130 && inside(p, cx, cz)) {
      const w = Math.min(9, Math.sqrt(area) * 0.3), hh = h > 40 ? 4.5 : 2.6, a = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]), C = Math.cos(a), S = Math.sin(a);
      const q = [[-1, -0.6], [1, -0.6], [1, 0.6], [-1, 0.6]].map(([e, f]): [number, number] => [cx + (e * C - f * S) * w * 0.5, cz + (e * S + f * C) * w * 0.5]);
      q.forEach((e, k) => b.wall(roof, e, q[(k + 1) % 4], y1 - rim, y1 + hh, 0, c2));
      b.flat(roof, q, y1 + hh, c2);
    }
  });
}

function inside(p: [number, number][], x: number, z: number) {
  let k = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) k = !k;
  return k;
}

function build(T: Town, night: boolean): DioModel {
  const H = T.h, W = T.w, C = fromLocal(T.g, T.z, CG.o as [number, number]);
  const cg = buildCheonggye({ toXZ: (la, lo) => toLocal(la, lo, C), hw: H, hd: W, range: [T.g - H - 14, T.g + H + 14], night, road: "#6c7074", fine: true, open: true })!;
  const g = new THREE.Group();
  g.add(cg.group);

  // ── 땅(보도블록)과 찻길: 모서리가 둥근 네모, 물길 자리는 도려냄
  const land = new THREE.MeshStandardMaterial({ ...relief(256, 256, [4, 4], 0.02, (u, v) => {
    const j = Math.floor(v * 10), x = u * 10 + (j % 2) * 0.5, fx = x - Math.floor(x), fy = v * 10 - j;
    const e = fx < 0.05 || fy < 0.06, t = ((Math.floor(x) * 7 + j * 13) % 5) * 3;
    return e ? { r: 148, g: 144, b: 136, h: 0 } : { r: 176 + t, g: 171 + t, b: 161 + t, h: 1 };
  }), roughness: 0.95, vertexColors: true });
  const road = new THREE.MeshStandardMaterial({ color: "#6c7074", roughness: 0.96, vertexColors: true });
  const soil = new THREE.MeshStandardMaterial({ color: "#9a6b45", roughness: 1, vertexColors: true });
  const rc = H * 0.13, rw = rc * (W / H), ring: [number, number][] = [];
  for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const)
    for (let i = 0; i <= 6; i++) {
      const a = ((a0 + i / 6) * Math.PI) / 2;
      ring.push([sx * (H - rc) + Math.cos(a) * rc, sz * (W - rw) + Math.sin(a) * rw]);
    }
  const G = new Bag();
  G.flat(land, ring, TOP, WHITE);
  const inRing = (x: number, z: number) => {
    const ex = (Math.abs(x) - (H - rc)) / rc, ez = (Math.abs(z) - (W - rw)) / rw;
    return ex <= 1 && ez <= 1 && (ex <= 0 || ez <= 0 || Math.hypot(ex, ez) <= 1);
  };
  for (const [w, x0, z0, x1, z1] of T.r) {
    const l = Math.hypot(x1 - x0, z1 - z0);
    if (l < 0.3 || !inRing(x0 * 0.999, z0 * 0.999) || !inRing(x1 * 0.999, z1 * 0.999)) continue;
    const ux = ((x1 - x0) / l) * (w / 2), uz = ((z1 - z0) / l) * (w / 2);
    const K = (x: number, z: number): [number, number] => [Math.max(-H, Math.min(H, x)), Math.max(-W, Math.min(W, z))];
    G.flat(road, [K(x0 - uz, z0 + ux), K(x1 - uz, z1 + ux), K(x1 + uz, z1 - ux), K(x0 + uz, z0 - ux)], TOP + 0.04, WHITE);
    for (const [x, z] of [[x0, z0], [x1, z1]]) G.flat(road, Array.from({ length: 10 }, (_, i) => K(x + Math.cos(i * 0.628) * w * 0.5, z + Math.sin(i * 0.628) * w * 0.5)), TOP + 0.04, WHITE);
  }
  const ground = G.build();
  g.add(...ground);
  cg.carve(ground);
  const B = new Bag();
  town(B, T, night);

  // ── 받침 옆면: 물길이 지나는 양 끝은 그 자리 높이까지만 흙을 채워 단면이 보이게
  g.updateMatrixWorld(true);
  const solid = cg.group.children.filter((o) => (o as THREE.Mesh).isMesh && !(o as THREE.InstancedMesh).isInstancedMesh && !["water", "foam", "fall", "railG", "railW", "railS"].includes(o.name));
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  const topAt = (x: number, z: number) => {
    if (!cg.inside(x, z)) return TOP;
    ray.set(new THREE.Vector3(x * (1 - 0.35 / H), 3, z), down);
    const h = ray.intersectObjects(solid, false)[0];
    return h ? Math.max(Y.bed, Math.min(TOP, h.point.y)) : Y.bed;
  };
  const cut = new THREE.MeshStandardMaterial({ color: night ? "#22383d" : "#6f938c", roughness: 0.25, transparent: true, opacity: 0.9 });
  ring.forEach((a, i) => {
    const d = ring[(i + 1) % ring.length], l = Math.hypot(d[0] - a[0], d[1] - a[1]), n = i % 14 === 6 || i % 7 !== 6 ? 1 : Math.ceil(l / 0.8);
    let s = 0;
    for (let k = 0; k < n; k++) {
      const L = (t: number): [number, number] => [a[0] + (d[0] - a[0]) * t, a[1] + (d[1] - a[1]) * t];
      const p = L(k / n), q = L((k + 1) / n), y = topAt((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
      B.wall(soil, p, q, BASE - H * 0.036, y, s, WHITE, 0, false); // 받침의 잔디 띠까지 덮음
      if (y < Y.water) B.wall(cut, p, q, y, Y.water, s, WHITE, 0, false);
      s += l / n;
    }
  });
  g.add(...B.build());

  // ── 물길이 화면 안쪽에서 앞쪽(+z)으로 흐르게 돌려 받침 위에 올림
  g.rotation.y = -Math.PI / 2;
  g.position.y = -BASE;
  const root = new THREE.Group();
  root.add(g);
  root.traverse((o) => {
    if (["water", "foam", "fall", "bed", "reed"].includes(o.name)) o.userData.noCast = true;
  });
  // 사람: 산책로를 12m씩, 다리 위
  const walk: NonNullable<DioModel["walk"]> = [];
  const R = (v: THREE.Vector3, hx: number, hz: number, y: number) => walk.push([-v.z - hx, v.x - hz, -v.z + hx, v.x + hz, y - BASE]);
  for (let q = Math.max(T.g - H + 8, FALL_G + 62); q < T.g + H - 8; q += 12) {
    const t = cg.frame.at(q);
    R(pt(t, t.pn, 0), 0.8, 6, Y.path);
    if (t.ps !== null && q < -560) R(pt(t, t.ps, 0), 0.5, 6, Y.path);
    R(pt(t, t.n - 2.4, 0), 0.9, 6, Y.side);
    R(pt(t, t.so + 2.4, 0), 0.9, 6, Y.side);
  }
  return {
    group: root,
    keep: [H * 0.835, H * 0.835],
    slim: W / H,
    ground: () => TOP - BASE,
    noTree: () => true,
    walk,
    update: (t) => cg.update(t, 200),
    ready: cg.ready,
  };
}

/** 지도엔 같은 물길이 이미 실물 크기로 있음 → 핀만 */
const pinOnly = (): DioModel => ({ group: new THREE.Group(), noMap: true });

export function cheonggyePlazaDio(night: boolean): DioModel {
  if (dioCtx.map) return pinOnly();
  const m = build(TOWN.plaza as Town, night);
  m.cam = { yaw: 3.0, lift: 0.5, dist: 0.3, at: [0, -78, 4] };
  return m;
}

export function cheonggyecheonDio(night: boolean): DioModel {
  if (dioCtx.map) return pinOnly();
  const m = build(TOWN.stream as Town, night);
  m.cam = { yaw: 0.16, lift: 1.4, dist: 0.66 };
  return m;
}
