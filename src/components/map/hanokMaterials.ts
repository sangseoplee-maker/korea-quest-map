/**
 * 단청 없는 사대부집·궁가 한옥 재질 (운현궁 등) — `scripts/blender/hanok_gen.py` 가 붙인 이름 GB_h* 를 여기서 입힘.
 * 무늬는 모두 캔버스에 직접 그림(사진을 재질로 쓰지 않음).
 *  - GB_hPanel: 벽·창호·전벽돌·현판을 4×4 칸에 모은 한 장 (칸 순서 = hanok_gen.py 의 CELL)
 *  - GB_hWall: 담 띠 네 줄 (사괴석+전벽돌 / 붉은 꽃담 / 화강석 옹벽 / 회벽)
 *  - GB_hTile: 기와. reliefTile() 이 셰이더에 기와골 굴곡을 더함 — 멀어서 골이 한 화소보다 작아지면 저절로 사라져 어른거리지 않음
 */
import * as THREE from "three";
import { canvasTex } from "./glbModel";

type Ctx = CanvasRenderingContext2D;

/** 늘 같은 무늬가 나오게 하는 작은 난수 */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

/** 그림 한 벌을 두 번 그림: 낮빛(glow=false)과 밤에 불 켠 창호지만 남긴 빛(glow=true) */
interface Pal {
  wood: string;
  wood2: string;
  dark: string;
  paper: string;
  lattice: string;
  plaster: string;
  stone: string;
  joint: string;
  brick: string;
  glass: string;
  lime: string;
}
const DAY: Pal = {
  wood: "#3b271d", wood2: "#4a3326", dark: "#1c1512", paper: "#f3efe4", lattice: "#d8cdbb", plaster: "#efe9dc",
  stone: "#b4aea2", joint: "#f1ede4", brick: "#5b5753", glass: "#39424a", lime: "#d9d2c3",
};
const GLOW: Pal = {
  wood: "#000", wood2: "#000", dark: "#2a1405", paper: "#ffc47c", lattice: "#8a5a2a", plaster: "#000",
  stone: "#000", joint: "#000", brick: "#000", glass: "#8a5c28", lime: "#000",
};

const S = 256;

/** 두 짝 또는 네 짝 띠살 창호 (x0..x1, y0 = 위, y1 = 아래). foot = 아래 궁판 높이 비율 */
function leaves(x: Ctx, p: Pal, x0: number, y0: number, x1: number, y1: number, n: number, foot: number) {
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w;
    x.fillStyle = p.wood2;
    x.fillRect(a, y0, w, y1 - y0);
    x.fillStyle = p.wood;
    x.fillRect(a, y0, 2, y1 - y0);
    const fy = y1 - (y1 - y0) * foot;
    x.fillStyle = p.paper;
    x.fillRect(a + 6, y0 + 7, w - 12, fy - y0 - 11);
    // 띠살: 세로살은 고르게, 가로살은 위·가운데·아래 세 묶음
    x.fillStyle = p.lattice;
    const m = Math.max(3, Math.round(w / 9));
    for (let k = 1; k < m; k++) x.fillRect(a + 6 + ((w - 12) * k) / m - 0.6, y0 + 7, 1.2, fy - y0 - 11);
    const H = fy - y0 - 11;
    for (const c of [0.1, 0.5, 0.9]) for (let k = -1; k <= 1; k++) x.fillRect(a + 6, y0 + 7 + H * c + k * 6, w - 12, 1.3);
    if (foot > 0.05) {
      x.fillStyle = p.wood;
      x.fillRect(a + 7, fy + 4, w - 14, y1 - fy - 10);
    }
  }
}

/** 전벽돌: 회색 벽돌 + 흰 줄눈 */
function bricks(x: Ctx, p: Pal, x0: number, y0: number, w: number, h: number, bw: number, bh: number, rnd: () => number, colors?: string[]) {
  x.fillStyle = p.joint;
  x.fillRect(x0, y0, w, h);
  const rows = Math.max(1, Math.round(h / bh));
  const n = Math.max(1, Math.round(w / bw));
  const rh = h / rows, cw = w / n;
  x.save();
  x.beginPath();
  x.rect(x0, y0, w, h);
  x.clip();
  for (let r = 0; r < rows; r++)
    for (let c = -1; c <= n; c++) {
      x.fillStyle = colors ? colors[Math.floor(rnd() * colors.length)] : p.brick;
      x.globalAlpha = p === GLOW ? 1 : 0.86 + rnd() * 0.14;
      x.fillRect(x0 + c * cw + (r % 2 ? cw / 2 : 0) + 1.2, y0 + r * rh + 1.2, cw - 2.4, rh - 2.4);
    }
  x.globalAlpha = 1;
  x.restore();
}

