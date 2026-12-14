#!/usr/bin/env node
/**
 * 기념품 가게 모으기 → public/souvenirs.json
 *
 * 1) 직접 고른 가게(src/data/souvenirShops.mjs): OpenStreetMap 이름 → 주소(Nominatim → OSM 주소) 순으로 좌표
 * 2) OpenStreetMap(Overpass): 지역마다 shop=gift·souvenir, 이름에 기념품·굿즈·souvenir가 든 가게
 * 지역(src/data/areas.json) 안에 있는 곳만. 박물관 안 굿즈샵은 앱의 src/lib/goods.ts가 박물관 핀에 붙임.
 * OpenStreetMap 데이터는 ODbL — 앱 카드에 출처(OpenStreetMap 기여자)를 표시.
 *
 *   node scripts/build-souvenirs.mjs
 *   node scripts/build-souvenirs.mjs --input osm.json   # 저장된 Overpass 응답으로 (오프라인 시험)
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SOUVENIR_SHOPS } from "../src/data/souvenirShops.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "souvenirs.json");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const UA = "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)";
const INPUT = process.argv.includes("--input") ? process.argv[process.argv.indexOf("--input") + 1] : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const inBox = (p, [s, w, n, e]) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e;
const areaOf = (p) => AREAS.find((a) => inBox(p, a.bbox))?.id;
const distM = (a, b) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);
const nk = (s) => String(s || "").replace(/\s|\(.*?\)|[·.,'’-]/g, "").toLowerCase();
const r6 = (v) => +Number(v).toFixed(6);
// 직접 고른 가게(서울) 이름 찾기는 서울 지역 네모 안에서만 (부산·강원까지 합친 네모는 전국만 해서 Overpass가 시간 초과)
const ALL = AREAS.filter((a) => !a.city || a.city === "seoul").reduce(([s, w, n, e], a) => [Math.min(s, a.bbox[0]), Math.min(w, a.bbox[1]), Math.max(n, a.bbox[2]), Math.max(e, a.bbox[3])], [90, 180, -90, -180]);

// 이름으로 고르는 기념품 가게 / 기념품 가게로 보지 않을 것
// 한지는 이름 끝이나 한지공예·한지마트처럼 (사람 이름 "한지현" 같은 건 빼려고)
const GIFT_NAME = /기념품|굿즈|기프트\s?샵|gift\s?shop|souvenir|공예품|공예사|한지(?:$|\s|공예|마트|방|상점|가게|사)|문화상품|お土産|纪念品/i;
const NOT_GIFT = /꽃|플라워|flower|florist|와인|wine|담배|tobacco|편의점|약국|pharmacy|다이소|휴대폰|phone|안경|optical|성인|뷰티|beauty|cosmetic|화장품|스타일난다|stylenanda/i;

async function get(url, opt = {}) {
  const res = await fetch(url, { ...opt, headers: { "User-Agent": UA, "Accept-Language": "ko", ...(opt.headers || {}) }, signal: AbortSignal.timeout(60000) });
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

const report = { at: new Date().toISOString(), osm: "", curated: {}, kept: 0, byArea: {}, sample: {} };
const pos = (el) => ({ lat: el.lat ?? el.center?.lat, lon: el.lon ?? el.center?.lon });
const names = (t) => ({ ko: t["name:ko"] || t.name, en: t["name:en"], zh: t["name:zh"] || t["name:zh-Hans"], ja: t["name:ja"] });

// ───────── OpenStreetMap: 지역 안 기념품 가게 + 직접 고른 가게 이름
async function osm() {
  if (INPUT) return JSON.parse(await readFile(INPUT, "utf8")).elements ?? [];
  const parts = AREAS.map(({ bbox: [s, w, n, e] }) => {
    const b = `(${s},${w},${n},${e})`;
    return `nwr["shop"~"^(gift|souvenir)$"]${b};nwr["shop"]["name"~"기념품|굿즈|기프트|[Ss]ouvenir|[Gg]ift [Ss]hop|공예품|공예사|한지"]${b};`;
  }).join("");
  const [s, w, n, e] = ALL;
  const seeds = SOUVENIR_SHOPS.map((c) => `nwr["name"~"${c.m}",i](${s},${w},${n},${e});`).join("");
  return overpass(`[out:json][timeout:150];(${parts}${seeds});out center tags;`);
}

// ───────── 주소로 좌표 찾기 (OSM에서 이름을 못 찾은 직접 고른 가게)
async function geocode(addr) {
  try {
    const u = `https://nominatim.openstreetmap.org/search?format=json&limit=3&countrycodes=kr&accept-language=ko&q=${encodeURIComponent(addr)}`;
    const list = await (await get(u)).json();
    await sleep(1100); // Nominatim 이용 규칙: 초당 1회
    const hit = list.map((x) => ({ lat: Number(x.lat), lon: Number(x.lon) })).find((p) => areaOf(p));
    if (hit) return { ...hit, how: "nominatim" };
  } catch {
    /* 다음 방법 */
  }
  const m = addr.match(/([가-힣0-9]+(?:로|길))\s(\d+(?:-\d+)?)/);
  if (!m || INPUT) return null;
  try {
    const [s, w, n, e] = ALL;
    const els = await overpass(`[out:json][timeout:60];nwr["addr:street"="${m[1]}"]["addr:housenumber"="${m[2]}"](${s},${w},${n},${e});out center 1;`);
    const p = els[0] && pos(els[0]);
    if (p?.lat && p?.lon) return { ...p, how: "osm-addr" };
  } catch {
    /* 못 찾음 */
  }
  return null;
}

