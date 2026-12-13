import type { L10n } from "./i18n";

/**
 * 지도 위 내 캐릭터 15종 (여자 5, 남자 5, 동물 5).
 * 모두 이 앱에서 새로 만든 캐릭터예요. 특정 작품의 캐릭터를 따라 만들지 않았어요.
 * 분위기만: 부드러운 손그림 애니메이션 느낌, 둥근 얼굴, 따뜻한 색, 소박한 여행 옷차림.
 */

export type CharGroup = "girl" | "boy" | "animal";

export type HairStyle = "braids" | "bob" | "long" | "pony" | "bangbob" | "boyShort" | "topknot" | "boyMessy" | "curly" | "neat";
export type Top = "jeogori" | "raincoat" | "blouse" | "coat" | "stripe" | "shirt" | "durumagi" | "hoodie" | "explorer" | "cardigan";
export type Bottom = "chima" | "skirt" | "pinafore" | "overalls" | "shorts" | "pants" | "longskirt";
export type HatKind = "none" | "straw" | "beret" | "beanie" | "gat" | "cap";
export type Prop = "none" | "backpack" | "basket" | "camera" | "sketch" | "satchel" | "scarf" | "glasses" | "map" | "bundle";
export type AnimalKind = "jindo" | "cat" | "tanuki" | "magpie" | "bear";

/** 얼굴 생김새: 캐릭터마다 눈매·눈썹·입·얼굴형이 달라 한눈에 구별되게 */
export interface FaceStyle {
  eye: "round" | "almond" | "droopy" | "cat" | "narrow" | "smiley"; // 동그란·아몬드·순한 처진·올라간·가늘고 차분한·눈웃음
  eyeSize?: number; // 1 = 보통
  eyeGap?: number; // 눈 사이 (1 = 보통)
  brow: "soft" | "arched" | "straight" | "thick" | "worried";
  mouth: "smile" | "small" | "cat" | "smirk" | "grin" | "tooth" | "open";
  fold?: boolean; // 쌍꺼풀 선
  freckles?: boolean;
  mole?: -1 | 1; // 눈 밑 점 (왼쪽 -1, 오른쪽 1)
  blush?: number; // 볼 홍조 진하기 (보통 0.32)
  hatch?: boolean; // 볼 빗금
  faceW?: number; // 얼굴 가로 (1 = 보통, 작으면 갸름)
  chin?: number; // 턱 (1 = 보통, 작으면 뾰족)
}

export interface PersonSpec {
  kind: "person";
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  eyes?: string; // 눈동자 색
  girl?: boolean; // 속눈썹 길게
  face: FaceStyle;
  top: Top;
  topColor: string;
  top2?: string; // 깃·고름·줄무늬 같은 두 번째 색
  bottom: Bottom;
  bottomColor: string;
  shoes: string;
  hat: HatKind;
  hatColor?: string;
  props: Prop[];
  propColor?: string;
}

export interface AnimalSpec {
  kind: AnimalKind;
  fur: string; // 기본 털
  belly: string; // 배·얼굴 밝은 털
  dark: string; // 귀 끝·무늬
  eye: string; // 눈동자 색
  scarf?: string;
  backpack?: string;
}

export interface CharDef {
  id: string;
  group: CharGroup;
  name: L10n;
  spec: PersonSpec | AnimalSpec;
}

const l = (ko: string, en: string, zh: string, ja: string): L10n => ({ ko, en, zh, ja });

