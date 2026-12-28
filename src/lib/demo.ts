/**
 * 구경용 주소(/ko/demo/ 등): 내 정보가 예시 계정으로 로그인된 모습의 탭 화면.
 *
 * 화면 코드(AppShell·QuestMap·AccountPanel)는 출시용과 똑같은 것을 쓰고, 이 주소에서만 아래처럼 바깥과 끊는다.
 *  - 기기 저장소: localStorage를 이 탭의 메모리로 바꿔 끼움 → 예시 기록이 방문자의 실제 스탬프·설정·로그인과 섞이지 않고, 새로 고침하면 처음으로 돌아감
 *  - 서버: 공개 정보 읽기만 실제로 보내고(예시 로그인 정보는 떼고), 저장·가입·로그인·탈퇴 등은 보내지 않고 이 안에서 답함
 *  - 실시간 연결·오프라인 저장·푸시 구독·다른 탭과의 로그인 맞추기도 끔
 * 실제 계정·비밀번호·키는 들어 있지 않음. 예시 토큰은 서명 없는 가짜라 서버에서 쓸 수 없음.
 */
import type { StampLogMap } from "./account";
import type { AvatarLook } from "./avatar";
import { todayKST } from "./events";
import type { Locale } from "./i18n";
import { CAT_ICON, PLACES } from "./places";
import type { Saved } from "./saved";
import { SUPABASE_URL } from "./supabaseConfig";
import { addDays, type Trip } from "./trip";

const UID = "00000000-0000-4000-8000-000000000000";
const USERNAME = "demo_explorer";
const NICK: Record<Locale, string> = { ko: "서울탐험가", en: "Seoul Explorer", zh: "首尔探险家", ja: "ソウル探検家" };
/** 스탬프 찍은 곳 (장소 id, 며칠 전) */
const STAMPS: [string, number][] = [
  ["gamcheon", 30], ["haeundae-beach", 29], ["nseoultower", 12], ["myeongdong-street", 12], ["gwangjang", 8],
  ["ikseondong", 6], ["insadong", 5], ["bukchon", 3], ["gyeonghoeru", 1], ["gyeongbokgung", 1],
];
/** 찜한 곳 (같은 지역 2곳 이상이면 지도에 '내 코스') */
const SAVED = ["changdeokgung", "samcheong", "jogyesa", "seoulforest", "seongsu-cafe"];
const FOODS = ["gimbap", "ginseng chicken soup", "soft bean curd jjigae"];

const LOOK: AvatarLook = {
  name: "", skin: 1, hair: "bob", hairColor: 1, eyes: "sparkle", outfit: "hanbok", outfitColor: 5, hat: "flower", acc: "camera", pet: "cat", flag: "KR",
};

// ───────── 예시 자료

