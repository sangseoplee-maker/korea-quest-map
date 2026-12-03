import type { RealtimeChannel } from "@supabase/supabase-js";
import { sb } from "./account";
import { myBlocks, type Post } from "./community";
import type { Category } from "./places";
import type { Locale } from "./i18n";

/**
 * 실시간 인기: 회원이 좋아요를 누른 장소(관광지·식당·공연장)와 게시글 순위.
 * 좋아요는 로그인 회원만 한 번씩. 숫자는 누구나 봄. 순위가 바뀌면 Realtime 알림으로 바로 다시 불러옴.
 */

export type Period = "now" | "week" | "all";
export const PERIOD_HOURS: Record<Period, number | null> = { now: 24, week: 24 * 7, all: null };
export type HotKind = "sight" | "food";

export interface HotPlace {
  place_id: string;
  area: string;
  cat: Category;
  name: Partial<Record<Locale, string>>;
  lat: number;
  lon: number;
  likes: number; // 기간 안의 좋아요
  total: number; // 누적
}

export interface LikeMeta {
  id: string;
  area: string;
  cat: Category;
  name: Partial<Record<Locale, string>>;
  lat: number;
  lon: number;
}

const err = (e: { message?: string } | null) => {
  if (!e) return null;
  const m = e.message ?? "";
  return ["login", "banned", "slowdown"].find((k) => m.includes(k)) ?? (m.includes("duplicate") ? "dup" : "error");
};

export async function likePlace(p: LikeMeta, on: boolean) {
  const c = await sb();
  if (!on) {
    const { error } = await c.from("place_likes").delete().eq("place_id", p.id);
    return err(error);
  }
  const name = Object.fromEntries(Object.entries(p.name).filter(([, v]) => v).map(([k, v]) => [k, String(v).slice(0, 80)]));
  const { error } = await c.from("place_likes").insert({ place_id: p.id, area: p.area, cat: p.cat, name, lat: p.lat, lon: p.lon });
  const e = err(error);
  return e === "dup" ? null : e;
}

export async function myPlaceLikes(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const c = await sb();
  const { data } = await c.rpc("my_place_likes", { p_ids: ids });
  return new Set(((data as string[] | null) ?? []).map(String));
}

/** 한 장소의 좋아요 수 (누적) */
export async function placeLikeCount(id: string): Promise<number> {
  const c = await sb();
  const { data } = await c.from("place_hot").select("likes").eq("place_id", id).maybeSingle();
  return Number((data as { likes?: number } | null)?.likes ?? 0) || 0;
}

export async function hotPlaces(o: { area?: string | null; kind?: HotKind | null; period: Period; limit?: number }): Promise<HotPlace[]> {
  const c = await sb();
  const { data } = await c.rpc("trending_places", { p_area: o.area ?? null, p_kind: o.kind ?? null, p_hours: PERIOD_HOURS[o.period], p_limit: o.limit ?? 20 });
  return ((data as HotPlace[] | null) ?? []).map((r) => ({ ...r, likes: Number(r.likes) || 0, total: Number(r.total) || 0 }));
}

const POST_COLS = "id,author,author_name,author_flag,author_look,area,kind,title,body,place,place_id,rating,lat,lon,lang,likes,comments,created_at";
export async function hotPosts(o: { area?: string | null; period: Period; limit?: number; signedIn?: boolean }): Promise<(Post & { hot: number })[]> {
  const c = await sb();
  const { data } = await c.rpc("trending_posts", { p_area: o.area ?? null, p_hours: PERIOD_HOURS[o.period], p_limit: o.limit ?? 20 });
  const rank = (data as { post_id: number; likes: number }[] | null) ?? [];
  if (!rank.length) return [];
  const { data: posts } = await c.from("posts").select(POST_COLS).in("id", rank.map((r) => r.post_id));
  const byId = new Map(((posts as Post[] | null) ?? []).map((p) => [p.id, p]));
  const bl = o.signedIn ? await myBlocks() : new Set<string>();
  return rank
    .map((r) => {
      const p = byId.get(Number(r.post_id));
      return p && !bl.has(p.author) ? { ...p, hot: Number(r.likes) || 0 } : null;
    })
    .filter((x): x is Post & { hot: number } => !!x);
}

/** 좋아요가 바뀌면 알려 줌 (장소 집계·게시글 좋아요 수) — 화면은 조금 모아서 다시 불러옴 */
export async function onHotChange(cb: () => void): Promise<() => void> {
  const c = await sb();
  let t: number | undefined;
  const fire = () => {
    window.clearTimeout(t);
    t = window.setTimeout(cb, 1200);
  };
  const ch: RealtimeChannel = c
    .channel(`hot-${Math.random().toString(36).slice(2, 8)}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "place_hot" }, fire)
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "posts" }, fire)
    .subscribe();
  return () => {
    window.clearTimeout(t);
    void c.removeChannel(ch);
  };
}
