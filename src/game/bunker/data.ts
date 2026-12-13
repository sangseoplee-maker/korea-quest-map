// 벙커 연대기 — 기본 데이터 (기획서 기준)
import type { PId } from "./portrait";

export type CharId = PId;
export type ResKey = "food" | "water" | "fuel" | "filter" | "meds" | "parts" | "ammo" | "gold";
export type Res = Record<ResKey, number>;
export type SkillId =
  | "firstaid" | "surgery" | "pharma" | "farming" | "wiring" | "power" | "mechanic" | "metal"
  | "chem" | "comms" | "cooking" | "tactics" | "shooting" | "structure" | "psych" | "broadcast"
  | "negotiate" | "forgery" | "navigation";
export type ZoneId = "downtown" | "bio" | "industry" | "farm" | "armory" | "port";
export type Archetype = "angel" | "clever" | "charm" | "weak" | "villain" | "hidden";
export type Motive = "protect" | "fair" | "control" | "opportunist" | "search" | "truth" | "village" | "parents" | "dominate" | "prophet" | "cover";

export const RES_LABEL: Record<ResKey, string> = {
  food: "식량", water: "물", fuel: "연료", filter: "필터", meds: "의약품", parts: "부품", ammo: "탄약", gold: "귀금속",
};
export const RES_ICON: Record<ResKey, string> = {
  food: "🥫", water: "💧", fuel: "⛽", filter: "🌀", meds: "💊", parts: "⚙️", ammo: "🔸", gold: "💍",
};
/** 거래 기본 가치 */
export const RES_VALUE: Record<ResKey, number> = { food: 3, water: 2, fuel: 2, filter: 6, meds: 5, parts: 2, ammo: 2, gold: 4 };

export const SKILL_LABEL: Record<SkillId, string> = {
  firstaid: "응급처치", surgery: "수술", pharma: "약리학", farming: "작물 재배", wiring: "배선", power: "발전",
  mechanic: "정비", metal: "금속 가공", chem: "화학", comms: "통신·회로", cooking: "조리·저장", tactics: "전술",
  shooting: "사격", structure: "구조 설계", psych: "심리·설득", broadcast: "방송", negotiate: "협상", forgery: "위조", navigation: "항해",
};
export const LEVEL_LABEL = ["", "초급", "숙련", "전문"];

export interface CharDef {
  id: CharId;
  name: string;
  job: string;
  arch: Archetype;
  archLabel: string;
  str: number; int: number; cha: number; wil: number;
  skills: Partial<Record<SkillId, number>>;
  items: string;
  motive: Motive;
  motiveText: string;
  betray: number; // 배신 성향 0~100 (숨김)
  stock: Partial<Res>; // NPC일 때 가진 물자
  far?: ZoneId; // 다른 구역에 사는 인물
  playable: boolean;
  difficulty?: "쉬움" | "보통" | "어려움";
  tagline: string;
  cover: [string, string]; // 표지 그라데이션
  bonus: Partial<Res>; // 주인공으로 골랐을 때 개인 반입품
  quote: string;
}