/** 사괴석: 네모난 화강석 + 흰 줄눈 */
function sagoe(x: Ctx, p: Pal, x0: number, y0: number, w: number, h: number, s: number, rnd: () => number) {
  bricks(x, p, x0, y0, w, h, s * 1.15, s, rnd, p === GLOW ? ["#000"] : ["#aaa59b", "#b9b4a8", "#a09b92", "#c1bbae", "#b0a99d"]);
}

function planks(x: Ctx, p: Pal, x0: number, y0: number, w: number, h: number, n: number, rnd: () => number) {
  for (let i = 0; i < n; i++) {
    x.fillStyle = i % 2 ? p.wood : p.wood2;
    x.globalAlpha = p === GLOW ? 1 : 0.8 + rnd() * 0.2;
    x.fillRect(x0 + (w * i) / n, y0, w / n + 1, h);
  }
  x.globalAlpha = 1;
  x.fillStyle = p.dark;
  for (let i = 1; i < n; i++) x.fillRect(x0 + (w * i) / n - 0.7, y0, 1.4, h);
}

const CELLS: ((x: Ctx, p: Pal, rnd: () => number) => void)[] = [
  // door 네 짝 띠살문
  (x, p) => {
    x.fillStyle = p.wood;
    x.fillRect(0, 0, S, S);
    x.fillStyle = p.plaster;
    x.fillRect(8, 8, S - 16, 34);
    leaves(x, p, 8, 50, S - 8, S - 4, 4, 0.2);
  },
  // door2 두 짝 문 + 양옆 회벽
  (x, p) => {
    x.fillStyle = p.wood;
    x.fillRect(0, 0, S, S);
    x.fillStyle = p.plaster;
    x.fillRect(6, 8, S - 12, 36);
    x.fillRect(6, 54, 52, 92);
    x.fillRect(S - 58, 54, 52, 92);
    x.fillRect(6, 156, 52, 92);
    x.fillRect(S - 58, 156, 52, 92);
    leaves(x, p, 66, 52, S - 66, S - 4, 2, 0.2);
  },
  // win 머름 위 창
  (x, p, r) => {
    x.fillStyle = p.wood;
    x.fillRect(0, 0, S, S);
    x.fillStyle = p.plaster;
    x.fillRect(8, 8, S - 16, 32);
    x.fillRect(8, 48, 34, 118);
    x.fillRect(S - 42, 48, 34, 118);
    leaves(x, p, 48, 46, S - 48, 170, 2, 0);
    planks(x, p, 8, 184, S - 16, 60, 3, r);
  },
  // plank 판벽
  (x, p, r) => {
    planks(x, p, 0, 0, S, S, 9, r);
    x.fillStyle = p.wood;
    x.fillRect(0, 118, S, 13);
    x.fillRect(0, 0, S, 9);
    x.fillRect(0, S - 12, S, 12);
  },
  // gate 널문 두 짝: 띠쇠·고리
  (x, p, r) => {
    planks(x, p, 0, 0, S, S, 8, r);
    x.fillStyle = p.dark;
    x.fillRect(S / 2 - 2, 0, 4, S);
    x.fillStyle = p === GLOW ? "#000" : "#2a221d";
    for (const yy of [46, 128, 206]) x.fillRect(4, yy, S - 8, 10);
    x.fillStyle = p === GLOW ? "#000" : "#8b7a5a";
    for (const yy of [51, 133, 211]) for (let k = 0; k < 14; k++) x.fillRect(12 + k * 17.5, yy - 2, 4, 4);
    for (const cx of [S / 2 - 18, S / 2 + 18]) {
      x.strokeStyle = p === GLOW ? "#000" : "#9a8762";
      x.lineWidth = 3;
      x.beginPath();
      x.arc(cx, 150, 8, 0, 7);
      x.stroke();
    }
  },
  // plaster 회벽 + 인방
  (x, p, r) => {
    x.fillStyle = p.plaster;
    x.fillRect(0, 0, S, S);
    if (p !== GLOW)
      for (let i = 0; i < 60; i++) {
        x.fillStyle = `rgba(120,105,85,${0.02 + r() * 0.04})`;
        x.fillRect(r() * S, r() * S, 20 + r() * 40, 8 + r() * 30);
      }
    x.fillStyle = p.wood;
    x.fillRect(0, 100, S, 13);
    x.fillRect(S / 2 - 6, 100, 12, S - 100);
    x.fillRect(0, S - 10, S, 10);
    x.fillRect(0, 0, S, 6);
  },
  // street 길가 벽: 사괴석 + 전벽돌 띠 + 회벽·살창
  (x, p, r) => streetCell(x, p, r, true),
  (x, p, r) => streetCell(x, p, r, false),
  // open 들어열개 문을 활짝 연 칸: 양옆 흰 문짝, 가운데 어두운 대청
  (x, p) => {
    x.fillStyle = p.wood;
    x.fillRect(0, 0, S, S);
    const g = x.createLinearGradient(0, 44, 0, S);
    g.addColorStop(0, p === GLOW ? "#3a1c06" : "#17110e");
    g.addColorStop(0.75, p === GLOW ? "#6a3a12" : "#2b1f18");
    g.addColorStop(1, p === GLOW ? "#2a1405" : "#4c3626");
    x.fillStyle = g;
    x.fillRect(8, 44, S - 16, S - 48);
    // 안쪽 뒷벽 문이 어렴풋이
    x.globalAlpha = 0.35;
    x.fillStyle = p.wood2;
    x.fillRect(96, 78, 64, 120);
    x.globalAlpha = p === GLOW ? 0.6 : 0.22;
    x.fillStyle = p.paper;
    x.fillRect(101, 84, 25, 100);
    x.fillRect(130, 84, 25, 100);
    x.globalAlpha = 1;
    x.fillStyle = p.wood2;
    x.fillRect(8, 8, S - 16, 30);
    leaves(x, p, 10, 46, 62, S - 14, 1, 0.16);
    leaves(x, p, S - 62, 46, S - 10, S - 14, 1, 0.16);
    x.fillStyle = p.wood2;
    x.fillRect(0, S - 14, S, 14);
  },
  // brick 화방벽: 아래 사괴석, 위 전벽돌
  (x, p, r) => {
    bricks(x, p, 0, 0, S, S * 0.62, 40, 13, r);
    sagoe(x, p, 0, S * 0.62, S, S * 0.38, 32, r);
  },
  // gable 합각: 전벽돌 바탕에 흰 줄로 놓은 겹네모·꽃무늬
  (x, p, r) => {
    bricks(x, p, 0, 0, S, S, 30, 12, r, p === GLOW ? ["#000"] : ["#4f4c49", "#5d5955", "#565250"]);
    x.strokeStyle = p.joint;
    x.lineWidth = 4;
    for (const s of [54, 36]) x.strokeRect(S / 2 - s, S * 0.62 - s * 0.8, s * 2, s * 1.6);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      x.beginPath();
      x.ellipse(S / 2 + Math.cos(a) * 13, S * 0.62 + Math.sin(a) * 13, 9, 5, a, 0, 7);
      x.stroke();
    }
  },
  // aja 아자살 난간
  (x, p) => {
    x.fillStyle = p.dark;
    x.fillRect(0, 0, S, S);
    x.strokeStyle = p.wood2;
    x.lineWidth = 15;
    x.strokeRect(6, 6, S - 12, S - 12);
    for (const s of [46, 84]) x.strokeRect(s, s * 0.9, S - 2 * s, S - 1.8 * s);
    x.beginPath();
    for (const [a, b, c, d] of [[0, S / 2, 46, S / 2], [S - 46, S / 2, S, S / 2], [S / 2, 0, S / 2, 42], [S / 2, S - 42, S / 2, S]]) {
      x.moveTo(a, b);
      x.lineTo(c, d);
    }
    x.stroke();
  },
  // plaque1 위 노락당 · 아래 노안당 (오른쪽부터 읽음)
  (x, p) => {
    plaqueArt(x, p, 0, ["堂", "樂", "老"], "#f4f0e6", "#2d4a78", "#5a3a28");
    plaqueArt(x, p, S / 2, ["堂", "安", "老"], "#efe8d8", "#1f1b18", "#5a3a28");
  },
  // plaque2 위 이로당 · 아래 대문 운현궁
  (x, p) => {
    plaqueArt(x, p, 0, ["堂", "老", "二"], "#f1ece0", "#22344f", "#5a3a28");
    plaqueArt(x, p, S / 2, ["宮", "峴", "雲"], "#1d1714", "#d9b25a", "#7d2620");
  },
  // scroll 주련 네 장: 흰 널에 먹 (글귀는 적지 않고 붓 자국만)
  (x, p, r) => {
    for (let i = 0; i < 4; i++) {
      const a = i * 64;
      x.fillStyle = p === GLOW ? "#000" : "#f2ede1";
      x.fillRect(a, 0, 64, S);
      if (p === GLOW) continue;
      x.strokeStyle = "#8a7a66";
      x.lineWidth = 3;
      x.strokeRect(a + 4, 3, 56, S - 6);
      x.fillStyle = "#2a3550";
      for (let k = 0; k < 7; k++) {
        const cy = 24 + k * 34;
        for (let j = 0; j < 4; j++) x.fillRect(a + 18 + r() * 10, cy + j * 5 + r() * 3, 12 + r() * 16, 2.6);
        x.fillRect(a + 28 + r() * 6, cy - 2, 3, 22);
      }
    }
  },
  // yang 양관 창: 왼쪽 반원 아치 창, 오른쪽 오르내리창
  (x, p) => {
    x.fillStyle = p.lime;
    x.fillRect(0, 0, S, S);
    const frame = p === GLOW ? "#000" : "#e9e6dc";
    x.fillStyle = frame;
    x.beginPath();
    x.arc(64, 66, 58, Math.PI, 0);
    x.lineTo(122, S);
    x.lineTo(6, S);
    x.fill();
    x.fillStyle = p.glass;
    x.beginPath();
    x.arc(64, 66, 48, Math.PI, 0);
    x.lineTo(112, S - 6);
    x.lineTo(16, S - 6);
    x.fill();
    x.fillStyle = frame;
    x.fillRect(60, 18, 8, S);
    x.fillRect(16, 74, 96, 8);
    x.fillRect(16, 156, 96, 6);
    x.fillRect(16, 200, 96, S);
    x.fillStyle = frame;
    x.fillRect(S / 2 + 2, 0, S / 2 - 4, S);
    x.fillStyle = p.glass;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) x.fillRect(S / 2 + 14 + i * 34, 10 + j * 40 + (j > 2 ? 4 : 0), 30, 35);
  },
];

