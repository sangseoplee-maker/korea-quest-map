/**
 * 블렌더 한옥 지붕 부품(public/models/hanok-roofs.glb, scripts/blender/hanok_roofs.py)으로 OSM 전통건축 바닥을 한옥으로 그림
 * — 궁궐 전각·행각, 종묘, 북촌 한옥 등 (예전엔 상자 벽 + 납작한 지붕이라 '미흡'하던 것).
 *
 * 건물마다 바닥을 가장 작은 돌린 네모(OBB)로 보고(ㄱ·ㄷ자처럼 비면 네모 몇 개로 나눔) 바닥 = 처마 둘레로 삼아
 * 기단(화강석)·기둥·창호/회벽·창방 단청·공포(궁궐)를 짓고, 지붕은 블렌더 부품을 인스턴싱으로 얹음:
 * 팔작(끝 토막 둘 + 늘인 가운데 토막, 궁궐은 잡상), 길고 좁으면 맞배(행각·긴 집).
 * 부품은 처마 반깊이 7.5m로 지었으니 건물 반깊이에 맞춰 통째로 줄이고(s), 가운데 토막만 길이대로 늘림(기와골 무늬 u도 같이).
 * 궁궐(경내 h 안) = 붉은 기둥·단청·공포, 그 밖(북촌 등) = 나무 기둥·흰 회벽·창살, 단청 없음.
 */
import * as THREE from "three";
import { Batch, makeKit } from "./dioramaKit";
import { canvasTex, loadGlb, glbCached, type GlbPart } from "./glbModel";

export const HANOK_KIT = "hanok-roofs.glb";
const B0 = 7.5; // 부품의 처마 반깊이
const E0 = 1.9; // 맞배 끝 내민 길이 (부품 크기)

/** HK_* 재질 이름 → three.js 재질 (dioramaKit 무늬 + 정자용 몇 가지) */
export function hanokMats(night: boolean): Record<string, THREE.Material> {
  const kit = makeKit(night);
  const { m, M } = kit;
  const teal = canvasTex(128, 256, (x) => {
    // 향원정 창살: 붉은 틀 + 청록 바탕에 밝은 살 무늬
    x.fillStyle = "#7c2a1f";
    x.fillRect(0, 0, 128, 256);
    x.fillStyle = "#1f6f66";
    x.fillRect(8, 8, 112, 240);
    x.strokeStyle = "#7fc4b4";
    x.lineWidth = 2;
    for (let i = 1; i < 7; i++) {
      x.beginPath();
      x.moveTo(8 + i * 16, 8);
      x.lineTo(8 + i * 16, 248);
      x.stroke();
    }
    for (let j = 1; j < 15; j++) {
      x.beginPath();
      x.moveTo(8, 8 + j * 16);
      x.lineTo(120, 8 + j * 16);
      x.stroke();
    }
    x.fillStyle = "#7c2a1f";
    x.fillRect(62, 0, 4, 256);
  });
  const house = canvasTex(128, 256, (x) => {
    // 여염집 창살: 나무 틀 + 한지 + 가는 살
    x.fillStyle = "#6b4a32";
    x.fillRect(0, 0, 128, 256);
    x.fillStyle = "#efe6d0";
    x.fillRect(9, 9, 110, 238);
    x.strokeStyle = "#8a6646";
    x.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      x.beginPath();
      x.moveTo(9 + (i * 110) / 6, 9);
      x.lineTo(9 + (i * 110) / 6, 247);
      x.stroke();
    }
    for (let j = 1; j < 12; j++) {
      x.beginPath();
      x.moveTo(9, 9 + (j * 238) / 12);
      x.lineTo(119, 9 + (j * 238) / 12);
      x.stroke();
    }
    x.fillStyle = "#6b4a32";
    x.fillRect(62, 0, 4, 256);
  });
  const floor = canvasTex(128, 128, (x) => {
    x.fillStyle = "#7a5638";
    x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 8; i++) {
      x.fillStyle = i % 2 ? "#86603f" : "#6f4d32";
      x.fillRect(i * 16 + 1, 0, 14, 128);
    }
  });
  const latticeLit = night ? { emissive: new THREE.Color("#ffb45e"), emissiveMap: teal, emissiveIntensity: 0.6 } : {};
  return {
    HK_Tile: m.tile,
    HK_Ridge: m.ridge,
    HK_RidgeCap: m.ridgeCap,
    HK_Soffit: m.soffit,
    HK_Rim: m.rim,
    HK_Gable: m.gable,
    HK_Band: m.band,
    HK_Bracket: m.bracket,
    HK_Column: m.column,
    HK_Lattice: m.lattice,
    HK_LatticeTeal: M("#ffffff", teal, latticeLit),
    HK_LatticeHouse: M("#ffffff", house),
    HK_Plaster: m.plaster,
    HK_Granite: m.granite,
    HK_Ashlar: m.ashlar,
    HK_Paving: m.paving,
    HK_Stone: m.stoneLight,
    HK_Wood: m.wood,
    HK_Floor: M("#ffffff", floor),
    HK_Grass: M("#5f8a3c", undefined, { roughness: 1 }),
    HK_Pine: M("#2f5a30", undefined, { roughness: 1 }),
    HK_Bark: M("#5a4434", undefined, { roughness: 1 }),
    HK_White: M("#f2f1ec", undefined, { roughness: 0.6 }),
    HK_Bronze: M("#6b6452", undefined, { roughness: 0.5, metalness: 0.4 }),
    HK_Dark: m.dark,
  };
}

