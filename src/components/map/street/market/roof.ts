/**
 * 시장 통로를 덮는 것: 비가림 지붕(둥근 아케이드·가운데 솟은 천창·납작 천장·오일장 큰 지붕·옆 차양), 바닥, 어귀 간판 문, 매달린 등·펼침막.
 * 자리는 통로를 따라 s, 옆으로 o(왼쪽 +), 높이 y.
 */
import * as THREE from "three";
import { hash } from "../field";
import { streetMaterial } from "../lit";
import { Bits, M, rgb, type V3 } from "./bits";
import { on, type Lane } from "./lanes";

/** 지붕이 시작되는 높이 (가게 위 벽이 여기까지) */
export const springOf = (l: Lane) => (l.m.low ? 3.9 : l.roof === "vault" ? 4.5 : l.roof === "clere" ? 4.5 : l.roof === "hall" ? 3.45 : l.roof === "shed" ? 4.6 : 0);

/** 통로 좌표 → 이 칸의 원점(ox, oy, oz) 기준 자리 */
export class Path {
  constructor(
    private l: Lane,
    private g: (s: number) => number,
  ) {}
  p(s: number, o: number, y: number): V3 {
    const [x, z, dx, dz] = this.dir(s);
    return [x + dz * o, this.g(s) + y, z - dx * o];
  }
  /** 꺾이는 곳에서는 앞뒤 방향의 가운데로 (지붕·바닥이 벌어지지 않게) */
  dir(s: number): [number, number, number, number] {
    const a = on(this.l, Math.max(0, s - 0.6)), b = on(this.l, Math.min(this.l.len, s + 0.6)), c = on(this.l, Math.max(0, Math.min(this.l.len, s)));
    const dx = a[2] + b[2], dz = a[3] + b[3], L = Math.hypot(dx, dz) || 1, k = Math.min(1.25, 2 / L);
    const ux = dx / L, uz = dz / L;
    // 끝을 넘어선 자리도 곧게
    const over = s < 0 ? s : s > this.l.len ? s - this.l.len : 0;
    void k;
    return [c[0] + ux * over, c[1] + uz * over, ux, uz];
  }
}
const seg = (a: number, b: number, step: number) => {
  const n = Math.max(1, Math.round((b - a) / step));
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
};
const inBreak = (l: Lane, a: number, b: number) => l.breaks.some(([p, q]) => b > p + 0.05 && a < q - 0.05);

