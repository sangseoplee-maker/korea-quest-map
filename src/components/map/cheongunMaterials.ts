/**
 * 새로 지은 밝은 나무 한옥 + 전벽돌 건물의 재질 (청운문학도서관) — scripts/blender/cheongun_library.py 가 붙인 이름 CW_* 를 여기서 입힘.
 * 무늬는 모두 캔버스에 직접 그림(사진을 재질로 쓰지 않음). 무늬 좌표는 대부분 미터 단위라 다른 모형에도 그대로 쓸 수 있음.
 */
import * as THREE from "three";
import { patched, rockMaterial, waterMaterial } from "./dioramaLook";
import { canvasTex, nightSky, skyTex } from "./glbModel";

export type Ctx = CanvasRenderingContext2D;
export const rand = (s: number) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
export const mixHex = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

/** 나뭇결: 가로(u)가 결 방향 */
export function grainTex(base: string, dark: string, light: string, o: { seed: number; lines?: number; knots?: number; plank?: number; gray?: number }) {
  return canvasTex(512, 256, (x) => {
    const r = rand(o.seed), W = 512, H = 256;
    x.fillStyle = base;
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) {
      x.globalAlpha = 0.1 + r() * 0.12;
      x.fillStyle = r() < 0.5 ? dark : light;
      const y = r() * H, h = 6 + r() * 26;
      for (const d of [-H, 0, H]) x.fillRect(0, y + d, W, h);
    }
    const n = o.lines ?? 120;
    for (let i = 0; i < n; i++) {
      const y = r() * H, a = 1 + r() * 3.2, p = r() * 6.28, k = 1 + Math.floor(r() * 2);
      x.globalAlpha = 0.08 + r() * 0.26;
      x.strokeStyle = r() < 0.72 ? dark : light;
      x.lineWidth = 0.5 + r() * 1.3;
      for (const d of [-H, 0, H]) {
        x.beginPath();
        for (let s = 0; s <= 32; s++) {
          const u = s / 32, yy = y + d + a * Math.sin(u * 6.2832 * k + p) + 0.6 * Math.sin(u * 6.2832 * 3 + p * 2);
          x[s ? "lineTo" : "moveTo"](u * W, yy);
        }
        x.stroke();
      }
    }
    for (let i = 0; i < (o.knots ?? 3); i++) {
      const kx = 40 + r() * (W - 80), ky = 20 + r() * (H - 40);
      for (let q = 5; q > 0; q--) {
        x.globalAlpha = 0.22;
        x.strokeStyle = dark;
        x.lineWidth = 1.1;
        x.beginPath();
        x.ellipse(kx, ky, q * 3.4, q * 1.5, 0, 0, 6.3);
        x.stroke();
      }
    }
    if (o.plank) {
      x.globalAlpha = 0.75;
      x.fillStyle = mixHex(dark, "#000000", 0.45);
      for (let i = 0; i < o.plank; i++) x.fillRect(0, (H * i) / o.plank, W, 1.6);
    }
    x.globalAlpha = 1;
  });
}

/** 전벽돌: 검은 회색 + 흰 줄눈 (8장 × 10켜 = 1.76 × 0.68m) */
export function brickCourse(x: Ctx, x0: number, y0: number, w: number, h: number, cols: number, rows: number, r: () => number, tones: string[], joint: string, jw = 3) {
  x.fillStyle = joint;
  x.fillRect(x0, y0, w, h);
  const bw = w / cols, bh = h / rows;
  x.save();
  x.beginPath();
  x.rect(x0, y0, w, h);
  x.clip();
  for (let j = 0; j < rows; j++) {
    const first: string[] = [];
    for (let i = 0; i <= cols; i++) {
      const c = i < cols ? (first[i] = tones[Math.floor(r() * tones.length)]) : first[0];
      x.fillStyle = c;
      const bx = x0 + i * bw - (j % 2 ? bw / 2 : 0);
      x.fillRect(bx + jw / 2, y0 + j * bh + jw / 2, bw - jw, bh - jw);
      x.globalAlpha = 0.18;
      x.fillStyle = "#ffffff";
      x.fillRect(bx + jw / 2, y0 + j * bh + jw / 2, bw - jw, 1.5);
      x.globalAlpha = 0.25;
      x.fillStyle = "#000000";
      x.fillRect(bx + jw / 2, y0 + (j + 1) * bh - jw / 2 - 2, bw - jw, 2);
      x.globalAlpha = 1;
    }
  }
  x.restore();
}
const DARK = ["#3b3d42", "#44464b", "#33353a", "#4c4e52", "#3f4146", "#515256", "#393a3e"];

