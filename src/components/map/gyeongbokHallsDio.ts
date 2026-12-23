/**
 * 경회루·향원정·부용지·대온실·운현궁 디오라마 창 모형 (블렌더 glb, 지도용·재질은 gyeongbokHalls.ts)
 */
import * as THREE from "three";
import { addLights, type DioModel } from "./dioramaModels";
import { fillFromGlb } from "./glbModel";
import { CG_GLB, GB_GLB, UH_GLB, gbMaterials, gbMeshes } from "./gyeongbokHalls";
import { hanokMaterials } from "./hanokMaterials";

/**
 * 디오라마 창용: 연못째 (물·둘레 땅 포함). 받침 윗면(y 0) 아래로 물이 숨지 않게 모형을 LIFT만큼 올림
 * (물 y -0.65 → 0.25, 연못 둘레 땅 0 → 0.9, 땅 고리 바깥 옆면이 받침까지 내려옴).
 * shift = 받침 가운데에서 노드 원점까지 [x, z], 연못이 받침보다 크면 clip으로 가장자리에서 자름
 */
const LIFT = 0.9;
function pondModel(
  night: boolean,
  node: string,
  shift: [number, number],
  bounds: [number, number, number],
  keep: [number, number],
  extra: Omit<DioModel, "group" | "ready" | "keep">,
  /** 밤 조명 [x, y, z, 겨눈 x, y, z] (노드 좌표) */
  lights: [number, number, number, number, number, number][],
  file = GB_GLB,
  lift = LIFT,
): DioModel {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.set(shift[0], lift, shift[1]);
  g.add(inner);
  const mats = file === UH_GLB ? { ...gbMaterials(night), ...hanokMaterials(night) } : gbMaterials(night);
  const ready = fillFromGlb(g, file, bounds, (parts) => {
    for (const n of [node, `${node}Water`, `${node}Ground`]) gbMeshes(parts, n, mats, inner);
  });
  addLights(inner, night, lights, "#ffc27a", 0.8);
  return { group: g, ready, keep, clip: true, ...extra };
}

/** 경회루: 정면 동쪽 — 받침 가운데를 누각 서쪽으로 20m 두어 연못 서쪽(섬 둘)까지 담고, 서쪽 끝은 받침에서 자름 */
function gyeonghoeru(night: boolean): DioModel {
  const sx = 20;
  const PT = 1.15 + LIFT; // 기단 윗면
  return pondModel(
    night,
    "Gyeonghoeru",
    [sx, 0],
    [120, 22, 120],
    [60, 60],
    {
      walk: [
        [sx + 13.8, -17, sx + 17, 17, PT],
        [sx - 17.5, -17, sx - 16.3, 17, PT],
        [sx + 33, -50, sx + 45, 50, LIFT - 0.02],
      ],
      cam: { yaw: 1.05, dist: 0.6, lift: 0.6 },
    },
    [
      [40, 3, -16, 0, 9, 0],
      [40, 3, 16, 0, 9, 0],
      [-30, 3, 0, 0, 9, 0],
    ],
  );
}

/** 향원정: 북쪽 연못 가운데 섬, 취향교는 섬 북쪽으로 — 남쪽 둔치에서 바라봄 (연못 둘레 땅은 받침 가장자리에서 자름) */
function hyangwonjeong(night: boolean): DioModel {
  const sz = -5.5;
  return pondModel(
    night,
    "Hyangwonjeong",
    [0, sz],
    [84, 14, 84],
    [40, 40],
    {
      walk: [
        [-34, 42.5, 34, 44.8, LIFT - 0.02],
        [-44.5, -30, -42, 30, LIFT - 0.02],
      ],
      cam: { yaw: 0.45, dist: 0.5, lift: 0.6 },
    },
    [
      [0, 2.5, 30, 0, 6, 0],
      [-22, 2.5, 10, 0, 6, 0],
      [22, 2.5, 10, 0, 6, 0],
    ],
  );
}

/** 노드 좌표 걷는 네모 → 받침 좌표 */
const shiftWalk = (sh: [number, number], y: number, ws: [number, number, number, number][]) =>
  ws.map(([x0, z0, x1, z1]) => [x0 + sh[0], z0 + sh[1], x1 + sh[0], z1 + sh[1], y] as [number, number, number, number, number]);

/**
 * 창덕궁 후원 부용지 일곽: 남쪽 부용정 → 연못 → 어수문 → 화계 위 주합루(북쪽). 연못 긴 변이 받침 x축.
 * 받침 가운데를 연못 북쪽 22m(화계 앞)에 두어 연못 남쪽 둔치부터 주합루 뒤 서향각까지 담음
 */
function buyongji(night: boolean): DioModel {
  const sh: [number, number] = [-1, 22];
  return pondModel(
    night,
    "Buyongji",
    sh,
    [104, 22, 106],
    [50, 50],
    {
      walk: shiftWalk(sh, LIFT - 0.02, [
        [-44, 24.5, 44, 28.5],
        [-47, -18, -34, 20],
        [-8, -21, 8, -18.5],
      ]),
      cam: { yaw: 0.5, dist: 0.55, lift: 0.55 },
    },
    [
      [0, 2.5, 27, 0.5, 5, 16],
      [-2, 6.5, -31, 2, 9, -44],
      [20, 2.5, 4, 31, 5, -12],
    ],
    CG_GLB,
  );
}

/** 창경궁 대온실: 정면(남쪽) 앞뜰 분수·화단에서 바라봄. 물이 없어 바닥만 받침 위로 살짝 */
function daeonsil(night: boolean): DioModel {
  const sh: [number, number] = [0, -5];
  const y = 0.06;
  return pondModel(
    night,
    "Daeonsil",
    sh,
    [50, 14, 50],
    [25, 25],
    {
      walk: shiftWalk(sh, y + 0.04, [
        [-1.4, 12, 1.4, 17.4],
        [-12.5, 19.3, -3.2, 21.2],
        [3.2, 19.3, 12.5, 21.2],
      ]),
      cam: { yaw: 0.35, dist: 0.6, lift: 0.5 },
    },
    [
      [-8, 2, 16, -6, 5, 6],
      [8, 2, 16, 6, 5, 6],
    ],
    CG_GLB,
    y,
  );
}

/** 운현궁: 서쪽(삼일대로) 대문 쪽에서 비껴 봄 — 앞마당 너머 노안당·노락당·이로당, 뒤 언덕에 양관 */
function unhyeongung(night: boolean): DioModel {
  const sh: [number, number] = [-7, 11];
  const y = 0.06;
  return pondModel(
    night,
    "Unhyeongung",
    sh,
    [122, 20, 126],
    [60, 62],
    {
      walk: shiftWalk(sh, y + 0.04, [
        [-42, 26, -18, 37],
        [-34, -8, -20, 24],
        [2, 13.5, 15, 19],
        [-3, -18, 9, -12],
      ]),
      cam: { yaw: -0.95, dist: 0.55, lift: 0.6 },
    },
    [
      [-30, 3, 36, -12, 4, 22],
      [9, 2, 19, 9, 5, 8],
      [2, 2, 47, 10, 4, 38],
      [47, 6, 33, 47, 10, 20],
    ],
    UH_GLB,
    y,
  );
}

export const BUILD10: Record<string, (night: boolean) => DioModel> = { gyeonghoeru, hyangwonjeong, buyongji, daeonsil, t127454: unhyeongung };
