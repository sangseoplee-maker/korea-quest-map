import { dataFetch } from "@/lib/offline";
import { areaExtent, areaOrigin, toLocal, type AreaMeta } from "@/lib/areas";
import type { Category, Place } from "@/lib/places";
import type { L10n } from "@/lib/i18n";

/**
 * 미리 만든 지역 지도 데이터 (scripts/build-areas.mjs가 OpenStreetMap에서 생성).
 * 좌표는 지역 원점 기준 미터, x=동쪽, z=남쪽.
 *  b: 건물   [높이, 전통건축(1/0), x0, z0, x1, z1, ...]
 *  r: 도로   [폭, x0, z0, x1, z1, ...]
 *  w: 물     [x0, z0, ...]  (다각형)
 *  g: 녹지   [x0, z0, ...]  (다각형)
 */
export interface AreaData {
  v: number;
  b: number[][];
  r: number[][];
  w: number[][];
  g: number[][];
  c?: number[][]; // 자전거 도로 [x0, z0, x1, z1, ...]
  k?: number[][]; // 등산로·산책로
  u?: number[][]; // 토지 용도 [종류(1 주거·2 상업·3 공업·4 학교·5 공사장·6 모래사장), x0, z0, ...]
  p?: number[][]; // 지상 주차장 다각형
  q?: number[][]; // 광장·보행 광장 다각형
  l?: number[][]; // 바다 위 섬 (해안선 고리)
  h?: number[][]; // 궁궐·종묘·왕릉 경내 다각형 — 이 안의 전통건축 아닌 건물(b[1]=0)은 그리지 않음
  f?: number[][]; // 자연 종류(강원·제주) [종류(1 숲·2 풀밭·3 밭·4 과수원·5 비닐하우스·6 바위·7 논), x0, z0, ...]
  x?: number[][]; // 선으로 된 것(강원·제주) [종류(1 벼랑·2 담·3 부두·방파제), x0, z0, ...]
  e?: number[]; // 실제 지형 높이 격자 [열, 행, 높이(m)…] (scripts/lib/dem.mjs)
  sample?: boolean;
}

// 배포마다 바뀌는 값: 예전 응답(404 포함)이 브라우저 캐시에 남지 않게
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";

/** TourAPI에서 미리 받아 둔 관광지 (scripts/build-places.mjs) */
export interface TourPlace {
  id: string;
  c: Category;
  lat: number;
  lon: number;
  n: Partial<L10n>;
  a: Partial<L10n>;
  img?: string;
  tel?: string;
  f?: Partial<Record<"en" | "zh" | "ja", number>>; // 외국어 서비스 콘텐츠 id
  s?: 1; // 먹자골목·음식문화거리
  ct?: number; // 관광공사 콘텐츠 종류 (15 = 축제·행사)
  since?: string; // 우리 지도에 처음 들어온 날 (YYYY-MM-DD, 60일까지만)
  cr?: string; // 관광공사 등록일 (YYYYMMDD, 90일 안일 때만)
}

/** 🆕 새로 올라온 곳(문을 새로 연 곳이라는 뜻이 아님): 우리 지도에 들어온 지 14일, 또는 관광공사 등록 30일 안 */
export function newSince(t: Pick<TourPlace, "since" | "cr">, now = Date.now()): string | null {
  const day = 864e5;
  if (t.since && now - Date.parse(t.since) < 14 * day) return t.since;
  if (t.cr) {
    const d = `${t.cr.slice(0, 4)}-${t.cr.slice(4, 6)}-${t.cr.slice(6, 8)}`;
    if (now - Date.parse(d) < 30 * day) return d;
  }
  return null;
}

export async function loadTourPlaces(area: AreaMeta): Promise<TourPlace[]> {
  try {
    const res = await dataFetch(`/places/${area.id}.json?v=${VER}`);
    if (!res.ok) return [];
    const data = (await res.json()) as { places?: TourPlace[] };
    // 축제·행사(15)는 날짜가 없어 끝난 뒤에도 남음 (겨울에 '서울썸머비치 무료'가 뜨던 것). 날짜 있는 축제는 events.json이 맡음
    return (data.places ?? []).filter((p) => p.ct !== 15);
  } catch {
    return [];
  }
}

export async function loadAreaData(area: AreaMeta, places: Place[]): Promise<AreaData> {
  try {
    const res = await dataFetch(`/areas/${area.id}.json?v=${VER}`);
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as AreaData;
    if (!data.b?.length && !data.e) throw new Error("empty"); // 산 지역은 건물이 없어도 지형(e)이 있으면 실제 지도
    return data;
  } catch {
    return sampleArea(area, places);
  }
}

