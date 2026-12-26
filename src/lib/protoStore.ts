/**
 * 앱 프로토타입(/app) 상태 저장소 — 이 브라우저의 localStorage에만 저장 (서버 X).
 * 로그인(가짜)·좋아요·스크랩·댓글·내 글·같이 가요 참여·쿠폰을 기억한다.
 */
import { useSyncExternalStore } from "react";
import { ME, type ProtoComment, type ProtoPost } from "./protoData";
import { DEFAULT_PROFILE, type MyProfile } from "./storyAvatar";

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
/** 오늘 일정(B안)·퀘스트(C안)에 담은 곳 */
export interface PlanItem {
  id: string;
  area: string;
  name: string;
  lat: number;
  lon: number;
  icon?: string;
  kind?: "place" | "event" | "coupon" | "tip";
}
export interface ProtoState {
  v: 2;
  user: { name: string; flag: string; since: string } | null;
  posts: ProtoPost[];
  likes: string[];
  scraps: Scrap[];
  comments: Record<string, ProtoComment[]>;
  joined: string[];
  coupons: MyCoupon[];
  plan: PlanItem[];
  /** 아바타 초상화 + 재미있는 여행 프로필 */
  me?: MyProfile;
}

const KEY = "kqm-proto-v2";
const ago = (min: number) => new Date(Date.now() - min * 60000).toISOString();
/** 시연용 시작 상태: 로그인한 회원이 이미 스크랩·글·리뷰·쿠폰을 조금 가지고 있음 */
function demo(): ProtoState {
  return {
    v: 2,
    user: { name: ME.name, flag: ME.flag, since: ago(60 * 24 * 21) },
    me: DEFAULT_PROFILE,
    posts: [
      {
        id: "my1", kind: "review", area: "dongdaemun", placeName: "광장시장", author: ME.name, flag: ME.flag, rating: 5, likes: 14, at: ago(60 * 26), mine: true,
        title: "광장시장 빈대떡, 평일 2시가 제일 한가해요",
        body: "녹두빈대떡은 바로 부쳐 주는 집으로 가세요. 마약김밥이랑 같이 시키면 둘이서 딱 좋아요. 카드도 대부분 돼요.",
        comments: [{ id: "myc1", author: "Lucas", flag: "🇫🇷", body: "Merci! Going tomorrow.", at: ago(60 * 20) }],
      },
      {
        id: "my2", kind: "review", area: "gyeongbok", placeId: "bukchon", placeName: "북촌 한옥마을", author: ME.name, flag: ME.flag, rating: 4, likes: 8, at: ago(60 * 24 * 4), mine: true,
        title: "북촌은 오전 9시 전에 가야 사진이 예뻐요",
        body: "10시 넘으면 단체 관광객이 많아요. 가회동 31번지 골목이 제일 예쁘고, 주민분들 계시니 조용히!",
        comments: [],
      },
      {
        id: "my3", kind: "tip", area: "hongdae", placeName: "연남동", author: ME.name, flag: ME.flag, likes: 5, at: ago(60 * 24 * 9), mine: true,
        title: "경의선숲길 산책은 홍대입구 3번 출구에서 시작",
        body: "연남동 쪽으로 걸으면 카페·소품숍이 이어져요. 해 질 녘이 제일 좋아요.",
        comments: [],
      },
    ],
    likes: ["p4", "p8"],
    scraps: [
      { type: "place", id: "gyeongbokgung", title: "경복궁", sub: "경복궁·북촌·인사동", area: "gyeongbok", lat: 37.5788, lon: 126.977, at: ago(90) },
      { type: "post", id: "p1", title: "금요일 인디 공연, 스탠딩 앞줄 강추해요", sub: "리뷰 · 홍대·연남·경의선숲길", area: "hongdae", at: ago(60 * 5) },
      { type: "place", id: "dongmyo-market", title: "동묘 벼룩시장", sub: "동대문·광장시장·DDP·한양도성", area: "dongdaemun", lat: 37.5732, lon: 127.0177, at: ago(60 * 30) },
      { type: "post", id: "p7", title: "금요일 밤 낙산 성곽길 야경 산책 같이 해요", sub: "같이 가요 · 동대문·광장시장·DDP·한양도성", area: "dongdaemun", at: ago(60 * 50) },
    ],
    comments: { p3: [{ id: "dc1", author: ME.name, flag: ME.flag, body: "망원 쪽 실내 클라이밍장도 재밌어요!", at: ago(140), mine: true }] },
    joined: ["p7"],
    plan: [
      { id: "gyeongbokgung", area: "gyeongbok", name: "경복궁", lat: 37.5788, lon: 126.977, icon: "🏯", kind: "place" },
      { id: "bukchon", area: "gyeongbok", name: "북촌 한옥마을", lat: 37.5826, lon: 126.983, icon: "🏘️", kind: "place" },
    ],
    coupons: [
      { id: "k6", at: ago(60 * 3) },
      { id: "k3", at: ago(60 * 24) },
      { id: "k2", at: ago(60 * 24 * 3), used: ago(60 * 24 * 2) },
    ],
  };
}
const EMPTY: ProtoState = { v: 2, user: null, posts: [], likes: [], scraps: [], comments: {}, joined: [], coupons: [], plan: [] };
let state: ProtoState = EMPTY;
let loaded = false;
/** 시안·구경용·예전 화면에서만 예시 회원으로 시작. 출시 화면은 이름도 글도 빈 채로 */
const start = () => (/\/(app-b|app-c|app-old|demo)\/?$/.test(location.pathname) ? demo() : EMPTY);
const subs = new Set<() => void>();

function ensure() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    state = s?.v === 2 ? { ...EMPTY, ...s } : start();
  } catch {
    state = start();
  }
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
  /** 지금 로그인했는지 (렌더 밖 콜백에서 확인용) */
  loggedIn: () => {
    ensure();
    return !!state.user;
  },
  reset: () => set(() => demo()),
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
  planAdd: (x: PlanItem) => set((s) => (s.plan.some((y) => y.id === x.id) ? s : { ...s, plan: [...s.plan, x] })),
  planRemove: (id: string) => set((s) => ({ ...s, plan: s.plan.filter((y) => y.id !== id) })),
  planMove: (id: string, dir: -1 | 1) =>
    set((s) => {
      const i = s.plan.findIndex((y) => y.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= s.plan.length) return s;
      const plan = [...s.plan];
      [plan[i], plan[j]] = [plan[j], plan[i]];
      return { ...s, plan };
    }),
  planSet: (plan: PlanItem[]) => set((s) => ({ ...s, plan })),
  setMe: (me: MyProfile) => set((s) => ({ ...s, me })),
  use: (id: string) => set((s) => ({ ...s, coupons: s.coupons.map((c) => (c.id === id ? { ...c, used: now() } : c)) })),
};

export const myProfile = (s: ProtoState): MyProfile => s.me ?? DEFAULT_PROFILE;
export const isScrapped = (s: ProtoState, type: ScrapType, id: string) => s.scraps.some((x) => x.type === type && x.id === id);
