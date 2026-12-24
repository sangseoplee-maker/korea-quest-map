/** 건물 옥상: 난간 안쪽 바닥(초록 방수·콘크리트)과 물탱크·옥탑. 비탈에서 내려다볼 때 보임 */
import * as THREE from "three";
import { hash, type StreetField } from "./field";
import { streetMaterial } from "./lit";

export function roofMaterial() {
  return streetMaterial({
    key: "roof",
    vertHead: "attribute vec3 aR; varying vec3 vR;",
    vertEnd: "vR = aR;",
    fragHead: "varying vec3 vR;",
    frag: `
  float n = fbm(vW.xz * 0.6), n2 = vn(vW.xz * 3.1 + vW.y);
  diffuseColor.rgb = vR * (0.72 + 0.4 * n) * (0.9 + 0.2 * n2);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.83, 0.88), uSnow * 0.9 * step(0.5, (vec4(normal, 0.0) * viewMatrix).y));
  sRough = 0.92; sSpec = 0.03;`,
  }, { side: THREE.DoubleSide });
}
// 달동네 지붕: 파랑·청록·주황·분홍 방수 페인트
const PAS = [[0.05, 0.19, 0.4], [0.06, 0.27, 0.36], [0.07, 0.24, 0.16], [0.42, 0.14, 0.06], [0.34, 0.33, 0.31], [0.09, 0.3, 0.45], [0.4, 0.2, 0.18]];
export function buildRoofs(f: StreetField, ids: number[], heightAt: (x: number, z: number) => number, y0: number, mat: THREE.Material) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
  const C = [[0.045, 0.16, 0.085], [0.05, 0.17, 0.10], [0.24, 0.235, 0.225], [0.3, 0.295, 0.28], [0.19, 0.185, 0.18]];
  for (const i of ids) {
    if (f.pitch.has(i)) continue; // 비탈지붕 집은 village.ts
    const b = f.data.b[i];
    const H = Math.max(3.4, b[0]);
    const P: THREE.Vector2[] = [];
    let cx = 0, cz = 0;
    for (let k = 2; k + 1 < b.length; k += 2) {
      P.push(new THREE.Vector2(b[k], b[k + 1]));
      cx += b[k];
      cz += b[k + 1];
    }
    if (P.length < 3) continue;
    cx /= P.length;
    cz /= P.length;
    const y = y0 + f.base(i, heightAt) + H - (H > 7 ? 0.75 : 0.02);
    let tri: number[][];
    try {
      tri = THREE.ShapeUtils.triangulateShape(P, []);
    } catch {
      continue;
    }
    const lk = f.zone(cx, cz).look;
    const c = lk === "pastel" || lk === "white" ? PAS[Math.floor(hash(i * 7) * PAS.length)] : H < 24 ? C[Math.floor(hash(i * 7) * 5)] : C[2 + Math.floor(hash(i * 7) * 3)];
    const v = pos.length / 3;
    for (const p of P) {
      pos.push(p.x, y, p.y);
      nor.push(0, 1, 0);
      col.push(...c);
    }
    for (const t of tri) {
      const [A, B, D] = t.map((q) => P[q]);
      const w = (B.x - A.x) * (D.y - A.y) - (B.y - A.y) * (D.x - A.x);
      idx.push(v + t[0], v + (w < 0 ? t[1] : t[2]), v + (w < 0 ? t[2] : t[1]));
    }
    // 옥탑방·물탱크
    if (H > 8 && f.building(cx, cz) === i && hash(i * 23) < 0.75) {
      const s = hash(i * 31) < 0.14 ? 0.85 : 1.4 + hash(i * 29) * 1.2, h = hash(i * 31) < 0.14 ? 1.7 : 2.4, a = Math.atan2(P[1].y - P[0].y, P[1].x - P[0].x);
      const ca = Math.cos(a), sa = Math.sin(a);
      const tank = hash(i * 31) < 0.14;
      const cc = tank ? [0.34, 0.27, 0.07] : [0.33, 0.32, 0.3];
      const q = [[-s, -s * 1.3], [s, -s * 1.3], [s, s * 1.3], [-s, s * 1.3]].map(([u, w]) => [cx + u * ca - w * sa, cz + u * sa + w * ca]);
      for (let e = 0; e < 4; e++) {
        const A = q[e], B = q[(e + 1) % 4];
        const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
        const n = [(B[1] - A[1]) / L, 0, -(B[0] - A[0]) / L];
        const o = pos.length / 3;
        pos.push(A[0], y, A[1], B[0], y, B[1], B[0], y + h, B[1], A[0], y + h, A[1]);
        for (let k = 0; k < 4; k++) {
          nor.push(...n);
          col.push(...cc);
        }
        idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
      }
      const o = pos.length / 3;
      for (const p of q) {
        pos.push(p[0], y + h, p[1]);
        nor.push(0, 1, 0);
        col.push(...cc);
      }
      idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("aR", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  return m;
}
