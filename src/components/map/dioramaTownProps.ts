/** 골목·시장·공원 장면(dioramaTowns)에 얹는 것: 길가 술상·컨테이너·성벽·돌계단·공사장 가림막·책 좌판·패루·족욕탕·석등 */
import * as THREE from "three";
import { beam } from "./dioramaKit";
import { along, letters, lit, V } from "./dioramaProps";
import { ribbon, runs } from "./dioramaProps2";
import type { SliceCtx } from "./dioramaSlice";

export type P2 = [number, number];
const nrm = (P: [number, number, number][], i: number): P2 => {
  const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
  return [dz / l, -dx / l];
};
/** 자리(x, z)·방향(ry)에서 앞뒤로 잰 상자를 놓는 자 */
export const jig = (c: SliceCtx, x: number, z: number, ry: number, y = c.H(x, z)) => {
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const at = (px: number, pz: number): P2 => [x + px * cs + pz * sn, z - px * sn + pz * cs];
  return {
    y,
    at,
    box: (w: number, h: number, d: number, m: THREE.Material, px: number, py: number, pz: number, a = 0) => {
      const [X, Z] = at(px, pz);
      c.b.box(w, h, d, m, X, y + py, Z, ry + a);
    },
    geo: (g: THREE.BufferGeometry, m: THREE.Material, px: number, py: number, pz: number) => {
      const [X, Z] = at(px, pz);
      c.b.add(g.rotateY(ry).translate(X, y + py, Z), m);
    },
    text: (t: string, w: number, px: number, py: number, pz: number, o: Parameters<typeof letters>[7] = {}, a = 0) => {
      const [X, Z] = at(px, pz);
      return letters(c, t, w, X, y + py, Z, ry + a, o);
    },
  };
};

/** 공사장 가림막: 토지 용도 5(공사장) 둘레를 두른 흰·초록 판 */
export function siteFences(c: SliceCtx) {
  const wh = c.kit.M("#e6e9e6", undefined, { roughness: 0.7 }), gr = c.kit.M("#3d8f6a", undefined, { roughness: 0.75 }), po = c.kit.M("#9aa0a2"), [ox, oz] = c.off;
  for (const u of c.data.u ?? []) {
    if (u[0] !== 5) continue;
    const p: P2[] = [];
    for (let i = 1; i + 1 < u.length; i += 2) p.push([u[i] - ox, u[i + 1] - oz]);
    const sg = Math.sign(p.reduce((s, [x, z], i) => s + p[(i + p.length - 1) % p.length][0] * z - x * p[(i + p.length - 1) % p.length][1], 0));
    p.push(p[0]);
    for (let e = 0; e + 1 < p.length; e++) {
      const [ax, az] = p[e], [bx, bz] = p[e + 1], E = Math.hypot(bx - ax, bz - az);
      if (E < 0.5) continue;
      // 자료의 공사장 선이 길 위로 나와 있으면 길을 벗어날 때까지 안쪽으로 물려 세움 (변마다 한 번)
      const nx = (-(bz - az) / E) * sg, nz = ((bx - ax) / E) * sg, road = (q: number) => [0.1, 0.3, 0.5, 0.7, 0.9].filter((u) => c.what(ax + (bx - ax) * u + nx * q, az + (bz - az) * u + nz * q) === 2).length;
      const t = [0.6, 2, 3.5, 5, 6.5, 8, 10].find((q) => road(q + 0.6) < 2) ?? 10, a = -Math.atan2(bz - az, bx - ax);
      for (const P of runs([[ax + nx * t, az + nz * t], [bx + nx * t, bz + nz * t]], 3, c.r - 0.4)) for (let i = 0; i + 1 < P.length; i++) {
        const [x, z] = P[i], [x2, z2] = P[i + 1], mx = (x + x2) / 2, mz = (z + z2) / 2, L = Math.hypot(x2 - x, z2 - z), y = c.H(mx, mz) - 0.1;
        c.b.box(L, 1.9, 0.08, wh, mx, y, mz, a);
        c.b.box(L, 1.3, 0.05, gr, mx, y + 1.9, mz, a);
        c.b.box(0.1, 3.3, 0.1, po, x, y, z, a);
      }
    }
  }
}