async function main() {
  let prev = {};
  try {
    prev = JSON.parse(await readFile(OUT, "utf8"));
  } catch {
    /* 처음 */
  }
  let els;
  try {
    els = await osm();
    report.osm = `${els.length}개 받음`;
  } catch (e) {
    report.osm = `오류: ${String(e.message).slice(0, 120)}`;
    els = null;
  }
  const shops = [];
  const used = new Set();

  // 1) 직접 고른 가게
  const prevById = new Map((prev.shops ?? []).map((v) => [v.id, v]));
  for (const c of SOUVENIR_SHOPS) {
    const re = new RegExp(c.m, "i");
    let p = null, how = "", osmId;
    const el = (els ?? []).find((x) => {
      const t = x.tags ?? {};
      const q = pos(x);
      return q.lat && areaOf(q) && [t.name, t["name:ko"], t["name:en"]].some((n) => n && re.test(n));
    });
    if (el) {
      p = pos(el);
      how = "osm";
      osmId = `${el.type[0]}${el.id}`;
      used.add(osmId);
    }
    if (!p && prevById.get(`sv-${c.id}`)?.how) {
      const o = prevById.get(`sv-${c.id}`);
      p = { lat: o.lat, lon: o.lon };
      how = o.how;
    }
    if (!p && c.addr) {
      const g = await geocode(c.addr);
      if (g) {
        p = { lat: g.lat, lon: g.lon };
        how = g.how;
      }
    }
    report.curated[c.id] = p ? `${how}${osmId ? ` ${osmId}` : ""}` : "못 찾음";
    if (!p) continue;
    const area = areaOf(p);
    if (!area) continue;
    shops.push({ id: `sv-${c.id}`, area, n: c.n, d: c.d, lat: r6(p.lat), lon: r6(p.lon), addr: c.addr, how, osm: osmId });
  }

  // 2) OpenStreetMap 기념품 가게
  const osmShops = els == null ? (prev.shops ?? []).filter((v) => !v.d) : [];
  for (const el of els ?? []) {
    const t = el.tags ?? {};
    const id = `${el.type[0]}${el.id}`;
    if (used.has(id) || !t.shop) continue;
    const p = pos(el);
    const n = names(t);
    if (!p.lat || !p.lon || !n.ko) continue;
    const area = areaOf(p);
    if (!area) continue;
    if (t.disused === "yes" || t["disused:shop"] || t.opening_hours === "closed") continue;
    const all = Object.values(n).filter(Boolean).join(" ");
    const gift = t.shop === "gift" || t.shop === "souvenir" || GIFT_NAME.test(all);
    if (!gift || NOT_GIFT.test(all)) continue;
    const addr = [t["addr:city"], t["addr:district"], t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ");
    osmShops.push({ id: `sv-${id}`, area, n: Object.fromEntries(Object.entries(n).filter(([, x]) => x)), lat: r6(p.lat), lon: r6(p.lon), addr: addr || undefined, web: t.website || t["contact:website"] || undefined, how: "osm", osm: id });
  }
  for (const v of osmShops) {
    // 같은 가게(노드·건물 둘 다 있음, 직접 고른 가게와 같은 곳)는 하나만
    if (shops.some((x) => distM(x, v) < 40 && (nk(x.n.ko) === nk(v.n.ko) || nk(x.n.ko).includes(nk(v.n.ko)) || nk(v.n.ko).includes(nk(x.n.ko))))) continue;
    shops.push(v);
  }
  const clean = shops.map((v) => Object.fromEntries(Object.entries(v).filter(([, x]) => x != null && x !== "")));
  report.kept = clean.length;
  report.byArea = Object.fromEntries(AREAS.map((a) => [a.id, clean.filter((v) => v.area === a.id).length]));
  report.sample = Object.fromEntries(AREAS.map((a) => [a.id, clean.filter((v) => v.area === a.id).map((v) => v.n.ko).slice(0, 25)]));
  console.log(JSON.stringify(report, null, 1));
  await writeFile(OUT, JSON.stringify({ v: 1, updated: new Date().toISOString().slice(0, 10), src: "OpenStreetMap contributors (ODbL)", shops: clean }));
  await writeFile(join(ROOT, "scripts", "souvenirs-report.json"), JSON.stringify(report, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
