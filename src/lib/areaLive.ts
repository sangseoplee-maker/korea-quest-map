import type { Activity, Post } from "./community";
import { expandDrops, type DropCoupon, type DropItem } from "./drops";
import { othersOnly, type Neighbor } from "./presence";
import type { LiveReport } from "./reports";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabaseConfig";

/**
 * 지역 지도 묶음 — 제보·쿠폰 상자·주변 여행자·모임·지도 글을 한 번에 받음 (DB 함수 area_live).
 * 지도 한 화면이 따로따로 자주 묻던 것을 1분에 1번으로 줄여 사용자가 많아도 DB가 버티게.
 */
export interface AreaLive {
  reports: LiveReport[];
  drops: DropItem[];
  neighbors: Neighbor[];
  posts: Post[];
  acts: Activity[];
}

export const AREA_LIVE_MS = 60000;

export async function fetchAreaLive(area: string): Promise<AreaLive | null> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/area_live`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_area: area }),
    });
    if (!res.ok) return null;
    const j = (await res.json()) as {
      reports?: LiveReport[];
      drops?: DropCoupon[];
      neighbors?: Parameters<typeof othersOnly>[0];
      posts?: Post[];
      acts?: Activity[];
    };
    return {
      reports: j.reports ?? [],
      drops: expandDrops(j.drops),
      neighbors: othersOnly(j.neighbors),
      posts: j.posts ?? [],
      acts: j.acts ?? [],
    };
  } catch {
    return null;
  }
}

/**
 * 보이는 동안만 주기적으로 부름. 다른 탭·화면 꺼짐이면 멈추고,
 * 다시 보일 때 마지막으로 받은 지 오래됐으면 바로 한 번.
 */
export function everyVisible(fn: () => void, ms: number): () => void {
  let last = Date.now();
  const run = () => {
    last = Date.now();
    fn();
  };
  const id = window.setInterval(() => document.visibilityState === "visible" && run(), ms);
  const onVis = () => document.visibilityState === "visible" && Date.now() - last > ms && run();
  document.addEventListener("visibilitychange", onVis);
  return () => {
    window.clearInterval(id);
    document.removeEventListener("visibilitychange", onVis);
  };
}
