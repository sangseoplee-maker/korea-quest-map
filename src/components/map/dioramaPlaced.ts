/**
 * 19차: 홀로 선 이름난 건물·궁궐·절 모형(블렌더 glb 등)을 둥근 받침대 대신 **실제 지도 조각** 위 제자리에 얹음.
 * 자리(at)와 방향(turn)은 모형 바닥을 OSM 건물 윤곽과 겹쳐 가장 잘 맞는 값. 지도(디오라마 보기)에도 같은 자리·방향으로 놓음.
 */
import * as THREE from "three";
import { Batch, dioCtx, makeKit, type Kit } from "./dioramaKit";
import { BUILD, type DioModel } from "./dioramaModels";
import { BUILD2 } from "./dioramaModels2";
import { BUILD3 } from "./dioramaModels3";
import { BUILD4 } from "./dioramaModels4";
import { BUILD6 } from "./dioramaModels6";
import { BUILD8 } from "./dioramaModels8";
import { BUILD9 } from "./dioramaModels9";
import { clear, off } from "./dioramaParks";
import { GB_GLB, GB_SPOTS, UH_GLB, gbMaterials, gbMeshes } from "./gyeongbokHalls";
import { fillFromGlb } from "./glbModel";
import { hanokMaterials } from "./hanokMaterials";
import { slice, type SliceCtx, type SliceOpt } from "./dioramaSlice";

export type P2 = [number, number];
export type Build = (night: boolean) => DioModel;

export interface Spot extends Omit<SliceOpt, "at" | "extra"> {
  /** 건물 모형 */
  old: Build;
  /** 모형 원점의 실제 위도·경도 */
  at: P2;
  /** 방향: 모형 앞(+z)이 정남에서 시계 방향으로 돈 각 (도) */
  turn?: number;
  /** 조각 가운데 — at 에서 [동, 남] m */
  mid?: P2;
  /** 모형에서 뺄 조각 (재질 이름) — 기본은 각진 나무·땅판·바다판 */
  skip?: RegExp;
  /** 모형에 딸린 나무 자리도 심기 */
  trees?: boolean;
  lift?: number;
  /** 지울 OSM 건물·나무 자리 [x, z, 반지름] (모형 좌표) — 없으면 모형 둘레 원 */
  wipe?: [number, number, number][];
  /** 이 네모 [x0, z0, x1, z1] (모형 좌표) 안의 조각만 — 줄여 지은 회랑 등은 버리고 지도 윤곽의 것을 씀 */
  crop?: [number, number, number, number];
  /** 재질 빛깔 바로잡기 (재질 이름 → 색) */
  tone?: Record<string, string>;
  /** 지도에는 지금 자리 그대로 */
  still?: boolean;
  extra?: (c: SliceCtx, m: DioModel, g: THREE.Group) => void | Promise<unknown>;
}

/** 마당 돌판까지 뺌 (지도 땅 그대로) */
export const PAVED = /^GB_(pine|leaf|bark|grass|sea2?|sand2?|rock|rockDark|lawn|soil|paving)$/;
export const SKIP = /^GB_(pine|leaf|bark|grass|sea2?|sand2?|rock|rockDark|lawn|soil)$/;

/** 삼각형 가운데가 네모 밖이면 버림 */
function cropTo(g: THREE.Object3D, [x0, z0, x1, z1]: [number, number, number, number]) {
  g.traverse((o) => {
    const q = o as THREE.Mesh;
    if (!q.isMesh || !q.userData.lmPart) return;
    const geo = q.geometry, p = geo.getAttribute("position"), ix = geo.index, n = ix ? ix.count : p.count, keep: number[] = [];
    for (let i = 0; i < n; i += 3) {
      const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2;
      const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3, z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3;
      if (x > x0 && x < x1 && z > z0 && z < z1) keep.push(a, b, c);
    }
    geo.setIndex(keep);
  });
}
function retone(g: THREE.Object3D, t: Record<string, string>) {
  g.traverse((o) => {
    const q = o as THREE.Mesh;
    if (q.isMesh && t[q.name]) (q.material as THREE.MeshStandardMaterial).color?.set(t[q.name]);
  });
}

