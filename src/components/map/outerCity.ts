import { dataFetch } from "@/lib/offline";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { areaOrigin, type AreaMeta } from "@/lib/areas";
import type { AreaData } from "./areaData";

/**
 * 지도 바깥 '회색 도시' — 이웃 지역의 실제 지도(건물·길·물·녹지)를 색 없이 회색으로만.
 * 지역 데이터(public/areas/*.json)를 그대로 다시 써서, 경계 밖으로 실제 동네가 이어져 보이게 한다.
 * - 바닥 무늬(길·물·녹지)는 지도 땅(윗면 y=0)보다 살짝 아래 → 지도 안쪽과 겹치는 곳은 지도 판에 가려짐
 * - 건물은 단순한 상자(인스턴싱), 지도 안쪽에 걸치는 건물은 뺌
 * - 경계에서 멀어질수록 낮아지고 바깥 땅색에 묻혀 안개 속으로 사라짐
 */
export interface OuterPart {
  data: AreaData;
  /** 이웃 지역 좌표 → 지금 지역 좌표: x' = x·kx + dx, z' = z + dz */
  kx: number;
  dx: number;
  dz: number;
  /** 둘레 파일의 건물 상자 [x, z, 너비, 깊이, 각도(도), 높이, ...] (지금 지역 좌표) */
  boxes?: number[];
  /** 이 거리(m)까지 그림 */
  maxD?: number;
}

/** build-areas가 만든 지도 바깥 둘레 (public/areas/ring/<id>.json) */
export interface RingData {
  v: number;
  d: number;
  b: number[];
  r: number[][];
  w: number[][];
  g: number[][];
}

export interface OuterCity {
  group: THREE.Group;
  /** far: 바깥 땅 회색(안개 낀 땅과 같은 색) */
  setColors(far: THREE.Color): void;
  dispose(): void;
}

const M_PER_DEG_LAT = 110540;
const M_PER_DEG_LON_EQ = 111320;
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
const cache = new Map<string, Promise<AreaData | null>>();
const ringCache = new Map<string, Promise<RingData | null>>();

export function fetchRing(id: string): Promise<RingData | null> {
  let p = ringCache.get(id);
  if (!p) {
    p = dataFetch(`/areas/ring/${id}.json?v=${VER}`)
      .then((r) => (r.ok ? (r.json() as Promise<RingData>) : null))
      .catch(() => null);
    ringCache.set(id, p);
  }
  return p;
}

function fetchArea(id: string): Promise<AreaData | null> {
  let p = cache.get(id);
  if (!p) {
    p = dataFetch(`/areas/${id}.json?v=${VER}`)
      .then((r) => (r.ok ? (r.json() as Promise<AreaData>) : null))
      .catch(() => null);
    cache.set(id, p);
    // 실패한 건 다음에 다시 시도
    void p.then((d) => {
      if (!d) cache.delete(id);
    });
  }
  return p;
}

