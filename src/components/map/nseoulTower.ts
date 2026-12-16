/**
 * N서울타워 실물 크기 모형 (단위 m, 원점 = 타워 몸통 밑동, 북쪽 = -z)
 *
 * 모양은 블렌더(bpy)로 지은 `public/models/nseoul-tower.glb` (`scripts/blender/nseoul_tower.py`), 관광공사 사진 대조:
 *  - 몸통: 곧은 흰 원기둥 (지름 약 9m), 밑동은 둥근 유리 원통이 감쌈
 *  - 전망대 머리(113~153m): 몸통에서 둥글게 퍼지는 어두운 접시 밑면 → 짙은 유리·흰 층 띠·흰 세로살 3개 층(가장 넓음)
 *    → 흰 테라스 단 → 한 단 들어간 2개 층 → 둥근 뚜껑 → 난간 두른 단
 *  - 안테나(153~236.7m): 빨강·흰 사각 철골 격자탑, 밑동에 사방으로 뻗은 안테나 팔, 가운데 둥근 흰 작업대, 빨강·흰 마디 침
 *  - 서쪽 옆 빨강·흰 철골 송신탑(약 110m, OSM 건물 자리) — glb 노드 이름 Mast*
 * glb 재질 이름(NST_*)마다 여기서 우리 재질로 바꿈: 유리 무늬(밤엔 켜진 창), 밤 몸통 색 조명이 천천히 바뀜, 장애등 깜빡임.
 * glb는 처음 쓸 때 한 번 받아 둠(받는 동안은 보이지 않는 크기 상자 → 다 받으면 ready).
 */
import * as THREE from "three";
import { canvasTex, fillFromGlb, skyTex, type GlbPart } from "./glbModel";

export const NTOWER_H = 236.7;
/** 서쪽 송신탑 자리 (타워 기준, OSM 건물 윤곽 가운데) */
export const NTOWER_MAST: [number, number] = [-67.8, 2.6];

export interface NTower {
  group: THREE.Group;
  update: (t: number) => void;
  ready?: Promise<void>;
}

type Tex = Record<"head" | "headLit" | "upper" | "upperLit" | "drum" | "drumLit" | "under" | "skyDay" | "skyNight", THREE.CanvasTexture>;
let texCache: Tex | null = null;

/**
 * glb UV(블렌더 스크립트와 맞춤, 캔버스 위 = 모형 위):
 *  NST_Glass 한 장 = 8칸 × 3개 층(124~139m, 둘레 48칸 — 칸 사이는 흰 세로살 모형), NST_Glass2 = 8칸 × 2개 층,
 *  NST_Drum = 6칸 × 4개 층, NST_Under = 둘레 1/24 판 × 접시 전체
 */
function textures(): Tex {
  if (texCache) return texCache;
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const T = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => canvasTex(w, h, draw, false);
  /** 유리 칸들: 판마다 하늘 비침이 조금 다른 짙은 유리 (위가 밝음) */
  const panes = (x: CanvasRenderingContext2D, W: number, H: number, cols: number, floors: number, top: number[], bot: number[]) => {
    const cw = W / cols, fh = H / floors;
    for (let j = 0; j < floors; j++)
      for (let i = 0; i < cols; i++) {
        const k = 0.9 + rnd() * 0.2;
        const g = x.createLinearGradient(0, j * fh, 0, (j + 1) * fh);
        g.addColorStop(0, `rgb(${top.map((c) => Math.round(c * k)).join(",")})`);
        g.addColorStop(1, `rgb(${bot.map((c) => Math.round(c * k)).join(",")})`);
        x.fillStyle = g;
        x.fillRect(i * cw, j * fh, cw, fh);
      }
  };
  /** 밤: 켜진 창만 (나머지 검정 → 발광 없음) */
  const lit = (W: number, H: number, cols: number, floors: number, p: number, pad: number) =>
    T(W, H, (x) => {
      x.fillStyle = "#000";
      x.fillRect(0, 0, W, H);
      const cw = W / cols, fh = H / floors;
      for (let j = 0; j < floors; j++)
        for (let i = 0; i < cols; i++)
          if (rnd() < p) {
            x.fillStyle = rnd() < 0.75 ? "#ffd9a3" : "#eef3ff";
            x.globalAlpha = 0.5 + rnd() * 0.5;
            x.fillRect(i * cw + pad, j * fh + pad * 2, cw - pad * 2, fh - pad * 4);
            x.globalAlpha = 1;
          }
    });
  const head = T(256, 192, (x) => {
    panes(x, 256, 192, 8, 3, [104, 126, 146], [46, 60, 74]);
    // 층 가운데 가로 창살
    x.fillStyle = "#56616b";
    for (let j = 0; j < 3; j++) x.fillRect(0, j * 64 + 40, 256, 2);
  });
  const upper = T(256, 128, (x) => {
    panes(x, 256, 128, 8, 2, [112, 132, 150], [52, 66, 80]);
    x.fillStyle = "#a9b1b7";
    for (let i = 0; i < 8; i++) x.fillRect(i * 32, 0, 3, 128);
  });
  const drum = T(192, 256, (x) => {
    panes(x, 192, 256, 6, 4, [176, 196, 208], [118, 146, 160]);
    x.fillStyle = "#e9ebeb";
    for (let j = 0; j < 4; j++) x.fillRect(0, j * 64, 192, 7);
    for (let i = 0; i < 6; i++) x.fillRect(i * 32, 0, 3, 256);
  });
  const under = T(64, 256, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#6c7278");
    g.addColorStop(1, "#4f545a");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 256);
    x.fillStyle = "#3f4449";
    x.fillRect(0, 0, 2, 256);
    for (const y of [70, 150, 210]) x.fillRect(0, y, 64, 2);
  });
  texCache = {
    head,
    headLit: lit(256, 192, 8, 3, 0.6, 3),
    upper,
    upperLit: lit(256, 128, 8, 2, 0.55, 3),
    drum,
    drumLit: lit(192, 256, 6, 4, 0.5, 5),
    under,
    skyDay: skyTex("#6f9fd6", "#e4edf4", "#7d8489"),
    skyNight: skyTex("#0a1226", "#26324a", "#0c0f14"),
  };
  return texCache;
}

