import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * 디오라마용 정밀 모형 도구 (단위: 미터, 앞 = +z).
 * 실제 사진을 보고 비례를 맞춘 한옥 지붕(처마 곡선·추녀 솟음·기와골·흰 마루·단청 처마 밑),
 * 기둥·창호·공포, 석축·홍예문·여장·돌난간·박석 등. 같은 재질은 한 덩어리로 합쳐 가볍게 그림.
 */

type V3 = [number, number, number];

function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// 작은 난수 (같은 무늬가 늘 같게)
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * map: 지금 짓는 모형이 지도(디오라마 보기)에 놓일 것인지 — 지도엔 실물 크기 광안대교가 따로 있어 모형 속 줄인 실루엣은 빼야 함.
 * kit: '디오라마로 보기' 창에서 거리용 나무·사람 모형(public/street/kit.pack)을 받아 둔 상태 — 각진 나무·막대 사람 대신 자리만 적어 둠
 * land: 지도에 놓을 때 그 지역의 실제 건물·길 자료와 핀 자리(지역 좌표) — 실제 집 윤곽 위에 짓는 동네(북촌)가 씀
 */
export const dioCtx: { map: boolean; kit: boolean; H?: (dx: number, dz: number) => number; land?: { b: number[][]; r: number[][]; off: [number, number] } } = { map: false, kit: false };

/** 창에서 진짜 나무·사람으로 심을 자리 (그룹 안 좌표): 나무 [x, y, z, 키, 종류], 사람 [x, y, z, 방향, 앉음] */
export type TreeKind = "leaf" | "pine" | "palm" | "blossom" | "yellow" | "bush";
export interface DioSpots {
  trees: [number, number, number, number, TreeKind][];
  folks: [number, number, number, number][];
  /** 선을 따라 걷는 사람 / 달리는(sp 0 = 서 있는) 차 */
  walks?: DioPath[];
  cars?: DioPath[];
}
/** p: [x, y, z, …] 선, sp: m/초 (사람은 0이면 제자리에 섬), s: 처음 자리(m), v: 생김새 씨앗, who: 정한 옷차림 (한복 p_hanbok_f·p_robe_m 등, 없으면 v로 고름) */
export interface DioPath {
  p: number[];
  sp: number;
  s: number;
  v: number;
  who?: string;
}

/** 같은 재질 조각을 모아 한 메시로 */
export class Batch {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private spots: DioSpots = { trees: [], folks: [] };
  private tops: { w: number; d: number; x: number; z: number; y0: number; y: number; ry: number; f: boolean }[] = [];
  private roofs: THREE.Material[] = [];
  /** 옥상 바닥 재질: 콘크리트 셋·초록 방수 페인트 */
  private roofMat(i: number) {
    const k = ((i % 4) + 4) % 4;
    return (this.roofs[k] ??= new THREE.MeshStandardMaterial({ color: ["#a7a59d", "#b9b6ad", "#6f9079", "#97958f"][k], roughness: 0.95 }));
  }
  /** 창이면 자리만 적고 true (각진 모형을 만들지 않음) */
  tree(x: number, y: number, z: number, h: number, k: TreeKind) {
    if (dioCtx.kit) this.spots.trees.push([x, y, z, h, k]);
    return dioCtx.kit;
  }
  folk(x: number, y: number, z: number, ry = 0) {
    if (dioCtx.kit) this.spots.folks.push([x, y, z, ry]);
    return dioCtx.kit;
  }
  add(geo: THREE.BufferGeometry, m: THREE.Material) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((g.attributes.position.count * 2) | 0), 2));
    g.clearGroups();
    // 창 무늬 벽 재질로 통째로 지은 건물: 평평한 윗면은 떼어 옥상 바닥으로 (지붕에 창이 그려지지 않게)
    if ((m as THREE.MeshStandardMaterial).map?.userData.facade) {
      const n = g.attributes.normal.array, up: number[] = [], rest: number[] = [];
      for (let i = 0; i < n.length; i += 9) (n[i + 1] > 0.985 && n[i + 4] > 0.985 && n[i + 7] > 0.985 ? up : rest).push(i / 9);
      if (up.length) {
        const pick = (L: number[]) => {
          const q = new THREE.BufferGeometry();
          for (const [k, a] of Object.entries(g.attributes)) {
            const c = a.itemSize * 3, src = a.array as Float32Array, out = new Float32Array(L.length * c);
            L.forEach((t, i) => out.set(src.subarray(t * c, t * c + c), i * c));
            q.setAttribute(k, new THREE.BufferAttribute(out, a.itemSize));
          }
          return q;
        };
        const p = g.attributes.position.array, rm = this.roofMat(Math.abs(Math.round(p[up[0] * 9] * 1.7 + p[up[0] * 9 + 2] * 3.1)));
        (this.parts.get(rm) ?? this.parts.set(rm, []).get(rm)!).push(pick(up));
        if (!rest.length) return;
        const r = pick(rest);
        g.dispose();
        (this.parts.get(m) ?? this.parts.set(m, []).get(m)!).push(r);
        return;
      }
    }
    (this.parts.get(m) ?? this.parts.set(m, []).get(m)!).push(g);
  }
  box(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, ry = 0, uv?: [number, number]) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (uv) scaleUV(g, uv[0], uv[1]);
    if (ry) g.rotateY(ry);
    g.translate(x, y + h / 2, z);
    if (w > 2 && d > 2) this.tops.push({ w, d, x, z, y0: y, y: y + h, ry, f: !!(m as THREE.MeshStandardMaterial).map?.userData.facade && h > 5 && w > 6 && d > 6 });
    this.add(g, m);
  }
  /** 창 무늬 상자 건물의 옥상: 난간벽·계단실·물탱크·실외기 */
  private dressRoofs() {
    const T = this.tops;
    this.tops = [];
    for (const t of T) {
      if (!t.f) continue;
      const c = Math.cos(t.ry), s = Math.sin(t.ry);
      const at = (u: number, v: number): [number, number] => [t.x + u * c + v * s, t.z - u * s + v * c];
      const inside = (o: (typeof T)[number], x: number, z: number) => {
        const dx = x - o.x, dz = z - o.z, oc = Math.cos(o.ry), os = Math.sin(o.ry);
        return Math.abs(dx * oc - dz * os) < o.w / 2 + 0.3 && Math.abs(dx * os + dz * oc) < o.d / 2 + 0.3;
      };
      // 위에 다른 덩어리가 얹혀 있으면 그대로 둠
      if (T.some((o) => o !== t && o.y > t.y + 0.2 && o.y0 < t.y + 4 && ([[0, 0], [0.3, 0.3], [-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3]] as const).some(([a, b]) => inside(o, ...at(a * t.w, b * t.d))))) continue;
      const h = Math.abs(Math.round(t.x * 7.3 + t.z * 5.1 + t.y * 3)) , wall = this.roofMat(h % 2), dark = this.roofMat(3);
      const bx = (w: number, hh: number, d: number, m: THREE.Material, u: number, v: number, dy = 0) => {
        const g = new THREE.BoxGeometry(w, hh, d);
        if (t.ry) g.rotateY(t.ry);
        const [x, z] = at(u, v);
        g.translate(x, t.y + dy + hh / 2, z);
        this.add(g, m);
      };
      const e = 0.28, ph = t.y > 40 ? 1.4 : 0.9;
      bx(t.w, ph, e, wall, 0, t.d / 2 - e / 2);
      bx(t.w, ph, e, wall, 0, -t.d / 2 + e / 2);
      bx(e, ph, t.d - e * 2, wall, t.w / 2 - e / 2, 0);
      bx(e, ph, t.d - e * 2, wall, -t.w / 2 + e / 2, 0);
      const sx = h % 2 ? 1 : -1, sz = h % 3 ? 1 : -1, big = Math.min(t.w, t.d);
      const hw = Math.min(5, t.w * 0.34), hd = Math.min(4, t.d * 0.34);
      bx(hw, t.y > 40 ? 4.2 : 2.7, hd, wall, sx * t.w * 0.22, sz * t.d * 0.2);
      if (t.y < 30 && h % 5 < 3) {
        const g = new THREE.CylinderGeometry(0.85, 0.9, 1.7, 12), [x, z] = at(sx * t.w * 0.22, sz * t.d * 0.2);
        g.translate(x, t.y + 3.55, z);
        this.add(g, (this.tank ??= new THREE.MeshStandardMaterial({ color: "#3f7fb4", roughness: 0.6 })));
      }
      for (let i = 0; i < Math.min(5, Math.floor(big / 3.4)); i++) bx(1, 0.85, 0.55, dark, -sx * (t.w * 0.38 - (i % 3) * 1.35), -sz * (t.d * 0.3 - Math.floor(i / 3) * 1.3), 0.1);
    }
  }
  private tank?: THREE.Material;
  build(group: THREE.Group, shadow = true) {
    this.dressRoofs();
    for (const [m, gs] of this.parts) {
      const g = mergeGeometries(gs, false);
      gs.forEach((x) => x.dispose());
      if (!g) continue;
      const me = new THREE.Mesh(g, m);
      me.castShadow = shadow;
      me.receiveShadow = true;
      group.add(me);
    }
    this.parts.clear();
    if (this.spots.trees.length || this.spots.folks.length) {
      const o = new THREE.Object3D();
      o.userData.spots = this.spots;
      group.add(o);
      this.spots = { trees: [], folks: [] };
    }
  }
}