/** 화강석: 자잘한 알갱이 */
export function graniteTex(base: string, seed: number, seams?: [number, number]) {
  return canvasTex(256, 256, (x) => {
    const r = rand(seed);
    x.fillStyle = base;
    x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) {
      x.globalAlpha = 0.1 + r() * 0.24;
      x.fillStyle = r() < 0.5 ? "#4b4a48" : "#ffffff";
      x.fillRect(r() * 256, r() * 256, 1 + r() * 1.6, 1 + r() * 1.6);
    }
    for (let i = 0; i < 14; i++) {
      x.globalAlpha = 0.05;
      x.fillStyle = r() < 0.5 ? "#6d5f4a" : "#ffffff";
      x.beginPath();
      x.ellipse(r() * 256, r() * 256, 20 + r() * 50, 12 + r() * 30, r() * 3, 0, 6.3);
      x.fill();
    }
    x.globalAlpha = 0.6;
    x.fillStyle = "#6a6862";
    if (seams) {
      for (let i = 0; i < seams[0]; i++) x.fillRect((256 * i) / seams[0], 0, 1.6, 256);
      for (let j = 0; j < seams[1]; j++) x.fillRect(0, (256 * j) / seams[1], 256, 1.6);
    }
    x.globalAlpha = 1;
  });
}

/** 허튼층 돌담: 크고 작은 막돌 + 어두운 틈 */
export function rubbleTex(seed: number) {
  return canvasTex(512, 512, (x) => {
    const r = rand(seed), S = 512;
    x.fillStyle = "#4c4941";
    x.fillRect(0, 0, S, S);
    const tones = ["#8d897e", "#9b968a", "#7c786e", "#a7a194", "#8a8172", "#958d7c", "#73716a"];
    let y = 0, row = 0;
    const rows = [54, 70, 46, 62, 76, 50, 66, 88];
    for (const h of rows) {
      const n = 5 + (row % 3), cuts = Array.from({ length: n }, (_, i) => (i + (r() - 0.5) * 0.5) / n + (row % 2) * 0.07);
      for (let i = 0; i < n; i++) {
        const a = cuts[i] * S, b = (i + 1 < n ? cuts[i + 1] : cuts[0] + 1) * S, c = tones[Math.floor(r() * tones.length)], j = () => (r() - 0.5) * 9;
        const q = [[a + 3 + j() * 0.3, y + 4 + j() * 0.4], [(a + b) / 2, y + 2 + j() * 0.5], [b - 3 + j() * 0.3, y + 4 + j() * 0.4], [b - 2, y + h / 2], [b - 4 + j() * 0.3, y + h - 3 + j() * 0.3], [(a + b) / 2, y + h - 2 + j() * 0.3], [a + 4 + j() * 0.3, y + h - 3 + j() * 0.3], [a + 2, y + h / 2]];
        for (const d of [-S, 0, S]) {
          x.fillStyle = c;
          x.beginPath();
          q.forEach(([px, py], k) => x[k ? "lineTo" : "moveTo"](px + d, py));
          x.closePath();
          x.fill();
          x.globalAlpha = 0.22;
          x.fillStyle = "#ffffff";
          x.fillRect(a + 6 + d, y + 5, b - a - 14, 3);
          x.fillStyle = "#000000";
          x.fillRect(a + 6 + d, y + h - 8, b - a - 14, 4);
          x.globalAlpha = 1;
        }
      }
      y += h;
      row++;
    }
    for (let i = 0; i < 3800; i++) {
      x.globalAlpha = 0.08 + r() * 0.16;
      x.fillStyle = r() < 0.55 ? "#2f2d28" : "#efe9da";
      x.fillRect(r() * S, r() * S, 1 + r() * 2.4, 1 + r() * 2);
    }
    x.globalAlpha = 1;
  });
}

