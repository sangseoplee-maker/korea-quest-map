/**
 * 도착 체크인 (위치 기반 퀘스트).
 * 명소 가까이 가야 스탬프를 받음. 거리 비교는 기기 안에서만 하고, 남기는 건 '어느 장소에 언제(날짜) 체크인했는지'뿐 (좌표는 저장 안 함).
 */
export interface Spot {
  lat: number;
  lon: number;
  cat?: string;
  tier?: 1 | 2;
}
export interface MyFix {
  lat: number;
  lon: number;
  acc: number; // 정확도 반경 (m)
  at: number; // 받은 시각 (ms)
}

/** 체크인 되는 거리: 공원·자연은 넓게, 꼭 가볼 곳(궁궐 등 큰 곳)도 조금 넓게 */
export function checkinRadius(p: Spot): number {
  if (p.cat === "nature" || p.cat === "outdoor") return 200;
  if (p.tier === 1) return 150;
  return 80;
}

/** 이보다 흐릿한 위치(실내·지하)로는 체크인하지 않음 */
export const MAX_ACC = 150;
/** 이보다 오래된 위치는 쓰지 않음 */
export const FIX_TTL = 2 * 60 * 1000;
/** 근처 퀘스트 알림 거리 (체크인 거리 바깥에서 미리 알려 줌) */
export const NEAR_ALERT_M = 300;

export function distM(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371000;
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export type CheckinState =
  | { kind: "ok"; d: number }
  | { kind: "far"; d: number; need: number } // need: 더 가야 할 거리 (m)
  | { kind: "fuzzy"; d: number } // 위치가 흐릿함
  | { kind: "noloc" }; // 위치 꺼짐·오래됨

export function checkinState(p: Spot, fix: MyFix | null, now: number): CheckinState {
  if (!fix || now - fix.at > FIX_TTL) return { kind: "noloc" };
  const d = distM(p, fix);
  const r = checkinRadius(p);
  // 오차는 50m까지만 너그럽게 봐 줌
  if (d - Math.min(fix.acc, 50) <= r) return fix.acc > MAX_ACC && d > r ? { kind: "fuzzy", d } : { kind: "ok", d };
  if (fix.acc > MAX_ACC) return { kind: "fuzzy", d };
  return { kind: "far", d, need: Math.max(10, Math.round((d - r) / 10) * 10) };
}

const KEY = "kqm-checkins";

/** 체크인 기록: 장소 id → 날짜(YYYY-MM-DD). 이 기기에만 */
export function loadCheckins(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}");
    return v && typeof v === "object" ? (v as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function recordCheckin(id: string, day: string): Record<string, string> {
  const all = { ...loadCheckins(), [id]: day };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* 저장이 막힌 브라우저 */
  }
  return all;
}

/** 거리 글자: 950m, 1.2km */
export function fmtDist(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(1)}km`;
}