/** 길가에 내놓은 술상: 나무 상판 네모 탁자 + 플라스틱 의자, 앉은 사람 둘레 */
export function tables(c: SliceCtx, line: P2[], o: { off?: number; rows?: number; gap?: number; top?: string; chairs?: string[]; bulbs?: boolean } = {}) {
  const { b, kit, rnd, night } = c, top = kit.M(o.top ?? "#c9853f", undefined, { roughness: 0.6 }), leg = kit.M("#3a3d40"), ch = (o.chairs ?? ["#2a5fae", "#c8382e", "#2f7f56"]).map((v) => kit.M(v, undefined, { roughness: 0.6 }));
  const mug = lit(kit, night, "#e7b23c", 0.25, { roughness: 0.3 }), foam = kit.M("#fbf7ea"), dish = kit.M("#efeae0");
  for (const P of runs(line, o.gap ?? 2.3, c.r - 1.5)) P.forEach(([x0, z0], i) => {
    const [nx, nz] = nrm(P, i), a = -Math.atan2(-nx, nz);
    for (let k = 0; k < (o.rows ?? 1); k++) {
      if (rnd() < 0.1) continue;
      const q = (o.off ?? 0) + k * 2.1, x = x0 + nx * q, z = z0 + nz * q, J = jig(c, x, z, a + (rnd() - 0.5) * 0.16), m = ch[Math.floor(rnd() * ch.length)];
      J.box(1.15, 0.05, 0.7, top, 0, 0.72, 0);
      for (const s of [-1, 1]) J.box(0.05, 0.72, 0.5, leg, s * 0.46, 0, 0);
      for (const sx of [-0.3, 0.3]) for (const sz of [-1, 1]) {
        J.box(0.36, 0.05, 0.36, m, sx, 0.44, sz * 0.68);
        J.box(0.36, 0.4, 0.04, m, sx, 0.47, sz * 0.86);
        J.box(0.3, 0.44, 0.3, leg, sx, 0, sz * 0.68);
        if (rnd() < 0.72) {
          J.geo(new THREE.CylinderGeometry(0.045, 0.04, 0.15, 8), mug, sx * 0.7, 0.85, sz * 0.2);
          J.geo(new THREE.CylinderGeometry(0.047, 0.047, 0.03, 8), foam, sx * 0.7, 0.94, sz * 0.2);
        }
      }
      J.geo(new THREE.CylinderGeometry(0.17, 0.13, 0.035, 12), dish, 0, 0.79, 0);
      if (rnd() < 0.6) b.folk(x + nx * 1.3, c.H(x, z), z + nz * 1.3, rnd() * 6.28);
    }
  });
  if (o.bulbs !== false) bulbs(c, line, (o.off ?? 0) + 1, 4.2);
}

/** 줄 전구 */
export function bulbs(c: SliceCtx, line: P2[], off: number, h: number, color = "#ffdc96") {
  const w = c.kit.M("#26282a"), g = lit(c.kit, c.night, color, 1.4, { roughness: 0.3 });
  for (const P of runs(line, 0.9, c.r - 1)) P.forEach(([x, z], i) => {
    const [nx, nz] = nrm(P, i), k = (i % 8) / 8, y = c.H(x, z) + h - 0.55 * 4 * k * (1 - k), X = x + nx * off, Z = z + nz * off, q = P[i + 1];
    c.b.add(new THREE.IcosahedronGeometry(0.075, 1).translate(X, y - 0.12, Z), g);
    if (q) {
      const [mx, mz] = nrm(P, i + 1), k2 = ((i + 1) % 8) / 8;
      c.b.add(beam(V(X, y, Z), V(q[0] + mx * off, c.H(q[0], q[1]) + h - 0.55 * 4 * k2 * (1 - k2), q[1] + mz * off + 0.001), 0.02, 0.02), w);
    }
  });
}