/** 꽃담 (4.6 × 1.15m, 위 = 담 꼭대기): 전벽돌 + 흰 띠 안에 꽃·매화·격자 무늬판 */
function flowerTex() {
  return canvasTex(2048, 512, (x) => {
    const r = rand(77), W = 2048, H = 512, px = W / 4.6;
    brickCourse(x, 0, 0, W, H, 21, 17, r, ["#5b6470", "#4d5561", "#66707b", "#535b66", "#6d7580"], "#e4e1d8", 4);
    const flower = (cx: number, cy: number, s: number, c: string, m: string) => {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 6.283 - 1.57;
        x.fillStyle = c;
        x.beginPath();
        x.arc(cx + Math.cos(a) * s * 0.55, cy + Math.sin(a) * s * 0.55, s * 0.46, 0, 6.3);
        x.fill();
      }
      x.fillStyle = m;
      x.beginPath();
      x.arc(cx, cy, s * 0.3, 0, 6.3);
      x.fill();
    };
    // 흰 회벽 무늬판: 넓은 것(줄 무늬) · 좁은 것(꽃가지) · 작은 것
    const y0 = 0.3 * px, h = 0.4 * px;
    const board = (a: number, w: number, k: number) => {
      const bx = a * px, bw = w * px;
      x.fillStyle = "#d9d3c4";
      x.fillRect(bx, y0, bw, h);
      x.fillStyle = "#f2eee3";
      x.fillRect(bx + 5, y0 + 5, bw - 10, h - 10);
      const cy = y0 + h / 2;
      if (k === 0) {
        x.strokeStyle = "#4a4f58";
        x.lineWidth = 7;
        for (let i = 0; i < 3; i++) {
          const cx = bx + bw * (0.36 + i * 0.14);
          x.beginPath();
          x.moveTo(cx - 22, cy + 30);
          x.lineTo(cx - 22, cy - 26);
          x.lineTo(cx + 18, cy - 26);
          x.lineTo(cx + 18, cy + 8);
          x.lineTo(cx - 4, cy + 8);
          x.stroke();
        }
        for (const u of [0.1, 0.22, 0.78, 0.9]) flower(bx + bw * u, cy, 26, u < 0.15 || u > 0.85 ? "#6b7683" : "#4f5a66", "#e9e4d6");
      } else if (k === 1) {
        x.strokeStyle = "#5a4636";
        x.lineWidth = 6;
        x.beginPath();
        x.moveTo(bx + bw * 0.24, y0 + h - 14);
        x.quadraticCurveTo(bx + bw * 0.4, cy, bx + bw * 0.72, y0 + 26);
        x.moveTo(bx + bw * 0.42, cy + 6);
        x.quadraticCurveTo(bx + bw * 0.6, cy + 20, bx + bw * 0.82, cy + 14);
        x.stroke();
        for (const [u, v, s] of [[0.36, 0.34, 20], [0.68, 0.24, 22], [0.8, 0.56, 18], [0.5, 0.62, 17], [0.26, 0.6, 15]]) flower(bx + bw * u, y0 + h * v, s, "#c2503f", "#f0c95a");
        for (const [u, v] of [[0.55, 0.42], [0.3, 0.76], [0.7, 0.74]]) {
          x.fillStyle = "#54734c";
          x.beginPath();
          x.ellipse(bx + bw * u, y0 + h * v, 16, 7, 0.6, 0, 6.3);
          x.fill();
        }
      } else flower(bx + bw * 0.5, cy, 30, "#6b7683", "#e9e4d6");
    };
    board(0.25, 1.55, 0);
    board(2.12, 0.44, 1);
    board(2.92, 0.62, 2);
    board(3.9, 0.44, 1);
  });
}

