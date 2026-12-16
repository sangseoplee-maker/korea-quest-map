/**
 * N서울타워 실물 크기 모형 (단위 m, 원점 = 타워 몸통 밑동, 북쪽 = -z)
 *
 * 관광공사 사진 대조 (남산공원 안내센터 앞·팔각정 광장·전망대 입구에서 찍은 것):
 *  - 몸통: 곧은 흰 원기둥 (지름 약 8.4m, 거의 가늘어지지 않음), 밑동은 둥근 유리 원통이 감쌈
 *  - 전망대 머리(약 115~153m): 아래는 어두운 회색 접시 모양 밑면(몸통에서 둥글게 퍼짐),
 *    짙은 유리 + 흰 층 띠 3개 층(가장 넓음) → 한 단 들어간 2개 층 → 둥근 뚜껑 → 난간 두른 단
 *  - 안테나(153~236.7m): 빨강·흰 철골 사각 격자탑이 위로 가늘어지고 중간중간 둥근 작업대, 꼭대기는 가는 침
 *  - 서쪽 옆 빨강·흰 철골 송신탑(약 110m, OSM 건물 자리)
 */
import * as THREE from "three";
import { Batch, glassTex, lathe, strut } from "./dioramaKit";

export const NTOWER_H = 236.7;
/** 서쪽 송신탑 자리 (타워 기준, OSM 건물 윤곽 가운데) */
export const NTOWER_MAST: [number, number] = [-67.8, 2.6];

/** 사각 철골 격자탑: y0~y1, 아래 너비 w0 → 위 w1, 칸 높이 p, 색 띠는 bands([시작 높이, 색 재질]) */
function lattice(b: Batch, cx: number, cz: number, y0: number, y1: number, w0: number, w1: number, p: number, matAt: (y: number) => THREE.Material, leg = 0.45, brace = 0.18) {
  const hw = (y: number) => (w0 + (w1 - w0) * ((y - y0) / (y1 - y0))) / 2;
  const n = Math.max(1, Math.round((y1 - y0) / p));
  const C: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < n; i++) {
    const ya = y0 + ((y1 - y0) * i) / n, yb = y0 + ((y1 - y0) * (i + 1)) / n;
    const m = matAt((ya + yb) / 2);
    const ha = hw(ya), hb = hw(yb);
    for (let k = 0; k < 4; k++) {
      const [sx, sz] = C[k], [tx, tz] = C[(k + 1) % 4];
      strut(b, m, cx + sx * ha, ya, cz + sz * ha, cx + sx * hb, yb, cz + sz * hb, leg); // 기둥
      strut(b, m, cx + sx * hb, yb, cz + sz * hb, cx + tx * hb, yb, cz + tz * hb, brace); // 가로재
      // X 가새
      strut(b, m, cx + sx * ha, ya, cz + sz * ha, cx + tx * hb, yb, cz + tz * hb, brace);
      strut(b, m, cx + tx * ha, ya, cz + tz * ha, cx + sx * hb, yb, cz + sz * hb, brace);
    }
  }
}

export interface NTower {
  group: THREE.Group;
  update: (t: number) => void;
}

