/**
 * 화강암 바위 (실제 지형 지역): 울산바위 봉우리 줄 + 가파른 산비탈의 바위 무더기
 *
 * - 울산바위: 설악산 북쪽, 동서로 약 1.2km 늘어선 둥근 화강암 봉우리들(정상 873m).
 *   높이 격자(약 20m 간격)로는 깎아지른 벽이 뭉개지므로, 능선 위에 둥근 머리·수직 절벽·세로 절리가 있는 바위 덩어리를 세움.
 *   위치·높이는 지형 격자의 능선(38.194~38.199°N, 128.461~128.476°E)과 맞춤
 * - 권금성: 케이블카 위 바위 머리~정상의 너른 화강암 덩어리와 소공원 쪽 절벽 끝
 * - 공룡능선: 마등령~신선대 능선 꼭대기 선(지형 격자에서 뽑음)을 따라 뾰족한 첨봉을 톱날처럼 세움
 * - 바위 무더기: 해발 350m 넘고 가파른 곳(천불동·오색 계곡 등)에 화강암 덩어리를 흩뿌림
 */
import * as THREE from "three";
import { boulderGeo, rockMaterial } from "./dioramaLook";
import { demHeight, demSlope, type Dem } from "./terrain";

/** [위도, 경도, 정상 해발(m), 동서 반지름, 남북 반지름] — 서쪽부터 */
const ULSAN: [number, number, number, number, number][] = [
  [38.19905, 128.4612, 805, 105, 120],
  [38.19925, 128.4637, 842, 135, 150],
  [38.1991, 128.4664, 873, 140, 165],
  [38.1981, 128.4689, 858, 130, 160],
  [38.1968, 128.4709, 846, 125, 150],
  [38.1955, 128.4729, 828, 120, 140],
  [38.1944, 128.4749, 806, 110, 125],
  [38.1937, 128.4769, 768, 85, 100],
];

/** 공룡능선 꼭대기 선 (마등령 → 1275봉 → 신선대, 지형 격자에서 능선 최고점을 따라 65m 간격으로 뽑음) [위도, 경도] */
const GONGRYONG: [number, number][] = [
  [38.17559, 128.42421],
  [38.17488, 128.42472],
  [38.17409, 128.42509],
  [38.17355, 128.42586],
  [38.17306, 128.42672],
  [38.17261, 128.42762],
  [38.17194, 128.4282],
  [38.17124, 128.42871],
  [38.1707, 128.42948],
  [38.1703, 128.43042],
  [38.1699, 128.43136],
  [38.16938, 128.43216],
  [38.16873, 128.43276],
  [38.16816, 128.43299],
  [38.16735, 128.43338],
  [38.16666, 128.43394],
  [38.16605, 128.43462],
  [38.16542, 128.43526],
  [38.16473, 128.43582],
  [38.16413, 128.43649],
  [38.16363, 128.43732],
  [38.16309, 128.43808],
  [38.16248, 128.43872],
  [38.16177, 128.43885],
  [38.16098, 128.43862],
  [38.16019, 128.43829],
  [38.15942, 128.43788],
  [38.1586, 128.43785],
  [38.15777, 128.438],
  [38.15696, 128.43795],
  [38.15616, 128.43783],
  [38.15543, 128.43828],
  [38.15483, 128.43898],
  [38.15429, 128.43975],
  [38.1537, 128.44046],
  [38.15299, 128.44098],
  [38.1523, 128.44153],
  [38.15158, 128.44204],
  [38.15099, 128.44275],
  [38.15035, 128.44348],
  [38.14985, 128.44394],
  [38.14982, 128.44506],
  [38.15005, 128.44597],
  [38.14986, 128.44699],
  [38.14956, 128.44796],
  [38.14917, 128.44886],
  [38.14872, 128.44934],
  [38.14824, 128.44981],
  [38.14779, 128.45065],
  [38.14717, 128.45125],
  [38.14649, 128.45186],
  [38.14622, 128.45266],
  [38.14597, 128.45352],
  [38.14565, 128.45421],
  [38.14493, 128.45474],
  [38.14432, 128.45481],
  [38.14361, 128.45464],
  [38.14297, 128.45464],
  [38.14227, 128.45522],
  [38.14168, 128.45596],
  [38.14134, 128.45692],
  [38.14101, 128.45789],
  [38.14058, 128.45877],
  [38.14027, 128.45976],
  [38.13975, 128.46056],
  [38.13921, 128.46136],
];