export function scaleUV(g: THREE.BufferGeometry, su: number, sv: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return g;
}

/** 가로 s(0..S)·세로 v(0..V) 격자 면 */
function grid(S: number, V: number, P: (i: number, j: number) => V3, UV: (i: number, j: number) => [number, number]) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= V; j++)
    for (let i = 0; i <= S; i++) {
      pos.push(...P(i, j));
      uv.push(...UV(i, j));
    }
  for (let j = 0; j < V; j++)
    for (let i = 0; i < S; i++) {
      const a = j * (S + 1) + i, b = a + 1, c = a + S + 2, d = a + S + 1;
      idx.push(a, b, d, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** 면 방향 맞추기: want(법선, 점)이 거짓이면 뒤집음 */
function orient(g: THREE.BufferGeometry, want: (n: THREE.Vector3, p: THREE.Vector3) => boolean) {
  const i = Math.floor(g.attributes.position.count / 2);
  const n = new THREE.Vector3().fromBufferAttribute(g.attributes.normal as THREE.BufferAttribute, i);
  const p = new THREE.Vector3().fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, i);
  if (!want(n, p)) {
    const ix = g.index!.array as Uint32Array | Uint16Array;
    for (let k = 0; k < ix.length; k += 3) {
      const t = ix[k + 1];
      ix[k + 1] = ix[k + 2];
      ix[k + 2] = t;
    }
    g.index!.needsUpdate = true;
    g.computeVertexNormals();
  }
  return g;
}

/** 두 점을 잇는 각진 막대 (마루·난간대) */
/** 두 점을 잇는 사각 부재 (가운데 정렬, 수직이어도 됨) */
export function strut(b: Batch, m: THREE.Material, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, w: number, h = w) {
  const d = new THREE.Vector3(x2 - x1, y2 - y1, z2 - z1);
  const len = d.length();
  if (len < 1e-3) return;
  d.normalize();
  const g = new THREE.BoxGeometry(len, h, w);
  if (Math.abs(d.y) < 0.95) {
    // 비스듬히 가며 오르는 판(다리 상판)이 옆으로 기울지 않게 윗면을 늘 수평으로
    const up = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize();
    g.applyMatrix4(new THREE.Matrix4().makeBasis(d, up, new THREE.Vector3().crossVectors(d, up)));
  } else g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d));
  g.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  b.add(g, m);
}

export function beam(p1: THREE.Vector3, p2: THREE.Vector3, w: number, h: number, lift = 0) {
  const dir = p2.clone().sub(p1);
  const len = dir.length();
  dir.normalize();
  const up = new THREE.Vector3(0, 1, 0).sub(dir.clone().multiplyScalar(dir.y)).normalize();
  const side = new THREE.Vector3().crossVectors(dir, up);
  const g = new THREE.BoxGeometry(len, h, w);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(dir, up, side));
  const mid = p1.clone().add(p2).multiplyScalar(0.5).add(up.multiplyScalar(h / 2 + lift));
  g.translate(mid.x, mid.y, mid.z);
  return g;
}

export type Kit = ReturnType<typeof makeKit>;

export interface RoofOpt {
  /** 처마 끝 반너비(x)·반깊이(z) */
  A: number;
  B: number;
  /** 용마루 반길이 (팔작이면 합각 위치) */
  L: number;
  /** 처마에서 용마루까지 높이 */
  H: number;
  type: "hip" | "hipgable" | "gable";
  /** 팔작: 합각이 시작되는 높이 비율 */
  vg?: number;
  /** 추녀 끝 솟음·안허리 내밀기 (m) */
  lift?: number;
  flare?: number;
  /** 아래층 지붕(위가 뚫린 지붕)은 여기서 멈춤 */
  vMax?: number;
  /** 처마 두께 */
  t?: number;
  /** 마루 굵기 */
  rw?: number;
  japsang?: number;
  tile?: "gray" | "blue";
  /** 합각 벽 색 */
  gable?: THREE.Material;
  /** 민가: 단청 없는 나무 서까래 */
  soffit?: THREE.Material;
  rim?: THREE.Material;
}