/** glb 조각 복제 + v 뒤집기 (블렌더 UV를 dioramaKit 무늬 방향 그대로) */
export function hanokGeo(p: GlbPart) {
  const g = p.geo.clone();
  const uv = g.getAttribute("uv") as THREE.BufferAttribute | undefined;
  if (uv) {
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    uv.needsUpdate = true;
  }
  return g;
}

// ───────────────────────── 바닥 → 네모 ─────────────────────────

/** 한 채: 가운데·긴 축 각도(x=동, z=남 평면에서 atan2(z, x))·반길이 A ≥ 반깊이 B */
type Unit = { cx: number; cz: number; ang: number; A: number; B: number };

function inPoly(x: number, z: number, p: number[], off = 0) {
  let c = false;
  for (let i = off, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

function polyArea(p: number[]) {
  let a = 0;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1];
  return Math.abs(a) / 2;
}

/** 가장 작은 돌린 네모 (변 방향마다 재 봄) */
function obb(p: number[]): Unit {
  let best: Unit | null = null;
  let bestA = Infinity;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length;
    const dx = p[j] - p[i], dz = p[j + 1] - p[i + 1];
    if (dx * dx + dz * dz < 0.01) continue;
    const t = Math.atan2(dz, dx);
    const ux = Math.cos(t), uz = Math.sin(t);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let k = 0; k < p.length; k += 2) {
      const u = p[k] * ux + p[k + 1] * uz, v = -p[k] * uz + p[k + 1] * ux;
      u0 = Math.min(u0, u);
      u1 = Math.max(u1, u);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
    }
    const area = (u1 - u0) * (v1 - v0);
    if (area < bestA) {
      bestA = area;
      const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
      best = { cx: mu * ux - mv * uz, cz: mu * uz + mv * ux, ang: t, A: (u1 - u0) / 2, B: (v1 - v0) / 2 };
    }
  }
  const b = best!;
  if (b.B > b.A) return { cx: b.cx, cz: b.cz, ang: b.ang + Math.PI / 2, A: b.B, B: b.A };
  return b;
}

