/**
 * 걸어 들어가 볼 수 있는 재래시장. 통로 자리는 지도(OpenStreetMap)의 실제 시장 길에 맞춘 것이고,
 * 지붕 모양·어귀 간판 색·바닥·파는 물건은 관광공사·위키미디어 사진과 안내 글을 보고 정함 (가게 이름은 지어낸 것).
 * p: 시장 자리(at)에서 잰 통로 점들 [동, 남] m. w: 마주 보는 가게 앞선 사이 너비.
 */
import type { Trade } from "./board";

export type RoofKind = "vault" | "clere" | "open" | "hall" | "shed" | "wing";
export interface LaneDef {
  p: number[];
  w: number;
  t: Trade[];
  /** 가운데 놓이는 것: 먹거리 좌판 줄·손수레·야시장 수레·땅바닥 난전·오일장 좌대·긴 의자 */
  m?: "isle" | "cart" | "cart2" | "ground" | "stand" | "bench";
  /** 좌판 줄이 있는 통로의 양옆 가게 */
  side?: Trade[];
  cart?: Trade[];
  /** 이 통로만 다른 지붕 */
  r?: RoofKind;
  /** 간판 문을 세울 끝 (a 처음, b 끝) */
  g?: string;
  /** 접었다 펴는 차양 색 */
  can?: string;
  /** 지도에 길 선이 없는 통로 (건물 속·장터) */
  own?: 1;
  /** 한쪽에만 가게 */
  one?: 1;
  /** 파라솔 */
  para?: 1;
  /** 젖은 바닥 (수산물) */
  wet?: 1;
}
export interface MarketDef {
  id: string;
  ko: string;
  en: string;
  at: [number, number];
  roof: RoofKind;
  /** 어귀: 모양, 바탕색, 글자색, 기둥·테두리색 */
  gate: [string, string, string, string];
  /** 바닥: 0 화강석 1 아스팔트·보도블록 2 초록 칠 3 타일 4 젖은 콘크리트 5 붉은 칠 */
  floor: number;
  /** 지붕 뼈대 색 */
  rib: string;
  low?: 1;
  wet?: 1;
  lanes: LaneDef[];
}

