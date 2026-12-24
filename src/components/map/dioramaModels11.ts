/**
 * 디오라마 12차: 사진 대조에서 많이 다르던 곳을 실제 자료(OSM 윤곽·높이, 관광공사 사진)로 다시 지은 것.
 * 지도에 실물 크기로 따로 서 있는 것(엘시티)은 같은 모형을 창에서도 씀.
 */
import * as THREE from "three";
import { Batch, glassTex, makeKit, windowTex } from "./dioramaKit";
import type { DioModel } from "./dioramaModels";
import { waterMaterial } from "./dioramaLook";
import { buildLct } from "./lct";

type P = [number, number];
/** 바깥 윤곽(동, 남)을 y0부터 h만큼 세움 */
export function prism(pts: P[], h: number, y0 = 0, su = 1, sv = 1) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return g;
}

/** 엘시티 둘레 실제 건물 (OSM 윤곽, 랜드마크타워 가운데 기준 [동, 남] m, 높이 m) */
const LCT_NEAR: [number, P[]][] = [
  [
    9,
    [
      [51.2, 100.0],
      [62.8, 88.5],
      [90.6, 116.2],
      [102.4, 104.5],
      [109.6, 111.7],
      [86.3, 134.9],
    ],
  ],
  [
    12,
    [
      [-210.1, -229.4],
      [-212.2, -211.3],
      [-239.6, -214.4],
      [-237.5, -232.4],
    ],
  ],
  [
    9,
    [
      [108.8, -227.6],
      [115.6, -216.2],
      [99.0, -206.5],
      [93.9, -215.0],
      [99.7, -218.4],
      [98.0, -221.3],
    ],
  ],
  [
    9,
    [
      [120.6, -194.4],
      [127.4, -198.5],
      [139.5, -178.5],
      [132.6, -174.4],
    ],
  ],
  [
    9,
    [
      [162.6, 160.8],
      [136.4, 186.6],
      [102.9, 152.9],
      [102.9, 151.8],
      [101.1, 151.0],
      [99.7, 149.7],
      [99.0, 148.3],
      [98.8, 146.8],
      [99.2, 144.4],
      [100.2, 142.7],
      [102.4, 141.2],
      [104.6, 140.8],
      [105.8, 141.0],
      [124.6, 122.6],
    ],
  ],
  [
    65,
    [
      [-248.4, -101.8],
      [-272.5, -102.2],
      [-271.9, -134.4],
      [-269.1, -134.4],
      [-269.0, -141.0],
      [-247.8, -140.6],
    ],
  ],
  [
    9,
    [
      [-258.8, -240.3],
      [-262.2, -230.6],
      [-260.7, -229.1],
      [-241.2, -232.5],
      [-240.2, -237.8],
    ],
  ],
  [
    56,
    [
      [-242.3, -142.4],
      [-243.6, -109.9],
      [-237.5, -109.7],
      [-237.7, -105.6],
      [-232.2, -100.2],
      [-229.6, -99.9],
      [-227.8, -98.5],
      [-223.8, -98.4],
      [-220.9, -100.5],
      [-219.9, -122.5],
      [-222.0, -125.8],
      [-230.8, -131.1],
      [-234.1, -131.3],
      [-233.7, -142.0],
    ],
  ],
  [
    46,
    [
      [87.5, -236.0],
      [95.2, -222.2],
      [110.2, -230.4],
      [102.5, -244.2],
    ],
  ],
  [
    9,
    [
      [70.5, 163.2],
      [80.0, 154.2],
      [85.4, 159.8],
      [90.3, 164.8],
      [80.8, 173.9],
      [76.0, 168.9],
    ],
  ],
  [
    9,
    [
      [106.5, -139.2],
      [106.4, -142.1],
      [128.8, -142.9],
      [128.8, -139.9],
      [121.8, -139.7],
      [118.2, -139.6],
    ],
  ],
  [
    9,
    [
      [106.5, -139.2],
      [106.9, -131.1],
      [109.7, -131.2],
      [109.5, -136.9],
      [118.3, -137.3],
      [118.2, -139.6],
    ],
  ],
  [
    9,
    [
      [121.8, -139.7],
      [122.0, -134.4],
      [120.4, -130.9],
      [126.2, -128.2],
      [129.0, -134.1],
      [128.8, -139.9],
    ],
  ],
];