function materials(night: boolean) {
  const T = textures();
  const S = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.1, ...o });
  const envMap = night ? T.skyNight : T.skyDay;
  const litOf = (m: THREE.Texture, k: number) => (night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: m, emissiveIntensity: k } : {});
  // 밤: 몸통은 색 조명이 천천히 바뀜 (지도에선 dimNightGlow가 1/3로)
  const shaft = S({ color: "#f1f2f2", roughness: 0.45, emissive: new THREE.Color(night ? "#5f8fff" : "#000"), emissiveIntensity: night ? 0.55 : 0 });
  const beacon = S({ color: "#ff3b30", emissive: new THREE.Color("#ff2a1a"), emissiveIntensity: night ? 2 : 0.6 });
  const mats: Record<string, THREE.Material> = {
    NST_Shaft: shaft,
    NST_White: S({ color: "#eceeee" }),
    NST_Under: S({ color: "#ffffff", map: T.under, roughness: 0.5, metalness: 0.3 }),
    NST_Glass: S({ color: "#ffffff", map: T.head, envMap, roughness: 0.16, metalness: 0.5, ...litOf(T.headLit, 0.75) }),
    NST_Glass2: S({ color: "#ffffff", map: T.upper, envMap, roughness: 0.16, metalness: 0.5, ...litOf(T.upperLit, 0.7) }),
    NST_Drum: S({ color: "#ffffff", map: T.drum, envMap, roughness: 0.15, metalness: 0.35, ...litOf(T.drumLit, 0.5) }),
    NST_Red: S({ color: "#d2382c", roughness: 0.6 }),
    NST_Steel: S({ color: "#f2f2ef", roughness: 0.6 }),
    NST_Dark: S({ color: "#4d5359" }),
    NST_Beacon: beacon,
  };
  return { mats, shaft, beacon };
}

/** withMast: 서쪽 송신탑도 같이 (지도 — 디오라마 창에선 받침 밖이라 뺌) */
export function buildNSeoulTower(night: boolean, withMast = true): NTower {
  const g = new THREE.Group();
  g.name = "nSeoulTower";
  const { mats, shaft, beacon } = materials(night);
  const add = (list: GlbPart[]) => {
    for (const p of list) {
      if (!withMast && p.node.startsWith("Mast")) continue;
      const m = new THREE.Mesh(p.geo.clone(), mats[p.mat] ?? mats.NST_White);
      m.castShadow = p.mat !== "NST_Beacon";
      m.receiveShadow = true;
      g.add(m);
    }
  };
  const ready = fillFromGlb(g, "nseoul-tower.glb", [34, NTOWER_H, 34], add);
  const col = new THREE.Color();
  return {
    group: g,
    ready,
    update: (t: number) => {
      beacon.emissiveIntensity = Math.sin(t * 3) > 0 ? (night ? 2.2 : 1) : 0.15;
      if (night) {
        col.setHSL((0.6 + t * 0.012) % 1, 0.7, 0.55);
        shaft.emissive.copy(col);
      }
    },
  };
}
