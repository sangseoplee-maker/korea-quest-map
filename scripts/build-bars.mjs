#!/usr/bin/env node
/**
 * 술집·바 모으기 (OpenStreetMap + 상가정보) → public/bars.json  (지도 '🍺 술집·바' 칩)
 *
 * - OSM amenity=bar·pub·biergarten 과 양조장 탭룸, 이름난 집 명단(src/data/barPicks.mjs — 공공자료에서 찾은 곳만),
 *   드문 지역은 상가정보의 '요리 주점·생맥주 전문' 가운데 이름에 무엇을 파는지 적힌 곳으로 채움
 * - 유흥·단란주점, 노래방, 접객 업소, 나이트·클럽과 전국 체인은 넣지 않음
 * - 종류(수제맥주·막걸리·포차·이자카야·와인바·칵테일·음악 바·루프탑)는 scripts/lib/foodKinds.mjs barKinds.
 *   이미 지도에 있는 식당·카페와 같은 집이면 새로 넣지 않고 same에 종류만 적음 → build-foodkinds가 그 핀을 술집으로
 * - 외국어 이름은 OSM → 번역 저장소·번역기 → 낱말 표(scripts/lib/shopNames.mjs)
 *
 *   node scripts/build-bars.mjs
 *   node scripts/build-bars.mjs --input osm.json [--shops <폴더>]   # 오프라인 시험
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lookup, translateMissing, translatorName } from "./translate.mjs";
import { fillNames } from "./lib/shopNames.mjs";
import { closedIds, distM, fillArea, foodPins, inBox, likeName, nameKey, saveShopKinds, seenIds, SHOPS_SRC, tryShops } from "./lib/shops.mjs";
import { barKinds, groupOf } from "./lib/foodKinds.mjs";
import { picker } from "./lib/picks.mjs";
import { BAR_PICKS } from "../src/data/barPicks.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "bars.json");
const json = async (f, d) => JSON.parse(await readFile(join(ROOT, f), "utf8").catch(() => JSON.stringify(d)));
const AREAS = await json("src/data/areas.json", []);
const UA = "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)";
const INPUT = process.argv.includes("--input") ? process.argv[process.argv.indexOf("--input") + 1] : null;
const CAP = 45; // OSM 지역 상한
// 갈래마다 지역에 이만큼은 있게 채움 (상가정보에서, 이름에 그 종류가 적힌 곳만)
const NEED = { beer: 4, sool: 3, pocha: 3, izakaya: 3, wine: 4, cocktail: 4, tunes: 3, rooftop: 1 };
const areaOf = (p) => AREAS.find((a) => inBox(p, a.bbox))?.id;
const r6 = (v) => +Number(v).toFixed(6);

// 전국 체인 (어디서나 볼 수 있음)
const CHAIN =
  /투다리|역전\s?할머니|할머니맥주|봉구\s?비어|생활맥주|인쌩맥주|금별맥주|크라운호프|한신포차|포차끝판왕|수상한\s?포차|칠성포차|와라와라|꾼노리|꼬지사께|치어스|쪼끼쪼끼|블루케[첩찹]|가르텐|garten ?bier|와바|wa-?bar|맥주창고|비어킹|펀비어|오땅비어|청담동\s?말자|까투리|코다차야|섬마을이야기|용용선생|철길부산집|압구정\s?봉구|1943|달빛맥주|춘자비어|인더비어|짚동가리|심야식당|노랑통닭|교촌|비비큐|bbq|bhc|깐부|치킨플러스|호프잔|술잔걸|오술차|미술관옆|천상|이차돌|지지고|별밤|한잔할래|얼맥당|셀프바|비어캐빈|주유소맥주|신불떡|삼구포차|39포차|88포차|월선네|이태원포차|대포찬스|피쉬앤그릴|fish ?& ?grill|플젠|비턴|ob ?호프|하이트\s?호프|카스\s?호프|bhc|둘둘치킨|bbq|땅땅|쌀통닭|60계|호식이|hooters|후터스/i;
// 여행자에게 알릴 곳이 아닌 업소
const BAD =
  /유흥|단란|룸\s?(?:살롱|싸롱|바|싸)|노래|가라오케|karaoke|\bktv\b|나이트|night ?club|클럽(?!에반스|몽크)(?=$|\s)|토킹|토크\s?바|착석|비즈니스|비지니스|텐프로|호스트|호빠|섹시|비키니바|바니걸|미인|아가씨|마사지|모텔|모델|여인숙|다방|전화방|성인|캬바레|카바레|콜라텍|무도|접대|요정(?=$)|주류\s?(?:백화점|도매|할인|상사|마트)|할인|무인|유통|당구|볼링|보드게임|만화|pc|스크린|골프|펜션|민박|호텔|리조트|휴게소|조합|법인|학교|교회|병원|주유소|출장|케이터링|배달|도시락/i;
const ODD = /\S점$/; // 지점 이름뿐인 곳은 체인일 때가 많음

async function get(url, opt = {}) {
  const res = await fetch(url, { ...opt, headers: { "User-Agent": UA, ...(opt.headers || {}) }, signal: AbortSignal.timeout(120000) });
  if (!res.ok) throw new Error(`${res.status} ${url.slice(0, 80)}`);
  return res;
}
const MIRRORS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
async function osm() {
  if (INPUT) return JSON.parse(await readFile(INPUT, "utf8")).elements ?? [];
  const parts = AREAS.map(({ bbox: [s, w, n, e] }) => {
    const b = `(${s},${w},${n},${e})`;
    return `nwr["amenity"~"^(bar|pub|biergarten)$"]["name"]${b};nwr["microbrewery"="yes"]["name"]${b};nwr["craft"="brewery"]["name"]${b};`;
  }).join("");
  let last;
  for (const url of MIRRORS)
    try {
      const res = await get(url, { method: "POST", body: new URLSearchParams({ data: `[out:json][timeout:180];(${parts});out center tags;` }), headers: { "Content-Type": "application/x-www-form-urlencoded" } });
      return (await res.json()).elements ?? [];
    } catch (e) {
      last = e;
    }
  throw last;
}
const names = (t) => ({ ko: t["name:ko"] || t.name, en: t["name:en"], zh: t["name:zh"] || t["name:zh-Hans"] || t["name:zh-CN"], ja: t["name:ja"] });
function score(t, n) {
  let s = 0;
  if (n.en) s += 3;
  if (n.zh) s++;
  if (n.ja) s++;
  if (t.wikidata || t.wikipedia) s += 4;
  if (t.website || t["contact:website"] || t["contact:instagram"]) s += 2;
  if (t.opening_hours) s++;
  if (t["addr:street"] || t["addr:full"]) s++;
  if (barKinds({ names: [n.ko, n.en] }) !== "tavern") s += 2;
  return s;
}

const { ownName, isPick, pickAreas, pickOf, pickName } = picker(AREAS, {
  picks: BAR_PICKS,
  strip: /^(바|bar)(?=.{2})|(?<=.{2})(바|펍|bar|pub|브루어리|브루잉|브루잉컴퍼니|탭룸|탭하우스|호프)$/g,
  tail: /^(컴퍼니|코리아|브루잉|브루어리|탭하우스|탭룸|주식회사)(?=.)/,
});
const isBarRow = (r) => /요리 주점|맥주 전문/.test(r.kind);
/** 명단의 집인지: 짧은 이름은 술집 업종일 때만 (긴 이름은 음식점으로 등록한 바·브루어리도) */
const pickRow = (r, k) => (isBarRow(r) || (!/유흥|구내|치킨|떡|김밥|분식/.test(r.kind) && Math.min(...k.names.map((n) => nameKey(n).length)) >= 4)) && isPick(r.n, k);
/** 명단에 적은 종류를 앞에, 이름에 적힌 것을 뒤에 */
const kindsWith = (pick, k) => (pick ? [...new Set([pick.kind, ...k.split(",").filter((x) => x !== "tavern" && groupOf(x) === groupOf(pick.kind))])].slice(0, 3).join(",") : k);