export const MARKETS: MarketDef[] = [
  { id: "gwangjang", ko: "광장시장", en: "GWANGJANG MARKET", at: [37.57012, 126.999799], roof: "vault", gate: ["stone", "#2b2320", "#f4ead2", "#a4684a"], floor: 0, rib: "#8a8f92", lanes: [
    { p: [-110, -8.6, 16.6, -16.8, 110, -24.7], w: 8.6, t: ["jeon", "gimbap", "jeon", "sundae", "yukhoe", "noodle", "bunsik", "jeon", "mandu"], m: "isle", g: "ab", side: ["banchan", "bed", "fabric", "hanbok", "dryfish", "kitchen", "fabric", "tteok"] },
    { p: [-50.9, -69.9, -49.1, -57.9, -41.9, 26.7, -34.5, 89.9], w: 8.4, t: ["jeon", "gimbap", "yukhoe", "banchan", "sundae", "noodle", "fish", "banchan", "jeon", "tteok"], m: "isle", g: "ab", side: ["banchan", "fabric", "tteok", "bed", "noodle", "hanbok", "dryfish", "kitchen"] },
    { p: [-109.7, 33.8, -67.9, 27.4, 10.7, 24.8, 62, 21.4, 109.8, 13.7], w: 5.4, t: ["fabric", "hanbok", "bed", "fabric", "clothes", "hanbok", "kitchen", "fabric"], g: "ab" },
    { p: [54.3, -76.2, 59.7, -68.6, 105.8, -13.8], w: 7.6, t: ["banchan", "fish", "jeon", "veg", "banchan", "dryfish", "crab", "tteok"] },
    { p: [-77, 14, 40, 1], w: 5, t: ["hanbok", "fabric", "fabric", "bed", "clothes"], r: "hall", own: 1 },
  ] },
  { id: "namdaemun", ko: "남대문시장", en: "NAMDAEMUN MARKET", at: [37.559186, 126.977654], roof: "open", gate: ["beam", "#17407c", "#ffffff", "#c9ccd0"], floor: 1, rib: "#b8bcc0", lanes: [
    { p: [-28.4, -115, -40.7, 102], w: 9.6, t: ["clothes", "bags", "shoes", "snack", "clothes", "kitchen", "bed", "clothes", "shoes", "flower"], m: "cart", g: "ab", cart: ["hotteok", "fruit", "clothes", "shoes", "bunsik", "snack"] },
    { p: [-128, 28.2, -101, 28.3, -38, 30.7, -22.9, 29, 28.1, 32.1], w: 9, t: ["kitchen", "noodle", "dryfish", "hotteok", "veg", "kitchen", "snack", "banchan"], m: "cart", g: "a", cart: ["fruit", "hotteok", "clothes", "snack"] },
    { p: [37.3, -128, 33.7, 26], w: 8, t: ["clothes", "fabric", "shoes", "clothes", "flower", "snack", "kitchen"] },
    { p: [29.2, 33.4, -27.9, 96.5, -31.5, 99.3, -39.3, 103.3], w: 7, t: ["fish", "noodle", "fish", "jeon", "noodle", "banchan"] },
    { p: [-63.9, -97.9, -67.2, -38], w: 5.4, t: ["snack", "kitchen", "bags", "dryfish"] },
  ] },
  { id: "mangwon", ko: "망원시장", en: "MANGWON MARKET", at: [37.556022, 126.906452], roof: "clere", gate: ["arch", "#1f7a45", "#ffffff", "#2f8f57"], floor: 2, rib: "#2f8f57", lanes: [
    { p: [-47.8, -106.3, 1.9, 85], w: 8.4, t: ["fruit", "veg", "fried", "banchan", "tteok", "fish", "meat", "hotteok", "jeon", "veg", "bunsik", "fruit", "banchan", "mandu", "dryfish"], g: "ab" },
  ] },
  { id: "mangwonwc", ko: "망원월드컵시장", en: "MANGWON WORLD CUP MARKET", at: [37.557637, 126.905902], roof: "clere", gate: ["arch", "#2a5ba8", "#ffffff", "#4b7fc4"], floor: 3, rib: "#4b7fc4", lanes: [
    { p: [-39.4, -79.6, -29.5, -45, -1.1, 65.5], w: 8.4, t: ["veg", "fruit", "meat", "banchan", "fish", "tteok", "noodle", "bunsik", "fruit", "clothes", "snack", "jeon"], g: "ab" },
  ] },
  { id: "tongin", ko: "통인시장", en: "TONGIN MARKET", at: [37.580767, 126.969948], roof: "vault", gate: ["glass", "#2c3d52", "#ffffff", "#5b6f86"], floor: 1, rib: "#6d7f92", lanes: [
    { p: [-44.9, 16.7, 27.5, 7.2, 90.4, -6.5], w: 6.6, t: ["bunsik", "banchan", "jeon", "veg", "tteok", "bunsik", "gimbap", "meat", "banchan", "fruit", "dryfish", "snack"], g: "ab" },
  ] },
  { id: "inhyeon", ko: "인현시장", en: "INHYEON MARKET", at: [37.563986, 126.995325], roof: "vault", gate: ["beam", "#a8261f", "#fff4d8", "#8c9298"], floor: 4, rib: "#8c9298", low: 1, lanes: [
    { p: [0.6, -23.9, -11.6, 93, -12.3, 108], w: 4.8, t: ["noodle", "jeon", "fish", "noodle", "bunsik", "banchan", "sundae"], g: "a" },
  ] },
  { id: "itaewon", ko: "이태원시장", en: "ITAEWON MARKET", at: [37.533832, 126.990063], roof: "open", gate: ["beam", "#22262c", "#ffd24a", "#5a6068"], floor: 1, rib: "#8c9298", lanes: [
    { p: [6.9, -39.6, 22.4, 6.2, 34.5, 11.8, 45.9, 23.1], w: 7, t: ["clothes", "bags", "shoes", "clothes", "snack"], g: "a" },
  ] },
  { id: "sinheung", ko: "신흥시장", en: "SINHEUNG MARKET", at: [37.54521, 126.98499], roof: "vault", gate: ["beam", "#2b2b2b", "#ffffff", "#7c7f82"], floor: 4, rib: "#d8dadc", low: 1, lanes: [
    { p: [10, -42, 8, -14, 10, 8, 8, 40], w: 4.8, t: ["noodle", "snack", "hotteok", "kitchen", "bunsik", "flower", "clothes"], g: "ab", own: 1 },
  ] },
  { id: "ttukdo", ko: "뚝도시장", en: "TTUKDO MARKET", at: [37.5378, 127.054828], roof: "vault", gate: ["arch", "#1c5a96", "#ffffff", "#3f7fb8"], floor: 4, rib: "#7fa8c8", lanes: [
    { p: [38.3, -100.1, 36.2, -78.9, 42.4, 46.9, 39.7, 61.7], w: 7.4, t: ["crab", "fish", "banchan", "veg", "noodle", "fish", "meat", "jeon", "fruit"], g: "ab" },
  ] },
  { id: "norunsan", ko: "노룬산골목시장", en: "NORUNSAN MARKET", at: [37.536874, 127.064733], roof: "vault", gate: ["arch", "#d8541c", "#ffffff", "#e07a3a"], floor: 3, rib: "#c8ccd0", lanes: [
    { p: [-8.6, -14.5, 72.2, 87.8], w: 7.2, t: ["veg", "fruit", "banchan", "meat", "tteok", "fish", "fried", "bunsik", "snack"], g: "ab" },
  ] },
  { id: "bangi", ko: "방이시장", en: "BANGI MARKET", at: [37.509952, 127.117866], roof: "open", gate: ["beam", "#1d4f9c", "#ffffff", "#2f6fc0"], floor: 1, rib: "#8c9298", lanes: [
    { p: [-105.6, -66, -94.9, -60.1, 14, -9.1], w: 8, t: ["noodle", "fruit", "veg", "meat", "fried", "banchan", "fish", "bunsik"], g: "ab" },
  ] },
  { id: "amsa", ko: "암사종합시장", en: "AMSA MARKET", at: [37.550859, 127.128821], roof: "vault", gate: ["arch", "#8a3f1c", "#fff2d0", "#c97b45"], floor: 3, rib: "#c8ccd0", lanes: [
    { p: [25, -27.7, -19.7, 122.1], w: 7.4, t: ["veg", "fruit", "fish", "banchan", "mandu", "meat", "tteok", "jeon", "bunsik", "fried", "dryfish"], g: "ab" },
  ] },
  { id: "gobundari", ko: "고분다리시장", en: "GOBUNDARI MARKET", at: [37.542356, 127.131641], roof: "vault", gate: ["leaf", "#3c8f3a", "#ffffff", "#5bab52"], floor: 2, rib: "#5bab52", lanes: [
    { p: [-40, -4.2, 5.6, -7, 84, -1, 102, -2.4], w: 7.4, t: ["veg", "banchan", "fruit", "fish", "hotteok", "meat", "jeon", "tteok", "dryfish"], g: "ab" },
  ] },
  { id: "sjungang", ko: "서울중앙시장", en: "SEOUL JUNGANG MARKET", at: [37.566728, 127.019762], roof: "vault", gate: ["panel", "#f4f2ec", "#1f2b3a", "#dfe3e6"], floor: 0, rib: "#d8dadc", lanes: [
    { p: [-10.9, -106, -9.9, 100.1], w: 11, t: ["sundae", "grain", "banchan", "veg", "fish", "noodle", "jeon", "chili", "meat", "dryfish", "tteok", "kitchen"], m: "isle", g: "ab", side: ["grain", "banchan", "meat", "kitchen", "veg", "chili", "fish", "dryfish"] },
  ] },
  { id: "jungbu", ko: "중부시장", en: "JUNGBU DRIED SEAFOOD MARKET", at: [37.565086, 127.001922], roof: "vault", gate: ["beam", "#174a7c", "#fff2c0", "#4a86b8"], floor: 4, rib: "#9aa4ac", lanes: [
    { p: [-132.1, -33.8, -34, -41.6], w: 8, t: ["dryfish", "dryfish", "grain", "dryfish", "chili", "dryfish"], g: "ab" },
    { p: [-131.7, 11.4, -28, 3.1], w: 7.4, t: ["dryfish", "grain", "dryfish", "banchan", "dryfish"] },
    { p: [-32, -84.1, -34.5, -81, -33.5, -59.9, -30.2, -57.1, -22.7, 48], w: 8, t: ["dryfish", "grain", "dryfish", "dryfish", "chili", "snack"], g: "ab" },
  ] },
  { id: "bangsan", ko: "방산종합시장", en: "BANGSAN MARKET", at: [37.568723, 127.000805], roof: "open", gate: ["beam", "#5b2f86", "#ffffff", "#8c9298"], floor: 1, rib: "#8c9298", lanes: [
    { p: [-59.8, 42.2, -39, 38.7, 30, 36.9, 60, 38], w: 8, t: ["kitchen", "snack", "fabric", "kitchen", "snack", "bed"], g: "ab" },
    { p: [-60, -19.2, 60, -23.7], w: 7, t: ["kitchen", "fabric", "snack", "kitchen"] },
  ] },
  { id: "jonghap", ko: "동대문종합시장", en: "DONGDAEMUN MARKET", at: [37.570919, 127.00732], roof: "open", gate: ["beam", "#1f2f4c", "#ffffff", "#8c9298"], floor: 1, rib: "#8c9298", lanes: [
    { p: [41.6, 6, 45.6, 104], w: 7, t: ["fabric", "fabric", "hanbok", "bed", "fabric", "snack"], g: "ab" },
    { p: [-44, 61.6, 110.1, 53.9], w: 7, t: ["fabric", "bags", "hanbok", "fabric", "fabric", "snack"], g: "ab" },
  ] },
  { id: "pyeonghwa", ko: "평화시장", en: "PYEONGHWA MARKET", at: [37.569367, 127.007996], roof: "hall", gate: ["beam", "#0f5f8c", "#ffffff", "#8c9298"], floor: 3, rib: "#c8ccd0", lanes: [
    { p: [-112, 6, 120, -12], w: 5.2, t: ["clothes", "clothes", "bags", "bed", "clothes", "shoes"], own: 1 },
  ] },
  { id: "gwanghui", ko: "광희시장", en: "GWANGHUI MARKET", at: [37.568631, 127.011885], roof: "hall", gate: ["beam", "#3a1f1f", "#ffd98a", "#8c9298"], floor: 3, rib: "#c8ccd0", lanes: [
    { p: [50, -64, 102, -64], w: 5, t: ["clothes", "bags", "clothes", "shoes"], own: 1 },
  ] },
  { id: "dongmyo", ko: "동묘벼룩시장", en: "DONGMYO FLEA MARKET", at: [37.5732, 127.0177], roof: "open", gate: ["none", "#5a4632", "#fff2d0", "#8c9298"], floor: 1, rib: "#8c9298", lanes: [
    { p: [-8.5, -23.8, 30.2, 59.2, 43.9, 86.5], w: 8.6, t: ["clothes", "shoes", "clothes", "kitchen", "bags", "clothes", "snack"], m: "ground", g: "a" },
  ] },
  { id: "pungmul", ko: "서울풍물시장", en: "SEOUL FOLK FLEA MARKET", at: [37.5734, 127.024], roof: "shed", gate: ["arch", "#b0302a", "#ffffff", "#d8a83a"], floor: 3, rib: "#e8e6e0", lanes: [
    { p: [92, 66, 176, 76], w: 11, t: ["kitchen", "clothes", "bags", "kitchen", "shoes", "snack", "grain", "noodle"], own: 1 },
  ] },
  { id: "hwanghak", ko: "황학동 벼룩시장", en: "HWANGHAK FLEA MARKET", at: [37.569065, 127.017821], roof: "open", gate: ["none", "#5a4632", "#fff2d0", "#8c9298"], floor: 1, rib: "#8c9298", lanes: [
    { p: [-3.6, -55, -2, -19, 4.5, 86], w: 8, t: ["kitchen", "kitchen", "shoes", "kitchen", "clothes", "snack"], m: "ground" },
    { p: [54.7, 28.1, 53.4, 37.3, 51.4, 84.1], w: 7, t: ["kitchen", "kitchen", "shoes"] },
  ] },
  { id: "chungsin", ko: "충신시장", en: "CHUNGSIN MARKET", at: [37.575, 127.0053], roof: "open", gate: ["beam", "#2f7a4a", "#ffffff", "#8c9298"], floor: 1, rib: "#8c9298", lanes: [
    { p: [-5.9, -35.8, -1.3, -8.5, 3.5, 12.5, 17.9, 56.8], w: 6.6, t: ["veg", "fruit", "banchan", "meat", "bunsik"], g: "a" },
  ] },
  { id: "flower", ko: "종로꽃시장", en: "JONGNO FLOWER MARKET", at: [37.572349, 127.006293], roof: "open", gate: ["none", "#c23a6a", "#ffffff", "#8c9298"], floor: 1, rib: "#8c9298", lanes: [
    { p: [27.9, 108, 25.7, 35.8, 18.9, 14.3, 0.1, -33.9, -5, -45.1, -6.1, -50.5], w: 5.2, t: ["flower", "flower", "flower", "tangerine", "flower"], m: "ground", one: 1 },
  ] },
  { id: "mungu", ko: "동대문 문구완구거리", en: "STATIONERY & TOY MARKET", at: [37.571564, 127.013752], roof: "open", gate: ["arch", "#e8551f", "#ffffff", "#f0b429"], floor: 1, rib: "#8c9298", lanes: [
    { p: [9.6, -86, 27, -40, 29, -24, 31, 13, 30.2, 128], w: 7, t: ["snack", "snack", "bags", "snack"], g: "ab", own: 1 },
  ] },
  { id: "oncheon", ko: "온천시장", en: "ONCHEON MARKET", at: [35.222967, 129.083003], roof: "vault", gate: ["arch", "#1f5f9c", "#ffffff", "#6d9ac4"], floor: 4, rib: "#8fa4b4", lanes: [
    { p: [53.8, -14, 53.2, -4.8, 30.6, 86.1], w: 7.4, t: ["fish", "veg", "banchan", "sundae", "fruit", "dryfish", "jeon", "noodle"], g: "ab" },
  ] },
  { id: "choryang", ko: "초량전통시장", en: "CHORYANG MARKET", at: [35.118645, 129.040033], roof: "vault", gate: ["arch", "#1b6a8c", "#ffffff", "#5aa0b8"], floor: 4, rib: "#8fa4b4", lanes: [
    { p: [25.5, -29.8, -41.3, 121.2], w: 7.6, t: ["fish", "banchan", "veg", "sundae", "bunsik", "dryfish", "fruit", "tteok", "meat"], g: "ab" },
  ] },
  { id: "haeundae", ko: "해운대시장", en: "HAEUNDAE MARKET", at: [35.161475, 129.162711], roof: "open", gate: ["arch", "#0f4f8c", "#ffffff", "#e8b23a"], floor: 1, rib: "#8c9298", lanes: [
    { p: [42.1, -101.9, -104, 85], w: 7, t: ["crab", "bunsik", "fish", "noodle", "hotteok", "crab", "fried", "mandu", "snack", "banchan"], g: "ab" },
  ] },
  { id: "seomyeon", ko: "서면시장", en: "SEOMYEON MARKET", at: [35.155708, 129.057934], roof: "open", gate: ["beam", "#a8261f", "#ffffff", "#8c9298"], floor: 1, rib: "#8c9298", lanes: [
    { p: [40.2, -78, 41.4, 92], w: 8.4, t: ["sundae", "noodle", "bunsik", "sundae", "mandu", "noodle", "hotteok"], g: "ab" },
    { p: [19, -22, 19, 31], w: 5.4, t: ["noodle", "banchan", "sundae", "kitchen"], r: "hall", own: 1 },
  ] },
  { id: "bupyeong", ko: "부평깡통시장", en: "BUPYEONG KKANGTONG MARKET", at: [35.101559, 129.026021], roof: "vault", gate: ["arch", "#b3231b", "#fff2d0", "#d8a83a"], floor: 1, rib: "#9aa4ac", lanes: [
    { p: [-12.3, -98.1, -24.8, 150.1], w: 8.6, t: ["snack", "bunsik", "fried", "mandu", "jeon", "hotteok", "crab", "snack"], m: "isle", g: "ab", side: ["snack", "banchan", "snack", "kitchen", "dryfish", "clothes", "sundae"] },
    { p: [-82.2, 11.1, -33.3, 11.9, 57.9, 16.3], w: 7.4, t: ["bunsik", "snack", "sundae", "banchan", "snack", "noodle", "veg", "fish"], g: "ab" },
    { p: [-82, 57.9, 60, 63.1], w: 7.4, t: ["fish", "banchan", "veg", "meat", "dryfish", "fruit", "tteok"] },
  ] },
  { id: "gukje", ko: "국제시장", en: "GUKJE MARKET", at: [35.101091, 129.028051], roof: "vault", gate: ["arch", "#1b2f5c", "#ffffff", "#e8b23a"], floor: 1, rib: "#9aa4ac", lanes: [
    { p: [12.9, -150, 9.1, 182], w: 6.4, t: ["clothes", "kitchen", "bed", "shoes", "snack", "bags", "clothes", "fabric", "kitchen"], g: "ab" },
    { p: [36.1, -125, 39.7, 182], w: 7, t: ["noodle", "kitchen", "bags", "clothes", "bunsik", "bed", "snack", "shoes"], g: "ab" },
  ] },
  { id: "biff", ko: "비프광장", en: "BIFF SQUARE", at: [35.0982, 129.0279], roof: "open", gate: ["none", "#b3231b", "#ffffff", "#8c9298"], floor: 1, rib: "#8c9298", lanes: [
    { p: [-60, 9.5, 20, -11.5, 104, -36], w: 11, t: ["clothes", "shoes", "snack", "bags", "clothes", "noodle", "snack", "clothes"], m: "cart", cart: ["hotteok", "fried", "bunsik", "snack", "hotteok", "fruit"], para: 1 },
  ] },
  { id: "jagalchi", ko: "자갈치시장", en: "JAGALCHI MARKET", at: [35.096611, 129.030576], roof: "open", gate: ["beam", "#12508c", "#ffffff", "#d8dadc"], floor: 4, rib: "#8c9298", wet: 1, lanes: [
    { p: [-75.7, -9.9, 24, -39, 144.9, -50.5], w: 8.4, t: ["fish", "crab", "fish", "fish", "dryfish", "crab", "fish"], g: "a", para: 1 },
  ] },
  { id: "shindonga", ko: "신동아 수산물종합시장", en: "SHINDONGA FISH MARKET", at: [35.096611, 129.030576], roof: "hall", gate: ["beam", "#0f4070", "#ffffff", "#d8dadc"], floor: 4, rib: "#d8dadc", wet: 1, lanes: [
    { p: [-66, 14, 16, -11, 72, -13], w: 6.4, t: ["crab", "fish", "crab", "crab", "fish", "dryfish"], g: "a", own: 1 },
  ] },
  { id: "geoneo", ko: "남포동 건어물시장", en: "NAMPO DRIED SEAFOOD MARKET", at: [35.097306, 129.034495], roof: "open", gate: ["beam", "#174a7c", "#fff2c0", "#8c9298"], floor: 4, rib: "#8c9298", lanes: [
    { p: [-57.5, -17.2, 26.9, 19.2], w: 6, t: ["dryfish", "dryfish", "dryfish", "grain"], g: "a" },
    { p: [-61.1, 5, 26.8, 43.5], w: 6, t: ["dryfish", "dryfish", "dryfish"] },
    { p: [27, -38, 28.2, 42], w: 6.6, t: ["dryfish", "dryfish", "fish", "dryfish"] },
  ] },
  { id: "namhang", ko: "남항시장", en: "NAMHANG MARKET", at: [35.088882, 129.04225], roof: "vault", gate: ["arch", "#144a86", "#ffffff", "#5a6a78"], floor: 4, rib: "#4a525a", wet: 1, lanes: [
    { p: [29.8, -128.1, -49.6, 53.7], w: 8.2, t: ["fish", "veg", "banchan", "fish", "fruit", "fried", "meat", "bunsik", "fish", "tteok"], g: "ab" },
  ] },
  { id: "yongho", ko: "용호시장", en: "YONGHO MARKET", at: [35.115013, 129.112784], roof: "vault", gate: ["arch", "#1f7a5a", "#ffffff", "#7ab89c"], floor: 4, rib: "#8fa4b4", lanes: [
    { p: [-27, 29.1, 90, 28.9], w: 7.4, t: ["veg", "fish", "fruit", "banchan", "tteok", "meat"], g: "ab" },
    { p: [30.9, -58, 30.3, 29, 30.7, 98], w: 7.4, t: ["fish", "banchan", "veg", "fried", "dryfish", "bunsik", "fruit"], g: "ab" },
  ] },
  { id: "gnjungang", ko: "강릉 중앙시장", en: "GANGNEUNG JUNGANG MARKET", at: [37.753997, 128.898632], roof: "vault", gate: ["basket", "#5a2f86", "#ffffff", "#c9a06a"], floor: 1, rib: "#c8ccd0", lanes: [
    { p: [50.3, -5.6, -85.7, 96.4], w: 7.6, t: ["fried", "hotteok", "jeon", "bunsik", "banchan", "dryfish", "veg", "fish", "noodle"], g: "ab", can: "#6b4a9c" },
    { p: [-28, 20, 28, -24], w: 6, t: ["fish", "crab", "banchan", "sundae", "noodle"], r: "hall", own: 1 },
    { p: [15, -49, 83.7, 30.3], w: 7.6, t: ["hotteok", "snack", "fried", "flower", "clothes", "snack"], r: "open", g: "a" },
  ] },
  { id: "gndongbu", ko: "강릉 동부시장", en: "GANGNEUNG DONGBU MARKET", at: [37.760049, 128.900701], roof: "open", gate: ["beam", "#2f6f4a", "#ffffff", "#8c9298"], floor: 1, rib: "#8c9298", lanes: [
    { p: [10.9, -66, 1.3, -63.3, -27.7, 64.1], w: 8, t: ["veg", "noodle", "clothes", "kitchen", "banchan", "grain"], g: "ab" },
  ] },
  { id: "gnseobu", ko: "강릉 서부시장", en: "GANGNEUNG SEOBU MARKET", at: [37.755086, 128.89115], roof: "open", gate: ["beam", "#a8261f", "#ffffff", "#8c9298"], floor: 1, rib: "#8c9298", lanes: [
    { p: [47.4, -1.7, 41.4, -4.4, 38.1, -4.6, 20.1, 1.2, -75.6, 60.6], w: 7, t: ["noodle", "clothes", "veg", "jeon", "banchan", "kitchen"], g: "a" },
  ] },
  { id: "gndawn", ko: "강릉 새벽시장", en: "GANGNEUNG DAWN MARKET", at: [37.757435, 128.906806], roof: "open", gate: ["none", "#2f7a34", "#ffffff", "#8c9298"], floor: 4, rib: "#8c9298", lanes: [
    { p: [-81.6, 9.4, -26, -56, -13.2, -69.3], w: 9, t: ["veg", "veg", "fruit", "grain", "chili", "veg", "banchan"], m: "ground", para: 1 },
  ] },
  { id: "jumunjin", ko: "주문진수산시장", en: "JUMUNJIN FISH MARKET", at: [37.89137, 128.827945], roof: "clere", gate: ["whale", "#ffffff", "#174a86", "#e8ecef"], floor: 0, rib: "#d8dadc", wet: 1, lanes: [
    { p: [14, -48, 4, 52], w: 6.6, t: ["fish", "crab", "dryfish", "fish", "crab", "fish"], g: "ab", own: 1 },
    { p: [-46, 31, -4, 33], w: 6.4, t: ["fish", "crab", "fish"], r: "hall", g: "a", own: 1 },
    { p: [3, -87, 60, -87], w: 6.4, t: ["crab", "fish", "fish", "dryfish"], r: "hall", g: "b", own: 1 },
  ] },
  { id: "jujonghap", ko: "주문진종합시장", en: "JUMUNJIN TRADITIONAL MARKET", at: [37.891463, 128.826869], roof: "clere", gate: ["beam", "#174a86", "#ffffff", "#e8b23a"], floor: 0, rib: "#d8dadc", wet: 1, lanes: [
    { p: [26, -6, 20, 20, 20, 92], w: 6.4, t: ["fish", "dryfish", "veg", "noodle", "fish", "banchan", "clothes"], g: "ab", own: 1 },
  ] },
  { id: "jupungmul", ko: "주문진 좌판풍물시장", en: "JUMUNJIN STALL MARKET", at: [37.890545, 128.829075], roof: "hall", gate: ["beam", "#0f5a86", "#ffffff", "#d8dadc"], floor: 4, rib: "#d8dadc", wet: 1, lanes: [
    { p: [-24, -52, -38, 74], w: 9, t: ["fish", "crab", "fish", "fish", "crab"], g: "ab", own: 1 },
  ] },
  { id: "jueomin", ko: "주문진 어민수산시장", en: "JUMUNJIN FISHERMEN MARKET", at: [37.894208, 128.830837], roof: "hall", gate: ["beam", "#12508c", "#ffffff", "#d8dadc"], floor: 4, rib: "#d8dadc", wet: 1, lanes: [
    { p: [-26, -3, 56, -55], w: 7, t: ["crab", "fish", "crab", "fish"], g: "ab", own: 1 },
  ] },
  { id: "daepo", ko: "대포항 관광수산시장", en: "DAEPO PORT MARKET", at: [38.17397, 128.605795], roof: "open", gate: ["beam", "#12508c", "#ffffff", "#d8dadc"], floor: 4, rib: "#8c9298", wet: 1, lanes: [
    { p: [5.3, -46.4, -6.2, -26.7, -14.8, 0, -14.7, 30, -13.4, 60], w: 7.6, t: ["fried", "crab", "fish", "fried", "crab", "dryfish"], g: "a", para: 1 },
  ] },
  { id: "sokcho", ko: "속초관광수산시장", en: "SOKCHO TOURIST & FISHERY MARKET", at: [38.203936, 128.590523], roof: "vault", gate: ["arch", "#0f5f9c", "#ffffff", "#e8b23a"], floor: 1, rib: "#c8ccd0", lanes: [
    { p: [-12.2, -105.9, 19.4, 1.9], w: 8.4, t: ["fried", "sundae", "fried", "hotteok", "jeon", "fried", "tteok"], g: "ab" },
    { p: [-63.8, 17.4, 76, -4.3], w: 8.4, t: ["dryfish", "sundae", "fried", "banchan", "dryfish", "fish", "fruit"], g: "ab" },
    { p: [33.7, -79.9, 55.2, -3], w: 7.4, t: ["veg", "noodle", "meat", "clothes", "chili"] },
    { p: [-106, -108, -79, -4], w: 9, t: ["dryfish", "jeon", "fish", "veg", "banchan", "hotteok"], own: 1 },
    { p: [-46, -92, -22, -8], w: 6, t: ["crab", "fish", "crab", "fish"], r: "hall", own: 1 },
  ] },
  { id: "dongmun", ko: "동문재래시장", en: "DONGMUN MARKET", at: [33.511531, 126.526046], roof: "vault", gate: ["wave", "#1f5fa0", "#ffffff", "#7f95a8"], floor: 0, rib: "#8aa0b4", lanes: [
    { p: [-134.4, 11.1, -122.5, 1, -105.9, -8.9, -75.6, -18.7], w: 7, t: ["tangerine", "snack", "tteok", "tangerine", "banchan"], g: "a" },
    { p: [-63.4, -26.5, -53.3, -32.3, -36.1, -37.6, -31, -40.6, -25, -46.1, -17.6, -51.2, -9, -54.3, 5.7, -54.2, 14.1, -51.5, 23, -50.1, 71.8, -48.4, 107.3, -57.9, 109.5, -61.9, 149.3, -81.4], w: 7.6, t: ["tangerine", "snack", "fish", "banchan", "tteok", "sundae", "tangerine", "fruit", "dryfish"], g: "ab" },
    { p: [55.8, -142.1, 44, -114.3, 19.9, -52.7, 14.3, -25, 12.9, 4.2], w: 8, t: ["tangerine", "jeon", "fried", "tteok", "snack", "crab", "tangerine"], g: "ab" },
    { p: [98.5, -138.3, 48.8, -54.4], w: 8, t: ["fish", "fish", "crab", "dryfish", "fish"], g: "a", wet: 1 },
    { p: [-59.9, -101.9, 13, -94, 34, -90], w: 7.6, t: ["fish", "crab", "fish", "banchan", "dryfish"], g: "a", wet: 1 },
    { p: [116.2, -148, 114.3, -135.4, 104, -106, 113.7, -64, 108.2, -55.1, 113.1, -40.4], w: 7, t: ["veg", "chili", "grain", "meat", "sundae"] },
  ] },
  { id: "dongmungs", ko: "제주 동문공설시장", en: "DONGMUN PUBLIC MARKET", at: [33.512526, 126.528199], roof: "vault", gate: ["wave", "#1f5fa0", "#ffffff", "#7f95a8"], floor: 0, rib: "#8aa0b4", lanes: [
    { p: [54.9, -26.1, 4.1, 0.5, -4.1, 5.7, -90, 47.9], w: 7.6, t: ["veg", "grain", "fish", "banchan", "meat", "tteok"], g: "a" },
    { p: [-33.8, -42.1, 4, 0.4, 13.1, 24.3], w: 7, t: ["fruit", "chili", "veg", "sundae", "clothes"], g: "a" },
  ] },
  { id: "seomun", ko: "제주 서문공설시장", en: "SEOMUN PUBLIC MARKET", at: [33.511342, 126.517936], roof: "vault", gate: ["pipe", "#c22a22", "#ffffff", "#c22a22"], floor: 4, rib: "#c22a22", lanes: [
    { p: [26.4, -22.3, 8.5, 9.4, 0.2, 25.8, -7.4, 45.8], w: 7.4, t: ["meat", "sundae", "meat", "veg", "banchan", "fish"], g: "ab" },
  ] },
  { id: "boseong", ko: "제주 보성시장", en: "BOSEONG MARKET", at: [33.50324, 126.527957], roof: "vault", gate: ["beam", "#7a2417", "#ffe9b8", "#8c9298"], floor: 4, rib: "#8c9298", lanes: [
    { p: [17.6, 7.3, -33.9, 37.2], w: 6.8, t: ["sundae", "sundae", "noodle", "banchan", "veg"], g: "ab" },
  ] },
  { id: "seobudu", ko: "서부두수산시장", en: "SEOBUDU FISH MARKET", at: [33.517008, 126.530001], roof: "shed", gate: ["beam", "#12508c", "#ffffff", "#d8dadc"], floor: 4, rib: "#d8dadc", wet: 1, lanes: [
    { p: [-22.8, -18.1, -27.8, -59.9], w: 8, t: ["fish", "fish", "crab", "fish"], g: "a" },
  ] },
  { id: "jejuoil", ko: "제주민속오일시장", en: "JEJU FIVE-DAY MARKET", at: [33.496896, 126.47579], roof: "shed", gate: ["fan", "#f4f6f7", "#1d3f6c", "#e8ecef"], floor: 4, rib: "#eef0f1", lanes: [
    { p: [-161.5, -8.4, 8.4, -67.6], w: 13, t: ["flower", "veg", "fruit", "veg"], m: "stand", own: 1 },
    { p: [-162, 5.5, 26.9, -60.3], w: 13, t: ["veg", "fruit", "tangerine", "grain"], m: "stand", own: 1 },
    { p: [-157.7, 17.8, 40.6, -51.3], w: 13, t: ["fish", "crab", "dryfish", "fish"], m: "stand", own: 1 },
    { p: [-144, 26.8, 54.3, -42.3], w: 13, t: ["jeon", "noodle", "bunsik", "sundae", "hotteok"], m: "stand", own: 1 },
    { p: [-135, 37.4, 53.9, -28.4], w: 13, t: ["clothes", "shoes", "bed", "clothes"], m: "stand", own: 1 },
    { p: [-126, 48.1, 15.7, -1.3], w: 13, t: ["grain", "chili", "banchan", "dryfish"], m: "stand", own: 1 },
    { p: [-117, 58.7, 10.5, 14.2], w: 13, t: ["kitchen", "clothes", "snack", "bags"], m: "stand", own: 1 },
  ] },
  { id: "jungmunoil", ko: "중문향토오일시장", en: "JUNGMUN FIVE-DAY MARKET", at: [33.250583, 126.423947], roof: "shed", gate: ["beam", "#e07018", "#ffffff", "#e8ecef"], floor: 4, rib: "#e8ecef", lanes: [
    { p: [-18, -48, -18, 24], w: 13, t: ["veg", "fruit", "fish", "veg"], m: "stand", own: 1 },
    { p: [-5, -50, -5, 26], w: 13, t: ["jeon", "noodle", "hotteok", "tangerine"], m: "stand", own: 1 },
    { p: [8, -48, 8, 18], w: 13, t: ["clothes", "shoes", "grain", "chili"], m: "stand", own: 1 },
  ] },
  { id: "bullan", ko: "불란지야시장", en: "BULLANJI NIGHT MARKET", at: [33.250297, 126.424009], roof: "open", gate: ["arch", "#2b2f5c", "#ffe27a", "#e8b23a"], floor: 1, rib: "#8c9298", lanes: [
    { p: [-46, 34, -42, 100], w: 7, t: ["hotteok", "bunsik", "jeon", "fried", "mandu", "tangerine"], m: "cart2", own: 1 },
  ] },
  { id: "hallim", ko: "한림매일시장", en: "HALLIM DAILY MARKET", at: [33.416108, 126.264925], roof: "hall", gate: ["portal", "#1f8f8a", "#ffffff", "#e8782a"], floor: 4, rib: "#d8dadc", lanes: [
    { p: [-126, 19, -66, 60], w: 7, t: ["fish", "veg", "sundae", "banchan", "fruit", "meat", "clothes"], g: "ab", own: 1 },
  ] },
  { id: "pyoseon", ko: "표선민속오일시장", en: "PYOSEON FIVE-DAY MARKET", at: [33.322514, 126.830393], roof: "shed", gate: ["beam", "#1f6f9c", "#ffffff", "#e8ecef"], floor: 4, rib: "#e8ecef", lanes: [
    { p: [-54.3, 0.9, -8.7, 15.9], w: 13, t: ["veg", "fruit", "fish", "grain"], m: "stand", own: 1 },
    { p: [-58.4, 13.3, -12.7, 28.2], w: 13, t: ["jeon", "clothes", "hotteok", "tangerine"], m: "stand", own: 1 },
  ] },
  { id: "goseong", ko: "고성오일시장", en: "GOSEONG FIVE-DAY MARKET", at: [33.451858, 126.912714], roof: "shed", gate: ["beam", "#1f6f9c", "#ffffff", "#e8ecef"], floor: 4, rib: "#e8ecef", lanes: [
    { p: [-62.7, 4.2, -23, -1.1], w: 13, t: ["veg", "fish", "fruit"], m: "stand", own: 1 },
    { p: [-61, 17.1, -21.3, 11.8], w: 13, t: ["clothes", "hotteok", "grain"], m: "stand", own: 1 },
  ] },
  { id: "sehwa", ko: "세화민속오일시장", en: "SEHWA FIVE-DAY MARKET", at: [33.526146, 126.857326], roof: "shed", gate: ["wave", "#1f7fc0", "#ffffff", "#e8ecef"], floor: 4, rib: "#e8ecef", lanes: [
    { p: [-20.6, -17.5, 57.4, 7.7], w: 12.4, t: ["fish", "tangerine", "dryfish", "fish"], m: "stand", own: 1 },
    { p: [-24.4, -5.7, 53.6, 19.5], w: 12.4, t: ["veg", "clothes", "hotteok", "grain"], m: "stand", own: 1 },
  ] },
  { id: "hamdeok", ko: "함덕오일시장", en: "HAMDEOK FIVE-DAY MARKET", at: [33.540211, 126.667963], roof: "shed", gate: ["beam", "#1f6f9c", "#ffffff", "#e8ecef"], floor: 4, rib: "#e8ecef", lanes: [
    { p: [-5, 24, 1, -10, 20, -19], w: 11, t: ["veg", "fish", "fruit", "clothes"], m: "stand", own: 1 },
    { p: [56, -3, 54, 15, 34, 28], w: 11, t: ["fish", "tangerine", "grain", "hotteok"], m: "stand", own: 1 },
  ] },
  { id: "olle", ko: "서귀포매일올레시장", en: "SEOGWIPO MAEIL OLLE MARKET", at: [33.25015, 126.563232], roof: "wing", gate: ["arch", "#e8781e", "#ffffff", "#e8781e"], floor: 5, rib: "#e8781e", lanes: [
    { p: [51.4, -10.2, 63.3, 84.8, 82.2, 219.8], w: 9.6, t: ["tangerine", "fried", "snack", "fish", "tteok", "hotteok", "tangerine", "jeon", "crab", "fruit", "banchan", "snack"], m: "bench", g: "ab" },
    { p: [-20.9, 43.8, 50.8, 22.6], w: 8, t: ["tangerine", "sundae", "noodle", "veg"], g: "a" },
    { p: [-35.7, 113.3, 90.1, 78.3], w: 8, t: ["fish", "crab", "fish", "dryfish", "tangerine"], g: "a", wet: 1 },
    { p: [-25.7, 187.3, 74, 165.4, 238.5, 115.5], w: 8.4, t: ["veg", "grain", "clothes", "tangerine", "meat", "banchan", "chili", "fish"], g: "ab" },
  ] },
];