/** 경계에서 maxGap(m) 안의 이웃 지역 데이터 (가까운 순, 최대 max곳) */
export async function loadOuterParts(area: AreaMeta, all: AreaMeta[], maxGap = 1300, max = 7): Promise<OuterPart[]> {
  // 둘레 파일이 있으면 그것만 (사방이 다 채워지고 가벼움), 없으면 이웃 지역 지도로
  const ring = await fetchRing(area.id);
  if (ring?.b?.length) {
    return [{ data: { v: ring.v, b: [], r: ring.r ?? [], w: ring.w ?? [], g: ring.g ?? [] }, boxes: ring.b, kx: 1, dx: 0, dz: 0, maxD: ring.d }];
  }
  const gapM = (b: number[]) => {
    const dLat = Math.max(0, b[0] - area.bbox[2], area.bbox[0] - b[2]) * M_PER_DEG_LAT;
    const dLon = Math.max(0, b[1] - area.bbox[3], area.bbox[1] - b[3]) * 88300;
    return Math.hypot(dLat, dLon);
  };
  const near = all
    .filter((a) => a.id !== area.id)
    .map((a) => ({ a, gap: gapM(a.bbox) }))
    .filter((x) => x.gap < maxGap)
    .sort((x, y) => x.gap - y.gap)
    .slice(0, max)
    .map((x) => x.a);
  const o = areaOrigin(area);
  const cosC = Math.cos((o[0] * Math.PI) / 180);
  const list = await Promise.all(near.map((a) => fetchArea(a.id)));
  const out: OuterPart[] = [];
  near.forEach((a, i) => {
    const data = list[i];
    if (!data || data.sample || !data.b?.length) return;
    const n = areaOrigin(a);
    out.push({
      data,
      kx: cosC / Math.cos((n[0] * Math.PI) / 180),
      dx: (n[1] - o[1]) * M_PER_DEG_LON_EQ * cosC,
      dz: -(n[0] - o[0]) * M_PER_DEG_LAT,
    });
  });
  return out;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// 바깥 땅색에 곱하는 밝기 (1 = 바깥 땅과 같음)
const K_GREEN = 0.9;
const K_WATER = 0.78;
const K_ROAD = 1.13;
const K_ROAD_MAJOR = 1.2;
const K_BLD = 1.22; // 건물 재질 기본 밝기 (조명 받음)

export function buildOuterCity(parts: OuterPart[], hw: number, hd: number, maxD = parts.find((p) => p.maxD)?.maxD ?? 1400): OuterCity {
  const group = new THREE.Group();
  group.name = "outerCity";
  const dist = (x: number, z: number) => Math.hypot(Math.max(0, Math.abs(x) - hw), Math.max(0, Math.abs(z) - hd));
  const inside = (x: number, z: number) => Math.abs(x) < hw - 1 && Math.abs(z) < hd - 1;
  // 멀수록 바깥 땅색(1)으로
  const fade = (k: number, d: number) => k + (1 - k) * smooth(250, maxD, d);

  // ── 바닥: 녹지·물·길 (한 덩어리, 빛 안 받는 재질 → 안개 낀 땅과 같은 톤)
  const flatGeos: THREE.BufferGeometry[] = [];
  const addPolys = (polys: number[][], p: OuterPart, y: number, k: number) => {
    for (const c of polys) {
      if (c.length < 6) continue;
      const pts: THREE.Vector2[] = [];
      let any = false;
      let dMin = Infinity;
      for (let i = 0; i + 1 < c.length; i += 2) {
        const x = c[i] * p.kx + p.dx, z = c[i + 1] + p.dz;
        if (!inside(x, z)) any = true;
        dMin = Math.min(dMin, dist(x, z));
        pts.push(new THREE.Vector2(x, -z));
      }
      if (!any || dMin > maxD) continue;
      const g = new THREE.ShapeGeometry(new THREE.Shape(pts));
      g.rotateX(-Math.PI / 2);
      g.translate(0, y, 0);
      const pos = g.getAttribute("position");
      const col = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) col.fill(fade(k, dist(pos.getX(i), pos.getZ(i))), i * 3, i * 3 + 3);
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      g.deleteAttribute("uv");
      g.deleteAttribute("normal");
      flatGeos.push(g.index ? g.toNonIndexed() : g);
      g.dispose();
    }
  };
  const roadPos: number[] = [];
  const roadCol: number[] = [];
  const addRoads = (lines: number[][], p: OuterPart) => {
    for (const l of lines) {
      const w = l[0];
      const major = w >= 12;
      const y = major ? -0.08 : -0.12;
      for (let i = 1; i + 3 < l.length; i += 2) {
        let x1 = l[i] * p.kx + p.dx, z1 = l[i + 1] + p.dz, x2 = l[i + 2] * p.kx + p.dx, z2 = l[i + 3] + p.dz;
        if (inside(x1, z1) && inside(x2, z2)) continue;
        if (Math.min(dist(x1, z1), dist(x2, z2)) > maxD) continue;
        const dx = x2 - x1, dz = z2 - z1;
        const len = Math.hypot(dx, dz);
        if (len < 0.01) continue;
        const ux = dx / len, uz = dz / len;
        x1 -= ux * w * 0.5; z1 -= uz * w * 0.5;
        x2 += ux * w * 0.5; z2 += uz * w * 0.5;
        const nx = -uz * w * 0.5, nz = ux * w * 0.5;
        const q = [
          [x1 + nx, z1 + nz], [x2 + nx, z2 + nz], [x2 - nx, z2 - nz],
          [x1 + nx, z1 + nz], [x2 - nx, z2 - nz], [x1 - nx, z1 - nz],
        ];
        for (const [qx, qz] of q) {
          roadPos.push(qx, y, qz);
          const f = fade(major ? K_ROAD_MAJOR : K_ROAD, dist(qx, qz));
          roadCol.push(f, f, f);
        }
      }
    }
  };

  // ── 건물: 주축 방향 상자 (인스턴싱)
  type Box = { x: number; z: number; w: number; d: number; a: number; h: number; f: number };
  const boxes: Box[] = [];
  const seen = new Set<string>();
  const addBuildings = (list: number[][], p: OuterPart) => {
    for (const b of list) {
      const n = (b.length - 2) >> 1;
      if (n < 3 || b[1] === 2) continue; // 차양(지붕만)은 빼고
      let cx = 0, cz = 0, inAny = false;
      for (let k = 2; k + 1 < b.length; k += 2) {
        const x = b[k] * p.kx + p.dx, z = b[k + 1] + p.dz;
        if (inside(x, z)) inAny = true;
        cx += x;
        cz += z;
      }
      if (inAny) continue;
      cx /= n;
      cz /= n;
      const d = dist(cx, cz);
      if (d > maxD) continue;
      // 이웃 지역끼리 겹친 곳의 같은 건물은 한 번만
      const key = `${Math.round(cx / 2)},${Math.round(cz / 2)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      let sxx = 0, szz = 0, sxz = 0;
      for (let k = 2; k + 1 < b.length; k += 2) {
        const dx = b[k] * p.kx + p.dx - cx, dz = b[k + 1] + p.dz - cz;
        sxx += dx * dx;
        szz += dz * dz;
        sxz += dx * dz;
      }
      const a = 0.5 * Math.atan2(2 * sxz, sxx - szz);
      const ca = Math.cos(a), sa = Math.sin(a);
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (let k = 2; k + 1 < b.length; k += 2) {
        const dx = b[k] * p.kx + p.dx - cx, dz = b[k + 1] + p.dz - cz;
        const u = dx * ca + dz * sa, v = -dx * sa + dz * ca;
        u0 = Math.min(u0, u);
        u1 = Math.max(u1, u);
        v0 = Math.min(v0, v);
        v1 = Math.max(v1, v);
      }
      const w = u1 - u0, dd = v1 - v0;
      if (w * dd < 14) continue;
      const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
      const raw = Math.max(3, b[0]);
      // 높은 건물은 살짝 눌러 지도 안쪽보다 튀지 않게, 멀수록 낮게 (안개 속으로 가라앉음)
      const h = (raw <= 10 ? raw : Math.min(60, 10 + (raw - 10) * 0.55)) * (1 - 0.75 * smooth(200, maxD, d));
      boxes.push({ x: cx + uc * ca - vc * sa, z: cz + uc * sa + vc * ca, w: Math.max(2.5, w * 0.94), d: Math.max(2.5, dd * 0.94), a, h: Math.max(2, h), f: d });
    }
  };

  const addBoxes = (list: number[]) => {
    for (let i = 0; i + 5 < list.length; i += 6) {
      const x = list[i], z = list[i + 1];
      const d = dist(x, z);
      if (d > maxD) continue;
      const raw = list[i + 5];
      const h = (raw <= 10 ? raw : Math.min(60, 10 + (raw - 10) * 0.55)) * (1 - 0.75 * smooth(200, maxD, d));
      boxes.push({ x, z, w: Math.max(2.5, list[i + 2] * 0.94), d: Math.max(2.5, list[i + 3] * 0.94), a: (list[i + 4] * Math.PI) / 180, h: Math.max(2, h), f: d });
    }
  };

  for (const p of parts) {
    if (p.boxes) addBoxes(p.boxes);
    addPolys(p.data.g ?? [], p, -0.3, K_GREEN);
    addPolys(p.data.w ?? [], p, -0.22, K_WATER);
    addRoads(p.data.r ?? [], p);
    addBuildings(p.data.b ?? [], p);
  }

  const flatMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true, side: THREE.DoubleSide });
  const flatMeshes: THREE.Mesh[] = [];
  if (flatGeos.length) {
    const merged = mergeGeometries(flatGeos);
    flatGeos.forEach((g) => g.dispose());
    if (merged) flatMeshes.push(new THREE.Mesh(merged, flatMat));
  }
  if (roadPos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(roadPos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(roadCol, 3));
    flatMeshes.push(new THREE.Mesh(g, flatMat));
  }
  for (const m of flatMeshes) {
    m.renderOrder = -1;
    group.add(m);
  }

  const bldMat = new THREE.MeshLambertMaterial({ color: "#ffffff", fog: true });
  let bld: THREE.InstancedMesh | undefined;
  if (boxes.length) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, 0.5, 0);
    bld = new THREE.InstancedMesh(geo, bldMat, boxes.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const c = new THREE.Color();
    boxes.forEach((b, i) => {
      q.setFromAxisAngle(up, -b.a);
      m.compose(new THREE.Vector3(b.x, -0.3, b.z), q, new THREE.Vector3(b.w, b.h, b.d));
      bld!.setMatrixAt(i, m);
      // 집마다 살짝 다른 회색, 멀수록 바깥 땅 밝기로
      const v = 0.93 + 0.12 * (((i * 2654435761) >>> 0) / 4294967296);
      const k = v + (1 / K_BLD - v) * smooth(250, maxD, b.f);
      bld!.setColorAt(i, c.setScalar(k));
    });
    bld.instanceMatrix.needsUpdate = true;
    if (bld.instanceColor) bld.instanceColor.needsUpdate = true;
    bld.computeBoundingSphere();
    group.add(bld);
  }

  return {
    group,
    setColors(far) {
      flatMat.color.copy(far);
      bldMat.color.copy(far).multiplyScalar(K_BLD);
    },
    dispose() {
      for (const m of flatMeshes) m.geometry.dispose();
      bld?.geometry.dispose();
      bld?.dispose();
      flatMat.dispose();
      bldMat.dispose();
    },
  };
}
