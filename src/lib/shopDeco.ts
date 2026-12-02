/** 가맹점 "내 가게 꾸미기" 설정 (merchants.deco) */
export interface ShopDeco {
  style: ShopStyle;
  wall: number;
  roof: number;
  awning: number; // -1 = 없음
  sign: string; // 간판 글자 (최대 10자)
  signColor: number;
  props: ShopProp[];
  mascot: "none" | "staff" | "cat" | "dog";
  staffColor: number;
}

export const SHOP_STYLES = ["shop", "cafe", "hanok", "stall", "tower"] as const;
export type ShopStyle = (typeof SHOP_STYLES)[number];
export const SHOP_PROPS = ["plants", "board", "balloon", "lights", "flag", "bench"] as const;
export type ShopProp = (typeof SHOP_PROPS)[number];

export const DECO_COLORS = ["#ff5a5f", "#ffb627", "#ffe14d", "#4cc76a", "#3ecfc4", "#4d96ff", "#a77bf3", "#ff8fab", "#fff4e0", "#8d6e63", "#2f3542", "#ffffff"];

export const SHOP_STYLE_LABEL: Record<ShopStyle, string> = {
  shop: "🏪 작은 가게",
  cafe: "☕ 테라스 카페",
  hanok: "@palace 한옥",
  stall: "⛺ 포장마차",
  tower: "🏬 2층 매장",
};
export const SHOP_PROP_LABEL: Record<ShopProp, string> = {
  plants: "🪴 화분",
  board: "🪧 입간판",
  balloon: "🎈 풍선",
  lights: "💡 전구 조명",
  flag: "🚩 깃발",
  bench: "🪑 벤치",
};
export const MASCOT_LABEL: Record<ShopDeco["mascot"], string> = {
  none: "없음",
  staff: "🧑‍🍳 직원 아바타",
  cat: "🐱 가게 고양이",
  dog: "🐶 가게 강아지",
};

export const DEFAULT_DECO: ShopDeco = {
  style: "shop",
  wall: 8,
  roof: 0,
  awning: 0,
  sign: "",
  signColor: 0,
  props: ["plants", "board"],
  mascot: "staff",
  staffColor: 5,
};

/** 업종에 어울리는 처음 모습 */
export function decoFor(category: string, name: string): ShopDeco {
  const d: ShopDeco = { ...DEFAULT_DECO, sign: name.slice(0, 10) };
  if (category === "cafe") return { ...d, style: "cafe", wall: 9, roof: 10, awning: 4, props: ["plants", "board", "lights"] };
  if (category === "restaurant") return { ...d, style: "shop", wall: 8, roof: 0, awning: 0, props: ["board", "lights"] };
  if (category === "market") return { ...d, style: "stall", roof: 1, awning: 1, props: ["lights", "flag"] };
  if (category === "beauty") return { ...d, style: "shop", wall: 11, roof: 7, awning: 7, props: ["balloon", "board"] };
  if (category === "mall" || category === "dutyfree" || category === "supermarket") return { ...d, style: "tower", wall: 11, roof: 5, awning: 5, props: ["flag", "balloon"] };
  if (category === "experience") return { ...d, style: "hanok", props: ["plants", "lights"] };
  if (category === "pharmacy" || category === "hospital") return { ...d, style: "shop", wall: 11, roof: 3, awning: -1, props: [], mascot: "none" };
  return d;
}

export function cleanDeco(d: Partial<ShopDeco> | null | undefined): ShopDeco | null {
  if (!d || !SHOP_STYLES.includes(d.style as ShopStyle)) return null;
  return { ...DEFAULT_DECO, ...d, sign: (d.sign ?? "").slice(0, 10), props: (d.props ?? []).filter((p) => SHOP_PROPS.includes(p)) };
}
