"use client";
// 커뮤니티 게시판의 서버 글: 읽어 온 글을 한곳에 모아 두고(모든 화면이 같은 글을 봄) 쓰기·좋아요·답·신고를 맡음.
// - 읽기는 board_posts 하나. 보는 동안 3분에 한 번까지만 다시 읽고, 실시간 구독은 쓰지 않음(DB 부하)
// - 좋아요·답 수는 누르자마자 바꾸고, 안 되면 되돌림
// - 구경용 주소(/demo)에서는 읽기만 하고 쓰기는 기기 안(protoStore)에서
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { flag } from "./account";
import { everyVisible } from "./areaLive";
import { boardOf, fromServer, onServer, type BoardKey } from "./boards";
import type { BoardName, Comment } from "./community";
import type { Locale } from "./i18n";
import { useMe, whoami } from "./me";
import type { ProtoPost } from "./protoData";

/** 구경용 주소: 쓰는 것은 모두 이 기기 안에서만 */
export const isDemo = () => typeof location !== "undefined" && /\/demo\/?$/.test(location.pathname);

export interface FeedQ {
  board?: BoardKey;
  area?: string;
  sub?: string;
  hot?: boolean;
  q?: string;
  place?: string;
  name?: string;
}
interface List {
  at: number; // 마지막으로 받은 때 (0 = 아직)
  ids: string[];
  more: boolean;
  busy?: boolean;
  failed?: boolean;
}
interface Snap {
  posts: Map<string, ProtoPost>;
  all: ProtoPost[];
  lists: Map<string, List>;
}
const PAGE = 30, STALE = 3 * 60000, NEW: List = { at: 0, ids: [], more: false };
const EMPTY: Snap = { posts: new Map(), all: [], lists: new Map() };
let snap = EMPTY, owner: string | null | undefined;
const subs = new Set<() => void>();
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
const read = () => snap, readServer = () => EMPTY;
const put = (n: Partial<Snap>) => {
  snap = { ...snap, ...n, all: n.posts ? [...n.posts.values()] : snap.all };
  subs.forEach((f) => f());
};
const putList = (key: string, l: List) => put({ lists: new Map(snap.lists).set(key, l) });
/** 로그인한 사람이 바뀌면 처음부터 (내 글·내 좋아요·차단이 달라짐) */
const own = (uid: string | null) => {
  if (owner !== undefined && owner !== uid) put({ posts: new Map(), lists: new Map() });
  owner = uid;
};
const inTime = <T,>(p: Promise<T>) => Promise.race([p, new Promise<never>((_, no) => window.setTimeout(() => no(new Error("late")), 10000))]);

async function load(key: string, next: boolean) {
  const cur = snap.lists.get(key) ?? NEW;
  if (cur.busy) return;
  putList(key, { ...cur, busy: true, failed: false });
  const q = JSON.parse(key) as FeedQ, who = owner, from = next ? cur.ids.length : 0;
  try {
    const c = await import("./community");
    const got = (await inTime(c.boardPosts({ ...q, board: q.board as BoardName | undefined, from }))).map(fromServer);
    if (owner !== who) return;
    const old = next ? (snap.lists.get(key)?.ids ?? []) : [], have = new Set(old);
    put({
      posts: new Map([...snap.posts, ...got.map((p) => [p.id, p] as const)]),
      lists: new Map(snap.lists).set(key, { at: Date.now(), ids: [...old, ...got.map((p) => p.id).filter((id) => !have.has(id))], more: Object.keys(q).some((k) => k !== "area") && got.length === PAGE }),
    });
  } catch {
    if (owner === who) putList(key, { ...(snap.lists.get(key) ?? NEW), busy: false, failed: true });
  }
}