/** 컨테이너 (골판 옆면·모서리 기둥, 앞은 유리문) */
export function container(c: SliceCtx, x: number, z: number, ry: number, color: string, o: { y?: number; len?: number; open?: boolean; text?: string } = {}) {
  const L = o.len ?? 6.1, W = 2.45, h = 2.6, J = jig(c, x, z, ry), y = o.y ?? 0, m = c.kit.M(color, undefined, { roughness: 0.6 }), dk = c.kit.M("#2c3032"), gl = lit(c.kit, c.night, c.night ? "#ffd992" : "#33454e", 0.8, { roughness: 0.15 });
  J.box(L, h, W - 0.12, m, 0, y, 0);
  for (let i = 0; i < Math.round(L / 0.28); i++) for (const s of [-1, 1]) if (s < 0 || !o.open) J.box(0.13, h - 0.3, 0.06, m, -L / 2 + 0.2 + i * 0.28, y + 0.15, s * (W / 2 - 0.05));
  for (const sx of [-1, 1]) {
    for (const s of [-1, 1]) J.box(0.16, h + 0.02, 0.16, m, sx * (L / 2 - 0.06), y, s * (W / 2 - 0.06));
    J.box(0.06, h - 0.4, W - 0.5, dk, sx * (L / 2 + 0.01), y + 0.2, 0);
  }
  for (const s of [-1, 1]) for (const v of [0, h - 0.14]) J.box(L, 0.16, 0.14, m, 0, y + v, s * (W / 2 - 0.05));
  if (o.open) {
    J.box(L - 0.6, h - 0.55, 0.06, gl, 0, y + 0.2, W / 2 - 0.04);
    for (let i = 0; i <= 4; i++) J.box(0.07, h - 0.5, 0.09, dk, -L / 2 + 0.3 + ((L - 0.6) * i) / 4, y + 0.2, W / 2 - 0.02);
  }
  if (o.text) J.text(o.text, L * 0.72, 0, y + 1.45, W / 2 + 0.06, { color: "#ffffff", glow: "#fff2cc" });
}

