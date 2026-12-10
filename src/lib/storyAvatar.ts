/**
 * 내 정보 아바타 (손그림 애니메이션 느낌의 초상화) + 재미있는 여행 프로필.
 * 캐릭터는 모두 이 앱에서 새로 만든 것 (특정 작품의 캐릭터를 따라 그리지 않음).
 */

export const ANIMALS = ["fox", "tanuki", "cat", "rabbit", "owl", "deer", "dog", "bear", "redpanda"] as const;
export type Animal = (typeof ANIMALS)[number];
export type Kind = "person" | Animal;

export const HAIRS = ["short", "bob", "long", "braids", "bun", "curly", "elder"] as const;
export const EYES = ["dot", "sparkle", "smile", "sleepy"] as const;
export const MOUTHS = ["smile", "open", "cat", "o"] as const;
export const FACIALS = ["none", "freckles", "mustache", "beard", "wrinkles"] as const;
export const OUTFITS = ["sweater", "overalls", "raincoat", "apron", "scarf", "hanbok"] as const;
export const HATS = ["none", "straw", "beret", "knit", "flowers", "cap"] as const;
export const ACCS = ["none", "glasses", "camera", "basket", "bouquet", "map", "satchel"] as const;
export const SCENES = ["meadow", "forest", "seaside", "sunset", "night"] as const;

export type Hair = (typeof HAIRS)[number];
export type Eye = (typeof EYES)[number];
export type Mouth = (typeof MOUTHS)[number];
export type Facial = (typeof FACIALS)[number];
export type Outfit = (typeof OUTFITS)[number];
export type Hat = (typeof HATS)[number];
export type Acc = (typeof ACCS)[number];
export type Scene = (typeof SCENES)[number];

export interface StoryLook {
  kind: Kind;
  skin: number;
  hair: Hair;
  hairColor: number;
  fur: number;
  eyes: Eye;
  mouth: Mouth;
  facial: Facial;
  outfit: Outfit;
  outfitColor: number;
  hat: Hat;
  hatColor: number;
  acc: Acc;
  scene: Scene;
}

export const SKINS = ["#fde5d2", "#f6d0b1", "#e9b892", "#cf946b", "#a86f4c", "#7a4e34"];
export const HAIR_COLORS = ["#2e211b", "#5b3a26", "#8a5a33", "#c98d4c", "#e6c27a", "#b9472f", "#d9d4cc", "#8f8a84"];
/** 물감 같은 차분한 색 */
export const CLOTH = ["#d9604c", "#e8a33d", "#f1d36b", "#7fae6a", "#4f8a7a", "#5e8fc4", "#3c5a8a", "#9a7bb8", "#e9a3a6", "#f4efe3", "#8a6a4e", "#4a4a52"];

/** 동물마다 털색 (기본색, 밝은 부분, 진한 부분) */
export const FURS: Record<Animal, [string, string, string][]> = {
  fox: [["#e58a4a", "#fbeedd", "#7a3b22"], ["#cfc7bc", "#fbfaf6", "#6d6258"], ["#b85a36", "#f6e2cc", "#5a2716"]],
  tanuki: [["#9c8268", "#efe3d2", "#3f3229"], ["#b59a78", "#f5ead9", "#4b3a2c"], ["#7d7468", "#ebe5dc", "#34302b"]],
  cat: [["#eaa25c", "#fff3e2", "#a65a2a"], ["#a7a9ad", "#f4f4f2", "#5b5e63"], ["#f4efe6", "#ffffff", "#c9b9a6"], ["#4a4542", "#8c8580", "#262321"], ["#d9c3a5", "#fbf3e6", "#7d6650"]],
  rabbit: [["#f3ede4", "#ffffff", "#c8b7a6"], ["#b99a7a", "#f2e6d6", "#6f5640"], ["#8d8a88", "#e9e6e2", "#4d4a48"]],
  owl: [["#a77b55", "#f1e2c8", "#5a3e28"], ["#c9b8a0", "#fbf5ea", "#6f6150"], ["#6f6a73", "#e6e0e8", "#38343c"]],
  deer: [["#c08a58", "#fbf0e0", "#6e4527"], ["#a77447", "#f4e6d2", "#5a3920"]],
  dog: [["#e0a35e", "#fff6ea", "#9a5f2c"], ["#f3ece2", "#ffffff", "#c2b19c"], ["#5b4a40", "#e9dccd", "#2d241f"]],
  bear: [["#8a5f3f", "#d9b58e", "#4a301e"], ["#c9a27a", "#f3e2c8", "#6e5034"], ["#f1ede6", "#ffffff", "#bdb4a8"]],
  redpanda: [["#c8582f", "#fbf2e6", "#4a2414"], ["#d97a44", "#fff5ea", "#5a2c18"]],
};