function streetCell(x: Ctx, p: Pal, r: () => number, win: boolean) {
  x.fillStyle = p.plaster;
  x.fillRect(0, 0, S, 96);
  x.fillStyle = p.wood;
  x.fillRect(0, 0, S, 6);
  x.fillRect(0, 84, S, 13);
  if (win) {
    x.fillRect(64, 6, 128, 80);
    x.fillStyle = p.dark;
    x.fillRect(72, 14, 112, 62);
    x.fillStyle = p.wood2;
    for (let k = 0; k < 11; k++) x.fillRect(74 + k * 10.4, 14, 4, 62);
    x.fillRect(72, 42, 112, 4);
  }
  x.fillStyle = p.joint;
  x.fillRect(0, 97, S, S - 97);
  bricks(x, p, 6, 102, S - 12, 32, 38, 10.5, r);
  sagoe(x, p, 6, 136, S - 12, 112, 19, r);
}

function plaqueArt(x: Ctx, p: Pal, y: number, chars: string[], bg: string, ink: string, rim: string) {
  const off = p === GLOW;
  x.fillStyle = off ? "#000" : rim;
  x.fillRect(0, y, S, S / 2);
  x.fillStyle = off ? "#000" : bg;
  x.fillRect(12, y + 12, S - 24, S / 2 - 24);
  if (off) return;
  x.fillStyle = ink;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `900 72px "Noto Serif KR","Nanum Myeongjo","AppleMyungjo","Songti SC","Noto Serif CJK KR",serif`;
  chars.forEach((c, i) => x.fillText(c, S / 2 + (i - 1) * 70, y + S / 4 + 3));
}

