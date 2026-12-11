#!/usr/bin/env node
/**
 * 한강공원 11곳: 사람들이 많이 모이는 곳 + 공원 안 편의점 → public/hangang.json
 *
 * - 모이는 곳: src/data/hangangSpots.mjs 의 이름을 OpenStreetMap에서 찾아 좌표 (못 찾으면 at 또는 보고서에)
 * - 편의점: OpenStreetMap shop=convenience 중 공원 영역 안(가장자리 60m 포함)
 * - 붐빔 정도는 저장하지 않음: 앱이 서울시 실시간 도시데이터(공원 코드)로 볼 때마다 가져옴
 * OpenStreetMap 데이터는 ODbL — 앱 카드에 출처 표시.
 *
 *   node scripts/build-hangang.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { HANGANG_PARKS } from "../src/data/hangangSpots.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "hangang.json");
const REPORT = join(ROOT, "scripts", "hangang-report.json");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
// 공원 대략 위치: 서울시 도시데이터 장소 좌표 (여기서 ±2~3km 안만 찾아 Overpass 부담 줄임)
const CITY = JSON.parse(await readFile(join(ROOT, "public", "city-places.json"), "utf8"));
const cityList = Array.isArray(CITY) ? CITY : (CITY.places ?? Object.values(CITY));
const UA = "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)";
const inBox = (p, [s, w, n, e]) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e;
const areaOf = (p) => AREAS.find((a) => inBox(p, a.bbox))?.id ?? null;
const r6 = (v) => +Number(v).toFixed(6);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MIRRORS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
async function overpass(q) {
  let last;
  for (const url of [...MIRRORS, ...MIRRORS]) {
    try {
      const res = await fetch(url, {
        method: "POST",
        body: new URLSearchParams({ data: q }),
        headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
        signal: AbortSignal.timeout(120000),
      });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return (await res.json()).elements ?? [];
    } catch (e) {
      last = e;
      await sleep(3000);
    }
  }
  throw last;
}
const pos = (el) => ({ lat: el.lat ?? el.center?.lat, lon: el.lon ?? el.center?.lon });

// 점이 다각형 안에 있는지
function inPoly(p, ring) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [yi, xi] = ring[i], [yj, xj] = ring[j];
    if (yi > p.lat !== yj > p.lat && p.lon < ((xj - xi) * (p.lat - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function nearRing(p, ring, m) {
  const k = 1 / 111000;
  for (let i = 0; i < ring.length - 1; i++) {
    const [ay, ax] = ring[i], [by, bx] = ring[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((p.lon - ax) * dx + (p.lat - ay) * dy) / (dx * dx + dy * dy || 1)));
    const ex = (p.lon - ax - t * dx) * 0.886, ey = p.lat - ay - t * dy;
    if (Math.hypot(ex, ey) < m * k) return true;
  }
  return false;
}

const report = { at: new Date().toISOString(), parks: {} };
// Overpass가 시간 초과로 실패한 공원은 지난번 결과를 그대로 씀
let PREV = [];
try {
  PREV = JSON.parse(await readFile(OUT, "utf8")).parks ?? [];
} catch {}
const prevOf = (id) => PREV.find((x) => x.id === id);
const parks = [];

for (const P of HANGANG_PARKS) {
  const rp = (report.parks[P.id] = { park: "", hot: {}, cvs: 0 });
  // 1) 공원 영역 (여러 조각일 수 있음)
  let rings = [];
  let bb = null;
  const cp = cityList.find((c) => c.code === P.code);
  const around = cp ? `(${cp.lat - 0.03},${cp.lon - 0.045},${cp.lat + 0.03},${cp.lon + 0.045})` : "(37.42,126.76,37.70,127.18)";
  try {
    const els = await overpass(`[out:json][timeout:60];(way["leisure"~"^(park|recreation_ground)$"]["name"~"한강"]["name"~"${P.key}"]${around};relation["leisure"~"^(park|recreation_ground)$"]["name"~"한강"]["name"~"${P.key}"]${around};);out geom;`);
    for (const el of els) {
      if (el.geometry) rings.push(el.geometry.map((g) => [g.lat, g.lon]));
      for (const m of el.members ?? []) if (m.role === "outer" && m.geometry) rings.push(m.geometry.map((g) => [g.lat, g.lon]));
    }
    rp.park = `${els.map((e) => e.tags?.name).join(", ")} · 조각 ${rings.length}`;
  } catch (e) {
    rp.park = `실패 ${e.message}`;
    const old = prevOf(P.id);
    if (old && (old.hot?.length || old.cvs?.length)) {
      rp.park += " → 지난번 결과 유지";
      parks.push(old);
      await sleep(1500);
      continue;
    }
  }
  // 너무 큰 조각(섬 전체 같은 것)은 빼고, 공원을 못 찾으면 도시데이터 지점 둘레 약 700m를 공원으로 봄
  const km2 = (r) => {
    let a = 0;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][1] * 88.3) * (r[i][0] * 110.5) - (r[i][1] * 88.3) * (r[j][0] * 110.5);
    return Math.abs(a / 2);
  };
  rings = rings.filter((r) => r.length > 3 && km2(r) < 2.5);
  rp.rings = rings.map((r) => +km2(r).toFixed(2));
  if (!rings.length && cp) {
    const d = 0.0065;
    rings = [[[cp.lat - d, cp.lon - d * 1.25], [cp.lat - d, cp.lon + d * 1.25], [cp.lat + d, cp.lon + d * 1.25], [cp.lat + d, cp.lon - d * 1.25], [cp.lat - d, cp.lon - d * 1.25]]];
    rp.rings = ["도시데이터 지점 둘레"];
  }
  if (rings.length) {
    const ys = rings.flat().map((p) => p[0]), xs = rings.flat().map((p) => p[1]);
    bb = [Math.min(...ys) - 0.002, Math.min(...xs) - 0.002, Math.max(...ys) + 0.002, Math.max(...xs) + 0.002];
  }
  await sleep(1500);
  if (!bb) {
    parks.push({ id: P.id, code: P.code, n: P.n, hot: [], cvs: [] });
    continue;
  }
  const B = `(${bb.join(",")})`;
  // 2) 모이는 곳 + 편의점 한 번에
  let els = [];
  try {
    const hq = P.hot.map((h) => `nwr["name"~"${h.m}"]${B};`).join("");
    els = await overpass(`[out:json][timeout:90];(${hq}nwr["shop"="convenience"]${B};);out center tags;`);
  } catch (e) {
    rp.err = e.message;
    const old = prevOf(P.id);
    if (old && (old.hot?.length || old.cvs?.length)) {
      rp.err += " → 지난번 결과 유지";
      parks.push(old);
      continue;
    }
  }
  await sleep(1500);
  const inside = (p) => rings.some((r) => inPoly(p, r) || nearRing(p, r, 60));

  const hot = [];
  for (const h of P.hot) {
    const re = new RegExp(h.m);
    // 이름이 맞는 것 중 공원 안·가까운 것 우선, 넓은 것(공원·섬)은 가운데 좌표
    const junk = (t) =>
      t.shop || t.aeroway || t.highway || t.public_transport || t.railway ||
      /^(parking|toilets|bicycle_rental|cafe|restaurant|fast_food|bar|pub|vending_machine|atm|bench|waste_basket|drinking_water)$/.test(t.amenity || "") ||
      /^(playground|pitch)$/.test(t.leisure || "") ||
      /주차장|정류장|정류소|화장실|인증센터|대여소|헬기|착륙장|\s앞(\s|$)|매표소|입구/.test(t.name);
    // 이름이 짧고(딱 그 장소) 공원 안인 것부터
    const hits = els
      .filter((el) => el.tags?.name && re.test(el.tags.name) && !junk(el.tags))
      .map((el) => ({ el, p: pos(el) }))
      .filter((x) => x.p.lat)
      .sort((a, b) => a.el.tags.name.length - b.el.tags.name.length);
    const best = hits.find((x) => inside(x.p)) ?? hits[0];
    let p = best?.p ?? null;
    let how = best ? `osm:${best.el.tags.name}` : "";
    if (!p && h.at) {
      p = { lat: h.at[0], lon: h.at[1] };
      how = "at";
    }
    rp.hot[h.n.ko] = p ? how : "못 찾음";
    if (!p) continue;
    hot.push({ id: `hg-${P.id}-${hot.length}`, n: h.n, d: h.d, lat: r6(p.lat), lon: r6(p.lon), area: areaOf(p) });
  }

  const seen = new Set();
  const cvs = [];
  for (const el of els.filter((e) => e.tags?.shop === "convenience")) {
    const p = pos(el);
    const nm = `${el.tags.name || ""} ${el.tags.branch || ""}`;
    const ok = rings.some((r) => inPoly(p, r)) || (/한강|공원|나들목/.test(nm) && rings.some((r) => nearRing(p, r, 80)));
    if (!p.lat || !ok) continue;
    const k = `${p.lat.toFixed(4)},${p.lon.toFixed(4)}`;
    if (seen.has(k)) continue;
    seen.add(k);
    const t = el.tags;
    cvs.push({
      id: `cv-${el.type[0]}${el.id}`,
      n: { ko: t["name:ko"] || t.name || t.brand || "편의점", en: t["name:en"] || t["brand:en"] },
      brand: t.brand || t["brand:ko"] || undefined,
      lat: r6(p.lat),
      lon: r6(p.lon),
      hours: t.opening_hours || undefined,
      area: areaOf(p),
    });
  }
  rp.cvs = cvs.length;
  const c = rings.flat();
  parks.push({
    id: P.id, code: P.code, n: P.n,
    lat: r6(c.reduce((a, p) => a + p[0], 0) / c.length), lon: r6(c.reduce((a, p) => a + p[1], 0) / c.length),
    hot, cvs,
  });
}

await writeFile(OUT, JSON.stringify({ at: report.at, src: "OpenStreetMap contributors (ODbL)", parks }) + "\n");
await writeFile(REPORT, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
