import { device } from "./presence";
import type { Txt } from "./biz";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabaseConfig";

/**
 * 지도에 뿌려진 쿠폰 (사장님이 N장을 가게 주변에 뿌리면, 여행자가 가까이 가서 줍는다).
 * 각 쿠폰의 자리는 서버의 drop_pos()와 같은 식으로 계산한다. 서버가 주울 때 다시 확인한다.
 */
export interface DropCoupon {
  coupon_id: number;
  merchant_id: string;
  shop: Txt;
  title: Txt;
  body: Txt;
  lat: number;
  lon: number;
  drop_radius: number;
  quantity: number;
  taken: number[];
  valid_to: string;
}

export interface DropItem {
  id: string; // d-<coupon>-<slot>
  coupon: number;
  slot: number;
  lat: number;
  lon: number;
  shop: Txt;
  title: Txt;
}

export interface MyCoupon {
  id: number;
  coupon_id: number;
  code: string;
  claimed_at: string;
  used_at: string | null;
  title: Txt;
  body: Txt;
  valid_to: string;
  shop: Txt;
  lat: number;
  lon: number;
  area: string | null;
}

/** 서버 drop_pos()와 똑같은 식 */
export function dropPos(coupon: number, slot: number, lat: number, lon: number, r: number) {
  const d = Math.sqrt(((coupon * 71 + slot * 389) % 1000) / 1000) * r * 0.92 + r * 0.08;
  const a = (((coupon * 131 + slot * 977) % 360) * Math.PI) / 180;
  return { lat: lat - (d * Math.cos(a)) / 110540, lon: lon + (d * Math.sin(a)) / 88300 };
}

/** 주울 수 있는 거리 (서버는 120m까지 허용, GPS 오차 여유) */
export const PICK_RANGE = 90;

async function call<T>(fn: string, body: unknown): Promise<{ data: T | null; error: string | null }> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) return { data: null, error: (json && json.message) || "error" };
    return { data: json as T, error: null };
  } catch {
    return { data: null, error: "network" };
  }
}

export async function fetchDrops(area: string): Promise<DropItem[]> {
  const { data } = await call<DropCoupon[]>("coupon_drops", { p_area: area });
  return expandDrops(data);
}

/** 쿠폰 → 지도에 흩어 놓을 상자들 (이미 주운 칸은 빼고) */
export function expandDrops(data: DropCoupon[] | null | undefined): DropItem[] {
  const out: DropItem[] = [];
  for (const c of data ?? []) {
    const taken = new Set(c.taken ?? []);
    for (let s = 0; s < c.quantity; s++) {
      if (taken.has(s)) continue;
      const p = dropPos(c.coupon_id, s, c.lat, c.lon, c.drop_radius);
      out.push({ id: `d-${c.coupon_id}-${s}`, coupon: c.coupon_id, slot: s, lat: p.lat, lon: p.lon, shop: c.shop, title: c.title });
    }
  }
  return out;
}

/** 줍기: 성공하면 쿠폰 코드, 실패하면 이유 (far, already, taken, soldout, gone) */
export async function claimDrop(item: DropItem, lat: number, lon: number) {
  const d = device();
  if (!d) return { code: null, error: "device" };
  const { data, error } = await call<string>("claim_coupon", {
    p_coupon: item.coupon,
    p_slot: item.slot,
    p_device: d.id,
    p_secret: d.secret,
    p_lat: lat,
    p_lon: lon,
  });
  return { code: data, error };
}

export async function myCoupons(): Promise<MyCoupon[]> {
  const d = device();
  if (!d) return [];
  const { data } = await call<MyCoupon[]>("my_coupons", { p_device: d.id, p_secret: d.secret });
  return data ?? [];
}

/** 가게에서 사용하기 (직원에게 화면을 보여준 뒤 누름) */
export async function redeem(claimId: number) {
  const d = device();
  if (!d) return "device";
  const { error } = await call<string>("use_coupon", { p_claim: claimId, p_device: d.id, p_secret: d.secret });
  return error;
}

/** 걸어보기에서 가방에 담아 둔 쿠폰 (이 기기에만): 그 자리 근처에 직접 가면 진짜 쿠폰으로 받음 */
export type KeptDrop = DropItem & { area: string };
const KEEP = "kqm-coupon-bag";
export function loadKept(): KeptDrop[] {
  try {
    const l = JSON.parse(localStorage.getItem(KEEP) ?? "[]");
    return Array.isArray(l) ? l.filter((d) => d && typeof d.id === "string" && typeof d.lat === "number" && d.shop && d.title) : [];
  } catch {
    return [];
  }
}
export function saveKept(l: KeptDrop[]) {
  try {
    localStorage.setItem(KEEP, JSON.stringify(l.slice(0, 40)));
  } catch {}
}