function panelAtlas(p: Pal, size: number) {
  return canvasTex(size, size, (x) => {
    x.scale(size / 1024, size / 1024);
    CELLS.forEach((draw, i) => {
      x.save();
      x.translate((i % 4) * S, Math.floor(i / 4) * S);
      x.beginPath();
      x.rect(0, 0, S, S);
      x.clip();
      draw(x, p, seeded(i * 97 + 11));
      x.restore();
    });
  });
}

// ───────────────────────── 이어지는 무늬 ─────────────────────────

/** 기와: 2.4m에 수키와 8줄 × 0.3m 단 8개 */
function tileTex() {
  const r = seeded(5);
  return canvasTex(256, 256, (x) => {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const l = 88 + r() * 26;
        const g = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0);
        const c = (k: number) => `rgb(${l * k},${l * k * 1.03},${l * k * 1.1})`;
        g.addColorStop(0, c(0.62));
        g.addColorStop(0.2, c(0.72));
        g.addColorStop(0.27, c(0.55));
        g.addColorStop(0.42, c(1.32));
        g.addColorStop(0.6, c(1.22));
        g.addColorStop(0.74, c(0.55));
        g.addColorStop(0.82, c(0.74));
        g.addColorStop(1, c(0.62));
        x.fillStyle = g;
        x.fillRect(i * 32, j * 32, 32, 32);
        x.fillStyle = "rgba(0,0,0,0.16)";
        x.fillRect(i * 32, j * 32 + 30, 32, 2);
      }
  });
}

