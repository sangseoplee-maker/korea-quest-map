#!/usr/bin/env node
/**
 * 미쉐린 가이드 서울·부산 스타·빕 구르망 식당 좌표 → public/michelin.json
 *
 * 명단(이름·등급·요리 종류)은 src/data/michelin.mjs에 사람이 옮겨 적은 것.
 * 좌표는 OpenStreetMap 식당 점과 이름으로 맞춤 (ODbL, 앱에 출처 표시). 못 찾거나 같은 이름이 여럿이면
 * 명단의 at(사람이 확인한 점)·near(고를 기준)를 씀. OSM에 없는 집은 상가정보 공개 파일(scripts/lib/shops.mjs)에서
 * 이름이 똑같은 곳(명단에 gu가 있으면 그 구 안)으로. 결과·못 찾은 곳은 scripts/michelin-report.json.
 *
 * 연도별 선정 기록: 돌 때마다 지금 명단을 src/data/michelinHistory.json의 그해 칸에 적어 쌓고(scripts/lib/michelinHistory.mjs),
 *  items[].h = 해마다 등급 한 글자(years 차례: 3·2·1 스타, b 빕 구르망, - 없음, ? 확인 못 함)
 *  past = 예전에 별·빕 구르망이었지만 지금 명단에는 없는 곳 (앱은 이미 있는 핀의 카드에만 이력을 보여 줌)
 *
 *   node scripts/build-michelin.mjs
 *   node scripts/build-michelin.mjs --input osm.json [--shops <폴더>]   # 저장된 응답으로 (오프라인 시험)
 *   node scripts/build-michelin.mjs --history                         # 좌표는 그대로 두고 연도별 기록만 다시
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MICHELIN, MICHELIN_EDITION } from "../src/data/michelin.mjs";
import { archive, careerOf, pastOf, readHistory, writeHistory, yearsOf } from "./lib/michelinHistory.mjs";
import { SHOPS_SRC, tryShops } from "./lib/shops.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "michelin.json");
const REPORT = join(ROOT, "scripts", "michelin-report.json");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const UA = "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)";
const INPUT = process.argv.includes("--input") ? process.argv[process.argv.indexOf("--input") + 1] : null;
const SEOUL = [37.413, 126.734, 37.716, 127.27];
const BUSAN = [34.88, 128.76, 35.4, 129.32];
const BOX = { seoul: SEOUL, busan: BUSAN };
const inBox = (p, [s, w, n, e]) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e;
const r6 = (v) => +Number(v).toFixed(6);
const distM = (a, b) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);
const areaOf = (p) => AREAS.find(({ bbox: [s, w, n, e] }) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e)?.id;
// 이름 비교용: 띄어쓰기·기호·'레스토랑'·'본점' 같은 말을 뺌
const norm = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // 라틴 글자 악센트만 뗌
    .normalize("NFC") // 한글은 다시 합침 (자모로 쪼갠 채 비교하면 '희정식당'이 '정식당'을 품음)
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/restaurant|레스토랑/g, "")
    .replace(/[\s·・.,'’&\-_/]/g, "");
const slug = (s) => norm(s).replace(/[^a-z0-9]/g, "").slice(0, 24);

const MIRRORS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
async function overpass(q) {
  let last;
  for (const [i, url] of [...MIRRORS, ...MIRRORS, ...MIRRORS].entries()) {
    if (i && i % MIRRORS.length === 0) await new Promise((r) => setTimeout(r, 60000 * (i / MIRRORS.length))); // 모두 바쁘면 1분·2분 쉬고 다시
    try {
      const res = await fetch(url, { method: "POST", body: new URLSearchParams({ data: q }), headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, signal: AbortSignal.timeout(200000) });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return (await res.json()).elements ?? [];
    } catch (e) {
      last = e;
      console.warn(String(e));
    }
  }
  throw last;
}

/** OSM 이름이 명단 이름과 같은 곳인지: 똑같거나, 뒤에 'OO점'·'본점'만 붙었거나, 긴 이름이 통째로 들어 있음 */
function same(osmName, keys) {
  const n = norm(osmName);
  if (!n) return 0;
  // 2 = 똑같음 (또는 '정식당 Jungsik Seoul'처럼 앞 낱말들이 그대로 이름) / 1 = 지점 이름이 붙었거나 긴 이름을 품음
  const words = String(osmName).split(/\s+/);
  // 앞 낱말 뒤가 로마자뿐일 때만 (한글 낱말이 더 붙으면 다른 가게: '미진 축산 새내점')
  const heads = words.map((_, i) => (/[가-힣]/.test(words.slice(i + 1).join("")) ? "" : norm(words.slice(0, i + 1).join(""))));
  if (keys.some((k) => k && (n === k || (k.length >= 2 && heads.includes(k))))) return 2;
  return keys.some((k) => k && ((n.startsWith(k) && /^(본점|[가-힣a-z0-9]{1,8}점)$/.test(n.slice(k.length))) || (k.length >= (/[가-힣]/.test(k) ? 4 : 8) && n.includes(k)))) ? 1 : 0;
}