/** s0~s1 토막의 지붕. bits는 원점 0 (통로 좌표를 바로 세계 좌표로) */
export function roof(l: Lane, P: Path, s0: number, s1: number, B: Bits) {
  const kind = l.roof, H = springOf(l), W = l.half + 0.04, rib = l.m.rib;
  const strip = (S: number[], pro: [number, number][], col: string | ((i: number) => string), m: number | ((i: number) => number), uvw = 1) => {
    for (let k = 0; k + 1 < S.length; k++)
      for (let i = 0; i + 1 < pro.length; i++) {
        if (inBreak(l, S[k], S[k + 1])) continue;
        const [o0, y0] = pro[i], [o1, y1] = pro[i + 1], w = Math.hypot(o1 - o0, y1 - y0);
        B.quad(P.p(S[k], o0, y0), P.p(S[k], o1, y1), P.p(S[k + 1], o1, y1), P.p(S[k + 1], o0, y0), typeof col === "string" ? col : col(i), typeof m === "number" ? m : m(i), [0, S[k] * uvw, w, S[k + 1] * uvw], true);
      }
  };
  const S = seg(s0, s1, 4);
  const at = (s: number, o: number, y: number) => P.p(s, o, y);
  const lamp = (s: number, o: number, y: number, len = 1.3) => {
    if (inBreak(l, s - 0.7, s + 0.7)) return;
    B.bar(at(s - len / 2, o, y), at(s + len / 2, o, y), 0.045, "#fff4e0", M.led);
  };
  const ribs = seg(s0, s1, 4).slice(0, -1);
  const K = (s: number, i: number) => hash(Math.floor(s * 7 + l.id * 131 + i * 17));
  if (kind === "vault") {
    const R = l.half * 0.52 + 0.5, N = 8, pro = Array.from({ length: N + 1 }, (_, i): [number, number] => [W * Math.cos((i / N) * Math.PI), H + R * Math.sin((i / N) * Math.PI)]);
    // 아래쪽은 강판, 위쪽은 비치는 판
    strip(S, pro, (i) => (i === 0 || i === N - 1 ? "#b9c0c4" : "#e6eae6"), (i) => (i === 0 || i === N - 1 ? M.panel : M.skylight));
    for (const s of ribs) {
      if (inBreak(l, s - 0.2, s + 0.2)) continue;
      for (let i = 0; i < N; i++) B.bar(at(s, pro[i][0] * 0.985, pro[i][1] - 0.05), at(s, pro[i + 1][0] * 0.985, pro[i + 1][1] - 0.05), 0.05, rib, M.paint);
      B.bar(at(s, -W, H + 0.02), at(s, W, H + 0.02), 0.03, rib, M.paint);
      B.bar(at(s, 0, H), at(s, 0, H + R - 0.05), 0.02, rib, M.paint);
      for (const o of [-1, 1]) B.bar(at(s, o * W * 0.5, H), at(s, o * W * 0.35, H + R * 0.9), 0.016, rib, M.paint);
    }
    for (const i of [2, 4, 6]) for (let k = 0; k + 1 < S.length; k++) if (!inBreak(l, S[k], S[k + 1])) B.bar(at(S[k], pro[i][0] * 0.99, pro[i][1] - 0.03), at(S[k + 1], pro[i][0] * 0.99, pro[i][1] - 0.03), 0.025, rib, M.paint);
  } else if (kind === "clere") {
    // 양옆 흰 판 천장 + 가운데 솟은 천창
    const c = 1.35, y1 = H + 0.55, y2 = y1 + 0.95;
    strip(S, [[W, H], [c, y1]], "#f0f0ea", M.panel);
    strip(S, [[-c, y1], [-W, H]], "#f0f0ea", M.panel);
    strip(S, [[c, y1], [c, y2]], "#dfe8ea", M.skylight);
    strip(S, [[-c, y2], [-c, y1]], "#dfe8ea", M.skylight);
    strip(S, [[c + 0.3, y2], [0, y2 + 0.45], [-c - 0.3, y2]], "#e8ece8", M.skylight);
    for (const s of ribs) {
      if (inBreak(l, s - 0.2, s + 0.2)) continue;
      B.bar(at(s, W, H - 0.06), at(s, c, y1 - 0.06), 0.06, rib, M.paint);
      B.bar(at(s, -W, H - 0.06), at(s, -c, y1 - 0.06), 0.06, rib, M.paint);
      for (const o of [-c, c]) B.bar(at(s, o, y1), at(s, o, y2), 0.04, rib, M.paint);
      B.bar(at(s, -c, y2), at(s, 0, y2 + 0.42), 0.035, rib, M.paint);
      B.bar(at(s, c, y2), at(s, 0, y2 + 0.42), 0.035, rib, M.paint);
      B.bar(at(s, -c, y1), at(s, c, y1), 0.035, rib, M.paint);
    }
    for (let k = 0; k + 1 < S.length; k++) if (!inBreak(l, S[k], S[k + 1])) for (const o of [-c, c]) B.bar(at(S[k], o, y1), at(S[k + 1], o, y1), 0.06, rib, M.paint);
  } else if (kind === "hall") {
    strip(S, [[W + (l.D ? 0 : 0.4), H], [0, H], [-W - (l.D ? 0 : 0.4), H]], "#dcdcd4", M.panel);
    for (const s of ribs) if (!inBreak(l, s - 0.2, s + 0.2)) {
      B.bar(at(s, -W, H - 0.1), at(s, W, H - 0.1), 0.09, "#c9cac4", M.paint);
      for (const o of [-1, 1]) B.bar(at(s + 1, o * 0.7, H - 0.16), at(s + 3, o * 0.7, H - 0.16), 0.08, "#b8bcc0", M.steel); // 배관
    }
    for (const s of seg(s0 + 2, s1 + 2, 4).slice(0, -1)) if (!inBreak(l, s - 0.8, s + 0.8)) {
      const w = 0.3;
      B.quad(at(s - 0.6, w, H - 0.02), at(s - 0.6, -w, H - 0.02), at(s + 0.6, -w, H - 0.02), at(s + 0.6, w, H - 0.02), "#fff8ea", M.led, [0, 0, 1, 1], true);
    }
  } else if (kind === "shed") {
    // 오일장: 옆 통로 지붕과 이어지는 큰 박공, 흰 트러스
    const y1 = H + l.half * 0.32, g = l.half;
    strip(S, [[g, H], [g * 0.42, H + (y1 - H) * 0.58]], "#d8dde0", M.panel);
    strip(S, [[g * 0.42, H + (y1 - H) * 0.58], [0, y1], [-g * 0.42, H + (y1 - H) * 0.58]], "#eaeeea", M.skylight);
    strip(S, [[-g * 0.42, H + (y1 - H) * 0.58], [-g, H]], "#d8dde0", M.panel);
    for (const s of seg(s0, s1, 7).slice(0, -1)) {
      if (inBreak(l, s - 0.2, s + 0.2)) continue;
      for (const f of [-1, 1]) {
        B.bar(at(s, f * g, 0), at(s, f * g, H), 0.075, rib, M.paint);
        B.bar(at(s, f * g, H - 0.05), at(s, 0, y1 - 0.08), 0.055, rib, M.paint);
        for (const u of [0.25, 0.5, 0.75]) B.bar(at(s, f * g * u, H - 0.45), at(s, f * g * (u - 0.12), H + (y1 - H) * (1 - u + 0.12) - 0.08), 0.022, rib, M.paint);
        B.bar(at(s, f * g, H - 1), at(s, f * g * 0.8, H - 0.45), 0.03, rib, M.paint);
      }
      B.bar(at(s, -g, H - 0.45), at(s, g, H - 0.45), 0.05, rib, M.paint);
    }
    for (let k = 0; k + 1 < S.length; k++) if (!inBreak(l, S[k], S[k + 1])) for (const o of [-g, -g * 0.42, 0, g * 0.42, g]) B.bar(at(S[k], o, H + (y1 - H) * (1 - Math.abs(o) / g) - 0.04), at(S[k + 1], o, H + (y1 - H) * (1 - Math.abs(o) / g) - 0.04), 0.03, rib, M.paint);
  } else if (kind === "wing") {
    // 옆 차양: 가운데는 하늘이 보임 (서귀포 올레시장)
    const w = Math.max(1, l.half - 1.5), y0 = 3.75, y1 = 4.75;
    for (const f of [1, -1]) {
      const pro: [number, number][] = f > 0 ? [[l.half + 0.1, y0], [l.half - w, y1]] : [[-l.half + w, y1], [-l.half - 0.1, y0]];
      strip(S, pro, "#eef0ea", M.skylight);
      for (const s of ribs) {
        if (inBreak(l, s - 0.2, s + 0.2)) continue;
        const o = f * (l.half - 0.05);
        B.bar(at(s, o, 0), at(s, o, y0 + 0.02), 0.07, rib, M.paint);
        B.bar(at(s, o, y0 - 0.04), at(s, f * (l.half - w), y1 - 0.06), 0.05, rib, M.paint);
        B.bar(at(s, o, y0 - 1), at(s, f * (l.half - w * 0.5), y0 + (y1 - y0) * 0.45), 0.035, rib, M.paint);
      }
      for (let k = 0; k + 1 < S.length; k++) if (!inBreak(l, S[k], S[k + 1])) B.bar(at(S[k], f * (l.half - w), y1), at(S[k + 1], f * (l.half - w), y1), 0.05, rib, M.paint);
    }
    for (const s of ribs) if (!inBreak(l, s, s + 3)) for (const f of [1, -1]) lamp(s + 2, f * (l.half - 0.9), y0 + 0.2);
  } else {
    // 지붕 없는 시장: 가로지르는 줄에 매단 깃발·전구
    for (const s of seg(s0 + 3, s1 + 3, 7).slice(0, -1)) {
      if (inBreak(l, s - 0.2, s + 0.2)) continue;
      const y = 4.6 + K(s, 1) * 0.8, a = at(s, l.half + 0.1, y), b = at(s + (K(s, 2) - 0.5) * 3, -l.half - 0.1, y + (K(s, 3) - 0.5) * 0.4), n = 10;
      B.wire(a, b, 0.35, 0.008);
      const flags = K(s, 4) < 0.55, C = ["#d8281c", "#e8c01c", "#2a8a4a", "#2a5aa8", "#f0ece0"];
      for (let i = 1; i < n; i++) {
        const t = i / n, x = a[0] + (b[0] - a[0]) * t, yy = a[1] + (b[1] - a[1]) * t - 0.35 * 4 * t * (1 - t), z = a[2] + (b[2] - a[2]) * t;
        if (flags) {
          const ux = (b[0] - a[0]) / (l.half * 2.1) / 6, uz = (b[2] - a[2]) / (l.half * 2.1) / 6;
          B.quad([x - ux * 0.8, yy - 0.3, z - uz * 0.8], [x + ux * 0.8, yy - 0.3, z + uz * 0.8], [x + ux, yy, z + uz], [x - ux, yy, z - uz], C[(i + Math.floor(s)) % 5], M.cloth, [0, 0, 1, 1], true);
        } else B.bulb(x, yy - 0.07, z, 0.05);
      }
    }
  }
  // 만국기: 둥근 지붕 시장 절반쯤
  if ((kind === "vault" || kind === "clere") && hash(l.m.id.length * 31 + l.m.id.charCodeAt(1)) < 0.62) {
    const F = [["#f4f2ec", "#c8281c"], ["#1f4a94", "#f4f2ec"], ["#c8281c", "#f0c020"], ["#1f7a45", "#f4f2ec"], ["#f0c020", "#1f4a94"], ["#f4f2ec", "#1f4a94"]];
    for (const s of seg(s0 + 2, s1 + 2, 5.5).slice(0, -1)) {
      if (inBreak(l, s - 0.2, s + 0.2)) continue;
      const a = at(s, l.half, H - 0.02), b = at(s, -l.half, H - 0.02), n = Math.round(l.half * 2 / 0.42);
      B.wire(a, b, 0.45, 0.006);
      for (let i = 1; i < n; i++) {
        const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] - 0.45 * 4 * t * (1 - t), z = a[2] + (b[2] - a[2]) * t, ux = ((b[0] - a[0]) / (l.half * 2)) * 0.15, uz = ((b[2] - a[2]) / (l.half * 2)) * 0.15, f = F[Math.floor(K(s, i) * 6)];
        for (const [v0, v1, c] of [[0, 0.075, f[1]], [0.075, 0.15, f[0]], [0.15, 0.22, f[hash(i + 3) < 0.5 ? 1 : 0]]] as const) B.quad([x - ux, y - v1, z - uz], [x + ux, y - v1, z + uz], [x + ux, y - v0, z + uz], [x - ux, y - v0, z - uz], c, M.cloth, [0, 0, 0.3, 0.1], true);
      }
    }
  }
  const covered = kind === "vault" || kind === "clere" || kind === "shed";
  if (covered) {
    const y = kind === "shed" ? H - 0.6 : H - 0.12, side = Math.min(l.half - 1.1, 2.6);
    for (const s of seg(s0 + 2, s1 + 2, 4).slice(0, -1)) {
      if (l.half > 2.6) for (const f of [1, -1]) lamp(s, f * (kind === "shed" ? 1.6 : side), y);
      else lamp(s, 0, y);
      // 선풍기·펼침막
      const r = K(s, 9);
      if (inBreak(l, s - 1, s + 1)) continue;
      if (r < 0.2 && kind !== "shed") {
        const c = at(s + 1.4, 0, H + 0.05);
        B.cyl(c[0], c[1] - 0.18, c[2], 0.07, 0.07, 0.18, "#e8e8e4", M.plastic, 8);
        for (let i = 0; i < 3; i++) {
          const a = i * 2.094 + r * 20;
          B.quad([c[0] + Math.cos(a - 0.12) * 0.1, c[1] - 0.12, c[2] + Math.sin(a - 0.12) * 0.1], [c[0] + Math.cos(a + 0.12) * 0.1, c[1] - 0.12, c[2] + Math.sin(a + 0.12) * 0.1], [c[0] + Math.cos(a + 0.12) * 0.6, c[1] - 0.12, c[2] + Math.sin(a + 0.12) * 0.6], [c[0] + Math.cos(a - 0.12) * 0.6, c[1] - 0.12, c[2] + Math.sin(a - 0.12) * 0.6], "#dfe0dc", M.plastic, [0, 0, 1, 1], true);
        }
      }
    }
  }
}
/** 간판 그림이 붙는 매달린 펼침막 (시장 이름) 자리 */
export function banners(l: Lane, P: Path, s0: number, s1: number, B: Bits) {
  if (l.roof === "open" || l.roof === "wing" || l.d.m === "ground") return;
  const y = springOf(l) - (l.roof === "hall" ? 0.62 : 0.7), w = Math.min(1.25, l.half * 0.42);
  for (let s = Math.ceil(s0 / 24) * 24 + 9; s < s1; s += 24) {
    if (inBreak(l, s - 1, s + 1)) continue;
    const h = w * 0.5;
    B.quad(P.p(s, w, y), P.p(s, -w, y), P.p(s, -w, y + h), P.p(s, w, y + h), "#ff0000", 0);
    B.quad(P.p(s + 0.06, -w, y), P.p(s + 0.06, w, y), P.p(s + 0.06, w, y + h), P.p(s + 0.06, -w, y + h), "#ff0000", 0);
  }
}