/** 모형 재질: 창에서는 조명을 따로 두지 않으니(조명마다 셰이더가 무거워짐) 밤엔 은은한 비춤 불빛을 재질로 */
function floodlit(g: THREE.Object3D) {
  const seen = new Set<THREE.Material>();
  g.traverse((o) => {
    const mm = (o as THREE.Mesh).material;
    if (!mm) return;
    for (const q of (Array.isArray(mm) ? mm : [mm]) as THREE.MeshStandardMaterial[]) {
      if (seen.has(q) || !q.isMeshStandardMaterial || q.emissive.getHex() !== 0) continue;
      seen.add(q);
      q.emissive.set("#ffbf80").multiply(q.color);
      q.emissiveMap = q.map;
      q.emissiveIntensity = 0.16;
      q.needsUpdate = true;
    }
  });
}

export const placed = (s: Spot): Build => (night) => {
  const { old, at, turn = 0, mid = [0, 0], skip = SKIP, trees = false, lift = 0.12, still, extra, wipe: hole, crop, tone, ...cut } = s;
  const trim = (m: DioModel) => {
    if (crop) cropTo(m.group, crop);
    if (tone) retone(m.group, tone);
  };
  if (dioCtx.map) {
    const m = old(night);
    const ready = m.ready?.then(() => trim(m));
    if (!m.ready) trim(m);
    return { ...m, ready, ...(hole ? { clears: hole } : {}), ...(still ? {} : { spot: at, turn, off: undefined }) };
  }
  // 모형은 지도에 놓을 때처럼 건물만 (둘레 꾸밈 없이)
  let m: DioModel;
  try {
    dioCtx.map = true;
    m = old(night);
  } finally {
    dioCtx.map = false;
  }
  const ry = (-turn * Math.PI) / 180, C = Math.cos(ry), S = Math.sin(ry);
  /** 모형 좌표 → 조각 좌표 */
  const to = (x: number, z: number): P2 => [x * C + z * S - mid[0], -x * S + z * C - mid[1]];
  const lb = new THREE.Box3().setFromObject(m.group), kx = Math.min(240, m.keep?.[0] ?? Math.max(-lb.min.x, lb.max.x)), kz = Math.min(240, m.keep?.[1] ?? Math.max(-lb.min.z, lb.max.z));
  const wipe: [number, number, number][] = hole ?? m.clears ?? [[0, 0, Math.hypot(kx, kz) * 0.92 + 4]];
  const ctr = off(at, ...mid);
  return slice(night, {
    ...cut,
    at: ctr,
    clear: [...(cut.clear ?? []), ...wipe.map(([x, z, r]): [number, number, number] => [...off(ctr, ...to(x, z)), r])],
    extra: async (c) => {
      const g = m.group;
      await m.ready;
      trim(m);
      const lights: THREE.Object3D[] = [];
      g.traverse((o) => {
        if ((o as THREE.Light).isLight) lights.push(o);
      });
      for (const o of lights) o.removeFromParent();
      g.updateMatrixWorld(true);
      const bb = new THREE.Box3(), gone: THREE.Mesh[] = [];
      g.traverse((o) => {
        const q = o as THREE.Mesh;
        if (!q.isMesh) {
          if (!trees && o.userData.spots) o.userData.spots.trees = [];
          return;
        }
        bb.setFromObject(q);
        const wide = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z), flat = bb.max.y - bb.min.y;
        if (skip.test(q.name) || (!q.userData.lmPart && !(q as unknown as THREE.InstancedMesh).isInstancedMesh && wide > 150 && flat < 8)) gone.push(q);
      });
      for (const q of gone) {
        q.removeFromParent();
        q.geometry.dispose();
      }
      if (night) floodlit(g);
      const [x, z] = to(0, 0);
      g.rotation.y = ry;
      g.position.set(x, c.H(x, z) + lift - (m.ground?.(0, 0) ?? 0), z);
      c.g.add(g);
      g.updateMatrixWorld(true);
      for (const o of g.children) {
        if (!o.userData.foot) continue;
        const v = o.getWorldPosition(new THREE.Vector3());
        o.position.y += c.H(v.x, v.z) - c.H(x, z);
      }
      if (m.update) c.tick.push(m.update);
      // 모형이 선 자리의 나무는 치우고, 모형이 정해 둔 마당에 사람을
      const inv = (px: number, pz: number): P2 => {
        const a = px - x, e = pz - z;
        return [a * C - e * S, a * S + e * C];
      };
      clear(c, (px, pz) => {
        const [u, v] = inv(px, pz);
        return !wipe.some(([a, e, r]) => Math.hypot(u - a, v - e) < r);
      });
      for (const [x0, z0, x1, z1, y] of m.walk ?? []) {
        const n = Math.min(26, Math.round(((x1 - x0) * (z1 - z0)) / 42) + 2);
        for (let i = 0; i < n; i++) {
          const [px, pz] = to(x0 + (x1 - x0) * c.rnd(), z0 + (z1 - z0) * c.rnd());
          c.b.folk(px, g.position.y + y, pz, c.rnd() * 6.28);
        }
      }
      await extra?.(c, m, g);
    },
  });
};