/** ㄱ·ㄷ·ㅁ자처럼 네모를 많이 비운 바닥: 네모 칸으로 찍어 큰 네모부터 떼어 냄 */
function decompose(p: number[], o: Unit): Unit[] {
  const cs = Math.max(0.8, Math.sqrt((4 * o.A * o.B) / 5000));
  const nu = Math.max(1, Math.ceil((2 * o.A) / cs)), nv = Math.max(1, Math.ceil((2 * o.B) / cs));
  const ux = Math.cos(o.ang), uz = Math.sin(o.ang);
  const g = new Uint8Array(nu * nv);
  let filled = 0;
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const lu = -o.A + (i + 0.5) * cs, lv = -o.B + (j + 0.5) * cs;
      if (inPoly(o.cx + lu * ux - lv * uz, o.cz + lu * uz + lv * ux, p)) {
        g[j * nu + i] = 1;
        filled++;
      }
    }
  const out: Unit[] = [];
  let covered = 0;
  const hgt = new Int32Array(nu);
  while (out.length < 8 && covered < filled * 0.92) {
    // 히스토그램으로 가장 큰 빈 네모 찾기
    hgt.fill(0);
    let bA = 0, bi0 = 0, bi1 = 0, bj0 = 0, bj1 = 0;
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) hgt[i] = g[j * nu + i] === 1 ? hgt[i] + 1 : 0;
      const st: number[] = [];
      for (let i = 0; i <= nu; i++) {
        const h = i < nu ? hgt[i] : 0;
        while (st.length && hgt[st[st.length - 1]] >= h) {
          const top = st.pop()!;
          const hh = hgt[top];
          const left = st.length ? st[st.length - 1] + 1 : 0;
          const a = hh * (i - left);
          if (a > bA && hh > 0) {
            bA = a;
            bi0 = left;
            bi1 = i - 1;
            bj1 = j;
            bj0 = j - hh + 1;
          }
        }
        st.push(i);
      }
    }
    const wu = (bi1 - bi0 + 1) * cs, wv = (bj1 - bj0 + 1) * cs;
    if (!bA || Math.min(wu, wv) < 2.4) break;
    for (let j = bj0; j <= bj1; j++) for (let i = bi0; i <= bi1; i++) g[j * nu + i] = 2;
    covered += bA;
    const mu = -o.A + ((bi0 + bi1 + 1) / 2) * cs, mv = -o.B + ((bj0 + bj1 + 1) / 2) * cs;
    const cx = o.cx + mu * ux - mv * uz, cz = o.cz + mu * uz + mv * ux;
    out.push(wu >= wv ? { cx, cz, ang: o.ang, A: wu / 2, B: wv / 2 } : { cx, cz, ang: o.ang + Math.PI / 2, A: wv / 2, B: wu / 2 });
  }
  return out;
}

/** 바닥(평평한 [x, z, ...]) → 한옥 채들. 못 나누면 빈 배열(예전 상자로 그림) */
export function hanokUnits(p: number[]): Unit[] {
  if (p.length < 6) return [];
  const o = obb(p);
  if (o.B < 1.4) return [];
  const fill = polyArea(p) / (4 * o.A * o.B);
  if (fill >= 0.8) return [o];
  return decompose(p, o).filter((u) => u.B >= 1.4);
}

// ───────────────────────── 짓기 ─────────────────────────

export type HanokBld = { pts: number[]; palace: boolean; seed: number };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * 한옥 무리 짓기 (부품 glb를 이미 받았을 때). heightAt: 땅 높이.
 * 반환: 그룹 + 못 지은 건물 번호(예전 상자로 그릴 것)
 */
