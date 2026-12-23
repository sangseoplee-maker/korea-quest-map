/**
 * 청계천 재질: 코드로 그린 무늬(사진은 참고만, 재질로 쓰지 않음)
 * 높이 그림 하나에서 색 무늬와 요철(normal) 무늬를 같이 뽑아 돌벽·포장·물결이 빛을 받게 함. 무늬 좌표는 모두 미터 기준(1m = 1).
 */
import * as THREE from "three";
import { rng } from "./dioramaKit";
import { season } from "./environment";
import { stoneWall, wash } from "./fx/stoneWall";
import { streamWater } from "./fx/streamWater";

type Px = { r: number; g: number; b: number; h: number };

/** 화소마다 색·높이를 정해 색 무늬 + 요철 무늬를 만듦. size = 무늬 한 장이 덮는 크기(m) */
export function relief(W: number, H: number, size: [number, number], depth: number, f: (u: number, v: number) => Px) {
  const c = document.createElement("canvas"), n = document.createElement("canvas");
  c.width = n.width = W;
  c.height = n.height = H;
  const cx = c.getContext("2d")!, nx = n.getContext("2d")!;
  const ci = cx.createImageData(W, H), ni = nx.createImageData(W, H);
  const h = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const p = f(x / W, y / H), i = y * W + x;
      h[i] = p.h;
      ci.data[i * 4] = p.r;
      ci.data[i * 4 + 1] = p.g;
      ci.data[i * 4 + 2] = p.b;
      ci.data[i * 4 + 3] = 255;
    }
  const kx = (depth * W) / size[0], ky = (depth * H) / size[1];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const dx = (h[y * W + ((x + 1) % W)] - h[y * W + ((x + W - 1) % W)]) * kx * 0.5;
      const dy = (h[((y + 1) % H) * W + x] - h[((y + H - 1) % H) * W + x]) * ky * 0.5;
      const l = 1 / Math.hypot(dx, dy, 1);
      ni.data[i * 4] = (-dx * l * 0.5 + 0.5) * 255;
      ni.data[i * 4 + 1] = (dy * l * 0.5 + 0.5) * 255;
      ni.data[i * 4 + 2] = (l * 0.5 + 0.5) * 255;
      ni.data[i * 4 + 3] = 255;
    }
  cx.putImageData(ci, 0, 0);
  nx.putImageData(ni, 0, 0);
  const tex = (q: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(q);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / size[0], 1 / size[1]);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: tex(c, true), normalMap: tex(n, false) };
}

/** 이어 붙는 값 잡음 (주기 p) */
function noise2(seed: number, p: number) {
  const r = rng(seed), g = new Float32Array(p * p);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const s = (t: number) => t * t * (3 - 2 * t);
  return (u: number, v: number) => {
    const x = (((u % 1) + 1) % 1) * p, y = (((v % 1) + 1) % 1) * p;
    const x0 = Math.floor(x) % p, y0 = Math.floor(y) % p, x1 = (x0 + 1) % p, y1 = (y0 + 1) % p;
    const a = s(x - Math.floor(x)), b = s(y - Math.floor(y));
    return (g[y0 * p + x0] * (1 - a) + g[y0 * p + x1] * a) * (1 - b) + (g[y1 * p + x0] * (1 - a) + g[y1 * p + x1] * a) * b;
  };
}

