/**
 * 기와를 한 장씩 얹는 지붕: 암키와·수키와·막새를 실제 물매·처마 곡선을 따라 한 장씩 놓음(인스턴싱).
 * 지붕 모양은 src/data/tiledRoofs.json 한 곳 — 서까래·마루를 짓는 블렌더 쪽(scripts/blender/tiled_roof.py)도 같은 값·같은 식을 씀.
 * 기와 한 장의 모양은 glb 의 TileSu·TileAm·TileSuMak·TileAmMak 노드 (원점 = 아래 끝 가운데, +z = 물매 아래쪽).
 */
import * as THREE from "three";
import SPEC from "@/data/tiledRoofs.json";
import type { GlbPart } from "./glbModel";

interface Block {
  ax: string;
  a0: number;
  a1: number;
  c: number;
  b: number;
  H: number;
  e0: string;
  e1: string;
  i0?: number;
  i1?: number;
  g?: number;
  sag: number[];
  y?: number;
}
interface Spec {
  ye: number;
  D: number;
  flare: number;
  pitch: number;
  blocks: Block[];
  corners: number[][];
}
export type RoofName = Exclude<keyof typeof SPEC, "//">;

const yv = (t: number) => 0.54 * t + 0.46 * t * t;
const pq = (b: Block, x: number, z: number): [number, number] => (b.ax === "x" ? [x, z - b.c] : [z, x - b.c]);
const xz = (b: Block, p: number, q: number): [number, number] => (b.ax === "x" ? [p, b.c + q] : [b.c + q, p]);
const inside = (b: Block, x: number, z: number) => {
  const [p, q] = pq(b, x, z);
  return p >= b.a0 - 1e-6 && p <= b.a1 + 1e-6 && Math.abs(q) <= b.b + 1e-6;
};
/** 처마 0 → 용마루 1 */
const slopeT = (b: Block, p: number, q: number) => {
  let v = 1 - Math.abs(q) / b.b;
  for (const [e, d, i] of [[b.e0, p - b.a0, b.i0 ?? b.b], [b.e1, b.a1 - p, b.i1 ?? b.b]] as [string, number, number][]) if (e === "hip" || (e === "hipgable" && d < b.g!)) v = Math.min(v, d / i);
  return v;
};
const rise = (b: Block, p: number, q: number, t = slopeT(b, p, q)) => {
  const u = Math.max(0, Math.min(1, t)), s = Math.max(-1, Math.min(1, (p - b.sag[0]) / b.sag[1]));
  return b.H * yv(u) + b.sag[2] * s * s * u * u + (b.y ?? 0);
};
/** 추녀 솟음·안허리 */
function corner(o: Spec, x: number, z: number): [number, number, number] {
  let X = 0, Y = 0, Z = 0;
  for (const [cx, cz, sx, sz, L] of o.corners) {
    const dx = Math.max(0, (x - cx) * sx), dz = Math.max(0, (z - cz) * sz), g1 = Math.max(0, 1 - dx / o.D) ** 2.2, g2 = Math.max(0, 1 - dz / o.D) ** 2.2;
    Y += L * g1 * g2;
    X -= sx * o.flare * g2 * Math.max(0, 1 - dx / 2.6) ** 2;
    Z -= sz * o.flare * g1 * Math.max(0, 1 - dz / 2.6) ** 2;
  }
  return [X, Y, Z];
}

export interface TileOpt {
  /** 기와 한 장이 드러나는 길이 (m) — 지도에서는 길게 놓아 장수를 줄임 */
  len?: number;
  /** 기와 빛깔 (낮) */
  tones?: string[];
  /** 암키와를 수키와보다 얼마나 어둡게 (골이 또렷해짐) */
  valley?: number;
  mats: { tile: THREE.Material; mak: THREE.Material };
}

