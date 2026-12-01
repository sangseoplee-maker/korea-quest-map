import type { Session, SupabaseClient } from "@supabase/supabase-js";
import type { AvatarLook } from "./avatar";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabaseConfig";

/** 회원 정보 (본인만 읽고 쓸 수 있음 — DB RLS) */
export interface Profile {
  nickname: string;
  country: string; // ISO 2자리, 빈 값 가능
  interests: string[]; // 카테고리 id
  look: AvatarLook | null;
  stamps: string[];
  foods: string[];
}

let client: Promise<SupabaseClient> | null = null;
/** supabase-js는 처음 쓸 때만 불러옴 (첫 화면 가볍게) */
export function sb() {
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, detectSessionInUrl: true, storageKey: "kqm-auth" } }),
  );
  return client;
}

/** 로그인 상태가 바뀔 때마다 (처음 한 번 포함) */
export async function watchSession(cb: (s: Session | null) => void) {
  const c = await sb();
  const { data } = await c.auth.getSession();
  cb(data.session);
  const { data: sub } = c.auth.onAuthStateChange((_e, s) => cb(s));
  return () => sub.subscription.unsubscribe();
}

/** 이메일로 로그인 링크 + 6자리 코드 보내기 (처음이면 자동 가입) */
export async function sendLogin(email: string) {
  const c = await sb();
  const redirect = window.location.href.split("#")[0];
  const { error } = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect, shouldCreateUser: true } });
  return error?.message ?? null;
}

/** 메일로 받은 6자리 코드로 로그인 (앱 안 브라우저에서 링크가 안 열릴 때) */
export async function verifyCode(email: string, token: string) {
  const c = await sb();
  const { error } = await c.auth.verifyOtp({ email, token, type: "email" });
  return error?.message ?? null;
}

export async function signOut() {
  const c = await sb();
  await c.auth.signOut();
}

/** 탈퇴: 계정·프로필 삭제 */
export async function deleteAccount() {
  const c = await sb();
  const { error } = await c.rpc("delete_me");
  if (!error) await c.auth.signOut();
  return error?.message ?? null;
}

export async function loadProfile(uid: string): Promise<Profile | null> {
  const c = await sb();
  const { data, error } = await c.from("profiles").select("nickname, country, interests, look, stamps, foods").eq("id", uid).maybeSingle();
  if (error) return null;
  if (!data) {
    await c.from("profiles").insert({ id: uid });
    return { nickname: "", country: "", interests: [], look: null, stamps: [], foods: [] };
  }
  return {
    nickname: data.nickname ?? "",
    country: data.country ?? "",
    interests: data.interests ?? [],
    look: (data.look as AvatarLook | null) ?? null,
    stamps: data.stamps ?? [],
    foods: data.foods ?? [],
  };
}

export async function saveProfile(uid: string, patch: Partial<Profile>) {
  const c = await sb();
  const { error } = await c.from("profiles").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", uid);
  return error?.message ?? null;
}

/** 나라 코드 → 국기 이모지 */
export function flag(cc: string) {
  if (!/^[A-Z]{2}$/.test(cc)) return "";
  return String.fromCodePoint(...[...cc].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}

/** 자주 오는 나라 (그 외는 '기타') */
export const COUNTRIES = ["KR", "US", "JP", "CN", "TW", "HK", "TH", "VN", "PH", "SG", "MY", "ID", "IN", "GB", "FR", "DE", "ES", "IT", "CA", "AU", "MX", "BR"];

/**
 * 내 정보로 아바타 추천: 관심사에 맞는 옷·소품, 이름은 닉네임.
 * 사람이 고른 피부·머리는 그대로 둠.
 */
export function suggestLook(base: AvatarLook, p: Pick<Profile, "nickname" | "country" | "interests">): AvatarLook {
  const has = (k: string) => p.interests.includes(k);
  const next: AvatarLook = { ...base, name: p.nickname || base.name, flag: p.country || undefined };
  if (has("culture")) {
    next.outfit = "hanbok";
    next.hat = base.hat === "none" ? "flower" : base.hat;
  } else if (has("outdoor") || has("nature")) {
    next.outfit = "hoodie";
    next.hat = "cap";
  } else if (has("show")) {
    next.outfit = "tee";
    next.hat = "bunny";
  } else if (has("shop")) {
    next.outfit = "dress";
  }
  if (has("outdoor")) next.acc = "backpack";
  else if (has("culture") || has("show")) next.acc = "camera";
  else if (has("fun")) next.acc = "balloon";
  else if (has("food")) next.acc = "flag";
  if (has("nature") && next.pet === "none") next.pet = "dog";
  return next;
}
