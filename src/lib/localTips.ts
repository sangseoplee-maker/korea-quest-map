import { sb } from "./account";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabaseConfig";

/**
 * 동네 정보: 가입할 때(또는 내 정보에서) '정보 기여자'·'로컬 가이드'를 체크한 사람이
 * 자기 동네·잘 아는 지역(5곳까지)의 정보를 올림. 권한·심사는 DB가 최종 판단(migrations/…_local_guides.sql).
 *  - 기여자 글은 관리자 확인 뒤, 확인된 가이드가 맡은 지역에 쓴 글은 바로 보임
 *  - 서버에 표가 아직 없으면(tipsReady = false) 화면에서 이 기능을 통째로 숨김
 */
export type HelperRole = "contributor" | "guide";
export type TipKind = "food" | "spot" | "walk" | "shop" | "tip" | "care";
export const TIP_KINDS: TipKind[] = ["food", "spot", "walk", "shop", "tip", "care"];
export const TIP_ICON: Record<TipKind, string> = { food: "🍚", spot: "📸", walk: "🚶", shop: "🛍️", tip: "💡", care: "⚠️" };
export const MAX_HOME = 5;

export interface HelperPick {
  roles: HelperRole[];
  areas: string[];
  intro: string;
}
export interface Helper extends HelperPick {
  status: "pending" | "approved" | "rejected" | null; // 로컬 가이드 확인
  guideAreas: string[]; // 확인된 지역
  note: string; // 돌려보낸 이유
}
export const NO_HELPER: HelperPick = { roles: [], areas: [], intro: "" };

export interface LocalTip {
  id: number;
  area: string;
  kind: TipKind;
  title: string;
  body: string;
  lang: string;
  place: string | null;
  place_id: string | null;
  lat: number | null;
  lon: number | null;
  name: string;
  flag: string;
  guide: boolean;
  author: string | null;
  created_at: string;
}
export interface MyTip extends Omit<LocalTip, "name" | "flag" | "guide" | "author"> {
  status: "pending" | "approved" | "rejected";
  hidden: boolean;
  reject_reason: string | null;
}

let ready: Promise<boolean> | null = null;
/** 서버에 동네 정보 표가 있는지 (한 번만 물어봄) */
export function tipsReady() {
  ready ??= fetch(`${SUPABASE_URL}/rest/v1/rpc/area_tips`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_area: "none" }),
  })
    .then((r) => r.ok)
    .catch(() => false);
  return ready;
}

const cache = new Map<string, { at: number; list: Promise<LocalTip[]> }>();
/** 지역의 동네 정보 (5분 동안 기억) */
export function areaTips(area: string): Promise<LocalTip[]> {
  const c = cache.get(area);
  if (c && Date.now() - c.at < 300_000) return c.list;
  const list = (async () => {
    if (!(await tipsReady())) return [];
    const { data } = await (await sb()).rpc("area_tips", { p_area: area });
    return (data as LocalTip[] | null) ?? [];
  })().catch(() => []);
  cache.set(area, { at: Date.now(), list });
  return list;
}

async function uid() {
  const { data } = await (await sb()).auth.getSession();
  return data.session?.user.id ?? null;
}

export async function loadHelper(): Promise<Helper | null> {
  if (!(await tipsReady())) return null;
  const id = await uid();
  if (!id) return null;
  const c = await sb();
  const { data, error } = await c.from("profiles").select("helper, home_areas, guide_intro, guide_status, guide_areas, guide_note").eq("id", id).maybeSingle();
  if (error || !data) return null;
  return {
    roles: (data.helper as HelperRole[] | null) ?? [],
    areas: (data.home_areas as string[] | null) ?? [],
    intro: (data.guide_intro as string | null) ?? "",
    status: (data.guide_status as Helper["status"]) ?? null,
    guideAreas: (data.guide_areas as string[] | null) ?? [],
    note: (data.guide_note as string | null) ?? "",
  };
}

/** 신청·고치기 → 오류 코드 또는 null (확인 상태는 DB가 정함) */
export async function saveHelper(p: HelperPick) {
  const id = await uid();
  if (!id) return "login";
  const c = await sb();
  const { error } = await c.from("profiles").update({ helper: p.roles, home_areas: p.areas.slice(0, MAX_HOME), guide_intro: p.intro.trim().slice(0, 200), updated_at: new Date().toISOString() }).eq("id", id);
  return error ? "error" : null;
}

export interface TipInput {
  area: string;
  kind: TipKind;
  title: string;
  body: string;
  lang: string;
  place?: { name: string; id?: string; lat?: number; lon?: number };
}
const ERRS = ["login", "banned", "nickname", "merchant_account", "role", "area", "length", "link", "slowdown"];
export async function submitTip(d: TipInput): Promise<{ status: "pending" | "approved" | null; error: string | null }> {
  const c = await sb();
  const { data, error } = await c.rpc("submit_tip", {
    p_area: d.area, p_kind: d.kind, p_title: d.title.trim(), p_body: d.body.trim(), p_lang: d.lang,
    p_place: d.place?.name || null, p_place_id: d.place?.id ?? null, p_lat: d.place?.lat ?? null, p_lon: d.place?.lon ?? null,
  });
  if (error) return { status: null, error: ERRS.find((e) => error.message === e) ?? "error" };
  const st = (data as { status?: "pending" | "approved" } | null)?.status;
  if (!st) return { status: null, error: "error" };
  if (st === "approved") cache.delete(d.area);
  return { status: st, error: null };
}

export async function myTips(): Promise<MyTip[]> {
  const id = await uid();
  if (!id) return [];
  const c = await sb();
  const { data } = await c
    .from("local_tips")
    .select("id, area, kind, title, body, lang, place, place_id, lat, lon, status, hidden, reject_reason, created_at")
    .eq("author", id)
    .order("created_at", { ascending: false })
    .limit(50);
  return (data as MyTip[] | null) ?? [];
}

export async function deleteTip(t: Pick<MyTip, "id" | "area">) {
  const c = await sb();
  const { error } = await c.from("local_tips").delete().eq("id", t.id);
  if (!error) cache.delete(t.area);
  return !error;
}