export const CHARS: Record<CharId, CharDef> = {
  taesan: {
    id: "taesan", name: "강태산", job: "소방관", arch: "angel", archLabel: "힘센 천사",
    str: 9, int: 5, cha: 6, wil: 8, skills: { firstaid: 2, mechanic: 1, tactics: 1 },
    items: "구조 도끼, 산소통", motive: "protect", motiveText: "약한 사람을 지키는 것. 거짓말을 못 하고, 배신당하면 크게 흔들린다.",
    betray: 10, stock: { food: 3, water: 4, meds: 2, parts: 1 }, playable: true, difficulty: "쉬움",
    tagline: "#구조 #응급처치", cover: ["#2b3a5c", "#e8a33a"], bonus: { meds: 1 }, quote: "문 열어요. 다친 사람부터.",
  },
  marco: {
    id: "marco", name: "마르코 실바", job: "화물선 선장", arch: "angel", archLabel: "힘센 천사",
    str: 8, int: 6, cha: 6, wil: 7, skills: { mechanic: 2, navigation: 3, metal: 1 },
    items: "배 엔진 부품, 해도", motive: "fair", motiveText: "차별받던 과거 때문에 누구에게나 공정한 몫을 원한다.",
    betray: 25, stock: { food: 6, water: 6, fuel: 12, parts: 8 }, far: "port", playable: true, difficulty: "보통",
    tagline: "#정비 #항해", cover: ["#14324a", "#5aa0b8"], bonus: { parts: 6 }, quote: "몫은 똑같이. 그게 내 배의 규칙이었소.",
  },
  doyun: {
    id: "doyun", name: "한도윤", job: "반도체 엔지니어", arch: "clever", archLabel: "영리한",
    str: 3, int: 9, cha: 4, wil: 6, skills: { comms: 3, wiring: 2 },
    items: "회로 부품, 노트북", motive: "control", motiveText: "정보를 쥐고 판을 설계하는 자리에 서고 싶다.",
    betray: 45, stock: { food: 4, water: 3, parts: 5 }, playable: true, difficulty: "보통",
    tagline: "#통신 #회로", cover: ["#1d2a33", "#47d0c0"], bonus: { parts: 4 }, quote: "정보가 곧 식량입니다. 아직 모르세요?",
  },
  eunbi: {
    id: "eunbi", name: "차은비", job: "보험설계사 출신 사기꾼", arch: "clever", archLabel: "영리한",
    str: 4, int: 8, cha: 8, wil: 5, skills: { negotiate: 3, forgery: 2 },
    items: "위조 서류, 귀금속", motive: "opportunist", motiveText: "누구 편도 아니다. 가장 유리한 쪽에 붙는다.",
    betray: 70, stock: { food: 2, water: 2, meds: 1, gold: 4 }, playable: true, difficulty: "보통",
    tagline: "#협상 #위조", cover: ["#3a1830", "#f07a9a"], bonus: { gold: 4 }, quote: "언니가 손해 보는 장사는 안 해.",
  },
  harin: {
    id: "harin", name: "서하린", job: "배우", arch: "charm", archLabel: "매력적",
    str: 3, int: 6, cha: 10, wil: 6, skills: { psych: 2, negotiate: 1 },
    items: "고급 보존식 한 달치", motive: "search", motiveText: "사람을 모으는 재능. 실종된 동생을 찾는 것이 진짜 목적.",
    betray: 35, stock: { food: 30, water: 6 }, playable: true, difficulty: "쉬움",
    tagline: "#설득 #보존식30일", cover: ["#e8364f", "#ff9aa8"], bonus: { food: 30 }, quote: "동생을 찾을 때까지, 저 여기서 안 죽어요.",
  },
  miran: {
    id: "miran", name: "장미란", job: "방송 기자", arch: "charm", archLabel: "매력적",
    str: 4, int: 7, cha: 7, wil: 8, skills: { broadcast: 3, negotiate: 1 },
    items: "방송 장비", motive: "truth", motiveText: "진실을 알리는 것. 다만 특종을 위해 비밀을 터뜨릴 수도 있다.",
    betray: 40, stock: { food: 6, water: 6, parts: 3 }, far: "downtown", playable: true, difficulty: "보통",
    tagline: "#방송 #정보", cover: ["#2a2440", "#f2c14e"], bonus: { parts: 2 }, quote: "여기는 청림시. 아직 살아 있는 분들, 들리세요?",
  },
  malsun: {
    id: "malsun", name: "오말순", job: "70대 농부", arch: "weak", archLabel: "약한",
    str: 2, int: 6, cha: 6, wil: 9, skills: { farming: 3, cooking: 2 },
    items: "토종 씨앗, 장 담그는 법", motive: "village", motiveText: "마을 사람들을 끝까지 지키는 것. 몸은 약하지만 농업 지식은 최고.",
    betray: 15, stock: { food: 20, water: 20 }, far: "farm", playable: true, difficulty: "보통",
    tagline: "#작물재배 #씨앗", cover: ["#3d5a2a", "#d9c46a"], bonus: { food: 4 }, quote: "씨앗만 있으면 사람은 산다.",
  },
  jun: {
    id: "jun", name: "이준", job: "9살 아이", arch: "weak", archLabel: "약한",
    str: 1, int: 5, cha: 7, wil: 5, skills: {},
    items: "없음 (몸이 작아 환기구로 드나듦)", motive: "parents", motiveText: "부모를 찾는 것. 몸이 작아서 환기구로 다른 벙커에 드나들 수 있다.",
    betray: 5, stock: {}, playable: true, difficulty: "어려움",
    tagline: "#환기구 #아이", cover: ["#e2843a", "#ffe08a"], bonus: {}, quote: "엄마랑 아빠… 여기 어딘가 있어요.",
  },
  mujeok: {
    id: "mujeok", name: "백무혁", job: "철거 용역 반장", arch: "villain", archLabel: "악당",
    str: 10, int: 5, cha: 5, wil: 9, skills: { tactics: 2, metal: 2, shooting: 2 },
    items: "무기, 중장비", motive: "dominate", motiveText: "힘으로 모든 벙커를 지배하는 것.",
    betray: 60, stock: { food: 40, water: 40, fuel: 40, ammo: 30 }, far: "industry", playable: false,
    tagline: "#철거반", cover: ["#1a1a1a", "#ef7a22"], bonus: {}, quote: "문은 열리게 돼 있어. 언젠가는.",
  },
  namgung: {
    id: "namgung", name: "남궁현", job: "종교 단체 대표", arch: "villain", archLabel: "악당",
    str: 4, int: 8, cha: 9, wil: 9, skills: { psych: 3, broadcast: 1 },
    items: "신도들의 물자", motive: "prophet", motiveText: "재앙을 계시로 삼아 새 세상의 지도자가 되는 것.",
    betray: 50, stock: { food: 30, water: 30 }, far: "downtown", playable: false,
    tagline: "#정화회", cover: ["#e8e4d8", "#c9a443"], bonus: {}, quote: "회색은 심판의 색입니다.",
  },
  sera: {
    id: "sera", name: "윤세라", job: "바이오 연구원 · 정신과 전문의", arch: "hidden", archLabel: "???",
    str: 3, int: 10, cha: 8, wil: 7, skills: { firstaid: 3, pharma: 3, psych: 2 },
    items: "진정제, 연구 자료", motive: "cover", motiveText: "재앙에 책임이 있고, 증거를 없애려 한다. 약으로 사람을 조종한다.",
    betray: 80, stock: { food: 8, water: 8, meds: 9 }, playable: false,
    tagline: "#의사", cover: ["#dfe8ef", "#7ea3c9"], bonus: {}, quote: "괜찮아요. 이 약 먹으면 푹 잘 수 있어요.",
  },
};

