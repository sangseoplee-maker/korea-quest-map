/**
 * 명소 모형에 딸린 각진 나무(지도에서 멀리 보는 용)를 거리용 나무로 바꿔 심기.
 * 줄기(GB_bark)를 밑동부터 이어 올라가며 한 그루씩 가려내고, 잎 조각이 솔잎인지에 따라 소나무·느티나무로 정함.
 * 모형은 그대로 두고 나무 조각만 숨긴 복사본을 씀 (걷기가 끝나면 되돌림).
 */
import * as THREE from "three";
import { hash } from "./field";
import type { Item } from "./layout";

const LEAF = /^GB_(leaf|pine|hPine)$/;
interface Tree {
  x: number;
  z: number;
  y: number;
  top: number;
  pts: THREE.Vector3[];
  pine: number;
  n: number;
}

export interface Replant {
  items: Item[];
  /** 숨긴 원본과 나무를 뺀 나머지 */
  meshes: { src: THREE.Mesh; rest: THREE.Mesh | null }[];
}

export function replant(root: THREE.Object3D, out: Replant) {
  const bark: THREE.Mesh[] = [], leaf: THREE.Mesh[] = [];
  for (const o of root.children) {
    const m = o as THREE.Mesh;
    if (!m.isMesh) continue;
    const c = m.name ? "" : ((m.material as THREE.MeshStandardMaterial).color?.getHexString() ?? ""); // 이름 없이 색만 있는 옛 모형 (탑골공원)
    if (m.name === "GB_bark" || c === "6a4a33") bark.push(m);
    else if (LEAF.test(m.name) || c === "4f8a3c") leaf.push(m);
  }
  if (!bark.length || !leaf.length) return;
  const base = root.getWorldPosition(new THREE.Vector3()).y;
  // 줄기 점을 아래부터: 가까운 나무에 이어지면 그 나무, 땅 가까이면 새 나무
  const seen = new Set<string>(), pts: THREE.Vector3[] = [];
  for (const m of bark) {
    const p = m.geometry.getAttribute("position"), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      const k = v.toArray().map((q) => Math.round(q * 5)).join();
      if (seen.has(k)) continue;
      seen.add(k);
      pts.push(v.clone());
    }
  }
  pts.sort((a, b) => a.y - b.y);
  const trees: Tree[] = [];
  for (const p of pts) {
    let best: Tree | null = null, bd = 1.5;
    for (const t of trees) {
      if (Math.hypot(t.x - p.x, t.z - p.z) > 9) continue;
      for (let i = t.pts.length - 1; i >= 0; i--) {
        const q = t.pts[i], d = Math.hypot(q.x - p.x, (q.y - p.y) * 0.45, q.z - p.z);
        if (d < bd) {
          bd = d;
          best = t;
        }
      }
    }
    if (best) best.pts.push(p);
    else if (p.y < base + 2.2) trees.push({ x: p.x, z: p.z, y: p.y, top: p.y, pts: [p], pine: 0, n: 0 });
  }
  for (const t of trees) {
    // 밑동 가운데
    const b = t.pts.filter((p) => p.y < t.y + 0.5);
    t.x = b.reduce((s, p) => s + p.x, 0) / b.length;
    t.z = b.reduce((s, p) => s + p.z, 0) / b.length;
  }
  const owner = (x: number, y: number, z: number) => {
    let r: Tree | null = null, bd = 5.2;
    for (const t of trees) {
      const e = t.pts[t.pts.length - 1], d = Math.min(Math.hypot(e.x - x, e.z - z), Math.hypot(t.x - x, t.z - z));
      if (d < bd && y > t.y + 1.3) {
        bd = d;
        r = t;
      }
    }
    return r;
  };
  for (const m of leaf) {
    const g = m.geometry, p = g.getAttribute("position"), ix = g.index, n = (ix ? ix.count : p.count) / 3;
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], keep: number[] = [];
    for (let t = 0; t < n; t++) {
      const id = [0, 1, 2].map((k) => (ix ? ix.getX(t * 3 + k) : t * 3 + k));
      id.forEach((k, j) => v[j].fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld));
      const o = owner((v[0].x + v[1].x + v[2].x) / 3, (v[0].y + v[1].y + v[2].y) / 3, (v[0].z + v[1].z + v[2].z) / 3);
      if (!o) {
        keep.push(...id);
        continue;
      }
      o.n++;
      if (/pine/i.test(m.name)) o.pine++;
      o.top = Math.max(o.top, v[0].y, v[1].y, v[2].y);
    }
    out.meshes.push({ src: m, rest: part(m, keep) });
  }
  for (const m of bark) {
    // 이름 없는 모형은 의자 같은 나무 살림도 한 덩어리라, 나무에서 먼 조각은 남김
    const g = m.geometry, p = g.getAttribute("position"), ix = g.index, n = m.name ? 0 : (ix ? ix.count : p.count) / 3, keep: number[] = [];
    const v = new THREE.Vector3();
    for (let t = 0; t < n; t++) {
      const id = [0, 1, 2].map((k) => (ix ? ix.getX(t * 3 + k) : t * 3 + k));
      v.fromBufferAttribute(p, id[0]).applyMatrix4(m.matrixWorld);
      if (!trees.some((q) => q.n && q.pts.some((e) => Math.hypot(e.x - v.x, e.z - v.z) < 0.4 && Math.abs(e.y - v.y) < 0.4))) keep.push(...id);
    }
    out.meshes.push({ src: m, rest: part(m, keep) });
  }
  for (const t of trees) {
    if (!t.n) continue;
    const pine = t.pine * 2 > t.n, h = hash(Math.round(t.x * 13 + t.z * 7)), H = t.top - t.y;
    const k = pine ? (h < 0.5 ? "t_pine0" : "t_pine1") : "t_zelkova0";
    out.items.push({ k, x: t.x, y: t.y - 0.05, z: t.z, ry: h * 40, s: Math.max(0.45, Math.min(1.5, H / (pine ? 9 : 11.4))), a: [pine ? 2 : 1, h, 1, 0], t: [1, 1, 1] });
  }
}

/** 모형 조각에서 고른 삼각형만 담은 복사본 */
function part(m: THREE.Mesh, keep: number[]) {
  if (!keep.length) return null;
  const q = new THREE.BufferGeometry();
  for (const k of Object.keys(m.geometry.attributes)) q.setAttribute(k, m.geometry.getAttribute(k));
  q.setIndex(keep);
  q.computeBoundingSphere();
  const r = new THREE.Mesh(q, m.material);
  r.name = m.name;
  r.castShadow = r.receiveShadow = true;
  r.applyMatrix4(m.matrixWorld);
  return r;
}
