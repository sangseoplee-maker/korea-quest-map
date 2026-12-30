/**
 * '디오라마로 보기' 창의 장면: 흙 단면 받침 + 모형 + 나무·사람·가로등 + 하늘 반사·물가 그림.
 * 나무·사람은 걸어보기의 모형(public/street/kit.pack)을 받아 심음. 못 받으면 예전처럼 간단한 모양으로.
 */
import * as THREE from "three";
import "./safeShader";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildDioramaAny } from "./dioramaAll";
import { BUILD11 } from "./dioramaModels10";
import { dioCtx, rng, type DioPath, type DioSpots, type TreeKind } from "./dioramaKit";
import type { DioModel } from "./dioramaModels";
import { grain, grassMaterial, heightMap, isWater, meadow, setShore, shoreMap, skyEnv } from "./dioramaLook";
import { treeSet, type TreeModel } from "./nature";
import type { DioKit, Lod } from "./street/assets";
import { crowdDepth, crowdMaterial, objectMaterial, Pool, treeDepth, treeMaterial } from "./street/kitmat";
import { apart, sexOf } from "./street/folks";
import { pickedSeason, rimeOn, seasonFxOn, snowing } from "./environment";
import { RIME, SNOW } from "./seasonFx";
import { CAR, paint } from "./street/layout";
import { U } from "./street/lit";
import { replant, type Replant } from "./street/modelTrees";
import { KINDS, strideOf, styleOf, type WalkTable } from "./street/walkers";

export const isJeju = (id: string) => id in BUILD11;

/** 위가 y=top 인 두께 t 판 (둥근 네모) */
function rounded(w: number, r: number) {
  const h = w / 2;
  const sh = new THREE.Shape();
  sh.moveTo(-h + r, -h);
  sh.lineTo(h - r, -h);
  sh.quadraticCurveTo(h, -h, h, -h + r);
  sh.lineTo(h, h - r);
  sh.quadraticCurveTo(h, h, h - r, h);
  sh.lineTo(-h + r, h);
  sh.quadraticCurveTo(-h, h, -h, h - r);
  sh.lineTo(-h, -h + r);
  sh.quadraticCurveTo(-h, -h, -h + r, -h);
  return sh;
}
function slab(w: number, r: number, t: number, top: number, mat: THREE.Material, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(rounded(w, r), { depth: t - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10 });
  g.rotateX(-Math.PI / 2); // 모양은 x-z 평면, 두께는 +y
  g.translate(0, top - t + bevel, 0);
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  m.castShadow = true;
  return m;
}

function labelTexture(text: string, sub: string) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 160;
  const x = c.getContext("2d")!;
  x.fillStyle = "#2e1f14";
  x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = "#c9a35c";
  x.lineWidth = 6;
  x.strokeRect(10, 10, c.width - 20, c.height - 20);
  x.fillStyle = "#f3e2b8";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = "700 64px Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";
  x.fillText(text, c.width / 2, 68, c.width - 80);
  x.font = "500 30px Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";
  x.fillStyle = "#c9a35c";
  x.fillText(sub, c.width / 2, 122);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function skyTexture(night: boolean) {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 256);
  const stops: [number, string][] = night ? [[0, "#0d1530"], [0.6, "#25335e"], [1, "#3c3550"]] : [[0, "#8fc3ea"], [0.62, "#dfecf2"], [1, "#efe7d8"]];
  for (const [o, c2] of stops) g.addColorStop(o, c2);
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 10, 64, 64, 64);
  g.addColorStop(0, "rgba(0,0,0,0.42)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export interface Built {
  root: THREE.Group;
  R: number;
  H: number;
  top: number;
  cam?: DioModel["cam"];
  sun?: DioModel["sun"];
  update: (t: number, eye?: THREE.Vector3) => void;
  /** glb까지 다 채워지고 나무를 심은 뒤 */
  ready: Promise<void>;
  /** 하늘 반사 그림 */
  env: THREE.Texture | null;
  dispose: () => void;
}

// ───────── 나무 심기

/** 잎 판을 덜어 낸 가벼운 나무 (많이 심을 때): keep 비율만 남기고 남은 판을 grow 배로 */
const thinCache = new WeakMap<THREE.BufferGeometry, Map<number, THREE.BufferGeometry>>();
function thin(l: Lod, keep: number, grow: number) {
  if (keep >= 1) return l.geo;
  const per = thinCache.get(l.geo) ?? thinCache.set(l.geo, new Map()).get(l.geo)!;
  const hit = per.get(keep);
  if (hit) return hit;
  const src = l.geo, ix = src.index!.array, g = new THREE.BufferGeometry();
  const pos = (src.getAttribute("position").array as Float32Array).slice();
  const out: number[] = [];
  // 줄기: 가는 가지(끝)는 덜어 냄
  const bk = l.bark, bKeep = keep < 0.04 ? 0.02 : keep < 0.1 ? 0.06 : keep < 0.2 ? 0.2 : 0.7;
  for (let i = 0; i < bk * bKeep; i++) out.push(ix[i]);
  let acc = 0;
  for (let i = bk; i + 6 <= ix.length; i += 6) {
    acc += keep;
    if (acc < 1) continue;
    acc -= 1;
    const vs = [...new Set([ix[i], ix[i + 1], ix[i + 2], ix[i + 3], ix[i + 4], ix[i + 5]])];
    const c = [0, 0, 0];
    for (const v of vs) for (let a = 0; a < 3; a++) c[a] += pos[v * 3 + a] / vs.length;
    for (const v of vs) for (let a = 0; a < 3; a++) pos[v * 3 + a] = c[a] + (pos[v * 3 + a] - c[a]) * grow;
    for (let k = 0; k < 6; k++) out.push(ix[i + k]);
  }
  out.length -= out.length % 3;
  for (const [k, v] of Object.entries(src.attributes)) g.setAttribute(k, k === "position" ? new THREE.BufferAttribute(pos, 3) : v);
  g.setIndex(out);
  per.set(keep, g);
  return g;
}

