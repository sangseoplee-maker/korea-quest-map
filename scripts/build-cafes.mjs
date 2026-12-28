#!/usr/bin/env node
/**
 * 카페·찻집·베이커리·디저트 모으기 (OpenStreetMap) → public/cafes.json  (지도 '☕ 카페·디저트' 칩)
 *
 * - 지역(src/data/areas.json) 안의 카페(amenity=cafe), 빵집(shop=bakery·pastry), 디저트(amenity=ice_cream, shop=confectionery·chocolate) 중 이름 있는 곳
 * - 갈래(커피·찻집 / 베이커리 / 디저트)는 이름·태그·상가정보 업종으로 나누고(scripts/lib/foodKinds.mjs), 갈래마다 따로 상한·채우기(LINES)
 * - 프랜차이즈·스터디카페·키즈카페 같은 곳은 빼고, 외국어 이름·웹사이트·영업시간이 있는 곳을 앞으로
 * - 지역마다 갈래별 상한까지 (지도가 카페로 덮이지 않게)
 * - 영어·중국어·일본어 이름이 없으면 번역(scripts/translate.mjs: DeepL → Google), 지난 결과는 다시 번역하지 않음
 * - 영업 확인: 소상공인시장진흥공단 상가정보(scripts/lib/shops.mjs)에 있는 집을 앞으로, 문 닫은 곳(scripts/shops-closed.json)은 뺌
 * - 핀이 갈래별 최소 수가 안 되는 지역은 상가정보에서 채움 (id가 sh- 로 시작, 체인·무인 가게 뺌)
 * OpenStreetMap 데이터는 ODbL — 앱 카드에 출처(OpenStreetMap 기여자)를 표시.
 *
 *   node scripts/build-cafes.mjs
 *   node scripts/build-cafes.mjs --input osm.json   # 저장된 Overpass 응답으로 (오프라인 시험)
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lookup, translateMissing, translatorName } from "./translate.mjs";
import { romanize } from "./romanize.mjs";
import { closedIds, fillArea, foodPins, nameKey, saveShopKinds, seenIds, SHOPS_SRC, tryShops } from "./lib/shops.mjs";
import { foodKinds, groupOf } from "./lib/foodKinds.mjs";
import { CAFE_NAMES } from "../src/data/cafeNames.mjs";
import { CAFE_PICKS } from "../src/data/cafePicks.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "cafes.json");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const UA = "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)";
const INPUT = process.argv.includes("--input") ? process.argv[process.argv.indexOf("--input") + 1] : null;
// 갈래마다 지역 상한과, 관광공사 등 다른 핀까지 합쳐 이만큼은 있게 채우는 수
const LINES = { cafe: { max: 60, min: 15 }, bakery: { max: 25, min: 8 }, dessert: { max: 20, min: 6 } };
const lineOf = (k) => (groupOf(k.split(",")[0]) === "bakery" ? "bakery" : groupOf(k.split(",")[0]) === "dessert" ? "dessert" : "cafe");
const inBox = (p, [s, w, n, e]) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e;
const areaOf = (p) => AREAS.find((a) => inBox(p, a.bbox))?.id;
const distM = (a, b) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);
const nk = (s) => String(s || "").replace(/\s|\(.*?\)|[·.,'’-]/g, "").toLowerCase();
const r6 = (v) => +Number(v).toFixed(6);

// 프랜차이즈 (어디서나 볼 수 있어 관광 지도에서는 뺌)
const CHAIN =
  /메머드|cafe ?bene|고망고|커피니$|스타벅스|starbucks|투썸|twosome|이디야|ediya|메가\s?(mgc\s?)?커피|mega\s?coffee|컴포즈|compose|빽다방|paik|할리스|hollys|커피빈|coffee\s?bean|파스쿠찌|pascucci|엔제리너스|angel-?in-?us|탐앤탐스|tom\s?n\s?toms|폴바셋|paul\s?bassett|더벤티|the\s?venti|매머드|mammoth|공차|gong\s?cha|커피에반하다|요거프레소|카페베네|caffe\s?bene|드롭탑|dropttop|파리바게[뜨트]|paris\s?baguette|뚜레쥬르|tous\s?les\s?jours|던킨|dunkin|크리스피|krispy|배스킨|baskin|설빙|sulbing|하삼동|더리터|the\s?liter|감성커피|만랩|텐퍼센트|10%|커피나무|토프레소|셀렉토|selecto|달콤커피|dal\.?komm|커피스미스|coffeesmith|블루샥|bluesharck|읍천리|청년다방|우지커피|빈스빈스|카페\s?일분|나이스카페|백억커피|팔공티|쥬씨|juicy|와플대학|요아정|벤티프레소|더착한커피|그라찌에|grazie|커피온리|매머드익스프레스|이디아|메가\s?엠지씨|mgc\s?coffee|con?pose\s?coffee|더착한\s?커피|zoo\s?coffee|주커피|파리\s?ㄱ?\s?크라상|paris\s?croissant|카페\s?드림|아이엠티|조앤더주스|joe\s?(&|and)?\s?the\s?juice|커피나인|빵어니스타|베스킨|배스킨|baskin|앤티\s?앤|auntie\s?anne|고디바|godiva|디저트\s?39|dessert\s?39|빚은|요거트\s?월드|하겐다즈|h[aä]+gen|나뚜루|파스퇴르/i;
// 관광객이 찾는 카페가 아닌 곳
const NOT_CAFE = /치킨|souvenir|족욕|자활|이벤트홀|야놀자|지원센터|협회|지회|트레이딩|trading|할인|벌툰|호프|(?<!제)주점|카지노|casino|더진국|스터디|study|독서실|키즈|kids|룸\s?카페|멀티방|pc\s?방|피시방|보드\s?게임|board\s?game|만화|코믹|무인|셀프|self|인형|오락|노래|사주|타로|tarot|꽃집|플라워|플로리스트|편의점|마트|약국|병원|교회|성당|학원|대학교|구내|매점|사내|휴게소|연습실|홈스테이|게스트\s?하우스|사무소|건축|버거|반미|타코|스타일난다|플레이존|시니어|주식회사|\(주\)|㈜|델리\s?마켓|은행|전산센터|금융타워|롯데호텔|고로케|명상/i;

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
    return `nwr["amenity"="cafe"]["name"]${b};nwr["amenity"="ice_cream"]["name"]${b};nwr["shop"~"^(bakery|pastry|confectionery|chocolate)$"]["name"]${b};`;
  }).join("");
  return overpass(`[out:json][timeout:180];(${parts});out center tags;`);
}

const pos = (el) => ({ lat: el.lat ?? el.center?.lat, lon: el.lon ?? el.center?.lon });
const names = (t) => ({ ko: t["name:ko"] || t.name, en: t["name:en"], zh: t["name:zh"] || t["name:zh-Hans"] || t["name:zh-CN"], ja: t["name:ja"] });

function score(t, n) {
  let s = 0;
  const h = CAFE_NAMES[n.ko]; // 직접 옮겨 둔 이름도 외국어 이름이 있는 것으로 침
  if (n.en || h?.en) s += 3;
  if (n.zh || h?.zh) s += 1;
  if (n.ja || h?.ja) s += 1;
  if (t.wikidata || t.wikipedia) s += 4;
  if (t.website || t["contact:website"] || t["contact:instagram"]) s += 2;
  if (t.opening_hours) s += 1;
  if (t["addr:street"] || t["addr:full"]) s += 1;
  if (t.cuisine === "coffee_shop" || /로스터|roaster|베이커리|bakery|티하우스|찻집|한옥/i.test(Object.values(n).join(" "))) s += 1;
  return s;
}

// 번역기가 없을 때: 흔한 말은 영어로, 나머지는 로마자 ("카페 달" → "Cafe Dal", "○○점" 지점 표시는 뺌)
const WORDS = [[/커피/g, " Coffee "], [/[카까]페/g, " Cafe "], [/베이커리/g, " Bakery "], [/로스터스|로스터리/g, " Roasters "], [/다방/g, " Dabang "], [/찻집/g, " Teahouse "], [/빵집/g, " Bakery "], [/제과(점)?/g, " Bakery "], [/디저트/g, " Dessert "], [/라운지/g, " Lounge "]];
function latinName(ko) {
  // 이름 안에 영문 표기가 있으면 그것을 씀 ("도바(DOBA)" → "DOBA")
  const lat = String(ko).match(/[A-Za-z][A-Za-z0-9 .&'’-]{2,}/g)?.sort((a, b) => b.length - a.length)[0]?.trim();
  if (lat && lat.length >= 3) return lat;
  let s = String(ko).replace(/\s+\S*점$/, "");
  for (const [re, w] of WORDS) s = s.replace(re, w);
  return romanize(s.replace(/\s{2,}/g, " ").trim());
}

// 카페가 드문 지역을 채울 때: 이름에 카페·커피·빵집이라고 적힌 곳만 (업종만 카페인 곳은 무엇인지 알 수 없어서)
const CAFE_WORD = /카페|까페|커피|coffee|cafe|로스터|베이커리|제과|빵|찻집|다원|티하우스|디저트/i;
const NICE = /로스터|베이커리|한옥|책방|서점|바다|오션|해변|등대|정원|갤러리|찻집|다원|공방|수제/;
const NOT_NICE = /만화|무인|푸드|식품|유통|펜션|민박|호텔|모텔|리조트|휴게소|조합|법인|농장|학교|교회|병원|주유소|마트|편의|PC|당구|골프|노래|애견|키즈|스터디|케이터링|몰$|청소년|체험|쥬스|핫도그|스크린|(카페.*){2}/i;
const cafeScore = (r) => r.kind !== "카페" || lineOf(kindsOf(r)) !== "cafe" || !CAFE_WORD.test(r.n) || CHAIN.test(r.n) || NOT_CAFE.test(r.n) || NOT_NICE.test(r.n) || /\S점$/.test(r.n.replace(/제과점$/, "")) ? -1 : 1 + (NICE.test(r.n) ? 2 : 0);
// 빵집·디저트로 채울 곳: 이름에 무엇을 파는지 적힌 곳만
const BAKERY_WORD = /베이커리|브레드|제과|과자점|빵|블랑제|파티|바게[뜨트]|베이글|식빵|도[넛너]|꽈배기|고로케|찐빵|만쥬|호두/;
const DESSERT_WORD = /디저트|케이크|케익|마카롱|쿠키|타르트|와플|크레페|초콜릿|초콜렛|쇼콜라|젤라[또토]|아이스크림|빙수|떡|한과|약과|강정|오메기|푸딩|스콘|구움과자/;
const SWEET_CHAIN = /빚은|나뚜루|하겐다즈|할인|무인|요거트아이스크림의|요아정|앤티앤|브레댄코|신라명과|잠바|떡볶이|떡갈비|떡국|닭강정|소떡|호떡|코끼리만[두쥬]|코코호도|못난이|쑥쑥이|본만쥬|복호두|크라운베이커리|아이스크림(천국|나라|마트|타임)|픽미픽미|응응스크림|더달달|담꾹|나무그늘|왕만두|찐빵.*만두|만두.*찐빵|공장|방앗간|배달|납품|주문/;
const sweetScore = (line, word) => (r) => !["카페", "빵/도넛", "떡/한과", "아이스크림/빙수"].includes(r.kind) || lineOf(kindsOf(r)) !== line || !word.test(r.n) || CHAIN.test(r.n) || SWEET_CHAIN.test(r.n) || NOT_CAFE.test(r.n) || NOT_NICE.test(r.n) || (/\S점$/.test(r.n) && !/(제과|과자)점$/.test(r.n)) ? -1 : 1 + (NICE.test(r.n) ? 2 : 0) + (r.kind === "카페" ? 0 : 1);
const SCORE = { cafe: cafeScore, bakery: sweetScore("bakery", BAKERY_WORD), dessert: sweetScore("dessert", DESSERT_WORD) };
/** 이름난 집 명단(src/data/cafePicks.mjs)과 견줄 이름: 지점 말('안국점')과 앞뒤의 '카페·커피'를 뗌 */
const ownName = (s) => nameKey(String(s).replace(/\s+\S*점$/, "")).replace(/^(카페|cafe)(?=.{2})|(?<=.{2})(카페|커피|cafe|coffee|베이커리)$/g, "");
const isPick = (n, pick) => pick.names.some((w) => {
  const a = nameKey(n), b = nameKey(w);
  // 긴 이름은 앞뒤에 동네·회사 이름이 붙어도 같은 집 ('런던베이글뮤지엄잠실', '행복한느림보이흥용과자점')
  const long = b.length >= (b.startsWith("카페") ? 6 : 4) && (a.startsWith(b) || (b.length >= 5 && a.includes(b)));
  return a === b || ownName(n) === ownName(w) || long || (a.startsWith(b) && b.length >= 2 && /^[가-힣a-z0-9]+점$/.test(a.slice(b.length)) && a.length - b.length <= (b.length > 2 ? 9 : 5));
});
const pickAreas = (p, pick) => AREAS.filter((a) => pick.areas.includes(a.id) && inBox(p, a.bbox)).map((a) => a.id);
const pickOf = (n, p) => CAFE_PICKS.find((k) => isPick(n, k) && pickAreas(p, k).length);
/** 보여 줄 이름: 상가정보는 '어니언컴퍼니광장 시장점'처럼 붙어 있어 '명단 이름 + 지점'으로 다듬음 */
const pickName = (n, pick) => {
  const a = nameKey(n), w = pick.names.filter((x) => a.includes(nameKey(x))).sort((x, y) => y.length - x.length)[0] ?? pick.names[0];
  const rest = a.slice(Math.max(0, a.indexOf(nameKey(w))) + nameKey(w).length).replace(/^(컴퍼니|코리아|커피|베이커리|주식회사)(?=.)/, "");
  return /^[가-힣a-z0-9]+점$/.test(rest) && !/^(본점|직영점)$/.test(rest) ? `${w} ${rest}` : w;
};
const PICK_KIND = /카페|빵|떡|아이스크림|토스트|경양식|서양식|간이|파스타|버거|피자/;
const kindsOf = (r) => foodKinds({ names: [r.n], shop: r.kind, cafe: true });

