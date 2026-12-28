/**
 * 미쉐린 연도별 선정 기록 (src/data/michelinHistory.json) — 해마다 쌓임.
 *  - seoul·busan: { 해: { "3"·"2"·"1": 스타, bib: 빕 구르망, maybe: 그해 빕 구르망이었는지 확인 못 한 곳, bibTotal: 발표된 빕 구르망 수 } }
 *  - who: 이름마다 외국어 이름·요리 종류·자리 찾기 단서(구·주소·near). 지금 명단에서 빠져도 남음
 * build-michelin이 돌 때마다 지금 명단(src/data/michelin.mjs)을 그해 칸에 적으므로, 새 판으로 명단을 바꿔도 지난해가 사라지지 않음.
 * 지난해 명단의 출처: 신문에 실린 공식 발표 명단(경향신문·디지틀조선일보·헤럴드경제·식품저널, 2016~2025년)과
 * 위키백과 'List of Michelin-starred restaurants in South Korea'(별 2017~2026, CC BY-SA, 사실만) — 발표된 수와 모두 맞춰 봄.
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const FILE = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "data", "michelinHistory.json");
const GRADES = ["3", "2", "1", "bib"];
const CITIES = ["seoul", "busan"];
const HINT = ["city", "gu", "addr", "near", "at"];

export const readHistory = async () => JSON.parse(await readFile(FILE, "utf8"));

/** 이번 판 명단을 그해 칸에 적고 이름표(who)를 채움 */
export function archive(hist, list, edition) {
  for (const city of CITIES) {
    const mine = list.filter((m) => (m.city ?? "seoul") === city);
    if (!mine.length) continue;
    const year = {};
    for (const g of GRADES) {
      const names = mine.filter((m) => (g === "bib" ? m.g === 0 : m.g === +g)).map((m) => m.ko).sort((a, b) => a.localeCompare(b, "ko"));
      if (names.length) year[g] = names;
    }
    hist[city][edition] = year;
  }
  for (const m of list) hist.who[m.ko] = { en: m.en, cu: m.cu, ...Object.fromEntries(HINT.filter((k) => m[k]).map((k) => [k, m[k]])) };
  return hist;
}

export const yearsOf = (hist, city) => Object.keys(hist[city]).sort();

/** 한 집의 해마다 등급을 한 글자씩: 3·2·1 = 스타, b = 빕 구르망, - = 별·빕 없음, ? = 확인 못 함. was = 예전 이름들 */
export function careerOf(hist, ko, city = "seoul", was = []) {
  const names = [ko, ...was];
  return yearsOf(hist, city)
    .map((y) => {
      const h = hist[city][y], g = GRADES.find((k) => names.some((n) => h[k]?.includes(n)));
      return g ? g[0] : names.some((n) => h.maybe?.includes(n)) ? "?" : "-";
    })
    .join("");
}

/** 별이나 빕 구르망이었지만 지금 명단에는 없는 곳 */
export function pastOf(hist, list) {
  const now = new Set(list.flatMap((m) => [m.ko, ...(m.was ?? [])]));
  return Object.entries(hist.who)
    .filter(([ko]) => !now.has(ko))
    .map(([ko, w]) => ({ ko, ...w, h: careerOf(hist, ko, w.city) }))
    .filter((m) => /[123b]/.test(m.h));
}

export async function writeHistory(hist) {
  const line = (o, pad) => Object.entries(o).map(([k, v]) => `${pad}${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n");
  const city = (c) => `  "${c}": {\n${yearsOf(hist, c).map((y) => `    "${y}": {\n${line(hist[c][y], "      ")}\n    }`).join(",\n")}\n  }`;
  const who = Object.fromEntries(Object.entries(hist.who).sort(([a], [b]) => a.localeCompare(b, "ko")));
  await writeFile(FILE, `{\n${CITIES.map(city).join(",\n")},\n  "who": {\n${line(who, "    ")}\n  }\n}\n`);
}