export function buildHanokKit(list: HanokBld[], parts: GlbPart[], heightAt: (x: number, z: number) => number, night: boolean) {
  const mats = hanokMats(night);
  const group = new THREE.Group();
  group.name = "hanokKit";
  const body = new Batch();
  const fallback: number[] = [];
  type Inst = { m: THREE.Matrix4; stretch?: number };
  const inst = new Map<string, Inst[]>();
  const push = (node: string, m: THREE.Matrix4, stretch?: number) => (inst.get(node) ?? inst.set(node, []).get(node)!).push({ m, stretch });
  const colsRed: THREE.Matrix4[] = [];
  const colsWood: THREE.Matrix4[] = [];
  const q = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const rotPi = new THREE.Matrix4().makeRotationY(Math.PI);

  list.forEach((bd, bi) => {
    const units = hanokUnits(bd.pts);
    if (!units.length) {
      fallback.push(bi);
      return;
    }
    for (const u of units) {
      const { A, B, cx, cz } = u;
      const ry = -u.ang; // three.js rotation.y: 부품 X → 긴 축
      const ux = Math.cos(u.ang), uz = Math.sin(u.ang);
      const W = (lx: number, lz: number): [number, number] => [cx + lx * ux - lz * uz, cz + lx * uz + lz * ux];
      const pal = bd.palace;
      const gable = (A / B > 3.2 && B < 6.5) || (!pal && A / B > 2.4);
      const s = B / B0;
      const c = 0.7 * B;
      const a = gable ? A - E0 * s : A - 0.3 * B;
      if (a < 0.8) continue;
      const g0 = Math.min(heightAt(cx, cz), heightAt(...W(a, c)), heightAt(...W(-a, -c)), heightAt(...W(a, -c)), heightAt(...W(-a, c)));
      const base = g0 - 0.3;
      const hb = pal ? (gable ? 0.75 : clamp(0.55 + 0.08 * B, 0.7, 1.6)) : 0.75;
      const colH = pal ? (gable ? clamp(2.3 + 0.2 * c, 2.5, 3.4) : clamp(2.3 + 0.3 * c, 2.6, 5.6)) : clamp(2.0 + 0.15 * c, 2.2, 2.9);
      const r = clamp(0.1 + 0.03 * B, 0.15, 0.4);
      const bh = pal && !gable && B > 3.4 ? clamp(0.22 * colH, 0.55, 1.3) : 0;
      const y0 = base + hb;
      const yTop = y0 + colH;
      // 기단
      const ext = 0.3 + 0.06 * B;
      body.box(2 * (a + ext), hb, 2 * (c + ext), mats.HK_Granite, cx, base, cz, ry, [(a + ext) / 1.2, hb / 0.6]);
      // 기둥
      const bay = pal ? 3.4 : 2.7;
      const nU = Math.max(1, Math.round((2 * a) / bay)), nV = Math.max(1, Math.round((2 * c) / bay));
      const cols = pal ? colsRed : colsWood;
      const col = (lx: number, lz: number) => {
        const [x, z] = W(lx, lz);
        cols.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y0, z), q.identity(), new THREE.Vector3(r, colH, r)));
      };
      for (let i = 0; i <= nU; i++) {
        col(-a + (2 * a * i) / nU, -c);
        col(-a + (2 * a * i) / nU, c);
      }
      for (let j = 1; j < nV; j++) {
        col(-a, -c + (2 * c * j) / nV);
        col(a, -c + (2 * c * j) / nV);
      }
      // 벽: 긴 면 = 창호(궁궐 전각은 문 전체, 행각·집은 아래 회벽 + 위 창), 짧은 면 = 회벽
      const bandH = Math.min(0.6, colH * 0.13);
      const fillH = colH - bandH;
      const lat = pal ? mats.HK_Lattice : mats.HK_LatticeHouse;
      const inset = 0.06;
      for (const sz of [-1, 1]) {
        const [x, z] = W(0, sz * (c - inset));
        const len = 2 * a - r * 1.4;
        if (pal && !gable) body.box(len, fillH, 0.18, lat, x, y0, z, ry, [len / 1.4, 1]);
        else {
          const lowH = fillH * 0.45;
          body.box(len, lowH, 0.22, mats.HK_Plaster, x, y0, z, ry, [len / 2.5, 0.5]);
          body.box(len, fillH - lowH, 0.16, lat, x, y0 + lowH, z, ry, [len / 1.4, 0.75]);
        }
      }
      for (const sx of [-1, 1]) {
        const [x, z] = W(sx * (a - inset), 0);
        const len = 2 * c - r * 1.4;
        body.box(len, fillH, 0.22, mats.HK_Plaster, x, y0, z, ry + Math.PI / 2, [len / 2.5, 1]);
      }
      // 창방 (단청 띠 / 집은 나무)
      const band = pal ? mats.HK_Band : mats.HK_Wood;
      const th = r * 1.25;
      for (const sz of [-1, 1]) {
        const [x, z] = W(0, sz * c);
        body.box(2 * a + th, bandH, th, band, x, yTop - bandH, z, ry, [(2 * a) / 4, 1]);
      }
      for (const sx of [-1, 1]) {
        const [x, z] = W(sx * a, 0);
        body.box(2 * c - th, bandH, th, band, x, yTop - bandH, z, ry + Math.PI / 2, [(2 * c) / 4, 1]);
      }
      // 공포 (궁궐 전각)
      if (bh > 0) {
        const bt = 0.35 + 0.05 * B;
        const o = 0.12;
        for (const sz of [-1, 1]) {
          const [x, z] = W(0, sz * (c + o));
          body.box(2 * (a + o) + bt, bh, bt, mats.HK_Bracket, x, yTop, z, ry, [(2 * a) / (bh * 2), 1]);
        }
        for (const sx of [-1, 1]) {
          const [x, z] = W(sx * (a + o), 0);
          body.box(2 * (c + o) - bt, bh, bt, mats.HK_Bracket, x, yTop, z, ry + Math.PI / 2, [(2 * c) / (bh * 2), 1]);
        }
      }
      // 지붕 (부품 원점 = 공포/창방 위)
      const Mb = new THREE.Matrix4().compose(new THREE.Vector3(cx, yTop + bh, cz), q.setFromAxisAngle(Y, ry), new THREE.Vector3(1, 1, 1));
      const S = new THREE.Matrix4().makeScale(s, s, s);
      const at = (x: number, flip: boolean) => {
        const m = Mb.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, 0));
        if (flip) m.multiply(rotPi);
        return m.multiply(S);
      };
      if (gable) {
        push("KitGable", at(a, false));
        push("KitGable", at(-a, true));
        push("KitMid", Mb.clone().multiply(new THREE.Matrix4().makeScale(2 * a, s, s)), (2 * a) / s);
      } else {
        const d = A - B;
        push("KitEnd", at(d, false));
        push("KitEnd", at(-d, true));
        if (pal) {
          push("KitJapsang", at(d, false));
          push("KitJapsang", at(-d, true));
        }
        if (d > 0.05) push("KitMid", Mb.clone().multiply(new THREE.Matrix4().makeScale(2 * d, s, s)), (2 * d) / s);
      }
    }
  });

  body.build(group);
  // 기둥 (인스턴싱)
  const colGeo = new THREE.CylinderGeometry(0.9, 1, 1, 8, 1, true).translate(0, 0.5, 0);
  for (const [list2, mat] of [
    [colsRed, mats.HK_Column],
    [colsWood, mats.HK_Wood],
  ] as const) {
    if (!list2.length) continue;
    const im = new THREE.InstancedMesh(colGeo, mat, list2.length);
    list2.forEach((m, i) => im.setMatrixAt(i, m));
    im.castShadow = true;
    im.receiveShadow = true;
    im.computeBoundingSphere();
    group.add(im);
  }
  // 지붕 부품 (부품 × 재질마다 인스턴싱 한 번)
  const stretchMats = new Map<THREE.Material, THREE.Material>();
  const stretchOf = (base: THREE.Material) => {
    let sm = stretchMats.get(base);
    if (sm) return sm;
    const st = base as THREE.MeshStandardMaterial;
    if (!st.map) return base;
    sm = st.clone();
    sm.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aStretch;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\n\tvMapUv.x *= aStretch;\n#endif");
    };
    sm.customProgramCacheKey = () => "hanokStretch";
    stretchMats.set(base, sm);
    return sm;
  };
  for (const p of parts) {
    const list2 = inst.get(p.node);
    if (!list2?.length) continue;
    const geo = hanokGeo(p);
    const mid = p.node === "KitMid";
    const base = mats[p.mat] ?? mats.HK_Tile;
    if (mid) geo.setAttribute("aStretch", new THREE.InstancedBufferAttribute(new Float32Array(list2.map((x) => x.stretch ?? 1)), 1));
    const im = new THREE.InstancedMesh(geo, mid ? stretchOf(base) : base, list2.length);
    list2.forEach((x, i) => im.setMatrixAt(i, x.m));
    im.castShadow = true;
    im.receiveShadow = true;
    im.computeBoundingSphere();
    group.add(im);
  }
  return { group, fallback };
}

/** 부품 glb: 받아 둔 것이 있으면 바로, 아니면 promise */
export function hanokKitParts(): GlbPart[] | Promise<GlbPart[]> {
  return glbCached(HANOK_KIT) ?? loadGlb(HANOK_KIT);
}