/** 처마 끝: 위는 기와 끝(수키와 와구토·암키와 골), 아래는 평고대·서까래 끝 */
function eaveTex() {
  return canvasTex(512, 64, (x) => {
    x.fillStyle = "#2c2d2f";
    x.fillRect(0, 0, 512, 40);
    for (let i = 0; i < 8; i++) {
      const c = i * 64 + 32;
      x.fillStyle = "#6d7074"; // 암키와 끝 (처진 골)
      x.beginPath();
      x.ellipse(c + 32, 8, 24, 26, 0, 0, Math.PI);
      x.ellipse(c + 32, 4, 24, 20, 0, Math.PI, 0, true);
      x.fill();
      x.beginPath();
      x.ellipse(c - 32, 8, 24, 26, 0, 0, Math.PI);
      x.ellipse(c - 32, 4, 24, 20, 0, Math.PI, 0, true);
      x.fill();
      x.fillStyle = "#4a4c50";
      x.beginPath();
      x.arc(c, 17, 17, 0, 7);
      x.fill();
      x.fillStyle = "#e9e5da"; // 와구토
      x.beginPath();
      x.arc(c, 18, 12, 0, 7);
      x.fill();
    }
    x.fillStyle = "#3f2a1f";
    x.fillRect(0, 40, 512, 8);
    x.fillStyle = "#231813";
    x.fillRect(0, 48, 512, 16);
    for (let i = 0; i < 8; i++) {
      x.fillStyle = "#7d563a";
      x.beginPath();
      x.arc(i * 64 + 32, 56, 11, 0, 7);
      x.fill();
    }
  });
}

const soffitTex = () =>
  canvasTex(256, 64, (x) => {
    x.fillStyle = "#3a281e";
    x.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 8; i++) {
      const g = x.createLinearGradient(i * 32 + 6, 0, i * 32 + 26, 0);
      g.addColorStop(0, "#4a3022");
      g.addColorStop(0.5, "#8a6040");
      g.addColorStop(1, "#4a3022");
      x.fillStyle = g;
      x.fillRect(i * 32 + 6, 0, 20, 64);
    }
  });

/** 마루: 적새를 켜켜이 쌓고 사이에 흰 줄 */
const ridgeTex = () =>
  canvasTex(128, 64, (x) => {
    x.fillStyle = "#a3a29c";
    x.fillRect(0, 0, 128, 64);
    for (let j = 0; j < 4; j++) {
      x.fillStyle = j === 0 ? "#54575c" : "#6b6e73";
      x.fillRect(0, j * 16, 128, 13);
      x.fillStyle = "#44474b";
      for (let i = 0; i < 4; i++) x.fillRect(i * 32 + (j % 2) * 16, j * 16, 2, 12);
    }
  });

/** 장대석: 3.2m × 네 켜 */
function stoneTex() {
  const r = seeded(21);
  return canvasTex(512, 256, (x) => {
    x.fillStyle = "#8f877a";
    x.fillRect(0, 0, 512, 256);
    for (let j = 0; j < 4; j++) {
      let a = j % 2 ? -70 : 0;
      while (a < 512) {
        const w = 120 + r() * 90;
        const l = 176 + r() * 30;
        x.fillStyle = `rgb(${l + 6},${l},${l - 14})`;
        x.fillRect(a + 1.5, j * 64 + 1.5, w - 3, 61);
        x.fillStyle = "rgba(255,255,255,0.14)";
        x.fillRect(a + 1.5, j * 64 + 1.5, w - 3, 3);
        x.fillStyle = "rgba(80,70,55,0.12)";
        for (let k = 0; k < 8; k++) x.fillRect(a + r() * w, j * 64 + r() * 60, 2 + r() * 14, 2 + r() * 4);
        a += w;
      }
    }
  });
}

