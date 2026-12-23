/** 물 위 다리: 상판 옆면·밑면(상자형 거더), 교각, 난간. 길바닥 자체는 땅(ground)이 다리 폭만큼 이어서 깖 */
import * as THREE from "three";
import { at, type StreetField } from "./field";
import { streetMaterial } from "./lit";
import { WATER_Y } from "./shore";

function railMaterial() {
  const m = streetMaterial(
    {
      key: "rail",
      vertHead: "attribute vec2 aL; varying vec2 vL2;",
      vertEnd: "vL2 = aL;",
      fragHead: "varying vec2 vL2;",
      frag: `
  float px = max(length(dFdx(vL2)), length(dFdy(vL2)));
  float post = 1.0 - smoothstep(0.045, 0.05 + px, abs(fract(vL2.x / 2.0) - 0.5) * 2.0);
  float bar = 1.0 - smoothstep(0.011, 0.013 + px, abs(fract(vL2.x / 0.13) - 0.5) * 0.13);
  float top = step(1.02, vL2.y) + (1.0 - smoothstep(0.018, 0.02 + px, abs(vL2.y - 0.16)));
  float a = max(max(post, bar * step(0.16, vL2.y)), top);
  a = mix(a, 0.42, smoothstep(0.03, 0.14, px) * (1.0 - step(1.02, vL2.y)));
  if (a < 0.4) discard;
  diffuseColor.rgb = vec3(0.30, 0.32, 0.33) * (0.8 + 0.3 * vn(vW.xz * 3.0));
  sRough = 0.45; sMetal = 0.2; sAO = 0.9;`,
    },
    { side: THREE.DoubleSide },
  );
  return m;
}

export function buildBridges(f: StreetField, y0: number, concrete: THREE.Material): THREE.Group | null {
  if (!f.shore || !f.bridges.size) return null;
  const S = f.shore;
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
  const rp: number[] = [], rn: number[] = [], rl: number[] = [], ri: number[] = [];
  const quad = (P: number[][], n: number[], c: number[]) => {
    const o = pos.length / 3;
    for (const p of P) {
      pos.push(...p);
      nor.push(...n);
      col.push(...c);
    }
    // 보는 쪽(법선)에 맞춰 감기
    const [a, b, d] = [P[0], P[1], P[2]];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const k = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
    idx.push(...(k > 0 ? [o, o + 1, o + 2, o, o + 2, o + 3] : [o, o + 2, o + 1, o, o + 3, o + 2]));
  };
  const GREY = [0.36, 0.355, 0.34], DARK = [0.2, 0.2, 0.195], STEEL = [0.19, 0.27, 0.3];
  for (const [li, hw] of f.bridges) {
    const l = f.lines[li];
    const car = l.cls >= 1, STEP = 6;
    const n = Math.max(1, Math.ceil(l.len / STEP));
    let prev: { x: number; y: number; z: number; nx: number; nz: number; d: number } | null = null;
    let u = 0, nextPier = 30;
    for (let i = 0; i <= n; i++) {
      const q = at(l, (l.len * i) / n);
      const d = S.d(q.x, q.z);
      const cur = { x: q.x, z: q.z, y: y0 + f.level(q.x, q.z), nx: q.dz, nz: -q.dx, d };
      const out = Math.abs(q.x) > f.hw || Math.abs(q.z) > f.hd;
      if (prev && !out && (prev.d < 1 || d < 1)) {
        const A = prev, B = cur, L = Math.hypot(B.x - A.x, B.z - A.z);
        const T = car ? Math.min(1.9, 0.5 + 0.12 * Math.max(0, -Math.min(A.d, B.d))) : 0.35; // 거더 두께
        const pt = (p: typeof A, o: number, dy: number) => [p.x + p.nx * o, p.y + dy, p.z + p.nz * o];
        const c = l.cls === 3 ? GREY : hash2(li) > 0.5 ? GREY : STEEL;
        for (const s of [1, -1]) {
          const N = [A.nx * s, 0, A.nz * s];
          quad([pt(A, hw * s, 0.02), pt(B, hw * s, 0.02), pt(B, hw * s, -0.45), pt(A, hw * s, -0.45)], N, GREY);
          quad([pt(A, hw * s, -0.45), pt(B, hw * s, -0.45), pt(B, hw * 0.62 * s, -T), pt(A, hw * 0.62 * s, -T)], [A.nx * s * 0.6, -0.8, A.nz * s * 0.6], c);
          // 난간: 옆에 다른 상판이 이어지는 곳은 비움
          const mx = (A.x + B.x) / 2 + A.nx * hw * s, mz = (A.z + B.z) / 2 + A.nz * hw * s;
          if (f.deck(mx, mz, li) > 0.4 && S.d(mx, mz) < 1.5) {
            const o = rp.length / 3, e = hw - 0.12;
            for (const [p, uu] of [[A, u], [B, u + L]] as const)
              for (const h of [0, 1.12]) {
                rp.push(...pt(p, e * s, 0.12 + h));
                rn.push(...N);
                rl.push(uu, h);
              }
            ri.push(o, o + 1, o + 3, o, o + 3, o + 2);
          }
        }
        quad([pt(A, -hw * 0.62, -T), pt(B, -hw * 0.62, -T), pt(B, hw * 0.62, -T), pt(A, hw * 0.62, -T)], [0, -1, 0], DARK);
        // 멀리서도 상판이 이어져 보이게 바로 밑에 한 겹
        quad([pt(A, -hw, -0.12), pt(B, -hw, -0.12), pt(B, hw, -0.12), pt(A, hw, -0.12)], [0, 1, 0], [0.1, 0.1, 0.105]);
        u += L;
        if (car && u > nextPier && d < -8 && cur.y > 0.9) {
          nextPier = u + 46;
          const w = hw * 0.56, t = l.cls === 3 ? 1.5 : 0.9, y1 = cur.y - T, yb = WATER_Y - 3;
          const ux = q.dx, uz = q.dz;
          const P = (a: number, b: number, y: number) => [q.x + cur.nx * a + ux * b, y, q.z + cur.nz * a + uz * b];
          for (const [a, b, N] of [[1, 0, [cur.nx, 0, cur.nz]], [-1, 0, [-cur.nx, 0, -cur.nz]], [0, 1, [ux, 0, uz]], [0, -1, [-ux, 0, -uz]]] as [number, number, number[]][]) {
            const e = a ? [[a * w, -t], [a * w, t]] : [[-w, b * t], [w, b * t]];
            quad([P(e[0][0], e[0][1], yb), P(e[1][0], e[1][1], yb), P(e[1][0], e[1][1], y1), P(e[0][0], e[0][1], y1)], N, GREY);
          }
        }
      }
      prev = out ? null : cur;
    }
  }
  const g = new THREE.Group();
  const mk = (p: number[], n: number[], i: number[], m: THREE.Material, x: string, a: number[], k: number) => {
    if (!i.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
    geo.setAttribute(x, new THREE.Float32BufferAttribute(a, k));
    geo.setIndex(i);
    const me = new THREE.Mesh(geo, m);
    me.castShadow = m === concrete;
    me.receiveShadow = true;
    me.matrixAutoUpdate = false;
    g.add(me);
  };
  mk(pos, nor, idx, concrete, "aR", col, 3);
  const rail = railMaterial();
  mk(rp, rn, ri, rail, "aL", rl, 2);
  g.userData.dispose = () => rail.dispose();
  return g;
}
const hash2 = (i: number) => ((Math.imul(i + 7, 2654435761) >>> 0) % 1000) / 1000;