/** 나무 종류마다: 모형 이름, 키(m), 잎 그림 번호, 빛깔 */
function species(k: TreeKind, h: number, jeju: boolean): [string, number, number, [number, number, number]] {
  // 설정에서 계절을 골랐으면 활엽수를 그 계절 모습으로 (늘푸른 제주 나무·솔은 그대로)
  const s = pickedSeason(), broad = k === "leaf" || k === "yellow" || k === "blossom" || k === "bush";
  if (s && broad && (!jeju || k !== "leaf")) {
    if (s === "winter" && k !== "bush") return ["t_zelkova0", 11.4, 3, [1, 1, 1]];
    if (s === "autumn" && k !== "bush") return h < 0.34 ? ["t_ginkgo0", 10.5, 0, [1.7, 1.1, 0.1]] : ["t_zelkova0", 11.4, 1, h < 0.62 ? [1.5, 0.95, 0.2] : [1.25, 0.36 + h * 0.2, 0.16]];
    if (s === "spring" && k === "leaf" && h < 0.45 && seasonFxOn()) return species("blossom", h, jeju);
    if (s === "summer" && k === "blossom") return species("leaf", h, jeju);
  }
  switch (k) {
    case "pine":
      return [h < 0.5 ? "t_pine0" : "t_pine1", 9, 2, [0.2 + h * 0.07, 0.34, 0.13]];
    case "palm":
      return jeju ? [h < 0.5 ? "t_palm0" : "t_palm1", 8, 4, [1, 1, 0.92]] : ["t_zelkova0", 11.4, 1, [0.28, 0.44, 0.1]];
    case "blossom":
      return ["t_zelkova0", 11.4, 1, [1.75, 1.05 + h * 0.15, 1.3]];
    case "yellow":
      return ["t_ginkgo0", 10.5, 0, [1.7, 1.1, 0.1]];
    case "bush":
      return [jeju ? "t_ever0" : "t_zelkova0", 11.4, jeju ? 5 : 1, jeju ? [0.72 + h * 0.2, 0.86, 0.62] : [0.2, 0.34, 0.09]];
    default:
      if (jeju) return [h < 0.5 ? "t_ever0" : "t_ever1", 11.4, 5, [0.76 + h * 0.3, 0.9 + h * 0.14, 0.62]];
      return h < 0.72 ? ["t_zelkova0", 11.4, 1, [0.24 + h * 0.16, 0.42 + h * 0.06, 0.09]] : [h < 0.86 ? "t_ginkgo0" : "t_ginkgo1", 10.5, 0, [0.36 + h * 0.12, 0.54, 0.1]];
  }
}

/** 물 위에 얹은 흰 거품 띠 (창에서는 물 재질이 거품을 그림) */
const isFoam = (o: THREE.Object3D) => o.userData.foam === true || ((o as THREE.Mesh).material as THREE.Material | undefined)?.userData?.foam === true;

interface Spot {
  x: number;
  y: number;
  z: number;
  h: number;
  k: TreeKind;
}

function plantAll(list: Spot[], kit: DioKit, mat: THREE.Material, dep: THREE.Material, jeju: boolean, root: THREE.Object3D) {
  const n = list.length;
  // 그루 수에 맞춰 잎 판 수를 정함 (모두 합쳐 45만 삼각형 안팎)
  const keep = n < 130 ? 1 : n < 320 ? 0.42 : n < 800 ? 0.16 : n < 2000 ? 0.055 : 0.028;
  const grow = keep >= 1 ? 1 : keep > 0.3 ? 1.5 : keep > 0.1 ? 2.2 : keep > 0.04 ? 3.4 : 4.4;
  const by = new Map<string, { s: Spot; a: number[]; t: number[]; sc: number; ry: number }[]>();
  list.forEach((s, i) => {
    const h = ((Math.sin(s.x * 12.9898 + s.z * 78.233 + i) * 43758.5453) % 1 + 1) % 1;
    const [m, H, leaf, t] = species(s.k, h, jeju);
    (by.get(m) ?? by.set(m, []).get(m)!).push({ s, a: [leaf, h, 1, grow > 1.4 ? Math.round(grow * 0.9) : 0], t, sc: s.h / H, ry: h * 40 });
  });
  const pools: Pool[] = [];
  for (const [m, L] of by) {
    const l = kit.kit.get(m);
    if (!l) continue;
    const p = new Pool(thin(l[0], keep, grow), mat, L.length, { iA: 4, iT: 3 }, true, dep);
    for (const q of L) p.add(q.s.x, q.s.y, q.s.z, q.ry, q.sc * (0.92 + 0.16 * q.a[1]), { iA: q.a, iT: q.t });
    p.flush();
    p.mesh.userData.dioTree = true;
    root.add(p.mesh);
    pools.push(p);
  }
  return pools;
}