const speckle = (base: string, dark: string, light: string, seed: number, n = 900) =>
  canvasTex(256, 256, (x) => {
    const r = seeded(seed);
    x.fillStyle = base;
    x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < n; i++) {
      x.fillStyle = r() < 0.5 ? dark : light;
      x.globalAlpha = 0.1 + r() * 0.22;
      const s = 1 + r() * 3;
      x.fillRect(r() * 256, r() * 256, s, s);
    }
    for (let i = 0; i < 14; i++) {
      x.globalAlpha = 0.05;
      x.fillStyle = r() < 0.5 ? dark : light;
      x.beginPath();
      x.ellipse(r() * 256, r() * 256, 20 + r() * 40, 12 + r() * 24, r() * 3, 0, 7);
      x.fill();
    }
    x.globalAlpha = 1;
  });

/** 뇌문(ㄹ자로 이어지는 띠) */
function fret(x: Ctx, y: number, h: number, n: number, w: number) {
  const s = w / n;
  x.beginPath();
  for (let i = 0; i < n; i++) {
    const a = i * s;
    x.moveTo(a, y + h * 0.88);
    x.lineTo(a + s * 0.1, y + h * 0.88);
    x.lineTo(a + s * 0.1, y + h * 0.12);
    x.lineTo(a + s * 0.86, y + h * 0.12);
    x.lineTo(a + s * 0.86, y + h * 0.64);
    x.lineTo(a + s * 0.42, y + h * 0.64);
    x.lineTo(a + s * 0.42, y + h * 0.38);
    x.moveTo(a + s * 0.3, y + h * 0.88);
    x.lineTo(a + s, y + h * 0.88);
  }
  x.stroke();
}

