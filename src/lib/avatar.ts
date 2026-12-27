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
  /** 사진에서 옮긴 사람: 기본 머리는 사진 속 머리 그대로 (public/street/me/own-<id>.*) */
  own?: boolean;
  /** 사진 속 옷 [종류, 색] */
  wear: [Outfit, number];
  /** 사진 속 바지 색 (사진 옷을 입었을 때만) */
  pants?: string;
}

export const SKINS = ["#ffe3cc", "#f6caa5", "#e2a97f", "#bd7d57", "#8a5538"];
export const HAIR_COLORS = ["#2b1d16", "#6b4226", "#c98a3d", "#f2d16b", "#ff8fb1", "#4d96ff", "#9b6bd6", "#eeeeee"];
/** 진짜 사람 모습의 머리색 (HAIR_COLORS의 앞 네 색은 자연스러운 검정·갈색·밝은 갈색·금발로) */
export const REAL_HAIR = ["#1e1815", "#38271d", "#664c36", "#b29a72", ...HAIR_COLORS.slice(4)];
export const OUTFIT_COLORS = ["#ff5a5f", "#ffb627", "#4d96ff", "#4cc76a", "#a77bf3", "#ff8fab", "#ffffff", "#2f3542", "#d9cdbb", "#2c323f", "#565b4d", "#c6b8a3", "#9f5a4a", "#9ea1a6", "#6f95c4", "#e3dccd", "#3a3c41"];

export const HAIRS = ["short", "spiky", "bob", "long", "pony", "bun", "part", "curl", "buzz", "wave", "curly", "side", "swept", "fade", "sweep", "mid", "coils", "bangs", "lob", "tail", "curtain", "parted", "crop"] as const;
export const EYES = ["dot", "sparkle", "happy", "wink"] as const;
export const OUTFITS = ["knit", "cardigan", "overshirt", "shirt", "sweat", "rib", "blazer", "turtle", "sweater", "tee", "hoodie", "hanbok", "dress", "suit"] as const;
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
  side: l("옆가르마", "Side part", "侧分", "サイドパート"),
  swept: l("쓸어 올린 머리", "Swept back", "后梳短发", "かき上げ"),
  fade: l("페이드컷", "Fade", "渐变短发", "フェード"),
  sweep: l("넘긴 긴 머리", "Long, tucked back", "长发别耳后", "耳かけロング"),
  mid: l("중간 웨이브", "Mid waves", "中长波浪", "ミディアムウェーブ"),
  coils: l("굵은 곱슬", "Coils", "螺旋卷发", "スパイラルカール"),
  bangs: l("앞머리 있는 긴 머리", "Long with bangs", "长发配刘海", "前髪ありロング"),
  lob: l("어깨 단발", "Shoulder-length bob", "齐肩短发", "肩上ボブ"),
  tail: l("높은 포니테일", "High ponytail", "高马尾", "高めポニーテール"),
  curtain: l("커튼 앞머리", "Curtain bangs", "帘式刘海", "カーテンバング"),
  parted: l("넘긴 가르마", "Neat side part", "利落侧分", "すっきり七三"),
  crop: l("앞머리 내린 짧은 머리", "Short with bangs", "短发配刘海", "前髪ありショート"),
  dot: l("동글", "Round", "圆眼", "まる目"),
  sparkle: l("반짝", "Sparkly", "闪亮", "キラキラ"),
  happy: l("웃음", "Smile", "笑眼", "にっこり"),
  wink: l("윙크", "Wink", "眨眼", "ウインク"),
  knit: l("꽈배기 니트", "Cable knit", "麻花毛衣", "ケーブルニット"),
  cardigan: l("카디건", "Cardigan", "开衫", "カーディガン"),
  overshirt: l("셔츠 재킷", "Overshirt", "衬衫外套", "シャツジャケット"),
  sweat: l("맨투맨", "Sweatshirt", "卫衣", "スウェット"),
  blazer: l("블레이저", "Blazer", "休闲西装", "ジャケット"),
  turtle: l("재킷+목폴라", "Blazer & turtleneck", "西装+高领", "ジャケット+タートル"),
  shirt: l("리넨 셔츠", "Linen shirt", "亚麻衬衫", "リネンシャツ"),
  sweater: l("셔츠+스웨터", "Sweater & collar", "衬衫+毛衣", "シャツ+セーター"),
  rib: l("골지 티", "Ribbed tee", "罗纹T恤", "リブT"),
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
  hair: "side",
  hairColor: 0,
  eyes: "sparkle",
  outfit: "cardigan",
  outfitColor: 9,
  hat: "none",
  acc: "camera",
  pet: "none",
};

