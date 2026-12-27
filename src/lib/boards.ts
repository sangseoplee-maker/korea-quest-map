// 커뮤니티 게시판 일곱 개: 색·말머리와, 예전 글이 어느 게시판인지. 화면 글은 components/app/board/text.ts
import type { Post } from "./community";
import { PLACES } from "./places";
import type { BoardKey, PostKind, ProtoPost } from "./protoData";

export type { BoardKey } from "./protoData";
export type BoardAt = "all" | BoardKey;
export const BOARDS: BoardKey[] = ["trip", "food", "spot", "ask", "meet", "now", "tip"];
/** 게시판마다의 종이 색 (글자는 늘 검정) */
export const TONE: Record<BoardAt, string> = { all: "#ffffff", trip: "#8ecbff", food: "#ffcc33", spot: "#a5dd85", ask: "#ffa48c", meet: "#cdb4ff", now: "#ff8a66", tip: "#c9d3da" };
/** 말머리 */
export const SUBS: Record<BoardKey, string[]> = {
  trip: ["solo", "two", "family"],
  food: ["market", "meal", "street", "cafe"],
  spot: ["palace", "alley", "sea", "hill", "art"],
  ask: ["way", "eat", "book", "plan"],
  meet: [],
  now: [],
  tip: [],
};
/** 저장할 때의 옛 글 종류 (예전 화면·지도 카드가 이 값을 씀) */
export const KIND_OF: Record<BoardKey, PostKind> = { trip: "review", food: "review", spot: "review", ask: "question", meet: "meetup", now: "tip", tip: "tip" };

/** 먹는 곳인지 (장소 id → 맛집 후기로 갈지 명소 후기로 갈지) */
export function isFood(id?: string | null) {
  const c = id && PLACES.find((p) => p.id === id)?.cat;
  return c === "food" || c === "cafe";
}
export function boardOf(p: ProtoPost): BoardKey {
  if (p.board) return p.board;
  if (p.kind === "question") return "ask";
  if (p.kind === "meetup") return "meet";
  if (p.kind === "tip") return "tip";
  return isFood(p.placeId) || /시장|맛집|식당|카페/.test(p.placeName ?? "") ? "food" : "spot";
}

/** 지도에서 로그인하고 쓴 진짜 글 → 게시판 글 (읽기만) */
export function fromServer(p: Post): ProtoPost {
  const board: BoardKey = p.kind === "ask" ? "ask" : p.kind === "tip" ? "tip" : p.kind === "free" ? "trip" : isFood(p.place_id) ? "food" : "spot";
  return {
    id: `srv-${p.id}`,
    kind: KIND_OF[board],
    board,
    area: p.area,
    placeId: p.place_id ?? undefined,
    placeName: p.place ?? undefined,
    author: p.author_name,
    flag: p.author_flag,
    title: p.title,
    body: p.body,
    rating: p.rating ?? undefined,
    likes: p.likes,
    at: p.created_at,
    comments: [],
    srv: { post: p.id },
  };
}
