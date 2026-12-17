/**
 * 구역 디오라마 (동네 전체를 한 판으로): 실제 지형 + 지도 건물 수천 채 + 궁궐 기와지붕 + 나무·길·차·사람
 * + 계절(봄·여름·가을·겨울)과 하루 시각(해 위치·밤 불빛).
 *
 * 데이터: public/districts/<id>.json (scripts/build-district.mjs, © OpenStreetMap 기여자 ODbL, 지형 AWS Terrain Tiles)
 * 주인공 건물(광화문·근정전 등)은 기존 정밀 모형(dioramaModels.ts)을 실제 자리에 그대로 놓는다.
 */
import * as THREE from "three";
import { BUILD } from "../map/dioramaModels";
import { Batch, eaveY, hall, makeKit, roof, type Kit, type RoofOpt } from "../map/dioramaKit";
import type { TreeModel } from "../map/nature";
import { Acc, addSnow, area2, canvasTex, centroid, obb, pairs, pip, rng, type P2 } from "./geom";
import type { Season } from "./sun";

export interface DistrictData {
  v: number;
  id: string;
  name: { ko: string; en: string };
  center: [number, number];
  hw: number;
  hd: number;
  b: number[][];
  r: number[][];
  w: number[][];
  g: number[][];
  q: number[][];
  u: number[][];
  k: number[][];
  e: number[];
  hero: { id: string; x: number; z: number; rot: number }[];
}

export interface Quality {
  trees: number; // 나무 최대 수
  groundTex: number; // 땅 그림 가로 화소
  shadowTrees: boolean;
  cars: number;
  people: number;
}
export const QUALITY: Record<"high" | "low", Quality> = {
  high: { trees: 26000, groundTex: 2048, shadowTrees: true, cars: 420, people: 700 },
  low: { trees: 11000, groundTex: 1280, shadowTrees: false, cars: 200, people: 300 },
};

const VEX = 1.15; // 높이 과장
const BASE_Y = 4; // 가장 낮은 땅 높이
const BOTTOM = -46; // 받침 바닥

type Hero = { id: string; x: number; z: number; rot: number };
/** 주인공 모형: 차지하는 네모(모형 좌표 [x0, z0, x1, z1]), 이름 */
const HERO_DEF: Record<string, { ext: [number, number, number, number]; label: { ko: string; en: string }; labelY: number }> = {
  gwanghwamun: { ext: [-33, -10, 33, 58], label: { ko: "광화문", en: "Gwanghwamun" }, labelY: 28 },
  geunjeongjeon: { ext: [-48, -52, 48, 52], label: { ko: "근정전", en: "Geunjeongjeon" }, labelY: 32 },
  gyeonghoeru: { ext: [-90, -60, 46, 60], label: { ko: "경회루", en: "Gyeonghoeru" }, labelY: 26 },
  hyangwonjeong: { ext: [-12, -34, 12, 12], label: { ko: "향원정", en: "Hyangwonjeong" }, labelY: 16 },
  cheongwadae: { ext: [-40, -40, 40, 40], label: { ko: "청와대", en: "Cheong Wa Dae" }, labelY: 30 },
  sejong: { ext: [-6, -6, 6, 6], label: { ko: "세종대왕상", en: "King Sejong Statue" }, labelY: 16 },
  yisunsin: { ext: [-5, -5, 5, 12], label: { ko: "이순신 장군상", en: "Admiral Yi Sun-sin" }, labelY: 24 },
};

export interface District {
  root: THREE.Group;
  size: { hw: number; hd: number; top: number };
  labels: { text: { ko: string; en: string }; pos: THREE.Vector3 }[];
  ground: (x: number, z: number) => number;
  /** 계절·밤 바꾸기 (밤 = 0~1) */
  setLook: (season: Season, night: number) => void;
  update: (t: number, dt: number, camDist: number) => void;
  dispose: () => void;
  stats: Record<string, number>;
}