export interface Piece {
  old: Build;
  /** 떼어 낼 네모 [x0, z0, x1, z1] (모형 좌표) — 가운데가 놓이는 점 */
  box?: [number, number, number, number];
  /** 기준점에서 [동, 남] m */
  at: P2;
  turn?: number;
  /** 모형에서 발밑 높이 */
  down?: number;
  size?: number | [number, number, number];
  /** 이보다 넓고 납작한 바닥판은 버림 (m) */
  flat?: number;
  /** 지울 OSM 건물 반지름 (0이면 안 지움) */
  clr?: number;
  drop?: RegExp;
  tone?: Record<string, string>;
}
/** 예전 모형에서 건물을 하나씩 떼어 저마다 실제 자리·방향으로 */
export const compose = (parts: Piece[], more: Partial<DioModel> = {}): Build => (night) => {
  const group = new THREE.Group(), ups: ((t: number) => void)[] = [], waits: Promise<unknown>[] = [];
  for (const p of parts) {
    const m = p.old(night), s = new THREE.Group(), g = new THREE.Group(), [x0, z0, x1, z1] = p.box ?? [-400, -400, 400, 400];
    m.group.position.set(-(x0 + x1) / 2, -(p.down ?? 0), -(z0 + z1) / 2);
    if (typeof p.size === "object") s.scale.set(...p.size);
    else s.scale.setScalar(p.size ?? 1);
    s.add(m.group);
    g.add(s);
    g.position.set(p.at[0], 0, p.at[1]);
    g.rotation.y = (-(p.turn ?? 0) * Math.PI) / 180;
    g.userData.foot = true;
    group.add(g);
    if (m.update) ups.push(m.update);
    const trim = () => {
      m.group.updateMatrixWorld(true);
      const inv = m.group.matrixWorld.clone().invert(), bb = new THREE.Box3(), v = new THREE.Vector3(), gone: THREE.Object3D[] = [], drop = p.drop ?? SKIP;
      m.group.traverse((o) => {
        const q = o as THREE.Mesh;
        if (o.userData.spots) o.userData.spots.trees = o.userData.spots.folks = [];
        if ((o as THREE.Light).isLight) gone.push(o);
        else if (q.isMesh && drop.test(q.name)) gone.push(o);
        else if (q.isMesh && !q.userData.lmPart) {
          bb.setFromObject(q).getCenter(v).applyMatrix4(inv);
          const wide = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
          if (v.x < x0 || v.x > x1 || v.z < z0 || v.z > z1 || (p.flat && wide > p.flat && bb.max.y - bb.min.y < 0.8)) gone.push(o);
        }
      });
      for (const o of gone) o.removeFromParent();
      cropTo(m.group, [x0, z0, x1, z1]);
      if (p.tone) retone(m.group, p.tone);
    };
    if (m.ready) waits.push(m.ready.then(trim));
    else trim();
  }
  return {
    group,
    ready: Promise.all(waits).then(() => undefined),
    free: true,
    clears: parts.filter((p) => p.clr !== 0).map((p) => [...p.at, p.clr ?? 8] as [number, number, number]),
    update: ups.length ? (t) => ups.forEach((f) => f(t)) : undefined,
    ...more,
  };
};
/** 조각에 이웃 명소 모형도 같이 세움 (at = 기준점 위도·경도) */
export async function guest(c: SliceCtx, parts: Piece[], at: P2) {
  let m: DioModel;
  try {
    dioCtx.map = true;
    m = compose(parts)(c.night);
  } finally {
    dioCtx.map = false;
  }
  await m.ready;
  if (c.night) floodlit(m.group);
  const [x, z] = c.at(...at);
  m.group.position.set(x, c.H(x, z) + 0.12, z);
  c.g.add(m.group);
  m.group.updateMatrixWorld(true);
  for (const o of m.group.children) {
    const v = o.getWorldPosition(new THREE.Vector3());
    o.position.y += c.H(v.x, v.z) - c.H(x, z);
  }
  if (m.update) c.tick.push(m.update);
}
/** 그 자리에서 손으로 짓는 조각 */
export const made = (f: (kit: Kit, b: Batch, night: boolean, g: THREE.Group) => void): Build => (night) => {
  const group = new THREE.Group(), b = new Batch();
  f(makeKit(night), b, night, group);
  b.build(group);
  group.traverse((o) => (o.userData.lmPart = true)); // 넓고 납작해도 땅판으로 보고 걷어내지 않게
  return { group };
};

