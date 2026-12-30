/**
 * 걸어보기 길거리 간판에 쓰는 실제 가게 이름 → public/signs/<지역>.json
 *
 * - 이름·자리는 OpenStreetMap(ODbL)과 이미 우리 지도에 있는 핀(관광공사·OSM·상가정보로 찾은 식당·카페·술집·기념품점)만 씀.
 *   글자만 쓰고 로고·상표 그림은 쓰지 않음.
 * - 외국어 이름: OSM에 적힌 것 → 없으면 lib/shopNames.mjs(자주 쓰는 낱말 표 + 로마자·가타카나). 번역 서비스는 부르지 않음.
 * - 같은 이름이 가까이 두 번 나오면 하나로, 문 닫은 것으로 확인된 핀은 뺌.
 *
 *   node scripts/build-signs.mjs <osmium export 결과(geojsonseq)>
 *
 * 줄 하나 = [한국어, 영어, 중국어, 일본어, 종류, 위도, 경도] (앞의 이름과 같으면 "")
 */
import { createReadStream } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { fillNames } from "./lib/shopNames.mjs";
import { closedIds, distM, inBox, likeName, nameKey } from "./lib/shops.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const json = (f) => readFile(join(ROOT, f), "utf8").then(JSON.parse);
const AREAS = await json("src/data/areas.json");

/** OSM 표시 → 간판 종류 (색을 고르는 데 씀). 간판이 없을 곳·어른들만 가는 곳은 null */
export function kindOf(t) {
  const a = t.amenity, s = t.shop, r = t.tourism;
  if (/^(love_hotel|brothel|stripclub|swingerclub|gambling)$/.test(a ?? "") || /^(erotic|vacant|e-cigarette)$/.test(s ?? "") || t.disused === "yes" || t.abandoned === "yes") return null;
  if (/^(restaurant|fast_food|food_court)$/.test(a ?? "")) return "food";
  if (/^(cafe|ice_cream)$/.test(a ?? "") || /^(bakery|pastry|confectionery|coffee|tea|chocolate)$/.test(s ?? "")) return "cafe";
  if (/^(bar|pub|biergarten|nightclub|karaoke_box)$/.test(a ?? "") || /^(alcohol|wine)$/.test(s ?? "")) return "bar";
  if (a === "pharmacy" || s === "chemist") return "pharm";
  if (/^(clinic|doctors|dentist|hospital|veterinary)$/.test(a ?? "") || /^(optician|hearing_aids|medical_supply)$/.test(s ?? "")) return "health";
  if (/^(bank|bureau_de_change|post_office)$/.test(a ?? "")) return "bank";
  if (/^(convenience|supermarket|greengrocer|butcher|seafood|deli|farm|grocery)$/.test(s ?? "")) return "mart";
  if (/^(clothes|shoes|bag|jewelry|watches|cosmetics|beauty|hairdresser|perfumery|boutique|fashion|fashion_accessories|tailor|fabric|leather|department_store|mall|nails|massage)$/.test(s ?? "")) return "style";
  if (s) return "shop";
  if (/^(hotel|motel|hostel|guest_house|apartment)$/.test(r ?? "")) return "stay";
  if (/^(gallery|museum)$/.test(r ?? "") || /^(theatre|cinema|arts_centre|library|studio)$/.test(a ?? "") || t.craft) return "art";
  if (/^(fitness_centre|dance|bowling_alley|escape_game|amusement_arcade|sports_centre)$/.test(t.leisure ?? "") || /^(internet_cafe|prep_school|language_school|driving_school|kindergarten|music_school|dojo)$/.test(a ?? "")) return "etc";
  if (/^(estate_agent|travel_agent|insurance|lawyer|accountant|educational_institution|architect)$/.test(t.office ?? "")) return "etc";
  return null;
}

const HAN = /[가-힣]/;
/** 간판에 적을 만한 꼴로: 괄호 속 말과 지점 이름은 뺌 ("○○ 홍대입구역점" → "○○") */
export function trim(s) {
  let t = String(s ?? "").replace(/㈜|\(주\)|（주）|주식회사/g, " ").replace(/\s*[(（[【][^)）\]】]*[)）\]】]\s*/g, " ").replace(/[()（）[\]【】]/g, " ").replace(/\s{2,}/g, " ").trim();
  const m = t.match(/^(.{2,}?)\s+\S{1,9}(점|支店|分店|店)$/);
  if (m && !/^(제과|양과|반|서|할인)점$/.test(t.slice(m[1].length + 1))) t = m[1].trim();
  return t;
}
const mid = (g) => {
  if (g.type === "Point") return g.coordinates;
  const p = g.type === "Polygon" ? g.coordinates[0] : g.type === "MultiPolygon" ? g.coordinates[0][0] : null;
  if (!p) return null;
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
};