/** 멀리서 볼 차 (삼각형 60개쯤): 차체는 흰색(색은 자리마다), 유리·바퀴는 어둡게 */
function farCar() {
  const part = (g: THREE.BufferGeometry, c: number) => {
    const q = g.toNonIndexed();
    q.setAttribute("color", new THREE.BufferAttribute(new Float32Array(q.getAttribute("position").count * 3).fill(c), 3));
    return q;
  };
  // 옆모습을 뽑은 차체 + 위로 좁아지는 유리 + 지붕 + 바퀴
  const side = new THREE.Shape(([[-2.2, 0.34], [-2.26, 0.72], [-2.08, 0.94], [-1.2, 1], [0.95, 0.96], [1.95, 0.8], [2.22, 0.6], [2.18, 0.34]] as const).map(([z, y]) => new THREE.Vector2(-z, y)));
  const body = new THREE.ExtrudeGeometry(side, { depth: 1.62, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.09, bevelSegments: 1 }).translate(0, 0, -0.81).rotateY(Math.PI / 2);
  const cab = new THREE.BoxGeometry(1.62, 0.5, 2.8).translate(0, 1.21, -0.4), a = cab.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < a.count; i++) if (a.getY(i) > 1.2) a.setXYZ(i, a.getX(i) * 0.79, a.getY(i), a.getZ(i) > -0.4 ? 0.22 : -1.22);
  cab.computeVertexNormals();
  const top = new THREE.BoxGeometry(1.24, 0.04, 1.36).translate(0, 1.47, -0.5);
  const wheel = (x: number, z: number) => part(new THREE.CylinderGeometry(0.33, 0.33, 0.2, 10).rotateZ(Math.PI / 2).translate(x, 0.33, z), 0.03);
  const lamp = (x: number, y: number, z: number, c: number) => part(new THREE.BoxGeometry(0.36, 0.12, 0.05).translate(x, y, z), c);
  return mergeGeometries([part(body, 1), part(cab, 0.05), part(top, 1), ...[-0.8, 0.8].flatMap((x) => [wheel(x, -1.4), wheel(x, 1.42), lamp(x * 0.78, 0.66, 2.24, 1.7), lamp(x * 0.78, 0.76, -2.29, 0.25)])])!;
}

/** 지도에서 멀리 보라고 만든 줄인 광안대교 같은 것 말고, 실제 사람 모형: 옷 빛깔 */
const TOPS = ["#e6e1d6", "#cfd6dc", "#5f7fa0", "#2f3f57", "#26282c", "#d9c7a2", "#c99b7a", "#a9bfa1", "#b04a42", "#f0e6c0", "#f1efe9", "#d8892f", "#3d7c74"].map((c) => new THREE.Color(c));
const LEGS = ["#1d2026", "#2a3142", "#35425a", "#4a5b75", "#3c3a37", "#8b8067", "#c2b9a5"].map((c) => new THREE.Color(c));
/** 한복: 저고리·치마(바지) */
const JEOGORI = ["#f3efe6", "#e8b7c0", "#cfe0ec", "#f0dba0", "#d8c7e6", "#bcdccd"].map((c) => new THREE.Color(c));
const CHIMA = ["#b23f58", "#3c5c98", "#6b437c", "#2f7867", "#cf6c80", "#8a3140"].map((c) => new THREE.Color(c));
const HAIRC = ["#0d0b0a", "#15100d", "#2a1c14"].map((c) => new THREE.Color(c));
/** 행인의 걸음: 사람 종류·씨앗으로 걸음 유형을, 걸어온 거리로 발 자리를 */
const stride = (T: WalkTable, k: string, seed: number, d: number, v: number) => {
  const [w, i] = styleOf(KINDS.indexOf(k), seed);
  return { iA: [d ? (6.283185 * d) / (strideOf(T, w, v) * (0.96 + seed * 0.08)) + seed * 6 : 0, v / 1.25, seed, v > 0 ? 0 : 1], iG: [w, i, 0, 0] };
};
const WHO = ["p_hoodie_m", "p_dress_f", "p_tourist_m", "p_hoodie_m", "p_dress_f", "p_tourist_m", "p_suit_m"];

