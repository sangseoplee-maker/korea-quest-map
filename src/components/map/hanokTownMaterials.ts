/**
 * 도시형 한옥 동네(hanokTown.ts)의 재질. 무늬는 모두 여기서 캔버스에 그림 — 사진은 빛깔·크기를 맞추는 데만 보았고 무늬로 쓰지 않음.
 * 벽 한 칸(2.4m)의 아래(돌·벽돌 화방벽)·위(회벽·살창)·문은 그림 한 장(4×8 칸)에 모아 재질 하나로 그림.
 */
import * as THREE from "three";
import { rng } from "./dioramaKit";

type RGB = [number, number, number];
/** 빛깔과 도드라짐(0~1)을 화소마다 셈 */
type Px = (u: number, v: number, x: number, y: number) => [number, number, number, number];

const hex = (s: string): RGB => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sm = (a: number, b: number, v: number) => {
  const t = cl((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const h2 = (x: number, y: number) => {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
/** 부드러운 얼룩 (px·py 칸마다 되풀이) */
const vn = (x: number, y: number, px = 4096, py = 4096) => {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = (a: number, b: number) => ((a % b) + b) % b;
  const q = (a: number, b: number) => h2(m(a, px), m(b, py));
  return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v;
};
const fb = (x: number, y: number, px = 4096, py = 4096) => vn(x, y, px, py) * 0.5 + vn(x * 2, y * 2, px * 2, py * 2) * 0.3 + vn(x * 4, y * 4, px * 4, py * 4) * 0.2;

interface Sheet {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
}
function sheet(w: number, h: number, draw: (put: (x0: number, y0: number, w: number, h: number, f: Px) => void, c: CanvasRenderingContext2D, b: CanvasRenderingContext2D) => void, wrap = true): Sheet {
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c.getContext("2d", { willReadFrequently: true })!;
  };
  const c = mk(), b = mk();
  draw((x0, y0, W, H, f) => {
    const A = c.createImageData(W, H), B = b.createImageData(W, H);
    for (let y = 0, k = 0; y < H; y++)
      for (let x = 0; x < W; x++, k += 4) {
        const [r, g, bl, z] = f((x + 0.5) / W, 1 - (y + 0.5) / H, x, y);
        A.data[k] = r;
        A.data[k + 1] = g;
        A.data[k + 2] = bl;
        B.data[k] = B.data[k + 1] = B.data[k + 2] = z * 255;
        A.data[k + 3] = B.data[k + 3] = 255;
      }
    c.putImageData(A, x0, y0);
    b.putImageData(B, x0, y0);
  }, c, b);
  const T = (x: CanvasRenderingContext2D, srgb: boolean) => {
    const t = new THREE.CanvasTexture(x.canvas);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  return { map: T(c, true), bump: T(b, false) };
}

// ───────── 벽 그림 (4칸 × 8줄, 칸 하나 = 2.4m × 1.2m)

export const PANEL = { cols: 4, rows: 8 };
/** 칸 번호: [열, 줄, 높이(줄 수)] — 줄은 위에서부터 */
export const CELL = {
  stoneGrey: [0, 0, 1], // 사괴석 + 흰 줄눈
  stoneWarm: [1, 0, 1],
  stoneBrick: [2, 0, 1], // 사괴석 위 붉은 벽돌 다섯 켜
  stoneFret: [3, 0, 1], // 사괴석 위 붉은 회문
  greyBrick: [0, 1, 1], // 회색 전돌
  redBrick: [1, 1, 1],
  rubble: [2, 1, 1], // 막돌 + 줄눈
  plasterLow: [3, 1, 1],
  plaster: [0, 2, 1],
  window2: [1, 2, 1], // 살창 두 짝
  windowHigh: [2, 2, 1],
  board: [3, 2, 1], // 널벽
  windowWide: [0, 3, 1],
  plasterVent: [1, 3, 1],
  glassWin: [2, 3, 1],
  plasterOld: [3, 3, 1],
  door: [0, 4, 2], // 띠살문 네 짝
  glassDoor: [1, 4, 2],
  gate: [2, 4, 2], // 대문 두 짝
  plankDoor: [3, 4, 2],
  aja: [0, 6, 2], // 아자살 미닫이
  wallDoor: [1, 6, 2], // 회벽 + 외짝문
  gable: [2, 6, 1], // 합각 벽 (벽돌·회)
  gable2: [2, 7, 1], // 박공 회벽
  dark: [3, 6, 2],
} as const satisfies Record<string, readonly [number, number, number]>;
export type CellName = keyof typeof CELL;

const MORTAR = hex("#e2ddd1"), JOINT = hex("#c3b8a6"), WOOD = hex("#6a4530"), WOOD_D = hex("#43291b"), PLASTER = hex("#e9e4d8"), PAPER = hex("#efe9da");

/** 돌 한 켜 벽: n×m 개, 줄눈 두께 j(m) */
const blocks = (seed: number, nx: number, ny: number, j: number, tones: RGB[], o: { v0?: number; v1?: number; off?: number; bulge?: number; mortar?: RGB } = {}): Px => {
  const { v0 = 0, v1 = 1, off = 0.5, bulge = 0.35, mortar = MORTAR } = o, H = 1.2 * (v1 - v0), W = 2.4;
  return (u, v) => {
    const t = ((v - v0) / (v1 - v0)) * ny, r = Math.floor(t), sx = u * nx + (r % 2 ? off : 0), i = ((Math.floor(sx) % nx) + nx) % nx, fx = (sx - Math.floor(sx)) * (W / nx), fy = (t - r) * (H / ny), id = h2(i * 7 + seed, r * 13 + seed), wob = (vn(u * 60, v * 30, 60, 30) - 0.5) * 0.012;
    const e = Math.min(fx, W / nx - fx, fy, H / ny - fy) + wob, stone = sm(j * 0.5 - 0.004, j * 0.5 + 0.006, e), n = fb(u * 90, v * 45, 90, 45), g = h2(Math.floor(u * 512) + seed, Math.floor(v * 256)), base = tones[Math.floor(id * tones.length)];
    const c = mix(mix(mortar, hex("#a9a294"), n * 0.6), base.map((q) => q * (0.78 + 0.32 * n + 0.16 * (g - 0.5))) as RGB, stone);
    const round = sm(j * 0.5, j * 0.5 + 0.045, e);
    return [...c, stone > 0.5 ? 0.35 + bulge * round + 0.18 * n : 0.62 + 0.06 * n];
  };
};
/** 막돌: 가장 가까운 돌 두 개의 거리 차로 줄눈 */
const rubble = (seed: number, nx: number, ny: number, j: number, tones: RGB[]): Px => (u, v) => {
  const x = u * nx, y = v * ny, i = Math.floor(x), k = Math.floor(y);
  let a = 9, b = 9, id = 0;
  for (let q = -1; q < 2; q++)
    for (let p = -1; p < 2; p++) {
      const ci = (((i + p) % nx) + nx) % nx, cj = k + q, px = i + p + 0.5 + (h2(ci + seed, cj * 3) - 0.5) * 0.75, py = cj + 0.5 + (h2(ci * 5, cj + seed * 2) - 0.5) * 0.7, d = Math.max(Math.abs(px - x), Math.abs(py - y)) * 0.6 + Math.hypot(px - x, py - y) * 0.5;
      if (d < a) {
        b = a;
        a = d;
        id = h2(ci * 11 + seed, cj * 17);
      } else if (d < b) b = d;
    }
  const e = (b - a) * (2.4 / nx) * 0.7, stone = sm(j * 0.5 - 0.006, j * 0.5 + 0.008, e), n = fb(u * 80, v * 40, 80, 40), base = tones[Math.floor(id * tones.length)];
  const c = mix(mix(MORTAR, hex("#c4bdad"), n * 0.5), base.map((q) => q * (0.74 + 0.42 * n)) as RGB, stone);
  return [...c, stone > 0.5 ? 0.3 + 0.4 * sm(j * 0.5, j * 0.5 + 0.06, e) + 0.2 * n : 0.58];
};
const plaster = (tone: RGB, dirt: number, seed: number): Px => (u, v) => {
  const n = fb(u * 14 + seed, v * 7, 4096, 4096), run = vn(u * 46 + seed * 3, v * 1.6) * sm(1, 0.2, v) * dirt, foot = sm(0.22, 0, v) * dirt;
  const c = mix(mix(tone, hex("#b9ad97"), cl(run * 0.42 + (n - 0.5) * 0.24 * dirt)), hex("#8d8170"), foot * 0.35 * n * 2);
  return [...(c.map((q) => q * (0.965 + 0.05 * n)) as RGB), 0.5 + (n - 0.5) * 0.12];
};
const woodPx = (tone: RGB, u: number, v: number, along: "v" | "u" = "v"): RGB => {
  const a = along === "v" ? u * 210 : v * 105, b = along === "v" ? v * 5 : u * 10, n = vn(a, b), k = vn(a * 0.23, b * 0.6);
  return tone.map((q) => q * (0.72 + 0.34 * n + 0.2 * k)) as RGB;
};

/** 회문(뇌문): 네모 소용돌이 한 단위 (8×7 눈금, 1 = 흰 줄) */
const FRET = ["11111111", "10000001", "10111101", "10100101", "10110101", "10000101", "11111101"];

function drawPanels(k: number) {
  const W = 512 * k, H = 256 * k;
  const S = sheet(W * 4, H * 8, (put, c, b) => {
    const at = (n: CellName, f: Px) => {
      const [i, j, h] = CELL[n];
      put(i * W, j * H, W, H * h, f);
    };
    const GR = ["#a49e92", "#b1ab9e", "#968f84", "#bcb5a7", "#aaa28f", "#87837a", "#b6ab98"].map(hex), WM = ["#b0a591", "#c0b5a0", "#a29783", "#c9beaa", "#b3a48c", "#988f7f"].map(hex), RD = ["#8a5242", "#98604c", "#7a4a3c", "#a56b55", "#905a48", "#835041"].map(hex), GB = ["#77766f", "#6a6a65", "#86857d", "#5f605d", "#7f7b71"].map(hex);
    const grey = blocks(3, 11, 6, 0.034, GR), warm = blocks(8, 10, 6, 0.03, WM), brickBand = blocks(5, 12, 7, 0.012, RD, { v0: 0.6, v1: 1, bulge: 0.12, mortar: JOINT });
    at("stoneGrey", grey);
    at("stoneWarm", warm);
    const low = blocks(17, 11, 4, 0.034, GR, { v0: 0, v1: 0.6 }), low2 = blocks(23, 10, 4, 0.032, WM, { v0: 0, v1: 0.58 });
    at("stoneBrick", (u, v, x, y) => (v > 0.6 ? brickBand(u, v, x, y) : low(u, v, x, y)));
    at("stoneFret", (u, v, x, y) => {
      if (v < 0.58) return low2(u, v, x, y);
      const n = fb(u * 80, v * 40), t = (v - 0.58) / 0.42;
      const red = mix(hex("#8e3d2e"), hex("#74301f"), n).map((q) => q * (0.9 + 0.2 * h2(Math.floor(u * 96), Math.floor(v * 48)))) as RGB, wh = hex("#ddd6c8").map((q) => q * (0.93 + 0.1 * n)) as RGB;
      if (t < 0.09 || t > 0.93) return [...wh, 0.62];
      const gx = u * 40, gy = ((0.93 - t) / 0.84) * 9, i = Math.floor(gx) % 10, j = Math.floor(gy);
      const on = j >= 1 && j < 8 && i < 8 && FRET[j - 1][i] === "1";
      return on ? [...wh, 0.66] : [...red, 0.4 + 0.1 * n];
    });
    at("greyBrick", blocks(31, 12, 17, 0.012, GB, { bulge: 0.1, mortar: JOINT }));
    at("redBrick", blocks(37, 12, 18, 0.012, RD, { bulge: 0.1, mortar: JOINT }));
    at("rubble", rubble(41, 8, 4, 0.05, [...GR, ...WM]));
    at("plasterLow", plaster(hex("#cfc7b6"), 1.3, 9));
    at("plaster", plaster(PLASTER, 0.55, 2));
    at("plasterOld", plaster(hex("#ddd5c4"), 1.25, 5));
    at("plasterVent", plaster(PLASTER, 0.8, 7));
    for (const n of ["window2", "windowHigh", "windowWide", "glassWin"] as const) at(n, plaster(PLASTER, 0.6, n.length));
    at("board", (u, v) => {
      const p = (u * 12) % 1, g = sm(0.05, 0, Math.min(p, 1 - p));
      return [...mix(woodPx(hex("#7a5338"), u, v), hex("#2b1a10"), g * 0.85), 0.6 - 0.4 * g];
    });
    const pane = (f: (u: number, v: number) => [RGB, number]): Px => (u, v) => {
      const [q, z] = f(u, v);
      return [...q, z];
    };
    const TIM = hex("#6d4730");
    // 띠살문 네 짝
    at("door", pane((u, v) => {
      const d = (u * 4) % 1, e = Math.min(d, 1 - d) * 0.6, y = v * 2.4;
      if (y < 0.1 || y > 2.24) return [woodPx(TIM, u, v, "u"), 0.8];
      if (e < 0.055) return [woodPx(TIM, u, v), 0.75];
      if (y < 0.62) return [mix(woodPx(hex("#7b5237"), u, v), WOOD_D, sm(0.03, 0, Math.abs(y - 0.6)) * 0.6), 0.55];
      if (Math.abs(y - 0.66) < 0.04 || Math.abs(y - 2.2) < 0.04) return [woodPx(TIM, u, v, "u"), 0.72];
      const sx = Math.abs(((d * 0.6 - 0.055) / 0.072) % 1 - 0.5) > 0.37, band = [0.86, 1.43, 2.0].some((q) => Math.abs(y - q) < 0.13), sy = band && Math.abs((y / 0.062) % 1 - 0.5) > 0.35;
      return sx || sy ? [woodPx(hex("#80583c"), u, v), 0.66] : [PAPER.map((q) => q * (0.9 + 0.08 * fb(u * 20, v * 20))) as RGB, 0.3];
    }));
    // 유리 미닫이: 나무 틀에 큰 유리, 아래 청판
    at("glassDoor", pane((u, v) => {
      const d = (u * 4) % 1, e = Math.min(d, 1 - d) * 0.6, y = v * 2.4;
      if (y < 0.1 || y > 2.24) return [woodPx(TIM, u, v, "u"), 0.8];
      if (e < 0.05 || Math.abs(y - 0.5) < 0.045 || Math.abs(y - 1.5) < 0.02) return [woodPx(TIM, u, v), 0.75];
      if (y < 0.46) return [woodPx(hex("#835a3d"), u, v), 0.6];
      const s = sm(0.1, 0.5, (d + v * 0.8) % 0.6);
      return [mix(hex("#2d3437"), hex("#7e8f92"), 0.2 + 0.32 * s), 0.3];
    }));
    // 대문: 널 두 짝, 문고리, 위 홍살
    at("gate", pane((u, v) => {
      const y = v * 2.4, x = (u - 0.5) * 2.4, a = Math.abs(x);
      if (a > 1.02 || y > 2.28) return [woodPx(hex("#5b3a27"), u, v), 0.85];
      if (a > 0.86) return [woodPx(hex("#6f4a32"), u, v), 0.8];
      if (y > 2.02) return Math.abs((x / 0.13) % 1) < 0.35 ? [woodPx(hex("#5e3c28"), u, v), 0.7] : [hex("#2a1c13"), 0.1];
      if (y > 1.94 || y < 0.12) return [woodPx(hex("#5b3a27"), u, v, "u"), 0.82];
      const p = (a / 0.215) % 1, g = sm(0.04, 0, Math.min(p, 1 - p)), mid = sm(0.014, 0.004, a);
      let q = mix(woodPx(hex("#8a5a38"), u, v), hex("#2c1a10"), Math.max(g * 0.6, mid * 0.95)), z = 0.55 - 0.25 * Math.max(g, mid);
      if ([0.42, 1.0, 1.62].some((s) => Math.abs(y - s) < 0.045)) {
        q = woodPx(hex("#6f452b"), u, v, "u");
        z = 0.68;
        if (Math.hypot(((a + 0.05) % 0.16) - 0.08, 0) < 0.018) q = hex("#1f1b18");
      }
      const ring = Math.abs(Math.hypot(a - 0.12, y - 1.1) - 0.06);
      if (ring < 0.013 || Math.hypot(a - 0.12, y - 1.17) < 0.03) return [hex("#2b2622"), 0.95];
      return [q, z];
    }));
    at("plankDoor", pane((u, v) => {
      const y = v * 2.4, x = u * 2.4, d = x > 0.7 && x < 1.7 && y < 2.05, fr = !d && x > 0.6 && x < 1.8 && y < 2.15;
      if (fr) return [woodPx(TIM, u, v), 0.8];
      if (d) {
        const p = ((x - 0.7) / 0.2) % 1, g = sm(0.05, 0, Math.min(p, 1 - p));
        return [mix(woodPx(hex("#7d5639"), u, v), hex("#2c1a10"), g * 0.7), 0.5 - 0.2 * g];
      }
      const [r, gg, bb, z] = plaster(PLASTER, 0.9, 12)(u, v, 0, 0);
      return [[r, gg, bb], z];
    }));
    // 아자살 미닫이
    at("aja", pane((u, v) => {
      const d = (u * 2) % 1, e = Math.min(d, 1 - d) * 1.2, y = v * 2.4;
      if (y < 0.12 || y > 2.24) return [woodPx(TIM, u, v, "u"), 0.8];
      if (e < 0.06 || Math.abs(y - 0.52) < 0.04) return [woodPx(TIM, u, v), 0.75];
      if (y < 0.48) return [woodPx(hex("#7f573a"), u, v), 0.6];
      const gx = Math.floor(((d * 1.2 - 0.06) / 1.08) * 27), gy = Math.floor(((y - 0.56) / 1.68) * 42), m = gx % 9, n = gy % 14;
      const on = m === 0 || n === 0 || (m === 4 && n > 3 && n < 11) || (n === 3 && m > 1 && m < 7) || (n === 11 && m > 1 && m < 7);
      return on ? [woodPx(hex("#7a5236"), u, v), 0.66] : [PAPER.map((q) => q * 0.95) as RGB, 0.3];
    }));
    at("wallDoor", pane((u, v) => {
      const y = v * 2.4, x = u * 2.4;
      if (x > 1.2 && x < 2.2 && y < 2.1) {
        const e = Math.min(x - 1.2, 2.2 - x, 2.1 - y);
        if (e < 0.07) return [woodPx(TIM, u, v), 0.8];
        if (y < 0.6) return [woodPx(hex("#7b5237"), u, v), 0.6];
        return Math.abs(((x - 1.27) / 0.09) % 1 - 0.5) > 0.38 || Math.abs((y / 0.18) % 1 - 0.5) > 0.44 ? [woodPx(hex("#80583c"), u, v), 0.66] : [PAPER, 0.3];
      }
      const [r, gg, bb, z] = plaster(PLASTER, 0.7, 21)(u, v, 0, 0);
      return [[r, gg, bb], z];
    }));
    at("gable", blocks(53, 14, 12, 0.02, ["#7b7a74", "#6c6c68", "#89877f", "#8f5040"].map(hex), { bulge: 0.12 }));
    at("gable2", plaster(hex("#e2dbcc"), 0.8, 33));
    at("dark", pane((u, v) => [woodPx(hex("#3b2617"), u, v), 0.5]));
    // 살창·유리창을 회벽 위에 얹음
    const win = (n: CellName, x0: number, y0: number, w: number, h: number, leaves: number, kind: "aja" | "grid" | "glass") => {
      const [i, j] = CELL[n], px = W / 2.4, X = i * W + x0 * px, Y = j * H + (1.2 - y0 - h) * px, w2 = w * px, h2_ = h * px, f = 0.065 * px;
      for (const [q, frame, bar, paper] of [[c, "#5f3d29", "#76503a", "#ece5d5"], [b, "#e0e0e0", "#b8b8b8", "#484848"]] as const) {
        q.fillStyle = q === c ? "rgba(60,45,30,.28)" : "#6a6a6a";
        q.fillRect(X - f * 0.3, Y + h2_, w2 + f * 0.6, f * 0.8);
        q.fillStyle = frame;
        q.fillRect(X, Y, w2, h2_);
        const lw = (w2 - f * (leaves + 1)) / leaves;
        for (let a = 0; a < leaves; a++) {
          const lx = X + f + a * (lw + f), ly = Y + f, lh = h2_ - 2 * f;
          q.fillStyle = kind === "glass" && q === c ? "#4b575a" : paper;
          q.fillRect(lx, ly, lw, lh);
          if (kind === "glass" && q === c) {
            const g = q.createLinearGradient(lx, ly, lx + lw, ly + lh);
            g.addColorStop(0, "rgba(190,205,208,.55)");
            g.addColorStop(0.5, "rgba(60,72,76,.1)");
            g.addColorStop(1, "rgba(150,165,168,.35)");
            q.fillStyle = g;
            q.fillRect(lx, ly, lw, lh);
          }
          q.fillStyle = bar;
          const t = Math.max(1.4, 0.016 * px);
          if (kind === "aja") {
            const nx = Math.max(3, Math.round(lw / (0.095 * px))), ny = Math.max(3, Math.round(lh / (0.13 * px)));
            for (let e = 1; e < nx; e++) q.fillRect(lx + (lw * e) / nx - t / 2, ly, t, lh);
            for (let e = 1; e < ny; e++) if (e < 2 || e > ny - 2 || e === Math.round(ny / 2)) q.fillRect(lx, ly + (lh * e) / ny - t / 2, lw, t);
          } else {
            const nx = Math.max(2, Math.round(lw / (0.2 * px))), ny = Math.max(2, Math.round(lh / (0.2 * px)));
            for (let e = 1; e < nx; e++) q.fillRect(lx + (lw * e) / nx - t / 2, ly, t, lh);
            for (let e = 1; e < ny; e++) q.fillRect(lx, ly + (lh * e) / ny - t / 2, lw, t);
          }
        }
      }
    };
    win("window2", 0.65, 0.2, 1.1, 0.78, 2, "aja");
    win("windowHigh", 0.85, 0.5, 0.7, 0.46, 1, "grid");
    win("windowWide", 0.35, 0.18, 1.7, 0.82, 3, "aja");
    win("glassWin", 0.6, 0.22, 1.2, 0.74, 2, "glass");
    const [vi, vj] = CELL.plasterVent, p = W / 2.4;
    c.fillStyle = "#6b6358";
    c.fillRect(vi * W + 1.0 * p, vj * H + 0.62 * p, 0.3 * p, 0.16 * p);
    b.fillStyle = "#404040";
    b.fillRect(vi * W + 1.0 * p, vj * H + 0.62 * p, 0.3 * p, 0.16 * p);
  }, false);
  return S;
}

/** 밤에 밝은 창호지만 남긴 그림 */
function glowPanels(k: number) {
  const W = 256 * k, H = 128 * k, c = document.createElement("canvas");
  c.width = W * 4;
  c.height = H * 8;
  const x = c.getContext("2d")!, p = W / 2.4;
  x.fillStyle = "#000";
  x.fillRect(0, 0, c.width, c.height);
  const lit = (n: CellName, x0: number, y0: number, w: number, h: number, a = 1) => {
    const [i, j, q] = CELL[n], g = x.createRadialGradient(i * W + (x0 + w / 2) * p, (j + q) * H - (y0 + h * 0.55) * p, 2, i * W + (x0 + w / 2) * p, (j + q) * H - (y0 + h * 0.55) * p, w * p * 0.75);
    g.addColorStop(0, `rgba(255,206,130,${a})`);
    g.addColorStop(1, `rgba(236,150,70,${a * 0.6})`);
    x.fillStyle = g;
    x.fillRect(i * W + x0 * p, (j + q) * H - (y0 + h) * p, w * p, h * p);
  };
  lit("window2", 0.72, 0.27, 0.96, 0.64);
  lit("windowHigh", 0.92, 0.56, 0.56, 0.34, 0.9);
  lit("windowWide", 0.42, 0.25, 1.56, 0.68);
  lit("glassWin", 0.67, 0.28, 1.06, 0.6, 0.8);
  lit("door", 0.06, 0.7, 2.28, 1.46);
  lit("glassDoor", 0.06, 0.56, 2.28, 1.66, 0.85);
  lit("aja", 0.06, 0.58, 2.28, 1.62);
  lit("wallDoor", 1.28, 0.64, 0.84, 1.38, 0.9);
  // 살은 어둡게
  x.strokeStyle = "rgba(40,20,8,.75)";
  x.lineWidth = Math.max(1, 0.02 * p);
  for (const n of ["door", "aja", "glassDoor"] as const) {
    const [i, j, q] = CELL[n];
    for (let a = 0; a <= (n === "aja" ? 2 : 4); a++) {
      x.lineWidth = Math.max(1.5, 0.09 * p);
      const X = (i + a / (n === "aja" ? 2 : 4)) * W;
      x.beginPath();
      x.moveTo(X, j * H);
      x.lineTo(X, (j + q) * H);
      x.stroke();
    }
    x.lineWidth = Math.max(1, 0.016 * p);
    if (n !== "glassDoor")
      for (let a = 0; a < 2.4; a += 0.1) {
        x.beginPath();
        x.moveTo(i * W + a * p, j * H);
        x.lineTo(i * W + a * p, (j + q) * H);
        x.stroke();
      }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ───────── 재질

export interface TownMats {
  /** 암키와 바닥 (u = 기와골, v = 0.27m 겹침) */
  bed: THREE.MeshStandardMaterial;
  rib: THREE.MeshStandardMaterial;
  /** 멀리서 보는 기와: 골까지 그림으로 */
  far: THREE.MeshStandardMaterial;
  ridge: THREE.MeshStandardMaterial;
  lime: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  soffit: THREE.MeshStandardMaterial;
  panel: THREE.MeshStandardMaterial;
  granite: THREE.MeshStandardMaterial;
  yard: THREE.MeshStandardMaterial;
  alley: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  tin: THREE.MeshStandardMaterial;
  clay: THREE.MeshStandardMaterial;
  lamp: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function townMaterials(night: boolean, small: boolean): TownMats {
  const std = (s: Sheet | null, o: THREE.MeshStandardMaterialParameters & { b?: number } = {}) => {
    const { b, ...q } = o, m = new THREE.MeshStandardMaterial({ roughness: 0.9, ...q });
    if (s) {
      m.map = s.map;
      if (b) {
        m.bumpMap = s.bump;
        m.bumpScale = b;
      } else s.bump.dispose();
    }
    return m;
  };
  const N = small ? 128 : 256;
  // 암키와: 가운데가 오목한 골, 0.27m마다 겹친 끝
  const TILE = hex("#4b4e51"), DUST = hex("#66645e");
  const bedPx: Px = (u, v) => {
    const c = Math.abs(u - 0.5) * 2, lap = (v * 4) % 1, e = sm(0.14, 0, lap), n = fb(u * 8, v * 32, 8, 32);
    const q = mix(mix(TILE, DUST, n * 0.8), hex("#1f2021"), cl(0.45 * c * c + 0.55 * e)) as RGB;
    return [...(q.map((a) => a * 0.82) as RGB), 0.25 + 0.4 * c * c + 0.25 * lap];
  };
  const ribPx: Px = (u, v) => {
    const lap = (v * 4) % 1, e = sm(0.1, 0, lap), n = fb(u * 6, v * 36, 6, 36), side = Math.abs(u - 0.5) * 2, moss = sm(0.62, 0.8, fb(u * 3 + 9, v * 7 + 3, 3, 7));
    const q = mix(mix(mix(hex("#606467"), hex("#7b7973"), n), hex("#5d604d"), moss * 0.4), hex("#2a2b2c"), cl(0.8 * e + 0.32 * side * side));
    return [...q, 0.4 + 0.35 * lap];
  };
  const bed = sheet(N / 2, N * 2, (put, c) => put(0, 0, c.canvas.width, c.canvas.height, bedPx)), rib = sheet(N / 2, N * 2, (put, c) => put(0, 0, c.canvas.width, c.canvas.height, ribPx));
  const far = sheet(N, N * 2, (put, c) => put(0, 0, c.canvas.width, c.canvas.height, (u, v, x, y) => {
    const f = (u * 2) % 1, d = Math.abs(f - 0.5) * 2;
    if (d < 0.54) {
      const q = ribPx(0.5 + (f - 0.5) / 0.54, v, x, y), z = Math.sqrt(1 - (d / 0.54) ** 2);
      return [q[0], q[1], q[2], 0.45 + 0.5 * z];
    }
    const q = bedPx(((f + 0.5) % 1 - 0.5) / 0.46 + 0.5, v, x, y);
    return [q[0] * 0.8, q[1] * 0.8, q[2] * 0.8, q[3] * 0.4];
  }));
  const ridge = sheet(N * 2, N, (put, c) => put(0, 0, c.canvas.width, c.canvas.height, (u, v) => {
    const k = v * 6, f = k % 1, r = Math.floor(k), n = fb(u * 32, v * 16, 32, 16);
    if (r >= 5) return [...(mix(hex("#62666a"), hex("#7e7c77"), n).map((q) => q * (0.86 + 0.14 * Math.sin(Math.PI * ((u * 8) % 1)))) as RGB), 0.8];
    if (f > 0.76) return [...(hex("#b5b0a4").map((q) => q * (0.86 + 0.2 * n)) as RGB), 0.35];
    const j = (u * 8 + (r % 2) * 0.5) % 1;
    return [...mix(mix(TILE, DUST, n), hex("#232425"), sm(0.05, 0, Math.min(j, 1 - j)) * 0.8), 0.7];
  }));
  const wood = sheet(N, N, (put, c) => put(0, 0, c.canvas.width, c.canvas.height, (u, v) => {
    const n = vn(u * 40, v * 3, 40, 3), k = vn(u * 9, v * 2, 9, 2), q = mix(WOOD, hex("#8a5f42"), n * 0.7 + k * 0.3);
    return [...(q.map((a) => a * (0.8 + 0.25 * k)) as RGB), 0.4 + 0.3 * n];
  }));
  // 처마 밑: 서까래(둥근 나무)와 사이 앙토
  const soffit = sheet(N, N / 2, (put, c) => put(0, 0, c.canvas.width, c.canvas.height, (u, v) => {
    const f = (u * 4) % 1, d = Math.abs(f - 0.5) * 2, n = vn(u * 60, v * 4, 60, 4);
    if (d < 0.46) {
      const z = Math.sqrt(1 - (d / 0.46) ** 2);
      return [...(mix(WOOD_D, hex("#865c40"), z * 0.8 + n * 0.2) as RGB), 0.4 + 0.6 * z];
    }
    return [...(hex("#c9bfa9").map((q) => q * (0.62 + 0.3 * sm(0.46, 0.8, d) + 0.08 * n)) as RGB), 0.2];
  }));
  const GRN = ["#b9b3a7", "#aaa498", "#c4beb2", "#a19b90", "#b4aa99"].map(hex);
  const granite = sheet(N * 2, N * 2, (put, c) => put(0, 0, c.canvas.width, c.canvas.height, (u, v, x, y) => {
    const q = blocks(61, 4, 6, 0.014, GRN, { bulge: 0.16 })(u, v, x, y), s = h2(x, y);
    return [q[0] * (0.9 + 0.16 * s), q[1] * (0.9 + 0.16 * s), q[2] * (0.9 + 0.16 * s), q[3]];
  }));
  const yard = sheet(N * 2, N * 2, (put, c) => put(0, 0, c.canvas.width, c.canvas.height, (u, v, x, y) => {
    const n = fb(u * 12, v * 12, 12, 12), g = h2(x, y), slab = blocks(71, 4, 4, 0.03, ["#b3a891", "#a89d88", "#bdb29c"].map(hex), { bulge: 0.1 })(u, v, x, y);
    return [slab[0] * (0.86 + 0.2 * n + 0.06 * g), slab[1] * (0.86 + 0.2 * n + 0.06 * g), slab[2] * (0.86 + 0.2 * n + 0.06 * g), slab[3]];
  }));
  // 골목: 가운데 아스팔트, 양옆 화강석 물길과 경계석, 8m마다 돌띠 (u = 폭, v = 길이 8m)
  const alley = sheet(N * 2, N * 4, (put, c) => put(0, 0, c.canvas.width, c.canvas.height, (u, v, x, y) => {
    const s = Math.min(u, 1 - u), g = h2(x, y), n = fb(u * 14, v * 28, 14, 28), band = v < 0.11;
    if (s < 0.17) {
      // 화강석 판: 길이 0.5m
      const p = (v * 16 + (u > 0.5 ? 0.5 : 0)) % 1, jo = Math.min(sm(0.03, 0, Math.min(p, 1 - p)) + sm(0.006, 0, Math.abs(s - 0.115)) + sm(0.006, 0, Math.abs(s - 0.165)), 1), ch = s > 0.115 ? 0.82 : 1, id = h2(Math.floor(v * 16 + (u > 0.5 ? 0.5 : 0)), u > 0.5 ? 3 : 7);
      const q = mix(GRN[Math.floor(id * 5)], hex("#6d685f"), jo * 0.7).map((a) => a * ch * (0.86 + 0.14 * g + 0.12 * n)) as RGB;
      return [...q, s > 0.115 ? 0.25 : 0.6 - 0.3 * jo];
    }
    if (band) {
      const a = (u * 9 + (v > 0.055 ? 0.5 : 0)) % 1, b2 = (v / 0.055) % 1, jo = Math.max(sm(0.04, 0, Math.min(a, 1 - a)), sm(0.05, 0, Math.min(b2, 1 - b2)));
      const id = h2(Math.floor(u * 9 + (v > 0.055 ? 0.5 : 0)), v > 0.055 ? 1 : 2);
      return [...(mix(GRN[Math.floor(id * 5)], hex("#77726a"), jo * 0.8).map((q) => q * (0.84 + 0.12 * g + 0.14 * n)) as RGB), 0.6 - 0.3 * jo];
    }
    const a = 74 + 20 * n + 20 * (g - 0.5);
    return [a, a * 0.985, a * 0.96, 0.4 + 0.2 * g];
  }));
  const asphalt = sheet(N, N, (put, c) => put(0, 0, c.canvas.width, c.canvas.height, (u, v, x, y) => {
    const n = fb(u * 9, v * 9, 9, 9), g = h2(x, y), a = 76 + 20 * n + 20 * (g - 0.5);
    return [a, a * 0.985, a * 0.96, 0.4 + 0.2 * g];
  }));
  const panels = drawPanels(small ? 0.5 : 1), glow = night ? glowPanels(small ? 0.5 : 1) : null;
  const M = {
    bed: std(bed, { b: 1.2, vertexColors: true, roughness: 0.86, side: THREE.DoubleSide }),
    rib: std(rib, { b: 0.8, vertexColors: true, roughness: 0.78 }),
    far: std(far, { b: 5, vertexColors: true, roughness: 0.84 }),
    ridge: std(ridge, { b: 1.4, roughness: 0.86 }),
    lime: std(null, { color: "#cfc9bc", roughness: 0.95 }),
    wood: std(wood, { b: 0.8, roughness: 0.82 }),
    soffit: std(soffit, { b: 2, side: THREE.DoubleSide }),
    panel: std(panels, { b: 2.4, roughness: 0.92, ...(glow ? { emissive: new THREE.Color("#ffffff"), emissiveMap: glow, emissiveIntensity: 1.05 } : {}) }),
    granite: std(granite, { b: 1.2 }),
    yard: std(yard, { b: 0.8 }),
    alley: std(alley, { b: 0.7, roughness: 0.95 }),
    asphalt: std(asphalt, { b: 0.5, roughness: 0.95 }),
    tin: std(null, { color: "#5b6460", metalness: 0.35, roughness: 0.55 }),
    clay: std(null, { color: "#4a3426", roughness: 0.42 }),
    lamp: std(null, night ? { color: "#ffe2ad", emissive: new THREE.Color("#ffbf66"), emissiveIntensity: 2.2 } : { color: "#e9e2cf", roughness: 0.5 }),
  };
  for (const [k, m] of Object.entries(M)) m.name = "HT_" + k;
  return {
    ...M,
    dispose() {
      for (const m of Object.values(M)) {
        for (const t of [m.map, m.bumpMap, m.emissiveMap]) t?.dispose();
        m.dispose();
      }
    },
  };
}
/** 씨앗 있는 난수 (다시 내보냄) */
export { rng };
