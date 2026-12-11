import type { AvatarLook } from "./avatar";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabaseConfig";

/**
 * 주변 여행자 (동의한 사람만, 동네 단위).
 * 정확한 좌표는 이 기기를 떠나지 않는다: 보내기 전에 약 500m 격자로 반올림하고,
 * 서버 함수도 한 번 더 격자로 반올림해 저장한다. 10분 동안 소식이 없으면 사라진다.
 */
const URL = SUPABASE_URL;
const KEY = SUPABASE_KEY;
export const presenceReady = !!(URL && KEY);

// 약 500m 격자 (서울 위도 기준: 위도 0.0045° ≈ 500m, 경도 0.0057° ≈ 500m)
const GLAT = 0.0045;
const GLON = 0.0057;
export function snapToCell(lat: number, lon: number) {
  return { lat: (Math.floor(lat / GLAT) + 0.5) * GLAT, lon: (Math.floor(lon / GLON) + 0.5) * GLON };
}

export interface Neighbor {
  id: string;
  look: AvatarLook;
  lat: number; // 동네(격자) 가운데
  lon: number;
}

export function device() {
  try {
    const v = localStorage.getItem("kqm-presence");
    if (v) return JSON.parse(v) as { id: string; secret: string };
    const d = { id: crypto.randomUUID(), secret: crypto.randomUUID() + crypto.randomUUID() };
    localStorage.setItem("kqm-presence", JSON.stringify(d));
    return d;
  } catch {
    return null;
  }
}

async function rpc<T>(fn: string, body: unknown): Promise<T | null> {
  if (!presenceReady) return null;
  try {
    const res = await fetch(`${URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    const text = await res.text();
    return text ? (JSON.parse(text) as T) : null;
  } catch {
    return null;
  }
}

/** 내 아바타를 동네 단위로 알리기 */
export async function publishPresence(area: string, lat: number, lon: number, look: AvatarLook) {
  const d = device();
  if (!d) return;
  const c = snapToCell(lat, lon);
  await rpc("upsert_presence", { p_id: d.id, p_secret: d.secret, p_area: area, p_lat: c.lat, p_lon: c.lon, p_look: look });
}

/** 공유 끄기: 서버에서 바로 지움 */
export async function leavePresence() {
  const d = device();
  if (!d) return;
  await rpc("leave_presence", { p_id: d.id, p_secret: d.secret });
}

/** 이 지역에 있는 다른 여행자 (나 제외) */
export async function fetchNeighbors(area: string): Promise<Neighbor[]> {
  const rows = await rpc<{ id: string; look: AvatarLook; lat: number; lon: number }[]>("nearby_presence", { p_area: area });
  return othersOnly(rows);
}
/** 나는 빼고, 아바타가 있는 사람만 */
export function othersOnly(rows: { id: string; look: AvatarLook; lat: number; lon: number }[] | null | undefined): Neighbor[] {
  const me = device()?.id;
  return (rows ?? []).filter((r) => r.id !== me && r.look);
}
