import { dataFetch } from "@/lib/offline";

/**
 * 사용자가 고른 '종합평점 우수식당' (public/best.json — 핀 번호만, 평점·리뷰 수·순위는 없음).
 * 켜고 끄고 지우기: scripts/best.mjs 또는 Actions › 우수식당 표시. 꺼져 있거나 파일이 없으면 표시가 모두 사라짐
 */
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<Set<string>> | null = null;
export function loadBest(): Promise<Set<string>> {
  return (once ??= dataFetch(`/best.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { on?: boolean; ids?: string[] } | null) => new Set(j?.on ? (j.ids ?? []) : []))
    .catch(() => new Set<string>()));
}