/** 합각벽: 전벽돌 바탕에 회문 무늬 + 가운데 살창 (u 0.5 = 가운데, v 0~1 = 밑~꼭대기) */
function gableTex() {
  return canvasTex(1024, 512, (x) => {
    const r = rand(31);
    brickCourse(x, 0, 0, 1024, 512, 14, 15, r, ["#7b5a4c", "#86654f", "#71513f", "#8f6d59", "#7f604f"], "#ece5d6", 5);
    // 흰 회문 띠 두 줄
    x.strokeStyle = "#efe9dc";
    x.lineWidth = 9;
    for (const y of [438, 356]) {
      x.beginPath();
      for (let i = -1; i < 19; i++) {
        const a = i * 58 + (y < 400 ? 29 : 0);
        x.moveTo(a, y + 26);
        x.lineTo(a, y - 24);
        x.lineTo(a + 42, y - 24);
        x.lineTo(a + 42, y + 8);
        x.lineTo(a + 18, y + 8);
      }
      x.stroke();
    }
    x.fillStyle = "#efe9dc";
    x.fillRect(0, 474, 1024, 8);
    x.fillRect(0, 396, 1024, 8);
    x.fillRect(0, 316, 1024, 8);
    // 살창
    x.fillStyle = "#8a5a33";
    x.fillRect(430, 150, 164, 150);
    x.fillStyle = "#1b1613";
    x.fillRect(442, 162, 140, 126);
    x.fillStyle = "#a36c3f";
    for (let i = 1; i < 9; i++) x.fillRect(442 + i * 15.6 - 3, 162, 6, 126);
    for (const y of [196, 250]) x.fillRect(442, y, 140, 5);
  });
}

/** 막새·망와 무늬: 연꽃 둘레에 구슬띠 */
export function makTex() {
  return canvasTex(256, 256, (x) => {
    x.fillStyle = "#94918b";
    x.fillRect(0, 0, 256, 256);
    x.translate(128, 128);
    const ring = (r0: number, w: number, c: string) => {
      x.strokeStyle = c;
      x.lineWidth = w;
      x.beginPath();
      x.arc(0, 0, r0, 0, 6.3);
      x.stroke();
    };
    ring(118, 12, "#aaa69e");
    ring(106, 5, "#4b4a48");
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 6.283;
      x.fillStyle = "#b4b0a7";
      x.beginPath();
      x.arc(Math.cos(a) * 92, Math.sin(a) * 92, 7, 0, 6.3);
      x.fill();
    }
    ring(78, 4, "#4b4a48");
    for (let i = 0; i < 8; i++) {
      x.save();
      x.rotate((i / 8) * 6.283);
      x.fillStyle = "#bab5ab";
      x.beginPath();
      x.ellipse(0, -46, 17, 28, 0, 0, 6.3);
      x.fill();
      x.strokeStyle = "#4e4d4a";
      x.lineWidth = 3;
      x.stroke();
      x.beginPath();
      x.moveTo(0, -30);
      x.lineTo(0, -66);
      x.stroke();
      x.restore();
    }
    x.fillStyle = "#c2bdb3";
    x.beginPath();
    x.arc(0, 0, 18, 0, 6.3);
    x.fill();
    ring(18, 3, "#4b4a48");
  });
}

/** 현판·이름판 (위 반 = 처마 밑 현판, 아래 반 = 전벽돌 벽의 이름판) */
function signTex() {
  return canvasTex(1024, 1024, (x) => {
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = "#efe7d3";
    x.fillRect(0, 0, 1024, 512);
    x.strokeStyle = "#7a5232";
    x.lineWidth = 26;
    x.strokeRect(13, 13, 998, 486);
    x.fillStyle = "#26201b";
    x.font = "700 150px 'Nanum Myeongjo', 'Noto Serif KR', 'Apple Myungjo', serif";
    x.save();
    x.translate(512, 262);
    x.scale(1, 1.9);
    x.fillText("청운문학도서관", 0, 0, 900);
    x.restore();
    x.fillStyle = "#2b3038";
    x.fillRect(0, 512, 1024, 512);
    x.fillStyle = "#f2f1ec";
    x.font = "700 128px 'Noto Sans KR', 'Apple SD Gothic Neo', sans-serif";
    x.save();
    x.translate(512, 740);
    x.scale(1, 1.15);
    x.fillText("청운문학도서관", 0, 0, 860);
    x.restore();
    x.font = "500 54px 'Noto Sans KR', sans-serif";
    x.fillStyle = "#b9bfc7";
    x.fillText("CHEONGUN LITERATURE LIBRARY", 512, 872, 860);
  });
}

