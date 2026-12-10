import { AREAS, areaOrigin, fromLocal, toLocal } from "./areas";
import { kakaoAddress } from "./kakao";

/**
 * 가맹점 핀 정확도 확인 도구
 * - 주소 검색: 카카오 주소 변환(키 있을 때, 건물 입구 수준) → 없으면 OpenStreetMap Nominatim.
 *   결과는 지도를 옮기고 참고 점으로만 쓰고 저장하지 않음. 최종 좌표는 사장님·관리자가 지도에서 직접 찍은 핀.
 * - 건물 확인: 우리 지도(3D)에 실제로 그려지는 건물 윤곽 안에 핀이 들어가는지.
 */

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";

export type LL = [number, number];

export function distM(a: LL, b: LL) {
  const dy = (a[0] - b[0]) * 110540;
  const dx = (a[1] - b[1]) * 111320 * Math.cos((a[0] * Math.PI) / 180);
  return Math.hypot(dx, dy);
}

export function areaAt(lat: number, lon: number) {
  return AREAS.find((a) => lat >= a.bbox[0] && lat <= a.bbox[2] && lon >= a.bbox[1] && lon <= a.bbox[3]) ?? null;
}

// ───────── 주소 → 대략 위치

export interface GeoHit {
  lat: number;
  lon: number;
  label: string;
  exact: boolean; // 건물·번지까지 맞았는지 (아니면 길·동 수준)
}

export async function geocode(q: string): Promise<GeoHit[]> {
  const k = await kakaoAddress(q).catch(() => []);
  if (k.length) return k;
  const u = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=kr&accept-language=ko&limit=5&addressdetails=0&q=${encodeURIComponent(q)}`;
  try {
    const r = await fetch(u, { headers: { Accept: "application/json" } });
    if (!r.ok) return [];
    const d = (await r.json()) as { lat: string; lon: string; display_name: string; addresstype?: string; type?: string; category?: string }[];
    return d.map((x) => ({
      lat: +x.lat,
      lon: +x.lon,
      label: x.display_name.split(",").slice(0, 4).join(","),
      exact: /building|house|amenity|shop|place|office|tourism/.test(`${x.addresstype} ${x.category}`) && x.addresstype !== "road",
    }));
  } catch {
    return [];
  }
}

// ───────── 우리 지도 건물

interface AreaBuildings {
  origin: LL;
  polys: number[][]; // [x0,z0,x1,z1,...] 지역 원점 기준 미터
}
const cache = new Map<string, Promise<AreaBuildings | null>>();

function buildings(areaId: string): Promise<AreaBuildings | null> {
  let p = cache.get(areaId);
  if (!p) {
    const a = AREAS.find((x) => x.id === areaId);
    p = a
      ? fetch(`${BASE}/areas/${areaId}.json?v=${VER}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((d: { b: number[][] } | null) => (d ? { origin: areaOrigin(a), polys: d.b.map((b) => b.slice(2)) } : null))
          .catch(() => null)
      : Promise.resolve(null);
    cache.set(areaId, p);
  }
  return p;
}

function inside(x: number, z: number, p: number[]) {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

function edgeDist(x: number, z: number, p: number[]) {
  let best = Infinity;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const ax = p[j], az = p[j + 1], bx = p[i], bz = p[i + 1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
}

export interface PinCheck {
  areaId: string | null;
  areaName: string | null;
  inBuilding: boolean;
  nearM: number | null; // 가장 가까운 건물 벽까지 (m)
  hit: LL[] | null; // 핀이 들어간 건물 윤곽 (위도·경도)
  around: LL[][]; // 주변 건물 윤곽 (지도에 얇게)
}

export async function checkPin(lat: number, lon: number, radius = 220): Promise<PinCheck> {
  const a = areaAt(lat, lon);
  const empty: PinCheck = { areaId: a?.id ?? null, areaName: a?.name.ko ?? null, inBuilding: false, nearM: null, hit: null, around: [] };
  if (!a) return empty;
  const B = await buildings(a.id);
  if (!B) return empty;
  const [x, z] = toLocal(lat, lon, B.origin);
  const toLL = (p: number[]) => {
    const out: LL[] = [];
    for (let i = 0; i < p.length; i += 2) out.push(fromLocal(p[i], p[i + 1], B.origin));
    return out;
  };
  let hit: number[] | null = null;
  let near = Infinity;
  const around: LL[][] = [];
  for (const p of B.polys) {
    const cx = p[0], cz = p[1];
    if (Math.abs(cx - x) > radius + 150 || Math.abs(cz - z) > radius + 150) continue;
    if (Math.hypot(cx - x, cz - z) < radius) around.push(toLL(p));
    if (!hit && inside(x, z, p)) hit = p;
    near = Math.min(near, edgeDist(x, z, p));
  }
  return { ...empty, inBuilding: !!hit, nearM: Number.isFinite(near) ? Math.round(near) : null, hit: hit ? toLL(hit) : null, around };
}
