import type { RealtimeChannel } from "@supabase/supabase-js";
import type { AvatarLook } from "./avatar";
import { sb } from "./account";

/**
 * 커뮤니티: 정보 공유 게시판 · 같이 가요(액티비티) · 대화(1:1, 모임방)
 * 읽기는 누구나(게시판·액티비티), 쓰기·참가·대화는 로그인 + 닉네임. 권한은 DB(RLS·함수)가 최종 판단.
 */

/** 채팅(1:1·모임 방)과 지도 창의 댓글 — 출시 초기엔 꺼 둠 (DB 부하: 방을 열어 두면 15초마다 묻고 실시간 연결도 씀). true면 다시 켜짐.
 *  커뮤니티 탭의 답·댓글은 글을 열 때 한 번만 읽으므로 이 값과 상관없이 켜져 있음 */
export const CHAT_ON = false;

export type PostKind = "tip" | "ask" | "review" | "free";
export const POST_KINDS: PostKind[] = ["tip", "ask", "review", "free"];
export const POST_ICON: Record<PostKind, string> = { tip: "💡", ask: "❓", review: "⭐", free: "💬" };

export interface Post {
  id: number;
  author: string;
  author_name: string;
  author_flag: string;
  author_look: AvatarLook | null;
  area: string;
  kind: PostKind;
  title: string;
  body: string;
  place: string | null;
  place_id?: string | null;
  rating?: number | null;
  lat: number | null;
  lon: number | null;
  lang: string | null;
  likes: number;
  comments: number;
  created_at: string;
  /** 커뮤니티 탭의 게시판 (DB가 늘 채움) */
  board?: BoardName | null;
  sub?: string | null;
  extra?: PostExtra | null;
  best_comment?: number | null;
}
/** 서버에 글로 저장하는 게시판 (같이 가요 = activities, 지금 현지 = 제보는 따로) */
export type BoardName = "trip" | "food" | "spot" | "ask" | "tip";
/** 게시판마다 묻는 것 (DB의 clean_post_extra가 아는 칸만 남김) */
export interface PostExtra {
  ate?: string;
  won?: number;
  wait?: number;
  solo?: boolean;
  stay?: number;
  cost?: string;
  days?: { id?: string; name: string }[][];
}

export interface Comment {
  id: number;
  post_id: number;
  author: string;
  author_name: string;
  author_flag: string;
  body: string;
  created_at: string;
}

export interface Activity {
  id: number;
  host: string;
  host_name: string;
  host_flag: string;
  host_look: AvatarLook | null;
  area: string;
  title: string;
  body: string;
  starts_at: string;
  meet_place: string;
  lat: number;
  lon: number;
  capacity: number;
  joined: number;
  status: "open" | "cancelled";
  room_id: number | null;
}

export interface Member {
  user_id: string;
  name: string;
  flag: string;
  look: AvatarLook | null;
  left_at: string | null;
}

export interface Room {
  id: number;
  kind: "dm" | "activity";
  title: string | null;
  flag: string;
  other: string | null;
  activity_id: number | null;
  starts_at: string | null;
  last_text: string | null;
  last_at: string | null;
  unread: number;
}

export interface Message {
  id: number;
  room_id: number;
  author: string;
  author_name: string;
  author_flag: string;
  body: string;
  system: boolean;
  created_at: string;
}

/** DB 오류를 짧은 코드로 (login, nickname, banned, slowdown, time, full, closed, blocked, forbidden, gone…) */
function code(e: { message?: string } | null) {
  if (!e) return null;
  const m = e.message ?? "";
  if (m.includes("posts_one_rating")) return "rated";
  const k = ["login", "nickname", "banned", "slowdown", "time", "full", "closed", "blocked", "forbidden", "gone", "self", "merchant_account", "link"].find((x) => m.includes(x));
  return k ?? (m.includes("duplicate") ? "dup" : "error");
}

// ───────── 차단 (내가 막은 사람 글·대화는 안 보임)

let blockedCache: Set<string> | null = null;
export async function myBlocks(force = false) {
  if (blockedCache && !force) return blockedCache;
  const c = await sb();
  const { data } = await c.from("blocks").select("blocked");
  blockedCache = new Set(((data as { blocked: string }[]) ?? []).map((r) => r.blocked));
  return blockedCache;
}
export async function block(user: string) {
  const c = await sb();
  const { error } = await c.from("blocks").insert({ blocked: user });
  blockedCache?.add(user);
  return code(error);
}

export async function report(kind: "post" | "comment" | "activity" | "message" | "tip", target: number, reason: string) {
  const c = await sb();
  const { error } = await c.from("reports").insert({ kind, target, reason: reason.slice(0, 300) || null });
  return error && code(error) === "dup" ? null : code(error);
}

