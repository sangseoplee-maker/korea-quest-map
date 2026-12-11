/**
 * OpenStreetMap 식당 이름의 외국어 표기 (직접 옮김) — scripts/build-restaurants.mjs가 씀
 * 한 줄에 "한국어|영어|중국어|일본어". OSM에 그 언어 이름이 이미 있으면 OSM 쪽을 씀.
 * 여기 없는 새 식당은 번역기(DeepL·Google 키가 있을 때) → 없으면 영어만 로마자로.
 * scripts/restaurants-report.json 의 romanized 목록을 보고 어색한 이름을 여기 보충.
 */
const RAW = `
`;

export const RESTAURANT_NAMES = Object.fromEntries(
  RAW.trim()
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((p) => p.length === 4)
    .map(([ko, en, zh, ja]) => [ko, { en, zh, ja }]),
);