export function makeKit(night: boolean) {
  const rnd = rng(7);
  // ── 무늬 ──
  const tileTex = (base: string, hi: string, lo: string) =>
    canvasTex(256, 128, (x, w, h) => {
      x.fillStyle = lo;
      x.fillRect(0, 0, w, h);
      const n = 6;
      for (let i = 0; i < n; i++) {
        const cx = (i + 0.5) * (w / n);
        const g = x.createLinearGradient(cx - 14, 0, cx + 14, 0);
        g.addColorStop(0, base);
        g.addColorStop(0.45, hi);
        g.addColorStop(1, base);
        x.fillStyle = g;
        x.fillRect(cx - 14, 0, 28, h);
        x.fillStyle = "rgba(0,0,0,0.18)";
        for (let k = 0; k < 3; k++) x.fillRect(cx - 14, (k * h) / 3, 28, 3);
      }
    });
  const T = {
    tile: tileTex("#50545a", "#6a6f75", "#383b40"),
    tileBlue: tileTex("#2b5c8e", "#4f86bb", "#1a3a5c"),
    soffit: canvasTex(128, 128, (x, w, h) => {
      x.fillStyle = "#1f4f44";
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        const cx = i * 16 + 8;
        x.fillStyle = "#2f7a64";
        x.fillRect(cx - 5, 0, 10, h);
        x.fillStyle = "#4a9a80";
        x.fillRect(cx - 5, 0, 3, h);
      }
      x.fillStyle = "#b8452f";
      x.fillRect(0, 0, w, 6);
    }),
    // 처마 끝: 위는 막새(기와 끝), 아래는 부연·서까래 끝 단청
    rim: canvasTex(256, 64, (x, w, h) => {
      x.fillStyle = "#2a2d31";
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        x.fillStyle = "#8d9196";
        x.beginPath();
        x.ellipse(i * 16 + 8, 10, 6, 7, 0, 0, Math.PI * 2);
        x.fill();
      }
      x.fillStyle = "#16362f";
      x.fillRect(0, 20, w, h - 20);
      for (let i = 0; i < 16; i++) {
        const cx = i * 16 + 8;
        x.fillStyle = "#2e7a63";
        x.fillRect(cx - 6, 24, 12, 14);
        x.fillStyle = "#e9a43a";
        x.fillRect(cx - 3, 28, 6, 6);
        x.fillStyle = "#2e7a63";
        x.beginPath();
        x.arc(cx, 50, 6, 0, Math.PI * 2);
        x.fill();
        x.fillStyle = "#d9573b";
        x.beginPath();
        x.arc(cx, 50, 3, 0, Math.PI * 2);
        x.fill();
      }
    }),
    // 창방·평방 단청 띠 (머리초 꽃무늬)
    band: canvasTex(256, 32, (x, w, h) => {
      x.fillStyle = "#2f7a62";
      x.fillRect(0, 0, w, h);
      x.fillStyle = "#1d4f80";
      x.fillRect(0, 0, w, 4);
      x.fillRect(0, h - 4, w, 4);
      for (const cx of [32, 160]) {
        x.fillStyle = "#c9452e";
        x.fillRect(cx - 18, 6, 36, h - 12);
        x.fillStyle = "#f1e2b8";
        x.beginPath();
        x.arc(cx, h / 2, 9, 0, Math.PI * 2);
        x.fill();
        x.fillStyle = "#e2a13a";
        x.beginPath();
        x.arc(cx, h / 2, 4, 0, Math.PI * 2);
        x.fill();
      }
    }),
    // 공포(다포) 띠
    bracket: canvasTex(128, 64, (x, w, h) => {
      x.fillStyle = "#123028";
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const cx = i * 32 + 16;
        x.fillStyle = "#2f7a62";
        x.fillRect(cx - 13, 6, 26, 10);
        x.fillStyle = "#3f6fa6";
        x.fillRect(cx - 10, 18, 20, 9);
        x.fillStyle = "#2f7a62";
        x.fillRect(cx - 8, 29, 16, 9);
        x.fillStyle = "#c9452e";
        x.fillRect(cx - 5, 40, 10, 10);
        x.fillStyle = "#e9dcb6";
        x.fillRect(cx - 13, 6, 26, 2);
        x.fillRect(cx - 10, 18, 20, 2);
        x.fillRect(cx - 8, 29, 16, 2);
      }
      x.fillStyle = "#2f7a62";
      x.fillRect(0, h - 12, w, 12);
    }),
    // 창호: 붉은 틀 + 초록 살 + 아래 궁판
    lattice: canvasTex(128, 256, (x, w, h) => {
      x.fillStyle = "#7c2a1f";
      x.fillRect(0, 0, w, h);
      x.fillStyle = "#e7dcc0";
      x.fillRect(10, 10, w - 20, h * 0.68);
      x.strokeStyle = "#2f6e58";
      x.lineWidth = 3;
      for (let i = 1; i < 8; i++) {
        x.beginPath();
        x.moveTo(10 + (i * (w - 20)) / 8, 10);
        x.lineTo(10 + (i * (w - 20)) / 8, 10 + h * 0.68);
        x.stroke();
      }
      for (let j = 1; j < 14; j++) {
        x.beginPath();
        x.moveTo(10, 10 + (j * h * 0.68) / 14);
        x.lineTo(w - 10, 10 + (j * h * 0.68) / 14);
        x.stroke();
      }
      x.fillStyle = "#2f6e58";
      x.fillRect(12, h * 0.72 + 10, w - 24, h * 0.28 - 22);
      x.fillStyle = "#7c2a1f";
      x.fillRect(w / 2 - 2, 0, 4, h);
    }),
    // 회벽 + 인방
    plaster: canvasTex(128, 128, (x, w, h) => {
      x.fillStyle = "#efe8da";
      x.fillRect(0, 0, w, h);
      x.fillStyle = "#8a3526";
      x.fillRect(0, h * 0.62, w, 6);
      x.fillStyle = "#d9d0bf";
      x.fillRect(0, h * 0.68, w, h * 0.32);
    }),
    // 석축: 크기 다른 마름돌 (아래 큰 돌)
    ashlar: canvasTex(512, 512, (x, w, h) => {
      x.fillStyle = "#8f877a";
      x.fillRect(0, 0, w, h);
      let yy = 0;
      let row = 0;
      while (yy < h) {
        const rh = row < 3 ? 58 : 44;
        let xx = -((row * 37) % 60);
        while (xx < w) {
          const bw = 70 + rnd() * 70;
          const l = 172 + rnd() * 34;
          x.fillStyle = `rgb(${l},${l - 6},${l - 18})`;
          x.fillRect(xx + 2, yy + 2, bw - 4, rh - 4);
          x.fillStyle = "rgba(255,255,255,0.12)";
          x.fillRect(xx + 2, yy + 2, bw - 4, 3);
          xx += bw;
        }
        yy += rh;
        row++;
      }
    }),
    brick: canvasTex(256, 128, (x, w, h) => {
      x.fillStyle = "#a9a59d";
      x.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++)
        for (let c = -1; c < 9; c++) {
          const l = 112 + rnd() * 26;
          x.fillStyle = `rgb(${l},${l + 2},${l + 4})`;
          x.fillRect(c * 32 + (r % 2) * 16 + 2, r * 16 + 2, 28, 12);
        }
    }),
    paving: canvasTex(512, 512, (x, w, h) => {
      x.fillStyle = "#9d968a";
      x.fillRect(0, 0, w, h);
      for (let r = 0; r < 9; r++) {
        let xx = -rnd() * 40;
        const rh = 50 + rnd() * 14;
        const y0 = (r * h) / 9;
        while (xx < w) {
          const bw = 40 + rnd() * 70;
          const l = 196 + rnd() * 26;
          x.fillStyle = `rgb(${l},${l - 4},${l - 14})`;
          x.beginPath();
          x.moveTo(xx + 2 + rnd() * 4, y0 + 2 + rnd() * 4);
          x.lineTo(xx + bw - 2 - rnd() * 4, y0 + 2 + rnd() * 4);
          x.lineTo(xx + bw - 2 - rnd() * 4, y0 + rh - 2 - rnd() * 4);
          x.lineTo(xx + 2 + rnd() * 4, y0 + rh - 2 - rnd() * 4);
          x.fill();
          xx += bw;
        }
      }
    }),
    granite: canvasTex(256, 256, (x, w, h) => {
      x.fillStyle = "#cfc8b9";
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 4000; i++) {
        const l = 150 + rnd() * 90;
        x.fillStyle = `rgba(${l},${l - 4},${l - 12},0.5)`;
        x.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
      x.strokeStyle = "rgba(90,84,74,0.5)";
      x.lineWidth = 2;
      for (let i = 0; i <= 4; i++) {
        x.beginPath();
        x.moveTo(0, (i * h) / 4);
        x.lineTo(w, (i * h) / 4);
        x.stroke();
        x.beginPath();
        x.moveTo((i * w) / 4 + ((i % 2) * w) / 8, 0);
        x.lineTo((i * w) / 4 + ((i % 2) * w) / 8, h);
        x.stroke();
      }
    }),
  };

  const M = (color: string, map?: THREE.Texture, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, map: map ?? null, roughness: 0.85, ...extra });
  const glow = (c: string, i: number) => (night ? { emissive: new THREE.Color(c), emissiveIntensity: i } : {});
  const m = {
    tile: M("#ffffff", T.tile, { roughness: 0.7 }),
    tileBlue: M("#ffffff", T.tileBlue, { roughness: 0.45, metalness: 0.1 }),
    ridge: M("#ecebe6", undefined, { roughness: 0.9 }),
    ridgeCap: M("#3a3d42"),
    soffit: M("#ffffff", T.soffit, glow("#2e6b55", 0.35)),
    rim: M("#ffffff", T.rim),
    band: M("#ffffff", T.band, glow("#6a8f70", 0.25)),
    bracket: M("#ffffff", T.bracket, glow("#5c7f68", 0.3)),
    column: M("#8a2d20", undefined, { roughness: 0.7 }),
    lattice: M("#ffffff", T.lattice, night ? { emissive: new THREE.Color("#ffb45e"), emissiveMap: T.lattice, emissiveIntensity: 0.9 } : {}),
    plaster: M("#ffffff", T.plaster),
    gable: M("#7a2c20"),
    ashlar: M("#ffffff", T.ashlar, { roughness: 0.95 }),
    brick: M("#ffffff", T.brick, { roughness: 0.95 }),
    paving: M("#ffffff", T.paving, { roughness: 1 }),
    granite: M("#ffffff", T.granite, { roughness: 0.95 }),
    dark: M("#141414", undefined, { roughness: 1 }),
    door: M("#8f2e20", undefined, { roughness: 0.75 }),
    wood: M("#6a4a33"),
    stoneLight: M("#d9d3c6", undefined, { roughness: 0.95 }),
  };

  return { m, T, M, rnd };
}