/** 한양도성 성벽: 네모난 성돌을 쌓은 바깥벽 + 위에 총안 뚫린 여장(지붕돌) */
export function cityWall(c: SliceCtx, line: P2[], o: { h?: number; out?: 1 | -1; gap?: (x: number, z: number) => boolean } = {}) {
  const { b, kit } = c, h = o.h ?? 4.6, out = o.out ?? 1, T = stoneTex(), st = kit.M("#d9d2c2", T, { roughness: 0.95 }), cap = kit.M("#8f897c", undefined, { roughness: 0.95 }), par = kit.M("#cfc7b6", T, { roughness: 0.95 }), hole = kit.M("#2f2b26");
  for (const P of runs(line, 3.3, c.r - 0.25)) {
    const Y = P.map(([x, z], i) => {
      const [nx, nz] = nrm(P, i);
      return Math.max(c.H(x, z), c.H(x - nx * out * 2.4, z - nz * out * 2.4)) + 0.25;
    });
    for (let i = 0; i + 1 < P.length; i++) {
      const [x, z] = P[i], [x2, z2] = P[i + 1];
      if (o.gap?.((x + x2) / 2, (z + z2) / 2)) continue;
      const [nx, nz] = nrm(P, i), [mx, mz] = nrm(P, i + 1), foot = (X: number, Z: number, ax: number, az: number) => Math.min(c.H(X + ax * out * 3, Z + az * out * 3), c.H(X, Z)) - 1.2;
      const y0 = Math.max(Y[i], foot(x, z, nx, nz) + h), y1 = Math.max(Y[i + 1], foot(x2, z2, mx, mz) + h), f0 = foot(x, z, nx, nz), f1 = foot(x2, z2, mx, mz);
      // 바깥벽은 아래로 갈수록 두툼
      wedge(b, st, [x, z], [x2, z2], [nx * out, nz * out], [mx * out, mz * out], 1.1, 1.75, f0, f1, y0, y1);
      const L = Math.hypot(x2 - x, z2 - z), a = -Math.atan2(z2 - z, x2 - x), X = (x + x2) / 2 + nx * out * 0.75, Z = (z + z2) / 2 + nz * out * 0.75, y = (y0 + y1) / 2 - 0.12;
      b.box(L - 0.22, 1.12, 0.62, par, X, y, Z, a, [0.5, 0.18]);
      b.box(L - 0.12, 0.2, 0.86, cap, X, y + 1.12, Z, a);
      b.box(L - 0.16, 0.14, 0.44, cap, X, y + 1.3, Z, a);
      for (const q of [-0.3, 0, 0.3]) b.box(0.26, 0.34, 0.66, hole, X + ((x2 - x) / L) * q * L, y + 0.45, Z + ((z2 - z) / L) * q * L, a);
    }
  }
}
function wedge(b: SliceCtx["b"], m: THREE.Material, p: P2, q: P2, n: P2, k: P2, top: number, bot: number, f0: number, f1: number, y0: number, y1: number) {
  const P = (a: P2, d: P2, w: number, y: number) => [a[0] + d[0] * w, y, a[1] + d[1] * w], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const A = P(p, n, bot, f0), B = P(q, k, bot, f1), C = P(q, k, top, y1), D = P(p, n, top, y0), E = P(p, n, -0.2, f0), F = P(q, k, -0.2, f1), G = P(q, k, -0.2, y1), H = P(p, n, -0.2, y0);
  const pos: number[] = [], uv: number[] = [], S = 3.6, u0 = p[0] * 0.21 + p[1] * 0.13;
  const quad = (a: number[], bb: number[], cc: number[], d: number[], flat = false) => {
    const U = flat ? [[0, 0], [L / S, 0], [L / S, 0.3], [0, 0.3]] : [[u0, a[1] / S], [u0 + L / S, bb[1] / S], [u0 + L / S, cc[1] / S], [u0, d[1] / S]];
    for (const t of [0, 1, 2, 0, 2, 3]) {
      pos.push(...[a, bb, cc, d][t]);
      uv.push(...U[t]);
    }
  };
  // 바깥이 진행 방향의 왼쪽인지에 따라 면이 뒤집히므로 두 벽 모두 바른 쪽으로
  const flip = (q[0] - p[0]) * n[1] - (q[1] - p[1]) * n[0] > 0;
  const w = (a: number[], bb: number[], cc: number[], d: number[], f = false) => (flip ? quad(a, bb, cc, d, f) : quad(bb, a, d, cc, f));
  w(A, B, C, D);
  w(F, E, H, G);
  w(D, C, G, H, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  b.add(g, m);
}
let STONE: THREE.CanvasTexture | null = null;
/** 성돌 무늬: 크기가 조금씩 다른 화강암 덩이 */
export function stoneTex() {
  if (STONE) return STONE;
  const cv = document.createElement("canvas"), k = cv.getContext("2d")!;
  cv.width = cv.height = 512;
  k.fillStyle = "#6e675b";
  k.fillRect(0, 0, 512, 512);
  let s = 5;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let j = 0; j < 8; j++) {
    let x = -r() * 60;
    while (x < 512) {
      const w = 54 + r() * 58, v = 176 + r() * 62, t = r() * 14;
      for (const dx of [0, 512]) {
        k.fillStyle = `rgb(${v},${v - 5 - t},${v - 16 - t})`;
        k.beginPath();
        k.roundRect(x + dx - (x < 0 ? 0 : 0) + 2, j * 64 + 2, w - 4, 60, 7);
        k.fill();
        k.fillStyle = `rgba(60,52,40,${0.05 + r() * 0.1})`;
        k.fillRect(x + dx + 4, j * 64 + 42 + r() * 8, w - 8, 14);
      }
      x += w;
    }
  }
  const im = k.getImageData(0, 0, 512, 512);
  for (let i = 0; i < im.data.length; i += 4) {
    const n = (r() - 0.5) * 26;
    for (let q = 0; q < 3; q++) im.data[i + q] += n;
  }
  k.putImageData(im, 0, 0);
  STONE = new THREE.CanvasTexture(cv);
  STONE.wrapS = STONE.wrapT = THREE.RepeatWrapping;
  STONE.colorSpace = THREE.SRGBColorSpace;
  STONE.anisotropy = 8;
  STONE.onUpdate = null;
  return STONE;
}