/** 이 조건의 글. q가 null이면 읽지 않음. every = 보는 동안 다시 읽는 사이(ms) */
export function useFeed(on: boolean, q: FeedQ | null, every = STALE) {
  const me = useMe(), s = useSyncExternalStore(subscribe, read, readServer);
  const key = q ? JSON.stringify(q) : "";
  useEffect(() => {
    if (!on || !key || !me.ready) return;
    own(me.uid);
    const run = () => {
      const l = snap.lists.get(key);
      // 더 보기로 늘린 목록은 그대로 둠 (읽던 자리가 튀지 않게)
      if (!l || (!l.busy && l.ids.length <= PAGE && Date.now() - l.at > every - 1000)) void load(key, false);
    };
    run();
    return everyVisible(run, every);
  }, [on, key, me.ready, me.uid, every]);
  const l = s.lists.get(key);
  return useMemo(
    () => ({
      list: (l?.ids ?? []).map((id) => s.posts.get(id)).filter((p): p is ProtoPost => !!p),
      /** 한 번이라도 받았거나 실패함 */
      ready: !key || !!l?.at || !!l?.failed,
      failed: !!l?.failed,
      busy: !!l?.busy,
      more: !!l?.more,
      next: () => void load(key, true),
      retry: () => void load(key, false),
    }),
    [l, s.posts, key],
  );
}
/** 지금까지 읽어 온 서버 글과 모임 전부 */
export const useServerPosts = (): ProtoPost[] => useSyncExternalStore(subscribe, read, readServer).all;

/** 모임 목록을 통째로 바꿔 둠 (board/live.ts가 읽음) */
export function setActs(acts: ProtoPost[]) {
  put({ posts: new Map([...[...snap.posts].filter(([, p]) => !p.srv?.act), ...acts.map((p) => [p.id, p] as const)]) });
}
const patch = (id: string, fn: (p: ProtoPost) => ProtoPost) => {
  const p = snap.posts.get(id);
  if (p) put({ posts: new Map(snap.posts).set(id, fn(p)) });
};
const drop = (gone: (p: ProtoPost) => boolean) => {
  const posts = new Map([...snap.posts].filter(([, p]) => !gone(p)));
  put({ posts, lists: new Map([...snap.lists].map(([k, l]) => [k, { ...l, ids: l.ids.filter((id) => posts.has(id)) }])) });
};
const api = () => import("./community");
/** 연결이 끊겨도 오류 이름 하나로 */
const safe = async (fn: (c: Awaited<ReturnType<typeof api>>) => Promise<string | null>) => {
  try {
    return await inTime(api().then(fn));
  } catch {
    return "error";
  }
};

// ───────── 쓰기 (돌려주는 값: 오류 이름 또는 null — 화면 글은 board/text.ts의 err)