export const PLAYABLE: CharId[] = ["taesan", "harin", "doyun", "eunbi", "marco", "miran", "malsun", "jun"];
export const NEAR: CharId[] = ["taesan", "harin", "doyun", "eunbi", "jun", "sera"];

export interface ZoneDef {
  id: ZoneId; name: string; desc: string; loot: Partial<Record<ResKey, [number, number]>>;
  enc: number; // 공허체·적 조우 확률
  threat: number; // 조우 시 위협 기본값
  spore: number; // 마스크 없을 때 감염 확률
  hazard: string;
  books: SkillId[];
  pos: [number, number]; // 지도 위 위치 (0~100)
  color: string;
}

export const ZONES: Record<ZoneId, ZoneDef> = {
  downtown: { id: "downtown", name: "도심 상업지구", desc: "백화점, 마트, 아파트", loot: { food: [2, 5], water: [1, 4], meds: [0, 1], parts: [0, 2] }, enc: 0.5, threat: 11, spore: 0.04, hazard: "공허체 밀도 최고", books: ["cooking", "psych"], pos: [50, 46], color: "#d9506b" },
  bio: { id: "bio", name: "바이오 연구단지", desc: "재앙의 시작점, 대학병원", loot: { meds: [2, 5], filter: [0, 1], food: [0, 1] }, enc: 0.32, threat: 10, spore: 0.22, hazard: "포자 농도 최고", books: ["firstaid", "pharma", "chem"], pos: [76, 24], color: "#7cc46a" },
  industry: { id: "industry", name: "산업단지", desc: "공장, 변전소, 주유소", loot: { fuel: [3, 8], parts: [2, 6], filter: [0, 1] }, enc: 0.38, threat: 12, spore: 0.05, hazard: "약탈 집단(철거반)의 본거지", books: ["wiring", "mechanic", "chem", "power"], pos: [22, 26], color: "#e48a2c" },
  farm: { id: "farm", name: "외곽 농업지대", desc: "비닐하우스, 저수지", loot: { food: [1, 4], water: [3, 6] }, enc: 0.25, threat: 9, spore: 0.02, hazard: "넓어서 방어가 어려움", books: ["farming"], pos: [20, 74], color: "#b7a640" },
  armory: { id: "armory", name: "군 탄약고", desc: "버려진 예비군 훈련장", loot: { ammo: [3, 8], parts: [1, 3] }, enc: 0.45, threat: 14, spore: 0.03, hazard: "경비 로봇과 함정", books: ["tactics", "shooting"], pos: [82, 70], color: "#7d8a6a" },
  port: { id: "port", name: "강변 항구", desc: "화물선, 물류창고", loot: { food: [3, 7], fuel: [3, 7], parts: [3, 7], water: [2, 4] }, enc: 0.42, threat: 13, spore: 0.04, hazard: "마지막 단계에서 열림", books: ["navigation", "metal"], pos: [56, 88], color: "#4d90b8" },
};