type T = { ko: string };
const k = (ko: string): T => ({ ko });
export const LABEL: Record<string, T> = {
  person: k("사람"), fox: k("여우"), tanuki: k("너구리"), cat: k("고양이"), rabbit: k("토끼"), owl: k("부엉이"), deer: k("사슴"), dog: k("강아지"), bear: k("곰"), redpanda: k("레서판다"),
  short: k("짧은 머리"), bob: k("단발"), long: k("긴 머리"), braids: k("땋은 머리"), bun: k("똥머리"), curly: k("곱슬"), elder: k("어르신 머리"),
  dot: k("동글 눈"), sparkle: k("반짝 눈"), smile: k("웃는 눈"), sleepy: k("졸린 눈"),
  open: k("활짝"), o: k("오!"),
  none: k("없음"), freckles: k("주근깨"), mustache: k("콧수염"), beard: k("턱수염"), wrinkles: k("웃음 주름"),
  sweater: k("스웨터"), overalls: k("멜빵바지"), raincoat: k("비옷"), apron: k("앞치마 원피스"), scarf: k("목도리 코트"), hanbok: k("한복 저고리"),
  straw: k("밀짚모자"), beret: k("베레모"), knit: k("털모자"), flowers: k("꽃 화관"), cap: k("헌팅캡"),
  glasses: k("동그란 안경"), camera: k("필름 카메라"), basket: k("빵 바구니"), bouquet: k("들꽃 다발"), map: k("종이 지도"), satchel: k("가죽 가방"),
  meadow: k("구름 들판"), forest: k("햇살 숲"), seaside: k("바닷마을"), sunset: k("노을 언덕"), night: k("별밤"),
};
export const MOUTH_LABEL: Record<Mouth, string> = { smile: "미소", open: "활짝", cat: "고양이 입", o: "오!" };

/** 바로 고르는 캐릭터 (사람 6 + 동물 9) */
export const PRESETS: { id: string; label: string; look: StoryLook }[] = [
  { id: "p-girl", label: "단발 소녀", look: L({ kind: "person", hair: "bob", hairColor: 0, skin: 0, outfit: "apron", outfitColor: 5, hat: "none", acc: "basket", scene: "meadow", eyes: "dot" }) },
  { id: "p-boy", label: "밀짚모자 소년", look: L({ kind: "person", hair: "short", hairColor: 1, skin: 2, outfit: "overalls", outfitColor: 6, hat: "straw", acc: "map", scene: "seaside", facial: "freckles", mouth: "open" }) },
  { id: "p-grandma", label: "안경 할머니", look: L({ kind: "person", hair: "bun", hairColor: 6, skin: 1, outfit: "scarf", outfitColor: 7, hatColor: 0, acc: "glasses", scene: "forest", eyes: "smile", facial: "wrinkles" }) },
  { id: "p-grandpa", label: "수염 할아버지", look: L({ kind: "person", hair: "elder", hairColor: 7, skin: 3, outfit: "sweater", outfitColor: 10, hat: "cap", hatColor: 11, acc: "camera", scene: "sunset", eyes: "smile", facial: "mustache" }) },
  { id: "p-traveler", label: "긴머리 여행자", look: L({ kind: "person", hair: "long", hairColor: 2, skin: 1, outfit: "raincoat", outfitColor: 2, hat: "beret", hatColor: 0, acc: "satchel", scene: "seaside", eyes: "sparkle" }) },
  { id: "p-curly", label: "곱슬 청년", look: L({ kind: "person", hair: "curly", hairColor: 0, skin: 4, outfit: "hanbok", outfitColor: 4, acc: "bouquet", scene: "night", eyes: "dot", mouth: "open" }) },
  ...ANIMALS.map((a, i) => ({
    id: `a-${a}`,
    label: LABEL[a].ko,
    look: L({ kind: a, outfit: OUTFITS[i % OUTFITS.length], outfitColor: [5, 3, 0, 8, 2, 6, 1, 4, 9][i], hat: (["none", "straw", "knit", "flowers", "beret", "none", "cap", "knit", "none"] as Hat[])[i], hatColor: [0, 0, 0, 0, 6, 0, 10, 3, 0][i], acc: (["camera", "satchel", "none", "bouquet", "glasses", "basket", "map", "none", "camera"] as Acc[])[i], scene: SCENES[i % SCENES.length], eyes: i % 3 === 0 ? "sparkle" : "dot", mouth: a === "cat" ? "cat" : "smile" }),
  })),
];

function L(p: Partial<StoryLook>): StoryLook {
  return { kind: "person", skin: 1, hair: "short", hairColor: 0, fur: 0, eyes: "dot", mouth: "smile", facial: "none", outfit: "sweater", outfitColor: 0, hat: "none", hatColor: 0, acc: "none", scene: "meadow", ...p };
}