/** 비탈을 오르는 돌계단 + 양옆 난간 (a 아래 → e 위) */
export function stairs(c: SliceCtx, a: P2, e: P2, w: number, o: { n?: number; rail?: string; lift?: number } = {}) {
  const { b, kit } = c, st = kit.M("#c3beb2", undefined, { roughness: 0.95 }), nose = kit.M("#e2ddd0"), side = kit.M("#a8a294", undefined, { roughness: 0.95 }), rl = kit.M(o.rail ?? "#5f6a70", undefined, { roughness: 0.4, metalness: 0.4 });
  const L = Math.hypot(e[0] - a[0], e[1] - a[1]), y0 = c.H(...a), y1 = c.H(...e), n = o.n ?? Math.max(4, Math.round(Math.abs(y1 - y0) / 0.17)), ry = Math.atan2(-(e[1] - a[1]), e[0] - a[0]), lift = o.lift ?? 0.35;
  const yy = (t: number) => y0 + (y1 - y0) * t + lift * Math.sin(Math.PI * Math.min(1, t * 1.02));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = a[0] + (e[0] - a[0]) * t, z = a[1] + (e[1] - a[1]) * t, y = yy((i + 1) / n);
    b.box((L / n) * 1.02, 1.6, w, st, x, y - 1.6, z, ry);
    b.box(0.06, 0.03, w, nose, a[0] + (e[0] - a[0]) * (i / n), y, a[1] + (e[1] - a[1]) * (i / n), ry);
    for (const s of [-1, 1]) {
      const px = x + Math.sin(ry) * s * (w / 2 + 0.16), pz = z + Math.cos(ry) * s * (w / 2 + 0.16);
      b.box((L / n) * 1.04, 1.9, 0.3, side, px, y - 1.6, pz, ry);
      if (i % 5 === 0) b.box(0.06, 0.95, 0.06, rl, px, y + 0.3, pz, ry);
    }
  }
  for (const s of [-1, 0, 1]) {
    const f = (t: number) => V(a[0] + (e[0] - a[0]) * t + Math.sin(ry) * s * (w / 2 + 0.16), yy(t) + (s ? 1.25 : 0.95), a[1] + (e[1] - a[1]) * t + Math.cos(ry) * s * (w / 2 + 0.16) + 0.001 * t);
    for (let i = 0; i < 12; i++) b.add(beam(f(i / 12), f((i + 1) / 12), 0.06, 0.06), rl);
  }
  for (let i = 0; i < n / 14; i++) {
    const t = c.rnd();
    b.folk(a[0] + (e[0] - a[0]) * t, yy(t) + 0.1, a[1] + (e[1] - a[1]) * t + (c.rnd() - 0.5) * w * 0.6, c.rnd() * 6.28);
  }
  return yy;
}