// ───────────────────────── 지붕 ─────────────────────────

const yv = (v: number) => 0.33 * v + 0.67 * v * v; // 오목한 지붕 물매
const kc = (s: number) => 0.28 * s * s + 0.72 * Math.pow(Math.abs(s), 6); // 가운데 낮고 추녀로 갈수록 솟음
const wv = (v: number) => (1 - v) * (1 - v);

/** 벽(반너비 wx·반깊이 wz, 윗면 높이 top) 위에 얹을 지붕의 처마 높이 */
export function eaveY(o: RoofOpt, wz: number, top: number) {
  const t = o.t ?? 0.5;
  return top + t - o.H * yv(Math.min(0.9, (o.B - wz) / o.B)) + 0.05;
}

export function roof(kit: Kit, b: Batch, o: RoofOpt, at: V3) {
  const { m } = kit;
  const { A, B, L, H, type } = o;
  const vg = o.vg ?? 0.55;
  const lift = o.lift ?? 0;
  const fl = o.flare ?? 0;
  const vMax = o.vMax ?? 1;
  const t = o.t ?? 0.5;
  const rw = o.rw ?? 0.55;
  const tileM = o.tile === "blue" ? m.tileBlue : m.tile;
  const [ox, oy, oz] = at;
  const aL = (v: number) => (type === "gable" ? A : type === "hip" ? A + (L - A) * v : v <= vg ? A + (L - A) * (v / vg) : L);
  const bv = (v: number) => B * (1 - v);
  const sg = (s: number) => (s > 0 ? 1 : s < 0 ? -1 : 0);
  // 앞(+z)·뒤 면, 옆(+x)·옆 면의 한 점
  const long = (s: number, v: number, back: boolean): V3 => {
    const k = kc(s) * wv(v);
    const x = s * aL(v) + sg(s) * fl * k;
    const z = bv(v) + fl * k;
    return [ox + (back ? -x : x), oy + H * yv(v) + lift * k, oz + (back ? -z : z)];
  };
  const short = (s: number, v: number, left: boolean): V3 => {
    const k = kc(s) * wv(v);
    const x = aL(v) + fl * k;
    const z = s * bv(v) + sg(s) * fl * k;
    return [ox + (left ? -x : x), oy + H * yv(v) + lift * k, oz + (left ? z : -z)];
  };
  const S = 28, V = 14;
  const slopeL = Math.hypot(B, H), slopeS = Math.hypot(A - L, H);
  const up = (n: THREE.Vector3) => n.y > 0;
  const down = (n: THREE.Vector3) => n.y < 0;
  const out = (n: THREE.Vector3, p: THREE.Vector3) => n.x * (p.x - ox) + n.z * (p.z - oz) > 0;
  const sTop = type === "hipgable" ? Math.min(vg, vMax) : vMax;
  const faces: { f: (s: number, v: number) => V3; v1: number; uL: number; sl: number }[] = [
    { f: (s, v) => long(s, v, false), v1: vMax, uL: A, sl: slopeL },
    { f: (s, v) => long(s, v, true), v1: vMax, uL: A, sl: slopeL },
  ];
  if (type !== "gable") {
    faces.push({ f: (s, v) => short(s, v, false), v1: sTop, uL: B, sl: slopeS });
    faces.push({ f: (s, v) => short(s, v, true), v1: sTop, uL: B, sl: slopeS });
  }
  const TU = 2.7; // 기와골 무늬 한 장 = 2.7m (골 6줄, 한 골 45cm)
  for (const F of faces) {
    const vs = (j: number) => (j / V) * F.v1;
    const ss = (i: number) => (i / S) * 2 - 1;
    b.add(orient(grid(S, V, (i, j) => F.f(ss(i), vs(j)), (i, j) => [(ss(i) * F.uL) / TU, (vs(j) * F.sl) / TU]), up), tileM);
    // 처마 밑 (단청 서까래)
    const vsS = (j: number) => (j / 4) * Math.min(0.4, F.v1);
    b.add(
      orient(
        grid(S, 4, (i, j) => {
          const p = F.f(ss(i), vsS(j));
          return [p[0], p[1] - t, p[2]];
        }, (i, j) => [(ss(i) * F.uL) / 1.2, vsS(j) * 3]),
        down,
      ),
      o.soffit ?? m.soffit,
    );
    // 처마 끝 띠
    b.add(
      orient(
        grid(S, 1, (i, j) => {
          const p = F.f(ss(i), 0);
          return [p[0], p[1] - t * j, p[2]];
        }, (i, j) => [(ss(i) * F.uL) / 2, 1 - j]),
        out,
      ),
      o.rim ?? m.rim,
    );
  }
  const P = (p: V3) => new THREE.Vector3(...p);
  // 추녀마루 (+ 잡상)
  const hipTop = type === "hipgable" ? vg : type === "hip" ? vMax : 0;
  if (type !== "gable")
    for (const back of [false, true])
      for (const s of [-1, 1]) {
        const n = 10;
        for (let i = 0; i < n; i++) {
          const v0 = hipTop * (i / n), v1 = hipTop * ((i + 1) / n);
          const p0 = P(long(s, v0, back)), p1 = P(long(s, v1, back));
          b.add(beam(p0, p1, rw, rw * 0.9), m.ridge);
          b.add(beam(p0, p1, rw * 1.15, rw * 0.3, rw * 0.9), m.ridgeCap);
        }
        // 끝이 살짝 들린 추녀 끝
        const e0 = P(long(s, 0, back)), e1 = P(long(s, 0.04, back));
        const tip = e0.clone().add(e0.clone().sub(e1).setY(0).normalize().multiplyScalar(rw * 1.6)).add(new THREE.Vector3(0, rw * 0.9, 0));
        b.add(beam(e0, tip, rw * 0.9, rw * 0.8), m.ridgeCap);
        const js = o.japsang ?? 0;
        for (let k = 0; k < js; k++) {
          const v = hipTop * (0.1 + (k / Math.max(1, js)) * 0.32);
          const p = P(long(s, v, back));
          const g = new THREE.BoxGeometry(rw * 0.55, rw * 0.85, rw * 0.55);
          g.translate(p.x, p.y + rw * 1.25 + rw * 0.42, p.z);
          b.add(g, m.ridgeCap);
        }
      }
  // 용마루 + 취두
  if (vMax >= 1) {
    const yT = oy + H;
    const ridgeL = type === "hip" ? L : type === "hipgable" ? L : A;
    const g1 = new THREE.BoxGeometry(ridgeL * 2 + rw, rw * 1.5, rw * 1.1);
    g1.translate(ox, yT + rw * 0.75 - 0.15, oz);
    b.add(g1, m.ridge);
    const g2 = new THREE.BoxGeometry(ridgeL * 2 + rw * 1.4, rw * 0.4, rw * 1.3);
    g2.translate(ox, yT + rw * 1.5 + rw * 0.2 - 0.15, oz);
    b.add(g2, m.ridgeCap);
    for (const sx of [-1, 1]) {
      const g = new THREE.BoxGeometry(rw * 1.4, rw * 2.6, rw * 1.3);
      g.rotateZ(sx * 0.18);
      g.translate(ox + sx * (ridgeL + rw * 0.4), yT + rw * 1.3, oz);
      b.add(g, m.ridgeCap);
    }
  }
  // 팔작·맞배: 합각 벽 + 내림마루
  if (type !== "hip" && vMax >= 1) {
    const v0 = type === "hipgable" ? vg : 0;
    const gx = type === "hipgable" ? L - 0.6 : A - 0.7;
    const sh = new THREE.Shape();
    const n = 10;
    sh.moveTo(-bv(v0), H * yv(v0) - t * 0.6);
    for (let i = 1; i <= n; i++) {
      const v = v0 + ((1 - v0) * i) / n;
      sh.lineTo(-bv(v), H * yv(v) - t * 0.6);
    }
    for (let i = n - 1; i >= 0; i--) {
      const v = v0 + ((1 - v0) * i) / n;
      sh.lineTo(bv(v), H * yv(v) - t * 0.6);
    }
    for (const sx of [-1, 1]) {
      const g = new THREE.ShapeGeometry(sh);
      g.rotateY((sx * Math.PI) / 2);
      g.translate(ox + sx * gx, oy, oz);
      b.add(g, o.gable ?? m.gable);
      // 내림마루: 합각 위 지붕 끝을 따라
      for (const sz of [-1, 1])
        for (let i = 0; i < n; i++) {
          const va = v0 + ((1 - v0) * i) / n, vb = v0 + ((1 - v0) * (i + 1)) / n;
          const p0 = new THREE.Vector3(ox + sx * (gx + 0.35), oy + H * yv(va), oz + sz * bv(va));
          const p1 = new THREE.Vector3(ox + sx * (gx + 0.35), oy + H * yv(vb), oz + sz * bv(vb));
          b.add(beam(p0, p1, rw * 0.8, rw * 0.7), m.ridge);
          b.add(beam(p0, p1, rw, rw * 0.25, rw * 0.7), m.ridgeCap);
        }
    }
    if (type === "hipgable") {
      // 합각 앞 턱 (지붕 안이 보이지 않게)
      const w = A + (L - A) - gx + fl * kc(1) * wv(vg) + 0.4;
      for (const sx of [-1, 1]) {
        const g = new THREE.BoxGeometry(w, 0.2, bv(vg) * 2);
        g.translate(ox + sx * (gx + w / 2 - 0.2), oy + H * yv(vg) - 0.12, oz);
        b.add(g, m.tile);
      }
    }
  }
}