/** 줄눈쌓기: 줄 수 rows, 한 줄에 돌 cols개(줄마다 어긋남·너비 들쭉날쭉). rough = 혹두기(가운데가 불룩) */
function blocks(rows: number, cols: number, seed: number, o: { base: [number, number, number]; vary: number; joint: [number, number, number]; jw: number; jh: number; rough: number; warm?: number }) {
  const r = rng(seed), n1 = noise2(seed + 1, 64), n2 = noise2(seed + 2, 16);
  const cuts: number[][] = [], tone: number[][] = [], hue: number[][] = [];
  for (let j = 0; j < rows; j++) {
    const off = (j % 2) * 0.5 + r() * 0.15, cs: number[] = [];
    for (let i = 0; i < cols; i++) cs.push((((i + off + (r() - 0.5) * 0.35) / cols) % 1 + 1) % 1);
    cuts.push(cs.sort((a, b) => a - b));
    tone.push(cs.map(() => r() - 0.5));
    hue.push(cs.map(() => r()));
  }
  return (u: number, v: number): Px => {
    const j = Math.min(rows - 1, Math.floor(v * rows)), fv = v * rows - j, cs = cuts[j];
    let k = cs.length - 1;
    for (let i = 0; i < cs.length; i++) if (cs[i] <= u) k = i;
    if (u < cs[0]) k = cs.length - 1;
    const a = cs[k], b = cs[(k + 1) % cs.length], w = (b - a + 1) % 1 || 1, fu = ((u - a + 1) % 1) / w;
    const ex = Math.min(fu, 1 - fu) * w, ey = Math.min(fv, 1 - fv) / rows;
    const e = Math.min(ex / o.jw, ey / o.jh);
    const grain = n1(u * 2, v * 2) - 0.5, blot = n2(u, v) - 0.5;
    if (e < 1) return { r: o.joint[0] + grain * 14, g: o.joint[1] + grain * 14, b: o.joint[2] + grain * 14, h: 0 };
    const t = tone[j][k] * o.vary + grain * 20 + blot * 16, wm = (o.warm ?? 0) * (hue[j][k] > 0.72 ? 1 : 0);
    const bulge = o.rough ? Math.min(1, (e - 1) / 5) * (0.55 + n2(u * 3 + j * 0.37, v * 3 + k * 0.21) * 0.9) : Math.min(1, (e - 1) / 1.2);
    return { r: o.base[0] + t + wm * 14, g: o.base[1] + t + wm * 2, b: o.base[2] + t - wm * 14, h: bulge * (o.rough || 1) + grain * 0.12 };
  };
}

function alphaTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, wrap = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  if (wrap) t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** 난간: 기둥 + 가로대(또는 세로 살). 한 장 = 2m 폭 */
function railTex(color: string, top: string, kind: "bars" | "mesh") {
  return alphaTex(256, 128, (x) => {
    x.clearRect(0, 0, 256, 128);
    x.fillStyle = color;
    if (kind === "bars") for (let i = 0; i < 16; i++) x.fillRect(i * 16 + 6, 16, 3.4, 104);
    else {
      x.globalAlpha = 0.62;
      x.fillRect(0, 18, 256, 100);
      x.globalAlpha = 1;
    }
    x.fillRect(0, 112, 256, 7);
    x.fillStyle = top;
    x.fillRect(0, 4, 256, 13);
    x.fillRect(0, 0, 11, 128);
    x.fillRect(128, 0, 9, 128);
  });
}

/** 풀포기(갈대·물억새) 한 장 */
function reedTex(cols: string[], plume: string | null, seed: number) {
  return alphaTex(128, 128, (x) => {
    const r = rng(seed);
    x.lineCap = "round";
    for (let i = 0; i < 46; i++) {
      const bx = 20 + r() * 88, h = 50 + r() * 66, lean = (r() - 0.5) * 46;
      x.strokeStyle = cols[Math.floor(r() * cols.length)];
      x.lineWidth = 1.6 + r() * 2;
      x.beginPath();
      x.moveTo(bx, 128);
      x.quadraticCurveTo(bx + lean * 0.2, 128 - h * 0.6, bx + lean, 128 - h);
      x.stroke();
      if (plume && r() < 0.3) {
        x.strokeStyle = plume;
        x.lineWidth = 4.5;
        x.beginPath();
        x.moveTo(bx + lean * 0.8, 128 - h * 0.86);
        x.lineTo(bx + lean * 1.12, 128 - h - 6);
        x.stroke();
      }
    }
  }, false);
}