export function buildScene(placeId: string, night: boolean, name: string, sub: string, trees: TreeModel[] | null, kit: DioKit | null, gl?: THREE.WebGLRenderer): Built | null {
  const root = new THREE.Group();
  dioCtx.kit = !!kit;
  let lm: DioModel | null = null;
  try {
    lm = buildDioramaAny(placeId, night);
  } finally {
    dioCtx.kit = false;
  }
  if (!lm) return null;
  const jeju = isJeju(placeId);
  const ms = lm.mini ?? 1;
  const dressed = new WeakSet<THREE.Object3D>();
  const dress = () =>
    lm.group.traverse((o) => {
      const q = o as THREE.Mesh;
      if (!q.isMesh || dressed.has(o)) return;
      dressed.add(o);
      const wet = isWater(q.material as THREE.Material);
      q.castShadow = !o.userData.noCast && !wet; // 물처럼 비치는 것은 그림자를 만들지 않음
      q.receiveShadow = true;
      for (const m of Array.isArray(q.material) ? q.material : [q.material]) if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial && !meadow(m as THREE.MeshStandardMaterial, ms)) grain(m as THREE.MeshStandardMaterial, ms);
    });
  dress();
  const bb = new THREE.Box3().setFromObject(lm.group);
  // 모형 바닥 둘레 (나무·가로등을 두지 않는 네모)
  const kx = lm.keep?.[0] ?? Math.max(-bb.min.x, bb.max.x) + 2;
  const kz = lm.keep?.[1] ?? Math.max(-bb.min.z, bb.max.z) + 2;
  const foot = Math.max(kx, kz, 8);
  const hill = !!lm.hill;
  const H0 = Math.max(bb.max.y, 10);
  const R = Math.max(foot * (hill ? 2.4 : 1.18), H0 * (hill ? 0.42 : 0.32), 30); // 받침 반 너비
  const mR = R * 0.86, rf = foot * 1.15, mH = hill ? R * 0.42 : 0;
  /** 받침 위 땅 높이 (언덕이면 꼭대기 평지 → 코사인 비탈) */
  const ground = (x: number, z: number) => {
    if (lm.ground) return lm.ground(x, z);
    if (!hill) return 0;
    const r = Math.hypot(x, z);
    return r <= rf ? mH : r >= mR ? 0 : (mH * (Math.cos((Math.PI * (r - rf)) / (mR - rf)) + 1)) / 2;
  };
  const H = H0 + mH;
  const cutAt = R * 0.985;
  if (lm.clip) {
    const planes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), cutAt), new THREE.Plane(new THREE.Vector3(1, 0, 0), cutAt), new THREE.Plane(new THREE.Vector3(0, 0, -1), cutAt), new THREE.Plane(new THREE.Vector3(0, 0, 1), cutAt)];
    const cut = () =>
      lm.group.traverse((o) => {
        const mm = (o as THREE.Mesh).material;
        if (mm) for (const x of Array.isArray(mm) ? mm : [mm]) x.clippingPlanes = planes;
      });
    cut();
    lm.ready?.then(cut); // glb 모형은 나중에 받아 채우니 받은 뒤 한 번 더
  }
  const W = R * 2;
  const top = 0;
  const rnd = rng(placeId.length * 977 + Math.round(foot));

  // 받침: 잔디(얇게) · 흙 · 진한 흙 띠 · 돌 · 나무 받침대 — 옆에서 단면이 보이게
  const tGrass = R * 0.035, tSoil = R * 0.11, tDark = R * 0.04, tRock = R * 0.07, tWood = R * 0.06;
  let y = top;
  const base = new THREE.Group(), slim = lm.slim ?? 1; // 긴 받침이면 좌우만 줄임
  base.scale.x = slim;
  root.add(base);
  const soil = (c: string) => {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.96 });
    grain(m, R * 0.02);
    return m;
  };
  // 물·모래가 받침 끝까지 이어지는 모형은 풀 테두리 대신 돌 테두리
  const rc = lm.clip ? R * 0.03 : R * 0.16;
  base.add(slab(W, rc, tGrass, y, lm.clip ? soil("#9b9384") : grassMaterial(night, ms)));
  y -= tGrass;
  base.add(slab(W, rc, tSoil, y, soil("#725743")));
  y -= tSoil;
  base.add(slab(W, rc, tDark, y, soil("#57453a")));
  y -= tDark;
  base.add(slab(W, rc, tRock, y, soil("#67625b")));
  y -= tRock;
  const plinth = slab(W * 1.08, rc * 1.25, tWood, y, new THREE.MeshStandardMaterial({ color: "#3d2a1d", roughness: 0.45 }), R * 0.012);
  base.add(plinth);
  const bottom = y - tWood;
  // 흙 속 돌멩이 (앞·옆 단면에 박힌 작은 돌)
  const pebGeo = new THREE.DodecahedronGeometry(1, 0);
  const pebMat = new THREE.MeshStandardMaterial({ color: "#8d8478", roughness: 1, flatShading: true });
  const peb = new THREE.InstancedMesh(pebGeo, pebMat, 60);
  const mm = new THREE.Matrix4();
  for (let i = 0; i < 60; i++) {
    const side = i % 4, along = (rnd() - 0.5) * W * 0.9, depth = top - tGrass - rnd() * (tSoil + tDark);
    const e = R - 0.2;
    const p = side === 0 ? [along, depth, e] : side === 1 ? [along, depth, -e] : side === 2 ? [e, depth, along] : [-e, depth, along];
    const sc = R * (0.008 + rnd() * 0.012);
    mm.compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, 0)), new THREE.Vector3(sc, sc * 0.8, sc));
    peb.setMatrixAt(i, mm);
  }
  base.add(peb);

  if (hill) {
    const prof: THREE.Vector2[] = [];
    for (let i = 0; i <= 40; i++) {
      const r = rf + ((mR - rf) * i) / 40;
      prof.push(new THREE.Vector2(r, ground(r, 0)));
    }
    prof.unshift(new THREE.Vector2(0, mH));
    const gm = grassMaterial(night, 1);
    gm.side = THREE.DoubleSide;
    const mound = new THREE.Mesh(new THREE.LatheGeometry(prof.reverse(), 72), gm);
    mound.position.y = top;
    mound.receiveShadow = mound.castShadow = true;
    root.add(mound);
  }
  // 받침 앞으로 이어지는 길
  const pw = lm.path ?? 0;
  if (pw > 0 && !hill) {
    const z0 = bb.max.z;
    if (R - z0 > 1) {
      const path = new THREE.Mesh(new THREE.PlaneGeometry(pw, R - z0), soil("#cfc7b8"));
      path.rotation.x = -Math.PI / 2;
      path.position.set(0, top + 0.03, (R + z0) / 2);
      path.receiveShadow = true;
      root.add(path);
    }
  }

  lm.group.position.y = mH;
  root.add(lm.group);

  // 이름판 (받침대 앞면)
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.5, W * 0.5 * (160 / 1024)), new THREE.MeshBasicMaterial({ map: labelTexture(name, sub) }));
  plate.position.set(0, bottom + tWood * 0.5 + R * 0.004, R * 1.08 + 0.3);
  plate.scale.setScalar(Math.min(1, slim * 1.6, (tWood * 0.9) / (W * 0.5 * (160 / 1024))));
  root.add(plate);

  // 바닥 그림자
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.9, W * 1.9), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = bottom - 0.5;
  base.add(sh);

  // 나무: 모형 둘레 밖. 보이는 쪽(처음 시점 앞)은 낮고 드물게 — 모형을 가리지 않게
  const inYard = (x: number, z: number) => (lm.forest ? false : hill ? Math.hypot(x, z) < rf * 1.05 : Math.abs(x) < kx + 2 && Math.abs(z) < kz + 2);
  const onPath = (x: number, z: number) => pw > 0 && !hill && Math.abs(x) < pw / 2 + 2 && z > 0;
  const spots: Spot[] = [];
  const tN = lm.forest ? Math.round((R * R) / 30) : hill ? 80 : Math.round(24 + (R * R) / 130);
  const yaw = lm.cam?.yaw ?? Math.PI / 4, fx = Math.sin(yaw), fz = Math.cos(yaw);
  const gap = Math.min(5.5, R * 0.09) * ms;
  for (let i = 0; i < 1500 && spots.length < tN; i++) {
    const x = (rnd() * 2 - 1) * R * 0.93, z = (rnd() * 2 - 1) * R * 0.93;
    if (inYard(x, z) || onPath(x, z) || lm.noTree?.(x, z) || spots.some((s) => Math.hypot(s.x - x, s.z - z) < gap)) continue;
    const front = !lm.forest && !hill && x * fx + z * fz > foot * 0.55;
    if (front && rnd() < 0.62) continue;
    spots.push({ x, y: top + ground(x, z), z, h: (front ? 3.5 + rnd() * 2.5 : 7 + rnd() * 5) * ms, k: rnd() < (jeju ? 0.3 : 0.34) ? "pine" : "leaf" });
  }
  const spare = new THREE.Group(); // 거리용 나무를 못 받았을 때의 각진 나무
  root.add(spare);
  if (!kit) {
    const leafMat = new THREE.MeshStandardMaterial({ color: night ? "#3f6b48" : "#5f9e4f", roughness: 0.9, flatShading: true });
    const pineMat = new THREE.MeshStandardMaterial({ color: night ? "#2f5640" : "#3f7d4c", roughness: 0.9, flatShading: true });
    const trunkMat = new THREE.MeshStandardMaterial({ color: "#7a5a40", roughness: 1, flatShading: true });
    const set = trees ? treeSet(trees, "anime") : null;
    const kinds = set ? [...set.leaf.map((m) => [m, leafMat] as const), ...set.pine.map((m) => [m, pineMat] as const)] : [];
    const put = (g: THREE.BufferGeometry, mat: THREE.Material, L: Spot[]) => {
      const c = new THREE.InstancedMesh(g, mat, L.length);
      L.forEach((s, i) => c.setMatrixAt(i, mm.compose(new THREE.Vector3(s.x, s.y, s.z), new THREE.Quaternion(), new THREE.Vector3(s.h, s.h, s.h))));
      c.castShadow = true;
      spare.add(c);
    };
    if (kinds.length)
      kinds.forEach(([m, mat], ki) => {
        const mine = spots.filter((_, i) => i % kinds.length === ki);
        if (!mine.length) return;
        put(m.crown, mat, mine);
        if (m.trunk) put(m.trunk, trunkMat, mine);
      });
    else if (spots.length) put(new THREE.ConeGeometry(0.35, 0.8, 6).translate(0, 0.6, 0), leafMat, spots);
  }

  // 가로등 (밤엔 불 켜짐) — 실제 크기 4.5m
  const lampH = 4.5 * ms;
  const poleGeo = new THREE.CylinderGeometry(0.05 * ms, 0.08 * ms, lampH, 8).translate(0, lampH / 2, 0);
  const bulbGeo = new THREE.SphereGeometry(0.24 * ms, 12, 8).translate(0, lampH, 0);
  const poleMat = new THREE.MeshStandardMaterial({ color: "#3a3f46", roughness: 0.6 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: "#fff3c4", emissive: night ? "#ffcf6e" : "#000000", emissiveIntensity: night ? 2.2 : 0 });
  const lampAt: [number, number][] = [];
  if (pw > 0 && !hill) for (const sgn of [-1, 1]) for (let k = 0; k < 3; k++) lampAt.push([sgn * (pw / 2 + 1.2), kz + 3 + (k * (R - kz - 3)) / 3]);
  for (const [cx, cz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) if (!lm.clip && !lm.noTree?.(cx * (kx + 2.5), cz * (kz + 2.5))) lampAt.push([cx * (kx + 2.5), cz * (kz + 2.5)]);
  if (lampAt.length) {
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampAt.length);
    const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampAt.length);
    lampAt.forEach(([x, z], i) => {
      mm.makeTranslation(x, top + ground(x, z), z);
      poles.setMatrixAt(i, mm);
      bulbs.setMatrixAt(i, mm);
    });
    poles.castShadow = true;
    root.add(poles, bulbs);
  }
  if (night) {
    const glow = new THREE.PointLight("#ffc874", 2.5, R * 2.2, 1.6);
    glow.position.set(0, H * 0.25, kz + 6);
    root.add(glow);
  }

  // 사람: 실제 크기로 마당·길을 오감 (받침 밖으로 나가지 않게)
  const lim = R * 0.95;
  const clampA = (a: [number, number, number, number, number]): [number, number, number, number, number] => {
    const c = (v: number, s = 1) => Math.max(-lim * s, Math.min(lim * s, v));
    return [c(a[0], slim), c(a[1]), c(a[2], slim), c(a[3]), a[4]];
  };
  const areas = (lm.walk?.length ? lm.walk : [[-kx, kz, kx, Math.min(kz + 6, lim), 0] as [number, number, number, number, number]]).map(clampA).filter((a) => Math.abs(a[2] - a[0]) > 0.4 * ms && Math.abs(a[3] - a[1]) > 0.4 * ms);
  if (!areas.length) areas.push([-kx * 0.5, Math.min(kz, lim) - 1, kx * 0.5, Math.min(kz, lim), 0]);
  const tot = areas.reduce((a, [x0, z0, x1, z1]) => a + Math.abs((x1 - x0) * (z1 - z0)), 0) / (ms * ms);
  const N = lm.walk && !lm.walk.length ? 0 : Math.min(kit ? 110 : 140, Math.max(24, Math.round(tot / 40))); // walk: [] = 사람은 모형이 적어 둔 길(spots.walks)로만
  const pick = () => {
    let r = rnd() * tot * ms * ms;
    for (const a of areas) {
      r -= Math.abs((a[2] - a[0]) * (a[3] - a[1]));
      if (r <= 0) return a;
    }
    return areas[0];
  };
  const pt = (a: number[]) => [a[0] + rnd() * (a[2] - a[0]), a[1] + rnd() * (a[3] - a[1])];
  // 두 점 사이를 오가며 걷기 (실제 속도 0.9~1.3 m/s)
  const walkers = Array.from({ length: N }, () => {
    const a = pick();
    const [x0, z0] = pt(a), [x1, z1] = pt(a);
    const len = Math.max(1 * ms, Math.hypot(x1 - x0, z1 - z0));
    return { x0, z0, x1, z1, y: a[4], len, sp: (kit ? 0.9 + rnd() * 0.4 : 0.35 + rnd() * 0.2) * ms, ph: rnd() * len * 2, bob: rnd() * 6, seed: rnd(), who: Math.floor(rnd() * WHO.length), t: Math.floor(rnd() * TOPS.length), b: Math.floor(rnd() * LEGS.length) };
  });
  // 한 장면에 같은 사람이 여럿으로 보이지 않게
  if (kit) walkers.forEach((w, i) => (w.seed = apart(sexOf(WHO[w.who]), w.seed, walkers.slice(0, i).map((q) => ({ sex: sexOf(WHO[q.who]), seed: q.seed, d: Math.hypot(q.x0 - w.x0, q.z0 - w.z0) / ms / 2 })))));
  const at = (w: (typeof walkers)[number], t: number) => {
    const d = (w.ph + t * w.sp) % (w.len * 2);
    const back = d > w.len;
    const f = back ? 2 - d / w.len : d / w.len;
    const x = w.x0 + (w.x1 - w.x0) * f, z = w.z0 + (w.z1 - w.z0) * f;
    return { x, z, y: top + (lm.ground ? w.y || lm.ground(x, z) : mH + w.y), ry: Math.atan2(w.x1 - w.x0, w.z1 - w.z0) + (back ? Math.PI : 0), d };
  };
  let placeWalkers: (t: number) => void;
  const pools: Pool[] = [];
  const mats: THREE.Material[] = [];
  if (kit) {
    const cm = crowdMaterial(kit), cd = crowdDepth(kit.walk);
    mats.push(cm, cd);
    const by = new Map<number, { p: Pool; L: typeof walkers }>();
    walkers.forEach((w) => {
      const e = by.get(w.who);
      if (e) e.L.push(w);
      else by.set(w.who, { p: null as unknown as Pool, L: [w] });
    });
    for (const [who, e] of by) {
      const l = kit.kit.get(WHO[who])!;
      e.p = new Pool(l[R < 45 * ms ? 1 : 2].geo, cm, e.L.length, { iA: 4, iG: 4, iT: 3, iB: 3, iH: 3 }, true, cd);
      e.p.mesh.userData.dioTree = true;
      root.add(e.p.mesh);
      pools.push(e.p);
    }
    placeWalkers = (t) => {
      for (const { p, L } of by.values()) {
        p.reset();
        for (const w of L) {
          const q = at(w, t);
          p.add(q.x, q.y, q.z, q.ry, ms * (0.96 + w.seed * 0.08), { ...stride(kit.walk, WHO[w.who], w.seed, q.d / ms, w.sp / ms), iT: TOPS[w.t].toArray(), iB: LEGS[w.b].toArray(), iH: HAIRC[Math.floor(w.seed * 3)].toArray() });
        }
        p.flush();
      }
    };
  } else {
    const pH = 1.75 * ms;
    const body = new THREE.InstancedMesh(new THREE.CylinderGeometry(pH * 0.15, pH * 0.19, pH * 0.62, 6).translate(0, pH * 0.31, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), N);
    const head = new THREE.InstancedMesh(new THREE.SphereGeometry(pH * 0.13, 8, 6).translate(0, pH * 0.76, 0), new THREE.MeshStandardMaterial({ color: "#f1c9a5", roughness: 0.8 }), N);
    walkers.forEach((w, i) => body.setColorAt(i, TOPS[w.t]));
    body.castShadow = head.castShadow = true;
    root.add(body, head);
    const tmp = new THREE.Object3D();
    placeWalkers = (t) => {
      walkers.forEach((w, i) => {
        const q = at(w, t);
        tmp.position.set(q.x, q.y + Math.abs(Math.sin(t * 6 + w.bob)) * 0.06, q.z);
        tmp.rotation.set(0, q.ry, 0);
        tmp.updateMatrix();
        body.setMatrixAt(i, tmp.matrix);
        head.setMatrixAt(i, tmp.matrix);
      });
      body.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = true;
    };
  }
  placeWalkers(0);
  // 선을 따라 움직이는 것 (실제 지도 조각의 행인·차)
  type Mover = { pool: Pool; set: (p: Pool, x: number, y: number, z: number, ry: number, d: number) => void; w: DioPath; cum: number[] };
  const movers: { pool: Pool; list: Mover[] }[] = [];
  const track = (w: DioPath) => {
    const c = [0];
    for (let i = 3; i + 2 < w.p.length; i += 3) c.push(c[c.length - 1] + Math.hypot(w.p[i] - w.p[i - 3], w.p[i + 2] - w.p[i - 1]));
    return c;
  };
  const move = (t: number) => {
    for (const { pool, list } of movers) {
      pool.reset();
      for (const m of list) {
        const { p, sp, s } = m.w, L = m.cum[m.cum.length - 1], d = sp ? (s + t * sp) % L : 0;
        let i = 1;
        while (i < m.cum.length - 1 && m.cum[i] < d) i++;
        const a = (i - 1) * 3, f = (d - m.cum[i - 1]) / (m.cum[i] - m.cum[i - 1] || 1);
        m.set(pool, p[a] + (p[a + 3] - p[a]) * f, p[a + 1] + (p[a + 4] - p[a + 1]) * f, p[a + 2] + (p[a + 5] - p[a + 2]) * f, Math.atan2(p[a + 3] - p[a], p[a + 5] - p[a + 2]), d);
      }
      pool.flush();
    }
  };

  // 하늘 반사
  const env = gl ? skyEnv(gl, night) : null;
  let shore: THREE.WebGLRenderTarget | null = null, dead = false;

  /** glb까지 다 채워진 뒤: 모형에 적힌 나무·서 있는 사람을 심고, 물가 그림을 찍음 */
  const finish = () => {
    if (dead) return;
    dress();
    root.updateMatrixWorld(true);
    // 겉면 높이표: 빈자리에 심는 나무가 물에 잠기거나 땅속·지붕 위에 서지 않게
    if (gl && spots.length) {
      const hm = heightMap(gl, root, R, -4, Math.max(8, H + 4), (o) => !!o.userData.dioTree || o === spare || isFoam(o));
      for (let i = spots.length - 1; i >= 0; i--) {
        const s = spots[i], h = hm.at(s.x, s.z), e = 1.6 * ms;
        const near = [hm.at(s.x + e, s.z), hm.at(s.x - e, s.z), hm.at(s.x, s.z + e), hm.at(s.x, s.z - e)];
        const wet = hm.wet(s.x, s.z) || hm.wet(s.x + e, s.z) || hm.wet(s.x - e, s.z) || hm.wet(s.x, s.z + e) || hm.wet(s.x, s.z - e);
        if (wet || h < -3 || near.some((q) => Math.abs(q - h) > e * 1.7) || (!jeju && h > top + ground(s.x, s.z) + 2.2 * ms)) spots.splice(i, 1);
        else s.y = h - 0.05 * ms;
      }
    }
    if (kit) {
      const all = spots.slice(), folks: [number, number, number, number, number][] = [];
      const v = new THREE.Vector3(), s3 = new THREE.Vector3(), q4 = new THREE.Quaternion();
      const walks: DioPath[] = [], cars: DioPath[] = [];
      lm.group.traverse((o) => {
        const sp = o.userData.spots as DioSpots | undefined;
        if (!sp) return;
        walks.push(...(sp.walks ?? []));
        cars.push(...(sp.cars ?? []));
        o.matrixWorld.decompose(new THREE.Vector3(), q4, s3);
        const ry = 2 * Math.atan2(q4.y, q4.w);
        const inBase = () => !lm.clip || (Math.abs(v.x) < cutAt && Math.abs(v.z) < cutAt);
        for (const [x, y0, z, h, k] of sp.trees) if ((v.set(x, y0, z).applyMatrix4(o.matrixWorld), inBase())) all.push({ x: v.x, y: v.y, z: v.z, h: h * s3.y, k });
        for (const [x, y0, z, r0] of sp.folks) if ((v.set(x, y0, z).applyMatrix4(o.matrixWorld), inBase())) folks.push([v.x, v.y, v.z, r0 + ry, s3.y]);
      });
      // 블렌더 모형에 딸린 각진 나무 → 같은 자리의 거리용 나무
      if (ms === 1) {
        const rp: Replant = { items: [], meshes: [] };
        lm.group.traverse((o) => {
          if ((o as THREE.Group).isGroup) replant(o, rp);
        });
        for (const m of rp.meshes) {
          m.src.visible = false;
          if (m.rest) root.add(m.rest);
        }
        for (const i of rp.items) if (!lm.clip || (Math.abs(i.x) < cutAt && Math.abs(i.z) < cutAt)) all.push({ x: i.x, y: i.y, z: i.z, h: i.s * (i.k.startsWith("t_pine") ? 9 : 11.4), k: i.k.startsWith("t_pine") ? "pine" : "leaf" });
      }
      const lodOf = R < 45 * ms ? 1 : 2;
      const group = (L: DioPath[], key: (w: DioPath) => string, geo: (k: string) => THREE.BufferGeometry, mat: THREE.Material, attrs: Record<string, number>, set: (w: DioPath, k: string) => Mover["set"], dep?: THREE.Material) => {
        const by = new Map<string, DioPath[]>();
        for (const w of L) (by.get(key(w)) ?? by.set(key(w), []).get(key(w))!).push(w);
        for (const [k, ws] of by) {
          const pool = new Pool(geo(k), mat, ws.length, attrs, true, dep);
          pool.mesh.userData.dioTree = true;
          root.add(pool.mesh);
          pools.push(pool);
          movers.push({ pool, list: ws.map((w) => ({ pool, w, cum: track(w), set: set(w, k) })) });
        }
      };
      if (walks.length)
        group(walks, (w) => (w.who && kit.kit.has(w.who) ? w.who : WHO[Math.floor(w.v * 997) % WHO.length]), (k) => kit.kit.get(k)![lodOf].geo, mats[0], { iA: 4, iG: 4, iT: 3, iB: 3, iH: 3 }, (w, k) => {
          const hb = k === "p_hanbok_f" || k === "p_robe_m", ts = hb ? JEOGORI : TOPS, bs = k === "p_hanbok_f" ? CHIMA : hb ? JEOGORI : LEGS;
          const T = ts[Math.floor(w.v * 7919) % ts.length].toArray(), B = bs[Math.floor(w.v * 6131) % bs.length].toArray(), h = HAIRC[Math.floor(w.v * 3)].toArray();
          return (p, x, y, z, ry, d) => void p.add(x, y, z, ry, 0.96 + w.v * 0.08, { ...stride(kit.walk, k, w.v, d, w.sp), iT: T, iB: B, iH: h });
        }, mats[1]);
      if (cars.length > 70 && R > 95 * ms) {
        // 넓은 조각에 차가 많으면 (몇 픽셀로 보임) 가벼운 모형으로
        const cm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.1 });
        const pool = new Pool(farCar(), cm, cars.length, {}, true);
        pool.mesh.userData.dioTree = true;
        const c3 = new THREE.Color();
        cars.forEach((w, i) => pool.mesh.setColorAt(i, c3.fromArray(paint((w.v * 977) % 1))));
        root.add(pool.mesh);
        pools.push(pool);
        movers.push({ pool, list: cars.map((w) => ({ pool, w, cum: track(w), set: (p, x, y, z, ry) => void p.add(x, y, z, ry, w.v > 0.95 && w.sp ? 1.25 : 1, {}, w.v > 0.95 && w.sp ? 1.7 : w.v > 0.55 ? 1.14 : 1) })) });
      } else if (cars.length) {
        const om = objectMaterial();
        mats.push(om);
        group(cars, (w) => (w.v < 0.52 ? "c_sedan" : w.v < 0.8 ? "c_suv" : w.v < 0.9 ? "c_kei" : w.v < 0.955 || !w.sp ? "c_truck" : "c_bus"), (k) => kit.kit.get(k)![Math.min(kit.kit.get(k)!.length - 1, 1)].geo, om, { iA: 4, iT: 3, iW: 3 }, (w, k) => {
          const c = CAR[k], col = paint((w.v * 977) % 1);
          return (p, x, y, z, ry, d) => void p.add(x, y, z, ry, 1, { iA: [(d / c.R) % 6.2832, 0, w.v, c.f], iT: col, iW: [c.r, c.R, 0] });
        });
      }
      move(0);
      const tm = treeMaterial(kit), td = treeDepth(kit);
      mats.push(tm, td);
      pools.push(...plantAll(all, kit, tm, td, jeju, root));
      if (folks.length) {
        const cm = mats[0], cd = mats[1];
        const by = new Map<string, typeof folks>();
        folks.forEach((f, i) => {
          const k = WHO[(i * 5 + 2) % WHO.length];
          (by.get(k) ?? by.set(k, []).get(k)!).push(f);
        });
        for (const [k, L] of by) {
          const p = new Pool(kit.kit.get(k)![R < 45 * ms ? 1 : 2].geo, cm, L.length, { iA: 4, iG: 4, iT: 3, iB: 3, iH: 3 }, true, cd);
          L.forEach(([x, y0, z, ry, sc], i) => p.add(x, y0, z, ry, sc, { ...stride(kit.walk, k, (i * 0.37) % 1, 0, 0), iT: TOPS[(i * 7 + 3) % TOPS.length].toArray(), iB: LEGS[(i * 3) % LEGS.length].toArray(), iH: HAIRC[i % 3].toArray() }));
          p.flush();
          p.mesh.userData.dioTree = true;
          root.add(p.mesh);
          pools.push(p);
        }
      }
    }
    if (gl) {
      const w: THREE.Mesh[] = [];
      let area = 0, wy = 0.25;
      const box = new THREE.Box3();
      lm.group.traverse((o) => {
        const q = o as THREE.Mesh;
        if (!q.isMesh || !isWater(q.material as THREE.Material)) return;
        w.push(q);
        box.setFromObject(q);
        const a = (box.max.x - box.min.x) * (box.max.z - box.min.z);
        if (a > area) {
          area = a;
          wy = box.max.y;
        }
      });
      if (w.length) {
        shore = shoreMap(gl, root, R, wy, (o) => !!o.userData.dioTree || o === base || o === spare || isFoam(o) || isWater((o as THREE.Mesh).material as THREE.Material), ms);
        for (const q of w) setShore(q.material as unknown as THREE.MeshStandardMaterial, shore.texture, R);
        lm.group.traverse((o) => {
          if (isFoam(o)) o.visible = false; // 물 재질이 거품을 그리니 흰 띠는 뺌
        });
      }
    }
  };
  const ready = (lm.ready ?? Promise.resolve()).then(finish);

  return {
    root,
    R,
    H,
    top,
    cam: lm.cam,
    sun: lm.sun,
    ready,
    update: (t, eye) => {
      lm.update?.(t);
      placeWalkers(t);
      if (movers.length) move(t);
      U.uTime.value = t;
      if (eye) U.uEye.value.copy(eye);
    },
    dispose: () => {
      dead = true;
      lm.dispose?.();
      env?.dispose();
      shore?.dispose();
      for (const p of pools) {
        p.mesh.removeFromParent();
        p.dispose();
      }
      for (const m of mats) m.dispose();
    },
    env: env?.texture ?? null,
  };
}

