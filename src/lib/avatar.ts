import type { L10n } from "./i18n";
import { CHARS } from "./charas";

/** 내 아바타 꾸미기 설정 (이 기기 localStorage에만 저장) */
export interface AvatarLook {
  name: string;
  skin: number;
  hair: Hair;
  hairColor: number;
  eyes: Eyes;
  outfit: Outfit;
  outfitColor: number;
  hat: Hat;
  acc: Acc;
  pet: Pet;
  flag?: string; // 나라 코드 (회원 정보에서) — 이름표에 국기로
  char?: string; // 고른 캐릭터 (src/lib/charas.ts의 id). 없으면 이름 등으로 정해짐
}

export const SKINS = ["#ffe3cc", "#f6caa5", "#e2a97f", "#bd7d57", "#8a5538"];
export const HAIR_COLORS = ["#2b1d16", "#6b4226", "#c98a3d", "#f2d16b", "#ff8fb1", "#4d96ff", "#9b6bd6", "#eeeeee"];
export const OUTFIT_COLORS = ["#ff5a5f", "#ffb627", "#4d96ff", "#4cc76a", "#a77bf3", "#ff8fab", "#ffffff", "#2f3542"];

export const HAIRS = ["short", "spiky", "bob", "long", "pony", "bun"] as const;
export const EYES = ["dot", "sparkle", "happy", "wink"] as const;
export const OUTFITS = ["tee", "hoodie", "hanbok", "dress", "suit"] as const;
export const HATS = ["none", "cap", "beanie", "gat", "flower", "bunny", "crown"] as const;
export const ACCS = ["none", "glasses", "camera", "backpack", "balloon", "flag"] as const;
export const PETS = ["none", "cat", "dog", "bird"] as const;
export type Hair = (typeof HAIRS)[number];
export type Eyes = (typeof EYES)[number];
export type Outfit = (typeof OUTFITS)[number];
export type Hat = (typeof HATS)[number];
export type Acc = (typeof ACCS)[number];
export type Pet = (typeof PETS)[number];

const l = (ko: string, en: string, zh: string, ja: string): L10n => ({ ko, en, zh, ja });

export const OPTION_LABEL: Record<string, L10n> = {
  short: l("짧은 머리", "Short", "短发", "ショート"),
  spiky: l("삐죽 머리", "Spiky", "刺猬头", "ツンツン"),
  bob: l("단발", "Bob", "波波头", "ボブ"),
  long: l("긴 머리", "Long", "长发", "ロング"),
  pony: l("포니테일", "Ponytail", "马尾", "ポニーテール"),
  bun: l("똥머리", "Bun", "丸子头", "お団子"),
  dot: l("동글", "Round", "圆眼", "まる目"),
  sparkle: l("반짝", "Sparkly", "闪亮", "キラキラ"),
  happy: l("웃음", "Smile", "笑眼", "にっこり"),
  wink: l("윙크", "Wink", "眨眼", "ウインク"),
  tee: l("티셔츠", "T-shirt", "T恤", "Tシャツ"),
  hoodie: l("후드티", "Hoodie", "卫衣", "パーカー"),
  hanbok: l("한복", "Hanbok", "韩服", "韓服"),
  dress: l("원피스", "Dress", "连衣裙", "ワンピース"),
  suit: l("정장", "Suit", "西装", "スーツ"),
  none: l("없음", "None", "无", "なし"),
  cap: l("야구모자", "Cap", "棒球帽", "キャップ"),
  beanie: l("비니", "Beanie", "毛线帽", "ニット帽"),
  gat: l("갓", "Gat (Korean hat)", "笠子帽", "カッ(笠)"),
  flower: l("꽃 화관", "Flower crown", "花环", "花かんむり"),
  bunny: l("토끼 귀", "Bunny ears", "兔耳", "うさ耳"),
  crown: l("왕관", "Crown", "皇冠", "王冠"),
  glasses: l("안경", "Glasses", "眼镜", "メガネ"),
  camera: l("카메라", "Camera", "相机", "カメラ"),
  backpack: l("배낭", "Backpack", "背包", "リュック"),
  balloon: l("풍선", "Balloon", "气球", "風船"),
  flag: l("깃발", "Flag", "小旗", "旗"),
  cat: l("고양이", "Cat", "猫", "ネコ"),
  dog: l("강아지", "Puppy", "小狗", "イヌ"),
  bird: l("까치", "Magpie", "喜鹊", "カササギ"),
};

export const DEFAULT_LOOK: AvatarLook = {
  name: "",
  skin: 1,
  hair: "short",
  hairColor: 0,
  eyes: "sparkle",
  outfit: "hoodie",
  outfitColor: 0,
  hat: "none",
  acc: "camera",
  pet: "none",
  char: "g-rain",
};

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

export function randomLook(name = ""): AvatarLook {
  return {
    name,
    skin: Math.floor(Math.random() * SKINS.length),
    hair: pick(HAIRS),
    hairColor: Math.floor(Math.random() * HAIR_COLORS.length),
    eyes: pick(EYES),
    outfit: pick(OUTFITS),
    outfitColor: Math.floor(Math.random() * OUTFIT_COLORS.length),
    hat: pick(HATS),
    acc: pick(ACCS),
    pet: pick(PETS),
    char: pick(CHARS).id,
  };
}

const KEY = "kqm-avatar";

export function loadLook(): AvatarLook | null {
  try {
    const v = localStorage.getItem(KEY);
    return v ? { ...DEFAULT_LOOK, ...JSON.parse(v) } : null;
  } catch {
    return null;
  }
}

export function saveLook(look: AvatarLook) {
  try {
    localStorage.setItem(KEY, JSON.stringify(look));
  } catch {
    /* 저장 불가 환경 무시 */
  }
}