// ───────────────────────── 몸채 ─────────────────────────

export type Infill = "door" | "window" | "wall" | "open" | "plank";

export interface HallOpt {
  xs: number[]; // 기둥 x 자리 (왼→오)
  zs: number[]; // 기둥 z 자리 (뒤→앞)
  y: number; // 기둥 밑 높이
  colH: number;
  colR?: number;
  front?: Infill;
  back?: Infill;
  sides?: Infill;
  /** 공포 띠 높이 (0이면 창방만) */
  bracketH?: number;
  /** 가운데 칸 문 위 현판 */
}

/** 기둥·벽·창호·창방·공포 */
export function hall(kit: Kit, b: Batch, o: HallOpt) {
  const { m } = kit;
  const r = o.colR ?? 0.32;
  const { xs, zs, y, colH } = o;
  const x0 = xs[0], x1 = xs[xs.length - 1], z0 = zs[0], z1 = zs[zs.length - 1];
  const col = (x: number, z: number) => {
    const g = new THREE.CylinderGeometry(r * 0.92, r, colH, 12);
    g.translate(x, y + colH / 2, z);
    b.add(g, m.column);
  };
  for (const x of xs) {
    col(x, z0);
    col(x, z1);
  }
  for (const z of zs.slice(1, -1)) {
    col(x0, z);
    col(x1, z);
  }
  const bandH = Math.min(0.7, colH * 0.12);
  const fillH = colH - bandH;
  const panel = (ax: number, az: number, bx: number, bz: number, kind: Infill, inset: number) => {
    if (kind === "open") return;
    const len = Math.hypot(bx - ax, bz - az) - r * 1.6;
    const ry = Math.atan2(-(bz - az), bx - ax);
    const cx = (ax + bx) / 2 + inset * Math.sin(ry), cz = (az + bz) / 2 + inset * Math.cos(ry);
    if (kind === "window") {
      const lowH = fillH * 0.42;
      b.box(len, lowH, 0.2, m.plaster, cx, y, cz, ry, [1, 0.5]);
      b.box(len, fillH - lowH, 0.16, m.lattice, cx, y + lowH, cz, ry, [Math.max(1, Math.round(len / 1.4)), 0.7]);
    } else if (kind === "door") b.box(len, fillH, 0.16, m.lattice, cx, y, cz, ry, [Math.max(1, Math.round(len / 1.3)), 1]);
    else if (kind === "plank") b.box(len, fillH, 0.16, m.door, cx, y, cz, ry);
    else b.box(len, fillH, 0.24, m.plaster, cx, y, cz, ry, [Math.max(1, Math.round(len / 2.5)), 1]);
  };
  for (let i = 0; i + 1 < xs.length; i++) {
    panel(xs[i], z1, xs[i + 1], z1, o.front ?? "door", 0);
    panel(xs[i], z0, xs[i + 1], z0, o.back ?? o.front ?? "door", 0);
  }
  for (let i = 0; i + 1 < zs.length; i++) {
    panel(x1, zs[i], x1, zs[i + 1], o.sides ?? "wall", 0);
    panel(x0, zs[i], x0, zs[i + 1], o.sides ?? "wall", 0);
  }
  // 창방 (기둥 머리 띠)
  const ring = (h: number, th: number, out: number, mt: THREE.Material, yy: number, uvLen: number) => {
    const W = x1 - x0 + 2 * out, D = z1 - z0 + 2 * out;
    b.box(W + th, h, th, mt, (x0 + x1) / 2, yy, z1 + out, 0, [W / uvLen, 1]);
    b.box(W + th, h, th, mt, (x0 + x1) / 2, yy, z0 - out, 0, [W / uvLen, 1]);
    b.box(D, h, th, mt, x1 + out, yy, (z0 + z1) / 2, Math.PI / 2, [D / uvLen, 1]);
    b.box(D, h, th, mt, x0 - out, yy, (z0 + z1) / 2, Math.PI / 2, [D / uvLen, 1]);
  };
  ring(bandH, r * 1.2, 0, m.band, y + colH - bandH, 4);
  const bh = o.bracketH ?? 0;
  if (bh > 0) ring(bh, 0.7, 0.1, m.bracket, y + colH, bh * 2);
  return y + colH + bh;
}