/** 창의 빛: 하늘·땅 + 해(그림자) / 밤엔 달빛. 하늘 반사(env)를 켜면 하늘빛은 그만큼 줄임 */
export function lightScene(scene: THREE.Scene, b: Built, night: boolean) {
  const { R, H, env } = b;
  scene.environment = env;
  scene.environmentIntensity = night ? 0.7 : 0.62;
  scene.add(new THREE.HemisphereLight(night ? "#6d7cc0" : "#dfefff", night ? "#33293a" : "#a88f6c", (night ? 1.35 : 1.15) * (env ? 0.42 : 1)));
  const sun = new THREE.DirectionalLight(night ? "#9fb4ff" : "#ffeed0", night ? 1.0 : 2.9);
  const [sx, sy, sz] = b.sun ?? [1.4, 2.2, 1.1];
  sun.position.set(R * sx, Math.max(H, R) * sy, R * sz);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const span = Math.max(R, H * 0.6) * 1.5;
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: Math.max(H, R) * 6 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = R * 0.002;
  scene.add(sun);
  return sun;
}

/** 거리 재질이 함께 쓰는 값: 창을 여는 동안만 맑은 낮·밤으로, 닫으면 되돌림 */
export function holdStreetLight(night: boolean) {
  const old = { n: U.uNight.value, w: U.uWet.value, s: U.uSnow.value, r: U.uRime.value, t: U.uTime.value, e: U.uEye.value.clone(), b: U.uBounce.value.clone(), l: U.uLamp.value.map((v) => v.clone()), h: U.uHallP.value.map((v) => v.clone()) };
  U.uNight.value = night ? 1 : 0;
  U.uWet.value = 0;
  const snow = snowing() ? 1 : 0, lie = SNOW.value, rime = RIME.value;
  U.uSnow.value = snow;
  SNOW.value = snow * 0.92;
  U.uRime.value = rimeOn() ? 1 : 0;
  RIME.value = U.uRime.value * 0.92;
  for (const v of U.uLamp.value) v.set(0, -999, 0, 0);
  for (const v of U.uHallP.value) v.set(0, 0, 0, 0);
  return () => {
    U.uNight.value = old.n;
    U.uWet.value = old.w;
    U.uSnow.value = old.s;
    SNOW.value = lie;
    U.uRime.value = old.r;
    RIME.value = rime;
    U.uTime.value = old.t;
    U.uEye.value.copy(old.e);
    U.uBounce.value.copy(old.b);
    U.uLamp.value.forEach((v, i) => v.copy(old.l[i]));
    U.uHallP.value.forEach((v, i) => v.copy(old.h[i]));
  };
}