/** 권금성: 케이블카 위 정류장 옆 바위 머리 ~ 남쪽 정상(860m)까지 너른 화강암 덩어리, 소공원 쪽 동쪽 절벽 위 끝 [위도, 경도, 지형 위 높이, 반지름] */
const GWON: [number, number, number, number][] = [
  [38.1641, 128.4847, 22, 70],
  [38.1632, 128.4856, 26, 80],
  [38.1621, 128.4851, 24, 85],
  [38.1611, 128.4843, 30, 80],
  [38.1602, 128.4838, 34, 70],
  [38.1656, 128.4884, 12, 34],
  [38.1646, 128.4887, 14, 36],
  [38.1636, 128.4887, 12, 34],
  [38.1626, 128.4884, 10, 32],
];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** 화강암 결: 밝은 회백색 + 잔 점무늬 + 세로 물때 줄·절리 틈 */
export function graniteTexture(streaks: boolean) {
  const W = 256, H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#dcd7cc";
  g.fillRect(0, 0, W, H);
  const r = rng(7);
  for (let i = 0; i < 9000; i++) {
    const v = r();
    g.fillStyle = v < 0.45 ? `rgba(90,84,76,${streaks ? 0.35 : 0.18})` : v < 0.8 ? "rgba(245,241,232,0.5)" : "rgba(170,140,110,0.3)";
    g.fillRect(r() * W, r() * H, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  if (streaks) {
    // 세로 절리·물때: 위에서 아래로 흘러내린 어두운 줄
    for (let i = 0; i < 38; i++) {
      const x = r() * W, w = 1 + r() * 5, y0 = r() * H * 0.5, len = H * (0.25 + r() * 0.75);
      const grd = g.createLinearGradient(0, y0, 0, y0 + len);
      const a = 0.08 + r() * 0.22;
      grd.addColorStop(0, `rgba(70,64,58,${a})`);
      grd.addColorStop(1, "rgba(70,64,58,0)");
      g.fillStyle = grd;
      g.fillRect(x, y0, w, len);
      if (x + w > W) g.fillRect(x - W, y0, w, len);
    }
    // 깊은 절리 틈
    g.strokeStyle = "rgba(60,55,50,0.4)";
    for (let i = 0; i < 10; i++) {
      g.lineWidth = 1 + r() * 1.5;
      let x = r() * W, y = 0;
      g.beginPath();
      g.moveTo(x, y);
      while (y < H) {
        y += 20 + r() * 30;
        x += (r() - 0.5) * 6;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

interface Knob {
  x: number;
  z: number;
  top: number;
  rx: number;
  rz: number;
  rep: number; // 둘레 텍스처 반복 수
  p: number; // 옆모습 지수 (클수록 벽이 곧고 머리가 납작, 1~2는 뾰족한 첨봉)
  waves: { f: number; a: number; p: number }[];
}

type ToXZ = (lat: number, lon: number) => [number, number];

/** 봉우리 하나의 둘레 굴곡(세로 골·절리 기둥): 주파수·세기가 제각각인 물결을 겹침 */
function flute(k: Knob, a: number) {
  let f = 0;
  for (const w of k.waves) f += w.a * Math.sin(a * w.f + w.p);
  return f;
}

function knobMaker(d: Dem, r: () => number, list: Knob[]) {
  return (x: number, z: number, top: number, rx: number, rz: number, p: number, minAbove = 30) => {
    if (Math.abs(x) > d.hw - 40 || Math.abs(z) > d.hd - 40) return;
    const g = demHeight(d, x, z);
    list.push({
      x, z, rx, rz, p,
      top: Math.max(top, g + minAbove),
      rep: Math.max(2, Math.round((2 * Math.PI * Math.max(rx, rz)) / 60)),
      waves: Array.from({ length: 8 }, (_, k) => ({ f: k < 2 ? 2 + Math.floor(r() * 4) : 5 + Math.floor(r() * 30), a: k < 2 ? 0.05 + r() * 0.06 : 0.012 + r() * 0.03, p: r() * 6.28 })),
    });
  };
}

/** 울산바위: 큰 봉우리마다 본 덩어리 + 둘레의 작은 암봉 몇 개, 봉우리 사이에도 낮은 암봉 → 들쭉날쭉한 왕관 모양 */
function ulsanKnobs(d: Dem, toXZ: ToXZ) {
  const r = rng(23), knobs: Knob[] = [], add = knobMaker(d, r, knobs);
  const pts = ULSAN.map(([la, lo, topH, rx, rz]) => [...toXZ(la, lo), topH + 0.55, rx, rz] as [number, number, number, number, number]);
  pts.forEach(([x, z, top, rx, rz], i) => {
    add(x, z, top, rx * 0.8, rz * 0.8, 2.1 + r() * 1.6);
    for (let k = 0; k < 3; k++) {
      const a = r() * Math.PI * 2, dist = 0.35 + r() * 0.35;
      add(x + Math.cos(a) * rx * dist, z + Math.sin(a) * rz * dist, top - 15 - r() * 55, rx * (0.35 + r() * 0.25), rz * (0.35 + r() * 0.25), 2.1 + r() * 1.6);
    }
    const n = pts[i + 1];
    if (n) add((x + n[0]) / 2 + (r() - 0.5) * 30, (z + n[1]) / 2 + (r() - 0.5) * 30, Math.min(top, n[2]) - 25 - r() * 30, (rx + n[3]) * 0.3, (rz + n[4]) * 0.35, 2.1 + r() * 1.6);
  });
  return knobs;
}

/** 권금성: 너른 바위 머리(납작하고 벽이 곧은 덩어리) + 동쪽 절벽 끝 바위 */
function gwonKnobs(d: Dem, toXZ: ToXZ) {
  const r = rng(41), knobs: Knob[] = [], add = knobMaker(d, r, knobs);
  for (const [la, lo, above, rad] of GWON) {
    const [x, z] = toXZ(la, lo);
    const g = demHeight(d, x, z);
    add(x, z, g + above, rad * (0.85 + r() * 0.3), rad * (0.85 + r() * 0.3), 2.8 + r() * 0.9, 8);
    for (let k = 0; k < 2; k++) {
      const a = r() * Math.PI * 2, dist = 0.4 + r() * 0.4;
      const sx = x + Math.cos(a) * rad * dist, sz = z + Math.sin(a) * rad * dist;
      add(sx, sz, demHeight(d, sx, sz) + above * (0.5 + r() * 0.5), rad * (0.3 + r() * 0.25), rad * (0.3 + r() * 0.25), 2.2 + r() * 1.2, 6);
    }
  }
  return knobs;
}

/** 공룡능선: 능선을 따라 뾰족한 첨봉이 톱날처럼 줄지음 (본 첨봉 + 양옆 작은 첨봉) */
function gongryongKnobs(d: Dem, toXZ: ToXZ) {
  const r = rng(57), knobs: Knob[] = [], add = knobMaker(d, r, knobs);
  const pts = GONGRYONG.map(([la, lo]) => toXZ(la, lo));
  pts.forEach(([x, z], i) => {
    const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)];
    let tx = q[0] - o[0], tz = q[1] - o[1];
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl;
    tz /= tl;
    const g = demHeight(d, x, z);
    const big = r() < 0.3;
    add(x, z, g + (big ? 45 + r() * 35 : 22 + r() * 30), 26 + r() * (big ? 30 : 18), 26 + r() * (big ? 30 : 18), 1.35 + r() * 0.9, 15);
    // 능선 따라 반 칸 옆 첨봉, 양옆 비탈로 흘러내린 작은 첨봉
    const hx = x + tx * 32 + (r() - 0.5) * 10, hz = z + tz * 32 + (r() - 0.5) * 10;
    add(hx, hz, demHeight(d, hx, hz) + 14 + r() * 26, 16 + r() * 14, 16 + r() * 14, 1.3 + r() * 0.8, 10);
    for (const side of [-1, 1]) {
      if (r() < 0.45) continue;
      const off = 28 + r() * 40;
      const sx = x - tz * off * side, sz = z + tx * off * side;
      add(sx, sz, demHeight(d, sx, sz) + 10 + r() * 22, 14 + r() * 14, 14 + r() * 14, 1.4 + r() * 1, 8);
    }
  });
  return knobs;
}

/** 화강암 재질: 회갈색 바탕에 세로로 벌어진 절리·물때·이끼 (사진 대조 — 예전 하얀 돌 그림은 녹은 초처럼 보였음) */
export function graniteLook(vertexColors: boolean) {
  const m = rockMaterial("#a89c89", { unit: 9, moss: 0.5, crack: 0.5 });
  m.vertexColors = vertexColors;
  return m;
}

/** 절리로 갈라진 바위 기둥: 자리를 울퉁불퉁한 칸(약 size m)으로 나눠 [기둥마다 정해진 값 0~1, 틈에서 떨어진 정도 0~1] */
function pillar(x: number, z: number, size: number): [number, number] {
  const X = x / size, Z = z / size, ix = Math.floor(X), iz = Math.floor(Z);
  let a = 9, b = 9, id = 0;
  for (let j = -1; j < 2; j++)
    for (let i = -1; i < 2; i++) {
      const h = Math.sin((ix + i) * 127.1 + (iz + j) * 311.7) * 43758.5453, u = h - Math.floor(h), g = Math.sin((ix + i) * 269.5 + (iz + j) * 183.3) * 43758.5453, v = g - Math.floor(g);
      const q = Math.hypot(ix + i + u - X, iz + j + v - Z);
      if (q < a) {
        b = a;
        a = q;
        id = (u * 7.13 + v * 3.71) % 1;
      } else if (q < b) b = q;
    }
  return [id, Math.min(1, (b - a) / 0.24)];
}

/**
 * 바위 덩어리 면: 봉우리마다 초타원 옆모습을 높이로 만들고, 겹치는 곳은 더 높은 쪽(봉우리 사이 골)으로 합쳐
 * 지형과 이어지는 한 장의 바위 면으로 만듦. 봉우리는 60m 칸에 나눠 담아 가까운 것만 따짐
 */
function massifMesh(d: Dem, knobs: Knob[], STEP: number, size: number) {
  if (!knobs.length) return null;
  const CELL = 60;
  const minX = Math.min(...knobs.map((k) => k.x - k.rx * 1.25)), maxX = Math.max(...knobs.map((k) => k.x + k.rx * 1.25));
  const minZ = Math.min(...knobs.map((k) => k.z - k.rz * 1.25)), maxZ = Math.max(...knobs.map((k) => k.z + k.rz * 1.25));
  const cw = Math.ceil((maxX - minX) / CELL) + 1, ch = Math.ceil((maxZ - minZ) / CELL) + 1;
  const cells: number[][] = Array.from({ length: cw * ch }, () => []);
  knobs.forEach((k, i) => {
    const r = Math.max(k.rx, k.rz) * 1.25;
    for (let cz = Math.floor((k.z - r - minZ) / CELL); cz <= Math.floor((k.z + r - minZ) / CELL); cz++)
      for (let cx = Math.floor((k.x - r - minX) / CELL); cx <= Math.floor((k.x + r - minX) / CELL); cx++)
        if (cx >= 0 && cz >= 0 && cx < cw && cz < ch) cells[cz * cw + cx].push(i);
  });
  /** 한 점의 바위 높이·가장 높은 봉우리·둘레 각도·봉우리 안 정도(0 가장자리 ~ 1 꼭대기)·두 번째로 높은 값 */
  const sample = (x: number, z: number, g: number) => {
    let best = -Infinity, second = -Infinity, bi = -1, ba = 0, bs = 0, bf = 0;
    for (const i of cells[Math.floor((z - minZ) / CELL) * cw + Math.floor((x - minX) / CELL)] ?? []) {
      const k = knobs[i];
      const nx = (x - k.x) / k.rx, nz = (z - k.z) / k.rz;
      if (nx * nx + nz * nz > 1.6) continue;
      const a = Math.atan2(nz, nx);
      const fl = flute(k, a);
      const dd = Math.hypot(nx, nz) / (1 + fl);
      if (dd >= 1) continue;
      const sv = Math.pow(1 - Math.pow(dd, k.p), 1 / k.p);
      const base = g - 20;
      const h = base + (k.top - base) * sv;
      if (h > best) {
        second = best;
        best = h; bi = i; ba = a; bs = sv; bf = fl;
      } else if (h > second) second = h;
    }
    return { h: best, i: bi, a: ba, s: bs, fl: bf, second };
  };
  const nx = Math.ceil((maxX - minX) / STEP) + 1, nz = Math.ceil((maxZ - minZ) / STEP) + 1;
  const n1 = rng(77);
  const bump = Array.from({ length: 4 }, () => n1() * 6);
  // 싼 잔물결: 사인 몇 개 (표면 울퉁불퉁)
  const noise = (x: number, z: number) => Math.sin(x * 0.11 + bump[0]) * Math.sin(z * 0.13 + bump[1]) * 0.6 + Math.sin(x * 0.37 + z * 0.29 + bump[2]) * 0.4;
  // 1) 바위인 점만 표시 (빈 칸은 건너뜀)
  const rock = new Uint8Array(nx * nz);
  const info: (ReturnType<typeof sample> & { g: number })[] = [];
  const at = new Int32Array(nx * nz).fill(-1);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = minX + i * STEP, z = minZ + j * STEP;
      if (!cells[Math.floor((z - minZ) / CELL) * cw + Math.floor((x - minX) / CELL)]?.length) continue;
      const g = demHeight(d, x, z);
      const sm = sample(x, z, g);
      if (sm.i >= 0 && sm.h > g + 0.8) {
        rock[j * nx + i] = 1;
        at[j * nx + i] = info.length;
        info.push({ ...sm, g });
      }
    }
  // 2) 바위 칸(네 꼭짓점 중 하나라도 바위)에 쓰이는 점만 골라 번호를 새로 매김
  const vid = new Int32Array(nx * nz).fill(-1);
  const pos: number[] = [], uv: number[] = [], planar: number[] = [], col: number[] = [];
  const vert = (i: number, j: number) => {
    const v = j * nx + i;
    if (vid[v] >= 0) return vid[v];
    const x = minX + i * STEP, z = minZ + j * STEP;
    let y: number, c = 1, tint = [1, 1, 1], u = x / 70, w = z / 70;
    if (rock[v]) {
      const sm = info[at[v]];
      // 머리 위 잔 암봉·갈라진 틈
      const crag = Math.abs(Math.sin(x * 0.09 + z * 0.05) * Math.sin(z * 0.08 - x * 0.03)) * 9 * sm.s * sm.s * sm.s;
      // 절리 기둥: 큰 기둥·작은 기둥이 저마다 다른 높이로 솟고 사이가 벌어짐
      const [h1, g1] = pillar(x + noise(z, x) * 5, z + noise(x, z) * 5, size), [h2, g2] = pillar(x * 1.1 + 40, z * 1.1 - 17, size * 0.42);
      const spire = ((h1 - 0.42) * size * 1.5 - (1 - g1) * size * 0.42 + (h2 - 0.5) * size * 0.42 - (1 - g2) * size * 0.12) * Math.min(1, sm.s * 1.5);
      y = Math.max(sm.g + 0.5, sm.h + noise(x, z) * 2.5 * sm.s + crag + spire);
      const k = knobs[sm.i];
      u = ((sm.a + Math.PI) / (2 * Math.PI)) * k.rep;
      w = y / 90;
      // 봉우리 사이 골·세로 골은 어둡게, 꼭대기는 밝게, 밑동은 이끼·풀빛
      const crease = sm.second > -Infinity ? 1 - Math.min(1, (sm.h - sm.second) / 25) : 0;
      c = (0.98 + 0.1 * sm.s - 0.18 * crease - Math.max(0, -sm.fl) * 0.9) * (0.62 + 0.38 * g1) * (0.84 + 0.16 * g2) * (0.86 + 0.26 * h1);
      const moss = Math.max(0, 1 - (y - sm.g) / 14) * 0.5;
      tint = [1 - moss * 0.45, 1 - moss * 0.2, 1 - moss * 0.55];
    } else y = demHeight(d, x, z) + 0.9;
    vid[v] = pos.length / 3;
    pos.push(x, y, z);
    uv.push(u, w);
    planar.push(x / 55, z / 55);
    col.push(c * tint[0], c * tint[1], c * tint[2]);
    return vid[v];
  };
  const idx: number[] = [];
  for (let j = 0; j + 1 < nz; j++)
    for (let i = 0; i + 1 < nx; i++) {
      const a = j * nx + i;
      if (!(rock[a] | rock[a + 1] | rock[a + nx] | rock[a + nx + 1])) continue;
      const A = vert(i, j), B = vert(i + 1, j), C = vert(i, j + 1), E = vert(i + 1, j + 1);
      idx.push(A, C, B, B, C, E);
    }
  if (!idx.length) return null;
  // 가파른 벽(세로 물때 줄무늬, 둘레 각도 UV)과 완만한 머리(잔 점무늬, 평면 UV)를 나눠 칠함 — 머리에서 줄무늬가 한 점으로 모이지 않게
  const P = new THREE.Float32BufferAttribute(pos, 3), Col = new THREE.Float32BufferAttribute(col, 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", P);
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const nrm = geo.getAttribute("normal") as THREE.BufferAttribute;
  const wallIdx: number[] = [], topIdx: number[] = [];
  for (let t = 0; t < idx.length; t += 3) {
    const ny = (nrm.getY(idx[t]) + nrm.getY(idx[t + 1]) + nrm.getY(idx[t + 2])) / 3;
    (ny < 0.6 ? wallIdx : topIdx).push(idx[t], idx[t + 1], idx[t + 2]);
  }
  const look = graniteLook(true);
  const part = (ids: number[], uvs: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", P);
    g.setAttribute("normal", nrm);
    g.setAttribute("color", Col);
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(ids);
    const mm = new THREE.Mesh(g, look);
    mm.userData.crag = true;
    mm.castShadow = mm.receiveShadow = true;
    return mm;
  };
  geo.dispose();
  const m = new THREE.Group();
  m.add(part(wallIdx, uv), part(topIdx, planar));
  const covers = (x: number, z: number, f = 1.15) => {
    for (const i of cells[Math.floor((z - minZ) / CELL) * cw + Math.floor((x - minX) / CELL)] ?? []) {
      const k = knobs[i];
      if (Math.hypot((x - k.x) / k.rx, (z - k.z) / k.rz) < f) return true;
    }
    return false;
  };
  return { mesh: m, covers };
}

export function buildGranite(d: Dem, toXZ: (lat: number, lon: number) => [number, number]) {
  const group = new THREE.Group();
  // ── 울산바위·권금성·공룡능선 (지역 안에 들어오는 것만)
  const masses = [massifMesh(d, ulsanKnobs(d, toXZ), 4, 26), massifMesh(d, gwonKnobs(d, toXZ), 4, 17), massifMesh(d, gongryongKnobs(d, toXZ), 4, 15)].filter((m) => !!m);
  for (const m of masses) group.add(m.mesh);
  const covers = (x: number, z: number, f = 1.15) => masses.some((m) => m.covers(x, z, f));
  // ── 가파른 산비탈 바위 무더기
  const r = rng(91);
  const spots: [number, number, number, number][] = [];
  const step = Math.max(14, Math.max(d.hw, d.hd) / 110);
  for (let z = -d.hd + step; z < d.hd - step; z += step)
    for (let x = -d.hw + step; x < d.hw - step; x += step) {
      const jx = x + (r() - 0.5) * step, jz = z + (r() - 0.5) * step;
      const h = demHeight(d, jx, jz) - 0.55;
      if (h < 350 || covers(jx, jz, 1.7)) continue;
      const s = demSlope(d, jx, jz);
      if (s < 0.8 || r() > Math.min(0.55, (s - 0.7) * 0.8)) continue;
      spots.push([jx, jz, demHeight(d, jx, jz), s]);
      if (spots.length >= 700) break;
    }
  if (spots.length) {
    const geo = boulderGeo(5, 2), mat = graniteLook(false);
    const inst = new THREE.InstancedMesh(geo, mat, spots.length);
    const o = new THREE.Object3D();
    spots.forEach(([x, z, y, s], i) => {
      const k = 4 + r() * 8 + Math.min(6, (s - 0.8) * 8);
      o.position.set(x, y + k * 0.15, z);
      o.rotation.set(r() * 0.6, r() * 6.28, r() * 0.6);
      o.scale.set(k * (0.8 + r() * 0.5), k * (0.9 + r() * 0.9), k * (0.8 + r() * 0.5));
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
    });
    inst.userData.crag = true;
    inst.castShadow = inst.receiveShadow = true;
    group.add(inst);
  }
  return group.children.length ? { group, covers: (x: number, z: number) => covers(x, z) } : null;
}