const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** supabase-js가 읽는 로그인 모양 (서명이 가짜라 서버에선 무효) */
function demoSession() {
  const exp = Math.floor(Date.now() / 1000) + 365 * 86400;
  const user = {
    id: UID, aud: "authenticated", role: "authenticated", email: `${USERNAME}@id.seoulquest.app`,
    app_metadata: {}, user_metadata: {}, created_at: new Date(Date.now() - 30 * 864e5).toISOString(),
  };
  return {
    access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: UID, role: "authenticated", exp, demo: true })}.demo`,
    refresh_token: "demo", token_type: "bearer", expires_in: 365 * 86400, expires_at: exp, user,
  };
}

function demoProfile(locale: Locale): Record<string, unknown> {
  const now = Date.now();
  const log: StampLogMap = {};
  for (const [id, days] of STAMPS) {
    const p = PLACES.find((x) => x.id === id);
    if (p) log[id] = { n: p.name[locale], k: p.name.ko, a: p.area, at: now - days * 864e5, i: CAT_ICON[p.cat] };
  }
  return {
    id: UID, nickname: NICK[locale], country: "KR", interests: ["culture", "food", "cafe"], look: { ...LOOK, name: NICK[locale] },
    stamps: Object.keys(log), foods: FOODS, username: USERNAME, resident: "visitor", prefs: { travel: { type: "serendip", sub: ["eat"], spicy: 2, steps: 2, with: "friends" } }, stamp_log: log,
    helper: ["contributor"], home_areas: ["mangwon", "hongdae"], guide_intro: "", guide_status: null, guide_areas: [], guide_note: null,
  };
}

function seed(store: Storage, locale: Locale) {
  const put = (k: string, v: unknown) => store.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
  put("kqm-auth", demoSession());
  put("kqm-guide-v1", "1"); // 첫 방문 사용법 창은 건너뜀
  put("kqm-intro-v2", "1"); // 인트로도 건너뜀 (내 정보에서 다시 볼 수 있음)
  const today = todayKST();
  const trip: Trip = { cities: ["seoul", "busan"], start: addDays(today, 3), end: addDays(today, 7), stay: "gyeongbok", likes: ["culture", "food"] };
  put("kqm-trip", trip);
  const saved = PLACES.filter((p) => SAVED.includes(p.id)).map((p): Saved => ({ id: p.id, area: p.area, name: p.name[locale], nameKo: p.name.ko, lat: p.lat, lon: p.lon }));
  put("kqm-saved", saved);
}

// ───────── 바깥과 끊기

/** 이 탭 안에서만 사는 localStorage */
export function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(String(k)) ?? null,
    setItem: (k: string, v: string) => void m.set(String(k), String(v)),
    removeItem: (k: string) => void m.delete(String(k)),
    clear: () => m.clear(),
  };
}

/** 로그인 없이도 되는 '읽기' 함수만 서버로 (나머지는 모두 막음) */
const READ_RPC = new Set(["trending_places", "trending_posts", "place_review_stats", "nearby_presence", "shops_v2", "coupon_drops", "live_reports_in", "area_live", "area_tips", "board_posts"]);

const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { "Content-Type": "application/json" } });
const empty = (status = 204) => new Response(null, { status });

/**
 * 서버(Supabase)로 가는 요청 하나를 어떻게 할지: Response면 이 안에서 답한 것, null이면 그대로 읽어도 되는 공개 정보.
 * 모르는 요청은 막는 쪽으로.
 */
export function demoAnswer(path: string, method: string, headers: Headers, body: string, profile: Record<string, unknown>): Response | null {
  const read = method === "GET" || method === "HEAD";
  if (path.startsWith("/auth/v1/")) {
    if (path.startsWith("/auth/v1/logout")) return empty();
    if (path.startsWith("/auth/v1/token")) return json(demoSession()); // 로그아웃한 뒤 무엇을 넣어도 다시 예시 계정
    if (path.startsWith("/auth/v1/user")) return json(demoSession().user);
    return json({ message: "demo" }, 403);
  }
  if (path.startsWith("/functions/v1/")) {
    if (read && path.startsWith("/functions/v1/citylive")) return null;
    if (path.startsWith("/functions/v1/recovery") && /"action":"status"/.test(body)) return json({ email: "de***@example.com", verified: true, pending: false, mail: true });
    return json({ error: "error" });
  }
  if (path.startsWith("/rest/v1/rpc/")) {
    const fn = path.slice("/rest/v1/rpc/".length).split("?")[0];
    if (READ_RPC.has(fn)) return null;
    if (fn === "my_account") return json({ type: "user", admin: null });
    if (/^my_(rooms|coupons|place_likes)$/.test(fn)) return json([]);
    return json(null);
  }
  if (path.startsWith("/rest/v1/profiles")) {
    if (read) return json(headers.get("accept")?.includes("vnd.pgrst.object") ? profile : [profile]);
    if (method === "PATCH") {
      try {
        Object.assign(profile, JSON.parse(body || "{}"));
      } catch {}
    }
    return empty();
  }
  if (path.startsWith("/rest/v1/") && read) return null;
  // 글쓰기처럼 저장한 결과를 돌려받아야 하는 것은 '안 됨'으로, 좋아요 등은 조용히
  return headers.get("prefer")?.includes("return=representation") ? json({ message: "forbidden" }, 403) : empty(201);
}

function demoFetch(real: typeof fetch, profile: Record<string, unknown>): typeof fetch {
  return async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!url.startsWith(SUPABASE_URL)) return real(input, init);
    const req = new Request(input, init);
    const headers = new Headers(req.headers);
    const read = req.method === "GET" || req.method === "HEAD";
    const body = read ? "" : await req.text();
    const own = demoAnswer(url.slice(SUPABASE_URL.length), req.method, headers, body, profile);
    if (own) return own;
    headers.delete("authorization"); // 예시 로그인 정보는 서버로 보내지 않음 (로그인 안 한 방문자처럼 읽기만)
    return real(url, { method: req.method, headers, body: read ? undefined : body, signal: req.signal });
  };
}

/** 서버 실시간 연결은 열지 않음 (연결 중인 채로 가만히 있는 빈 소켓) */
function quietSocket() {
  const host = new URL(SUPABASE_URL).host;
  const Real = window.WebSocket;
  const noop = () => {};
  return new Proxy(Real, {
    construct(target, args: [string | URL, (string | string[])?]) {
      if (new URL(args[0], window.location.href).host !== host) return new target(...args);
      return { readyState: 0, bufferedAmount: 0, binaryType: "arraybuffer", send: noop, close: noop, addEventListener: noop, removeEventListener: noop, onopen: null, onclose: null, onerror: null, onmessage: null };
    },
  });
}

const swap = (k: string, value: unknown) => Object.defineProperty(window, k, { configurable: true, writable: true, value });

let on = false;
/** 구경용 화면 켜기 (탭 화면을 그리기 전에). 이 브라우저에서 완전히 끊을 수 없으면 false → 화면을 열지 않음 */
export function startDemo(locale: Locale): boolean {
  if (on) return true;
  try {
    const store = memoryStorage();
    swap("localStorage", store);
    if (window.localStorage !== store) return false;
    seed(store, locale);
    const profile = demoProfile(locale);
    swap("fetch", demoFetch(window.fetch.bind(window), profile));
    swap("WebSocket", quietSocket());
    swap("indexedDB", undefined); // 오프라인 지도 내려받기: 실제 앱과 같은 저장소라 끔
    swap("BroadcastChannel", undefined); // 다른 탭의 실제 로그인과 서로 알리지 않게
    Reflect.deleteProperty(window, "PushManager"); // 푸시 구독은 사이트에 하나뿐이라 실제 설정을 건드리지 않게
    on = true;
    return true;
  } catch {
    return false;
  }
}