async function main() {
  const prev = await json("public/bars.json", {});
  const report = { at: new Date().toISOString(), osm: "", translator: translatorName() || "없음 (저장된 번역만)", kept: 0, byKind: {}, byArea: {}, dropped: { chain: 0, bad: 0, closed: 0, dup: 0, cap: 0, here: 0 }, translate: {} };
  let els;
  try {
    els = await osm();
    report.osm = `${els.length}개 받음`;
  } catch (e) {
    report.osm = `오류: ${String(e.message).slice(0, 120)} — 지난 결과 유지`;
    console.log(JSON.stringify(report, null, 1));
    if (prev.bars) return;
    throw e;
  }
  const closed = await closedIds(), seen = await seenIds();
  const shops = await tryShops(AREAS, (report.shops = {}));

  // 이미 지도에 있는 식당·카페 핀: 같은 집이면 새 핀을 만들지 않고 종류만 적음
  const have = [...(await foodPins())];
  const more = (list, cat) => list.forEach((p) => have.push({ id: p.id, names: [p.n.ko, p.n.en].filter(Boolean), lat: p.lat, lon: p.lon, cat }));
  more((await json("public/restaurants.json", {})).restaurants ?? [], "food");
  more((await json("public/cafes.json", {})).cafes ?? [], "cafe");
  const same = {};
  const twinOf = (c) => have.find((p) => p.id === c.id || (distM(p, c) < 60 && p.names.some((x) => [c.n.ko, c.n.en].some((y) => y && likeName(x, y, distM(p, c) < 25)))));
  /** 이미 있으면 종류만 남기고 true. 카페로 알던 곳은 명단의 집일 때만 술집으로 */
  const already = (c) => {
    const t = twinOf(c);
    if (!t) return false;
    if (t.cat !== "cafe" || c.pick) same[t.id] ??= c.k;
    report.dropped.here++;
    return true;
  };

  const cand = [];
  for (const el of els) {
    const t = el.tags ?? {}, p = { lat: el.lat ?? el.center?.lat, lon: el.lon ?? el.center?.lon }, n = names(t);
    const area = p.lat && p.lon && n.ko && areaOf(p);
    if (!area) continue;
    const id = `br-${el.type[0]}${el.id}`;
    if (closed.has(id) || t.disused === "yes" || t["disused:amenity"] || t.opening_hours === "closed") {
      report.dropped.closed++;
      continue;
    }
    const all = [t.name, t["name:ko"], t["name:en"], t.brand].filter(Boolean).join(" ");
    const pick = [t.name, t["name:ko"], t["name:en"]].map((x) => x && pickOf(x, p)).find(Boolean);
    if (!pick && (CHAIN.test(all) || t["brand:wikidata"])) {
      report.dropped.chain++;
      continue;
    }
    if (!pick && (BAD.test(all) || t.stripclub === "yes" || t.karaoke === "yes")) {
      report.dropped.bad++;
      continue;
    }
    const addr = t["addr:full"] || [t["addr:district"], t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ");
    const hit = shops?.find(p, [n.ko], addr);
    if (hit && /유흥/.test(hit.kind) && !pick) {
      report.dropped.bad++;
      continue;
    }
    const cu = [t.amenity === "bar" ? "" : t.amenity, t.microbrewery === "yes" || t.craft === "brewery" ? "microbrewery" : "", ...String(t.cuisine || "").toLowerCase().split(/[;,]/)].map((x) => (x || "").trim()).filter(Boolean).slice(0, 3).join(";") || undefined;
    const k = kindsWith(pick, barKinds({ names: [n.ko, n.en], shop: hit?.kind, osm: cu }));
    cand.push({ id, area, n, lat: r6(p.lat), lon: r6(p.lon), addr: addr || hit?.road || undefined, web: t.website || t["contact:website"] || undefined, cu, k, kind: hit?.kind, ok: !!hit || (!shops && !!seen[id]), pick, s: score(t, n) + (hit ? 3 : 0) + (pick ? 20 : 0) });
  }
  cand.sort((a, b) => b.s - a.s || (a.id < b.id ? -1 : 1));
  const kept = [];
  for (const c of cand) {
    if (kept.some((x) => distM(x, c) < 40 && likeName(x.n.ko, c.n.ko, true))) report.dropped.dup++;
    else if (!already(c)) kept.push(c);
  }

  // 이름난 집: 상가정보에서 그 동네의 같은 이름 (지역마다 한 곳)
  const picked = [];
  report.picks = { all: BAR_PICKS.length, osm: kept.filter((c) => c.pick).length, already: Object.keys(same).length, added: 0, none: [] };
  for (const pick of BAR_PICKS) {
    const rows = (shops?.rows ?? []).filter((r) => pickRow(r, pick) && pickAreas(r, pick).length && !closed.has(`sh-${r.id}`)).sort((a, b) => Number(/본점|직영/.test(b.n)) - Number(/본점|직영/.test(a.n)) || Number(isBarRow(b)) - Number(isBarRow(a)) || (a.id < b.id ? -1 : 1));
    const done = new Set(kept.filter((c) => c.pick && [c.n.ko, c.n.en].some((n) => n && isPick(n, pick))).flatMap((c) => pickAreas(c, pick)));
    let any = done.size > 0;
    for (const r of rows) {
      const ids = pickAreas(r, pick);
      if (ids.some((a) => done.has(a)) || [...kept, ...picked].some((c) => distM(c, r) < 60 && isPick(c.n.ko, { names: [r.n] }))) continue;
      ids.forEach((a) => done.add(a));
      any = true;
      const c = { id: `sh-${r.id}`, area: areaOf(r), n: { ko: pickName(r.n, pick) }, lat: r.lat, lon: r.lon, addr: r.road || undefined, k: kindsWith(pick, barKinds({ names: [r.n] })), kind: r.kind, pick, ok: true };
      if (already(c)) continue;
      picked.push(c);
      report.picks.added++;
    }
    if (!any) {
      const key = pick.names.map(ownName).filter((n) => n.length > 2);
      const near = (shops?.rows ?? []).filter((r) => isBarRow(r) && key.some((k) => nameKey(r.n).includes(k)) && pickAreas(r, pick).length);
      report.picks.none.push(pick.names[0] + (near.length ? ` ← ${[...new Set(near.map((r) => r.n))].slice(0, 2).join(" / ")}` : ""));
    }
  }
  const old = (prev.bars ?? []).filter((c) => c.id.startsWith("sh-")).map((c) => ({ ...c, n: { ko: c.n.ko } }));
  const out = [...picked];
  for (const a of AREAS) {
    const list = kept.filter((c) => c.area === a.id), top = list.filter((c, i) => i < CAP || c.pick);
    report.dropped.cap += list.length - top.length;
    out.push(...top);
  }
  report.confirmed = out.filter((c) => c.ok).length;

  // 드문 지역 채우기 (상가정보를 못 받은 날은 지난번 것 그대로)
  report.filled = {};
  if (!shops) out.push(...old.filter((c) => !out.some((o) => o.id === c.id)));
  else
    for (const a of AREAS)
      for (const [g, need] of Object.entries(NEED)) {
        const all = [...have, ...out.map((c) => ({ names: [c.n.ko], lat: c.lat, lon: c.lon }))];
        const n = out.filter((c) => groupOf(c.k.split(",")[0]) === g && inBox(c, a.bbox)).length;
        const rows = fillArea(shops, a, all, need - n, (r) => {
          const k = isBarRow(r) && !CHAIN.test(r.n) && !BAD.test(r.n) && !ODD.test(r.n.trim()) ? barKinds({ names: [r.n] }) : "tavern";
          return groupOf(k.split(",")[0]) !== g ? -1 : k.startsWith("hof") ? 1 : 2;
        });
        out.push(...rows.map((r) => ({ id: `sh-${r.id}`, area: a.id, n: { ko: r.n }, lat: r.lat, lon: r.lon, addr: r.road || undefined, k: barKinds({ names: [r.n] }), kind: r.kind })));
        if (rows.length) report.filled[`${a.id} ${g}`] = rows.map((r) => r.n);
      }

  // 외국어 이름
  report.translate = await translateMissing(out.filter((c) => ["en", "zh", "ja"].some((l) => !c.n[l])).map((c) => c.n.ko));
  report.named = 0;
  for (const c of out) {
    for (const l of ["en", "zh", "ja"]) if (!c.n[l]) c.n[l] = lookup(c.n.ko, l) || undefined;
    if (/[가-힣]/.test(c.n.ko) && ["en", "zh", "ja"].some((l) => !c.n[l]) && fillNames(c.n)) report.named++;
  }
  if (shops) await saveShopKinds(Object.fromEntries(out.map((c) => [c.id, c.kind])));
  const clean = out.map(({ s, ok, kind, pick, ...c }) => {
    c.n = Object.fromEntries(Object.entries(c.n).filter(([, x]) => x));
    return Object.fromEntries(Object.entries(c).filter(([, x]) => x != null && x !== ""));
  });
  report.kept = clean.length;
  report.same = Object.keys(same).length;
  for (const c of clean) report.byKind[c.k.split(",")[0]] = (report.byKind[c.k.split(",")[0]] ?? 0) + 1;
  report.byArea = Object.fromEntries(AREAS.map((a) => [a.id, clean.filter((c) => c.area === a.id).length]));
  console.log(JSON.stringify({ ...report, filled: Object.keys(report.filled).length }, null, 1));
  await writeFile(OUT, JSON.stringify({ v: 1, updated: new Date().toISOString().slice(0, 10), src: `OpenStreetMap contributors (ODbL), ${SHOPS_SRC}`, same, bars: clean }));
  await writeFile(join(ROOT, "scripts", "bars-report.json"), JSON.stringify(report, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