// ───────── 게시판

const POST_COLS = "id,author,author_name,author_flag,author_look,area,kind,title,body,place,place_id,rating,lat,lon,lang,likes,comments,created_at,board,sub,extra,best_comment";

/** area가 null이면 모든 지역 */
export async function listPosts(area: string | null, kind?: PostKind, signedIn = false): Promise<Post[]> {
  const c = await sb();
  let q = c.from("posts").select(POST_COLS).eq("hidden", false).order("created_at", { ascending: false }).limit(60);
  if (area) q = q.eq("area", area);
  if (kind) q = q.eq("kind", kind);
  const { data } = await q;
  const bl = signedIn ? await myBlocks() : new Set<string>();
  return ((data as Post[]) ?? []).filter((p) => !bl.has(p.author));
}

/** 글 하나 (인기 목록 등 다른 지역 글도 바로 열기) */
export async function getPost(id: number): Promise<Post | null> {
  const c = await sb();
  const { data } = await c.from("posts").select(POST_COLS).eq("id", id).maybeSingle();
  return (data as Post | null) ?? null;
}

/** 한 장소의 리뷰 게시판 (지도 위 모든 장소) */
export async function listPlacePosts(placeId: string, signedIn = false): Promise<Post[]> {
  const c = await sb();
  const { data } = await c.from("posts").select(POST_COLS).eq("place_id", placeId).eq("hidden", false).order("created_at", { ascending: false }).limit(80);
  const bl = signedIn ? await myBlocks() : new Set<string>();
  return ((data as Post[]) ?? []).filter((p) => !bl.has(p.author));
}

export interface PlaceStats {
  posts: number;
  ratings: number;
  avg: number | null;
}
const statsCache = new Map<string, { at: number; v: PlaceStats }>();
export async function placeStats(placeId: string, fresh = false): Promise<PlaceStats> {
  const hit = statsCache.get(placeId);
  if (hit && !fresh && Date.now() - hit.at < 60e3) return hit.v;
  const c = await sb();
  const { data } = await c.rpc("place_review_stats", { p_ids: [placeId] });
  const r = (data as { posts: number; ratings: number; avg_rating: number | string | null }[] | null)?.[0];
  const v = { posts: Number(r?.posts ?? 0) || 0, ratings: Number(r?.ratings ?? 0) || 0, avg: r?.avg_rating != null ? Number(r.avg_rating) : null };
  statsCache.set(placeId, { at: Date.now(), v });
  return v;
}

export async function createPost(p: Pick<Post, "area" | "kind" | "title" | "body" | "place" | "lat" | "lon" | "lang"> & { place_id?: string | null; rating?: number | null; board?: BoardName | null; sub?: string | null; extra?: PostExtra }) {
  const c = await sb();
  const { data, error } = await c.from("posts").insert(p).select(POST_COLS).single();
  return { post: data as Post | null, error: code(error) };
}

/** 게시판에서 읽은 글 한 줄 (board_posts) */
export interface BoardRow {
  id: number;
  board: BoardName;
  sub: string | null;
  extra: PostExtra | null;
  area: string;
  place: string | null;
  place_id: string | null;
  title: string;
  body: string;
  rating: number | null;
  lang: string | null;
  likes: number;
  comments: number;
  created_at: string;
  name: string;
  flag: string;
  author: string | null; // 로그인했을 때만 옴
  mine: boolean;
  liked: boolean;
  best: number | null; // 질문한 사람이 고른 답
  top: { id: number; name: string; flag: string; body: string; at: string } | null; // 묻고 답하기: 먼저 보일 답
}
/** 게시판 글 읽기: 아무것도 안 주면 게시판마다 새 글 6개, 주면 30개씩. 실패하면 던짐 */
export async function boardPosts(q: { board?: BoardName; area?: string; sub?: string; hot?: boolean; from?: number; q?: string; place?: string; name?: string }): Promise<BoardRow[]> {
  const c = await sb();
  const { data, error } = await c.rpc("board_posts", {
    p_board: q.board ?? null, p_area: q.area ?? null, p_sub: q.sub ?? null, p_hot: !!q.hot, p_from: q.from ?? 0, p_q: q.q ?? null, p_place: q.place ?? null, p_name: q.name ?? null,
  });
  if (error) throw new Error(error.message);
  return (data as BoardRow[]) ?? [];
}
/** 내 질문에서 도움이 된 답 고르기 (null = 거두기) */
export async function pickAnswer(post: number, comment: number | null) {
  const c = await sb();
  const { error } = await c.rpc("pick_answer", { p_post: post, p_comment: comment });
  return code(error);
}

export async function deletePost(id: number) {
  const c = await sb();
  const { error } = await c.from("posts").delete().eq("id", id);
  return code(error);
}