/** 도로명 주소 → 좌표: OSM 주소(도로명+건물번호) → Nominatim (초당 1회 규칙) */
async function geocode(addr, city = "seoul", shops = null) {
  const m = addr.match(/([가-힣0-9]+(?:로|길))\s?(\d+(?:-\d+)?)/);
  if (m && !INPUT) {
    try {
      const [s, w, n, e] = BOX[city];
      const els = await overpass(`[out:json][timeout:60];nwr["addr:street"="${m[1]}"]["addr:housenumber"="${m[2]}"](${s},${w},${n},${e});out center 1;`);
      const p = els[0] && { lat: els[0].lat ?? els[0].center?.lat, lon: els[0].lon ?? els[0].center?.lon };
      if (p?.lat && p?.lon) return { ...p, how: "osm-addr" };
    } catch {
      /* 다음 방법 */
    }
  }
  // 같은 건물에 있는 가게(상가정보)의 자리 — 건물 번호까지 맞으므로 정확함
  const gu = addr.match(/[가-힣]+구/)?.[0];
  const nb = m && gu && shops?.rows.find((r) => r.road === `${gu} ${m[1]} ${m[2]}` && inBox(r, BOX[city]));
  if (nb) return { lat: nb.lat, lon: nb.lon, how: "shops", shop: `같은 건물 · ${nb.road}` };
  if (INPUT) return null;
  // 건물 번호까지 못 찾으면 '구 + 길 이름'으로 그 길 가운데라도 (번길은 짧아 100m 안팎. 큰길은 몇 km라 안 씀)
  const tries = [[addr, "nominatim"], ...(m && gu && /길$/.test(m[1]) ? [[`${city === "busan" ? "부산" : "서울"} ${gu} ${m[1]}`, "nominatim-street"]] : [])];
  for (const [q, how] of tries) {
    try {
      const u = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=kr&accept-language=ko&q=${encodeURIComponent(q)}`;
      const list = await (await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30000) })).json();
      await new Promise((r) => setTimeout(r, 1100));
      if (list[0] && inBox({ lat: Number(list[0].lat), lon: Number(list[0].lon) }, BOX[city])) return { lat: Number(list[0].lat), lon: Number(list[0].lon), how };
    } catch {
      /* 다음 방법 */
    }
  }
  return null;
}

const OSM_NAMES = ["name", "name:ko", "name:en", "alt_name", "official_name", "brand"];
/** 한 집의 자리: { lat, lon, how } · 여럿이라 못 고르면 { many } · 없으면 null. exact = 이름이 똑같은 곳만 (지금 명단에 없는 곳) */
async function locate(m, pois, shops, exact) {
  const city = m.city ?? "seoul";
  const keys = [norm(m.ko), norm(m.en), norm(m.ko).replace(/^레스토랑/, "")].filter((k) => k.length >= 2);
  const scored = pois[city].map((p) => ({ p, sc: Math.max(...OSM_NAMES.map((k) => same(p.t[k], keys))) })).filter((x) => x.sc > (exact ? 1 : 0));
  // 이름이 똑같은 곳이 있으면 그것만 (지점·비슷한 이름은 버림)
  const top = Math.max(0, ...scored.map((x) => x.sc));
  // 구를 알면 다른 구의 같은 이름은 뺌 (구는 바로 옆 상가 주소로 — 상가 자료는 우리 지역 둘레만 있음)
  const guAt = (p) => shops.near(p, 150).sort((a, b) => distM(a, p) - distM(b, p)).find((r) => r.road)?.road.split(" ")[0] ?? (exact ? "" : m.gu);
  const hits = scored.filter((x) => x.sc === top && (!m.gu || !shops || guAt(x.p) === m.gu)).map((x) => x.p);
  if (m.at) return { lat: m.at[0], lon: m.at[1], how: "at" };
  const at = m.addr && (await geocode(m.addr, city, shops));
  if (at) {
    // 주소가 있으면 주소 400m 안의 같은 이름 OSM 점 → 없으면 주소 점 (같은 이름 다른 가게·지점과 헷갈리지 않게)
    const near = hits.filter((h) => distM(h, at) < 400).sort((x, y) => distM(x, at) - distM(y, at))[0];
    return near ? { ...near, how: near.id } : at;
  }
  const ref = m.near ? { lat: m.near[0], lon: m.near[1] } : null;
  if (hits.length) {
    const sorted = ref ? [...hits].sort((a, b) => distM(a, ref) - distM(b, ref)) : hits;
    const spread = Math.max(...hits.map((h) => distM(h, hits[0])));
    if (ref ? distM(sorted[0], ref) < 1500 : spread < 300) return { ...sorted[0], how: sorted[0].id };
  }
  // 상가정보: 이름이 똑같은 식당 (구를 알면 그 구 안). 모두 한자리일 때만. 주소를 아는데 못 찾은 곳은 옮기기 전 자리일 수 있어 안 씀
  const names = (m.addr ? [] : keys).filter((k) => /[가-힣]/.test(k));
  const rows = (shops?.rows ?? []).filter((r) => names.includes(norm(r.n)) || names.some((k) => norm(r.n) === `${k}본점`)).filter((r) => inBox(r, BOX[city]) && (!m.gu || r.road.startsWith(m.gu)) && (!ref || distM(r, ref) < 1500));
  if (rows.length && Math.max(...rows.map((r) => distM(r, rows[0]))) < 300) {
    const near = hits.filter((h) => distM(h, rows[0]) < 300).sort((x, y) => distM(x, rows[0]) - distM(y, rows[0]))[0];
    return near ? { ...near, how: near.id } : { lat: rows[0].lat, lon: rows[0].lon, how: "shops", shop: `${rows[0].n} · ${rows[0].road}` };
  }
  const many = [...hits.map((h) => `${h.t.name} ${r6(h.lat)},${r6(h.lon)} ${areaOf(h) ?? "-"}`), ...rows.map((r) => `상가 ${r.n} ${r.road}`)];
  return many.length ? { many } : null;
}

async function main() {
  const hist = archive(await readHistory(), MICHELIN, MICHELIN_EDITION);
  const years = { seoul: yearsOf(hist, "seoul"), busan: yearsOf(hist, "busan") };
  const h = (m) => careerOf(hist, m.ko, m.city, m.was);
  if (process.argv.includes("--history")) {
    const old = JSON.parse(await readFile(OUT, "utf8")), now = new Map(MICHELIN.map((m) => [`${m.city ?? "seoul"}|${m.ko}`, m]));
    const items = old.items.filter((x) => now.has(`${x.city ?? "seoul"}|${x.n.ko}`)).map(({ osm, ...x }) => ({ ...x, h: h(now.get(`${x.city ?? "seoul"}|${x.n.ko}`)), ...(osm ? { osm } : {}) }));
    await writeFile(OUT, JSON.stringify({ edition: MICHELIN_EDITION, years, items, past: old.past ?? [] }) + "\n");
    return writeHistory(hist);
  }
  // 서울·부산 식당 점 (부산 편 식당은 부산 점과만 맞춤)
  const q = ([s, w, n, e]) => `nwr["amenity"~"^(restaurant|cafe|fast_food|bar|pub|food_court)$"]["name"](${s},${w},${n},${e});`;
  const els = INPUT
    ? JSON.parse(await readFile(INPUT, "utf8")).elements ?? []
    : [...(await overpass(`[out:json][timeout:180];(${q(SEOUL)});out center tags;`)), ...(await overpass(`[out:json][timeout:180];(${q(BUSAN)});out center tags;`))];
  const all = els
    .map((x) => ({ id: `${x.type}/${x.id}`, lat: x.lat ?? x.center?.lat, lon: x.lon ?? x.center?.lon, t: x.tags || {} }))
    .filter((p) => p.lat && p.lon);
  const pois = Object.fromEntries(Object.keys(BOX).map((c) => [c, all.filter((p) => inBox(p, BOX[c]))]));
  const report = { at: new Date().toISOString(), edition: MICHELIN_EDITION, osmFood: all.length, shops: {}, found: 0, picked: [], ambiguous: [], missing: [], past: { found: 0, picked: [], ambiguous: [], missing: [] } };
  const shops = await tryShops(AREAS, report.shops);
  report.shops = shops ? { src: SHOPS_SRC, q: shops.q, food: report.shops.food } : report.shops;
  const spot = (m, at) => ({ ...(m.city ? { city: m.city } : {}), n: { ko: m.ko, en: m.en }, ...(m.cu ? { cu: m.cu } : {}), lat: r6(at.lat), lon: r6(at.lon), h: h(m), ...(/^(at|shops)$/.test(at.how) ? {} : { osm: at.how }) });
  const items = [], past = [];
  for (const m of MICHELIN) {
    const at = await locate(m, pois, shops, false);
    if (!at) report.missing.push(`${m.ko} (${m.en})`);
    else if (at.many) report.ambiguous.push({ ko: m.ko, en: m.en, hits: at.many });
    else {
      items.push({ id: `mi-${slug(m.en) || slug(m.ko)}`, g: m.g, ...spot(m, at) });
      report.picked.push(`${m.g ? `${m.g}★` : "Bib"} ${m.ko} → ${areaOf(at) ?? "지역 밖"} (${at.shop ?? at.how})`);
    }
  }
  for (const m of pastOf(hist, MICHELIN)) {
    const at = await locate(m, pois, shops, true);
    if (!at) report.past.missing.push(m.ko);
    else if (at.many) report.past.ambiguous.push({ ko: m.ko, hits: at.many.slice(0, 8) });
    else if (areaOf(at)) {
      past.push({ id: `mp-${slug(m.en) || slug(m.ko)}`, ...spot(m, at) });
      report.past.picked.push(`${m.h} ${m.ko} → ${areaOf(at)} (${at.shop ?? at.how})`);
    }
  }
  report.found = items.length;
  report.past.found = past.length;
  await writeFile(OUT, JSON.stringify({ edition: MICHELIN_EDITION, years, items, past }) + "\n");
  await writeFile(REPORT, JSON.stringify(report, null, 1) + "\n");
  await writeHistory(hist);
  console.log(`미쉐린 ${MICHELIN.length}곳 중 좌표 ${items.length}곳 (지역 안 ${items.filter((x) => areaOf(x)).length}), 겹침 ${report.ambiguous.length}, 못 찾음 ${report.missing.length} · 예전에 뽑힌 곳 ${past.length}곳`);
  console.log(JSON.stringify(report, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
