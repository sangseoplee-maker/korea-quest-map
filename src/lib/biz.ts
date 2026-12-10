import { sb } from "./account";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabaseConfig";
import { AREAS } from "./areas";
import type { ShopDeco } from "./shopDeco";

/** 가맹점 업종. 병원·약국은 위치만 표시하고 쿠폰·광고는 못 올림 */
export const BIZ_CATS = [
  "restaurant", "cafe", "bar", "beauty", "salon", "shop", "market", "supermarket", "mall", "dutyfree",
  "lodging", "experience", "photo", "rental", "pharmacy", "hospital", "other",
] as const;
export type BizCat = (typeof BIZ_CATS)[number];
export const NO_ADS: BizCat[] = ["pharmacy", "hospital"];

export const BIZ_CAT_LABEL: Record<BizCat, string> = {
  restaurant: "🍽️ 식당 (한식·분식·고기 등)",
  cafe: "☕ 카페·디저트·베이커리",
  bar: "🍺 주점·바·포차",
  beauty: "💄 뷰티·화장품 (올리브영 등)",
  salon: "💇 미용실·네일·피부·스파",
  shop: "🛍️ 상점·편집숍",
  market: "🏮 재래시장 점포",
  supermarket: "🛒 수퍼마켓·마트·편의점",
  mall: "🏬 백화점·쇼핑몰",
  dutyfree: "🛂 면세점",
  lodging: "🏨 숙소",
  experience: "🎨 체험·클래스·공방",
  photo: "📸 사진관·포토부스",
  rental: "👘 한복·교복 대여",
  pharmacy: "💊 약국 (위치만 표시)",
  hospital: "🏥 병원 (위치만 표시)",
  other: "📍 기타",
};
export const BIZ_ICON: Record<BizCat, string> = {
  beauty: "💄", salon: "💇", restaurant: "🍽️", cafe: "☕", bar: "🍺", photo: "📸", rental: "👘", shop: "🛍️", market: "🏮", supermarket: "🛒", mall: "🏬", dutyfree: "🛂",
  lodging: "🏨", experience: "🎨", pharmacy: "💊", hospital: "🏥", other: "📍",
};

export type Txt = Partial<Record<"ko" | "en" | "zh" | "ja", string>>;

export interface Merchant {
  id: string;
  owner?: string;
  biz_no: string;
  biz_name: string;
  category: BizCat;
  name: Txt;
  description: Txt;
  address: string | null;
  phone: string | null;
  lat: number;
  lon: number;
  area: string | null;
  biz_check: { state: string; b_stt?: string; tax_type?: string; note?: string } | null;
  status: "pending" | "approved" | "rejected" | "suspended";
  reject_reason: string | null;
  created_at: string;
  deco?: ShopDeco | null;
  loc_info?: LocInfo | null;
  loc_req?: { lat: number; lon: number; area: string | null; info?: LocInfo | null; at: string } | null;
  loc_checked_at?: string | null;
}

/** 핀을 찍은 근거 (심사 때 관리자가 봄) */
export interface LocInfo {
  src: "pin" | "gps" | "link" | "addr";
  gps_acc?: number; // GPS 정확도 (m)
  in_building?: boolean; // 우리 지도 건물 윤곽 안인지
  geo_dist?: number; // 주소 검색 결과와 떨어진 거리 (m)
}

export interface Coupon {
  id: number;
  merchant_id: string;
  title: Txt;
  body: Txt;
  valid_from: string;
  valid_to: string;
  want_push: boolean;
  status: "pending" | "approved" | "rejected" | "ended";
  reject_reason: string | null;
  created_at: string;
  radius_m?: number;
  views?: number;
  opens?: number;
  quantity?: number; // 지도에 뿌린 장수 (0 = 안 뿌림)
  drop_radius?: number; // 뿌린 범위 (m)
  claimed?: number; // 주워 간 수
  used?: number; // 가게에서 사용한 수
}

/** 좌표가 들어가는 지도 지역 */
export function areaOf(lat: number, lon: number) {
  return AREAS.find((a) => lat >= a.bbox[0] && lat <= a.bbox[2] && lon >= a.bbox[1] && lon <= a.bbox[3])?.id ?? null;
}

/** 구글·카카오·네이버 지도 링크나 "37.5, 126.9" 에서 좌표 꺼내기 */
export function parseLatLon(s: string): [number, number] | null {
  const m = s.match(/(3[3-9]\.\d+)[,\s/]+(12[4-9]\.\d+)/) || s.match(/@(3[3-9]\.\d+),(12[4-9]\.\d+)/);
  if (m) return [parseFloat(m[1]), parseFloat(m[2])];
  const r = s.match(/(12[4-9]\.\d+)[,\s]+(3[3-9]\.\d+)/); // 경도,위도 순서 (네이버)
  return r ? [parseFloat(r[2]), parseFloat(r[1])] : null;
}