/** 담 네 줄 (줄마다 1024×256, 가로로 이어짐) */
function wallTex() {
  return canvasTex(1024, 1024, (x) => {
    const p = DAY;
    // 0 사괴석 + 전벽돌 (2.4m × 담 높이)
    let r = seeded(31);
    bricks(x, p, 0, 0, 1024, 76, 114, 12.7, r);
    bricks(x, p, 0, 76, 1024, 180, 93, 25.7, r, ["#aaa59b", "#b9b4a8", "#a09b92", "#c1bbae", "#b0a99d"]);
    // 1 붉은 꽃담 (3.2m): 위아래 뇌문 띠, 가운데 무늬 판 넷
    r = seeded(33);
    x.save();
    x.translate(0, 256);
    x.fillStyle = "#b4563a";
    x.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 900; i++) {
      x.fillStyle = r() < 0.5 ? "rgba(120,45,28,0.18)" : "rgba(214,120,88,0.18)";
      x.fillRect(r() * 1024, r() * 256, 10 + r() * 26, 5 + r() * 4);
    }
    x.fillStyle = "#cbb89c";
    x.fillRect(0, 0, 1024, 14);
    x.strokeStyle = "#ece4d4";
    x.lineWidth = 5;
    fret(x, 18, 36, 16, 1024);
    fret(x, 196, 36, 16, 1024);
    x.lineWidth = 4;
    for (const y of [16, 58, 192, 236]) {
      x.beginPath();
      x.moveTo(0, y);
      x.lineTo(1024, y);
      x.stroke();
    }
    const y0 = 64, H = 122;
    const clip = (a: number, w: number, f: () => void) => {
      x.save();
      x.beginPath();
      x.rect(a, y0, w, H);
      x.clip();
      x.translate(a, y0);
      f();
      x.restore();
    };
    // 거북등
    clip(4, 246, () => {
      x.lineWidth = 5;
      const R = 27;
      for (let i = -1; i < 7; i++)
        for (let j = -1; j < 4; j++) {
          const cx = i * R * 1.5, cy = j * R * 1.732 + (i & 1 ? R * 0.866 : 0);
          for (const q of [R, R * 0.45]) {
            x.beginPath();
            for (let k = 0; k <= 6; k++) x.lineTo(cx + q * Math.cos((k * Math.PI) / 3), cy + q * Math.sin((k * Math.PI) / 3));
            x.stroke();
          }
        }
    });
    // 바구니 짜임
    clip(516, 246, () => {
      x.lineWidth = 5;
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 5; j++) {
          const a = i * 30, b = j * 30;
          x.beginPath();
          for (const q of [7, 22]) {
            if ((i + j) % 2) {
              x.moveTo(a + q, b - 6);
              x.lineTo(a + q, b + 36);
            } else {
              x.moveTo(a - 6, b + q);
              x.lineTo(a + 36, b + q);
            }
          }
          x.stroke();
        }
    });
    // 겹네모 판 둘 (실제로는 전서체 글자판 — 글자는 옮기지 않고 자리만)
    for (const a of [262, 774])
      clip(a, 242, () => {
        x.fillStyle = "#ece4d4";
        for (const cx of [62, 182]) {
          x.beginPath();
          x.roundRect(cx - 42, 8, 84, H - 16, 14);
          x.fill();
        }
        x.strokeStyle = "#b4563a";
        x.lineWidth = 6;
        for (const cx of [62, 182]) {
          x.strokeRect(cx - 28, 22, 56, H - 44);
          x.strokeRect(cx - 14, 38, 28, H - 76);
          x.beginPath();
          x.moveTo(cx, 22);
          x.lineTo(cx, H - 22);
          x.moveTo(cx - 28, H / 2);
          x.lineTo(cx + 28, H / 2);
          x.stroke();
        }
        x.strokeStyle = "#ece4d4";
      });
    x.fillStyle = "#b9b2a5";
    x.fillRect(0, 238, 1024, 18);
    x.restore();
    // 2 화강석 옹벽 (3.2m × 3.6m)
    r = seeded(35);
    x.save();
    x.translate(0, 512);
    x.beginPath();
    x.rect(0, 0, 1024, 256);
    x.clip();
    x.fillStyle = "#8d877b";
    x.fillRect(0, 0, 1024, 256);
    for (let j = 0; j < 8; j++) {
      let a = 0;
      while (a < 1024) {
        const w = Math.min(1024 - a, 130 + r() * 120);
        const l = 158 + r() * 34;
        x.fillStyle = `rgb(${l + 4},${l},${l - 10})`;
        x.fillRect(a + 2, j * 32 + 1.5, w - 4, 29);
        a += w;
      }
    }
    x.restore();
    // 3 회벽
    x.fillStyle = "#e9e2d4";
    x.fillRect(0, 768, 1024, 190);
    sagoe(x, p, 0, 958, 1024, 66, 33, seeded(37));
  });
}

const limeTex = () =>
  canvasTex(256, 256, (x) => {
    const r = seeded(41);
    x.fillStyle = "#a99f8d";
    x.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 4; j++)
      for (let i = -1; i < 3; i++) {
        const l = 204 + r() * 16;
        x.fillStyle = `rgb(${l + 3},${l - 3},${l - 17})`;
        x.fillRect(i * 128 + (j % 2) * 64 + 0.7, j * 64 + 0.7, 126.6, 62.6);
        x.fillStyle = "rgba(255,255,255,0.18)";
        x.fillRect(i * 128 + (j % 2) * 64 + 0.7, j * 64 + 0.7, 126.6, 2);
      }
  });

const slateTex = () =>
  canvasTex(256, 256, (x) => {
    const r = seeded(43);
    x.fillStyle = "#4c5352";
    x.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 12; j++)
      for (let i = -1; i < 9; i++) {
        const l = 88 + r() * 22;
        x.fillStyle = `rgb(${l},${l + 5},${l + 3})`;
        x.fillRect(i * 32 + (j % 2) * 16 + 0.8, j * 21.33 + 0.8, 30.4, 19.7);
      }
  });

const metalTex = () =>
  canvasTex(128, 32, (x) => {
    x.fillStyle = "#a9b0b2";
    x.fillRect(0, 0, 128, 32);
    x.fillStyle = "#8b9396";
    for (let i = 0; i < 4; i++) x.fillRect(i * 32, 0, 3, 32);
    x.fillStyle = "#c6cccd";
    for (let i = 0; i < 4; i++) x.fillRect(i * 32 + 3, 0, 2, 32);
  });

const woodTex = () =>
  canvasTex(64, 128, (x) => {
    const r = seeded(47);
    x.fillStyle = "#432d21";
    x.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 40; i++) {
      x.fillStyle = r() < 0.5 ? "rgba(30,16,10,0.22)" : "rgba(150,104,74,0.18)";
      x.fillRect(r() * 64, 0, 1 + r() * 3, 128);
    }
  });