function rng(seed: number) {
  let s = seed % 2147483647 || 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function hashId(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h) + 1;
}

const rect = (x: number, z: number, w: number, d: number) => [x - w / 2, z - d / 2, x + w / 2, z - d / 2, x + w / 2, z + d / 2, x - w / 2, z + d / 2];

/** 실제 데이터가 아직 없을 때 쓰는 절차적 샘플 지도 */
export function sampleArea(area: AreaMeta, places: Place[]): AreaData {
  const r = rng(hashId(area.id));
  const { hw, hd } = areaExtent(area);
  const o = areaOrigin(area);
  const pts = places.map((p) => toLocal(p.lat, p.lon, o));
  const nearPlace = (x: number, z: number, d: number) => pts.some(([px, pz]) => Math.hypot(px - x, pz - z) < d);

  const data: AreaData = { v: 1, b: [], r: [], w: [], g: [], sample: true };
  const step = 150;
  for (let x = -hw; x <= hw; x += step) data.r.push([12, x, -hd, x, hd]);
  for (let z = -hd; z <= hd; z += step) data.r.push([12, -hw, z, hw, z]);
  for (let x = -hw + step / 2; x <= hw; x += step) data.r.push([6, x, -hd, x, hd]);

  // 공원 몇 곳
  for (let i = 0; i < 3; i++) {
    const x = (r() * 2 - 1) * hw * 0.7, z = (r() * 2 - 1) * hd * 0.7;
    data.g.push(rect(x, z, 120 + r() * 140, 100 + r() * 120));
  }
  // 한강이 지나는 지역
  if (area.id === "yeouido") data.w.push(rect(0, -hd + 180, hw * 2, 330));
  if (area.id === "jamsil") data.w.push(rect(260, 420, 260, 150));

  for (let bx = -hw + 10; bx < hw - 30; bx += step / 2) {
    for (let bz = -hd + 10; bz < hd - 30; bz += step) {
      for (let k = 0; k < 6; k++) {
        const w = 14 + r() * 22, d = 14 + r() * 26;
        const x = bx + 6 + w / 2 + r() * (step / 2 - w - 14);
        const z = bz + 8 + d / 2 + r() * (step - d - 18);
        if (nearPlace(x, z, 70)) continue;
        const inPark = data.g.some((p) => x > p[0] && x < p[2] && z > p[1] && z < p[5]);
        const inWater = data.w.some((p) => x > p[0] && x < p[2] && z > p[1] && z < p[5]);
        if (inPark || inWater) continue;
        const h = 8 + Math.pow(r(), 2.4) * 70;
        data.b.push([Math.round(h), 0, ...rect(x, z, w, d)]);
      }
    }
  }
  return data;
}

/**
 * OSM에 building=yes 로만 적혀 현대식 상자로 그려지던 절·고택·향교 터: [위도, 경도, 반지름(m), 단청(1 절·관아·향교, 0 살림집)].
 * 이 안의 건물은 전통건축으로, 단청 있는 곳은 궁궐처럼 붉은 기둥·단청(h)으로 그림. 자리는 OSM 이름으로 확인
 */
