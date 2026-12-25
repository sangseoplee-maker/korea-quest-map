import type { L10n } from "./i18n";

/** 내 아바타 꾸미기 설정 (이 기기 localStorage에만 저장) */
export interface AvatarLook {
  name: string;
  /** 고른 얼굴(FACES의 id). 예전에 저장한 것엔 없음 → faceOf가 어울리는 얼굴로 */
  face?: string;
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
}

/** 걸어보기·프로필의 진짜 사람 얼굴 (scripts/street/faces.py와 같은 id). 특정 인물이 아니라 새로 지은 얼굴.
 *  hair·hairColor·skin은 그 얼굴을 골랐을 때의 기본 차림 */
export interface FaceInfo {
  id: string;
  sex: "m" | "f";
  group: "k" | "w" | "b";
  skin: number;
  hair: Hair;
  hairColor: number;
}

export const SKINS = ["#ffe3cc", "#f6caa5", "#e2a97f", "#bd7d57", "#8a5538"];
export const HAIR_COLORS = ["#2b1d16", "#6b4226", "#c98a3d", "#f2d16b", "#ff8fb1", "#4d96ff", "#9b6bd6", "#eeeeee"];
/** 진짜 사람 모습의 머리색 (HAIR_COLORS의 앞 네 색은 자연스러운 검정·갈색·밝은 갈색·금발로) */
export const REAL_HAIR = ["#1e1815", "#38271d", "#664c36", "#b29a72", ...HAIR_COLORS.slice(4)];
export const OUTFIT_COLORS = ["#ff5a5f", "#ffb627", "#4d96ff", "#4cc76a", "#a77bf3", "#ff8fab", "#ffffff", "#2f3542"];

export const HAIRS = ["short", "spiky", "bob", "long", "pony", "bun", "part", "curl", "buzz", "wave", "curly"] as const;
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
  spiky: l("올린 머리", "Swept up", "背头", "アップバング"),
  bob: l("단발", "Bob", "波波头", "ボブ"),
  long: l("긴 머리", "Long", "长发", "ロング"),
  pony: l("포니테일", "Ponytail", "马尾", "ポニーテール"),
  bun: l("똥머리", "Bun", "丸子头", "お団子"),
  part: l("가르마펌", "Center part", "中分", "センターパート"),
  curl: l("짧은 곱슬", "Short curls", "短卷发", "ショートカール"),
  buzz: l("아주 짧은 머리", "Buzz cut", "寸头", "ボウズ"),
  wave: l("긴 웨이브", "Long waves", "长卷发", "ロングウェーブ"),
  curly: l("풍성한 곱슬", "Big curls", "蓬松卷发", "ボリュームカール"),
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
};

const F = (id: string, skin: number, hair: Hair, hairColor: number): FaceInfo => ({ id, sex: id[1] as "m" | "f", group: id[0] as "k" | "w" | "b", skin, hair, hairColor });
export const FACES: FaceInfo[] = [
  F("km1", 0, "part", 0), F("kf1", 0, "long", 0), F("km2", 1, "short", 0), F("kf2", 0, "bob", 0), F("km3", 0, "part", 1), F("kf3", 1, "pony", 1),
  F("wm1", 0, "short", 2), F("wf1", 0, "wave", 3), F("wm2", 1, "spiky", 1), F("wf2", 1, "bun", 1),
  F("bm1", 3, "curl", 0), F("bf1", 3, "curly", 0), F("bm2", 4, "buzz", 0), F("bf2", 4, "bun", 0),
];
/** 남녀마다 있는 머리 모양 */
export const HAIRS_OF: Record<"m" | "f", Hair[]> = { m: ["part", "short", "spiky", "curl", "buzz"], f: ["long", "wave", "bob", "pony", "bun", "short", "curly"] };
export const faceById = (id?: string) => FACES.find((f) => f.id === id);
/** 고른 얼굴. 얼굴을 고르기 전에 저장한 꾸미기는 머리 모양·살색으로 어울리는 얼굴을 정함 */
export function faceOf(l: AvatarLook | null | undefined): FaceInfo {
  const f = faceById(l?.face);
  if (f) return f;
  const male = !l || ((l.hair === "short" || l.hair === "spiky") && l.outfit !== "dress"), dark = (l?.skin ?? 0) >= 3;
  return faceById((dark ? "b" : "k") + (male ? "m" : "f") + "1")!;
}
export const hairFor = (f: FaceInfo, h?: Hair): Hair => (h && HAIRS_OF[f.sex].includes(h) ? h : f.hair);

/** 얼굴을 고르면 그 얼굴의 살색·머리로 (옷·모자·소품은 그대로) */
export const wearFace = (l: AvatarLook, f: FaceInfo): AvatarLook => ({ ...l, face: f.id, skin: f.skin, hair: f.hair, hairColor: f.hairColor, outfit: f.sex === "m" && l.outfit === "dress" ? "tee" : l.outfit });

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

export function randomLook(name = ""): AvatarLook {
  const f = pick(FACES);
  return {
    name,
    face: f.id,
    skin: f.skin,
    hair: pick(HAIRS_OF[f.sex]),
    hairColor: Math.random() < 0.7 ? f.hairColor : Math.floor(Math.random() * HAIR_COLORS.length),
    eyes: pick(EYES),
    outfit: pick(OUTFITS.filter((o) => f.sex === "f" || o !== "dress")),
    outfitColor: Math.floor(Math.random() * OUTFIT_COLORS.length),
    hat: pick(HATS),
    acc: pick(ACCS),
    pet: pick(PETS),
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