export const CHARS: CharDef[] = [
  // ── 여자 5
  {
    id: "g-hanbok", group: "girl", name: l("다온 · 한복 소녀", "Daon · Hanbok girl", "多温 · 韩服少女", "ダオン・韓服の少女"),
    spec: { kind: "person", face: { eye: "round", eyeSize: 1.12, brow: "soft", mouth: "smile", blush: 0.42, hatch: true, faceW: 1.0, chin: 0.92 }, eyes: "#6b3f2a", girl: true, skin: "#f6d9c2", hair: "#3a2a22", hairStyle: "braids", top: "jeogori", topColor: "#f4e2a8", top2: "#d9485f", bottom: "chima", bottomColor: "#d9485f", shoes: "#f3ece0", hat: "none", props: ["bundle"], propColor: "#5e8fc4" },
  },
  {
    id: "g-rain", group: "girl", name: l("하린 · 우비 여행자", "Harin · Raincoat traveler", "夏琳 · 雨衣旅人", "ハリン・レインコートの旅人"),
    spec: { kind: "person", face: { eye: "round", eyeSize: 1.2, brow: "arched", mouth: "open", blush: 0.36, faceW: 1.04, chin: 0.95 }, eyes: "#8a5a2e", girl: true, skin: "#f7dcc6", hair: "#6b4630", hairStyle: "bob", top: "raincoat", topColor: "#f2c14e", bottom: "shorts", bottomColor: "#4f6d8f", shoes: "#d9604c", hat: "none", props: ["backpack"], propColor: "#7fae6a" },
  },
  {
    id: "g-straw", group: "girl", name: l("보람 · 밀짚모자 소녀", "Boram · Straw hat girl", "宝蓝 · 草帽少女", "ボラム・麦わら帽子の少女"),
    spec: { kind: "person", face: { eye: "droopy", eyeSize: 1.0, brow: "worried", mouth: "cat", mole: 1, blush: 0.3, faceW: 0.97, chin: 0.9 }, eyes: "#4a3328", girl: true, skin: "#f3d4ba", hair: "#2e211b", hairStyle: "long", top: "blouse", topColor: "#fbf6ec", bottom: "pinafore", bottomColor: "#6fa3c9", shoes: "#8a5a3c", hat: "straw", hatColor: "#4f8a7a", props: ["basket"] },
  },
  {
    id: "g-scarf", group: "girl", name: l("서아 · 목도리 소녀", "Seoa · Scarf girl", "瑞雅 · 围巾少女", "ソア・マフラーの少女"),
    spec: { kind: "person", face: { eye: "almond", eyeSize: 0.86, fold: true, brow: "straight", mouth: "small", freckles: true, blush: 0.26, faceW: 0.95, chin: 0.88 }, eyes: "#7a4a2a", girl: true, skin: "#f5d6bd", hair: "#8a5433", hairStyle: "pony", top: "coat", topColor: "#7f9c6a", bottom: "skirt", bottomColor: "#6b5547", shoes: "#4a3a30", hat: "none", props: ["scarf", "camera"], propColor: "#c8473b" },
  },
  {
    id: "g-beret", group: "girl", name: l("유나 · 베레모 화가", "Yuna · Little painter", "柔娜 · 贝雷帽画家", "ユナ・ベレー帽の絵描き"),
    spec: { kind: "person", face: { eye: "cat", eyeSize: 0.94, brow: "arched", mouth: "smirk", blush: 0.28, faceW: 0.96, chin: 0.88 }, eyes: "#3e3a4a", girl: true, skin: "#f8dfcc", hair: "#24242c", hairStyle: "bangbob", top: "stripe", topColor: "#f6f1e6", top2: "#3c5a8a", bottom: "longskirt", bottomColor: "#d9a441", shoes: "#5b3a26", hat: "beret", hatColor: "#9a3b3b", props: ["sketch"] },
  },
  // ── 남자 5
  {
    id: "b-overalls", group: "boy", name: l("도윤 · 멜빵바지 소년", "Doyun · Overalls boy", "道允 · 背带裤少年", "ドユン・オーバーオールの少年"),
    spec: { kind: "person", face: { eye: "round", eyeSize: 1.06, brow: "thick", mouth: "grin", freckles: true, blush: 0.3, faceW: 1.05, chin: 1.0 }, eyes: "#5a3a26", skin: "#eec9a8", hair: "#2b1f19", hairStyle: "boyMessy", top: "shirt", topColor: "#fbf6ec", bottom: "overalls", bottomColor: "#4f6fa0", shoes: "#6b4630", hat: "cap", hatColor: "#d9604c", props: ["map"] },
  },
  {
    id: "b-seonbi", group: "boy", name: l("이안 · 갓 쓴 선비", "Ian · Little scholar", "以安 · 戴笠书生", "イアン・カッの書生"),
    spec: { kind: "person", face: { eye: "narrow", eyeSize: 0.76, eyeGap: 1.04, brow: "straight", mouth: "small", blush: 0.18, faceW: 0.95, chin: 0.94 }, eyes: "#3d2a22", skin: "#f3d4ba", hair: "#1f1a18", hairStyle: "topknot", top: "durumagi", topColor: "#cfe0ea", top2: "#f6f1e6", bottom: "pants", bottomColor: "#f1ead8", shoes: "#2f2a28", hat: "gat", props: ["bundle"], propColor: "#e8a33d" },
  },
  {
    id: "b-beanie", group: "boy", name: l("시우 · 털모자 소년", "Siwoo · Beanie boy", "时宇 · 毛线帽少年", "シウ・ニット帽の少年"),
    spec: { kind: "person", face: { eye: "smiley", eyeSize: 0.9, brow: "soft", mouth: "tooth", blush: 0.38, hatch: true, faceW: 1.04, chin: 1.0 }, eyes: "#6b4a2a", skin: "#f1cfb2", hair: "#4a3226", hairStyle: "boyShort", top: "hoodie", topColor: "#e58a4a", top2: "#9aa3a8", bottom: "pants", bottomColor: "#3c4a5c", shoes: "#f4efe3", hat: "beanie", hatColor: "#3c5a8a", props: ["backpack"], propColor: "#8a6a4e" },
  },
  {
    id: "b-explorer", group: "boy", name: l("준 · 곱슬 탐험가", "Jun · Curly explorer", "俊 · 卷发探险家", "ジュン・くせ毛の探検家"),
    spec: { kind: "person", face: { eye: "almond", eyeSize: 0.82, fold: true, brow: "thick", mouth: "smirk", blush: 0.22, faceW: 0.98, chin: 1.02 }, eyes: "#7a5a2e", skin: "#d9a982", hair: "#5a3a26", hairStyle: "curly", top: "explorer", topColor: "#c9b27a", bottom: "shorts", bottomColor: "#6b6a4a", shoes: "#8a5a3c", hat: "none", props: ["satchel"], propColor: "#9a5f34" },
  },
  {
    id: "b-glasses", group: "boy", name: l("하준 · 안경 소년", "Hajun · Bookish boy", "夏俊 · 眼镜少年", "ハジュン・メガネの少年"),
    spec: { kind: "person", face: { eye: "droopy", eyeSize: 1.0, brow: "worried", mouth: "smile", mole: -1, blush: 0.3, faceW: 0.97, chin: 0.95 }, eyes: "#4a3a30", skin: "#f6d9c2", hair: "#2e2520", hairStyle: "neat", top: "cardigan", topColor: "#4f8a7a", top2: "#fbf6ec", bottom: "pants", bottomColor: "#8a6a4e", shoes: "#3a302a", hat: "none", props: ["glasses", "camera"] },
  },
  // ── 동물 5
  {
    id: "a-jindo", group: "animal", name: l("백구 · 진돗개", "Baekgu · Jindo dog", "白狗 · 珍岛犬", "ペック・珍島犬"),
    spec: { kind: "jindo", fur: "#f4ede1", belly: "#fffdf8", dark: "#e2cfb2", eye: "#5a3a22", scarf: "#d9485f" },
  },
  {
    id: "a-cat", group: "animal", name: l("나비 · 골목 고양이", "Nabi · Alley cat", "娜比 · 小巷猫", "ナビ・路地裏の猫"),
    spec: { kind: "cat", fur: "#f6efe4", belly: "#ffffff", dark: "#e39a4c", eye: "#7fae4a", scarf: "#5e8fc4" },
  },
  {
    id: "a-tanuki", group: "animal", name: l("너울 · 너구리", "Neoul · Raccoon dog", "诺乌 · 貉", "ノウル・タヌキ"),
    spec: { kind: "tanuki", fur: "#9c8268", belly: "#efe3d2", dark: "#3f3229", eye: "#4a3020", backpack: "#e8a33d" },
  },
  {
    id: "a-magpie", group: "animal", name: l("깍이 · 까치", "Kkagi · Magpie", "喜喜 · 喜鹊", "カッキ・カササギ"),
    spec: { kind: "magpie", fur: "#1f2430", belly: "#fbfaf6", dark: "#2f5f8a", eye: "#2a2226" },
  },
  {
    id: "a-bear", group: "animal", name: l("반달 · 반달가슴곰", "Bandal · Moon bear", "半月 · 亚洲黑熊", "パンダル・ツキノワグマ"),
    spec: { kind: "bear", fur: "#3a3230", belly: "#f3ead8", dark: "#221d1c", eye: "#3a2418", scarf: "#e8a33d" },
  },
];

export const CHAR_GROUP_LABEL: Record<CharGroup, L10n> = {
  girl: l("여자", "Girls", "女孩", "女の子"),
  boy: l("남자", "Boys", "男孩", "男の子"),
  animal: l("동물", "Animals", "动物", "どうぶつ"),
};

export const CHAR_BY_ID = new Map(CHARS.map((c) => [c.id, c]));

/** 예전 아바타처럼 캐릭터를 고르지 않은 경우: 이름 등으로 늘 같은 캐릭터가 나오게 */
export function charFor(look: { char?: string; name?: string; hair?: string; outfit?: string; pet?: string } | null | undefined): CharDef {
  if (look?.char) {
    const c = CHAR_BY_ID.get(look.char);
    if (c) return c;
  }
  const key = `${look?.name ?? ""}|${look?.hair ?? ""}|${look?.outfit ?? ""}|${look?.pet ?? ""}`;
  let h = 7;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % 100003;
  return CHARS[h % CHARS.length];
}

/** 고르는 화면의 작은 그림 (public/avatars/{id}.png) */
export const charThumb = (base: string, id: string) => `${base}/avatars/${id}.png`;