/** 궁궐 정원 모형(gyeongbokHalls)의 노드 하나 — 지도에는 gyeongbokHalls 가 따로 놓으므로 창에서만 */
const gbNode = (node: string, walk?: DioModel["walk"]): Pick<Spot, "old" | "at" | "turn" | "wipe" | "still"> => {
  const s = GB_SPOTS.find((q) => q.node === node)!, file = s.glb ?? GB_GLB;
  return {
    at: [s.lat, s.lon],
    turn: (-s.ry * 180) / Math.PI,
    still: true,
    wipe: s.clr ?? [[...(s.feetAt ?? [0, 0]), Math.hypot(s.hx, s.hz) * 0.7] as [number, number, number]],
    old: (night) => {
      const group = new THREE.Group(), mats = file === UH_GLB ? { ...gbMaterials(night), ...hanokMaterials(night) } : gbMaterials(night);
      const ready = fillFromGlb(group, file, [s.hx * 2, s.top, s.hz * 2], (parts) => {
        gbMeshes(parts, node, mats, group);
        for (const o of group.children) o.userData.lmPart = true;
      });
      return { group, ready, walk };
    },
  };
};

const BLOB = /^GB_(pine|leaf|bark)$/;
/** 궁궐 연못: 짙은 녹갈색 고요한 물, 경내 현대 건물은 낮게 */
const POND = { skip: BLOB, water: { deep: "#33483a", shallow: "#5c6f55", wave: 0.12 }, tall: (h: number) => Math.min(h, 8) };

// ───────── 자리: OSM 건물 윤곽에 맞춘 모형 원점
const GEUN = off([37.5788, 126.977], -1, 38.5), INJ = off([37.5794, 126.991], 9.5, 7.3), MYJ = off([37.5789, 126.9949], 14, 13.5);

