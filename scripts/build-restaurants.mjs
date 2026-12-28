#!/usr/bin/env node
/**
 * 식당 모으기 (OpenStreetMap) → public/restaurants.json  (지도 '먹거리' 핀)
 *
 * - 지역(src/data/areas.json) 안의 amenity=restaurant 중 이름 있는 곳
 * - 프랜차이즈·구내식당·카페는 빼고, 한식·외국어 이름·웹사이트·영업시간이 있는 곳을 앞으로
 * - 지역마다 MAX_PER_AREA곳까지 (지도가 식당으로 덮이지 않게)
 * - 영어·중국어·일본어 이름이 없으면 번역(scripts/translate.mjs: DeepL → Google), 지난 결과는 다시 번역하지 않음
 * - 영업 확인: 소상공인시장진흥공단 상가정보(scripts/lib/shops.mjs)에 있는 집을 앞으로, 문 닫은 곳(scripts/shops-closed.json)은 뺌
 * - 사람이 고른 식당(src/data/foodPicks.json, scripts/pick-restaurants.mjs가 만듦)은 상한과 따로 모두 넣음. 이미 있는 곳과 겹치면 하나만
 * - 먹거리 핀이 MIN_PER_AREA곳이 안 되는 지역은 상가정보에서 채움 (id가 sh- 로 시작, 체인·술집·배달 음식 빼고 그 고장 음식 먼저)
 * OpenStreetMap 데이터는 ODbL — 앱 카드에 출처(OpenStreetMap 기여자)를 표시.
 * (캐치테이블·카카오·네이버 같은 업체 목록은 약관상 긁거나 저장하지 않음 — 카드에서 검색 링크로만)
 *
 *   node scripts/build-restaurants.mjs
 *   node scripts/build-restaurants.mjs --input osm.json   # 저장된 Overpass 응답으로 (오프라인 시험)
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lookup, translateMissing, translatorName } from "./translate.mjs";
import { romanize } from "./romanize.mjs";
import { CHAIN, NOT_FOOD } from "./lib/foodRules.mjs";
import { closedIds, distM as metres, fillArea, foodPins, likeName, saveShopKinds, seenIds, SHOPS_SRC, tryShops } from "./lib/shops.mjs";
import { PICK_NAMES, RESTAURANT_NAMES } from "../src/data/restaurantNames.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "restaurants.json");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const UA = "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)";
const PICKS = JSON.parse(await readFile(join(ROOT, "src", "data", "foodPicks.json"), "utf8").catch(() => '{"picks":{}}')).picks;
const INPUT = process.argv.includes("--input") ? process.argv[process.argv.indexOf("--input") + 1] : null;
const MAX_PER_AREA = Number(process.env.RESTAURANTS_PER_AREA || 60);
const MIN_PER_AREA = 20; // 관광공사·미쉐린 등 다른 먹거리 핀까지 합쳐서
const inBox = (p, [s, w, n, e]) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e;
const areaOf = (p) => AREAS.find((a) => inBox(p, a.bbox))?.id;
const distM = (a, b) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);
const nk = (s) => String(s || "").replace(/\s|\(.*?\)|[·.,'’-]/g, "").toLowerCase();
const r6 = (v) => +Number(v).toFixed(6);

async function get(url, opt = {}) {
  const res = await fetch(url, { ...opt, headers: { "User-Agent": UA, ...(opt.headers || {}) }, signal: AbortSignal.timeout(120000) });
  if (!res.ok) throw new Error(`${res.status} ${url.slice(0, 80)}`);
  return res;
}
const MIRRORS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
async function overpass(q) {
  let last;
  for (const url of MIRRORS) {
    try {
      const res = await get(url, { method: "POST", body: new URLSearchParams({ data: q }), headers: { "Content-Type": "application/x-www-form-urlencoded" } });
      return (await res.json()).elements ?? [];
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

async function osm() {
  if (INPUT) return JSON.parse(await readFile(INPUT, "utf8")).elements ?? [];
  const parts = AREAS.map(({ bbox: [s, w, n, e] }) => {
    const b = `(${s},${w},${n},${e})`;
    return `nwr["amenity"="restaurant"]["name"]${b};`;
  }).join("");
  return overpass(`[out:json][timeout:180];(${parts});out center tags;`);
}

const pos = (el) => ({ lat: el.lat ?? el.center?.lat, lon: el.lon ?? el.center?.lon });
const names = (t) => ({ ko: t["name:ko"] || t.name, en: t["name:en"], zh: t["name:zh"] || t["name:zh-Hans"] || t["name:zh-CN"], ja: t["name:ja"] });

function score(t, n) {
  let s = 0;
  if (n.en) s += 3;
  if (n.zh) s += 1;
  if (n.ja) s += 1;
  if (t.wikidata || t.wikipedia) s += 4;
  if (t.website || t["contact:website"] || t["contact:instagram"]) s += 2;
  if (t.opening_hours) s += 1;
  if (t["addr:street"] || t["addr:full"]) s += 1;
  if (t.phone || t["contact:phone"]) s += 1;
  // 서울에 온 여행자가 많이 찾는 한식은 조금 앞으로
  if (/korean|bbq|barbecue|noodle|soup/.test(t.cuisine || "") || /한식|갈비|불고기|삼겹|냉면|국밥|칼국수|곱창|막창|닭갈비|족발|보쌈|비빔밥|한정식|떡볶이|순대|만두|해장국|설렁탕|감자탕|찜닭|전집|막걸리/.test(n.ko)) s += 2;
  return s;
}

// 가게가 드문 지역을 채울 때: 여행자가 찾는 그 고장 음식 이름이 든 집이 먼저, 식사하는 집만
const LOCAL = /물회|막국수|순두부|초당|황태|섭국|장칼국수|옹심이|오징어|아바이|생선|곰치|대게|홍게|전복|해녀|갈치|고등어|흑돼지|돔베|고기국수|보말|성게|몸국|해장국|밀면|돼지국밥|재첩|복국|복집|장어|조개|파전|산채|한정식|칼국수|국밥|두부|메밀|게장|조림|매운탕|해물|시골|향토|토속/;
const MEAL = { "백반/한정식": 2, 횟집: 2, "해산물 구이/찜": 2, "국/탕/찌개류": 2, "국수/칼국수": 2, "냉면/밀면": 2, "돼지고기 구이/찜": 1, "소고기 구이/찜": 1, "닭/오리고기 구이/찜": 1, "전/부침개": 1, "복 요리 전문": 1, "기타 한식 음식점": 1, 중국집: 0.5 };
const NOT_MEAL = /포차|호프|주점|노래|단란|유흥|펜션|민박|모텔|호텔|리조트|콘도|골프|휴게소|도시락|족발|보쌈|치킨|통닭|피자|떡볶이|출장|식자재|유통|상회|수산$|농원|농장|영농|조합|법인|푸드|식품|개발|함바|그릴$|케이터링|술$|번길$/;
// 사람이 고른 곳의 갈래 (상가정보 업종 → OSM에서 쓰는 말)
const CUISINE = { 한식: "korean", 중식: "chinese", 일식: "japanese", 서양식: "western", 동남아시아: "asian" };
const mealScore = (r) => (r.mid !== "한식" && r.mid !== "중식") || !(r.kind in MEAL) || CHAIN.test(r.n) || NOT_FOOD.test(r.n) || NOT_MEAL.test(r.n) || /\S점$/.test(r.n) ? -1 : MEAL[r.kind] + (LOCAL.test(r.n) ? 3 : 0);

/** OSM cuisine 태그 (셋까지) — 요리 분류는 scripts/build-foodkinds.mjs가 이름·업종과 함께 보고 정함 */
const cuisineOf = (t) => String(t.cuisine || "").toLowerCase().split(/[;,]/).map((x) => x.trim()).filter(Boolean).slice(0, 3).join(";") || undefined;

