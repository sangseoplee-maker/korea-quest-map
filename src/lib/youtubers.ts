import { dataFetch } from "@/lib/offline";
import type { Locale } from "./i18n";

/**
 * 유튜버 맛집 (scripts/build-youtubers.mjs 가 만든 public/youtubers.json)
 * 유명 유튜버가 자기 채널 영상에서 다녀간 식당. 영상 제목·주소(유튜브 링크)만 있음, 영상 내용은 저장 안 함.
 */
export interface YtVideo {
  c: string; // 유튜버 (creators 열쇠)
  id: string; // 유튜브 영상 아이디
  t: string; // 영상 제목
}
export interface YtSpot {
  id: string;
  pin?: string; // 우리 지도에 이미 있는 장소 아이디 (그 핀에 배지만 더함)
  n: { ko: string; en?: string };
  lat: number;
  lon: number;
  area: string | null;
  city: "seoul" | "busan" | "gangwon";
  cat: "food" | "cafe";
  addr?: string;
  v: YtVideo[];
}
export interface YtCreator {
  name: Record<Locale, string>;
  icon: string;
  ch?: string; // 유튜브 채널 아이디 (UC…)
}
export interface Youtubers {
  updated?: string;
  src?: string;
  creators: Record<string, YtCreator>;
  items: YtSpot[];
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<Youtubers> | null = null;
export function loadYoutubers(): Promise<Youtubers> {
  return (once ??= dataFetch(`/youtubers.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : {}))
    .then((j: Partial<Youtubers>) => ({ updated: j.updated, src: j.src, creators: j.creators ?? {}, items: (j.items ?? []).filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lon)) }))
    .catch(() => ({ creators: {}, items: [] })));
}

/** 지도 핀 아이디: 우리 지도에 없던 곳은 'yt-…' */
export const ytPinId = (v: Pick<YtSpot, "id">) => (v.id.startsWith("yt-") ? v.id : `yt-${v.id}`);
export const ytUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
/** 유튜버 본인 채널 주소 (채널 아이디가 없으면 유튜브 검색) */
export const channelUrl = (y: Youtubers, c: string) =>
  y.creators[c]?.ch ? `https://www.youtube.com/channel/${y.creators[c].ch}` : `https://www.youtube.com/results?search_query=${encodeURIComponent(y.creators[c]?.name.ko ?? c)}`;
export const creatorName = (y: Youtubers, c: string, l: Locale) => y.creators[c]?.name[l] ?? y.creators[c]?.name.ko ?? c;
// 채널 링크 글자: 실제 채널 이름 ("성시경 · 먹을텐데"의 "먹을텐데"처럼 코너 이름은 빼고)
export const channelName = (y: Youtubers, c: string, l: Locale) => creatorName(y, c, l).split(" · ")[0];