/** 바닥 띠: 가게 속까지. aF = (바닥 종류, 앞선까지 거리, 반너비, 젖음) */
export function floor(l: Lane, s0: number, s1: number, Y: (x: number, z: number) => number, P: Path) {
  const W = l.half + (l.d.m === "stand" ? 0 : l.D ? l.D : 0.3), S = seg(s0, s1, 2), n = Math.max(4, Math.round(W / 1.1)) * 2, pos: number[] = [], uv: number[] = [], nor: number[] = [], f: number[] = [], idx: number[] = [];
  const m = l.m.floor, wet = l.d.wet || l.m.wet ? 1 : 0;
  for (const s of S)
    for (let i = 0; i <= n; i++) {
      const o = l.d.one && i < n / 2 ? -l.half + (l.half * 2 * i) / n : -W + (2 * W * i) / n, [x, , z] = P.p(s, o, 0), e = 0.4;
      const y = Y(x, z), nx = (Y(x - e, z) - Y(x + e, z)) / (2 * e), nz = (Y(x, z - e) - Y(x, z + e)) / (2 * e), L = Math.hypot(nx, 1, nz);
      pos.push(x, y + 0.02, z);
      nor.push(nx / L, 1 / L, nz / L);
      uv.push(o, s);
      f.push(m, l.d.m === "stand" ? l.front : l.half, l.d.m === "isle" ? 1 : 0, wet);
    }
  for (let k = 0; k + 1 < S.length; k++) {
    if (inBreak(l, S[k], S[k + 1])) continue;
    for (let i = 0; i < n; i++) {
      const a = k * (n + 1) + i;
      // o가 왼쪽(+)으로 커짐: 위에서 볼 때 반시계
      idx.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aF", new THREE.Float32BufferAttribute(f, 4));
  g.setIndex(idx);
  // 삼각형 방향 확인: 위를 보게
  const [a, b, c] = idx, y = (pos[b * 3 + 2] - pos[a * 3 + 2]) * (pos[c * 3] - pos[a * 3]) - (pos[b * 3] - pos[a * 3]) * (pos[c * 3 + 2] - pos[a * 3 + 2]);
  if (y < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}
export function floorMaterial() {
  return streetMaterial(
    {
      key: "mkfloor",
      vertHead: "attribute vec4 aF; varying vec2 vU; varying vec4 vF;",
      vertEnd: "vU = uv; vF = aF;",
      fragHead: "varying vec2 vU; varying vec4 vF;",
      frag: `
  vec2 p = vU; float k = floor(vF.x + 0.5), o = abs(p.x), d = length(vW - uEye);
  float big = fbm(vW.xz * 0.55), n = vn(vW.xz * 9.0), fine = vn(vW.xz * 70.0) * (1.0 - smoothstep(3.0, 12.0, d));
  float px = fwidth(p.x) + fwidth(p.y), blur = 1.0 - smoothstep(0.02, 0.12, px);
  vec3 c; float joint = 0.0;
  sRough = 0.62; sAO = 0.9;
  if (k < 0.5) { // 화강석 판
    vec2 g = p / vec2(0.6, 0.6); g.x += step(0.5, fract(g.y * 0.5)) * 0.5; vec2 id = floor(g), q = fract(g);
    joint = step(min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y)), 0.012);
    c = vec3(0.185, 0.175, 0.16) * (0.86 + 0.22 * h21(id)) * (0.86 + 0.28 * fine); sRough = 0.5;
  } else if (k < 1.5) { // 보도블록
    vec2 g = p / vec2(0.2, 0.1); g.x += step(0.5, fract(g.y * 0.5)) * 0.5; vec2 id = floor(g), q = fract(g);
    joint = step(min(min(q.x, 1.0 - q.x) * 2.0, min(q.y, 1.0 - q.y)), 0.06);
    c = mix(vec3(0.165, 0.157, 0.145), vec3(0.205, 0.155, 0.128), step(0.6, h21(id))) * (0.84 + 0.3 * h21(id + 5.0)); sRough = 0.85;
  } else if (k < 2.5) { c = vec3(0.045, 0.17, 0.085) * (0.85 + 0.35 * big); sRough = 0.3 + 0.2 * n; } // 초록 칠
  else if (k < 3.5) { // 밝은 타일
    vec2 g = p / 0.4; vec2 id = floor(g), q = fract(g); joint = step(min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y)), 0.012);
    float bd = step(abs(o - 1.1), 0.2); c = mix(vec3(0.30, 0.28, 0.245), vec3(0.21, 0.11, 0.07), bd) * (0.88 + 0.2 * h21(id)); sRough = 0.35;
  } else if (k < 4.5) { c = vec3(0.23, 0.225, 0.21) * (0.7 + 0.5 * big) * (0.9 + 0.2 * fine); sRough = 0.7; } // 콘크리트
  else { vec2 g = p / vec2(0.4, 0.2); vec2 id = floor(g), q = fract(g); joint = step(min(q.x, q.y * 0.5), 0.012); c = vec3(0.26, 0.075, 0.05) * (0.85 + 0.25 * h21(id)); sRough = 0.45; } // 붉은 바닥
  c *= 1.0 - 0.45 * joint * blur;
  // 물건 못 내놓는 노란 선
  if (vF.z < 0.5 && k > 1.5) { float ln = vF.y - 1.32; float yl = step(abs(o - ln), 0.05) * smoothstep(0.25, 0.55, vn(vW.xz * 6.0) + 0.25); c = mix(c, vec3(0.62, 0.42, 0.04), yl * 0.85); }
  // 사람 발길에 닳은 때, 하수구 덮개, 물기
  float walk = smoothstep(vF.y, vF.y - 1.6, o); c *= mix(0.74, 1.0, walk) * (0.8 + 0.34 * big);
  c *= 1.0 - 0.35 * smoothstep(0.62, 0.8, vn(vW.xz * 2.3 + 11.0)) * (1.0 - walk * 0.5);
  float gr = step(abs(o - (vF.y - 0.16)), 0.1); if (gr > 0.5 && k != 1.0) { float s = step(0.5, fract(p.y / 0.045)); c = mix(vec3(0.05), vec3(0.19), mix(0.5, s, blur)); sMetal = 0.5; sRough = 0.45; }
  float pud = smoothstep(0.46, 0.6, vn(vW.xz * 0.9 + 3.0) * 0.7 + 0.3 * big + 0.12 * vF.w + 0.1 * uWet) * max(vF.w, uWet * 0.7);
  float damp = max(vF.w * 0.8, uWet) ; c *= 1.0 - 0.32 * damp; sRough = mix(sRough, 0.22, damp * 0.7);
  sRough = mix(sRough, 0.04, pud); c *= 1.0 - 0.4 * pud; sSpec = mix(0.035, 0.05, damp);
  if (pud < 0.4) { float b = vn(vW.xz * 45.0) * 0.6 + vn(vW.xz * 110.0) * 0.4; vec3 wn = normalize(vec3((b - 0.5) * 0.10 * (1.0 - smoothstep(2.0, 12.0, d)), 1.0, (fine - 0.5) * 0.10)); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }
  sF90 = 0.7;
  diffuseColor.rgb = c;`,
    },
    { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 },
  );
}

/** 어귀 간판 문. sg: 이름 간판 면 (따로 재질), ex: 바깥쪽을 보는 부호(통로 앞으로 +1) */
export function gate(l: Lane, P: Path, end: "a" | "b", B: Bits, sg: Bits, ly: number) {
  const [style, bg, , trim] = l.m.gate;
  if (style === "none") return;
  const s = end === "a" ? 0 : l.len, ex = end === "a" ? -1 : 1, W = l.half + (l.d.m === "stand" ? 0 : 0.25);
  // 문 앞에서 바라본 자리: x 오른쪽, y 위, z 바깥
  const [cx, cz, dx, dz] = P.dir(s), ry = Math.atan2(dx * ex, dz * ex);
  const at = { x: cx + dx * ex * 0.35, y: ly, z: cz + dz * ex * 0.35, ry };
  B.at(at);
  sg.at(at);
  const H = Math.max(3.7, springOf(l) || 4.2), sw = Math.min(W * 2 - 0.6, 9), sh = Math.min(1.9, sw / 4);
  const sign = (w: number, y: number, z: number, h = w / 4, u0 = 0, u1 = 1) => {
    sg.quad([-w / 2, y, z], [w / 2, y, z], [w / 2, y + h, z], [-w / 2, y + h, z], "#ff0000", 0, [u0, 0, u1, 1]);
    sg.quad([w / 2, y, z - 0.42], [-w / 2, y, z - 0.42], [-w / 2, y + h, z - 0.42], [w / 2, y + h, z - 0.42], "#ff0000", 0, [u0, 0, u1, 1]);
    B.box(0, y - 0.06, z - 0.21, w + 0.14, h + 0.12, 0.38, bg, M.paint, true);
  };
  const post = (x: number, r = 0.16, h = H, col = trim, m: number = M.paint) => B.box(x, 0, -0.1, r * 2, h, r * 2, col, m);
  /** 둥근 테 */
  const arc = (R: number, rise: number, y: number, r: number, col: string, n = 12, z = -0.1) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI, b = ((i + 1) / n) * Math.PI;
      B.bar([Math.cos(a) * R, y + Math.sin(a) * rise, z], [Math.cos(b) * R, y + Math.sin(b) * rise, z], r, col, M.paint);
    }
  };
  switch (style) {
    case "stone": {
      // 광장시장: 붉은 갈색·베이지 돌벽 문, 짙은 휜 띠에 이름, 둥근 휘장
      const h = H + 3.6;
      for (const f of [-1, 1]) for (let i = 0; i < 12; i++) B.box(f * (W + 0.35), (i * h) / 12, -0.5, 1.5, h / 12 - 0.015, 1.0, i % 2 ? "#a5684a" : "#d8c4a0", M.stone);
      B.box(0, H, -0.5, W * 2 - 0.6, 3.6, 0.9, "#d8c4a0", M.stone, true);
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * (W * 0.26), u = Math.abs(i - 3) / 3;
        B.box(x, H + 0.35 - u * 0.12, 0.05, W * 0.26 + 0.01, 1.7, 0.3 + (1 - u * u) * 0.35, "#26292c", M.paint, true);
      }
      sg.quad([-sw * 0.42, H + 0.5, 0.42], [sw * 0.42, H + 0.5, 0.42], [sw * 0.42, H + 0.5 + sw * 0.21, 0.42], [-sw * 0.42, H + 0.5 + sw * 0.21, 0.42], "#ff0000", 0);
      B.box(0, H + 0.42, 0.24, sw * 0.86, sw * 0.21 + 0.16, 0.34, "#26292c", M.paint, true);
      B.cyl(0, H + 2.95, -0.02, 0.5, 0.5, 0.02, "#b8302a", M.paint, 16);
      for (let i = 0; i < 9; i++) B.bulb(-sw * 0.4 + (i * sw * 0.8) / 8, H + 0.24, 0.5, 0.06);
      break;
    }
    case "beam":
      for (const f of [-1, 1]) post(f * W, 0.18, H + sh + 0.2);
      sign(sw, H, 0.12, sh);
      B.box(0, H + sh + 0.1, -0.1, W * 2 + 0.5, 0.14, 0.7, trim, M.paint, true);
      break;
    case "arch":
    case "glass": {
      for (const f of [-1, 1]) post(f * W, 0.17, H);
      const R = W, n = 14;
      arc(R, W * 0.62, H, 0.12, trim);
      arc(R * 0.9, W * 0.52, H, 0.05, trim, 12, 0.1);
      if (style === "glass") for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI, b = ((i + 1) / n) * Math.PI;
        B.quad([Math.cos(a) * R, H + 0.1, -0.12], [Math.cos(b) * R, H + 0.1, -0.12], [Math.cos(b) * R, H + 0.1 + Math.sin(b) * W * 0.6, -0.12], [Math.cos(a) * R, H + 0.1 + Math.sin(a) * W * 0.6 + 0.001, -0.12], "#9fc0c8", M.skylight, [0, 0, 1, 1], true);
      }
      const w = Math.min(sw * 0.86, W * 1.5);
      sign(w, H + 0.12, 0.2, w / 4.2);
      break;
    }
    case "leaf": {
      // 고분다리시장: 휜 기둥에 잎사귀 간판
      for (const f of [-1, 1]) for (let i = 0; i < 6; i++) B.bar([f * (W - 0.02 * i * i), i * 0.8, -0.1], [f * (W - 0.02 * (i + 1) * (i + 1)), (i + 1) * 0.8, -0.1], 0.13, trim);
      arc(W * 0.9, 0.9, H + 0.6, 0.12, trim);
      sign(sw * 0.86, H + 0.1, 0.16, sh * 0.86);
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * W * 0.27, y = H + 0.25 + sh * 0.86 + (1 - Math.abs(i - 3) / 3.4) * 0.6;
        B.quad([x - 0.05, y, 0.1], [x + 0.32, y + 0.12, 0.1], [x + 0.12, y + 0.62, 0.1], [x - 0.3, y + 0.3, 0.1], i % 2 ? "#4aa04a" : "#8ac04a", M.paint, [0, 0, 1, 1], true);
      }
      break;
    }
    case "basket": {
      // 강릉 중앙시장: 바구니처럼 엮은 간판
      for (const f of [-1, 1]) post(f * W, 0.16, H + 0.4);
      const n = 12, w = sw / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) B.box(-sw / 2 + (i + 0.5) * w, H - 0.25 + j * 0.6, -0.12 + ((i + j) % 2) * 0.12, w * 0.98, 0.58, 0.14, (i + j) % 2 ? "#c49a5c" : "#a87c42", M.wicker, true);
      sign(sw * 0.8, H + 0.1, 0.22, sh * 0.8);
      break;
    }
    case "whale": {
      for (const f of [-1, 1]) {
        post(f * W, 0.14, H + 1.6);
        post(f * (W - 0.6), 0.07, H + 1.6);
      }
      B.box(0, H + 1.5, -0.1, W * 2, 0.12, 0.3, trim, M.paint, true);
      sign(sw * 0.9, H + 0.05, 0.14, sh * 0.8);
      const T: V3[] = [[-1.5, 0, 0], [-0.9, 0.42, 0], [0.1, 0.55, 0], [1.0, 0.3, 0], [1.7, 0.62, 0], [1.6, 0.1, 0], [0.9, -0.12, 0], [-0.6, -0.2, 0]];
      const y = H + 2.0;
      for (let i = 0; i < 4; i++) B.quad([T[i][0], y + T[i][1], 0.02], [T[7 - i][0], y + T[7 - i][1], 0.02], [T[6 - i][0], y + T[6 - i][1], 0.02], [T[i + 1][0], y + T[i + 1][1], 0.02], "#2a6aa8", M.paint, [0, 0, 1, 1], true);
      break;
    }
    case "wave": {
      for (const f of [-1, 1]) post(f * W, 0.17, H + 0.3);
      const n = 16;
      for (const [j, c] of [["0", bg], ["1", "#5ab0dc"], ["2", "#e8f4f8"]] as const) for (let i = 0; i < n; i++) {
        const u = (v: number) => -W - 0.3 + ((W * 2 + 0.6) * v) / n, h = (v: number) => H + sh + 0.1 + +j * 0.2 + Math.sin(v * 0.9 + +j * 1.1) * 0.22, a: V3 = [u(i), H + sh - 0.3, -0.05 - +j * 0.06];
        B.quad(a, [u(i + 1), a[1], a[2]], [u(i + 1), h(i + 1), a[2]], [u(i), h(i), a[2]], c, M.paint, [0, 0, 1, 1], true);
      }
      sign(sw * 0.94, H, 0.14, sh * 0.92);
      break;
    }
    case "pipe": {
      // 제주 서문공설시장: 붉은 파이프 틀
      for (const f of [-1, 1]) for (const d of [0, 0.7]) B.bar([f * (W - d), 0, -0.1], [f * (W - d), H + 1.4, -0.1], 0.07, trim);
      for (const y of [H, H + 0.7, H + 1.4]) B.bar([-W, y, -0.1], [W, y, -0.1], 0.06, trim);
      sign(sw * 0.84, H + 0.12, 0.12, sh * 0.72);
      break;
    }
    case "fan": {
      // 제주시민속오일시장: 부채처럼 퍼진 흰 지붕 앞
      const n = 9, R = W + 1;
      for (let i = 0; i < n; i++) {
        const a = -0.2 + (i / n) * 3.54, b = -0.2 + ((i + 1) / n) * 3.54, r0 = R * 0.3, r1 = R * (i % 2 ? 0.98 : 1.05);
        B.quad([Math.cos(a) * r0, H + Math.sin(a) * r0 * 0.5, 0], [Math.cos(a) * r1, H + 0.3 + Math.sin(a) * r1 * 0.55, i % 2 ? 0 : 0.35], [Math.cos(b) * r1, H + 0.3 + Math.sin(b) * r1 * 0.55, i % 2 ? 0.35 : 0], [Math.cos(b) * r0, H + Math.sin(b) * r0 * 0.5, 0], "#f2f4f4", M.panel, [0, 0, 1, 2], true);
      }
      for (const f of [-1, 1]) post(f * W, 0.2, H);
      sign(sw * 0.8, H - 0.1, 0.46, sh * 0.76);
      break;
    }
    case "portal":
      for (const f of [-1, 1]) {
        B.box(f * W, 0, -0.1, 0.7, H + sh + 0.4, 0.8, bg, M.paint);
        B.box(f * (W - 0.42), 0, 0.12, 0.14, H, 0.4, trim, M.paint);
      }
      B.box(0, H - 0.1, -0.1, W * 2, sh + 0.5, 0.7, bg, M.paint, true);
      B.box(0, H - 0.22, 0.12, W * 2 - 0.7, 0.14, 0.4, trim, M.paint, true);
      sign(sw * 0.86, H + 0.1, 0.32, sh * 0.86);
      break;
    default: {
      // panel: 흰 격자판 위 이름
      for (const f of [-1, 1]) post(f * W, 0.2, H);
      const w = W * 2 + 0.3;
      B.box(0, H, -0.2, w, sh + 1.0, 0.3, "#eceeec", M.panel, true);
      for (let i = 0; i <= 12; i++) B.box(-w / 2 + (i * w) / 12, H, 0.0, 0.05, sh + 1.0, 0.12, trim, M.paint);
      sign(sw * 0.88, H + 0.45, 0.16, sh * 0.88);
    }
  }
  void rgb;
}