/** 돌 기단 (+ 앞 계단) */
export function platform(kit: Kit, b: Batch, w: number, d: number, h: number, y: number, z = 0, stairs: number[] = [0], stairW = 3) {
  b.box(w, h, d, kit.m.granite, 0, y, z, 0, [w / 3, h / 1.2]);
  for (const sx of stairs) steps(kit, b, sx, y, z + d / 2, h, stairW, 1);
}

/** 계단: (x, 아래 높이 y, 시작 z) 에서 dir 쪽으로 내려감 */
export function steps(kit: Kit, b: Batch, x: number, y: number, z: number, h: number, w: number, dir: 1 | -1, ry = 0) {
  const n = Math.max(2, Math.round(h / 0.18));
  const run = 0.32;
  for (let i = 0; i < n; i++) {
    const hh = h - (i * h) / n;
    const g = new THREE.BoxGeometry(w, hh, run);
    g.translate(0, y + hh / 2, dir * (i + 0.5) * run);
    if (ry) g.rotateY(ry);
    g.translate(x, 0, z);
    b.add(g, kit.m.stoneLight);
  }
}

/** 돌난간: 점들을 따라 기둥 + 두 줄 난간대 */
export function balustrade(kit: Kit, b: Batch, pts: THREE.Vector3[], h = 0.9, gapEvery = 2.2, skip?: (p: THREE.Vector3) => boolean) {
  const m = kit.m.stoneLight;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], c = pts[i + 1];
    const len = a.distanceTo(c);
    const n = Math.max(1, Math.round(len / gapEvery));
    for (let k = 0; k <= n; k++) {
      const p = a.clone().lerp(c, k / n);
      if (skip?.(p)) continue;
      b.box(0.24, h, 0.24, m, p.x, p.y, p.z);
      b.box(0.3, 0.12, 0.3, m, p.x, p.y + h, p.z);
    }
    for (let k = 0; k < n; k++) {
      const p0 = a.clone().lerp(c, k / n), p1 = a.clone().lerp(c, (k + 1) / n);
      const mid = p0.clone().lerp(p1, 0.5);
      if (skip?.(mid)) continue;
      b.add(beam(p0.clone().setY(p0.y + h * 0.82), p1.clone().setY(p1.y + h * 0.82), 0.14, 0.12), m);
      b.add(beam(p0.clone().setY(p0.y + h * 0.3), p1.clone().setY(p1.y + h * 0.3), 0.1, 0.22), m);
    }
  }
}

export function rectPts(hx: number, hz: number, y: number, cz = 0) {
  return [new THREE.Vector3(-hx, y, cz + hz), new THREE.Vector3(hx, y, cz + hz), new THREE.Vector3(hx, y, cz - hz), new THREE.Vector3(-hx, y, cz - hz), new THREE.Vector3(-hx, y, cz + hz)];
}

/**
 * 성문 석축: 앞에서 본 모양(사다리꼴)에 홍예(아치) 구멍을 뚫어 깊이 d로 뽑음.
 * arches: [가운데 x, 너비, 높이]
 */
export function gateBase(kit: Kit, b: Batch, o: { wb: number; wt: number; h: number; d: number; arches: [number, number, number][]; z?: number; doors?: boolean }) {
  const { wb, wt, h, d, arches } = o;
  const sh = new THREE.Shape();
  sh.moveTo(-wb / 2, 0);
  sh.lineTo(wb / 2, 0);
  sh.lineTo(wt / 2, h);
  sh.lineTo(-wt / 2, h);
  sh.lineTo(-wb / 2, 0);
  for (const [cx, w, ah] of arches) {
    const r = w / 2;
    const hole = new THREE.Path();
    hole.moveTo(cx - r, 0);
    hole.lineTo(cx - r, ah - r);
    hole.absarc(cx, ah - r, r, Math.PI, 0, true);
    hole.lineTo(cx + r, 0);
    hole.lineTo(cx - r, 0);
    sh.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 16 });
  scaleUV(g, 1 / 5, 1 / 5);
  g.translate(0, 0, -d / 2 + (o.z ?? 0));
  b.add(g, kit.m.ashlar);
  for (const [cx, w, ah] of arches) {
    // 홍예 머리 테두리 (밝은 돌)
    const r = w / 2;
    for (let i = 0; i < 9; i++) {
      const a0 = Math.PI * (i / 9), a1 = Math.PI * ((i + 1) / 9);
      const p0 = new THREE.Vector3(cx + Math.cos(a0) * (r + 0.25), ah - r + Math.sin(a0) * (r + 0.25), d / 2 + 0.06 + (o.z ?? 0));
      const p1 = new THREE.Vector3(cx + Math.cos(a1) * (r + 0.25), ah - r + Math.sin(a1) * (r + 0.25), d / 2 + 0.06 + (o.z ?? 0));
      b.add(beam(p0, p1, 0.12, 0.5, -0.25), kit.m.stoneLight);
    }
    if (o.doors) {
      const dsh = new THREE.Shape();
      dsh.moveTo(cx - r, 0);
      dsh.lineTo(cx - r, ah - r);
      dsh.absarc(cx, ah - r, r, Math.PI, 0, true);
      dsh.lineTo(cx + r, 0);
      const dg = new THREE.ExtrudeGeometry(dsh, { depth: 0.25, bevelEnabled: false, curveSegments: 12 });
      dg.translate(0, 0, (o.z ?? 0) + d * 0.18);
      b.add(dg, kit.m.door);
    } else {
      // 굴 속 어둠 (반대쪽이 비쳐 보이지 않게 가운데만 살짝 막음)
      const dsh = new THREE.Shape();
      dsh.moveTo(cx - r, 0);
      dsh.lineTo(cx - r, ah - r);
      dsh.absarc(cx, ah - r, r, Math.PI, 0, true);
      dsh.lineTo(cx + r, 0);
      const dg = new THREE.ShapeGeometry(dsh, 10);
      dg.translate(0, 0, (o.z ?? 0) - d * 0.05);
      b.add(dg, kit.m.dark);
    }
  }
}