/** 책꽂이 (한 칸 3.3m 너비 × 2.6m 높이가 그림 한 장) */
function bookTex() {
  return canvasTex(1024, 512, (x) => {
    const r = rand(9);
    x.fillStyle = "#b98a56";
    x.fillRect(0, 0, 1024, 512);
    const c = ["#8c3b34", "#2f4c68", "#d8cdb8", "#5b7358", "#c98f3b", "#39393d", "#e6e2d8", "#7a5a7c", "#3e7c86", "#b8553f", "#efe9dd", "#4a5a78"];
    for (let s = 0; s < 6; s++) {
      const y = 14 + s * 83;
      for (let q = 0; q < 6; q++) {
        const a = 10 + q * 170;
        x.fillStyle = "#4a3422";
        x.fillRect(a, y, 158, 72);
        if (s === 5 && q % 2) {
          x.fillStyle = "#5f7f55";
          x.fillRect(a, y, 158, 72);
          continue;
        }
        let px = a + 2;
        while (px < a + 150) {
          const w = 4 + r() * 9, h = 44 + r() * 24;
          if (r() < 0.06) {
            px += 14;
            continue;
          }
          x.fillStyle = c[Math.floor(r() * c.length)];
          x.fillRect(px, y + 72 - h, w - 1, h);
          x.globalAlpha = 0.35;
          x.fillStyle = "#ffffff";
          x.fillRect(px + 1, y + 72 - h * 0.72, w - 3, 5);
          x.globalAlpha = 1;
          px += w;
        }
      }
    }
  });
}

const NS = `float h2(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`;
const T = { value: 0 };
const now = () => {
  T.value = (performance.now() / 1000) % 3600;
};
/** 바위 계단을 타고 흐르는 얇은 물: u = 가로 m, v = 흘러내린 길이 m */
export function stepWater(night: boolean) {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uT: T, uL: { value: night ? 0.5 : 1 } },
    vertexShader: "varying vec2 vU; varying vec3 vN; void main(){ vU = uv; vN = normalize(normalMatrix * normal + vec3(0., 0., 1e-5)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 vU; varying vec3 vN; uniform float uT, uL; ${NS}