const F = (id: string, skin: number, hair: Hair, hairColor: number, outfit: Outfit, color: number, pants?: string): FaceInfo => ({ id, sex: id[1] as "m" | "f", group: id[0] as "k" | "w" | "b", skin, hair, hairColor, own: true, wear: [outfit, color], pants });
export const FACES: FaceInfo[] = [
  F("kf4", 0, "sweep", 1, "knit", 8), F("km4", 1, "side", 0, "cardigan", 9), F("wm3", 1, "swept", 2, "overshirt", 10),
  F("wf3", 0, "mid", 3, "shirt", 11), F("bf3", 3, "coils", 0, "rib", 12), F("bm3", 3, "fade", 0, "sweat", 13),
  F("kf5", 0, "bangs", 1, "cardigan", 15, "#c9b797"), F("km5", 1, "curtain", 0, "sweater", 9, "#8b8d92"), F("kf6", 0, "lob", 0, "turtle", 16, "#26272b"),
  F("km6", 1, "parted", 0, "overshirt", 10, "#3b3d42"), F("kf7", 0, "tail", 0, "overshirt", 14, "#8ea6c0"), F("km7", 1, "crop", 0, "sweat", 13, "#4a6486"),
];
/** 남녀마다 있는 머리 모양 */
export const HAIRS_OF: Record<"m" | "f", Hair[]> = { m: ["side", "swept", "fade", "part", "short", "spiky", "curl", "buzz"], f: ["sweep", "mid", "coils", "long", "wave", "bob", "pony", "bun", "short", "curly"] };
export const faceById = (id?: string) => FACES.find((f) => f.id === id);
/** 고른 얼굴. 예전 얼굴(km1 등)은 같은 남녀·피부의 새 얼굴로, 얼굴을 고르기 전에 저장한 꾸미기는 머리 모양·살색으로 정함 */
export function faceOf(l: AvatarLook | null | undefined): FaceInfo {
  const f = faceById(l?.face);
  if (f) return f;
  const male = !l || ((l.hair === "short" || l.hair === "spiky") && l.outfit !== "dress"), dark = (l?.skin ?? 0) >= 3;
  const k = /^[kwb][mf]\d/.test(l?.face ?? "") ? l!.face!.slice(0, 2) : (dark ? "b" : "k") + (male ? "m" : "f");
  return FACES.find((x) => x.id.startsWith(k)) ?? FACES[1];
}
/** 그 얼굴이 고를 수 있는 머리: 사진 속 머리 먼저 */
export const hairsFor = (f: FaceInfo): Hair[] => [f.hair, ...HAIRS_OF[f.sex].filter((h) => h !== f.hair)];
export const hairFor = (f: FaceInfo, h?: Hair): Hair => (h && HAIRS_OF[f.sex].includes(h) ? h : f.hair);

/** 예전 기본 옷 그대로 (손대지 않은 것으로 봄) */
const plain = (l: Partial<AvatarLook>) => l.outfit === "hoodie" && !l.outfitColor;
/** 얼굴을 고르면 그 얼굴의 살색·머리로. 옷을 따로 고르지 않았으면 옷도 사진대로 (모자·소품은 그대로) */
export const wearFace = (l: AvatarLook, f: FaceInfo): AvatarLook => {
  const w = faceOf(l).wear, own = (l.outfit === w[0] && l.outfitColor === w[1]) || (l.outfit === DEFAULT_LOOK.outfit && l.outfitColor === DEFAULT_LOOK.outfitColor) || plain(l);
  const [outfit, outfitColor] = own ? f.wear : [f.sex === "m" && l.outfit === "dress" ? "tee" : l.outfit, l.outfitColor];
  return { ...l, face: f.id, skin: f.skin, hair: f.hair, hairColor: f.hairColor, outfit, outfitColor };
};

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

export function randomLook(name = ""): AvatarLook {
  const f = pick(FACES);
  return {
    name,
    face: f.id,
    skin: f.skin,
    hair: pick(hairsFor(f)),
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
    if (!v) return null;
    const l = JSON.parse(v) as Partial<AvatarLook>;
    // 얼굴 고르기 전에 이름만 정하고 겉모습은 기본 그대로 두었던 사람 → 새 기본 모습으로
    if (!l.face && plain(l) && l.hair === "short") {
      l.hair = DEFAULT_LOOK.hair;
      l.outfit = DEFAULT_LOOK.outfit;
      l.outfitColor = DEFAULT_LOOK.outfitColor;
    }
    return { ...DEFAULT_LOOK, ...l };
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