/** 여장(성가퀴): 선을 따라 낮은 벽돌담, 일정 간격으로 틈 */
export function parapet(kit: Kit, b: Batch, a: THREE.Vector3, c: THREE.Vector3, h = 1.1, th = 0.55, seg = 3.2) {
  const len = a.distanceTo(c);
  const n = Math.max(1, Math.round(len / seg));
  const ry = Math.atan2(-(c.z - a.z), c.x - a.x);
  for (let i = 0; i < n; i++) {
    const p = a.clone().lerp(c, (i + 0.5) / n);
    const w = len / n - 0.35;
    b.box(w, h, th, kit.m.brick, p.x, p.y, p.z, ry, [w / 3, h / 1.5]);
    b.box(w + 0.1, 0.12, th + 0.12, kit.m.stoneLight, p.x, p.y + h, p.z, ry);
  }
}

/** 기와 얹은 담장 */
export function tiledWall(kit: Kit, b: Batch, a: THREE.Vector3, c: THREE.Vector3, h: number, th: number, mat?: THREE.Material) {
  const len = a.distanceTo(c);
  const ry = Math.atan2(-(c.z - a.z), c.x - a.x);
  const p = a.clone().lerp(c, 0.5);
  b.box(len, h, th, mat ?? kit.m.plaster, p.x, p.y, p.z, ry, [len / 3, 1]);
  const cap = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1);
  cap.rotateY(Math.PI / 4);
  cap.scale((len + 0.6) / Math.SQRT2, 0.55, (th + 1.0) / Math.SQRT2);
  cap.rotateY(ry);
  cap.translate(p.x, p.y + h + 0.27, p.z);
  b.add(cap, kit.m.ridgeCap);
}

// ───────────────────────── 근대·현대 건물 ─────────────────────────

/** 벽 무늬 표시(facade)를 단 그림 — Batch가 윗면에서 이 무늬를 뺌 */
function facade(w: number, h: number, draw: Parameters<typeof canvasTex>[2]) {
  const t = canvasTex(w, h, draw);
  t.userData.facade = true;
  return t;
}

/** 창 유리 한 장: 위는 하늘빛, 아래는 어두운 방 속 — 커튼·불빛은 가끔 */
function pane(x: CanvasRenderingContext2D, px: number, py: number, w: number, h: number, win: string, r: () => number, lit?: string) {
  if (lit && r() < 0.55) {
    x.fillStyle = lit;
    x.fillRect(px, py, w, h);
    if (r() < 0.5) {
      x.fillStyle = "rgba(90,50,20,0.28)";
      x.fillRect(px, py, w * (0.2 + r() * 0.25), h);
    }
    return;
  }
  const c = new THREE.Color(win), sky = new THREE.Color("#9fb9cc"), k = 0.2 + r() * 0.4;
  const g = x.createLinearGradient(px, py, px + w * 0.35, py + h);
  g.addColorStop(0, "#" + c.clone().lerp(sky, k).getHexString());
  g.addColorStop(0.55, "#" + c.clone().lerp(sky, k * 0.35).getHexString());
  g.addColorStop(1, "#" + c.clone().multiplyScalar(0.8).getHexString());
  x.fillStyle = g;
  x.fillRect(px, py, w, h);
  const q = r();
  if (q < 0.26) {
    // 커튼
    x.fillStyle = ["rgba(236,230,216,0.75)", "rgba(214,204,186,0.7)", "rgba(176,186,190,0.6)"][Math.floor(q * 11)];
    const cw = w * (0.22 + r() * 0.3);
    x.fillRect(px, py, cw, h);
    if (r() < 0.5) x.fillRect(px + w - cw * 0.8, py, cw * 0.8, h);
  } else if (q < 0.4) {
    // 블라인드
    x.fillStyle = "rgba(228,226,218,0.7)";
    x.fillRect(px, py, w, h * (0.25 + r() * 0.5));
  }
}