void main(){ float x = vU.x, y = -vU.y; float t = uT * 1.9;
  float s1 = n2(vec2(x * 9. + n2(vec2(x * 2., y * .6)) * 2., y * 1.6 + t)), s2 = n2(vec2(x * 26., y * 3.4 + t * 1.7)), s3 = n2(vec2(x * 3.1 + 7., y * .7 + t * .5));
  float a = s1 * .5 + s2 * .3 + s3 * .35;
  float edge = smoothstep(0., .22, x) * smoothstep(3., 2.78, x);
  float k = smoothstep(.36, .82, a) * edge;
  vec3 c = mix(vec3(.60, .72, .76), vec3(1.), smoothstep(.45, .85, a)) * uL;
  gl_FragColor = vec4(c, k * .88 + edge * .1);
#include <colorspace_fragment>
}`,
  });
  m.onBeforeRender = now;
  return m;
}

/** 재질 한 벌 */
export function cheongunMaterials(night: boolean, onMap = false): Record<string, THREE.Material> {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  const glow = (m: THREE.MeshStandardMaterial, c: string, k: number, map: THREE.Texture | null = m.map) => {
    if (night) {
      m.emissive.set(c);
      m.emissiveMap = map;
      m.emissiveIntensity = k;
    }
    return m;
  };
  const wood = grainTex("#a0683b", "#5e3619", "#c68f59", { seed: 5, lines: 150, knots: 4 }), old = grainTex("#8f6c4b", "#5b412c", "#b39270", { seed: 8, lines: 150 });
  const paper = canvasTex(128, 128, (x) => {
    const r = rand(3);
    x.fillStyle = "#f6f3ea";
    x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 260; i++) {
      x.globalAlpha = 0.06 + r() * 0.08;
      x.strokeStyle = r() < 0.5 ? "#c9bfa8" : "#ffffff";
      x.beginPath();
      const a = r() * 128, b = r() * 128;
      x.moveTo(a, b);
      x.quadraticCurveTo(a + r() * 16 - 8, b + r() * 16 - 8, a + r() * 26 - 13, b + r() * 26 - 13);
      x.stroke();
    }
    x.globalAlpha = 1;
  });
  const lat = canvasTex(256, 256, (x) => {
    x.fillStyle = "#cdb796";
    x.fillRect(0, 0, 256, 256);
    x.strokeStyle = "#7d4c2a";
    x.lineWidth = 10;
    for (let i = -12; i <= 12; i++) {
      x.beginPath();
      x.moveTo(i * 36.57, 0);
      x.lineTo(i * 36.57 + 256, 256);
      x.moveTo(i * 36.57, 256);
      x.lineTo(i * 36.57 + 256, 0);
      x.stroke();
    }
  });
  const glass = std({ color: night ? "#6a5638" : "#1d2629", roughness: 0.07, metalness: 0.15, envMap: night ? nightSky() : skyTex("#6f9cc4", "#e8eef0", "#5d6a5a"), envMapIntensity: night ? 0.35 : 0.75, transparent: true, opacity: onMap ? 0.9 : 0.62 });
  const wm = std({ map: wood, roughness: 0.62 });
  const M: Record<string, THREE.Material> = {
    CW_wood: glow(wm, "#ffc08a", 0.13),
    CW_woodOld: glow(std({ map: old, roughness: 0.78 }), "#ffc08a", 0.1),
    CW_soffit: glow(std({ map: grainTex("#b97a48", "#7a4622", "#d9a06a", { seed: 12, plank: 4 }), roughness: 0.7 }), "#ffb878", 0.26),
    CW_orange: glow(std({ map: grainTex("#c9803a", "#8d4b1c", "#eab06a", { seed: 21 }), roughness: 0.6 }), "#ffc08a", 0.16),
    CW_woodEnd: glow(std({
      map: canvasTex(128, 128, (x) => {
        x.fillStyle = "#c98d5c";
        x.fillRect(0, 0, 128, 128);
        x.strokeStyle = "#8a532d";
        for (let i = 1; i < 9; i++) {
          x.globalAlpha = 0.6;
          x.lineWidth = 1.5 + (i % 3);
          x.beginPath();
          x.ellipse(60, 66, i * 7.4, i * 7, 0.3, 0, 6.3);
          x.stroke();
        }
        x.globalAlpha = 1;
      }),
    }), "#ff9c50", 0.24),
    CW_paper: glow(std({ map: paper, roughness: 0.95 }), "#ffd199", 0.85),
    CW_plaster: glow(std({ color: "#f2ede1", roughness: 0.95 }), "#ffd9ac", 0.22, null),
    CW_lat: glow(std({ map: lat, roughness: 0.85 }), "#ffc98a", 0.75),
    CW_gable: std({ map: gableTex() }),
    CW_ridge: std({
      map: canvasTex(256, 128, (x) => {
        const r = rand(17);
        for (let i = 0; i < 16; i++) {
          x.fillStyle = mixHex("#5b5a57", "#8b867c", r());
          x.fillRect(i * 16, 0, 16, 128);
          x.fillStyle = "#33322f";
          x.fillRect(i * 16, 0, 1.2, 128);
        }
        for (let i = 0; i < 1200; i++) {
          x.globalAlpha = 0.14;
          x.fillStyle = r() < 0.5 ? "#2c2b29" : "#cfc9bb";
          x.fillRect(r() * 256, r() * 128, 2, 2);
        }
        x.globalAlpha = 1;
      }),
      roughness: 0.88,
    }),
    CW_mortar: std({ color: "#d9d2c2", roughness: 0.96 }),
    CW_mak: std({ map: makTex(), color: "#ffffff", roughness: 0.85, emissive: new THREE.Color("#2a2926") }),
    CW_tile: std({ color: "#ffffff", roughness: 0.82, side: THREE.DoubleSide }),
    CW_brick: std({ map: canvasTex(1024, 512, (x) => brickCourse(x, 0, 0, 1024, 512, 8, 10, rand(41), DARK, "#dcd9d0", 6)), roughness: 0.9 }),
    CW_soldier: std({
      map: canvasTex(512, 128, (x) => {
        const r = rand(43);
        x.fillStyle = "#dcd9d0";
        x.fillRect(0, 0, 512, 128);
        for (let i = 0; i < 10; i++) {
          x.fillStyle = DARK[Math.floor(r() * DARK.length)];
          x.fillRect(i * 51.2 + 3, 4, 45, 120);
        }
      }),
      roughness: 0.9,
    }),
    CW_flower: std({ map: flowerTex(), roughness: 0.9 }),
    CW_granite: std({ map: graniteTex("#c3beb4", 51), roughness: 0.9 }),
    CW_slab: std({ map: graniteTex("#aaa79e", 52, [1, 2]), roughness: 0.92 }),
    CW_sand: std({ map: graniteTex("#dcc4a4", 53), roughness: 1 }),
    CW_rub: std({ map: rubbleTex(61), roughness: 0.95 }),
    CW_rock: rockMaterial("#8f897c", { unit: 0.42, moss: 0.55, crack: 0.45 }),
    CW_glass: glow(glass, "#ffc98a", 0.6, null),
    CW_alu: std({ color: "#8b9196", roughness: 0.4, metalness: 0.6 }),
    CW_sign: glow(std({ map: signTex(), roughness: 0.7 }), "#ffffff", 0.35),
    CW_books: glow(std({ map: bookTex(), roughness: 0.9 }), "#ffdcb0", 0.75),
    CW_lamp: new THREE.MeshBasicMaterial({ color: night ? "#fff0d2" : "#fbf6ea" }),
    CW_floor: glow(std({ map: grainTex("#d6b173", "#b98d4e", "#e8cb95", { seed: 71, lines: 40, knots: 0, plank: 2 }), roughness: 0.42 }), "#ffcf95", 0.5),
    CW_carpet: std({ color: "#5a5c60", roughness: 0.95 }),
    CW_table: std({ map: grainTex("#4a261c", "#2a130d", "#71402f", { seed: 81 }), roughness: 0.4 }),
    CW_dark: std({ color: "#2a2725", roughness: 0.8 }),
    CW_water: waterMaterial(night, { deep: "#2c4a44", shallow: "#6f8f80", wave: 0.55 }),
    CW_fall: stepWater(night),
    CW_sedge: patched(std({ color: "#7f9c3d", roughness: 0.9, side: THREE.DoubleSide }), "cw-sedge", (s) => {
      s.vertexShader = "varying float vSg;\n" + s.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n  vSg = uv.y;");
      s.fragmentShader = "varying float vSg;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n  diffuseColor.rgb *= mix(0.45, 1.25, fract(vSg * 0.999 + 0.0005));");
    }),
  };
  // 지하 열람실 불빛: 낮에도 천장등이 켜져 있어 안이 들여다보임
  if (!night) for (const [k, v] of [["CW_books", 0.26], ["CW_carpet", 0.12]] as const) {
    const m = M[k] as THREE.MeshStandardMaterial;
    m.emissive.set("#fff1dc");
    if (k === "CW_carpet") m.emissive.set("#5a5c60");
    m.emissiveMap = m.map;
    m.emissiveIntensity = v;
  }
  return M;
}