const pick = <X,>(a: readonly X[]) => a[Math.floor(Math.random() * a.length)];
export function randomStory(): StoryLook {
  const kind: Kind = Math.random() < 0.45 ? "person" : pick(ANIMALS);
  return L({
    kind,
    skin: Math.floor(Math.random() * SKINS.length),
    hair: pick(HAIRS),
    hairColor: Math.floor(Math.random() * HAIR_COLORS.length),
    fur: kind === "person" ? 0 : Math.floor(Math.random() * FURS[kind].length),
    eyes: pick(EYES),
    mouth: pick(MOUTHS),
    facial: kind === "person" && Math.random() < 0.4 ? pick(FACIALS) : "none",
    outfit: pick(OUTFITS),
    outfitColor: Math.floor(Math.random() * CLOTH.length),
    hat: Math.random() < 0.55 ? pick(HATS) : "none",
    hatColor: Math.floor(Math.random() * CLOTH.length),
    acc: pick(ACCS),
    scene: pick(SCENES),
  });
}

// ───────── 재미있는 여행 프로필

export const AGES = ["10대", "20대", "30대", "40대", "50대", "60대 이상", "비밀이에요"] as const;
export const GENDERS = ["여성", "남성", "말하고 싶지 않아요"] as const;

export interface TravelType {
  id: string;
  emoji: string;
  name: string;
  line: string; // 한 줄 설명 (유머)
}
export const TYPES: TravelType[] = [
  { id: "go", emoji: "🏃", name: "무조건 나가는 형", line: "숙소는 짐 두는 곳. 해 뜨면 출발, 달 뜨면 2차." },
  { id: "slow", emoji: "🐢", name: "느긋느긋 형", line: "오늘 일정: 카페 한 곳. 내일 일정: 카페 두 곳." },
  { id: "serendip", emoji: "🎲", name: "무계획 세렌디피티 형", line: "계획은 없는데 이상하게 늘 좋은 데 도착함." },
  { id: "excel", emoji: "📋", name: "엑셀 플래너 형", line: "10:05 출발 · 10:17 환승. 화장실 위치까지 조사 완료." },
  { id: "eat", emoji: "🍜", name: "먹으러 왔다 형", line: "관광지는 맛집 가는 길에 있는 것." },
  { id: "photo", emoji: "📸", name: "인생샷 사냥꾼", line: "같은 자리에서 237장. 그중 1장 건짐." },
  { id: "shop", emoji: "🛍️", name: "지갑이 먼저 여행하는 형", line: "캐리어 하나로 왔다가 두 개로 돌아감." },
  { id: "night", emoji: "🌙", name: "야행성 탐험가", line: "낮에는 충전 중. 서울은 밤 9시부터 시작." },
  { id: "local", emoji: "🧭", name: "현지인 코스프레 형", line: "줄 서는 맛집 말고 동네 아저씨들 가는 국밥집." },
  { id: "alley", emoji: "🐾", name: "골목 산책러", line: "지도 끄고 고양이 따라가다 보면 거기가 명소." },
  { id: "healing", emoji: "🌿", name: "힐링 수집가", line: "목표는 하나. 공원 벤치에서 멍 때리기 1시간." },
  { id: "culture", emoji: "🏯", name: "역사 덕후", line: "안내판은 끝까지 읽는다. 해설 투어는 두 번 듣는다." },
];

export const SPICY = ["케첩도 살짝 매워요", "신라면이 딱 좋아요", "떡볶이는 보통맛", "불닭은 그냥 간식", "청양고추는 채소일 뿐"] as const;
export const STEPS = ["5천 보 (택시 사랑)", "1만 보 (적당히)", "2만 보 (튼튼)", "3만 보+ (발바닥이 지도)"] as const;
export const WITHS = ["혼자", "친구", "연인", "가족", "반려동물"] as const;

export interface MyProfile {
  look: StoryLook;
  age: string;
  gender: string;
  type: string; // TYPES.id
  sub: string[]; // 보조 유형 (최대 2)
  spicy: number; // 0~4
  steps: number; // 0~3
  with: string;
  bio: string;
}

export const DEFAULT_PROFILE: MyProfile = {
  look: PRESETS[1].look,
  age: "30대",
  gender: "말하고 싶지 않아요",
  type: "serendip",
  sub: ["eat"],
  spicy: 2,
  steps: 2,
  with: "친구",
  bio: "맛있는 거 먹으러 왔다가 골목에서 길 잃는 중",
};

/** 다른 회원 아바타: 닉네임으로 늘 같은 모습 (시연용) */
export function lookFor(name: string): StoryLook {
  let h = 2166136261;
  for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const r = (n: number) => {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return h % n;
  };
  const base = PRESETS[r(PRESETS.length)].look;
  const kind = base.kind;
  return {
    ...base,
    fur: kind === "person" ? 0 : r(FURS[kind].length),
    skin: r(SKINS.length),
    hairColor: r(HAIR_COLORS.length),
    outfitColor: r(CLOTH.length),
    hatColor: r(CLOTH.length),
    scene: SCENES[r(SCENES.length)],
  };
}