/** withMast: 서쪽 송신탑도 같이 (지도), base: 밑동 유리 원통 (지도에선 OSM 타워 플라자 건물 위로 솟음) */
export function buildNSeoulTower(night: boolean, withMast = true): NTower {
  const g = new THREE.Group();
  const b = new Batch();
  const M = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.1, ...o });
  // 밤: 몸통은 색 조명이 천천히 바뀜 (지도에선 dimNightGlow가 1/3로)
  const shaftM = M("#f1f2f2", { roughness: 0.45, emissive: new THREE.Color(night ? "#5f8fff" : "#000"), emissiveIntensity: night ? 0.55 : 0 });
  const white = M("#eceeee");
  const under = M("#5b6066", { roughness: 0.5, metalness: 0.3 });
  const gT = glassTex({ glass: "#2f3d4a", glass2: "#1f2a35", mullion: "#8e979d", floors: 3, cols: 48, lit: night ? "#ffd99a" : undefined, seed: 3 });
  gT.wrapS = THREE.RepeatWrapping;
  const glass = M("#ffffff", { map: gT, roughness: 0.2, metalness: 0.35, ...(night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: gT, emissiveIntensity: 0.7 } : {}) });
  const gT2 = glassTex({ glass: "#344453", glass2: "#24313d", mullion: "#959ea4", floors: 2, cols: 40, lit: night ? "#ffd99a" : undefined, seed: 8 });
  const glass2 = M("#ffffff", { map: gT2, roughness: 0.2, metalness: 0.35, ...(night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: gT2, emissiveIntensity: 0.7 } : {}) });
  const red = M("#d2382c", { roughness: 0.6 });
  const steelW = M("#f2f2ef", { roughness: 0.6 });
  // 몸통
  b.add(lathe([[0, 4.5], [60, 4.3], [114, 4.15]], 32), shaftM);
  // 밑동 둥근 유리 원통 (전망대 입구 건물) + 지붕 띠
  const dT = glassTex({ glass: "#9fb6c2", glass2: "#7d97a5", mullion: "#e6e8e8", floors: 4, cols: 36, lit: night ? "#ffe2b0" : undefined, seed: 2 });
  b.add(lathe([[0, 10.5], [19, 10.5]], 40), M("#ffffff", { map: dT, roughness: 0.15, metalness: 0.2, ...(night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: dT, emissiveIntensity: 0.5 } : {}) }));
  b.add(lathe([[19, 11], [20.2, 11], [21, 8], [21.4, 4.6]], 40), white);
  // 전망대 밑면: 어두운 접시
  b.add(lathe([[113.5, 4.15], [115, 6.5], [117.5, 10.5], [120.5, 14], [123.5, 16.1], [124, 16.2]], 48), under);
  // 넓은 3개 층 (짙은 유리 + 흰 층 띠)
  b.add(lathe([[124, 16.2], [139, 16.2]], 64), glass);
  for (const y of [124, 129, 134, 139]) b.add(lathe([[y - 0.45, 16.45], [y + 0.45, 16.45]], 64), white);
  // 한 단 들어간 2개 층
  b.add(new THREE.CylinderGeometry(16.3, 16.3, 0.4, 64).translate(0, 139.6, 0), white); // 테라스 바닥
  b.add(lathe([[139.6, 14.1], [146.5, 14.1]], 56), glass2);
  for (const y of [143, 146.6]) b.add(lathe([[y - 0.4, 14.35], [y + 0.4, 14.35]], 56), white);
  // 둥근 뚜껑 + 안테나 받침 단(난간)
  b.add(lathe([[146.9, 14.2], [148.6, 12.6], [150.2, 9.6], [151.4, 6.6], [152.2, 5.2]], 48), white);
  b.add(new THREE.CylinderGeometry(5.6, 5.6, 0.5, 24).translate(0, 152.4, 0), white);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    b.box(0.12, 1.1, 0.12, white, Math.cos(a) * 5.4, 152.6, Math.sin(a) * 5.4);
  }
  // 안테나: 빨강·흰 격자탑 (색 띠는 사진대로 아래부터 빨강 → 흰 → 빨강 → 흰 → 빨강)
  const band = (y: number) => (y < 170 ? red : y < 178 ? steelW : y < 195 ? red : y < 203 ? steelW : red);
  lattice(b, 0, 0, 152.6, 214, 7.2, 2.6, 3.4, band, 0.42, 0.16);
  // 작업대 고리
  for (const [y, r] of [[170, 5.2], [195, 3.6], [214, 2.4]] as [number, number][]) {
    b.add(new THREE.CylinderGeometry(r, r, 0.5, 20).translate(0, y, 0), steelW);
    b.add(new THREE.TorusGeometry(r, 0.08, 4, 24).rotateX(Math.PI / 2).translate(0, y + 1.1, 0), steelW);
  }
  // 꼭대기 침 (빨강·흰 마디)
  for (let i = 0; i < 6; i++) {
    const y = 214 + i * 3.6;
    b.add(new THREE.CylinderGeometry(0.75 - i * 0.08, 0.8 - i * 0.08, 3.6, 10).translate(0, y + 1.8, 0), i % 2 ? steelW : red);
  }
  b.add(new THREE.CylinderGeometry(0.18, 0.32, NTOWER_H - 235.6, 8).translate(0, 235.6 + (NTOWER_H - 235.6) / 2, 0), steelW);
  // 서쪽 송신탑
  if (withMast) {
    const [mx, mz] = NTOWER_MAST;
    const mband = (y: number) => (Math.floor(y / 11) % 2 ? steelW : red);
    lattice(b, mx, mz, -8, 96, 11, 2.2, 4, mband, 0.5, 0.2);
    for (const y of [30, 60, 84]) b.add(new THREE.CylinderGeometry(3.4 - y / 40, 3.4 - y / 40, 0.4, 4).rotateY(Math.PI / 4).translate(mx, y, mz), steelW);
    for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.45 - i * 0.07, 0.5 - i * 0.07, 4, 8).translate(mx, 96 + i * 4 + 2, mz), i % 2 ? steelW : red);
  }
  b.build(g);
  // 항공 장애등 (깜빡임)
  const beacon = new THREE.MeshStandardMaterial({ color: "#ff3b30", emissive: new THREE.Color("#ff2a1a"), emissiveIntensity: night ? 2 : 0.6 });
  for (const y of [NTOWER_H, 214.6, 170.6]) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(y === NTOWER_H ? 0.6 : 0.45, 10, 8), beacon);
    s.position.set(0, y, 0);
    g.add(s);
  }
  const col = new THREE.Color();
  return {
    group: g,
    update: (t: number) => {
      beacon.emissiveIntensity = Math.sin(t * 3) > 0 ? (night ? 2.2 : 1) : 0.15;
      if (night) {
        col.setHSL((0.6 + t * 0.012) % 1, 0.7, 0.55);
        shaftM.emissive.copy(col);
      }
    },
  };
}