/** strict: 못 받으면 빈 목록 대신 오류를 던짐 */
export async function listComments(post: number, signedIn = false, strict = false): Promise<Comment[]> {
  const c = await sb();
  const { data, error } = await c.from("comments").select("id,post_id,author,author_name,author_flag,body,created_at").eq("post_id", post).eq("hidden", false).order("created_at").limit(200);
  if (error && strict) throw new Error(error.message);
  const bl = signedIn ? await myBlocks() : new Set<string>();
  return ((data as Comment[]) ?? []).filter((x) => !bl.has(x.author));
}

export async function addComment(post: number, body: string) {
  const c = await sb();
  const { error } = await c.from("comments").insert({ post_id: post, body });
  return code(error);
}

export async function deleteComment(id: number) {
  const c = await sb();
  const { error } = await c.from("comments").delete().eq("id", id);
  return code(error);
}

export async function myLikes(ids: number[]) {
  if (!ids.length) return new Set<number>();
  const c = await sb();
  const { data } = await c.from("post_likes").select("post_id").in("post_id", ids);
  return new Set(((data as { post_id: number }[]) ?? []).map((r) => r.post_id));
}

export async function setLike(post: number, on: boolean) {
  const c = await sb();
  const { error } = on ? await c.from("post_likes").insert({ post_id: post }) : await c.from("post_likes").delete().eq("post_id", post);
  return code(error);
}

// ───────── 같이 가요 (액티비티)

const ACT_COLS = "id,host,host_name,host_flag,host_look,area,title,body,starts_at,meet_place,lat,lon,capacity,joined,status,room_id";

export async function listActivities(area: string | null, signedIn = false): Promise<Activity[]> {
  const c = await sb();
  const since = new Date(Date.now() - 2 * 3600e3).toISOString();
  let q = c.from("activities").select(ACT_COLS).eq("hidden", false).eq("status", "open").gte("starts_at", since).order("starts_at").limit(60);
  if (area) q = q.eq("area", area);
  const { data } = await q;
  const bl = signedIn ? await myBlocks() : new Set<string>();
  return ((data as Activity[]) ?? []).filter((a) => !bl.has(a.host));
}

export async function createActivity(a: Pick<Activity, "area" | "title" | "body" | "starts_at" | "meet_place" | "lat" | "lon" | "capacity">) {
  const c = await sb();
  const { data, error } = await c.from("activities").insert(a).select("id").single();
  if (error || !data) return { activity: null, error: code(error) };
  const { data: full } = await c.from("activities").select(ACT_COLS).eq("id", (data as { id: number }).id).single();
  return { activity: full as Activity | null, error: null };
}

export async function activityMembers(id: number): Promise<Member[]> {
  const c = await sb();
  const { data } = await c.from("activity_members").select("user_id,name,flag,look,left_at").eq("activity_id", id).is("left_at", null).order("joined_at");
  return (data as Member[]) ?? [];
}

export async function joinActivity(id: number) {
  const c = await sb();
  const { data, error } = await c.rpc("join_activity", { p_id: id });
  return { room: data as number | null, error: code(error) };
}

export async function leaveActivity(id: number) {
  const c = await sb();
  const { error } = await c.rpc("leave_activity", { p_id: id });
  return code(error);
}

// ───────── 대화

export async function myRooms(): Promise<Room[]> {
  const c = await sb();
  const { data } = await c.rpc("my_rooms");
  return (data as Room[]) ?? [];
}

export async function startDm(user: string) {
  const c = await sb();
  const { data, error } = await c.rpc("start_dm", { p_other: user });
  return { room: data as number | null, error: code(error) };
}

export async function loadMessages(room: number): Promise<Message[]> {
  const c = await sb();
  const { data } = await c.from("messages").select("id,room_id,author,author_name,author_flag,body,system,created_at").eq("room_id", room).eq("hidden", false).order("created_at", { ascending: false }).limit(80);
  return ((data as Message[]) ?? []).reverse();
}

export async function sendMessage(room: number, body: string) {
  const c = await sb();
  const { error } = await c.from("messages").insert({ room_id: room, body });
  return code(error);
}

export async function markRead(room: number) {
  const c = await sb();
  await c.rpc("mark_read", { p_room: room });
}

/** 새 메시지 실시간 받기 (내가 들어간 방만 — DB 권한이 걸러 줌). room을 주면 그 방만 */
export async function onMessages(cb: (m: Message) => void, room?: number): Promise<() => void> {
  const c = await sb();
  const ch: RealtimeChannel = c
    .channel(`msg-${room ?? "all"}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "messages", ...(room ? { filter: `room_id=eq.${room}` } : {}) },
      (p) => cb(p.new as Message),
    )
    .subscribe();
  return () => {
    void c.removeChannel(ch);
  };
}