export function buildDistrict(D: DistrictData, trees: TreeModel[] | null, q: Quality): District {
  const root = new THREE.Group();
  const hw = D.hw, hd = D.hd;
  const snow = { value: 0 };
  const stats: Record<string, number> = {};
  const R = rng(20261215);

  // ───────── 지형 높이
  const [cols, rows] = D.e;
  const hraw = D.e.slice(2);
  const hmin = Math.min(...hraw);
  const H = new Float32Array(cols * rows);
  for (let k = 0; k < H.length; k++) H[k] = (hraw[k] - hmin) * VEX + BASE_Y;
  const cell = (i: number, j: number) => H[Math.min(rows - 1, Math.max(0, j)) * cols + Math.min(cols - 1, Math.max(0, i))];
  const gx = (x: number) => ((x + hw) / (2 * hw)) * (cols - 1);
  const gz = (z: number) => ((z + hd) / (2 * hd)) * (rows - 1);
  const ground = (x: number, z: number) => {
    const fx = Math.min(cols - 1.0001, Math.max(0, gx(x))), fz = Math.min(rows - 1.0001, Math.max(0, gz(z)));
    const i = Math.floor(fx), j = Math.floor(fz), dx = fx - i, dz = fz - j;
    return (cell(i, j) * (1 - dx) + cell(i + 1, j) * dx) * (1 - dz) + (cell(i, j + 1) * (1 - dx) + cell(i + 1, j + 1) * dx) * dz;
  };

  // 주인공 자리는 평평하게 (모형 바닥이 땅에 딱 붙게)
  const heroes: (Hero & { y: number; c: number; s: number; ext: [number, number, number, number] })[] = [];
  for (const h0 of D.hero) {
    const def = HERO_DEF[h0.id];
    if (!def) continue;
    let h = h0;
    if (h.id === "hyangwonjeong") {
      // 정자 섬은 지도 자료의 향원지 연못 한가운데로
      let best: P2 | null = null, bd = 90;
      for (const w of D.w) {
        const [wx, wz] = centroid(pairs(w));
        const d = Math.hypot(wx - h.x, wz - h.z);
        if (d < bd) (bd = d), (best = [wx, wz]);
      }
      if (best) h = { ...h, x: best[0], z: best[1] };
    }
    const y = ground(h.x, h.z);
    heroes.push({ ...h, y, c: Math.cos(h.rot), s: Math.sin(h.rot), ext: def.ext });
  }
  const toHero = (h: (typeof heroes)[0], x: number, z: number): P2 => {
    // 장면 → 모형 좌표 (rotation.y = rot 의 역)
    const dx = x - h.x, dz = z - h.z;
    return [dx * h.c - dz * h.s, dx * h.s + dz * h.c];
  };
  const heroAt = (x: number, z: number, pad = 0) =>
    heroes.find((h) => {
      const [lx, lz] = toHero(h, x, z);
      return lx > h.ext[0] - pad && lx < h.ext[2] + pad && lz > h.ext[1] - pad && lz < h.ext[3] + pad;
    });
  {
    const BL = 18;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const x = (i / (cols - 1)) * 2 * hw - hw, z = (j / (rows - 1)) * 2 * hd - hd;
        for (const h of heroes) {
          const [lx, lz] = toHero(h, x, z);
          const ox = Math.max(h.ext[0] - lx, 0, lx - h.ext[2]), oz = Math.max(h.ext[1] - lz, 0, lz - h.ext[3]);
          const d = Math.hypot(ox, oz);
          if (d < BL) {
            const t = d / BL, w = 1 - t * t * (3 - 2 * t);
            H[j * cols + i] = H[j * cols + i] * (1 - w) + h.y * w;
          }
        }
      }
  }
  const top = Math.max(...H);

  // ───────── 땅 (높이 격자 메시 + 한 장 그림)
  const groundGeo = new THREE.PlaneGeometry(2 * hw, 2 * hd, cols - 1, rows - 1);
  groundGeo.rotateX(-Math.PI / 2);
  {
    const pos = groundGeo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) pos.setY(k, H[k]);
    groundGeo.computeVertexNormals();
  }
  const TW = q.groundTex, TH = Math.round((TW * hd) / hw);
  const gcan = document.createElement("canvas");
  gcan.width = TW;
  gcan.height = TH;
  const gtex = new THREE.CanvasTexture(gcan);
  gtex.colorSpace = THREE.SRGBColorSpace;
  gtex.anisotropy = 8;
  const groundMat = new THREE.MeshStandardMaterial({ map: gtex, roughness: 0.95 });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.receiveShadow = true;
  root.add(groundMesh);
  const px = (x: number) => ((x + hw) / (2 * hw)) * TW;
  const py = (z: number) => ((z + hd) / (2 * hd)) * TH;
  const mpp = (2 * hw) / TW; // 화소당 미터

  // 궁궐 마당 (궁장 안): 광화문 기준 네모 — 남쪽 담은 광화문, 북쪽 담은 신무문
  const gate = heroes.find((h) => h.id === "gwanghwamun");
  const palace = gate
    ? (() => {
        const loc: P2[] = [
          [-276, -2],
          [256, -2],
          [256, -858],
          [-276, -858],
        ];
        return loc.map(([lx, lz]) => [gate.x + lx * gate.c + lz * gate.s, gate.z - lx * gate.s + lz * gate.c] as P2);
      })()
    : null;

  const polys = (arr: number[][], from = 0) => arr.map((a) => pairs(a, from));
  const greens = polys(D.g), waters = polys(D.w), plazas = polys(D.q);
  const uses = D.u.map((a) => ({ t: a[0], p: pairs(a, 1) }));
  const roads = D.r.map((a) => ({ w: a[0], p: pairs(a, 1) }));
  const trails = D.k.map((a) => pairs(a, 0));

  const drawGround = (season: Season, night: number) => {
    const x = gcan.getContext("2d")!;
    const win = season === "winter";
    const C = {
      base: win ? "#e9ecef" : "#cdc6b8",
      res: win ? "#eceff2" : "#d3cbbd",
      com: win ? "#e4e7ea" : "#c3c0b9",
      school: win ? "#eef0f2" : "#d8c9a8",
      palace: win ? "#f1f3f5" : "#ddd0b4",
      grass: { spring: "#98c06a", summer: "#6c9e4a", autumn: "#b0a05a", winter: "#f2f4f6" }[season],
      forest: { spring: "#6f9a4b", summer: "#4c7d3a", autumn: "#8a7a45", winter: "#e8ecee" }[season],
      plaza: win ? "#e6e8ea" : "#dad5ca",
      water: night > 0.5 ? "#203c58" : win ? "#9fb7c8" : "#5f9fbf",
      road: win ? "#6f747a" : "#55595f",
      lane: win ? "#9aa0a6" : "#6a6e73",
      alley: win ? "#c9ced3" : "#a29d94",
      mark: "rgba(245,245,240,0.85)",
      yellow: "rgba(240,196,64,0.9)",
      trail: win ? "#d8d2c8" : "#c9b48d",
    };
    x.fillStyle = C.base;
    x.fillRect(0, 0, TW, TH);
    const path = (p: P2[], close = true) => {
      x.beginPath();
      p.forEach(([a, b], i) => (i ? x.lineTo(px(a), py(b)) : x.moveTo(px(a), py(b))));
      if (close) x.closePath();
    };
    for (const u of uses) {
      x.fillStyle = u.t === 1 ? C.res : u.t === 2 ? C.com : u.t === 4 ? C.school : C.base;
      path(u.p);
      x.fill();
    }
    if (palace) {
      x.fillStyle = C.palace;
      path(palace);
      x.fill();
    }
    for (const g of greens) {
      const ar = Math.abs(area2(g));
      x.fillStyle = ar > 12000 ? C.forest : C.grass;
      path(g);
      x.fill();
    }
    // 잔무늬 (땅이 밋밋하지 않게)
    const rr = rng(5);
    x.globalAlpha = win ? 0.05 : 0.08;
    for (let i = 0; i < (TW * TH) / 90; i++) {
      x.fillStyle = rr() < 0.5 ? "#000" : "#fff";
      x.fillRect(rr() * TW, rr() * TH, 1 + rr() * 2, 1 + rr() * 2);
    }
    x.globalAlpha = 1;
    for (const p of plazas) {
      x.fillStyle = C.plaza;
      path(p);
      x.fill();
      x.strokeStyle = "rgba(0,0,0,0.06)";
      x.lineWidth = 1;
      x.stroke();
    }
    for (const w of waters) {
      x.fillStyle = C.water;
      path(w);
      x.fill();
      x.strokeStyle = win ? "#c9d4dc" : "#8c8576";
      x.lineWidth = 1.4 / mpp;
      x.stroke();
    }
    // 길: 넓은 길부터 (보도 → 차도 → 차선)
    x.lineCap = "round";
    x.lineJoin = "round";
    x.setLineDash([]);
    for (const t of trails) {
      x.strokeStyle = C.trail;
      x.lineWidth = Math.max(1, 1.6 / mpp);
      path(t, false);
      x.stroke();
    }
    const sorted = [...roads].sort((a, b) => a.w - b.w);
    for (const r of sorted) {
      if (r.w >= 7) {
        x.strokeStyle = win ? "#d9dde1" : "#bdb8ae"; // 보도
        x.lineWidth = (r.w + 4) / mpp;
        path(r.p, false);
        x.stroke();
      }
    }
    for (const r of sorted) {
      x.strokeStyle = r.w >= 11 ? C.road : r.w >= 7 ? C.lane : C.alley;
      x.lineWidth = Math.max(1, r.w / mpp);
      path(r.p, false);
      x.stroke();
    }
    for (const r of sorted) {
      if (r.w >= 11) {
        x.strokeStyle = C.yellow;
        x.lineWidth = Math.max(1, 0.5 / mpp);
        path(r.p, false);
        x.stroke();
        x.strokeStyle = C.mark;
        x.lineWidth = Math.max(0.7, 0.18 / mpp);
        x.setLineDash([3 / mpp, 5 / mpp]);
        for (const off of [-0.25, 0.25]) {
          x.save();
          path(offsetLine(r.p, r.w * off), false);
          x.stroke();
          x.restore();
        }
        x.setLineDash([]);
      }
    }
  };

  // ───────── 받침 옆 단면 (흙·자갈·바위 줄무늬)
  {
    const sideTex = canvasTex(8, 256, (c, w, h) => {
      const bands: [number, string][] = [
        [0, "#6b4e33"],
        [0.08, "#7d5c3d"],
        [0.22, "#93714d"],
        [0.38, "#a2805b"],
        [0.55, "#8b6f55"],
        [0.7, "#6e5a4a"],
        [0.84, "#3c3f46"],
        [0.93, "#262a31"],
      ];
      for (let i = 0; i < bands.length; i++) {
        c.fillStyle = bands[i][1];
        const y0 = bands[i][0] * h, y1 = (bands[i + 1]?.[0] ?? 1) * h;
        c.fillRect(0, y0, w, y1 - y0);
      }
    }, false);
    const side = new Acc();
    const white = new THREE.Color(1, 1, 1);
    const span = top - BOTTOM;
    const v = (y: number) => 1 - (top - y) / span;
    const edge = (pts: [number, number, number][]) => {
      for (let i = 0; i + 1 < pts.length; i++) {
        const [x0, y0, z0] = pts[i], [x1, y1, z1] = pts[i + 1];
        side.quad([x0, BOTTOM, z0], [x1, BOTTOM, z1], [x1, y1, z1], [x0, y0, z0], [0, v(BOTTOM)], [1, v(BOTTOM)], [1, v(y1)], [0, v(y0)], white);
      }
    };
    const S: [number, number, number][] = [], N: [number, number, number][] = [], E: [number, number, number][] = [], W: [number, number, number][] = [];
    for (let i = 0; i < cols; i++) {
      const x = (i / (cols - 1)) * 2 * hw - hw;
      S.push([x, H[(rows - 1) * cols + i], hd]);
      N.unshift([x, H[i], -hd]);
    }
    for (let j = 0; j < rows; j++) {
      const z = (j / (rows - 1)) * 2 * hd - hd;
      E.unshift([hw, H[j * cols + cols - 1], z]);
      W.push([-hw, H[j * cols], z]);
    }
    edge(S);
    edge(E);
    edge(N);
    edge(W);
    const sm = side.mesh(new THREE.MeshStandardMaterial({ map: sideTex, roughness: 1 }), false);
    root.add(sm);
    // 바닥 판
    const bot = new THREE.Mesh(new THREE.BoxGeometry(2 * hw, 2, 2 * hd), new THREE.MeshStandardMaterial({ color: "#1f232a", roughness: 1 }));
    bot.position.y = BOTTOM - 1;
    root.add(bot);
  }

  // ───────── 건물
  const winAtlas = (o: { bg: string; glass: string; lit: string; ww: number; wh: number; frame?: string }) => {
    const N = 8, S = 32;
    const rr = rng(o.bg.length * 97 + o.glass.charCodeAt(1));
    const map = canvasTex(N * S, N * S, (c) => {
      c.fillStyle = o.bg;
      c.fillRect(0, 0, N * S, N * S);
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const w = S * o.ww, h = S * o.wh, x0 = i * S + (S - w) / 2, y0 = j * S + (S - h) * 0.45;
          if (o.frame) {
            c.fillStyle = o.frame;
            c.fillRect(x0 - 1.5, y0 - 1.5, w + 3, h + 3);
          }
          c.fillStyle = o.glass;
          c.fillRect(x0, y0, w, h);
          c.fillStyle = "rgba(255,255,255,0.12)";
          c.fillRect(x0, y0, w, h * 0.3);
        }
    });
    const emis = canvasTex(N * S, N * S, (c) => {
      c.fillStyle = "#000";
      c.fillRect(0, 0, N * S, N * S);
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          if (rr() < 0.42) continue;
          const w = S * o.ww, h = S * o.wh, x0 = i * S + (S - w) / 2, y0 = j * S + (S - h) * 0.45;
          c.fillStyle = rr() < 0.75 ? o.lit : "#cfe3ff";
          c.globalAlpha = 0.55 + rr() * 0.45;
          c.fillRect(x0, y0, w, h);
          c.globalAlpha = 1;
        }
    });
    map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.75, emissive: new THREE.Color("#ffffff"), emissiveMap: emis, emissiveIntensity: 0 });
  };
  const wallMats = {
    office: winAtlas({ bg: "#d7dde2", glass: "#4f6d86", lit: "#ffe6b0", ww: 0.82, wh: 0.7 }),
    apt: winAtlas({ bg: "#ebe7df", glass: "#55636e", lit: "#ffd99a", ww: 0.5, wh: 0.5, frame: "#c9c4ba" }),
    house: winAtlas({ bg: "#efe9de", glass: "#5d6870", lit: "#ffcf86", ww: 0.36, wh: 0.42, frame: "#b7ab98" }),
  };
  const roofFlatMat = addSnow(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), snow, 0.6);
  const roofPitchMat = addSnow(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), snow, 0.35);
  const hanokWallMat = new THREE.MeshStandardMaterial({
    map: canvasTex(64, 32, (c, w, h) => {
      c.fillStyle = "#f1ebde";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#6d4a33";
      c.fillRect(0, 0, 4, h);
      c.fillRect(w / 2 - 2, 0, 4, h);
      c.fillRect(0, h - 5, w, 5);
      c.fillRect(0, 0, w, 3);
      c.fillStyle = "#d9cdb4";
      c.fillRect(10, 8, 16, 14);
      c.fillRect(42, 8, 16, 14);
    }),
    vertexColors: true,
    roughness: 0.9,
    emissive: new THREE.Color("#ffb76b"),
    emissiveIntensity: 0,
  });
  const acc = { office: new Acc(), apt: new Acc(), house: new Acc(), flat: new Acc(), pitch: new Acc(), hanokWall: new Acc() };
  const tmpC = new THREE.Color();
  const pick = (arr: string[]) => tmpC.set(arr[Math.floor(R() * arr.length)]).clone();
  const FLAT_ROOF = ["#8f9497", "#a3a6a5", "#7f8587", "#5f8a6a", "#6c9474", "#9aa29d", "#b5b2aa"];
  const PITCH_ROOF = ["#9c4a3a", "#a8573f", "#7d3f35", "#5e6f4c", "#3f5f7a", "#8a5c3f", "#6f6f6f", "#b06b45"];
  const WALL_TINT = ["#ffffff", "#f3eee6", "#e9e4dc", "#f4e9dc", "#e6e9ec", "#efe3d3"];
  const footprints: P2[][] = [];
  type PB = { t: "hall" | "museum" | "folk"; o: ReturnType<typeof obb>; y: number; h: number };
  const palaceBuildings: PB[] = [];
  const corridorSegs: { x0: number; z0: number; x1: number; z1: number }[] = [];
  const seen = new Map<string, number[]>(); // 같은 건물이 두 번 들어온 것(건물·건물 부분) 걸러내기
  const inPalace = (x: number, z: number) => !!palace && pip(palace, x, z);
  /** 행각(회랑): 선분 하나를 따라 폭 6m 정도의 긴 기와 건물. 이미 같은 자리에 있으면 건너뜀 */
  const addCorridor = (x0: number, z0: number, x1: number, z1: number) => {
    const L = Math.hypot(x1 - x0, z1 - z0);
    if (L < 7) return;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, ux = (x1 - x0) / L, uz = (z1 - z0) / L;
    for (const q of corridorSegs) {
      const qx = q.x1 - q.x0, qz = q.z1 - q.z0, qL = Math.hypot(qx, qz);
      if (Math.abs((qx * ux + qz * uz) / qL) < 0.96) continue;
      const t = Math.max(0, Math.min(1, ((mx - q.x0) * qx + (mz - q.z0) * qz) / (qL * qL)));
      if (Math.hypot(q.x0 + qx * t - mx, q.z0 + qz * t - mz) < 3.5) return;
    }
    corridorSegs.push({ x0, z0, x1, z1 });
    palaceBuildings.push({ t: "hall", o: { cx: mx, cz: mz, a: L / 2, b: 3, ang: -Math.atan2(uz, ux) } as ReturnType<typeof obb>, y: ground(mx, mz), h: 6 });
  };
  let nb = 0;

  const wallsOf = (acc0: Acc, p: P2[], y0: number, y1: number, col: THREE.Color, bay: number, floor: number) => {
    const off = Math.floor(R() * 8);
    let u = off * bay;
    const cw = area2(p) > 0;
    for (let i = 0; i < p.length; i++) {
      const A = p[i], B = p[(i + 1) % p.length];
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (L < 0.05) continue;
      const u0 = u / bay / 8, u1 = (u + L) / bay / 8, v0 = (off % 3) / 8, v1 = v0 + (y1 - y0) / floor / 8;
      const pa = [A[0], y0, A[1]], pb = [B[0], y0, B[1]], pc = [B[0], y1, B[1]], pd = [A[0], y1, A[1]];
      if (cw) acc0.quad(pa, pd, pc, pb, [u0, v0], [u0, v1], [u1, v1], [u1, v0], col);
      else acc0.quad(pa, pb, pc, pd, [u0, v0], [u1, v0], [u1, v1], [u0, v1], col);
      u += L;
    }
  };
  const flatRoof = (acc0: Acc, p: P2[], y: number, col: THREE.Color) => {
    const contour = p.map(([x, z]) => new THREE.Vector2(x, z));
    let tris: number[][];
    try {
      tris = THREE.ShapeUtils.triangulateShape(contour, []);
    } catch {
      return;
    }
    for (const [i, j, k] of tris) {
      const a = [p[i][0], y, p[i][1]], b = [p[j][0], y, p[j][1]], c = [p[k][0], y, p[k][1]];
      // 위를 보게
      const cr = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]);
      if (cr > 0) acc0.tri(a, c, b, [a[0] / 8, a[2] / 8], [c[0] / 8, c[2] / 8], [b[0] / 8, b[2] / 8], col, [0, 1, 0]);
      else acc0.tri(a, b, c, [a[0] / 8, a[2] / 8], [b[0] / 8, b[2] / 8], [c[0] / 8, c[2] / 8], col, [0, 1, 0]);
    }
  };
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const place = (x: number, y: number, z: number, ry: number, sx: number, sy: number, sz: number) =>
    M4.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, ry), S3.set(sx, sy, sz));

  /** 경사 지붕: 네모(지역 좌표 반너비 a, 반깊이 b) 위, 용마루는 지역 x 방향. kind: gable | hip(한옥, 추녀 솟음) */
  const pitched = (acc0: Acc, o: { cx: number; cz: number; ang: number; a: number; b: number }, y: number, ridgeH: number, col: THREE.Color, hip: boolean, over: number) => {
    const c = Math.cos(o.ang), s = Math.sin(o.ang);
    const W = (lx: number, ly: number, lz: number) => [o.cx + lx * c + lz * s, y + ly, o.cz - lx * s + lz * c];
    const A = o.a + over, B = o.b + over;
    const L = hip ? Math.max(0.3, A - B * 0.9) : A;
    const NU = hip ? 6 : 1, NV = hip ? 3 : 1;
    const lift = hip ? Math.min(0.9, B * 0.16) : 0;
    const prof = (v: number) => (hip ? 0.35 * v + 0.65 * v * v : v); // 오목한 물매
    const face = (E: (u: number) => number[], Rr: (u: number) => number[]) => {
      for (let i = 0; i < NU; i++)
        for (let j = 0; j < NV; j++) {
          const P = (u: number, v: number) => {
            const e = E(u), r = Rr(u);
            const lu = Math.pow(Math.abs(2 * u - 1), 3);
            const ex = e[0] + (hip ? lift * 0.5 * lu * Math.sign(e[0]) * (Math.abs(e[0]) > A - 0.01 ? 1 : 0) : 0);
            return W(ex + (r[0] - ex) * v, (hip ? lift * lu * (1 - v) : 0) + ridgeH * prof(v), e[2] + (r[2] - e[2]) * v);
          };
          const u0 = i / NU, u1 = (i + 1) / NU, v0 = j / NV, v1 = (j + 1) / NV;
          acc0.quad(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), [u0, v0], [u1, v0], [u1, v1], [u0, v1], col);
        }
    };
    // 앞(+z)·뒤 면
    face((u) => [-A + 2 * A * u, 0, B], (u) => [-L + 2 * L * u, 0, 0]);
    face((u) => [A - 2 * A * u, 0, -B], (u) => [L - 2 * L * u, 0, 0]);
    if (hip) {
      face((u) => [A, 0, B - 2 * B * u], () => [L, 0, 0]);
      face((u) => [-A, 0, -B + 2 * B * u], () => [-L, 0, 0]);
    } else {
      // 박공 벽 (세모)
      for (const sx of [-1, 1]) acc0.tri(W(sx * A, 0, B), W(sx * A, 0, -B), W(sx * A, ridgeH, 0), [0, 0], [1, 0], [0.5, 1], col);
    }
    // 용마루
    const rc = hip ? tmpC.set("#e7e5df").clone() : col.clone().multiplyScalar(0.8);
    acc0.geo(box, place(o.cx, y + ridgeH - 0.05, o.cz, o.ang, 2 * L + 0.2, Math.max(0.18, B * 0.06), Math.max(0.25, B * 0.08)), rc);
  };

  for (const b of D.b) {
    const h = b[0], kind = b[1];
    const p = pairs(b, 2);
    if (p.length < 3) continue;
    const [cx, cz] = centroid(p);
    if (heroAt(cx, cz)) continue;
    const ar = Math.abs(area2(p));
    {
      const key = `${Math.round(cx / 4)},${Math.round(cz / 4)}`;
      const prev = seen.get(key);
      if (prev && prev.some((a0) => ar / a0 > 0.7 && ar / a0 < 1.43)) continue;
      seen.set(key, [...(prev ?? []), ar]);
    }
    const palaceIn = inPalace(cx, cz);
    let y0 = Infinity;
    for (const [x, z] of p) y0 = Math.min(y0, ground(x, z));
    y0 -= 0.4;
    footprints.push(p);
    nb++;
    if (kind === 1 || palaceIn) {
      // 궁 안은 모두 전통 건물로 (지도 자료에 일반 건물로 적힌 전각·행각이 많음)
      const o = obb(p);
      const fill = ar / (4 * o.a * o.b);
      if (palaceIn && ar > 4000) palaceBuildings.push({ t: "museum", o, y: y0 + 0.4, h });
      else if (o.b > 11 || (fill < 0.7 && ar > 120)) {
        // 마당을 두른 행각(가운데가 빈 네모·ㄱ자): 테두리를 따라 회랑으로
        const ccw = area2(p) > 0;
        for (let i = 0; i < p.length; i++) {
          const A = p[i], B = p[(i + 1) % p.length];
          const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
          if (L < 7) continue;
          let nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L;
          if (!ccw) (nx = -nx), (nz = -nz);
          const inset = Math.min(3, o.b);
          // 안쪽 방향 확인 (점 하나 찍어 보기)
          const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2;
          if (!pip(p, mx + nx * 0.8, mz + nz * 0.8)) (nx = -nx), (nz = -nz);
          const cut = Math.min(2.5, L * 0.15);
          const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L;
          addCorridor(A[0] + nx * inset + ux * cut, A[1] + nz * inset + uz * cut, B[0] + nx * inset - ux * cut, B[1] + nz * inset - uz * cut);
        }
      } else palaceBuildings.push({ t: "hall", o, y: y0 + 0.4, h });
      continue;
    }
    if (kind === 3) {
      // 한옥: 낮은 흰 벽 + 기와 우진각·팔작 지붕
      const o = obb(p);
      const eave = y0 + 0.4 + 2.9;
      wallsOf(acc.hanokWall, p, y0, eave, tmpC.set("#ffffff").clone(), 3.2, 3.2);
      const tile = pick(["#4d5156", "#565a60", "#45494e", "#5d6166"]);
      pitched(acc.pitch, o, eave, Math.min(3.2, 1.2 + o.b * 0.55), tile, true, 0.9);
      continue;
    }
    const a = ar;
    if (kind === 2) {
      const o = obb(p);
      const eave = y0 + 0.4 + Math.max(2.8, h - 1.6);
      wallsOf(acc.house, p, y0, eave, pick(WALL_TINT), 3.2, 3);
      if (R() < 0.55) pitched(acc.pitch, o, eave, Math.min(3.5, 0.9 + o.b * 0.5), pick(PITCH_ROOF), false, 0.4);
      else {
        flatRoof(acc.flat, p, eave, pick(FLAT_ROOF));
        if (R() < 0.5) acc.flat.geo(box, place(o.cx, eave, o.cz, o.ang, 1.6, 1.4, 1.6), tmpC.set("#3d6fa8").clone()); // 물탱크
      }
      continue;
    }
    const yt = y0 + 0.4 + h;
    const kindMat = h > 24 ? (R() < 0.6 ? "office" : "apt") : h > 11 ? (R() < 0.35 ? "office" : "apt") : "house";
    wallsOf(acc[kindMat], p, y0, yt, pick(WALL_TINT), kindMat === "office" ? 2.6 : 3.4, kindMat === "office" ? 3.6 : 3.0);
    flatRoof(acc.flat, p, yt, pick(FLAT_ROOF));
    // 옥상: 난간 띠 + 기계실·실외기
    if (a > 160) {
      const o = obb(p);
      const n = 1 + Math.floor(R() * 3);
      for (let k = 0; k < n; k++) {
        const w = 1.5 + R() * Math.min(6, o.a * 0.5), d = 1.5 + R() * Math.min(4, o.b * 0.5);
        const lx = (R() - 0.5) * (o.a - w) , lz = (R() - 0.5) * (o.b - d);
        const c = Math.cos(o.ang), s = Math.sin(o.ang);
        acc.flat.geo(box, place(o.cx + lx * c + lz * s, yt, o.cz - lx * s + lz * c, o.ang, w, 1 + R() * 2.4, d), pick(["#c9c9c4", "#b0b4b6", "#d7d3ca"]));
      }
    }
  }
  stats.buildings = nb;

  const modern = new THREE.Group();
  for (const k of ["office", "apt", "house"] as const) if (!acc[k].empty) modern.add(acc[k].mesh(wallMats[k]));
  if (!acc.flat.empty) modern.add(acc.flat.mesh(roofFlatMat));
  if (!acc.pitch.empty) modern.add(acc.pitch.mesh(roofPitchMat));
  if (!acc.hanokWall.empty) modern.add(acc.hanokWall.mesh(hanokWallMat));
  root.add(modern);

  // ───────── 궁궐 건물 (전통 건축: 기둥·단청·기와 팔작지붕) + 궁장 + 주인공 모형 — 밤낮에 따라 다시 지음
  let palaceGroup: THREE.Group | null = null;
  const buildPalace = (night: boolean) => {
    const g = new THREE.Group();
    const kit = makeKit(night);
    const b = new XBatch();
    const museums = palaceBuildings.filter((q) => q.t === "museum");
    const folk = gate ? museums.filter((q) => toHero(gate, q.o.cx, q.o.cz)[1] < -350).sort((u, v) => v.o.a * v.o.b - u.o.a * u.o.b)[0] : undefined;
    for (const q of palaceBuildings) {
      const { o, y } = q;
      b.set(o.cx, 0, o.cz, o.ang);
      if (q.t === "museum") museumBuilding(kit, b, o.a, o.b, y, q === folk);
      else tradBuilding(kit, b, o.a, o.b, y);
    }
    // 궁장 (돌 아랫단 + 회벽 + 기와 지붕)
    if (palace && gate) {
      const wallMat = kit.m.ashlar;
      const segs: [P2, P2][] = [];
      for (let i = 0; i < 4; i++) segs.push([palace[i], palace[(i + 1) % 4]]);
      for (const [A, B] of segs) {
        const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
        const n = Math.ceil(L / 12);
        for (let k = 0; k < n; k++) {
          const t0 = k / n, t1 = (k + 1) / n;
          const x0 = A[0] + (B[0] - A[0]) * t0, z0 = A[1] + (B[1] - A[1]) * t0, x1 = A[0] + (B[0] - A[0]) * t1, z1 = A[1] + (B[1] - A[1]) * t1;
          const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
          if (heroAt(mx, mz, 1)) continue;
          const y = ground(mx, mz) - 0.3;
          const ang = -Math.atan2(z1 - z0, x1 - x0);
          const len = L / n + 0.05;
          b.set(mx, 0, mz, ang);
          b.box(len, 4.4, 1.6, wallMat, 0, y, 0, 0, [len / 3, 1.5]);
          b.box(len + 0.1, 0.35, 2.6, kit.m.tile, 0, y + 4.4, 0, 0, [len / 2, 0.3]);
          b.box(len + 0.1, 0.4, 0.6, kit.m.ridge, 0, y + 4.75, 0);
        }
      }
    }
    b.set(0, 0, 0, 0);
    b.build(g, true);
    // 주인공 모형
    for (const h of heroes) {
      const m = heroModel(h.id, night, kit);
      if (!m) continue;
      m.traverse((o) => {
        if ((o as THREE.Light).isLight) o.visible = false; // 장면 전체 불빛은 밤 조명으로 대신 (휴대폰에서 가볍게)
      });
      m.position.set(h.x, h.y, h.z);
      m.rotation.y = h.rot;
      g.add(m);
    }
    g.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mm of mats) if ((mm as THREE.MeshStandardMaterial).isMeshStandardMaterial && !(mm as THREE.Material).transparent) addSnow(mm, snow, 0.55);
    });
    return g;
  };

  // ───────── 나무
  const treeGroup = new THREE.Group();
  root.add(treeGroup);
  type TI = { x: number; y: number; z: number; s: number; sp: number; r: number; m: number };
  const inst: TI[] = [];
  {
    // 막힌 곳(건물·길·물·광장) 지도: 1.5m 화소
    const MP = 1.5;
    const MW = Math.ceil((2 * hw) / MP), MH = Math.ceil((2 * hd) / MP);
    const mc = document.createElement("canvas");
    mc.width = MW;
    mc.height = MH;
    const x = mc.getContext("2d", { willReadFrequently: true })!;
    const mx = (v: number) => (v + hw) / MP, mz = (v: number) => (v + hd) / MP;
    const path = (p: P2[], close = true) => {
      x.beginPath();
      p.forEach(([a, b], i) => (i ? x.lineTo(mx(a), mz(b)) : x.moveTo(mx(a), mz(b))));
      if (close) x.closePath();
    };
    x.fillStyle = "#000";
    x.fillRect(0, 0, MW, MH);
    // 초록(빨강 채널 255 = 숲, 128 = 잔디·정원)
    for (const g of greens) {
      const ar = Math.abs(area2(g));
      x.fillStyle = ar > 12000 ? "#ff0000" : "#800000";
      path(g);
      x.fill();
    }
    if (palace) {
      // 궁 안 빈터에도 띄엄띄엄 (궁장 둘레 숲·후원)
      x.fillStyle = "rgba(60,0,0,1)";
      path(palace);
      x.fill();
    }
    x.fillStyle = "#000";
    x.strokeStyle = "#000";
    for (const p of footprints) {
      path(p);
      x.fill();
      x.lineWidth = 2.5 / MP;
      x.stroke();
    }
    for (const p of [...waters, ...plazas]) {
      path(p);
      x.fill();
    }
    x.lineCap = "round";
    for (const r of roads) {
      x.lineWidth = (r.w + 2) / MP;
      path(r.p, false);
      x.stroke();
    }
    for (const h of heroes) {
      const e = h.ext;
      const cs: P2[] = [
        [e[0], e[1]],
        [e[2], e[1]],
        [e[2], e[3]],
        [e[0], e[3]],
      ].map(([lx, lz]) => [h.x + lx * h.c + lz * h.s, h.z - lx * h.s + lz * h.c]);
      path(cs);
      x.fill();
    }
    const img = x.getImageData(0, 0, MW, MH).data;
    const at = (wx: number, wz: number) => {
      const i = Math.floor(mx(wx)), j = Math.floor(mz(wz));
      if (i < 0 || j < 0 || i >= MW || j >= MH) return 0;
      return img[(j * MW + i) * 4];
    };
    // 숲은 촘촘히, 정원은 성글게
    const step = 4.2;
    for (let z = -hd + 2; z < hd - 2; z += step)
      for (let xx = -hw + 2; xx < hw - 2; xx += step) {
        const jx = xx + (R() - 0.5) * step * 0.9, jz = z + (R() - 0.5) * step * 0.9;
        const v = at(jx, jz);
        if (!v) continue;
        const p = v > 200 ? 0.62 : v > 100 ? 0.22 : 0.05;
        if (R() > p) continue;
        const forest = v > 200;
        const pine = forest ? R() < 0.45 : R() < 0.25;
        const sp = pine ? 4 : R() < 0.18 ? 1 : R() < 0.2 ? 3 : 0;
        inst.push({ x: jx, y: ground(jx, jz), z: jz, s: (forest ? 7 : 6) + R() * 5, sp, r: R(), m: pine ? 1 : 0 });
      }
    // 가로수 (넓은 길 양옆, 은행나무)
    for (const r of roads) {
      if (r.w < 11) continue;
      for (const side of [-1, 1]) {
        const off = offsetLine(r.p, side * (r.w / 2 + 1.6));
        walkLine(off, 12.5, (px2, pz2) => {
          if (heroAt(px2, pz2, 2) || inPalace(px2, pz2)) return;
          if (plazas.some((pq) => Math.abs(pq[0][0] - px2) < 400 && pip(pq, px2, pz2))) return;
          // 건물 안이면 빼기 (길·보도는 막힌 지도에서 이미 0이라 건물만 따로 확인)
          for (const fp of footprints) {
            if (Math.abs(fp[0][0] - px2) > 80 || Math.abs(fp[0][1] - pz2) > 80) continue;
            if (pip(fp, px2, pz2)) return;
          }
          inst.push({ x: px2, y: ground(px2, pz2), z: pz2, s: 6 + R() * 1.6, sp: 2, r: R(), m: 0 });
        });
      }
    }
  }
  // 너무 많으면 줄이기 (휴대폰)
  if (inst.length > q.trees) {
    for (let i = inst.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [inst[i], inst[j]] = [inst[j], inst[i]];
    }
    inst.length = q.trees;
  }
  stats.trees = inst.length;
  const leafModels = trees ? ["tree_fat", "tree_default", "tree_oak"].map((n) => trees.find((t) => t.name === n)).filter(Boolean) as TreeModel[] : [];
  const pineModels = trees ? ["tree_pineTallA", "tree_pineRoundC"].map((n) => trees.find((t) => t.name === n)).filter(Boolean) as TreeModel[] : [];
  const fallbackCrown = new THREE.IcosahedronGeometry(0.38, 0).translate(0, 0.62, 0);
  const fallbackTrunk = new THREE.CylinderGeometry(0.05, 0.07, 0.4, 5).translate(0, 0.2, 0);
  const crownMat = addSnow(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85, flatShading: true }), snow, 0.2);
  const trunkMat = new THREE.MeshStandardMaterial({ color: "#6e5440", roughness: 1 });
  type TreeMesh = { crown: THREE.InstancedMesh; trunk: THREE.InstancedMesh | null; list: TI[] };
  const treeMeshes: TreeMesh[] = [];
  {
    const buckets = new Map<THREE.BufferGeometry, { trunk: THREE.BufferGeometry | null; list: TI[] }>();
    for (const t of inst) {
      const set = t.m ? pineModels : leafModels;
      const tm = set.length ? set[Math.floor(t.r * set.length)] : null;
      const crown = tm ? tm.crown : fallbackCrown, trunk = tm ? tm.trunk : fallbackTrunk;
      (buckets.get(crown) ?? buckets.set(crown, { trunk, list: [] }).get(crown)!).list.push(t);
    }
    for (const [crown, { trunk, list }] of buckets) {
      const cm = new THREE.InstancedMesh(crown, crownMat, list.length);
      const tm = trunk ? new THREE.InstancedMesh(trunk, trunkMat, list.length) : null;
      cm.castShadow = q.shadowTrees;
      cm.receiveShadow = true;
      if (tm) tm.castShadow = q.shadowTrees;
      treeGroup.add(cm);
      if (tm) treeGroup.add(tm);
      treeMeshes.push({ crown: cm, trunk: tm, list });
    }
  }
  const TREE_COL: Record<Season, string[][]> = {
    // [보통 활엽수, 벚나무, 은행나무, 단풍나무, 소나무]
    spring: [["#8fbd5a", "#9fc866"], ["#f6c9d6", "#fbe2ea", "#f3b8c9"], ["#a7cf62"], ["#9cc563"], ["#3f6c43", "#4a7848"]],
    summer: [["#4b8a3b", "#3f7b34"], ["#4d8a3e"], ["#5d9640"], ["#4a8a3a"], ["#2f5a37", "#355f3a"]],
    autumn: [["#c88a31", "#a97434", "#8f8a3a"], ["#c4573b", "#b64a33"], ["#f2c230", "#e8b52a"], ["#d2452c", "#c23a26", "#e0602f"], ["#37593b", "#3e6141"]],
    winter: [["#8a7e73", "#7b7066"], ["#8a7e73"], ["#9a8f82"], ["#86786c"], ["#3a5a42", "#46644b"]],
  };
  const applyTrees = (season: Season) => {
    const c = new THREE.Color();
    for (const tm of treeMeshes) {
      tm.list.forEach((t, i) => {
        const bare = season === "winter" && t.sp !== 4;
        const s = t.s * (bare ? 0.72 : 1);
        place(t.x, t.y - 0.2, t.z, t.r * 6.28, s * (bare ? 0.75 : 1), s, s * (bare ? 0.75 : 1));
        tm.crown.setMatrixAt(i, M4);
        tm.trunk?.setMatrixAt(i, M4);
        const pal = TREE_COL[season][t.sp];
        c.set(pal[Math.floor(t.r * 997) % pal.length]);
        c.offsetHSL(0, 0, (t.r - 0.5) * 0.08);
        tm.crown.setColorAt(i, c);
      });
      tm.crown.instanceMatrix.needsUpdate = true;
      if (tm.crown.instanceColor) tm.crown.instanceColor.needsUpdate = true;
      if (tm.trunk) tm.trunk.instanceMatrix.needsUpdate = true;
      tm.crown.computeBoundingSphere();
      tm.trunk?.computeBoundingSphere();
    }
  };

  // ───────── 차 (넓은 길 따라 오가는 차·버스)
  type Car = { line: P2[]; cum: number[]; len: number; d: number; v: number; off: number; i: number; bus: boolean };
  const cars: Car[] = [];
  {
    const lines = roads.filter((r) => r.w >= 11 && r.p.length > 1);
    let total = 0;
    const prepared = lines.map((r) => {
      const cum = [0];
      for (let i = 1; i < r.p.length; i++) cum.push(cum[i - 1] + Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]));
      total += cum[cum.length - 1];
      return { r, cum, len: cum[cum.length - 1] };
    });
    const per = total / Math.max(1, q.cars);
    for (const L of prepared) {
      if (L.len < 30) continue;
      const n = Math.max(1, Math.round(L.len / per));
      for (let k = 0; k < n; k++) {
        const dir = k % 2 ? 1 : -1;
        cars.push({ line: L.r.p, cum: L.cum, len: L.len, d: R() * L.len, v: (9 + R() * 6) * dir, off: dir * (L.r.w * (0.18 + R() * 0.12)), i: 0, bus: R() < 0.08 });
      }
    }
  }
  const carGeo = (() => {
    const a = new THREE.BoxGeometry(4.3, 1.0, 1.8).translate(0, 0.75, 0);
    const b = new THREE.BoxGeometry(2.3, 0.7, 1.6).translate(-0.2, 1.6, 0);
    const g = mergeGeos([a, b]);
    return g;
  })();
  const busGeo = new THREE.BoxGeometry(11, 3.0, 2.5).translate(0, 1.65, 0);
  const carMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.45, metalness: 0.2 });
  const nCar = cars.filter((c) => !c.bus).length, nBus = cars.length - nCar;
  const carIM = new THREE.InstancedMesh(carGeo, carMat, Math.max(1, nCar));
  const busIM = new THREE.InstancedMesh(busGeo, carMat, Math.max(1, nBus));
  const lightGeo = new THREE.PlaneGeometry(1.6, 0.5).rotateY(Math.PI / 2).translate(2.2, 0.9, 0);
  const lampMat = new THREE.MeshBasicMaterial({ color: "#fff1c4", transparent: true, opacity: 0, depthWrite: false });
  const headIM = new THREE.InstancedMesh(lightGeo, lampMat, Math.max(1, cars.length));
  carIM.castShadow = busIM.castShadow = true;
  {
    const c = new THREE.Color();
    const COLS = ["#f2f2f2", "#1d1f22", "#9aa0a6", "#c7cbd0", "#2f4f7f", "#8a1f22", "#e9e9e9", "#f08a24"];
    let ic = 0, ib = 0;
    for (const car of cars) {
      if (car.bus) busIM.setColorAt(ib++, c.set(R() < 0.6 ? "#2f6fc4" : "#3d9a4f"));
      else carIM.setColorAt(ic++, c.set(COLS[Math.floor(R() * COLS.length)]));
    }
  }
  const vehicles = new THREE.Group();
  vehicles.add(carIM, busIM, headIM);
  root.add(vehicles);
  stats.cars = cars.length;
  const moveCars = (dt: number) => {
    let ic = 0, ib = 0;
    cars.forEach((car, k) => {
      car.d += car.v * dt;
      if (car.d > car.len) car.d -= car.len;
      if (car.d < 0) car.d += car.len;
      let i = Math.min(car.i, car.cum.length - 2);
      while (i < car.cum.length - 2 && car.cum[i + 1] < car.d) i++;
      while (i > 0 && car.cum[i] > car.d) i--;
      car.i = i;
      const a = car.line[i], b = car.line[i + 1];
      const segL = car.cum[i + 1] - car.cum[i] || 1;
      const t = (car.d - car.cum[i]) / segL;
      const dx = (b[0] - a[0]) / segL, dz = (b[1] - a[1]) / segL;
      const x = a[0] + (b[0] - a[0]) * t - dz * car.off, z = a[1] + (b[1] - a[1]) * t + dx * car.off;
      const ang = -Math.atan2(dz, dx) + (car.v < 0 ? Math.PI : 0);
      place(x, ground(x, z) + 0.05, z, ang, 1, 1, 1);
      if (car.bus) busIM.setMatrixAt(ib++, M4);
      else carIM.setMatrixAt(ic++, M4);
      headIM.setMatrixAt(k, M4);
    });
    carIM.instanceMatrix.needsUpdate = busIM.instanceMatrix.needsUpdate = headIM.instanceMatrix.needsUpdate = true;
  };
  moveCars(0);
  carIM.computeBoundingSphere();
  busIM.computeBoundingSphere();
  headIM.computeBoundingSphere();
  carIM.frustumCulled = busIM.frustumCulled = headIM.frustumCulled = false;

  // ───────── 사람 (광화문광장·궁 마당을 걷는 사람)
  type Walker = { x: number; z: number; a: number; v: number; area: P2[] };
  const walkers: Walker[] = [];
  {
    const zones: P2[][] = [...plazas.filter((p) => Math.abs(area2(p)) > 400)];
    if (palace) zones.push(palace);
    const totalA = zones.reduce((s, p) => s + Math.abs(area2(p)), 0);
    for (const zp of zones) {
      const n = Math.round((q.people * Math.abs(area2(zp))) / Math.max(1, totalA));
      const xs = zp.map((p) => p[0]), zs = zp.map((p) => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      let tries = 0;
      for (let k = 0; k < n && tries < n * 30; tries++) {
        const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0);
        if (!pip(zp, x, z)) continue;
        // 궁 안: 건물 위는 빼고 마당만
        if (zp === palace && footprints.some((fp) => Math.abs(fp[0][0] - x) < 60 && Math.abs(fp[0][1] - z) < 60 && pip(fp, x, z))) continue;
        walkers.push({ x, z, a: R() * 6.28, v: 0.8 + R() * 0.7, area: zp });
        k++;
      }
    }
  }
  const personGeo = new THREE.CapsuleGeometry(0.28, 1.05, 2, 6).translate(0, 0.82, 0);
  const personIM = new THREE.InstancedMesh(personGeo, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.8 }), Math.max(1, walkers.length));
  {
    const c = new THREE.Color();
    const CL = ["#2b2f3a", "#e8e2d6", "#b23a3a", "#3a6ea5", "#f2c14e", "#4f7a3a", "#d98bb0", "#7a5c99", "#222222", "#c9a27a"];
    walkers.forEach((_, i) => personIM.setColorAt(i, c.set(CL[Math.floor(R() * CL.length)])));
  }
  personIM.frustumCulled = false;
  root.add(personIM);
  stats.people = walkers.length;
  const moveWalkers = (dt: number) => {
    walkers.forEach((w, i) => {
      w.a += (R() - 0.5) * 0.6 * dt * 4;
      const nx = w.x + Math.cos(w.a) * w.v * dt, nz = w.z + Math.sin(w.a) * w.v * dt;
      if (pip(w.area, nx, nz)) {
        w.x = nx;
        w.z = nz;
      } else w.a += Math.PI * (0.6 + R() * 0.8);
      place(w.x, ground(w.x, w.z), w.z, -w.a, 1, 1, 1);
      personIM.setMatrixAt(i, M4);
    });
    personIM.instanceMatrix.needsUpdate = true;
  };
  moveWalkers(0);

  // ───────── 가로등 (밤에 빛 번짐)
  const lampPts: number[] = [];
  for (const r of roads) {
    if (r.w < 7) continue;
    const off = offsetLine(r.p, r.w / 2 + 0.8);
    walkLine(off, r.w >= 11 ? 26 : 34, (x, z) => {
      if (heroAt(x, z)) return;
      lampPts.push(x, ground(x, z) + 7.5, z);
    });
  }
  if (palace) for (const h of heroes) if (h.id !== "cheongwadae") for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 6.28, rr = 0.55 * Math.max(h.ext[2] - h.ext[0], h.ext[3] - h.ext[1]);
    const x = h.x + Math.cos(a) * rr, z = h.z + Math.sin(a) * rr;
    lampPts.push(x, ground(x, z) + 3, z);
  }
  const glowTex = canvasTex(64, 64, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(255,236,190,1)");
    g.addColorStop(0.25, "rgba(255,206,130,0.55)");
    g.addColorStop(1, "rgba(255,190,110,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }, false);
  const lampGeo = new THREE.BufferGeometry();
  lampGeo.setAttribute("position", new THREE.Float32BufferAttribute(lampPts, 3));
  const lampPtsMat = new THREE.PointsMaterial({ map: glowTex, size: 9, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const lamps = new THREE.Points(lampGeo, lampPtsMat);
  root.add(lamps);
  stats.lamps = lampPts.length / 3;

  // ───────── 이름표 자리
  const labels: District["labels"] = [];
  for (const h of heroes) {
    const def = HERO_DEF[h.id];
    labels.push({ text: def.label, pos: new THREE.Vector3(h.x, h.y + def.labelY, h.z) });
  }
  {
    // 광장은 광화문과 세종대왕상 사이 (OSM 광장 모양은 궁 마당도 섞여 있어 위치로 정함)
    const sj = heroes.find((h) => h.id === "sejong");
    if (gate && sj) {
      const cx = (gate.x + sj.x) / 2, cz = gate.z + (sj.z - gate.z) * 0.42;
      labels.push({ text: { ko: "광화문광장", en: "Gwanghwamun Square" }, pos: new THREE.Vector3(cx, ground(cx, cz) + 6, cz) });
    }
  }

  // ───────── 계절·밤
  let lastNight: boolean | null = null, lastSeason: Season | null = null;
  const setLook = (season: Season, night: number) => {
    const isNight = night > 0.5;
    if (season !== lastSeason || isNight !== lastNight) drawGround(season, night), (gtex.needsUpdate = true);
    if (season !== lastSeason) applyTrees(season);
    if (isNight !== lastNight) {
      if (palaceGroup) {
        root.remove(palaceGroup);
        disposeTree(palaceGroup);
      }
      palaceGroup = buildPalace(isNight);
      root.add(palaceGroup);
    }
    snow.value = season === "winter" ? 1 : 0;
    const win = Math.max(0, night * 1.15 - 0.1);
    for (const m of Object.values(wallMats)) m.emissiveIntensity = win * 1.05;
    hanokWallMat.emissiveIntensity = win * 0.18;
    lampPtsMat.opacity = Math.min(1, night * 1.4);
    lampMat.opacity = Math.min(1, night * 1.3);
    lastSeason = season;
    lastNight = isNight;
  };

  const update = (t: number, dt: number, camDist: number) => {
    const d = Math.min(dt, 0.1);
    vehicles.visible = camDist < 3200;
    personIM.visible = camDist < 1400;
    if (vehicles.visible) moveCars(d);
    if (personIM.visible) moveWalkers(d);
    void t;
  };

  const dispose = () => disposeTree(root);

  return { root, size: { hw, hd, top }, labels, ground, setLook, update, dispose, stats };
}

// ───────── 도움 함수

/** 위치·방향을 미리 정해 두고 그 자리에 넣는 Batch (도구 함수들은 원점 기준으로 그림) */
class XBatch extends Batch {
  private m = new THREE.Matrix4();
  set(x: number, y: number, z: number, ry: number) {
    this.m.makeRotationY(ry).setPosition(x, y, z);
  }
  add(geo: THREE.BufferGeometry, mat: THREE.Material) {
    geo.applyMatrix4(this.m);
    super.add(geo, mat);
  }
}

/** 지도 데이터의 전통 건물 하나: 기단 + 기둥·창호 + 팔작(길면 맞배) 기와지붕 */
function tradBuilding(kit: Kit, b: Batch, a: number, bb: number, y: number) {
  const over = Math.min(2.2, 0.6 + bb * 0.32);
  const wx = Math.max(1.2, a - over * 0.55), wz = Math.max(1, bb - over * 0.55);
  const long = wx / wz > 3.2; // 행각·회랑
  const nb = Math.max(1, Math.min(9, Math.round((2 * wx) / (long ? 3.4 : 3.6))));
  const nz = long ? 1 : Math.max(1, Math.min(4, Math.round((2 * wz) / 3.4)));
  const xs = Array.from({ length: nb + 1 }, (_, i) => -wx + (2 * wx * i) / nb);
  const zs = Array.from({ length: nz + 1 }, (_, i) => -wz + (2 * wz * i) / nz);
  const plat = long ? 0.45 : Math.min(1.1, 0.5 + bb * 0.06);
  b.box(2 * wx + 1.6, plat, 2 * wz + 1.6, kit.m.granite, 0, y - 0.2, 0, 0, [(2 * wx) / 3, 0.5]);
  const colH = long ? 3.1 : Math.min(5.2, 3.0 + bb * 0.22);
  const top = hall(kit, b, { xs, zs, y: y - 0.2 + plat, colH, colR: long ? 0.2 : 0.28, front: long ? "open" : "door", back: long ? "wall" : "window", sides: "wall", bracketH: long ? 0 : 0.6 });
  const o: RoofOpt = long
    ? { A: wx + over, B: wz + over, L: wx + over, H: Math.min(3.0, 1.6 + bb * 0.25), type: "gable", t: 0.35, rw: 0.36 }
    : { A: wx + over, B: wz + over, L: wx * 0.62, H: Math.min(5.5, 2.0 + bb * 0.42), type: "hipgable", vg: 0.52, lift: Math.min(1.0, 0.35 + bb * 0.06), flare: 0.7, t: 0.45, rw: 0.45 };
  roof(kit, b, o, [0, eaveY(o, wz, top), 0]);
}

/** 궁 안 박물관(국립고궁박물관·국립민속박물관): 돌 벽 2층 + 낮은 기와지붕. 민속박물관은 5층 목탑 모양 탑을 얹음 */
function museumBuilding(kit: Kit, b: Batch, a: number, bb: number, y: number, pagoda: boolean) {
  const wx = a * 0.86, wz = bb * 0.86, H = 9;
  b.box(2 * wx + 3, 0.8, 2 * wz + 3, kit.m.granite, 0, y - 0.3, 0, 0, [wx / 2, 0.5]);
  b.box(2 * wx, H, 2 * wz, kit.m.stoneLight, 0, y + 0.5, 0, 0, [wx / 3, 2]);
  b.box(2 * wx + 0.6, 0.5, 2 * wz + 0.6, kit.m.wood, 0, y + 0.5 + H, 0);
  const o: RoofOpt = { A: wx + 2.2, B: wz + 2.2, L: Math.max(0.5, wx - wz * 0.9), H: Math.min(6, 2.4 + wz * 0.12), type: "hipgable", vg: 0.52, lift: 0.9, flare: 0.6, t: 0.5, rw: 0.5 };
  roof(kit, b, o, [0, eaveY(o, wz, y + H + 1), 0]);
  if (!pagoda) return;
  // 법주사 팔상전을 본뜬 5층 탑 (국립민속박물관의 상징)
  let yy = y + H + 1 + o.H * 0.6, w = 7.5;
  for (let k = 0; k < 5; k++) {
    const hh = k === 0 ? 4.2 : 3.2;
    b.box(2 * w, hh, 2 * w, kit.m.column, 0, yy, 0, 0, [w, 1]);
    const r: RoofOpt = { A: w + 2.2, B: w + 2.2, L: 0.2, H: 1.6, type: "hipgable", vg: 0.5, lift: 0.7, flare: 0.8, t: 0.4, rw: 0.4 };
    roof(kit, b, r, [0, eaveY(r, w, yy + hh), 0]);
    yy += hh + 1.2;
    w *= 0.82;
  }
  b.add(new THREE.CylinderGeometry(0.25, 0.35, 5, 8).translate(0, yy + 2, 0), kit.m.ridge);
}

/** 주인공 모형 */
function heroModel(id: string, night: boolean, kit: Kit): THREE.Group | null {
  if (id === "gwanghwamun") return BUILD.gwanghwamun(night).group;
  if (id === "geunjeongjeon") return BUILD.gyeongbokgung(night).group;
  if (id === "cheongwadae") return BUILD.cheongwadae(night).group;
  if (id === "gyeonghoeru") return gyeonghoeru(kit);
  if (id === "hyangwonjeong") return hyangwonjeong(kit);
  if (id === "sejong") return statue(kit, "seated");
  if (id === "yisunsin") return statue(kit, "standing");
  return null;
}

/** 경회루: 네모 연못 + 돌섬 + 돌기둥 48개 위 2층 누각 (정면 7칸·측면 5칸) */
function gyeonghoeru(kit: Kit) {
  const g = new THREE.Group();
  const b = new Batch();
  // 연못은 섬보다 서쪽으로 넓음 (다리는 동쪽 세 개)
  const pondA = 64, pondB = 56, PX = -22;
  const water = new THREE.MeshStandardMaterial({ color: "#3f7f9e", roughness: 0.15, metalness: 0.15 });
  b.box(pondA * 2, 0.12, pondB * 2, kit.m.granite, PX, -0.4, 0); // 바닥
  b.box(pondA * 2, 0.5, pondB * 2, water, PX, -0.35, 0); // 물 (윗면 +0.15)
  for (const [w, d, x, z] of [
    [pondA * 2 + 4, 2, PX, -pondB - 1],
    [pondA * 2 + 4, 2, PX, pondB + 1],
    [2, pondB * 2, PX - pondA - 1, 0],
    [2, pondB * 2, PX + pondA + 1, 0],
  ] as const)
    b.box(w, 0.9, d, kit.m.granite, x, -0.4, z, 0, [Math.max(w, d) / 1.5, 1]); // 둘레 돌 (윗면 +0.5)
  // 섬
  const IA = 21, IB = 17;
  b.box(IA * 2, 1.4, IB * 2, kit.m.granite, 0, -0.2, 0, 0, [IA / 1.5, 1]);
  b.box(IA * 2 - 1, 0.1, IB * 2 - 1, kit.m.paving, 0, 1.2, 0, 0, [IA / 2, IB / 2]);
  // 다리 세 개 (동쪽)
  for (const z of [-8, 0, 8]) b.box(PX + pondA - IA, 0.5, 3.2, kit.m.stoneLight, IA + (PX + pondA - IA) / 2, 0.8, z);
  // 돌기둥
  const xs = [-17, -12.2, -7.3, -2.4, 2.4, 7.3, 12.2, 17].map((x) => x * 0.86);
  const zs = [-12, -7.2, -2.4, 2.4, 7.2, 12].map((z) => z * 0.86);
  const ph = 5.2;
  for (const x of xs)
    for (const z of zs) {
      const outer = x === xs[0] || x === xs[xs.length - 1] || z === zs[0] || z === zs[zs.length - 1];
      const geo = outer ? new THREE.BoxGeometry(0.9, ph, 0.9) : new THREE.CylinderGeometry(0.45, 0.5, ph, 10);
      geo.translate(x, 1.2 + ph / 2, z);
      b.add(geo, kit.m.stoneLight);
    }
  const fy = 1.2 + ph;
  b.box(xs[xs.length - 1] * 2 + 2, 0.8, zs[zs.length - 1] * 2 + 2, kit.m.wood, 0, fy, 0);
  const top = hall(kit, b, { xs, zs, y: fy + 0.8, colH: 4.4, colR: 0.34, front: "open", back: "open", sides: "open", bracketH: 1.0 });
  const wx = xs[xs.length - 1], wz = zs[zs.length - 1];
  const o: RoofOpt = { A: wx + 3.4, B: wz + 3.4, L: wx * 0.7, H: 6.2, type: "hipgable", vg: 0.5, lift: 1.2, flare: 1.0, t: 0.55, rw: 0.55, japsang: 7 };
  roof(kit, b, o, [0, eaveY(o, wz, top), 0]);
  b.build(g);
  return g;
}

/** 향원정: 둥근 연못 섬 위 육각 2층 정자 + 취향교 */
function hyangwonjeong(kit: Kit) {
  const g = new THREE.Group();
  const b = new Batch();
  // 연못 물은 땅 그림(지도 자료의 향원지)으로
  const isl = new THREE.CylinderGeometry(7.5, 8.5, 1.6, 24).translate(0, 0.4, 0);
  b.add(isl, kit.m.granite);
  b.box(2.4, 0.5, 26, kit.m.wood, 0, 0.9, -20); // 취향교 (북쪽, 2021년 제자리 복원)
  const r = 2.7;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const c = new THREE.CylinderGeometry(0.22, 0.24, 5.2, 8).translate(Math.cos(a) * r, 1.2 + 2.6, Math.sin(a) * r);
    b.add(c, kit.m.column);
  }
  b.add(new THREE.CylinderGeometry(r + 0.4, r + 0.4, 0.35, 6).translate(0, 3.6, 0), kit.m.wood);
  // 육모 지붕 (처마가 솟은 원뿔)
  const roofG = new THREE.ConeGeometry(r + 2.4, 3.4, 6, 3, true);
  const p = roofG.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = (1.7 - y) / 3.4; // 0 꼭대기 → 1 처마
    p.setY(i, y - 0.9 * Math.sin(t * Math.PI * 0.9) + 0.4 * t * t * t);
  }
  roofG.computeVertexNormals();
  roofG.translate(0, 6.4 + 1.7, 0);
  b.add(roofG, kit.m.tile);
  b.add(new THREE.SphereGeometry(0.35, 8, 6).translate(0, 9.9, 0), kit.m.ridge);
  b.build(g);
  return g;
}

/** 광화문광장 동상 (멀리서 보는 크기) */
function statue(kit: Kit, kind: "seated" | "standing") {
  const g = new THREE.Group();
  const b = new Batch();
  if (kind === "seated") {
    const gold = kit.M("#b8913a", undefined, { roughness: 0.35, metalness: 0.75 });
    b.box(9, 2.6, 7, kit.m.granite, 0, 0, 0, 0, [2, 0.6]);
    b.box(10, 0.4, 8, kit.m.stoneLight, 0, 2.6, 0);
    b.box(3.8, 1.6, 3.2, gold, 0, 3, 0);
    b.box(3.0, 2.8, 2.2, gold, 0, 4.4, -0.3);
    b.add(new THREE.SphereGeometry(0.9, 12, 8).translate(0, 7.8, -0.2), gold);
    b.box(2, 0.5, 2, gold, 0, 8.5, -0.2);
  } else {
    const bronze = kit.M("#3f3a33", undefined, { roughness: 0.45, metalness: 0.6 });
    b.box(6, 1.5, 6, kit.m.granite, 0, 0, 0);
    b.add(new THREE.CylinderGeometry(1.6, 2.4, 9.5, 4).rotateY(Math.PI / 4).translate(0, 1.5 + 4.75, 0), kit.m.stoneLight);
    b.add(new THREE.CylinderGeometry(0.9, 0.7, 4.2, 8).translate(0, 11 + 2.1, 0), bronze);
    b.add(new THREE.SphereGeometry(0.62, 10, 8).translate(0, 15.8, 0), bronze);
    b.box(0.2, 4, 0.2, bronze, 0.9, 12, 0.4);
    b.add(new THREE.CylinderGeometry(1.4, 0.9, 7, 8).rotateX(Math.PI / 2).scale(1, 0.6, 1).translate(0, 1.0, 9), bronze);
  }
  b.build(g);
  return g;
}

export function offsetLine(p: P2[], d: number): P2[] {
  if (!d) return p;
  const out: P2[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    out.push([p[i][0] - (dz / L) * d, p[i][1] + (dx / L) * d]);
  }
  return out;
}

function walkLine(p: P2[], step: number, f: (x: number, z: number) => void) {
  let carry = step / 2;
  for (let i = 0; i + 1 < p.length; i++) {
    const [x0, z0] = p[i], [x1, z1] = p[i + 1];
    const L = Math.hypot(x1 - x0, z1 - z0);
    let d = carry;
    while (d < L) {
      f(x0 + ((x1 - x0) * d) / L, z0 + ((z1 - z0) * d) / L);
      d += step;
    }
    carry = d - L;
  }
}

function mergeGeos(gs: THREE.BufferGeometry[]) {
  const pos: number[] = [], nor: number[] = [];
  for (const g of gs) {
    const ng = g.toNonIndexed();
    pos.push(...(ng.attributes.position.array as Float32Array));
    nor.push(...(ng.attributes.normal.array as Float32Array));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

function disposeTree(o: THREE.Object3D) {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
    for (const mm of mats) {
      for (const v of Object.values(mm)) if (v instanceof THREE.Texture) v.dispose();
      mm.dispose();
    }
  });
}