/** 창이 난 벽 무늬: 한 장 = 창 cols×rows 칸. 유리 비침·창틀·창턱·층 줄·빗물 자국까지 */
export function windowTex(o: { bg: string; frame?: string; win: string; lit?: string; cols: number; rows: number; arch?: boolean; ww?: number; wh?: number; band?: string; seed?: number }) {
  const r = rng(o.seed ?? 3);
  const px = Math.max(o.cols, o.rows) > 3 ? 512 : 384;
  return facade(px, px, (x, w, h) => {
    const bg = new THREE.Color(o.bg), sc = px / 256;
    x.fillStyle = o.bg;
    x.fillRect(0, 0, w, h);
    // 벽 얼룩 (칸마다 조금 다른 빛깔, 이어지게)
    for (let i = 0; i < 260; i++) {
      const l = r() < 0.5 ? 0 : 255;
      x.fillStyle = `rgba(${l},${l},${l},${0.012 + r() * 0.02})`;
      x.fillRect(Math.floor(r() * w), Math.floor(r() * h), 3 + r() * 26 * sc, 2 + r() * 14 * sc);
    }
    const cw = w / o.cols, ch = h / o.rows;
    const ww = cw * (o.ww ?? 0.5), wh = ch * (o.wh ?? 0.6);
    const shade = "#" + bg.clone().multiplyScalar(0.72).getHexString(), lite = "#" + bg.clone().lerp(new THREE.Color("#fff"), 0.45).getHexString();
    for (let j = 0; j < o.rows; j++) {
      // 층 사이 줄눈
      x.fillStyle = o.band ?? shade;
      x.globalAlpha = o.band ? 1 : 0.45;
      x.fillRect(0, j * ch + ch - (o.band ? 4 : 2) * sc, w, (o.band ? 4 : 2) * sc);
      x.globalAlpha = 1;
      for (let i = 0; i < o.cols; i++) {
        const cx = i * cw + cw / 2, y0 = j * ch + (ch - wh) / 2, x0 = cx - ww / 2;
        const path = (m: number) => {
          x.beginPath();
          x.moveTo(x0 - m, y0 + wh + m);
          x.lineTo(x0 - m, y0 + ww / 2);
          x.quadraticCurveTo(x0 - m, y0 - ww * 0.2 - m, cx, y0 - ww * 0.35 - m);
          x.quadraticCurveTo(x0 + ww + m, y0 - ww * 0.2 - m, x0 + ww + m, y0 + ww / 2);
          x.lineTo(x0 + ww + m, y0 + wh + m);
          x.closePath();
        };
        const fr = 3 * sc;
        if (o.arch) {
          if (o.frame) {
            x.fillStyle = o.frame;
            path(fr);
            x.fill();
          }
          x.save();
          path(0);
          x.clip();
          pane(x, x0, y0 - ww * 0.4, ww, wh + ww * 0.4, o.win, r, o.lit);
          x.restore();
        } else {
          x.fillStyle = "rgba(0,0,0,0.28)"; // 창 들어간 그늘
          x.fillRect(x0 - fr, y0 - fr - 1.5 * sc, ww + fr * 2, wh + fr * 2);
          x.fillStyle = o.frame ?? "#d8d9d8";
          x.fillRect(x0 - fr * 0.8, y0 - fr * 0.8, ww + fr * 1.6, wh + fr * 1.6);
          // 미닫이 두 짝 (넓으면 세 짝)
          const n = ww > wh * 1.7 ? 3 : 2, pw = ww / n, gap = Math.max(1, 1.6 * sc);
          for (let k = 0; k < n; k++) pane(x, x0 + k * pw + gap / 2, y0, pw - gap, wh, o.win, r, o.lit);
          x.fillStyle = "rgba(0,0,0,0.25)";
          x.fillRect(x0, y0, ww, 1.6 * sc);
          // 창턱 + 빗물 자국
          x.fillStyle = lite;
          x.fillRect(x0 - fr * 1.6, y0 + wh + fr * 0.8, ww + fr * 3.2, 2.4 * sc);
          x.fillStyle = "rgba(40,34,26,0.10)";
          for (let k = 0; k < 2; k++) x.fillRect(x0 + r() * ww, y0 + wh + fr * 2, 2 + r() * 5 * sc, ch * 0.24 * r());
        }
      }
    }
  });
}

/** 유리 커튼월 무늬 (세로 멀리언 + 층 띠): 판마다 비치는 하늘이 조금씩 다름 */
export function glassTex(o: { glass: string; glass2: string; mullion: string; floors: number; cols: number; lit?: string; seed?: number }) {
  const r = rng(o.seed ?? 5);
  return facade(512, 512, (x, w, h) => {
    const a = new THREE.Color(o.glass), b = new THREE.Color(o.glass2);
    const fh = h / o.floors, cw = w / o.cols;
    for (let j = 0; j < o.floors; j++)
      for (let i = 0; i < o.cols; i++) {
        const k = 0.5 + 0.35 * Math.sin((i / o.cols) * 6.283 + 1) * Math.cos((j / o.floors) * 6.283) + (r() - 0.5) * 0.34;
        const c = a.clone().lerp(b, Math.max(0, Math.min(1, k)));
        x.fillStyle = "#" + c.getHexString();
        x.fillRect(i * cw, j * fh, cw + 1, fh + 1);
        const g = x.createLinearGradient(0, j * fh, 0, (j + 1) * fh);
        g.addColorStop(0, "rgba(255,255,255,0.12)");
        g.addColorStop(1, "rgba(0,0,0,0.14)");
        x.fillStyle = g;
        x.fillRect(i * cw, j * fh, cw, fh);
        if (r() < 0.12) {
          x.fillStyle = "rgba(240,236,224,0.35)"; // 블라인드
          x.fillRect(i * cw + 1, j * fh, cw - 2, fh * (0.3 + r() * 0.5));
        }
        if (o.lit && r() < 0.45) {
          x.fillStyle = o.lit;
          x.globalAlpha = 0.4 + r() * 0.6;
          x.fillRect(i * cw + 2, j * fh + 4, cw - 4, fh - 8);
          x.globalAlpha = 1;
        }
      }
    x.fillStyle = o.mullion;
    for (let j = 0; j < o.floors; j++) x.fillRect(0, j * fh, w, Math.max(2, fh * 0.13));
    for (let i = 0; i < o.cols; i++) x.fillRect(i * cw, 0, 2.4, h);
  });
}

/** 단면이 둥근 네모(반너비 hx·hz, 모서리 반지름 rc)인 층을 쌓아 올린 탑. prof(t) → [hx, hz, rc], t = 0..1 */
export function loft(y0: number, y1: number, steps: number, prof: (t: number) => [number, number, number], uvW: number, uvH: number, seam = 0, cap = true) {
  const N = 72;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= steps; j++) {
    const t = j / steps;
    const [hx, hz, rc] = prof(t);
    const y = y0 + (y1 - y0) * t;
    let acc = 0;
    let prev: [number, number] | null = null;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      // 둥근 네모: 사각 위 점을 모서리에서 원으로
      const c = Math.cos(a), s = Math.sin(a);
      const k = Math.max(Math.abs(c) / hx, Math.abs(s) / hz);
      let px = c / k, pz = s / k;
      const ix = hx - rc, iz = hz - rc;
      if (Math.abs(px) > ix && Math.abs(pz) > iz) {
        const ox = Math.sign(px) * ix, oz = Math.sign(pz) * iz;
        const dx = px - ox, dz = pz - oz, dl = Math.hypot(dx, dz) || 1;
        px = ox + (dx / dl) * rc;
        pz = oz + (dz / dl) * rc;
      }
      // 면 가운데 세로 홈 (롯데타워)
      if (seam) {
        const fx = Math.abs(px) < 1e-6 ? 0 : px, fz = pz;
        const onX = Math.abs(fz) < hz * 0.08 && Math.abs(fx) > ix, onZ = Math.abs(fx) < hx * 0.08 && Math.abs(fz) > iz;
        if (onX) px -= Math.sign(px) * seam;
        if (onZ) pz -= Math.sign(pz) * seam;
      }
      if (prev) acc += Math.hypot(px - prev[0], pz - prev[1]);
      prev = [px, pz];
      pos.push(px, y, pz);
      uv.push(acc / uvW, (y - y0) / uvH);
    }
  }
  for (let j = 0; j < steps; j++)
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i, b = a + 1, c = a + N + 2, d = a + N + 1;
      idx.push(a, d, b, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  orient(g, (n, p) => n.x * p.x + n.z * p.z > 0);
  if (!cap) return g;
  const [hx, hz] = prof(1);
  const top = new THREE.BoxGeometry(hx * 2 * 0.98, 0.4, hz * 2 * 0.98);
  top.translate(0, y1, 0);
  return mergeGeometries([g.toNonIndexed(), top.toNonIndexed()].map((x) => {
    for (const k of Object.keys(x.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") x.deleteAttribute(k);
    return x;
  }))!;
}

/** 원기둥·원뿔 단면 (y, r) 목록으로 도는 몸통 */
export function lathe(pts: [number, number][], seg = 40) {
  return new THREE.LatheGeometry(pts.map(([y, r]) => new THREE.Vector2(Math.max(0.001, r), y)), seg);
}