// 번역기가 없을 때: 흔한 말은 영어로, 나머지는 로마자 ("카페 달" → "Cafe Dal", "○○점" 지점 표시는 뺌)
const WORDS = [[/식당/g, " Restaurant "], [/막국수/g, " Makguksu "], [/고기국수/g, " Gogi-guksu "], [/물회/g, " Mulhoe "], [/순두부/g, " Sundubu "], [/손두부|두부/g, " Tofu "], [/해장국/g, " Haejangguk "], [/생선구이/g, " Grilled Fish "], [/해물탕|해물/g, " Seafood "], [/장칼국수/g, " Jang-kalguksu "], [/흑돼지/g, " Black Pork "], [/밀면/g, " Milmyeon "], [/전복죽/g, " Abalone Porridge "], [/전복/g, " Abalone "], [/갈치/g, " Galchi "], [/회관/g, " Hoegwan "], [/가든/g, " Garden "], [/밥상/g, " Bapsang "], [/분식/g, " Bunsik "], [/한정식/g, " Hanjeongsik "], [/칼국수/g, " Kalguksu "], [/냉면/g, " Naengmyeon "], [/국수/g, " Noodles "], [/갈비/g, " Galbi "], [/삼겹살/g, " Samgyeopsal "], [/곱창/g, " Gopchang "], [/국밥/g, " Gukbap "], [/치킨/g, " Chicken "], [/김밥/g, " Gimbap "], [/떡볶이/g, " Tteokbokki "], [/만두/g, " Dumplings "], [/족발/g, " Jokbal "], [/보쌈/g, " Bossam "], [/횟집/g, " Sashimi "], [/초밥|스시/g, " Sushi "], [/돈까스|돈가스/g, " Tonkatsu "], [/라멘/g, " Ramen "], [/우동/g, " Udon "], [/반점/g, " Chinese Restaurant "], [/피자/g, " Pizza "], [/파스타/g, " Pasta "], [/버거/g, " Burger "]];
function latinName(ko) {
  // 이름 안에 영문 표기가 있으면 그것을 씀 ("도바(DOBA)" → "DOBA")
  const lat = String(ko).match(/[A-Za-z][A-Za-z0-9 .&'’-]{2,}/g)?.sort((a, b) => b.length - a.length)[0]?.trim();
  if (lat && lat.length >= 3) return lat;
  let s = String(ko).replace(/\s+\S*점$/, "");
  for (const [re, w] of WORDS) s = s.replace(re, w);
  return romanize(s.replace(/\s{2,}/g, " ").trim());
}

async function main() {
  let prev = {};
  try {
    prev = JSON.parse(await readFile(OUT, "utf8"));
  } catch {
    /* 처음 */
  }
  const report = { at: new Date().toISOString(), osm: "", translator: translatorName() || "없음 (저장된 번역만)", kept: 0, byArea: {}, dropped: { chain: 0, notFood: 0, closed: 0, dup: 0, cap: 0 }, translate: {}, sample: {} };
  let els;
  try {
    els = await osm();
    report.osm = `${els.length}개 받음`;
  } catch (e) {
    report.osm = `오류: ${String(e.message).slice(0, 120)} — 지난 결과 유지`;
    console.log(JSON.stringify(report, null, 1));
    if (prev.restaurants) return; // 받지 못하면 지난 파일 그대로
    throw e;
  }

  const closed = await closedIds(), seen = await seenIds();
  const shops = await tryShops(AREAS, (report.shops = {}));
  report.confirmed = 0;
  const cand = [];
  for (const el of els) {
    const t = el.tags ?? {};
    const p = pos(el);
    const n = names(t);
    if (!p.lat || !p.lon || !n.ko) continue;
    const area = areaOf(p);
    if (!area) continue;
    const id = `rs-${el.type[0]}${el.id}`;
    if (closed.has(id) || t.disused === "yes" || t["disused:amenity"] || t["disused:shop"] || t.opening_hours === "closed") {
      report.dropped.closed++;
      continue;
    }
    const all = [t.name, t["name:ko"], t["name:en"], t.brand, t["brand:ko"], t["brand:en"]].filter(Boolean).join(" ");
    if (!(id in PICKS) && (CHAIN.test(all) || t["brand:wikidata"])) {
      report.dropped.chain++;
      continue;
    }
    if ((!(id in PICKS) && NOT_FOOD.test(all)) || t.access === "private") {
      report.dropped.notFood++;
      continue;
    }
    const addr = t["addr:full"] || [t["addr:district"], t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ");
    // 상가정보에 있으면 영업 중인 집 → 앞으로, OSM에 주소가 없으면 그 주소로
    const hit = shops?.find(p, [n.ko], addr);
    cand.push({ id, area, n, lat: r6(p.lat), lon: r6(p.lon), addr: addr || hit?.road || undefined, cu: cuisineOf(t), kind: hit?.kind, ok: !!hit || (!shops && !!seen[id]), pick: id in PICKS || (hit?.id ?? seen[id]) in PICKS, s: score(t, n) + (hit || (!shops && seen[id]) ? 6 : 0) });
  }
  // 같은 식당(노드·건물 둘 다 있음)은 하나만
  cand.sort((a, b) => b.s - a.s);
  const kept = [];
  for (const c of cand) {
    if (kept.some((x) => distM(x, c) < 40 && nk(x.n.ko) === nk(c.n.ko))) {
      report.dropped.dup++;
      continue;
    }
    kept.push(c);
  }
  // 지역마다 상한
  const out = [], pins = await foodPins();
  report.filled = {};
  // 사람이 고른 곳: OSM에 있으면 그 핀을 상한과 상관없이, 없으면 상가정보로. 관광공사·미쉐린·카페 핀으로 이미 있으면 뺌
  const cafes = JSON.parse(await readFile(join(ROOT, "public", "cafes.json"), "utf8").catch(() => '{"cafes":[]}')).cafes ?? [];
  const mine = [], others = [...pins, ...cafes.map((c) => ({ names: [c.n.ko], lat: c.lat, lon: c.lon }))], same = (names, p, r) => metres(p, r) < 150 && names.some((n) => likeName(n, r.n, metres(p, r) < 40));
  report.picks = { all: Object.keys(PICKS).length, osm: 0, added: 0, already: [], gone: [] };
  for (const [id, name] of Object.entries(PICKS)) {
    if (id.startsWith("rs-")) {
      const c = kept.find((c) => c.id === id);
      if (c) report.picks.osm++, (c.nm = PICK_NAMES[name]);
      else report.picks.gone.push(name);
      continue;
    }
    const old = !shops && (prev.restaurants ?? []).find((c) => c.id === `sh-${id}`);
    const row = shops ? shops.ids.get(id) : old && { id, n: name, lat: old.lat, lon: old.lon, road: old.addr, cu: old.cu };
    if (!row || closed.has(`sh-${id}`)) {
      if (shops) report.picks.gone.push(name);
      continue;
    }
    const twin = kept.find((c) => same([c.n.ko], c, row));
    if (others.some((x) => same(x.names, x, row))) {
      if (twin) twin.pick = false;
      report.picks.already.push(name);
    } else if (twin) {
      report.picks.osm++;
      twin.pick = true;
      twin.nm = { ...PICK_NAMES[name], ko: undefined };
    }
    else if (areaOf(row) && !mine.some((c) => same([c.n.ko], c, row))) mine.push({ id: `sh-${id}`, area: areaOf(row), n: { ko: name }, nm: PICK_NAMES[name], lat: row.lat, lon: row.lon, addr: row.road || undefined, cu: row.cu ?? CUISINE[row.mid], kind: row.kind });
  }
  report.picks.added = mine.length;
  for (const a of AREAS) {
    const list = kept.filter((c) => c.area === a.id), top = list.slice(0, MAX_PER_AREA), hand = mine.filter((c) => c.area === a.id);
    const more = [...list.slice(MAX_PER_AREA).filter((c) => c.pick), ...hand]; // 상한 밖으로 더 넣는 곳 (아래 '드문 지역' 셈에도 안 들어감)
    more.forEach((c) => (c.more = true));
    report.dropped.cap += list.length - top.length - (more.length - hand.length);
    out.push(...top, ...more);
    report.confirmed += top.filter((c) => c.ok).length;
    // 드문 지역 채우기 (상가정보를 못 받은 날은 지난번에 채운 곳 그대로)
    if (!shops) {
      out.push(...(prev.restaurants ?? []).filter((c) => c.id.startsWith("sh-") && c.area === a.id && !hand.some((h) => h.id === c.id)).map((c) => ({ ...c, n: { ko: c.n.ko } })));
      continue;
    }
    const have = [...out.map((c) => ({ names: [c.n.ko], lat: c.lat, lon: c.lon })), ...pins]; // 겹친 이웃 지역에서 이미 채운 곳도
    const count = out.filter((c) => !c.more && inBox(c, a.bbox)).length + pins.filter((x) => x.cat === "food" && inBox(x, a.bbox)).length;
    const fill = fillArea(shops, a, have, MIN_PER_AREA - count, mealScore);
    out.push(...fill.map((r) => ({ id: `sh-${r.id}`, area: a.id, n: { ko: r.n }, lat: r.lat, lon: r.lon, addr: r.road || undefined, cu: r.mid === "중식" ? "chinese" : "korean", kind: r.kind })));
    if (fill.length) report.filled[a.id] = fill.map((r) => `${r.n} [${r.kind}] ${r.road}`);
  }

  // 외국어 이름: OSM → 직접 옮긴 이름(src/data/restaurantNames.mjs) → 번역 저장소 → 번역기 → (영어만) 로마자
  for (const c of out) {
    const h = c.nm ?? RESTAURANT_NAMES[c.n.ko];
    for (const l of ["en", "zh", "ja"]) if (!c.n[l] && h?.[l]) c.n[l] = h[l];
  }
  const need = out.filter((c) => ["en", "zh", "ja"].some((l) => !c.n[l])).map((c) => c.n.ko);
  report.translate = await translateMissing(need);
  report.romanized = [];
  for (const c of out) {
    for (const l of ["en", "zh", "ja"]) if (!c.n[l]) c.n[l] = lookup(c.n.ko, l) || undefined;
    if (!c.n.en && /[가-힣]/.test(c.n.ko)) {
      c.n.en = latinName(c.n.ko);
      report.romanized.push(c.n.ko);
    }
  }

  for (const c of out) c.n.ko = c.nm?.ko ?? c.n.ko; // 상가정보에 어색하게 적힌 상호는 간판 이름으로

  if (shops) await saveShopKinds(Object.fromEntries(out.map((c) => [c.id, c.kind])));
  const clean = out.map(({ s, ok, pick, nm, more, kind, ...c }) => {
    c.n = Object.fromEntries(Object.entries(c.n).filter(([, x]) => x));
    return Object.fromEntries(Object.entries(c).filter(([, x]) => x != null && x !== ""));
  });
  report.kept = clean.length;
  report.byArea = Object.fromEntries(AREAS.map((a) => [a.id, clean.filter((c) => c.area === a.id).length]));
  report.sample = Object.fromEntries(AREAS.map((a) => [a.id, clean.filter((c) => c.area === a.id).slice(0, 15).map((c) => `${c.n.ko} / ${c.n.en ?? "-"}`)]));
  console.log(JSON.stringify(report, null, 1));
  await writeFile(OUT, JSON.stringify({ v: 1, updated: new Date().toISOString().slice(0, 10), src: `OpenStreetMap contributors (ODbL), ${SHOPS_SRC}`, restaurants: clean }));
  await writeFile(join(ROOT, "scripts", "restaurants-report.json"), JSON.stringify(report, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