/** 우리 지도에 있는 가게 */
async function ours() {
  const closed = await closedIds(), out = [];
  const add = (l, k) => {
    for (const p of l) if (!closed.has(p.id)) out.push({ k, lat: p.lat, lon: p.lon, n: { ...p.n } });
  };
  add((await json("public/restaurants.json")).restaurants, "food");
  add((await json("public/cafes.json")).cafes, "cafe");
  add((await json("public/bars.json")).bars, "bar");
  add((await json("public/souvenirs.json")).shops, "shop");
  for (const a of AREAS) {
    const pl = await json(`public/places/${a.id}.json`).catch(() => null);
    // 관광공사: 음식점·쇼핑·숙박만 (관광지·공원은 간판이 아님). 시장·거리 이름은 뺌
    for (const p of pl?.places ?? []) if ([32, 38, 39].includes(p.ct) && !/(시장|거리|골목|상가|단지|타운|마을)$/.test(trim(p.n.ko))) add([p], p.ct === 39 ? (/^FD05/.test(p.fc ?? "") ? "cafe" : "food") : p.ct === 32 ? "stay" : "shop");
  }
  return out;
}

async function main() {
  const src = process.argv[2];
  if (!src) throw new Error("osmium export 결과 파일이 필요");
  const all = await ours(), own = all.length;
  const skip = { kind: 0, name: 0 };
  for await (const line of createInterface({ input: createReadStream(src), crlfDelay: Infinity })) {
    const s = line.replace(/^\x1e/, "").trim();
    if (!s) continue;
    const f = JSON.parse(s), t = f.properties ?? {}, c = f.geometry && mid(f.geometry);
    if (!c) continue;
    const k = kindOf(t);
    if (!k) { skip.kind++; continue; }
    const ko = t["name:ko"] || t.name || t.brand;
    if (!ko) { skip.name++; continue; }
    all.push({ k, lat: c[1], lon: c[0], n: { ko, en: t["name:en"] || (HAN.test(ko) ? "" : ko), zh: t["name:zh-Hans"] || t["name:zh"] || "", ja: t["name:ja"] || "" } });
  }
  for (const p of all) {
    // 한국어 이름이 한글이 아니면(영문 상호) 그대로가 간판
    const n = p.n, o = {};
    for (const l of ["ko", "en", "zh", "ja"]) o[l] = trim(n[l]);
    if (l2(o.zh) || l2(o.ja)) for (const l of ["zh", "ja"]) if (HAN.test(o[l])) o[l] = "";
    if (HAN.test(o.en)) o.en = "";
    if (!HAN.test(o.ko)) for (const l of ["en", "zh", "ja"]) o[l] ||= o.ko;
    fillNames(o);
    for (const l of ["en", "zh", "ja"]) o[l] = trim(o[l]) || o.en || o.ko;
    p.n = o;
  }
  await mkdir(join(ROOT, "public/signs"), { recursive: true });
  let total = 0;
  const low = [];
  for (const a of AREAS) {
    const got = [];
    for (const p of all) {
      if (!inBox(p, a.bbox) || nameKey(p.n.ko).length < 1 || p.n.ko.length > 28) continue;
      if (got.some((q) => distM(p, q) < (nameKey(p.n.ko) === nameKey(q.n.ko) ? 60 : 25) && likeName(p.n.ko, q.n.ko))) continue;
      got.push(p);
    }
    const rows = got.map(({ n, k, lat, lon }) => [n.ko, n.en === n.ko ? "" : n.en, n.zh === n.en ? "" : n.zh, n.ja === n.en ? "" : n.ja, k, +lat.toFixed(6), +lon.toFixed(6)]);
    await writeFile(join(ROOT, `public/signs/${a.id}.json`), `{"v":1,"src":"© OpenStreetMap contributors (ODbL), 한국관광공사, 소상공인시장진흥공단","s":[\n${rows.map((r) => JSON.stringify(r)).join(",\n")}\n]}\n`);
    total += rows.length;
    if (rows.length < 40) low.push(`${a.id} ${rows.length}`);
  }
  console.log(`간판 ${total}곳 (우리 지도 ${own}, OSM ${all.length - own}; 뺀 것 종류 ${skip.kind}, 이름 없음 ${skip.name}). 적은 지역: ${low.join(", ")}`);
}
const l2 = (s) => HAN.test(s ?? "");

if (process.argv[1] === fileURLToPath(import.meta.url))
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