export interface Recipe {
  id: string; name: string; tier: 1 | 2 | 3 | 4; desc: string;
  need: Partial<Record<SkillId, number>>[]; // 각 항목은 "이 중 하나" 묶음 — 묶음끼리는 모두 필요
  cost: Partial<Res>;
  once?: boolean;
  noise: number;
  locked?: string;
}

export const RECIPES: Recipe[] = [
  { id: "bandage", name: "붕대·소독약", tier: 1, desc: "의약품 +1", need: [{ firstaid: 1 }], cost: { parts: 1 }, noise: 0 },
  { id: "trap", name: "덫", tier: 1, desc: "방어 +1, 밤마다 쥐·새를 잡아 식량이 조금씩", need: [{ mechanic: 1, tactics: 1 }], cost: { parts: 2 }, noise: 1 },
  { id: "mask", name: "방독 마스크 수리", tier: 1, desc: "마스크 +1 (탐사 때 포자 감염 막음)", need: [{ mechanic: 1, firstaid: 1 }], cost: { parts: 2 }, noise: 0 },
  { id: "door", name: "문 보강", tier: 1, desc: "방어 +2", need: [{ mechanic: 1, metal: 1 }], cost: { parts: 3 }, noise: 2 },
  { id: "purifier", name: "빗물 정화기", tier: 2, desc: "물이 매일 +2", need: [{ chem: 1 }, { mechanic: 1, metal: 1 }], cost: { parts: 4 }, once: true, noise: 1 },
  { id: "hydro", name: "수경재배 선반", tier: 2, desc: "4일 뒤부터 식량이 매일 +1 (돌보면 더)", need: [{ farming: 1 }, { wiring: 1 }], cost: { parts: 4, water: 2 }, once: true, noise: 1 },
  { id: "filter", name: "공기 필터", tier: 2, desc: "필터 +1", need: [{ mechanic: 2, chem: 2 }], cost: { parts: 3 }, noise: 1 },
  { id: "fuel", name: "연료 정제", tier: 2, desc: "연료 +4", need: [{ chem: 2 }], cost: { parts: 2 }, noise: 1 },
  { id: "pills", name: "진통제·항생제", tier: 2, desc: "의약품 +2", need: [{ pharma: 1 }], cost: { parts: 1 }, noise: 0 },
  { id: "smoke", name: "연막탄", tier: 2, desc: "탐사 중 위험할 때 한 번 피함", need: [{ chem: 1 }], cost: { parts: 2 }, noise: 0 },
  { id: "weapon", name: "무기 개조", tier: 2, desc: "무기 +1", need: [{ metal: 1, mechanic: 2 }], cost: { parts: 3 }, noise: 2 },
  { id: "fence", name: "전기 울타리", tier: 2, desc: "방어 +3, 공허체가 덜 꼬임", need: [{ wiring: 2, power: 1 }], cost: { parts: 4, fuel: 2 }, once: true, noise: 1 },
  { id: "radio", name: "장거리 무전기", tier: 3, desc: "다른 구역 리더와 연락 (무전 행동)", need: [{ comms: 1, broadcast: 2 }, { wiring: 1, broadcast: 2 }], cost: { parts: 5 }, once: true, noise: 1 },
  { id: "solar", name: "태양광 발전", tier: 3, desc: "연료 소모 절반", need: [{ power: 1, wiring: 2 }, { metal: 1, mechanic: 2 }], cost: { parts: 6 }, once: true, noise: 2 },
  { id: "lock", name: "잠금장치 교체", tier: 3, desc: "마스터키로도 문이 안 열림", need: [{ comms: 2 }], cost: { parts: 3 }, once: true, noise: 1 },
  { id: "camera", name: "감시 카메라", tier: 3, desc: "배신 단서가 더 잘 보이고, 밤 도둑을 잡음", need: [{ comms: 1 }], cost: { parts: 3 }, once: true, noise: 0 },
  { id: "serum", name: "항바이러스 혈청", tier: 4, desc: "치료제 엔딩의 열쇠", need: [{ pharma: 3 }, { chem: 2 }], cost: { meds: 6, parts: 4 }, once: true, noise: 0, locked: "4장에서 열림" },
  { id: "tunnel", name: "지하 터널망", tier: 4, desc: "벙커끼리 연결", need: [{ structure: 2 }, { mechanic: 2 }], cost: { parts: 12 }, once: true, noise: 3, locked: "4장에서 열림" },
];

