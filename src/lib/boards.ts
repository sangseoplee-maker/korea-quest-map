// 커뮤니티 게시판 일곱 개: 색·말머리와, 예전 글이 어느 게시판인지. 화면 글은 components/app/board/text.ts
import { flag } from "./account";
import type { BoardName, BoardRow } from "./community";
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
  return c === "food" || c === "cafe" || c === "bar";
}
export function boardOf(p: ProtoPost): BoardKey {
  if (p.board) return p.board;
  if (p.kind === "question") return "ask";
  if (p.kind === "meetup") return "meet";
  if (p.kind === "tip") return "tip";
  return isFood(p.placeId) || /시장|맛집|식당|카페/.test(p.placeName ?? "") ? "food" : "spot";
}

/** 서버에 저장하는 게시판인지 (같이 가요·지금 현지는 지도의 모임·제보) */
export const onServer = (k: BoardKey): k is BoardName => k !== "meet" && k !== "now";

/** 서버에서 읽은 글 → 화면에 그리는 글 */
export function fromServer(p: BoardRow): ProtoPost {
  const x = p.extra ?? {};
  return {
    id: `srv-${p.id}`,
    kind: KIND_OF[p.board],
    board: p.board,
    sub: p.sub ?? undefined,
    area: p.area,
    placeId: p.place_id ?? undefined,
    placeName: p.place && p.place !== "📍" ? p.place : undefined,
    author: p.name,
    flag: flag(p.flag),
    title: p.title,
    body: p.body,
    rating: p.rating ?? undefined,
    ate: x.ate,
    won: x.won,
    wait: x.wait,
    solo: x.solo,
    stay: x.stay,
    cost: x.cost,
    days: x.days?.length ? x.days : undefined,
    likes: p.likes,
    at: p.created_at,
    lang: p.lang ?? undefined,
    mine: p.mine || undefined,
    // 목록에서 미리 보일 답 하나 (글을 열면 모두 다시 읽음)
    comments: p.top ? [{ id: `c-${p.top.id}`, author: p.top.name, flag: flag(p.top.flag), body: p.top.body, at: p.top.at }] : [],
    srv: { post: p.id, author: p.author ?? undefined, liked: p.liked, n: p.comments, best: p.best ?? undefined },
  };
}