/** 헌책 좌판: 가게 앞에 쌓은 책더미·책장·차양 */
export function books(c: SliceCtx, line: P2[], o: { off?: number; awn?: string } = {}) {
  const { b, kit, rnd } = c, wood = kit.M("#8a6a48", undefined, { roughness: 0.9 }), C = ["#b8463c", "#2f5c8a", "#e4ddc8", "#d9a63c", "#3f7f5c", "#f2efe4", "#6d4f7f", "#26343f", "#c98a5a"].map((v) => kit.M(v, undefined, { roughness: 0.8 })), aw = kit.M(o.awn ?? "#2f6f62", undefined, { roughness: 0.8, side: THREE.DoubleSide });
  for (const P of runs(line, 3.1, c.r - 1.5)) P.forEach(([x0, z0], i) => {
    if (i + 1 >= P.length || rnd() < 0.12) return;
    const [nx, nz] = nrm(P, i), q = o.off ?? 0, J = jig(c, x0 + nx * q, z0 + nz * q, Math.atan2(-nx * Math.sign(q || 1), -nz * Math.sign(q || 1)));
    // 뒤 책장
    J.box(2.7, 2.1, 0.06, wood, 0, 0, -0.55);
    for (let k = 0; k < 5; k++) {
      J.box(2.7, 0.04, 0.3, wood, 0, 0.1 + k * 0.42, -0.4);
      for (let u = -1.3; u < 1.28; ) {
        const w = 0.09 + rnd() * 0.24, h = 0.24 + rnd() * 0.12;
        J.box(w * 0.96, h, 0.2, C[Math.floor(rnd() * C.length)], u + w / 2, 0.14 + k * 0.42, -0.4);
        u += w;
      }
    }
    // 앞 좌판에 눕혀 쌓은 책
    J.box(2.6, 0.5, 0.8, wood, 0, 0, 0.35);
    for (let u = -1.15; u < 1.2; u += 0.29) for (const v of [0.13, 0.52]) {
      const n = 2 + Math.floor(rnd() * 7);
      for (let k = 0; k < n; k++) J.box(0.22 + rnd() * 0.04, 0.045, 0.3 + rnd() * 0.05, C[Math.floor(rnd() * C.length)], u, 0.5 + k * 0.048, v, (rnd() - 0.5) * 0.2);
    }
    const g = new THREE.BoxGeometry(2.95, 0.04, 1.75).rotateX(0.26);
    J.geo(g, aw, 0, 2.62, 0.2);
  });
}

/** 중국식 붉은 패루(상해문): 네 기둥 세 칸 + 층진 기와지붕 */
export function paifang(c: SliceCtx, x: number, z: number, ry: number, o: { w?: number; text?: string; roof?: THREE.Material } = {}) {
  const { kit } = c, J = jig(c, x, z, ry), W = o.w ?? 9, red = kit.M("#a3271f", undefined, { roughness: 0.55 }), gold = kit.M("#d9a441", undefined, { roughness: 0.4, metalness: 0.3 }), blue = kit.M("#1f5a78"), tile = kit.M("#8a3a22", undefined, { roughness: 0.55 }), st = kit.M("#d8d4c8", undefined, { roughness: 0.9 }), gr = kit.M("#2f7a5c");
  const X = [-W * 0.5, -W * 0.27, W * 0.27, W * 0.5];
  X.forEach((px, i) => {
    const h = i === 1 || i === 2 ? 7.2 : 5.4;
    J.box(1.1, 0.9, 1.5, st, px, 0, 0);
    J.geo(new THREE.CylinderGeometry(0.3, 0.33, h, 14), red, px, h / 2 + 0.4, 0);
    J.geo(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14), gold, px, 1.1, 0);
  });
  const roof = (cx: number, w: number, y: number, d: number) => {
    // 용마루에서 앞뒤로 흐르는 지붕 + 치켜든 추녀
    for (const s of [-1, 1]) {
      const n = 14, pos: number[] = [];
      for (let i = 0; i < n; i++) {
        const u0 = i / n - 0.5, u1 = (i + 1) / n - 0.5, up = (u: number) => Math.pow(Math.abs(u) * 2, 4) * 0.75;
        const a = [u0 * w, up(u0) * 0.5 + 0.95, 0], b = [u1 * w, up(u1) * 0.5 + 0.95, 0], q = [u1 * (w + 0.7), up(u1), s * d], p = [u0 * (w + 0.7), up(u0), s * d];
        const Q = s > 0 ? [p, q, b, p, b, a] : [q, p, a, q, a, b];
        for (const v of Q) pos.push(...v);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      J.geo(g, tile, cx, y, 0);
      for (let i = 0; i <= Math.round(w / 0.36); i++) {
        const u = i / Math.round(w / 0.36) - 0.5, e = Math.pow(Math.abs(u) * 2, 4) * 0.75, q = new THREE.CylinderGeometry(0.055, 0.055, Math.hypot(d, 0.95 - e * 0.5), 6).rotateX(s * (Math.PI / 2 - Math.atan2(0.95 - e * 0.5, d)));
        J.geo(q, tile, cx + u * w * 1.03, y + 0.5 + e * 0.75, (s * d) / 2);
      }
    }
    J.box(w * 0.96, 0.24, 0.22, gold, cx, y + 0.95, 0);
    for (const s of [-1, 1]) J.box(0.34, 0.5, 0.2, gold, cx + s * w * 0.48, y + 1.1, 0);
    J.box(w * 0.92, 0.34, 0.9, gr, cx, y - 0.34, 0);
    for (let i = 0; i <= Math.round(w / 0.5); i++) J.box(0.18, 0.26, 1.15, i % 2 ? gold : blue, cx - w * 0.44 + (i * w * 0.88) / Math.round(w / 0.5), y - 0.56, 0);
    J.box(w * 0.94, 0.42, 0.5, red, cx, y - 0.98, 0);
    J.box(w * 0.9, 0.12, 0.54, gold, cx, y - 1.05, 0);
  };
  roof(0, W * 0.6, 7.9, 1.35);
  for (const s of [-1, 1]) roof(s * W * 0.385, W * 0.27, 6.0, 1.15);
  J.box(W * 0.54, 0.9, 0.36, blue, 0, 5.6, 0);
  J.box(W * 0.54, 0.4, 0.42, red, 0, 5.2, 0);
  for (const s of [-1, 1]) {
    J.box(W * 0.23, 0.5, 0.36, red, s * W * 0.385, 4.4, 0);
    J.text(o.text ?? "上海門", 2.3, 0, 6.05, s * 0.21, { color: "#f0c24c", bg: "#1b3f5a" }, s > 0 ? 0 : Math.PI);
  }
}