export function validBizNo(n: string) {
  const d = n.replace(/\D/g, "");
  if (d.length !== 10) return false;
  // 사업자등록번호 체크섬
  const w = [1, 3, 7, 1, 3, 7, 1, 3, 5];
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += +d[i] * w[i];
  sum += Math.floor((+d[8] * 5) / 10);
  return (10 - (sum % 10)) % 10 === +d[9];
}

export async function myMerchants(): Promise<Merchant[]> {
  const c = await sb();
  const { data } = await c.from("merchants").select("*").order("created_at", { ascending: false });
  return (data as Merchant[]) ?? [];
}

export async function saveMerchant(m: Partial<Merchant>) {
  const c = await sb();
  const row = { ...m };
  delete row.status;
  delete row.biz_check;
  delete row.reject_reason;
  delete row.created_at;
  const q = m.id ? c.from("merchants").update(row).eq("id", m.id).select().single() : c.from("merchants").insert(row).select().single();
  const { data, error } = await q;
  if (error) return { error: error.message };
  void bizCheck((data as Merchant).id);
  return { data: data as Merchant };
}

/** 국세청 사업자 상태 확인 (서버에서) */
export async function bizCheck(id: string) {
  const c = await sb();
  const { data } = await c.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return null;
  const r = await fetch(`${SUPABASE_URL}/functions/v1/biz-check`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ merchant_id: id }),
  }).catch(() => null);
  return r?.ok ? r.json() : null;
}

export async function couponsOf(merchantId: string): Promise<Coupon[]> {
  const c = await sb();
  const { data } = await c.from("coupons").select("*").eq("merchant_id", merchantId).order("created_at", { ascending: false });
  return (data as Coupon[]) ?? [];
}

export async function saveCoupon(cp: Partial<Coupon>) {
  const c = await sb();
  const { error } = await c.from("coupons").insert(cp);
  return error?.message ?? null;
}

export async function deleteCoupon(id: number) {
  const c = await sb();
  await c.from("coupons").delete().eq("id", id);
}

// ───────── 지도용 (누구나)

export interface PublicMerchant {
  id: string;
  category: BizCat;
  name: Txt;
  description: Txt;
  address: string | null;
  phone: string | null;
  lat: number;
  lon: number;
  area: string | null;
  ads_ok: boolean;
  deco?: ShopDeco | null;
}

export async function publicMerchants(area: string): Promise<{ list: PublicMerchant[]; coupons: Coupon[] }> {
  try {
    const h = { apikey: SUPABASE_KEY };
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/shops_v2`, {
      method: "POST",
      headers: { ...h, "Content-Type": "application/json" },
      body: JSON.stringify({ p_area: area }),
    });
    const list = r.ok ? ((await r.json()) as PublicMerchant[]) : [];
    const ids = list.filter((m) => m.ads_ok).map((m) => m.id);
    let coupons: Coupon[] = [];
    if (ids.length) {
      const c = await fetch(`${SUPABASE_URL}/rest/v1/coupons?select=id,merchant_id,title,body,valid_from,valid_to&merchant_id=in.(${ids.join(",")})`, { headers: h });
      coupons = c.ok ? ((await c.json()) as Coupon[]) : [];
    }
    return { list, coupons };
  } catch {
    return { list: [], coupons: [] };
  }
}

// ───────── 사장님: 내 주변 사람 수 (익명, 약 500m 칸, 3명 미만은 -1)

export interface CrowdCell {
  lat: number;
  lon: number;
  sharing: number; // 아바타 공유 중인 여행자
  reachable: number; // 광고 알림을 받을 수 있는 사람
}

export async function crowd(merchantId: string): Promise<CrowdCell[]> {
  const c = await sb();
  const { data } = await c.rpc("merchant_crowd", { p_merchant: merchantId });
  return (data as CrowdCell[]) ?? [];
}

export async function reachEstimate(merchantId: string, radius: number): Promise<number> {
  const c = await sb();
  const { data } = await c.rpc("reach_estimate", { p_merchant: merchantId, p_radius: radius });
  return (data as number) ?? 0;
}

/** 내 가게 꾸미기 저장 (바로 지도에 반영, 심사 없음) */
export async function saveDeco(id: string, deco: ShopDeco) {
  const c = await sb();
  const { error } = await c.from("merchants").update({ deco }).eq("id", id);
  return error?.message ?? null;
}