/** 잎 뭉치 (관목·나무 잎) */
function leafTex(cols: string[], n: number, seed: number, twigs: string | null) {
  return alphaTex(128, 128, (x) => {
    const r = rng(seed);
    if (twigs) {
      x.strokeStyle = twigs;
      for (let i = 0; i < 26; i++) {
        const a = r() * Math.PI * 2, d = 30 + r() * 30;
        x.lineWidth = 1 + r() * 1.6;
        x.beginPath();
        x.moveTo(64 + Math.cos(a) * 6, 70 + Math.sin(a) * 6);
        x.quadraticCurveTo(64 + Math.cos(a) * d * 0.5 + (r() - 0.5) * 14, 64 + Math.sin(a) * d * 0.5, 64 + Math.cos(a + (r() - 0.5) * 0.5) * d, 62 + Math.sin(a) * d);
        x.stroke();
      }
    }
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 54, s = 4 + r() * 6;
      x.fillStyle = cols[Math.floor((r() * 0.6 + (0.4 * (Math.sin(a) + 1)) / 2) * cols.length) % cols.length];
      x.beginPath();
      x.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d * 0.92, s, s * 0.55, r() * 3, 0, Math.PI * 2);
      x.fill();
    }
  }, false);
}

/** 잎 진 겨울나무 옆모습 (가지를 갈라 가며 그림) — 한 장 = 나무 한 그루 */
function bareTreeTex() {
  return alphaTex(256, 256, (x) => {
    const r = rng(12);
    x.lineCap = "round";
    const grow = (px: number, py: number, a: number, l: number, w: number, d: number) => {
      const qx = px + Math.cos(a) * l, qy = py + Math.sin(a) * l;
      x.strokeStyle = d > 3 ? "#6e5c4b" : "#54463a";
      x.lineWidth = w;
      x.beginPath();
      x.moveTo(px, py);
      x.quadraticCurveTo((px + qx) / 2 + (r() - 0.5) * l * 0.25, (py + qy) / 2, qx, qy);
      x.stroke();
      if (d > 6 || l < 5) return;
      const n = d < 2 ? 3 : 2 + (r() < 0.45 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const na = a + ((i + 0.5) / n - 0.5) * (1.0 - d * 0.04) + (r() - 0.5) * 0.5;
        grow(qx, qy, na * 0.86 + (-Math.PI / 2) * 0.14, l * (0.58 + r() * 0.34), Math.max(1.5, w * 0.66), d + 1);
      }
    };
    grow(128, 256, -Math.PI / 2, 52, 9, 0);
  }, false);
}

