#!/usr/bin/env node
/**
 * 공연장·라이브클럽·클럽 모으기 → public/venues-live.json
 *
 * 1) 인디고(indiego.co.kr) 인디 공연장 목록: 공연장 페이지의 지도 링크에서 이름·좌표
 * 2) OpenStreetMap(Overpass): 지역마다 nightclub·theatre·music_venue·라이브 공연 바
 * 3) 블로그·커뮤니티·나무위키에서 모은 목록(src/data/liveVenues.mjs): 이름으로 1)·2)와 맞추고,
 *    못 찾으면 주소로 좌표를 찾음 (Nominatim → OSM 주소)
 * 지역(src/data/areas.json) 안에 있는 곳만 남김. 앱은 관광공사 공연장과 겹치는 곳을 뺀다.
 *
 *   node scripts/build-venues.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LIVE_VENUES } from "../src/data/liveVenues.mjs";
import { isVenueName, venueKind } from "../src/data/venueName.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "venues-live.json");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const UA = "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)";
const PAGE_BUDGET = Number(process.env.INDIEGO_BUDGET || 200);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const inBox = (p, [s, w, n, e]) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e;
const areaOf = (p) => AREAS.find((a) => inBox(p, a.bbox))?.id;
const HONGDAE = AREAS.find((a) => a.id === "hongdae");
const distM = (a, b) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);
const nk = (s) => String(s || "").replace(/\s|\(.*?\)|[·.,'’-]/g, "").toLowerCase();
// 같은 곳 판별용 핵심 이름: '클럽·소극장·라이브홀' 같은 말과 지점명을 뗌 (소극장 산울림 = 산울림소극장)
const core = (s) => nk(s).replace(/클럽|club|소극장|극장|라이브홀|라이브|홀|hall|live|홍대점|홍대|신촌점|구|theat(?:er|re)|씨어터|시어터/g, "");
const sameCore = (a, b) => {
  const x = core(a), y = core(b);
  return x.length >= 2 && y.length >= 2 && (x === y || (Math.min(x.length, y.length) >= 3 && (x.includes(y) || y.includes(x))));
};
const twin = (x, v) => {
  const d = distM(x, v);
  // 같은 자리 (주소로 대충 찾은 좌표끼리는 제외)
  if (d < 15 && x.how !== "nominatim" && v.how !== "nominatim" && x.how !== "osm-addr" && v.how !== "osm-addr") return true;
  const names = [x.n.ko, x.n.en].filter(Boolean), other = [v.n.ko, v.n.en].filter(Boolean);
  return names.some((a) => other.some((b) => {
    const p = core(a), q = core(b);
    if (p.length < 2 || q.length < 2) return false;
    return (p === q && d < 150) || (d < 60 && sameCore(a, b));
  }));
};
const r6 = (v) => +Number(v).toFixed(6);

async function get(url, opt = {}) {
  const res = await fetch(url, { ...opt, headers: { "User-Agent": UA, "Accept-Language": "ko", ...(opt.headers || {}) }, signal: AbortSignal.timeout(40000) });
  if (!res.ok) throw new Error(`${res.status} ${url.slice(0, 80)}`);
  return res;
}

const report = { at: new Date().toISOString(), indiego: "", osm: "", curated: {}, kept: 0 };

// ───────── 1) 인디고
async function indiego(prev) {
  const cache = prev.indiego ?? {};
  try {
    const html = await (await get("https://www.indiego.co.kr/venues")).text();
    const ids = [...new Set([...html.matchAll(/\/venues\/(\d+)/g)].map((m) => m[1]))];
    let fetched = 0;
    for (const id of ids) {
      const c = cache[id];
      if (c && Date.now() - Date.parse(c.at) < 30 * 864e5) continue;
      if (fetched >= PAGE_BUDGET) break;
      fetched++;
      try {
        const page = await (await get(`https://www.indiego.co.kr/venues/${id}`)).text();
        // 카카오맵 길찾기 링크: map.kakao.com/link/to/<이름>,<위도>,<경도>
        const m = page.match(/map\.kakao\.com\/link\/(?:to|map)\/([^,"'<>]+),(3[3-8]\.\d+),(12[4-9]\.\d+)/);
        const title = page.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/)?.[1];
        const addr = page.match(/(서울(?:특별시|시)?\s[^<>"]{3,60}?(?:로|길)\s?\d+(?:-\d+)?)/)?.[1];
        let name = "";
        try {
          name = m ? decodeURIComponent(m[1]) : "";
        } catch {
          name = m?.[1] ?? "";
        }
        cache[id] = { n: (name || title || "").replace(/\s*[|-]\s*(?:인디고|indiego).*$/i, "").trim(), lat: m ? r6(m[2]) : null, lon: m ? r6(m[3]) : null, addr: addr?.trim(), at: new Date().toISOString().slice(0, 10) };
      } catch (e) {
        cache[id] = { ...(c ?? { n: "", lat: null, lon: null }), at: new Date().toISOString().slice(0, 10), err: String(e.message).slice(0, 60) };
      }
      await sleep(400);
    }
    report.indiego = `목록 ${ids.length}곳, 이번에 ${fetched}곳 받음`;
  } catch (e) {
    report.indiego = `오류: ${String(e.message).slice(0, 120)}`;
  }
  return cache;
}

// ───────── 2) OpenStreetMap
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
  const parts = AREAS.map(({ bbox: [s, w, n, e] }) => {
    const b = `(${s},${w},${n},${e})`;
    return `nwr["amenity"~"^(nightclub|theatre|music_venue|concert_hall|arts_centre)$"]${b};nwr["live_music"="yes"]${b};nwr["club"="music"]${b};`;
  }).join("");
  try {
    const els = await overpass(`[out:json][timeout:120];(${parts});out center tags;`);
    const out = [];
    for (const el of els) {
      const t = el.tags ?? {};
      const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
      const name = t["name:ko"] || t.name;
      if (!lat || !lon || !name) continue;
      if (t.disused === "yes" || t["disused:amenity"]) continue;
      const a = t.amenity;
      // 문화센터·주민센터 같은 arts_centre는 공연장 이름일 때만
      if (a === "arts_centre" && !isVenueName(`${name} ${t["name:en"] || ""}`)) continue;
      if (a === "theatre" && /영화|cinema|cgv|메가박스|롯데시네마/i.test(name)) continue;
      const k = a === "nightclub" ? (t.live_music === "yes" ? "live" : "club") : a === "theatre" || a === "arts_centre" ? (venueKind(name) === "live" ? "live" : "theater") : a === "concert_hall" || a === "music_venue" || t.live_music === "yes" ? "live" : "live";
      out.push({ osm: `${el.type[0]}${el.id}`, k, n: { ko: name, en: t["name:en"], zh: t["name:zh"] || t["name:zh-Hans"], ja: t["name:ja"] }, lat: r6(lat), lon: r6(lon), web: t.website || t["contact:website"] || t["contact:instagram"] });
    }
    report.osm = `${els.length}개 받음, ${out.length}곳 사용`;
    return out;
  } catch (e) {
    report.osm = `오류: ${String(e.message).slice(0, 120)}`;
    return null;
  }
}

// ───────── 3) 주소로 좌표 찾기 (목록에만 있는 클럽)
async function geocode(addr, box) {
  try {
    const u = `https://nominatim.openstreetmap.org/search?format=json&limit=3&countrycodes=kr&accept-language=ko&q=${encodeURIComponent(addr)}`;
    const list = await (await get(u)).json();
    await sleep(1100); // Nominatim 이용 규칙: 초당 1회
    const hit = list.map((x) => ({ lat: Number(x.lat), lon: Number(x.lon) })).find((p) => inBox(p, box));
    if (hit) return { ...hit, how: "nominatim" };
  } catch {
    /* 다음 방법 */
  }
  const m = addr.match(/([가-힣0-9]+(?:로|길))\s(\d+(?:-\d+)?)/);
  if (!m) return null;
  try {
    const [s, w, n, e] = box;
    const els = await overpass(`[out:json][timeout:60];nwr["addr:street"="${m[1]}"]["addr:housenumber"="${m[2]}"](${s},${w},${n},${e});out center 1;`);
    const el = els[0];
    const lat = el?.lat ?? el?.center?.lat, lon = el?.lon ?? el?.center?.lon;
    if (lat && lon) return { lat, lon, how: "osm-addr" };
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
  const ig = await indiego(prev);
  let os = await osm();
  if (!os) os = (prev.venues ?? []).filter((v) => v.osm); // Overpass가 안 되면 지난번 것 유지

  const igList = Object.entries(ig)
    .filter(([, v]) => v.lat && v.lon && v.n)
    .map(([id, v]) => ({ ig: id, n: v.n, lat: v.lat, lon: v.lon, addr: v.addr }));
  const used = new Set();
  const venues = [];
  const prevGeo = new Map((prev.venues ?? []).filter((v) => v.cid && v.how).map((v) => [v.cid, v]));

  // 목록(블로그·커뮤니티) 먼저: 인디고 → OSM → 주소
  for (const c of LIVE_VENUES) {
    const re = new RegExp(c.m, "i");
    const box = HONGDAE.bbox;
    let hit = igList.find((v) => !used.has(`ig${v.ig}`) && re.test(v.n) && inBox(v, box));
    let how = "indiego";
    if (hit) used.add(`ig${hit.ig}`);
    if (!hit) {
      const o = os.find((v) => !used.has(v.osm) && inBox(v, box) && (re.test(v.n.ko) || (v.n.en && re.test(v.n.en))) && (c.k !== "club" || v.k === "club" || v.k === "live"));
      if (o) {
        used.add(o.osm);
        hit = o;
        how = "osm";
      }
    }
    let pos = hit ? { lat: hit.lat, lon: hit.lon } : null;
    if (!pos && prevGeo.has(c.id)) {
      const p = prevGeo.get(c.id);
      pos = { lat: p.lat, lon: p.lon };
      how = p.how;
    }
    if (!pos && c.addr) {
      const g = await geocode(c.addr, box);
      if (g) {
        pos = { lat: r6(g.lat), lon: r6(g.lon) };
        how = g.how;
      }
    }
    report.curated[c.id] = pos ? how : "못 찾음";
    if (!pos) continue;
    venues.push({
      id: `lv-${c.id}`, cid: c.id, area: areaOf(pos) ?? "hongdae", k: c.k, n: c.n, d: c.d, g: c.g, lat: pos.lat, lon: pos.lon, addr: c.addr || hit?.addr, how,
      ig: hit?.ig, osm: hit?.osm, web: hit?.web,
    });
  }
  // 인디고 나머지 (지역 안)
  for (const v of igList) {
    if (used.has(`ig${v.ig}`)) continue;
    const area = areaOf(v);
    if (!area) continue;
    if (venues.some((x) => twin(x, { ...v, n: { ko: v.n } }))) continue;
    used.add(`ig${v.ig}`);
    venues.push({ id: `lv-ig${v.ig}`, area, k: /씨어터|시어터|극장|아트센터|theater/i.test(v.n) ? "theater" : "live", n: { ko: v.n }, lat: v.lat, lon: v.lon, addr: v.addr, how: "indiego", ig: v.ig });
  }
  // OSM 나머지
  for (const v of os) {
    if (used.has(v.osm)) continue;
    const area = areaOf(v);
    if (!area) continue;
    const dup = venues.some((x) => twin(x, v));
    if (dup) continue;
    const n = Object.fromEntries(Object.entries(v.n).filter(([, x]) => x));
    venues.push({ id: `lv-${v.osm}`, area, k: v.k, n, lat: v.lat, lon: v.lon, how: "osm", osm: v.osm, web: v.web });
  }
  const clean = venues.map((v) => Object.fromEntries(Object.entries(v).filter(([, x]) => x != null && x !== "")));
  report.kept = clean.length;
  report.byArea = Object.fromEntries(AREAS.map((a) => [a.id, clean.filter((v) => v.area === a.id).length]));
  console.log(JSON.stringify(report, null, 1));
  await writeFile(OUT, JSON.stringify({ v: 1, updated: new Date().toISOString().slice(0, 10), venues: clean, indiego: ig }));
  await writeFile(join(ROOT, "scripts", "venues-report.json"), JSON.stringify(report, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
