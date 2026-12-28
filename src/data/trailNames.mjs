/**
 * 걷는 길 이름 4개 언어 (scripts/build-trails.mjs 가 OSM 관계 이름을 보고 붙임).
 * kind = 색·묶음: seoul 서울둘레길 · wall 한양도성 · bukhan 북한산둘레길 · galmaet 부산 갈맷길 · haeparang 해파랑길 · olle 제주올레 · baugil 강릉바우길 · etc
 */

/** 서울둘레길 21코스 (2024년 4월에 8코스를 나눠 새로 붙인 공식 코스 이름) */
export const SEOUL_TRAIL = [
  ["수락산", "Suraksan", "水落山", "水落山"],
  ["덕릉고개", "Deongneunggogae", "德陵岭", "徳陵峠"],
  ["불암산", "Buramsan", "佛岩山", "仏岩山"],
  ["망우·용마산", "Mangu–Yongmasan", "忘忧·龙马山", "忘憂・龍馬山"],
  ["아차산", "Achasan", "峨嵯山", "峨嵯山"],
  ["고덕산", "Godeoksan", "高德山", "高徳山"],
  ["일자산", "Iljasan", "一字山", "一字山"],
  ["장지·탄천", "Jangji–Tancheon", "长旨·炭川", "長旨・炭川"],
  ["대모·구룡산", "Daemosan–Guryongsan", "大母·九龙山", "大母・九龍山"],
  ["우면산", "Umyeonsan", "牛眠山", "牛眠山"],
  ["관악산", "Gwanaksan", "冠岳山", "冠岳山"],
  ["호암산", "Hoamsan", "虎岩山", "虎岩山"],
  ["안양천 상류", "Upper Anyangcheon", "安养川上游", "安養川上流"],
  ["안양천 하류", "Lower Anyangcheon", "安养川下游", "安養川下流"],
  ["노을·하늘공원", "Noeul–Haneul Park", "晚霞·天空公园", "ノウル・ハヌル公園"],
  ["봉산·앵봉산", "Bongsan–Aengbongsan", "烽山·莺峰山", "烽山・鶯峰山"],
  ["북한산 은평", "Bukhansan Eunpyeong", "北汉山恩平", "北漢山恩平"],
  ["북한산 종로", "Bukhansan Jongno", "北汉山钟路", "北漢山鍾路"],
  ["북한산 성북", "Bukhansan Seongbuk", "北汉山城北", "北漢山城北"],
  ["북한산 강북", "Bukhansan Gangbuk", "北汉山江北", "北漢山江北"],
  ["북한산 도봉", "Bukhansan Dobong", "北汉山道峰", "北漢山道峰"],
];

const num = (s) => {
  const m = /(\d+)(?:\s*-\s*(\d+))?\s*(?:코스|구간|길|Course|$)/i.exec(s) ?? /(\d+)(?:-(\d+))?/.exec(s);
  return m ? m[1].replace(/^0+/, "") + (m[2] ? "-" + m[2] : "") : "";
};
/** [이름 규칙, kind, 이름 만들기] */
const BRANDS = [
  [/서울\s*둘레길|Seoul (Dulle|Trail)/i, "seoul", (no) => ["서울둘레길", "Seoul Trail", "首尔环山路", "ソウル・トゥルレギル"].map((b, i) => (no ? `${b} ${[`${no}코스`, `Course ${no}`, `第${no}路线`, `${no}コース`][i]}` : b))],
  [/한양도성|서울성곽|순성길|Seoul City Wall|Hanyangdoseong/i, "wall", () => ["한양도성 순성길", "Seoul City Wall Trail", "汉阳都城巡城路", "漢陽都城巡城道"]],
  [/북한산\s*둘레길|Bukhansan Dulle/i, "bukhan", (no) => ["북한산둘레길", "Bukhansan Dulle-gil", "北汉山环山路", "北漢山トゥルレギル"].map((b, i) => (no ? `${b} ${[`${no}구간`, `Section ${no}`, `第${no}段`, `${no}区間`][i]}` : b))],
  [/갈맷길|Galmaet/i, "galmaet", (no) => ["갈맷길", "Galmaet-gil", "海鸥路 (Galmaet-gil)", "カルメッキル"].map((b, i) => (no ? `${b} ${[`${no}코스`, `Course ${no}`, `第${no}路线`, `${no}コース`][i]}` : b))],
  [/해파랑길|Haeparang/i, "haeparang", (no) => ["해파랑길", "Haeparang Trail", "海波浪路", "ヘパランギル"].map((b, i) => (no ? `${b} ${[`${no}코스`, `Course ${no}`, `第${no}路线`, `${no}コース`][i]}` : b))],
  [/남파랑길|Namparang/i, "namparang", (no) => ["남파랑길", "Namparang Trail", "南波浪路", "ナムパランギル"].map((b, i) => (no ? `${b} ${[`${no}코스`, `Course ${no}`, `第${no}路线`, `${no}コース`][i]}` : b))],
  [/올레|Olle/i, "olle", (no) => ["제주올레", "Jeju Olle", "济州偶来", "済州オルレ"].map((b, i) => (no ? `${b} ${[`${no}코스`, `Route ${no}`, `第${no}路线`, `${no}コース`][i]}` : b))],
  [/바우길|Baugil/i, "baugil", (no) => ["강릉바우길", "Gangneung Baugil", "江陵岩石路", "江陵パウギル"].map((b, i) => (no ? `${b} ${[`${no}구간`, `Course ${no}`, `第${no}段`, `${no}区間`][i]}` : b))],
];

/** 우리 지도에 그리지 않을 관계 (버스 정류장 안내, 순환 산책 시험용 등) */
export function skipRoute(t) {
  const s = `${t.name ?? ""} ${t.operator ?? ""}`;
  return !t.name || /테스트|test|버스|bus/i.test(s);
}

/** OSM 관계 → { n: {ko,en,zh,ja}, kind, no? } */
export function nameRoute(t, id) {
  const s = `${t.name ?? ""} ${t["name:ko"] ?? ""} ${t["name:en"] ?? ""}`;
  for (const [re, kind, make] of BRANDS) {
    if (!re.test(s)) continue;
    const no = kind === "wall" ? "" : num(t.ref && /\d/.test(t.ref) ? t.ref : (t.name ?? "").replace(/^.*?(둘레길|갈맷길|해파랑길|남파랑길|올레|바우길)/, "$1"));
    let n = make(no);
    if (kind === "seoul" && SEOUL_TRAIL[+no - 1] && /\b(1[0-9]|2[01]|[1-9])\b/.test(no) && !/^\d-/.test(no)) {
      const c = SEOUL_TRAIL[+no - 1];
      if (new RegExp(c[0].split(/[·\s]/)[0]).test(s)) n = n.map((v, i) => `${v} · ${c[i]}`);
    }
    return { n: { ko: n[0], en: n[1], zh: n[2], ja: n[3] }, kind, ...(no ? { no } : {}), osm: id, raw: t.name };
  }
  const ko = t["name:ko"] ?? t.name, en = t["name:en"] ?? (/[가-힣]/.test(t.name) ? undefined : t.name);
  return { n: { ko, en: en ?? ko, zh: t["name:zh"] ?? en ?? ko, ja: t["name:ja"] ?? en ?? ko }, kind: "etc", osm: id };
}