/** 정조 능행 반차도 느낌의 행렬 그림 (직접 그린 단순한 사람·말·깃발) — 한 장 = 24m × 2.4m */
function banchadoTex() {
  return alphaTex(1536, 154, (x) => {
    const r = rng(1795);
    x.fillStyle = "#efe8d6";
    x.fillRect(0, 0, 1536, 154);
    x.strokeStyle = "rgba(120,104,78,0.28)"; // 도자 타일 줄눈 (30cm)
    x.lineWidth = 1;
    for (let i = 0; i <= 80; i++) x.strokeRect(i * 19.2, 0, 0, 154);
    for (let j = 0; j <= 8; j++) x.strokeRect(0, j * 19.2, 1536, 0);
    const robes = ["#b8412f", "#2f5a8f", "#3f7a55", "#c98a2c", "#6b4a86", "#3b3b3f", "#8a5a3a"];
    const man = (px: number, py: number, c: string, flag: string | null) => {
      x.fillStyle = c;
      x.beginPath();
      x.moveTo(px - 4, py);
      x.lineTo(px + 4, py);
      x.lineTo(px + 2.4, py - 11);
      x.lineTo(px - 2.4, py - 11);
      x.fill();
      x.fillStyle = "#e8c9a0";
      x.fillRect(px - 1.6, py - 14, 3.2, 3.4);
      x.fillStyle = "#1f1f22";
      x.fillRect(px - 3.6, py - 15, 7.2, 1.6);
      x.fillRect(px - 1.8, py - 17.5, 3.6, 3);
      if (flag) {
        x.fillStyle = "#6a4c2e";
        x.fillRect(px + 4, py - 27, 1.2, 26);
        x.fillStyle = flag;
        x.fillRect(px + 5, py - 27, 9, 7);
      }
    };
    const horse = (px: number, py: number, c: string) => {
      x.fillStyle = c;
      x.beginPath();
      x.ellipse(px, py - 8, 10, 4.6, 0, 0, Math.PI * 2);
      x.fill();
      for (const d of [-7, -4, 4, 7]) x.fillRect(px + d - 0.8, py - 6, 1.8, 7);
      x.fillRect(px + 7, py - 16, 4, 9);
      x.fillRect(px + 9, py - 17, 6, 4);
    };
    for (let row = 0; row < 4; row++) {
      const y = 40 + row * 33;
      let px = 10 + r() * 14;
      while (px < 1520) {
        const k = r();
        if (k < 0.22) {
          horse(px + 10, y, ["#7a5a3c", "#3c3530", "#d9cdb8", "#9a7650"][Math.floor(r() * 4)]);
          man(px + 9, y - 9, robes[Math.floor(r() * robes.length)], null);
          px += 34;
        } else {
          man(px, y, robes[Math.floor(r() * robes.length)], k > 0.72 ? robes[Math.floor(r() * 5)] : null);
          px += 13 + r() * 9;
        }
      }
    }
  });
}

/** 시민들이 그린 타일 모음 '소망의 벽' — 한 장 = 8m × 2.2m */
function wishTex() {
  return alphaTex(512, 140, (x) => {
    const r = rng(20000);
    x.fillStyle = "#d8d5cc";
    x.fillRect(0, 0, 512, 140);
    for (let i = 0; i < 80; i++)
      for (let j = 0; j < 22; j++) {
        const h = Math.floor(r() * 360);
        x.fillStyle = r() < 0.45 ? `hsl(${h},30%,88%)` : `hsl(${h},55%,${55 + r() * 25}%)`;
        x.fillRect(i * 6.4 + 0.5, j * 6.4 + 0.5, 5.4, 5.4);
      }
  });
}

export type CgMats = ReturnType<typeof cheonggyeMats>;

/** 만화풍·동화 애니 화풍: 무늬·셰이더 없이 색만 (3단 명암으로 바꿔 끼우는 화풍이라 잔무늬가 검게 뭉개짐) */
export function flatMats(): CgMats {
  const se = season(), leaf = { spring: "#a5cf72", summer: "#6fae58", autumn: "#d99a4a", winter: "#b79a7c" }[se], grass = { spring: "#b9d88a", summer: "#94c46c", autumn: "#cdb96f", winter: "#d8cb9a" }[se];
  const col: Record<string, string> = {
    wallU: "#d8cfbe", wallL: "#c2b49c", cap: "#e6dfd0", paveG: "#cfc8bb", paveR: "#d99a82", gran: "#e2dccd", flag: "#c9c3b4", side: "#e0d8c8", bed: "#a9b394", grass, water: "#6db7d6", fall: "#f2fbff", foam: "#ffffff",
    rock: "#c4beb2", step: "#d5cfc0", seat: "#ecd3c4", railG: "#7fb49e", railW: "#b98a63", railS: "#c9ced0", black: "#3a3f46", reed: grass, bush: leaf, crown: leaf, bark: "#8a6a4e", strip: "#f0e9d8", line: "#ffffff", lineY: "#f0c04a", asphalt: "#8d95a1", plaza: "#ecdfca",
  };
  const see: Record<string, number> = { water: 0.86, fall: 0.85, foam: 0.7, railG: 0.55, railW: 0.55, railS: 0.5 };
  const m = Object.fromEntries(
    Object.entries(col).map(([k, c]) => [k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: k === "rock" || k === "crown", ...(see[k] ? { transparent: true, opacity: see[k], depthWrite: false, side: THREE.DoubleSide } : {}) })]),
  ) as CgMats["m"];
  m.mural = new THREE.MeshStandardMaterial({ map: banchadoTex() });
  m.wish = new THREE.MeshStandardMaterial({ map: wishTex() });
  return { m, flat: true, bare: false, flow: () => undefined, waterGain: () => undefined, setNight: (n: boolean) => void m.water.color.set(n ? "#3f6f8c" : "#6db7d6") };
}