/** 지붕 하나의 기와 */
export function tileRoof(name: RoofName, parts: GlbPart[], o: TileOpt): THREE.Group {
  const S = SPEC[name] as Spec, g = new THREE.Group(), len = o.len ?? 0.3, B = S.blocks;
  const tones = (o.tones ?? ["#6c6b68", "#777571", "#827f79", "#605f5e", "#8c877e", "#716d66", "#565655"]).map((c) => new THREE.Color(c));
  const at = (b: Block, p: number, q: number, t?: number) => {
    const [x, z] = xz(b, p, q), [X, Y, Z] = corner(S, x, z);
    return new THREE.Vector3(x + X, S.ye + rise(b, p, q, t) + Y, z + Z);
  };
  /** 이 자리에서 이 지붕이 맨 위인가 (회첨에서 다른 지붕 속으로 들어간 기와는 뺌) */
  const shown = (b: Block, x: number, z: number, h: number) => B.every((k) => k === b || !inside(k, x, z) || rise(k, ...pq(k, x, z)) <= h + 0.02);
  type Put = { m: THREE.Matrix4; c: THREE.Color };
  const out: Record<string, Put[]> = { TileSu: [], TileAm: [], TileSuMak: [], TileAmMak: [] };
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), c0 = new THREE.Color();
  let seed = name.length * 131;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  /** 기와 한 줄: 처마에서 위로. f(t) = 물매 위 점, t0~t1. side = 옆줄 방향 */
  const course = (b: Block, f: (t: number) => { v: THREE.Vector3; x: number; z: number; h: number }, t1: number, across: THREE.Vector3, su: boolean) => {
    if (t1 < 0.03) return;
    const N = 24, P = Array.from({ length: N + 1 }, (_, k) => f((t1 * k) / N)), D = [0];
    for (let k = 1; k <= N; k++) D.push(D[k - 1] + P[k].v.distanceTo(P[k - 1].v));
    const L = D[N], n = Math.max(1, Math.round(L / len)), step = L / n;
    const get = (s: number) => {
      let k = 1;
      while (k < N && D[k] < s) k++;
      const u = (s - D[k - 1]) / Math.max(1e-6, D[k] - D[k - 1]);
      return { v: P[k - 1].v.clone().lerp(P[k].v, u), x: P[k - 1].x + (P[k].x - P[k - 1].x) * u, z: P[k - 1].z + (P[k].z - P[k - 1].z) * u, h: P[k - 1].h + (P[k].h - P[k - 1].h) * u };
    };
    const line = rnd(); // 줄마다 조금씩 다른 때
    for (let i = 0; i < n; i++) {
      const a = get(i * step), e = get((i + 1) * step), mx = (a.x + e.x) / 2, mz = (a.z + e.z) / 2;
      if (!shown(b, mx, mz, (a.h + e.h) / 2)) continue;
      Z.subVectors(a.v, e.v).normalize(); // 아래쪽
      X.copy(across).addScaledVector(Z, -across.dot(Z)).normalize();
      Y.crossVectors(Z, X).normalize();
      const jx = (rnd() - 0.5) * 0.014, lie = su ? 0.03 : 0.012;
      const m = new THREE.Matrix4().makeBasis(X, Y.clone(), Z.clone().multiplyScalar(step));
      m.setPosition(a.v.x + X.x * jx + Y.x * lie, a.v.y + X.y * jx + Y.y * lie, a.v.z + X.z * jx + Y.z * lie);
      const c = c0.clone().copy(tones[Math.floor((line * 0.35 + rnd() * 0.65) * tones.length) % tones.length]).multiplyScalar(0.86 + rnd() * 0.24 - (su ? 0 : (o.valley ?? 0.12)));
      out[su ? "TileSu" : "TileAm"].push({ m, c });
      if (i === 0) {
        const q = new THREE.Matrix4().makeBasis(X, Y.clone(), Z.clone());
        q.setPosition(m.elements[12] + Y.x * (su ? 0.02 : 0), m.elements[13] + Y.y * (su ? 0.02 : 0), m.elements[14] + Y.z * (su ? 0.02 : 0));
        out[su ? "TileSuMak" : "TileAmMak"].push({ m: q, c: c.clone().multiplyScalar(0.92) });
      }
    }
  };
  for (const b of B) {
    const iA = b.i0 ?? b.b, iB = b.i1 ?? b.b, hipA = b.e0 === "hip" || b.e0 === "hipgable", hipB = b.e1 === "hip" || b.e1 === "hipgable";
    // 긴 두 면
    const L = b.a1 - b.a0, n = Math.max(2, Math.round(L / (S.pitch / 2)) & ~1), st = L / n;
    for (const sd of [1, -1]) {
      const across = b.ax === "x" ? new THREE.Vector3(sd, 0, 0) : new THREE.Vector3(0, 0, -sd);
      for (let i = 1; i < n; i++) {
        const p = b.a0 + i * st, su = i % 2 === 1;
        let t1 = 1;
        const cutE = (kind: string, d: number, ii: number) => {
          if (kind === "hip") t1 = Math.min(t1, d / ii);
          else if (kind === "hipgable" && d < b.g!) t1 = Math.min(t1, d / ii);
        };
        if (hipA) cutE(b.e0, p - b.a0, iA);
        if (hipB) cutE(b.e1, b.a1 - p, iB);
        course(b, (t) => {
          const q = sd * b.b * (1 - t), [x, z] = xz(b, p, q);
          return { v: at(b, p, q, t), x, z, h: rise(b, p, q, t) };
        }, t1, across, su);
      }
    }
    // 옆면 (합각 밑·우진각)
    for (const [kind, end, ii] of [[b.e0, 0, iA], [b.e1, 1, iB]] as [string, number, number][]) {
      if (kind !== "hip" && kind !== "hipgable") continue;
      const m = Math.max(2, Math.round((2 * b.b) / (S.pitch / 2)) & ~1), sq = (2 * b.b) / m, top = kind === "hip" ? 1 : (b.g! + 0.42) / ii;
      const s = end ? 1 : -1, across = b.ax === "x" ? new THREE.Vector3(0, 0, -s) : new THREE.Vector3(s, 0, 0);
      for (let i = 1; i < m; i++) {
        const q = -b.b + i * sq, t1 = Math.min(top, 1 - Math.abs(q) / b.b);
        course(b, (t) => {
          const p = end ? b.a1 - ii * t : b.a0 + ii * t, [x, z] = xz(b, p, q);
          return { v: at(b, p, q, t), x, z, h: rise(b, p, q, t) };
        }, t1, across, i % 2 === 1);
      }
    }
  }
  // 너새: 박공 가장자리를 따라 바깥을 보고 놓인 수키와와 막새
  for (const b of B)
    for (const end of [0, 1]) {
      const kind = end ? b.e1 : b.e0;
      if (kind !== "hipgable" && !(kind === "gable" && b.b > 0.6)) continue;
      const i = (end ? b.i1 : b.i0) ?? b.b, gg = kind === "gable" ? 0 : b.g!, e = end ? b.a1 - gg : b.a0 + gg, s = end ? 1 : -1, t0 = gg / i;
      const N = 30, P = [1, -1].map((sd) => Array.from({ length: N + 1 }, (_, k) => at(b, e, sd * b.b * (1 - (t0 + ((0.97 - t0) * k) / N)), t0 + ((0.97 - t0) * k) / N)));
      for (const L of P) {
        let left = S.pitch * 0.5;
        for (let k = 1; k <= N; k++) {
          const d = L[k].distanceTo(L[k - 1]);
          for (; left <= d; left += S.pitch * 0.94) {
            const v = L[k - 1].clone().lerp(L[k], left / d), up = new THREE.Vector3().subVectors(L[k], L[k - 1]).normalize();
            Z.set(b.ax === "x" ? s : 0, -0.16, b.ax === "x" ? 0 : s).normalize();
            X.copy(up).addScaledVector(Z, -up.dot(Z)).normalize();
            Y.crossVectors(Z, X);
            if (Y.y < 0) {
              X.negate();
              Y.negate();
            }
            const c = tones[Math.floor(rnd() * tones.length)].clone().multiplyScalar(0.9 + rnd() * 0.2), q = new THREE.Matrix4().makeBasis(X, Y, Z.clone().multiplyScalar(0.42)), w = new THREE.Matrix4().makeBasis(X, Y, Z);
            v.addScaledVector(Z, 0.05).addScaledVector(Y, 0.035);
            out.TileSu.push({ m: q.setPosition(v), c });
            out.TileSuMak.push({ m: w.setPosition(v.x + Y.x * 0.02, v.y + Y.y * 0.02, v.z + Y.z * 0.02), c });
          }
          left -= d;
        }
      }
    }
  for (const [node, L] of Object.entries(out)) {
    if (!L.length) continue;
    for (const part of parts.filter((p) => p.node === node)) {
      const mk = part.mat === "CW_mak", mesh = new THREE.InstancedMesh(part.geo, mk ? o.mats.mak : o.mats.tile, L.length);
      L.forEach((q, i) => {
        mesh.setMatrixAt(i, q.m);
        mesh.setColorAt(i, q.c);
      });
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.lmPart = true;
      mesh.name = part.mat;
      mesh.computeBoundingSphere();
      g.add(mesh);
    }
  }
  return g;
}
