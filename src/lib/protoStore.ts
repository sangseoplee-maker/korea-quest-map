/**
 * 앱 프로토타입(/app) 상태 저장소 — 이 브라우저의 localStorage에만 저장 (서버 X).
 * 로그인(가짜)·좋아요·스크랩·댓글·내 글·같이 가요 참여·쿠폰을 기억한다.
 */
import { useSyncExternalStore } from "react";
import type { ProtoComment, ProtoPost } from "./protoData";

export type ScrapType = "post" | "place" | "event";
export interface Scrap {
  type: ScrapType;
  id: string;
  title: string;
  sub?: string;
  area?: string;
  lat?: number;
  lon?: number;
  at: string;
}
export interface MyCoupon {
  id: string;
  at: string;
  used?: string;
}
export interface ProtoState {
  v: 1;
  user: { name: string; flag: string; since: string } | null;
  posts: ProtoPost[];
  likes: string[];
  scraps: Scrap[];
  comments: Record<string, ProtoComment[]>;
  joined: string[];
  coupons: MyCoupon[];
}

const KEY = "kqm-proto-v1";
const EMPTY: ProtoState = { v: 1, user: null, posts: [], likes: [], scraps: [], comments: {}, joined: [], coupons: [] };
let state: ProtoState = EMPTY;
let loaded = false;
const subs = new Set<() => void>();

function ensure() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (s?.v === 1) state = { ...EMPTY, ...s };
  } catch {}
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

export function useProto(): ProtoState {
  return useSyncExternalStore(
    subscribe,
    () => {
      ensure();
      return state;
    },
    () => EMPTY,
  );
}

function set(fn: (s: ProtoState) => ProtoState) {
  ensure();
  state = fn(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  subs.forEach((f) => f());
}

const now = () => new Date().toISOString();
const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export const proto = {
  login: (name: string, flag: string) => set((s) => ({ ...s, user: { name, flag, since: s.user?.since ?? now() } })),
  logout: () => set((s) => ({ ...s, user: null })),
  reset: () => set(() => EMPTY),
  like: (id: string) => set((s) => ({ ...s, likes: toggle(s.likes, id) })),
  join: (id: string) => set((s) => ({ ...s, joined: toggle(s.joined, id) })),
  scrap: (x: Omit<Scrap, "at">) =>
    set((s) => {
      const has = s.scraps.some((y) => y.type === x.type && y.id === x.id);
      return { ...s, scraps: has ? s.scraps.filter((y) => !(y.type === x.type && y.id === x.id)) : [{ ...x, at: now() }, ...s.scraps] };
    }),
  comment: (postId: string, body: string) =>
    set((s) => {
      const u = s.user!;
      const c: ProtoComment = { id: `mc${Date.now()}`, author: u.name, flag: u.flag, body, at: now(), mine: true };
      return { ...s, comments: { ...s.comments, [postId]: [...(s.comments[postId] ?? []), c] } };
    }),
  post: (p: Omit<ProtoPost, "id" | "author" | "flag" | "likes" | "at" | "comments" | "mine">) =>
    set((s) => {
      const u = s.user!;
      const np: ProtoPost = { ...p, id: `mp${Date.now()}`, author: u.name, flag: u.flag, likes: 0, at: now(), comments: [], mine: true, joined: p.kind === "meetup" ? 1 : undefined };
      return { ...s, posts: [np, ...s.posts] };
    }),
  removePost: (id: string) =>
    set((s) => ({ ...s, posts: s.posts.filter((p) => p.id !== id), scraps: s.scraps.filter((x) => !(x.type === "post" && x.id === id)) })),
  claim: (id: string) => set((s) => (s.coupons.some((c) => c.id === id) ? s : { ...s, coupons: [{ id, at: now() }, ...s.coupons] })),
  use: (id: string) => set((s) => ({ ...s, coupons: s.coupons.map((c) => (c.id === id ? { ...c, used: now() } : c)) })),
};

export const isScrapped = (s: ProtoState, type: ScrapType, id: string) => s.scraps.some((x) => x.type === type && x.id === id);