/** 붉은 등을 건 줄 */
export function lanterns(c: SliceCtx, line: P2[], w: number, h: number, gap = 7) {
  const red = lit(c.kit, c.night, "#d8321f", 1.1, { roughness: 0.6 }), g = c.kit.M("#d9a441"), k = c.kit.M("#333333");
  for (const P of runs(line, gap, c.r - 1)) P.forEach(([x, z], i) => {
    const [nx, nz] = nrm(P, i), y = c.H(x, z) + h, f = (u: number) => V(x + nx * u * w, y - 0.7 * (1 - 4 * u * u), z + nz * u * w + 0.001 * u);
    for (let j = 0; j < 8; j++) c.b.add(beam(f(j / 8 - 0.5), f((j + 1) / 8 - 0.5), 0.025, 0.025), k);
    for (const u of [-0.36, -0.18, 0, 0.18, 0.36]) {
      const p = f(u);
      c.b.add(new THREE.SphereGeometry(0.3, 12, 8).scale(1, 0.82, 1).translate(p.x, p.y - 0.34, p.z), red);
      c.b.add(new THREE.CylinderGeometry(0.12, 0.12, 0.56, 8).translate(p.x, p.y - 0.34, p.z), g);
    }
  });
}

/** 노천 족욕탕: 돌 두른 얕은 물 + 나무 기둥·유리 지붕 시렁, 김 */
export function footbath(c: SliceCtx, x: number, z: number, ry: number, L = 18) {
  const { kit, night } = c, J = jig(c, x, z, ry), gran = kit.M("#c9c5bb", undefined, { roughness: 0.85 }), dk = kit.M("#5b5f60", undefined, { roughness: 0.6 }), wood = kit.M("#8a5c36", undefined, { roughness: 0.7 }), wat = kit.M(night ? "#3f7f86" : "#6fb0b2", undefined, { roughness: 0.08, transparent: true, opacity: 0.82 }), gl = kit.M("#cfe6e8", undefined, { roughness: 0.1, transparent: true, opacity: 0.32, side: THREE.DoubleSide });
  J.box(L + 5, 0.16, 11, gran, 0, 0, 0);
  for (const s of [-1, 1]) {
    J.box(L, 0.5, 0.62, gran, 0, 0.12, s * 1.65);
    J.box(L, 0.1, 0.7, dk, 0, 0.6, s * 1.65);
    J.box(0.6, 0.5, 3.9, gran, (s * L) / 2, 0.12, 0);
    J.box(0.7, 0.1, 3.9, dk, (s * L) / 2, 0.6, 0);
  }
  J.box(L - 0.4, 0.04, 2.8, dk, 0, 0.16, 0);
  J.box(L - 0.4, 0.03, 2.75, wat, 0, 0.5, 0);
  J.box(0.7, 0.62, 2.7, gran, 0, 0.12, 0);
  const n = Math.round(L / 3);
  for (let i = 0; i <= n; i++) {
    const px = -L / 2 + (L * i) / n;
    for (const s of [-1, 1]) J.box(0.22, 3.1, 0.22, wood, px, 0.15, s * 2.7);
    J.box(0.16, 0.26, 6.6, wood, px, 3.2, 0);
    if (i < n) for (let k = 1; k < 4; k++) J.box(0.08, 0.16, 6.4, wood, px + ((L / n) * k) / 4, 3.46, 0);
  }
  for (const s of [-1, 1]) J.box(L + 0.8, 0.24, 0.2, wood, 0, 3.0, s * 2.7);
  J.box(L + 1, 0.04, 6.8, gl, 0, 3.66, 0);
  // 둘레에 걸터앉은 사람들
  for (let i = 0; i < L * 1.1; i++) {
    const s = i % 2 ? 1 : -1, [X, Z] = J.at(-L / 2 + 0.8 + c.rnd() * (L - 1.6), s * (2.25 + c.rnd() * 0.3));
    c.b.folk(X, J.y + 0.14, Z, ry + (s > 0 ? Math.PI : 0));
  }
  // 돌기둥 문 + 현판
  for (const s of [-1, 1]) J.box(0.7, 3.4, 0.7, gran, L / 2 + 3.4, 0.1, s * 1.9);
  J.box(0.8, 0.9, 5.4, gran, L / 2 + 3.4, 3.3, 0);
  J.text("동래온천 노천족욕탕", 4.8, L / 2 + 3.84, 3.76, 0, { color: "#2b2621" }, Math.PI / 2);
  steam(c, Array.from({ length: 26 }, () => J.at((c.rnd() - 0.5) * (L - 2), (c.rnd() - 0.5) * 2.2)), J.y + 0.6);
}
/** 피어오르는 김 */
export function steam(c: SliceCtx, pts: P2[], y: number, h = 2.2, size = 1.5) {
  const cv = document.createElement("canvas"), k = cv.getContext("2d")!;
  cv.width = cv.height = 64;
  const g = k.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  k.fillStyle = g;
  k.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv), S = pts.map(([x, z], i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.3, color: c.night ? "#9aa4ac" : "#ffffff" }));
    s.position.set(x, y, z);
    s.userData = { p: i * 0.37 };
    c.g.add(s);
    return s;
  });
  c.tick.push((q) => S.forEach((s, i) => {
    const f = (q * 0.16 + s.userData.p) % 1;
    s.position.y = y + f * h;
    s.position.x = pts[i][0] + Math.sin(q * 0.5 + i) * 0.25 * f;
    s.scale.setScalar(size * (0.5 + f));
    s.material.opacity = 0.34 * Math.sin(Math.PI * f);
  }));
}

/** 땅 위에 눕힌 길 (흙길·데크·자전거길) */
export const track = (c: SliceCtx, line: P2[], w: number, color: string, lift = 0.07) => ribbon(c, line, w, c.kit.M(color, undefined, { roughness: 0.95 }), { lift });
export { along };
