#!/usr/bin/env node
/**
 * 둘레길·등산로: OpenStreetMap의 걷는 길(관계 route=hiking·foot)과 이름 있는 산길·봉우리 → public/trails.json
 *
 * - 서울둘레길 21코스, 한양도성 순성길, 북한산둘레길, 부산 갈맷길, 해파랑길, 제주올레 등 지역 지도(areas.json 네모)를 지나는 것만
 * - 이름 4개 언어·코스 이름은 src/data/trailNames.mjs (모르는 길은 OSM 이름 그대로)
 * - 좌표는 OpenStreetMap(ODbL) — 앱 카드·목록에 출처 표시
 *
 *   node scripts/build-trails.mjs          (모두)
 *   node scripts/build-trails.mjs sac …    (그 지역만 다시)
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { nameRoute, skipRoute } from "../src/data/trailNames.mjs";
import { tidy } from "./lib/trailTidy.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "trails.json");
const REPORT = join(ROOT, "scripts", "trails-report.json");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const UA = "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)";
const only = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = async (f, d) => {
  try {
    return JSON.parse(await readFile(f, "utf8"));
  } catch {
    return d;
  }
};

const MIRRORS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
async function overpass(q) {
  let last;
  for (const url of [...MIRRORS, ...MIRRORS]) {
    try {
      const res = await fetch(url, { method: "POST", body: new URLSearchParams({ data: q }), headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, signal: AbortSignal.timeout(120000) });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      const j = await res.json();
      if (j.remark && /error|timed out/i.test(j.remark)) throw new Error(j.remark.slice(0, 120));
      return j.elements ?? [];
    } catch (e) {
      last = e;
      await sleep(4000);
    }
  }
  throw last;
}

const KX = 111320 * Math.cos((37 * Math.PI) / 180), KY = 110540;
const len = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot((q[1] - p[i][1]) * KX, (q[0] - p[i][0]) * KY), 0);

/** 네모 안 토막들로 자름 (밖으로 한 점씩은 남겨 지도 끝까지 이어지게) */
function cut(p, [s, w, n, e]) {
  const out = [];
  let cur = [];
  const at = (q) => q[0] >= s && q[0] <= n && q[1] >= w && q[1] <= e;
  for (let i = 0; i < p.length; i++) {
    const a = at(p[i]);
    if (a || (i && at(p[i - 1])) || (i + 1 < p.length && at(p[i + 1]))) cur.push(p[i]);
    if (!a && cur.length > 1 && !(i + 1 < p.length && at(p[i + 1]))) {
      out.push(cur);
      cur = [];
    } else if (!a && !(i + 1 < p.length && at(p[i + 1]))) cur = [];
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

/** 끝이 맞닿은 길들을 한 줄로 이음 */
function chain(list) {
  const K = (q) => q[0].toFixed(6) + "," + q[1].toFixed(6);
  const L = list.map((p) => p.slice()), ends = new Map();
  const put = (k, i) => ends.set(k, [...(ends.get(k) ?? []), i]);
  L.forEach((p, i) => (put(K(p[0]), i), put(K(p.at(-1)), i)));
  const used = new Set(), out = [];
  const grow = (p) => {
    for (;;) {
      const next = (ends.get(K(p.at(-1))) ?? []).filter((i) => !used.has(i));
      if (!next.length) return p;
      const i = next[0], q = L[i];
      used.add(i);
      p.push(...(K(q[0]) === K(p.at(-1)) ? q.slice(1) : q.slice(0, -1).reverse()));
    }
  };
  L.forEach((p, i) => {
    if (used.has(i)) return;
    used.add(i);
    const a = grow(p.slice());
    out.push(grow(a.reverse()).reverse());
  });
  return out;
}

/** 2m 안쪽 꺾임은 없앰 (더글러스·포이커) */
function thin(p, tol = 2) {
  if (p.length < 3) return p;
  const [ay, ax] = p[0], [by, bx] = p.at(-1), dx = (bx - ax) * KX, dy = (by - ay) * KY, L = Math.hypot(dx, dy);
  let m = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const ex = (p[i][1] - ax) * KX, ey = (p[i][0] - ay) * KY, d = L < 0.5 ? Math.hypot(ex, ey) : Math.abs(ex * dy - ey * dx) / L;
    if (d > m) (m = d), (at = i);
  }
  return m <= tol ? [p[0], p.at(-1)] : [...thin(p.slice(0, at + 1), tol).slice(0, -1), ...thin(p.slice(at), tol)];
}
const flat = (p) => thin(p).flatMap(([a, b]) => [+a.toFixed(5), +b.toFixed(5)]);

const old = await read(OUT, {});
const PREV = old.v === 2 ? old : { routes: {}, areas: {} };
const report = { at: new Date().toISOString(), failed: {}, relations: {}, areas: {} };
const routes = {}, areas = {};

async function one(A) {
  const [s, w, n, e] = A.bbox, bb = `${s},${w},${n},${e}`;
  let els;
  try {
    els = await overpass(`[out:json][timeout:90];
relation["route"~"^(hiking|foot|walking)$"](${bb})->.r;
.r out body;
way(r.r)(${bb});out skel geom;
way["highway"~"^(path|footway|steps|track)$"]["name"](${bb});out tags geom;
node["natural"="peak"]["name"](${bb});out;`);
  } catch (err) {
    report.failed[A.id] = err.message;
    await sleep(2000);
    return;
  }
  delete report.failed[A.id];
  const ways = new Map(), named = [], peaks = [], rels = [];
  for (const el of els) {
    if (el.type === "relation") rels.push(el);
    else if (el.type === "node") peaks.push(el);
    else if (el.geometry) {
      const g = el.geometry.filter(Boolean).map((q) => [q.lat, q.lon]);
      if (g.length < 2) continue;
      if (!ways.has(el.id)) ways.set(el.id, g);
      if (el.tags?.name) named.push({ t: el.tags, g });
    }
  }
  const lines = [], onRoute = new Set();
  for (const r of rels) {
    const t = r.tags ?? {}, id = "r" + r.id;
    report.relations[r.id] ??= { name: t.name, en: t["name:en"], ref: t.ref, net: t.network, km: t.distance, areas: [] };
    if (skipRoute(t)) {
      report.relations[r.id].skip = true;
      continue;
    }
    const nm = nameRoute(t, r.id);
    if (!nm) continue;
    const my = (r.members ?? []).filter((m) => m.type === "way" && ways.has(m.ref));
    const parts = chain(my.map((m) => ways.get(m.ref))).flatMap((p) => cut(p, A.bbox)), L = parts.reduce((q, p) => q + len(p), 0);
    if (L < 60) continue;
    my.forEach((m) => onRoute.add(m.ref));
    report.relations[r.id].areas.push(`${A.id} ${(L / 1000).toFixed(1)}`);
    routes[id] = nm;
    lines.push({ r: id, km: +(L / 1000).toFixed(1), p: parts.filter((p) => len(p) > 12).map(flat) });
  }
  // 이름 있는 산길 (둘레길에 든 것도 이름은 따로 — 등산로 이름표용)
  const by = new Map();
  for (const { t, g } of named) {
    const k = t.name.trim();
    if (/아파트|주차장|지하|상가|통로|육교|횡단/.test(k)) continue;
    const o = by.get(k) ?? by.set(k, { n: k, en: t["name:en"], g: [] }).get(k);
    o.en ??= t["name:en"];
    o.g.push(g);
  }
  const paths = [];
  for (const o of by.values()) {
    const parts = chain(o.g).flatMap((p) => cut(p, A.bbox)), L = parts.reduce((q, p) => q + len(p), 0);
    if (L < 90) continue;
    paths.push({ n: o.n, ...(o.en ? { en: o.en } : {}), km: +(L / 1000).toFixed(2), p: parts.filter((p) => len(p) > 12).map(flat) });
  }
  const top = peaks.map((k) => ({ n: k.tags.name, ...(k.tags["name:en"] ? { en: k.tags["name:en"] } : {}), ...(parseFloat(k.tags.ele) ? { m: Math.round(parseFloat(k.tags.ele)) } : {}), lat: +k.lat.toFixed(5), lon: +k.lon.toFixed(5) }));
  areas[A.id] = { routes: lines.sort((a, b) => b.km - a.km), paths: paths.sort((a, b) => b.km - a.km), peaks: top };
  report.areas[A.id] = { routes: lines.map((l) => `${routes[l.r].n.ko} ${l.km}`), paths: paths.map((p) => `${p.n} ${p.km}`), peaks: top.map((p) => `${p.n} ${p.m ?? ""}`) };
  console.log(A.id, "길", lines.length, "산길", paths.length, "봉우리", top.length);
  await sleep(1200);
}
for (const A of AREAS) if (!only.length || only.includes(A.id)) await one(A);
// 바쁜 서버에 걸린 지역은 한 번 더
for (const A of AREAS) if (report.failed[A.id]) await one(A);
// 이름·겹침 정리. 못 받은 지역은 지난번 결과 유지
const T = tidy({ routes, areas }, report.relations);
const done = Object.fromEntries(AREAS.flatMap((A) => (T.areas[A.id] ?? PREV.areas[A.id] ? [[A.id, T.areas[A.id] ?? PREV.areas[A.id]]] : [])));
const names = {};
for (const a of Object.values(done)) for (const l of a.routes) names[l.r] ??= T.routes[l.r] ?? PREV.routes[l.r];
const line = (o) => Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n");
if (Object.keys(report.failed).length > AREAS.length / 2 && !only.length) {
  console.error("절반 넘게 실패 — 그대로 둠");
  process.exit(1);
}
await writeFile(OUT, `{"v":2,"at":${JSON.stringify(report.at)},"routes":{\n${line(names)}\n},"areas":{\n${line(done)}\n}}\n`);
await writeFile(REPORT, JSON.stringify(report, null, 1) + "\n");
console.log("길", Object.keys(names).length, "· 실패", Object.keys(report.failed).length);