/** 풀·잎 판: 뒷면에서도 같은 밝기로 (보통은 판의 반쪽이 시커멓게 보임) */
function leafy(m: THREE.MeshStandardMaterial) {
  m.side = THREE.DoubleSide;
  m.customProgramCacheKey = () => "cgLeafy";
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0"));
  };
  return m;
}

/** 밤 불빛 세기는 setNight 로 바꿈. plain = 비교용: 직접 만든 셰이더 대신 무늬 그림만 ("water"·"stone") */
export function cheonggyeMats(plain = "") {
  const se = season();
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const lit: { m: THREE.MeshStandardMaterial; k: number }[] = [];
  const glow = (m: THREE.MeshStandardMaterial, c: string, k: number) => {
    m.emissive = new THREE.Color(c);
    m.emissiveIntensity = 0;
    lit.push({ m, k });
    return m;
  };
  // 위쪽 옹벽: 곱게 다듬은 밝은 화강석 (한 단 0.5m, 돌 너비 1.2m 안팎)
  const old = plain.includes("stone");
  const up = old && relief(512, 512, [6, 4], 0.018, blocks(8, 5, 11, { base: [170, 165, 154], vary: 26, joint: [116, 112, 104], jw: 0.0035, jh: 0.0045, rough: 0 }));
  // 산책로 옆 낮은 옹벽: 혹두기 돌 (한 단 0.33m)
  const lo = old && relief(512, 512, [4, 2.64], 0.06, blocks(8, 7, 23, { base: [146, 137, 122], vary: 38, joint: [80, 75, 66], jw: 0.006, jh: 0.009, rough: 1, warm: 1 }));
  // 산책로 포장: 회색 돌 판
  const pg = relief(512, 512, [3, 3], 0.012, blocks(10, 5, 31, { base: [128, 126, 121], vary: 22, joint: [92, 90, 86], jw: 0.004, jh: 0.006, rough: 0 }));
  // 산책로 포장: 붉은 벽돌빛 (광교~삼일교, 배오개 둘레)
  const pr = relief(512, 512, [2.4, 2.4], 0.012, blocks(12, 6, 37, { base: [160, 114, 100], vary: 26, joint: [118, 88, 78], jw: 0.005, jh: 0.007, rough: 0 }));
  // 청계광장~광통교: 밝은 화강석 큰 판
  const gl = relief(512, 512, [6, 6], 0.008, blocks(5, 4, 41, { base: [180, 175, 165], vary: 16, joint: [136, 131, 122], jw: 0.0018, jh: 0.0022, rough: 0 }));
  // 광통교 둘레 바닥: 넓적한 자연석 박석
  const fn = noise2(5, 8), fr = rng(51);
  const cells = Array.from({ length: 34 }, () => [fr(), fr(), fr()]);
  const fl = relief(512, 512, [8, 5], 0.05, (u, v) => {
    let d1 = 9, d2 = 9, id = 0;
    for (let i = 0; i < cells.length; i++) {
      let dx = Math.abs(cells[i][0] - u), dy = Math.abs(cells[i][1] - v);
      dx = Math.min(dx, 1 - dx);
      dy = Math.min(dy, 1 - dy) * 1.5;
      const d = Math.hypot(dx, dy);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        id = i;
      } else if (d < d2) d2 = d;
    }
    const e = d2 - d1, t = (cells[id][2] - 0.5) * 30 + (fn(u, v) - 0.5) * 34;
    return e < 0.022 ? { r: 78, g: 80, b: 70, h: 0 } : { r: 140 + t, g: 137 + t, b: 127 + t, h: Math.min(1, (e - 0.022) / 0.05) + fn(u * 3, v * 3) * 0.25 };
  });
  // 물 밑 자갈
  const pbN = noise2(71, 48), pbM = noise2(72, 12);
  const pb = relief(256, 256, [5, 5], 0.05, (u, v) => {
    const a = pbN(u, v), b = pbM(u, v), t = a * 60 + b * 34;
    return { r: 92 + t, g: 94 + t * 0.96, b: 78 + t * 0.86, h: a };
  });
  // 둔치 풀밭
  const gc: Record<string, [number, number, number]> = { spring: [98, 124, 62], summer: [78, 106, 52], autumn: [150, 138, 78], winter: [156, 144, 100] };
  const G = gc[se] ?? gc.summer, gN = noise2(81, 96), gM = noise2(82, 10);
  const gr = relief(256, 256, [6, 6], 0.09, (u, v) => {
    const a = gN(u, v) - 0.5, b = gM(u, v) - 0.5, t = a * 58 + b * 30;
    return { r: G[0] + t, g: G[1] + t, b: G[2] + t * 0.7, h: a + 0.5 };
  });
  // 물결
  const wA = noise2(91, 24), wB = noise2(92, 9), wC = noise2(93, 48);
  const wv = relief(256, 256, [9, 6], 0.1, (u, v) => ({ r: 255, g: 255, b: 255, h: wA(u, v) * 0.55 + wB(u, v) * 0.7 + wC(u, v) * 0.22 }));

  const winter = se === "winter", autumn = se === "autumn";
  const reedCols = winter ? ["#8a7347", "#9c8757", "#71603a", "#ad986a"] : autumn ? ["#a08f4e", "#8b8a48", "#b79c58"] : ["#4a6a30", "#5a7a3a", "#3c5a2a", "#6c8746"];
  const leafCols = winter ? ["#686746", "#56583b", "#786f4f"] : autumn ? ["#c07a35", "#b5562f", "#c99a3f", "#8a8a42"] : se === "spring" ? ["#5f8239", "#719147", "#4f7030"] : ["#3a5c2a", "#466c33", "#2f4d23", "#557a3c"];

  const V = { vertexColors: true };
  // 물결 무늬는 셰이더가 미터 좌표로 직접 읽음 (repeat 는 무늬 그림만 쓸 때)
  const flow = streamWater({ normalMap: wv.normalMap, tile: [9, 6] });
  const m = {
    wallU: up
      ? std({ ...up, ...V, roughness: 0.92 })
      : stoneWall({ row: 0.5, len: 1.25, joint: 0.006, color: "#99938a", jointColor: "#6d675d", vary: 0.3, rough: 0, warm: 0.12, damp: { from: -2.6, to: -4.1, k: 0.85 }, streak: { top: 0.7, k: 0.34 }, wash: [-3.9, 0.2] }),
    wallL: lo
      ? std({ ...lo, ...V, roughness: 0.95 })
      : stoneWall({ row: 0.34, len: 0.62, joint: 0.012, color: "#948b7b", jointColor: "#4e483e", vary: 0.42, rough: 1, warm: 0.22, damp: { from: -3.0, to: -4.0, k: 0.8 }, wash: [-3.9, -1.6] }, { roughness: 0.96 }),
    cap: std({ color: "#b8b2a5", roughness: 0.9, ...V }),
    paveG: std({ ...pg, ...V, roughness: 0.95 }),
    paveR: std({ ...pr, ...V, roughness: 0.95 }),
    gran: std({ ...gl, ...V, roughness: 0.88 }),
    flag: std({ ...fl, ...V, roughness: 0.95 }),
    side: std({ ...pg, color: "#f2ece0", ...V, roughness: 0.95 }),
    bed: std({ ...pb, ...V, roughness: 1 }),
    grass: std({ ...gr, ...V, roughness: 1 }),
    water: plain.includes("water")
      ? std({ color: "#5b7f7c", normalMap: wv.normalMap, normalScale: new THREE.Vector2(0.34, 0.34), transparent: true, opacity: 0.62, roughness: 0.1, metalness: 0.05, depthWrite: false })
      : flow.material,
    fall: std({ color: "#f2f8fb", transparent: true, opacity: 0.86, roughness: 0.25, side: THREE.DoubleSide, depthWrite: false }),
    foam: std({ color: "#ffffff", transparent: true, opacity: 0.55, roughness: 0.6, depthWrite: false }),
    rock: std({ color: "#ffffff", roughness: 0.96, flatShading: true }),
    step: std({ color: "#a9a498", roughness: 0.92 }),
    seat: std({ ...gl, color: "#efd9cb", ...V, roughness: 0.9 }), // 객석: 옅은 분홍빛 화강석
    railG: std({ map: railTex("#4d6f63", "#5f8475", "mesh"), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 }),
    railW: std({ map: railTex("#6b6a66", "#8a5f3e", "bars"), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 }),
    railS: std({ map: railTex("#a9aeb0", "#c2c6c7", "bars"), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.3 }),
    black: std({ color: "#23262a", roughness: 0.28, metalness: 0.15 }),
    reed: leafy(std({ map: reedTex(reedCols, winter || autumn ? "#c4b48a" : null, 3), alphaTest: 0.35, roughness: 1 })),
    bush: leafy(std({ map: leafTex(leafCols, winter ? 120 : 210, 4, winter ? "#6a5a48" : null), alphaTest: 0.4, roughness: 1 })),
    crown: leafy(std({ map: winter ? bareTreeTex() : leafTex(leafCols, 190, 5, "#6a5746"), alphaTest: 0.35, roughness: 1 })),
    bark: std({ color: "#6a5848", roughness: 1 }),
    mural: std({ map: banchadoTex(), roughness: 0.4 }),
    wish: std({ map: wishTex(), roughness: 0.35 }),
    strip: std({ color: "#c9c5ba", roughness: 0.5 }),
    line: std({ color: "#f1f1ee", roughness: 0.9 }),
    lineY: std({ color: "#e3b437", roughness: 0.9 }),
    asphalt: std({ color: "#7d8187", roughness: 0.95 }),
    plaza: std({ ...gl, color: "#f0e6d6", ...V, roughness: 0.85 }),
  };
  glow(m.strip, "#ffe9c2", 1.5);
  glow(m.mural, "#ffffff", 0.35).emissiveMap = m.mural.map;
  glow(m.fall, "#3f7dff", 0.9);
  glow(m.foam, "#7fb0ff", 0.35);
  for (const q of [m.paveG, m.paveR, m.gran, m.seat]) glow(q, "#ffcf98", 0.22).emissiveMap = q.map; // 산책로를 비추는 낮은 등
  return {
    m,
    flat: false,
    /** 잎 진 계절 (나무를 옆모습 그림 석 장으로) */
    bare: winter,
    /** 물결을 흘림 (t 초) */
    flow(t: number) {
      flow.uniforms.uT.value = t % 3600;
      if (plain.includes("water")) wv.normalMap.offset.set(-(t * 0.05) % 1, (Math.sin(t * 0.3) * 0.02) % 1);
    },
    waterGain: flow.setGain,
    /** k = 불빛 세기 배수 (지도는 밤을 어둡게 두므로 약하게, 디오라마 창은 1) */
    setNight(n: boolean, k = 1) {
      for (const q of lit) q.m.emissiveIntensity = n ? q.k * k : 0;
      flow.setNight(n);
      wash(m.wallU, n ? 0.75 * k : 0);
      wash(m.wallL, n ? 1.1 * k : 0);
      if (!plain.includes("water")) return;
      m.water.color.set(n ? "#27424c" : "#5b7f7c");
      m.water.opacity = n ? 0.82 : 0.62;
    },
  };
}
