#!/usr/bin/env node
/**
 * 카페 모으기 (OpenStreetMap) → public/cafes.json  (지도 '☕ 카페' 칩)
 *
 * - 지역(src/data/areas.json) 안의 amenity=cafe, 빵집(shop=bakery·pastry) 중 이름 있는 곳
 * - 프랜차이즈·스터디카페·키즈카페 같은 곳은 빼고, 외국어 이름·웹사이트·영업시간이 있는 곳을 앞으로
 * - 지역마다 MAX_PER_AREA곳까지 (지도가 카페로 덮이지 않게)
 * - 영어·중국어·일본어 이름이 없으면 번역(scripts/translate.mjs: DeepL → Google), 지난 결과는 다시 번역하지 않음
 * OpenStreetMap 데이터는 ODbL — 앱 카드에 출처(OpenStreetMap 기여자)를 표시.
 *
 *   node scripts/build-cafes.mjs
 *   node scripts/build-cafes.mjs --input osm.json   # 저장된 Overpass 응답으로 (오프라인 시험)
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lookup, translateMissing, translatorName } from "./translate.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "cafes.json");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const UA = "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)";
const INPUT = process.argv.includes("--input") ? process.argv[process.argv.indexOf("--input") + 1] : null;
const MAX_PER_AREA = Number(process.env.CAFES_PER_AREA || 45);
const inBox = (p, [s, w, n, e]) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e;
const areaOf = (p) => AREAS.find((a) => inBox(p, a.bbox))?.id;
const distM = (a, b) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);
const nk = (s) => String(s || "").replace(/\s|\(.*?\)|[·.,'’-]/g, "").toLowerCase();
const r6 = (v) => +Number(v).toFixed(6);

// 프랜차이즈 (어디서나 볼 수 있어 관광 지도에서는 뺌)
const CHAIN =
  /스타벅스|starbucks|투썸|twosome|이디야|ediya|메가\s?(mgc\s?)?커피|mega\s?coffee|컴포즈|compose|빽다방|paik|할리스|hollys|커피빈|coffee\s?bean|파스쿠찌|pascucci|엔제리너스|angel-?in-?us|탐앤탐스|tom\s?n\s?toms|폴바셋|paul\s?bassett|더벤티|the\s?venti|매머드|mammoth|공차|gong\s?cha|커피에반하다|요거프레소|카페베네|caffe\s?bene|드롭탑|dropttop|파리바게[뜨트]|paris\s?baguette|뚜레쥬르|tous\s?les\s?jours|던킨|dunkin|크리스피|krispy|배스킨|baskin|설빙|sulbing|하삼동|더리터|the\s?liter|감성커피|만랩|텐퍼센트|10%|커피나무|토프레소|셀렉토|selecto|달콤커피|dal\.?komm|커피스미스|coffeesmith|블루샥|bluesharck|읍천리|청년다방|우지커피|빈스빈스|카페\s?일분|나이스카페|백억커피|팔공티|쥬씨|juicy|와플대학|요아정|벤티프레소|더착한커피|그라찌에|grazie|커피온리|매머드익스프레스|이디아/i;
// 관광객이 찾는 카페가 아닌 곳
const NOT_CAFE = /스터디|study|독서실|키즈|kids|룸\s?카페|멀티방|pc\s?방|피시방|보드\s?게임|board\s?game|만화|코믹|무인|셀프|self|인형|오락|노래|사주|타로|tarot|꽃집|플라워|플로리스트|편의점|마트|약국|병원|교회|성당|학원|대학교|구내|매점|사내|휴게소/i;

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
    return `nwr["amenity"="cafe"]["name"]${b};nwr["shop"~"^(bakery|pastry)$"]["name"]${b};`;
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
  if (t.cuisine === "coffee_shop" || /로스터|roaster|베이커리|bakery|티하우스|찻집|한옥/i.test(Object.values(n).join(" "))) s += 1;
  if (t.amenity !== "cafe") s -= 1; // 빵집은 카페보다 조금 뒤로
  return s;
}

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
  const cand = [];
  for (const el of els) {
    const t = el.tags ?? {};
    const p = pos(el);
    const n = names(t);
    if (!p.lat || !p.lon || !n.ko) continue;
    const area = areaOf(p);
    if (!area) continue;
    if (t.disused === "yes" || t["disused:amenity"] || t["disused:shop"] || t.opening_hours === "closed") {
      report.dropped.closed++;
      continue;
    }
    const all = [t.name, t["name:ko"], t["name:en"], t.brand, t["brand:ko"], t["brand:en"]].filter(Boolean).join(" ");
    if (CHAIN.test(all) || t["brand:wikidata"]) {
      report.dropped.chain++;
      continue;
    }
    if (NOT_CAFE.test(all)) {
      report.dropped.notCafe++;
      continue;
    }
    const id = `cf-${el.type[0]}${el.id}`;
    const addr = t["addr:full"] || [t["addr:district"], t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ");
    cand.push({ id, area, n, lat: r6(p.lat), lon: r6(p.lon), addr: addr || undefined, web: t.website || t["contact:website"] || undefined, bakery: t.amenity !== "cafe" || undefined, s: score(t, n) });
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
  // 지역마다 상한
  const out = [];
  for (const a of AREAS) {
    const list = kept.filter((c) => c.area === a.id);
    report.dropped.cap += Math.max(0, list.length - MAX_PER_AREA);
    out.push(...list.slice(0, MAX_PER_AREA));
  }

  // 외국어 이름: OSM에 없으면 지난 결과 → 번역 저장소 → 새로 번역
  for (const c of out) {
    const o = prevById.get(c.id);
    for (const l of ["en", "zh", "ja"]) if (!c.n[l] && o?.n?.[l] && o.n.ko === c.n.ko) c.n[l] = o.n[l];
  }
  const need = out.filter((c) => ["en", "zh", "ja"].some((l) => !c.n[l])).map((c) => c.n.ko);
  report.translate = await translateMissing(need);
  for (const c of out) for (const l of ["en", "zh", "ja"]) if (!c.n[l]) c.n[l] = lookup(c.n.ko, l) || undefined;

  const clean = out.map(({ s, ...c }) => {
    c.n = Object.fromEntries(Object.entries(c.n).filter(([, x]) => x));
    return Object.fromEntries(Object.entries(c).filter(([, x]) => x != null && x !== ""));
  });
  report.kept = clean.length;
  report.byArea = Object.fromEntries(AREAS.map((a) => [a.id, clean.filter((c) => c.area === a.id).length]));
  report.sample = Object.fromEntries(AREAS.map((a) => [a.id, clean.filter((c) => c.area === a.id).slice(0, 15).map((c) => `${c.n.ko} / ${c.n.en ?? "-"}`)]));
  console.log(JSON.stringify(report, null, 1));
  await writeFile(OUT, JSON.stringify({ v: 1, updated: new Date().toISOString().slice(0, 10), src: "OpenStreetMap contributors (ODbL)", cafes: clean }));
  await writeFile(join(ROOT, "scripts", "cafes-report.json"), JSON.stringify(report, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
