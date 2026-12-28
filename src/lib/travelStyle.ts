"use client";
// 내 여행 스타일 (내 정보 탭): 여행 유형 하나 + 부캐 둘까지, 매운맛·걸음 수·누구랑·한 줄 소개.
// 이 기기(localStorage kqm-style)에 두고, 로그인하면 profiles.prefs.travel에도 (QuestMap이 맞춤). 예전 화면에서 고른 것도 이어받음
import { useSyncExternalStore } from "react";
import type { TravelPrefs } from "./account";

export const STYLE_TYPES = ["go", "slow", "serendip", "excel", "eat", "photo", "shop", "night", "local", "alley", "healing", "culture"] as const;
export type StyleType = (typeof STYLE_TYPES)[number];
export const STYLE_WITH = ["solo", "friends", "couple", "family", "pet"] as const;
export type StyleWith = (typeof STYLE_WITH)[number];
export interface TravelStyle {
  type?: StyleType;
  sub?: StyleType[]; // 부캐 (둘까지)
  spicy?: number; // 0~4
  steps?: number; // 0~3
  with?: StyleWith;
  bio?: string; // 40자까지
}
export const MAX_SUB = 2, MAX_BIO = 40;
const KEY = "kqm-style";

/** 아는 값만 남김. 고른 것이 하나도 없으면 null */
export function cleanStyle(x: unknown): TravelStyle | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>, isType = (v: unknown): v is StyleType => STYLE_TYPES.includes(v as StyleType);
  const int = (v: unknown, max: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max ? (v as number) : undefined);
  const out: TravelStyle = {};
  if (isType(o.type)) out.type = o.type;
  const sub = Array.isArray(o.sub) ? [...new Set(o.sub.filter(isType))].filter((t) => t !== out.type).slice(0, MAX_SUB) : [];
  if (sub.length) out.sub = sub;
  const spicy = int(o.spicy, 4), steps = int(o.steps, 3);
  if (spicy !== undefined) out.spicy = spicy;
  if (steps !== undefined) out.steps = steps;
  if (STYLE_WITH.includes(o.with as StyleWith)) out.with = o.with as StyleWith;
  if (typeof o.bio === "string" && o.bio.trim()) out.bio = o.bio.slice(0, MAX_BIO);
  return Object.keys(out).length ? out : null;
}

/** 예전 화면(내 정보 › 내 프로필)에서 이 기기에 저장해 둔 것 */
function fromOld(): TravelStyle | null {
  const me = (JSON.parse(localStorage.getItem("kqm-proto-v2") || "null") as { me?: Record<string, unknown> } | null)?.me;
  if (!me) return null;
  const who: Record<string, StyleWith> = { 혼자: "solo", 친구: "friends", 연인: "couple", 가족: "family", 반려동물: "pet" };
  return cleanStyle({ ...me, with: who[String(me.with)] });
}
/** 가입 때 고른 취향 (천천히·알차게, 누구랑) */
export const styleFromSignup = (p: TravelPrefs): TravelStyle | null => cleanStyle({ type: p.style && { relaxed: "slow", packed: "go" }[p.style], with: p.with });

let cur: TravelStyle | null = null, read = false;
const subs = new Set<() => void>();
export function loadStyle(): TravelStyle | null {
  if (!read) {
    read = true;
    try {
      const raw = localStorage.getItem(KEY);
      cur = raw ? cleanStyle(JSON.parse(raw)) : fromOld();
    } catch {}
  }
  return cur;
}
export function saveStyle(s: TravelStyle | null) {
  read = true;
  cur = cleanStyle(s);
  try {
    localStorage.setItem(KEY, JSON.stringify(cur ?? {})); // 다 지워도 예전 화면 것이 되살아나지 않게 빈 값을 남김
  } catch {}
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
export const useStyle = () => useSyncExternalStore(subscribe, loadStyle, () => null);
