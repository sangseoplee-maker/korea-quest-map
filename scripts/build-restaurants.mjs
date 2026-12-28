#!/usr/bin/env node
/**
 * 식당 모으기 (OpenStreetMap) → public/restaurants.json  (지도 '먹거리' 핀)
 *
 * - 지역(src/data/areas.json) 안의 amenity=restaurant 중 이름 있는 곳
 * - 프랜차이즈·구내식당·카페는 빼고, 한식·외국어 이름·웹사이트·영업시간이 있는 곳을 앞으로
 * - 지역마다 MAX_PER_AREA곳까지 (지도가 식당으로 덮이지 않게)
 * - 영어·중국어·일본어 이름이 없으면 번역(scripts/translate.mjs: DeepL → Google), 지난 결과는 다시 번역하지 않음
 * - 영업 확인: 소상공인시장진흥공단 상가정보(scripts/lib/shops.mjs)에 있는 집을 앞으로, 문 닫은 곳(scripts/shops-closed.json)은 뺌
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
import { closedIds, fillArea, foodPins, seenIds, SHOPS_SRC, tryShops } from "./lib/shops.mjs";
import { RESTAURANT_NAMES } from "../src/data/restaurantNames.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "restaurants.json");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const UA = "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)";
const INPUT = process.argv.includes("--input") ? process.argv[process.argv.indexOf("--input") + 1] : null;
const MAX_PER_AREA = Number(process.env.RESTAURANTS_PER_AREA || 60);
const MIN_PER_AREA = 20; // 관광공사·미쉐린 등 다른 먹거리 핀까지 합쳐서
const inBox = (p, [s, w, n, e]) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e;
const areaOf = (p) => AREAS.find((a) => inBox(p, a.bbox))?.id;
const distM = (a, b) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);
const nk = (s) => String(s || "").replace(/\s|\(.*?\)|[·.,'’-]/g, "").toLowerCase();
const r6 = (v) => +Number(v).toFixed(6);

// 프랜차이즈 (어디서나 볼 수 있어 관광 지도에서는 뺌)
const CHAIN =
  /맥도날드|mcdonald|롯데리아|lotteria|버거킹|burger\s?king|kfc|맘스터치|mom'?s\s?touch|서브웨이|써브웨이|subway|쉐이크쉑|shake\s?shack|노브랜드\s?버거|프랭크\s?버거|도미노|domino|피자헛|pizza\s?hut|미스터\s?피자|파파존스|papa\s?john|피자스쿨|반올림피자|7번가피자|청년피자|본죽|본도시락|본비빔밥|김밥천국|김가네|고봉민|바르다\s?김선생|한솥|이삭토스트|isaac|교촌|kyochon|bbq|bhc|굽네|goobne|네네치킨|처갓집|페리카나|호식이|60계|자담치킨|푸라닭|노랑통닭|땅땅치킨|멕시카나|또래오래|아웃백|outback|빕스|vips|애슐리|ashley|쿠우쿠우|명륜진사|새마을식당|한신포차|홍콩반점|역전우동|롤링파스타|빽보이|백종원|원할머니|놀부|채선당|샤브올데이|두끼|신전떡볶이|엽기떡볶이|동대문엽기|죠스떡볶이|국대떡볶이|청년다방|배떡|하남돼지집|이차돌|봉추찜닭|역전할머니|명랑핫도그|홍루이젠|봉구스|코바코|마라공방|라화쿵부|탕화쿵푸|미즈컨테이너|매드포갈릭|mad\s?for\s?garlic|돈까스클럽|사보텐|saboten|아비꼬|coco\s?ichibanya|코코이찌방야|요시노야|yoshinoya|스시로|sushiro|쿠우|bonchon|본촌|하이디라오|haidilao|육쌈냉면|봉피양|bongpiyang|bhc치킨|bbq치킨|진대감|생생돈까스|오봉도시락|토마토도시락|김밥나라|김밥왕|명동할머니국수/i;
// 관광객이 찾는 식당이 아닌 곳 (카페는 build-cafes 쪽)
const NOT_FOOD = /구내식당|직원식당|사내식당|학생식당|학식|교직원|기숙사|급식|구내|매점|푸드코트|food\s?court|웨딩|뷔페\s?홀|연회|예식|컨벤션|장례|병원|교회|성당|학원|대학교|주식회사|\(주\)|㈜|편의점|마트|정육점|반찬|도시락\s?배달|케이터링|catering|카페|cafe|coffee|커피|베이커리|bakery|빵집|디저트|dessert/i;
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
const mealScore = (r) => (r.mid !== "한식" && r.mid !== "중식") || !(r.kind in MEAL) || CHAIN.test(r.n) || NOT_FOOD.test(r.n) || NOT_MEAL.test(r.n) || /\S점$/.test(r.n) ? -1 : MEAL[r.kind] + (LOCAL.test(r.n) ? 3 : 0);

/** OSM cuisine 태그 → 앱에서 쓸 짧은 갈래 (첫 번째 값) */
function cuisineOf(t) {
  const c = String(t.cuisine || "").split(/[;,]/)[0].trim().toLowerCase();
  return c || undefined;
}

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
    if (CHAIN.test(all) || t["brand:wikidata"]) {
      report.dropped.chain++;
      continue;
    }
    if (NOT_FOOD.test(all) || t.access === "private") {
      report.dropped.notFood++;
      continue;
    }
    const addr = t["addr:full"] || [t["addr:district"], t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ");
    // 상가정보에 있으면 영업 중인 집 → 앞으로, OSM에 주소가 없으면 그 주소로
    const hit = shops?.find(p, [n.ko], addr);
    cand.push({ id, area, n, lat: r6(p.lat), lon: r6(p.lon), addr: addr || hit?.road || undefined, cu: cuisineOf(t), ok: !!hit || (!shops && !!seen[id]), s: score(t, n) + (hit || (!shops && seen[id]) ? 6 : 0) });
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
  for (const a of AREAS) {
    const list = kept.filter((c) => c.area === a.id);
    report.dropped.cap += Math.max(0, list.length - MAX_PER_AREA);
    const top = list.slice(0, MAX_PER_AREA);
    out.push(...top);
    report.confirmed += top.filter((c) => c.ok).length;
    // 드문 지역 채우기 (상가정보를 못 받은 날은 지난번에 채운 곳 그대로)
    if (!shops) {
      out.push(...(prev.restaurants ?? []).filter((c) => c.id.startsWith("sh-") && c.area === a.id).map((c) => ({ ...c, n: { ko: c.n.ko } })));
      continue;
    }
    const have = [...out.map((c) => ({ names: [c.n.ko], lat: c.lat, lon: c.lon })), ...pins]; // 겹친 이웃 지역에서 이미 채운 곳도
    const count = out.filter((c) => inBox(c, a.bbox)).length + pins.filter((x) => x.cat === "food" && inBox(x, a.bbox)).length;
    const more = fillArea(shops, a, have, MIN_PER_AREA - count, mealScore);
    out.push(...more.map((r) => ({ id: `sh-${r.id}`, area: a.id, n: { ko: r.n }, lat: r.lat, lon: r.lon, addr: r.road || undefined, cu: r.mid === "중식" ? "chinese" : "korean" })));
    if (more.length) report.filled[a.id] = more.map((r) => `${r.n} [${r.kind}] ${r.road}`);
  }

  // 외국어 이름: OSM → 직접 옮긴 이름(src/data/restaurantNames.mjs) → 번역 저장소 → 번역기 → (영어만) 로마자
  for (const c of out) {
    const h = RESTAURANT_NAMES[c.n.ko];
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

  const clean = out.map(({ s, ok, ...c }) => {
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