const OLD_GROUNDS: [number, number, number, 0 | 1][] = [
  [37.57391, 126.98185, 20, 1], // 조계사 대웅전
  [37.57386, 126.98148, 19, 1], // 조계사 극락전
  [37.57385, 126.98264, 12, 1], // 조계사 일주문
  [37.5152, 127.0571, 116, 1], // 봉은사
  [35.28383, 129.0685, 128, 1], // 범어사
  [35.28183, 129.06527, 48, 1], // 범어사 금강암
  [35.18838, 129.22309, 56, 1], // 해동용궁사
  [35.20563, 129.22554, 56, 1], // 해광사
  [35.05597, 129.08978, 26, 1], // 태종사
  [35.20774, 129.08406, 46, 1], // 동래향교
  [35.20991, 129.09244, 13, 1], // 동래읍성 북장대
  [35.20888, 129.08717, 13, 1], // 동래읍성 서장대
  [38.12545, 128.62792, 26, 1], // 낙산사 보타전
  [38.176, 128.48475, 115, 1], // 신흥사
  [38.18983, 128.47514, 24, 1], // 계조암
  [38.0765, 128.44007, 24, 1], // 성국사
  [37.7115, 129.00656, 48, 1], // 등명낙가사
  [37.75305, 128.891857, 52, 1], // 임영관·강릉대도호부 관아
  [37.7634, 128.89515, 50, 1], // 강릉향교
  [37.78649, 128.88481, 118, 0], // 선교장
  [37.77921, 128.87756, 66, 0], // 오죽헌
  [37.55925, 126.9948, 46, 0], // 남산골한옥마을
  [37.58041, 126.98412, 30, 0], // 백인제가옥
  [37.57792, 126.96888, 14, 0], // 홍건익가옥
  [37.64676, 126.99965, 32, 1], // 백련사
  [37.64223, 126.95222, 44, 1], // 삼천사
  [33.50418, 126.52905, 32, 1], // 삼성혈
  [33.51367, 126.52205, 45, 1], // 제주목 관아
];
function oldGrounds(d: AreaData, local: (lat: number, lon: number) => [number, number]): AreaData {
  const here = OLD_GROUNDS.map(([a, o, r, c]) => [...local(a, o), r, c]).filter(([x, z, r]) => d.b.some((v) => Math.abs(v[2] - x) < r && Math.abs(v[3] - z) < r));
  if (!here.length) return d;
  const b = d.b.map((v) => {
    if (v[1] === 1) return v;
    let x = 0, z = 0;
    const n = (v.length - 2) / 2;
    for (let i = 2; i + 1 < v.length; i += 2) {
      x += v[i] / n;
      z += v[i + 1] / n;
    }
    return here.some(([gx, gz, r]) => Math.hypot(x - gx, z - gz) < r) ? [Math.min(v[0], 5), 1, ...v.slice(2)] : v;
  });
  const ring = here.filter((q) => q[3]).map(([x, z, r]) => Array.from({ length: 32 }, (_, i) => (i % 2 ? z + Math.sin(((i >> 1) * Math.PI) / 8) * (r + 6) : x + Math.cos(((i >> 1) * Math.PI) / 8) * (r + 6))));
  return { ...d, b, h: [...(d.h ?? []), ...ring] };
}

/** 궁궐·종묘·왕릉 경내(h) 안 건물: 큰 현대 건물은 빼고 나머지 전각은 전통건축으로 */
export function dropModernInHeritage(d0: AreaData, local?: (lat: number, lon: number) => [number, number]): AreaData {
  const d = local ? oldGrounds(d0, local) : d0;
  const hs = d.h;
  if (!hs?.length) return d;
  const inside = (x: number, z: number, p: number[]) => {
    let c = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  // 담장 안에 통째로 든 건물만 (경계에 걸친 담 밖 건물은 남김). OSM 궁 전각은 building=yes뿐이라 현대식 상자로 그려지던 것:
  // 바닥 3000㎡ 넘는 큰 현대 건물(박물관 등)은 빼고, 나머지는 전통건축(한옥 지붕·낮은 높이)으로 그림
  const area = (v: number[]) => {
    let a = 0;
    for (let i = 2, j = v.length - 2; i < v.length; j = i, i += 2) a += v[j] * v[i + 1] - v[i] * v[j + 1];
    return Math.abs(a) / 2;
  };
  let changed = false;
  const b: typeof d.b = [];
  for (const v of d.b) {
    const inGround =
      v[1] === 0 &&
      hs.some((p) => {
        for (let i = 2; i < v.length; i += 2) if (!inside(v[i], v[i + 1], p)) return false;
        return true;
      });
    if (!inGround) b.push(v);
    else {
      changed = true;
      if (area(v) <= 3000) b.push([v[0], 1, ...v.slice(2)]);
    }
  }
  return changed ? { ...d, b } : d;
}

/** 높이를 바닥 넓이로만 어림해 너무 높게 나온 곳 [남 위도, 서 경도, 북 위도, 동 경도, 가장 높은 m] */
const LOW: Record<string, [number, number, number, number, number][]> = {
  osiria: [[35.1942, 129.2129, 35.1981, 129.2168, 8.5]], // 롯데월드 어드벤처 부산: 상가·실내 놀이 건물은 1~2층
};
/** 위 자리의 건물은 그 높이까지만 */
export function capHeights(d: AreaData, id: string, local: (lat: number, lon: number) => [number, number]): AreaData {
  const L = LOW[id];
  if (!L) return d;
  const R = L.map(([a, o, a2, o2, h]) => [...local(a2, o), ...local(a, o2), h]);
  return {
    ...d,
    b: d.b.map((v) => {
      const q = R.find((r) => v[2] > r[0] && v[2] < r[2] && v[3] > r[1] && v[3] < r[3]);
      return q && v[0] > q[4] ? [q[4] - (v.length % 3), ...v.slice(1)] : v;
    }),
  };
}