/**
 * 기와골 굴곡 셰이더: UV(2.4m에 수키와 8줄·단 8개)만으로 법선을 휘고 골 그늘을 넣음 — 면을 더 쪼개지 않고 그림 한 장 값.
 * 골 하나가 두 화소보다 작아지면(먼 화면) 0으로 사라짐
 */
export function reliefTile(m: THREE.MeshStandardMaterial, depth = 0.2) {
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        float hkFade(vec2 q){ vec2 w = fwidth(q); return 1.0 - smoothstep(0.18, 0.5, max(w.x, w.y)); }`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec2 hkQ = vMapUv * 8.0;
        float hkF = hkFade(hkQ);
        float hkA = abs(fract(hkQ.x) - 0.5);
        // 수키와 밑동 그늘 + 단마다 겹친 자국
        diffuseColor.rgb *= 1.0 - hkF * (0.5 * smoothstep(0.09, 0.0, abs(hkA - 0.27)) + 0.16 * smoothstep(0.1, 0.0, fract(hkQ.y)));`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          float a = fract(hkQ.x) - 0.5;
          // 수키와(가운데 볼록) · 암키와(옆 오목) 단면의 기울기 dH/dq
          float s = abs(a) < 0.26 ? -a / max(0.12, sqrt(max(0.0, 0.0676 - a * a))) * 0.5 : (a > 0.0 ? 1.0 : -1.0) * (abs(a) - 0.5) * -1.6;
          vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
          vec2 dq = vec2(dFdx(hkQ.x), dFdy(hkQ.x));
          vec3 r1 = cross(py, normal), r2 = cross(normal, px);
          float det = dot(px, r1) * faceDirection;
          vec3 g = sign(det) * (dq.x * r1 + dq.y * r2) * s * ${depth.toFixed(3)} * hkF;
          normal = normalize(abs(det) * normal - g);
        }`,
      );
  };
  m.customProgramCacheKey = () => "hkTile" + depth;
  return m;
}

/** 한옥 재질 한 벌. onMap = 지도용: 지도 조명은 디오라마 창보다 밝아 돌·모래·나무가 바래 보여 한 톤 낮춤 */
export function hanokMaterials(night: boolean, onMap = false): Record<string, THREE.Material> {
  const tone = (c: string) => (onMap ? c : "#ffffff");
  const M = (map: THREE.Texture, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color: "#ffffff", map, roughness: 0.9, ...extra });
  const lit = night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: panelAtlas(GLOW, 512), emissiveIntensity: 0.85 } : {};
  return {
    GB_hTile: reliefTile(M(tileTex(), { roughness: 0.75 })),
    GB_hEave: M(eaveTex()),
    GB_hSoffit: M(soffitTex()),
    GB_hRidge: M(ridgeTex(), { roughness: 0.85 }),
    GB_hWood: M(woodTex(), { roughness: 0.75, color: tone("#d8ccc2") }),
    GB_hPanel: M(panelAtlas(DAY, 1024), lit),
    GB_hStone: M(stoneTex(), { roughness: 0.95, color: tone("#d9d2c5") }),
    GB_hTop: M(speckle("#cfc3ad", "#a4967c", "#e6dcc8", 51), { roughness: 1, color: tone("#e4dccd") }),
    GB_hWall: M(wallTex(), { roughness: 0.95, color: tone("#e2dbd0") }),
    GB_hMetal: M(metalTex(), { roughness: 0.5, metalness: 0.35 }),
    GB_hSand: M(speckle("#d8c7aa", "#b39c78", "#eee0c8", 53, 1400), { roughness: 1, color: tone("#e8dfcd") }),
    GB_hLime: M(limeTex(), { roughness: 0.92, color: tone("#dad3c5") }),
    GB_hSlate: M(slateTex(), { roughness: 0.6, metalness: 0.15 }),
    GB_hSlope: M(speckle("#a8a673", "#858a55", "#c9bd94", 57, 1600), { roughness: 1 }),
    GB_hPine: new THREE.MeshStandardMaterial({ color: "#4c6f43", roughness: 0.95, flatShading: true }),
    GB_hTrim: new THREE.MeshStandardMaterial({ color: "#5b5755", roughness: 0.6, metalness: 0.2 }),
  };
}