async function main() {
  let prev = {};
  try {
    prev = JSON.parse(await readFile(OUT, "utf8"));
  } catch {
    /* 처음 */
  }
  const report = { at: new Date().toISOString(), osm: "", translator: translatorName() || "없음 (저장된 번역만)", kept: 0, byArea: {}, dropped: { chain: 0, notCafe: 0, closed: 0, dup: 0, cap: 0 }, translate: {}, sample: {} };
  let els;
  try {
    els = await osm();
    report.osm = `${els.length}개 받음`;
  } catch (e) {
    report.osm = `오류: ${String(e.message).slice(0, 120)} — 지난 결과 유지`;
    console.log(JSON.stringify(report, null, 1));
    if (prev.cafes) return; // 받지 못하면 지난 파일 그대로
    throw e;
  }

  const prevById = new Map((prev.cafes ?? []).map((c) => [c.id, c]));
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
    const id = `cf-${el.type[0]}${el.id}`;
    if (closed.has(id) || t.disused === "yes" || t["disused:amenity"] || t["disused:shop"] || t.opening_hours === "closed") {
      report.dropped.closed++;
      continue;
    }
    const all = [t.name, t["name:ko"], t["name:en"], t.brand, t["brand:ko"], t["brand:en"]].filter(Boolean).join(" ");
    const pick = [t.name, t["name:ko"], t["name:en"]].some((x) => x && pickOf(x, p));
    if (!pick && (CHAIN.test(all) || t["brand:wikidata"])) {
      report.dropped.chain++;
      continue;
    }
    if (!pick && NOT_CAFE.test(all)) {
      report.dropped.notCafe++;
      continue;
    }
    const addr = t["addr:full"] || [t["addr:district"], t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ");
    const hit = shops?.find(p, [n.ko], addr);
    const cu = [t.shop || (t.amenity === "ice_cream" ? "ice_cream" : ""), ...String(t.cuisine || "").toLowerCase().split(/[;,]/)].map((x) => x.trim()).filter(Boolean).slice(0, 3).join(";") || undefined;
    cand.push({ id, area, n, lat: r6(p.lat), lon: r6(p.lon), addr: addr || hit?.road || undefined, web: t.website || t["contact:website"] || undefined, cu, kind: hit?.kind, line: lineOf(foodKinds({ names: [n.ko, n.en].filter(Boolean), shop: hit?.kind, osm: cu, cafe: true })), ok: !!hit || (!shops && !!seen[id]), pick, s: score(t, n) + (pick ? 40 : 0) + (hit || (!shops && seen[id]) ? 6 : 0) });
  }
  // 같은 카페(노드·건물 둘 다 있음)는 하나만
  cand.sort((a, b) => b.s - a.s);
  const kept = [];
  for (const c of cand) {
    if (kept.some((x) => distM(x, c) < 40 && nk(x.n.ko) === nk(c.n.ko))) {
      report.dropped.dup++;
      continue;
    }
    kept.push(c);
  }
  // 이름난 집: 상가정보에서 이름이 같은 가게를 그 동네에서 찾음 (지역마다 한 곳, OSM·다른 핀에 이미 있으면 그것으로)
  const picked = [], twinPins = await foodPins();
  // 못 찾은 집: 그 동네에 이름이 겹치는 가게가 있으면 보고에 두 곳까지 적어 둠 (등록 이름이 다른 집을 사람이 보고 명단에 '='로 이어 줌)
  const maybe = (pick) => {
    const key = pick.names.map(ownName).filter((n) => n.length > 1);
    const near = (shops?.rows ?? []).filter((r) => PICK_KIND.test(r.kind) && key.some((k) => (k.length > 2 ? nameKey(r.n).includes(k) : nameKey(r.n).startsWith(k)) || (ownName(r.n).length > 2 && k.includes(ownName(r.n)))) && pickAreas(r, pick).length);
    return near.length ? ` ← ${[...new Set(near.map((r) => r.n))].slice(0, 2).join(" / ")}` : "";
  };
  report.picks = { all: CAFE_PICKS.length, osm: kept.filter((c) => c.pick).length, already: 0, added: 0, other: [], none: [] };
  for (const pick of CAFE_PICKS) {
    const rows = (shops?.rows ?? []).filter((r) => isPick(r.n, pick) && pickAreas(r, pick).length && !closed.has(r.id) && !closed.has(`sh-${r.id}`));
    const good = rows.filter((r) => PICK_KIND.test(r.kind)).sort((a, b) => (/본점|직영/.test(b.n) ? 1 : 0) - (/본점|직영/.test(a.n) ? 1 : 0) || (a.id < b.id ? -1 : 1));
    const here = (p) => pickAreas(p, pick);
    const done = new Set([...kept.filter((c) => c.pick && [c.n.ko, c.n.en].some((n) => n && isPick(n, pick))), ...twinPins.filter((c) => c.names.some((n) => isPick(n, pick)))].flatMap(here));
    const had = done.size;
    for (const r of good) {
      const ids = here(r);
      if (ids.some((a) => done.has(a)) || [...kept, ...picked].some((c) => distM(c, r) < 60 && isPick(c.n.ko, { names: [r.n] }))) continue;
      ids.forEach((a) => done.add(a));
      picked.push({ id: `sh-${r.id}`, area: areaOf(r), n: { ko: pickName(r.n, pick) }, lat: r.lat, lon: r.lon, addr: r.road || undefined, cu: { "빵/도넛": "bakery", "떡/한과": "confectionery", "아이스크림/빙수": "ice_cream" }[r.kind], kind: r.kind, line: lineOf(kindsOf(r)), pick: true, ok: true });
      report.picks.added++;
    }
    if (had) report.picks.already++;
    else if (!good.length) (rows.length ? report.picks.other : report.picks.none).push(pick.names[0] + (rows.length ? ` [${rows[0].kind}]` : maybe(pick)));
  }
  if (!shops) picked.push(...(prev.cafes ?? []).filter((c) => c.id.startsWith("sh-") && pickOf(c.n.ko, c)).map((c) => ({ ...c, n: { ko: c.n.ko }, pick: true, line: lineOf(foodKinds({ names: [c.n.ko], osm: c.cu ?? "", cafe: true })) })));

  // 지역마다 상한
  const out = [...picked], pins = twinPins;
  report.filled = {};
  for (const p of pins) if (p.cat === "cafe" || ["coffee", "tea", "bakery", "dessert"].includes(groupOf(p.k?.split(",")[0]))) p.line = lineOf(p.k ?? foodKinds({ names: p.names, cafe: true }));
  for (const a of AREAS) for (const [line, { max, min }] of Object.entries(LINES)) {
    const list = kept.filter((c) => c.area === a.id && c.line === line);
    const top = list.filter((c, i) => i < max || c.pick);
    report.dropped.cap += list.length - top.length;
    out.push(...top);
    report.confirmed += top.filter((c) => c.ok).length;
    // 드문 지역 채우기 (상가정보를 못 받은 날은 지난번에 채운 곳 그대로)
    if (!shops) {
      out.push(...(prev.cafes ?? []).filter((c) => c.id.startsWith("sh-") && c.area === a.id && !pickOf(c.n.ko, c) && lineOf(foodKinds({ names: [c.n.ko], osm: c.cu ?? (c.bakery ? "bakery" : ""), cafe: true })) === line).map((c) => ({ ...c, n: { ko: c.n.ko }, line })));
      continue;
    }
    const have = [...out.map((c) => ({ names: [c.n.ko], lat: c.lat, lon: c.lon })), ...pins]; // 겹친 이웃 지역에서 이미 채운 곳도
    const count = [...out, ...pins].filter((c) => c.line === line && inBox(c, a.bbox)).length;
    const more = fillArea(shops, a, have, min - count, SCORE[line]);
    out.push(...more.map((r) => ({ id: `sh-${r.id}`, area: a.id, n: { ko: r.n }, lat: r.lat, lon: r.lon, addr: r.road || undefined, cu: { "빵/도넛": "bakery", "떡/한과": "confectionery", "아이스크림/빙수": "ice_cream" }[r.kind], kind: r.kind, line })));
    if (more.length) report.filled[`${a.id} ${line}`] = more.map((r) => `${r.n} [${r.kind}] ${r.road}`);
  }

  // 외국어 이름: OSM → 직접 옮긴 이름(src/data/cafeNames.mjs) → 번역 저장소 → 번역기 → (영어만) 로마자
  for (const c of out) {
    const h = CAFE_NAMES[c.n.ko];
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

  if (shops) await saveShopKinds(Object.fromEntries(out.map((c) => [c.id, c.kind])));
  const clean = out.map(({ s, ok, kind, line, pick, ...c }) => {
    c.n = Object.fromEntries(Object.entries(c.n).filter(([, x]) => x));
    return Object.fromEntries(Object.entries(c).filter(([, x]) => x != null && x !== ""));
  });
  report.kept = clean.length;
  report.byArea = Object.fromEntries(AREAS.map((a) => [a.id, clean.filter((c) => c.area === a.id).length]));
  report.lines = Object.fromEntries(Object.keys(LINES).map((l) => [l, out.filter((c) => c.line === l).length]));
  report.sample = Object.fromEntries(AREAS.map((a) => [a.id, clean.filter((c) => c.area === a.id).slice(0, 15).map((c) => `${c.n.ko} / ${c.n.en ?? "-"}`)]));
  console.log(JSON.stringify(report, null, 1));
  await writeFile(OUT, JSON.stringify({ v: 1, updated: new Date().toISOString().slice(0, 10), src: `OpenStreetMap contributors (ODbL), ${SHOPS_SRC}`, cafes: clean }));
  await writeFile(join(ROOT, "scripts", "cafes-report.json"), JSON.stringify(report, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