export const BUILD19: Record<string, Build> = {
  // ── 궁궐·성문
  sungnyemun: placed({ old: BUILD.sungnyemun, at: off([37.56, 126.9753], 5.5, 1), turn: 41, area: "myeongdong", r: 62, top: 26, cam: { yaw: -0.35, lift: 0.7, dist: 0.62 } }),
  heunginjimun: placed({ old: BUILD.heunginjimun, at: off([37.5711, 127.0095], 9, -4), turn: 80, area: "dongdaemun", r: 74, top: 26, cam: { yaw: 0.35, lift: 0.75, dist: 0.6 } }),
  gwanghwamun: placed({ old: BUILD.gwanghwamun, at: off([37.5759, 126.9768], 1, -4), turn: 3, area: "gyeongbok", r: 78, top: 26, cam: { yaw: -0.3, lift: 0.6, dist: 0.6 } }),
  gyeongbokgung: placed({ old: BUILD.gyeongbokgung, at: GEUN, turn: 2.5, mid: [2, 8], crop: [-38, -34, 38, 41], wipe: [[0, -10, 23]], area: "gyeongbok", r: 122, top: 34, cam: { yaw: -0.45, lift: 0.85, dist: 0.6 } }),
  changdeokgung: placed({ old: BUILD2.changdeokgung, at: INJ, turn: -5.5, mid: [4, 6], crop: [-31, -31, 31, 32], wipe: [[0, -13.3, 17]], area: "gyeongbok", r: 88, top: 28, cam: { yaw: 0.4, lift: 0.9, dist: 0.6 } }),
  changgyeonggung: placed({ old: BUILD2.changgyeonggung, at: MYJ, turn: -94, mid: [20, 0], crop: [-20, -26, 20, 14], wipe: [[0, -11, 14]], area: "dongdaemun", r: 80, top: 22, cam: { yaw: 1.2, lift: 0.9, dist: 0.6 } }),
  jongmyo: placed({ old: BUILD.jongmyo, at: off([37.5744, 126.9941], -19.5, -39.5), turn: 21, area: "jongno", r: 100, top: 22, cam: { yaw: -0.6, lift: 0.85, dist: 0.62 } }),
  deoksugung: placed({ old: BUILD9.deoksugung, at: [37.5658, 126.9751], mid: [0, 0], area: "myeongdong", r: 140, top: 30, cam: { yaw: 1.35, lift: 1.05, dist: 0.6 } }),
  cheongwadae: placed({ old: BUILD.cheongwadae, at: off([37.5866, 126.9748], 7, 13), turn: -7, area: "gyeongbok", dem: "cheongwadae", r: 105, top: 30, cam: { yaw: -0.4, lift: 0.75, dist: 0.6 } }),
  bosingak: placed({ old: BUILD2.bosingak, at: off([37.56979, 126.98344], 21, 0), turn: 129, area: "jongno", r: 58, top: 24, cam: { yaw: -2.6, lift: 0.75, dist: 0.6 } }),
  "dongmyo-shrine": placed({ old: BUILD4["dongmyo-shrine"], at: off([37.5727, 127.0184], -7, -40), turn: -27, area: "dongdaemun", r: 66, top: 16, cam: { yaw: 0.6, lift: 0.85, dist: 0.6 } }),
  imyeonggwan: placed({
    old: compose([
      { old: BUILD3.imyeonggwan, box: [-31, -22, 31, -9], at: [1, -28], turn: -18, size: 0.86, clr: 26, drop: PAVED },
      { old: BUILD3.imyeonggwan, box: [-9, 4, 9, 16], at: [14.2, 16.4], turn: -27, clr: 8, drop: PAVED },
    ]),
    at: [37.753083, 128.891741], area: "gangneung", r: 70, top: 16, cam: { yaw: 0.5, lift: 0.8, dist: 0.6 } }),
  // ── 궁궐 정원
  gyeonghoeru: placed({ ...gbNode("Gyeonghoeru"), ...POND, mid: [-14, 0], area: "gyeongbok", r: 88, top: 24, cam: { yaw: 0.9, lift: 0.75, dist: 0.6 } }),
  hyangwonjeong: placed({ ...gbNode("Hyangwonjeong"), ...POND, area: "gyeongbok", r: 66, top: 18, cam: { yaw: 0.45, lift: 0.75, dist: 0.6 } }),
  buyongji: placed({ ...gbNode("Buyongji"), ...POND, mid: [0, -14], area: "gyeongbok", dem: "buyongji", r: 66, wood: 0.5, top: 20, cam: { yaw: 0.35, lift: 1.15, dist: 0.58 } }),
  daeonsil: placed({ ...gbNode("Daeonsil"), ...POND, area: "dongdaemun", r: 58, top: 18, cam: { yaw: 0.35, lift: 0.75, dist: 0.6 } }),
  t127454: placed({ ...gbNode("Unhyeongung"), skip: BLOB, area: "gyeongbok", r: 80, top: 20, cam: { yaw: -0.95, lift: 0.8, dist: 0.6 } }),
  // ── 큰 건물
  cathedral: placed({ old: BUILD.cathedral, tone: { GB_redBrick: "#96664f" }, at: off([37.5633, 126.9873], -2, -6), turn: 150, area: "myeongdong", dem: "cathedral", r: 84, top: 48, cam: { yaw: 3.6, lift: 0.7, dist: 0.62 } }),
  "seoul-mosque": placed({ old: BUILD3["seoul-mosque"], at: off([37.53304, 126.99782], -22, -36), turn: -27, skip: PAVED, area: "yongsan", dem: "seoul-mosque", r: 74, top: 40, cam: { yaw: 0.8, lift: 0.7, dist: 0.62 } }),
  "busan-cinema-center": placed({ old: BUILD4["busan-cinema-center"], at: off([35.170963, 129.127042], 1, -1), turn: 21, area: "centum", r: 150, top: 60, cam: { yaw: 0.3, lift: 0.7, dist: 0.6 } }),
  "busan-tower": placed({ old: BUILD2["busan-tower"], at: off([35.101154, 129.032335], -9.6, -15.4), area: "nampo", dem: "busan-tower", r: 95, top: 125, cam: { yaw: 0.7, lift: 0.4, dist: 0.82, at: [0, 0, 58] } }),
  "peace-gate": placed({ old: BUILD["peace-gate"], at: off([37.5203, 127.1157], -12, 3), turn: -13, area: "olympic", r: 96, top: 34, cam: { yaw: 0.5, lift: 0.7, dist: 0.6 } }),
  "lotte-tower": placed({ old: BUILD["lotte-tower"], at: [37.51255, 127.10266], area: "jamsil", r: 210, top: 555, cam: { yaw: 0.7, lift: 0.7, dist: 0.8 } }),
  nseoultower: placed({ old: BUILD.nseoultower, at: [37.5512, 126.9882], area: "myeongdong", dem: "nseoultower", r: 175, top: 240, wood: 2.2, maxTrees: 3200, wipe: [[0, 0, 12], [-67.8, 2.6, 16]], cam: { yaw: 0.55, lift: 0.35, dist: 0.62, at: [0, 0, 170] } }),
  sixtythree: placed({ old: BUILD.sixtythree, at: off([37.5199, 126.9402], -3, 10), turn: 54, area: "yeouido", r: 150, top: 270, cam: { yaw: 0.7, lift: 0.7, dist: 0.75 } }),
  t129735: placed({ old: BUILD8.t129735, at: off([37.57201, 126.976307], -62, -30), area: "gyeongbok", r: 118, top: 40, cam: { yaw: 1.2, lift: 0.7, dist: 0.6 } }),
  t132642: placed({ old: BUILD9.t132642, at: off([37.560944, 126.981003], -10, -6), tall: (h, x, z) => (x > 40 && z < -30 ? Math.min(h, 24) : h), area: "myeongdong", r: 104, top: 80, cam: { yaw: 2.4, lift: 0.7, dist: 0.62 } }),
  thehyundai: placed({ old: BUILD6.thehyundai, at: off([37.5259, 126.9284], 2, -6), turn: 52.3, area: "yeouido", r: 150, top: 60, cam: { yaw: 0.2, lift: 0.8, dist: 0.62 } }),
};
