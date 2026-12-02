import { device } from "./presence";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabaseConfig";

/**
 * 지금 여기 제보: 그 자리에 있는 여행자가 버스킹·즉석공연·팝업·붐빔·영업 상태를 알림.
 * 제보자는 드러나지 않고(익명), 위치는 약 20m 칸. 시간이 지나면 저절로 사라짐.
 */
export type ReportKind = "busking" | "popup" | "crowd" | "status";
export const REPORT_KINDS: ReportKind[] = ["busking", "popup", "crowd", "status"];
export const REPORT_ICON: Record<ReportKind, string> = { busking: "🎸", popup: "🎪", crowd: "👥", status: "🚪" };
export const REPORT_XP: Record<ReportKind, number> = { busking: 50, popup: 30, crowd: 15, status: 10 };
export const BUSKING_GENRES = ["vocal", "guitar", "band", "dance", "kpop", "perform", "other"] as const;
export const CROWD_ICON = ["🟢", "🟡", "🟠", "🔴"];

export interface ReportDetail {
  genre?: string;
  text?: string;
  level?: number; // 0 한산 · 1 보통 · 2 붐빔 · 3 줄 김
  wait?: number; // 대기 분
  open?: boolean;
  ends?: string; // YYYY-MM-DD
}

export interface LiveReport {
  id: number;
  kind: ReportKind;
  lat: number;
  lon: number;
  place_id: string | null;
  detail: ReportDetail;
  up: number;
  down: number;
  created_at: string;
  expires_at: string;
}

async function call<T>(fn: string, body: unknown): Promise<{ data: T | null; error: string | null }> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) return { data: null, error: (json && json.message) || "error" };
    return { data: json as T, error: null };
  } catch {
    return { data: null, error: "network" };
  }
}

export async function fetchReports(area: string): Promise<LiveReport[]> {
  const { data } = await call<LiveReport[]>("live_reports_in", { p_area: area });
  return data ?? [];
}

/** 제보 → 받은 XP. merged면 이미 누가 올린 것을 '확인'한 것으로 합쳐짐 */
export async function submitReport(kind: ReportKind, area: string, lat: number, lon: number, place: string | null, detail: ReportDetail) {
  const d = device();
  if (!d) return { xp: 0, merged: false, id: null as number | null, error: "device" };
  const { data, error } = await call<{ id: number; xp: number; merged: boolean }[]>("submit_report", {
    p_device: d.id,
    p_secret: d.secret,
    p_kind: kind,
    p_area: area,
    p_lat: lat,
    p_lon: lon,
    p_place: place,
    p_detail: detail,
  });
  const r = data?.[0];
  return { xp: r?.xp ?? 0, merged: r?.merged ?? false, id: r?.id ?? null, error };
}

/** 👍(1) 아직 해요 / 👎(-1) 끝났어요 — 300m 안에서만 */
export async function voteReport(id: number, vote: 1 | -1, lat: number, lon: number) {
  const d = device();
  if (!d) return { xp: 0, error: "device" };
  const { data, error } = await call<number>("vote_report", { p_id: id, p_device: d.id, p_secret: d.secret, p_vote: vote, p_lat: lat, p_lon: lon });
  return { xp: typeof data === "number" ? data : 0, error };
}

export async function myReportXp() {
  const d = device();
  if (!d) return 0;
  const { data } = await call<number>("my_report_xp", { p_device: d.id, p_secret: d.secret });
  return typeof data === "number" ? data : 0;
}

/** 제보가 '살아 있는' 정도: 막 올라온 것일수록 1에 가깝고 끝날 때 0 */
export function freshness(r: LiveReport, now = Date.now()) {
  const a = new Date(r.created_at).getTime();
  const b = new Date(r.expires_at).getTime();
  return Math.max(0, Math.min(1, (b - now) / Math.max(1, b - a)));
}