/** 부산엑스더스카이(엘시티): 실물 크기 세 동 + 해운대 백사장 끝·미포 */
function lct(night: boolean): DioModel {
  const g = new THREE.Group(),
    kit = makeKit(night),
    b = new Batch();
  // 창의 가운데 = 단지 가운데 (랜드마크타워는 동남쪽)
  const ox = 58,
    oz = 42;
  const t = buildLct(night);
  t.position.set(ox, 0.4, oz);
  g.add(t);
  const wt = windowTex({
    bg: "#e6e2d9",
    frame: "#cfcac0",
    win: "#3f5064",
    lit: night ? "#ffd48a" : undefined,
    cols: 4,
    rows: 4,
    ww: 0.6,
    wh: 0.55,
    seed: 31,
  });
  const gt = glassTex({
    glass: "#55758c",
    glass2: "#86a7bb",
    mullion: "#d9e2e8",
    floors: 4,
    cols: 6,
    lit: night ? "#ffe2a8" : undefined,
    seed: 9,
  });
  const em = (m: THREE.Texture) =>
    night
      ? {
          emissive: new THREE.Color("#ffffff"),
          emissiveMap: m,
          emissiveIntensity: 0.4,
        }
      : {};
  const wall = kit.M("#ffffff", wt, { roughness: 0.85, ...em(wt) }),
    glass = kit.M("#ffffff", gt, {
      roughness: 0.2,
      metalness: 0.35,
      ...em(gt),
    });
  LCT_NEAR.forEach(([h, pts], i) =>
    b.add(
      prism(
        pts.map(([x, z]): P => [x + ox, z + oz]),
        h,
        0,
        1 / 13,
        1 / 13,
      ),
      i % 4 === 1 ? glass : wall,
    ),
  );
  // 땅: 단지 앞 보도 · 해변길 · 백사장(OSM 해운대해수욕장 동쪽 끝) · 미포 선착장 쪽 옹벽
  const S = 236;
  const N: P[] = [[-S, 76], [-105, 80], [-61, 83], [47, 110], [73, 128]]; // 백사장 북쪽 가장자리
  const W: P[] = [[11, 183], [-5, 165], [-52, 152], [-120, 153], [-S, 155]]; // 물가
  const slab = (pts: P[], y: number, m: THREE.Material) => {
    const q = new THREE.Mesh(prism(pts, 0.6, y - 0.6, 1 / 6, 1 / 6), m);
    q.receiveShadow = true;
    g.add(q);
  };
  const pave = kit.M("#c4bfb5", undefined, { roughness: 1 }), road = kit.M("#4d5157", undefined, { roughness: 0.95 }), sand = kit.M("#dccba4", undefined, { roughness: 1 });
  slab([[-S, -S], [S, -S], [S, 206], [128, 214], [96, 186], [73, 128], [47, 110], [-61, 83], [-105, 80], [-S, 76]], 0.7, pave);
  slab([...N, ...W], 0.35, sand);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(S * 2, S * 2).rotateX(-Math.PI / 2).translate(0, 0.12, S + 60), waterMaterial(night));
  g.add(sea);
  const line = (a: P, c: P, w: number, y: number, m: THREE.Material) => b.box(Math.hypot(c[0] - a[0], c[1] - a[1]) + 1, 0.12, w, m, (a[0] + c[0]) / 2, y, (a[1] + c[1]) / 2, -Math.atan2(c[1] - a[1], c[0] - a[0]));
  // 달맞이길 (북쪽 큰길) · 해변길
  line([-S, -190], [60, -46], 18, 0.66, road);
  line([56, -48], [S, 52], 18, 0.67, road);
  const up = (q: P, d: number): P => [q[0] + d * 0.25, q[1] - d];
  for (let k = 0; k + 1 < N.length; k++) line(up(N[k], 13), up(N[k + 1], 13), 8, 0.68 + k * 0.01, road);
  // 가로수: 해변길을 따라
  const onN = (x: number) => {
    const k = Math.max(0, Math.min(N.length - 2, N.findIndex(([q]) => q > x) - 1));
    return N[k][1] + ((N[k + 1][1] - N[k][1]) * (x - N[k][0])) / (N[k + 1][0] - N[k][0]);
  };
  for (let x = -224; x < 66; x += 11) b.tree(x, 0.7, onN(x) - 4, 7 + (Math.abs(x * 7) % 3), Math.round(x / 11) % 2 ? "pine" : "leaf");
  // 파라솔 (여름 해운대)
  const cols = ["#2f7fd0", "#2f7fd0", "#f0a03c", "#4bb3a0", "#ffffff"];
  for (let r = 0; r < 3; r++)
    for (let x = -214; x < -20; x += 5) {
      const z = 137 - r * 4.6 + (x > -60 ? (x + 60) * 0.06 : 0);
      b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 5).translate(x, 1.4, z), kit.M("#e8e8e8"));
      b.add(new THREE.ConeGeometry(1.7, 0.6, 8).translate(x, 2.65, z), kit.M(cols[(Math.floor((x + 214) / 30) + r) % cols.length], undefined, { roughness: 0.7 }));
    }
  b.build(g);
  return {
    group: g,
    noMap: true,
    clip: true,
    keep: [S - 36, S - 36],
    path: 0,
    noTree: () => true,
    cam: { yaw: -0.72, dist: 0.92, lift: 0.8 },
    walk: [[-200, 112, -20, 146, 0.35], [-200, 60, -70, 72, 0.7]],
  };
}

export const BUILD12: Record<string, (night: boolean) => DioModel> = {
  "busan-x-the-sky": lct,
};