export const BOOK_NAME: Partial<Record<SkillId, string>> = {
  cooking: "통조림 저장법 책", psych: "위기 상담 지침서", firstaid: "응급처치 매뉴얼", pharma: "약리학 교재", chem: "고등학교 화학 교과서",
  wiring: "전기기사 핸드북", mechanic: "자동차 정비 교본", power: "발전기 설명서", farming: "농사 백과", tactics: "전술 교범", shooting: "사격 교본",
  navigation: "항해 일지", metal: "용접 기술서",
};

/** 캐릭터별 숨은 단서 문구 (배신 조짐) */
export const CLUES: Partial<Record<CharId, string[]>> = {
  eunbi: ["은비가 창고 열쇠를 어디 두는지 슬쩍 물었다.", "은비의 가방이 어제보다 불룩하다.", "은비가 무전기 앞에서 혼자 웃고 있었다."],
  doyun: ["도윤이 노트북에 벙커 구조도를 그리고 있었다.", "도윤이 회의 때 '규칙을 바꿔야 한다'고 중얼거렸다.", "도윤이 다른 사람들과 따로 모여 이야기한다."],
  sera: ["세라가 나눠 준 약을 먹은 사람들이 유난히 멍하다.", "세라의 진료 기록에 이름 대신 번호가 적혀 있다.", "세라가 '리제나'라는 단어에 손을 떨었다."],
  harin: ["하린이 밤마다 동생 사진을 들여다본다. 말수가 줄었다.", "하린이 연구단지 쪽 지도를 몰래 접어 두었다."],
  taesan: ["태산이 요즘 배급 때 말없이 자리를 뜬다."],
  marco: ["마르코가 '몫이 공정하지 않다'고 혼잣말을 한다."],
  miran: ["미란이 녹음기에 벙커 사람들 이야기를 녹음하고 있었다."],
  malsun: ["말순 할머니가 마을 쪽 하늘을 오래 바라본다."],
  jun: ["준이가 환기구 앞에서 오래 앉아 있었다."],
};
export const GENERIC_CLUES = ["말투가 짧아졌다.", "밤에 자리를 비웠다가 새벽에 돌아왔다.", "식량 상자 하나가 가벼워진 것 같다.", "눈을 마주치지 않는다."];