/** 모두에게 올리기. 이 장소에 이미 별점을 남겼으면 별점 없이 올리고 noStar로 알려 줌 */
export async function publish(p: Omit<ProtoPost, "id" | "author" | "flag" | "likes" | "at" | "comments">, l: Locale): Promise<{ id?: string; error?: string; noStar?: boolean }> {
  const board = boardOf(p as ProtoPost);
  if (!onServer(board)) return { error: "error" };
  const row = {
    area: p.area, kind: "tip" as const, board, sub: p.sub ?? null, title: p.title, body: p.body, lang: p.lang ?? l,
    place: p.placeName?.slice(0, 80) ?? null, place_id: p.placeId?.slice(0, 64) ?? null, lat: null, lon: null,
    extra: { ate: p.ate, won: p.won, wait: p.wait, solo: p.solo, stay: p.stay, cost: p.cost, days: p.days?.map((d) => d.map(({ id, name }) => ({ id, name }))) },
  };
  const rating = board === "food" || board === "spot" ? (p.rating ?? null) : null;
  try {
    const c = await api();
    let r = await inTime(c.createPost({ ...row, rating })), noStar = false;
    if (r.error === "rated") {
      noStar = true;
      r = await inTime(c.createPost({ ...row, rating: null }));
    }
    if (r.error || !r.post) return { error: r.error ?? "error" };
    const x = r.post, np = fromServer({ ...x, board, sub: x.sub ?? null, extra: x.extra ?? null, place_id: x.place_id ?? null, rating: x.rating ?? null, name: x.author_name, flag: x.author_flag, mine: true, liked: false, best: null, top: null });
    // 맞는 목록 맨 앞에 바로 보이고, 다음에 볼 때 서버에서 다시 읽음
    put({
      posts: new Map(snap.posts).set(np.id, np),
      lists: new Map([...snap.lists].map(([k, L]) => {
        const q = JSON.parse(k) as FeedQ;
        const fits = !q.q && !q.name && (!q.board || q.board === board) && (!q.area || q.area === np.area) && (!q.sub || q.sub === np.sub);
        return [k, fits ? { ...L, at: Math.min(L.at, 1), ids: [np.id, ...L.ids] } : { ...L, at: Math.min(L.at, 1) }];
      })),
    });
    return { id: np.id, noStar };
  } catch {
    return { error: "error" };
  }
}
export async function like(p: ProtoPost) {
  const to = !p.srv!.liked, flip = (on: boolean) => patch(p.id, (x) => (x.srv!.liked === on ? x : { ...x, likes: Math.max(0, x.likes + (on ? 1 : -1)), srv: { ...x.srv, liked: on } }));
  flip(to);
  const e = await safe((c) => c.setLike(p.srv!.post!, to));
  if (e && e !== "dup") flip(!to);
  return e === "dup" ? null : e;
}
export async function removePost(p: ProtoPost) {
  const e = await safe((c) => c.deletePost(p.srv!.post!));
  if (!e) drop((x) => x.id === p.id);
  return e;
}
/** 이 사람 글 안 보기 */
export async function hideAuthor(author: string) {
  const e = await safe((c) => c.block(author));
  if (e && e !== "dup") return e;
  drop((x) => x.srv?.author === author);
  return null;
}
export const reportTo = (kind: "post" | "comment", id: number, reason: string) => safe((c) => c.report(kind, id, reason));

/** 글을 열 때 한 번 읽음 (실패하면 던짐) */
export const readThread = (post: number): Promise<Comment[]> => inTime(api().then((c) => c.listComments(post, !!whoami().uid, true)));
/** 답·댓글을 새로 읽은 뒤 목록에 보일 수와 미리 보기를 맞춤 */
export function syncThread(id: string, list: Comment[]) {
  patch(id, (p) => {
    const top = p.board === "ask" ? (list.find((c) => c.id === p.srv!.best) ?? list[0]) : undefined;
    return { ...p, srv: { ...p.srv, n: list.length }, comments: top ? [{ id: `c-${top.id}`, author: top.author_name, flag: flag(top.author_flag), body: top.body, at: top.created_at }] : [] };
  });
}
export const addAnswer = (post: number, body: string) => safe((c) => c.addComment(post, body));
export const removeAnswer = (id: number) => safe((c) => c.deleteComment(id));
export async function pick(p: ProtoPost, comment: number | null) {
  const was = p.srv!.best, set = (best?: number) => patch(p.id, (x) => ({ ...x, srv: { ...x.srv, best } }));
  set(comment ?? undefined);
  const e = await safe((c) => c.pickAnswer(p.srv!.post!, comment));
  if (e) set(was);
  return e;
}
/** 글 하나 (스크랩해 둔 글 다시 열기). 지워졌으면 null */
export async function fetchPost(id: number): Promise<ProtoPost | null> {
  const has = snap.posts.get(`srv-${id}`);
  if (has) return has;
  const uid = whoami().uid, c = await api();
  const x = await inTime(c.getPost(id));
  if (!x?.board) return null;
  const liked = !!uid && (await inTime(c.myLikes([id]))).has(id);
  const p = fromServer({ ...x, board: x.board, sub: x.sub ?? null, extra: x.extra ?? null, place_id: x.place_id ?? null, rating: x.rating ?? null, name: x.author_name, flag: x.author_flag, author: uid ? x.author : null, mine: x.author === uid, liked, best: x.best_comment ?? null, top: null });
  put({ posts: new Map(snap.posts).set(p.id, p) });
  return p;
}
