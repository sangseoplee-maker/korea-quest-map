#!/usr/bin/env node
/**
 * 외국인 여행자 시각의 장소 소개 — 영어 위키보야주(en.wikivoyage.org) → public/wikivoyage.json
 *
 * - 지역마다 가운데 10km 안의 위키보야주 문서(geosearch) + 서울·부산 구별 문서(Seoul/…, Busan/…)·강원·제주 도시 문서를 모아
 *   문서 속 장소 목록 틀({{see}}·{{do}}·{{eat}}·{{drink}}·{{buy}}·{{listing}})에서 좌표가 있는 것만 뽑음 (숙소 제외)
 * - 지역 네모 안에 있는 것만 저장: 이름·다른 이름(한글)·종류·좌표·설명(영어)·영업시간·가격·문서 제목
 * - 앱은 장소 카드를 열면 가까운(150m 안) 같은 이름의 항목을 찾아 '외국인 여행 가이드'로 보여 줌
 * 라이선스: 위키보야주 글은 CC BY-SA 4.0 → 문서 링크·라이선스를 함께 표시 (설명은 정리만 하고 고치지 않음)
 * 키 없음. 위키미디어 API 규칙대로 User-Agent를 밝히고 천천히 부름.
 *   node scripts/build-wikivoyage.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "wikivoyage.json");
const API = "https://en.wikivoyage.org/w/api.php";
const UA = "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));

async function api(params) {
  const u = `${API}?${new URLSearchParams({ format: "json", formatversion: "2", ...params })}`;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(u, { headers: { "User-Agent": UA, "Api-User-Agent": UA }, signal: AbortSignal.timeout(30000) });
      if (r.status === 429 || r.status >= 500) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      await sleep(300);
      return j;
    } catch (e) {
      console.log("  다시 시도", e.message);
      await sleep(2000 * (i + 1));
    }
  }
  throw new Error("위키보야주 API 실패");
}

// ───────── 1) 문서 고르기
const titles = new Set(["Seoul", "Busan", "Sokcho", "Gangneung", "Seoraksan National Park", "Yangyang", "Goseong (Gangwon)", "Jeju", "Jeju City", "Seogwipo", "Hallasan National Park"]);
for (const prefix of ["Seoul/", "Busan/"]) {
  const j = await api({ action: "query", list: "allpages", apprefix: prefix, apnamespace: "0", aplimit: "200", apfilterredir: "nonredirects" });
  for (const p of j.query?.allpages ?? []) titles.add(p.title);
}
for (const a of AREAS) {
  const [s, w, n, e] = a.bbox;
  try {
    const j = await api({ action: "query", list: "geosearch", gscoord: `${(s + n) / 2}|${(w + e) / 2}`, gsradius: "10000", gslimit: "20" });
    for (const p of j.query?.geosearch ?? []) titles.add(p.title);
  } catch (e) {
    console.log(`  ! geosearch ${a.id}: ${e.message}`);
  }
}
console.log(`문서 ${titles.size}개`);

// ───────── 2) 글 받기 (50개씩)
const texts = new Map();
const list = [...titles];
for (let i = 0; i < list.length; i += 50) {
  const j = await api({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", redirects: "1", titles: list.slice(i, i + 50).join("|") });
  for (const p of j.query?.pages ?? []) {
    const t = p.revisions?.[0]?.slots?.main?.content;
    if (t && !texts.has(p.title)) texts.set(p.title, t);
  }
}
console.log(`글 ${texts.size}개`);

// ───────── 3) 장소 목록 틀 뽑기
const KINDS = /^(see|do|eat|drink|buy|listing|go)$/i;
/** "{{" 위치에서 짝이 맞는 "}}"까지 */
function templateAt(t, i) {
  let depth = 0;
  for (let k = i; k < t.length - 1; k++) {
    const two = t.slice(k, k + 2);
    if (two === "{{" || two === "[[") {
      depth++;
      k++;
    } else if (two === "}}" || two === "]]") {
      depth--;
      k++;
      if (depth === 0) return t.slice(i + 2, k - 1);
    }
  }
  return null;
}
/** 맨 바깥 | 로 나누기 */
function splitTop(s) {
  const out = [];
  let depth = 0, cur = "";
  for (let k = 0; k < s.length; k++) {
    const two = s.slice(k, k + 2);
    if (two === "{{" || two === "[[") {
      depth++;
      cur += two;
      k++;
      continue;
    }
    if (two === "}}" || two === "]]") {
      depth--;
      cur += two;
      k++;
      continue;
    }
    if (s[k] === "|" && depth === 0) {
      out.push(cur);
      cur = "";
    } else cur += s[k];
  }
  out.push(cur);
  return out;
}
/** 위키 문법 → 글 */
function plain(v) {
  let s = String(v || "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/<ref[\s\S]*?<\/ref>/g, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "");
  for (let i = 0; i < 6 && /\{\{/.test(s); i++)
    s = s.replace(/\{\{([^{}]*)\}\}/g, (_, inner) => {
      const parts = inner.split("|").map((x) => x.trim());
      const name = parts[0].toLowerCase();
      if (/^(lang|ko|nowrap|smallcaps|small|w|wikipedia)$/.test(name)) return parts[parts.length - 1].replace(/^\w+=/, "");
      if (/^(km|m|mi|ft|convert)$/.test(name)) return parts.slice(1, 3).join(" ");
      if (name === "₩" || name === "krw") return `₩${parts[1] ?? ""}`;
      return "";
    });
  s = s
    .replace(/\[\[(?:File|Image):[^\]]*\]\]/gi, "")
    .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, "$1")
    .replace(/\[\[([^\]]*)\]\]/g, "$1")
    .replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, "$1")
    .replace(/\[https?:\/\/\S+\]/g, "")
    .replace(/'{2,}/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length > 700) s = s.slice(0, 700).replace(/[^.!?]*$/, "").trim() + " …";
  return s;
}

const inside = (p) => AREAS.find(({ bbox: [s, w, n, e] }) => p.lat >= s - 0.002 && p.lat <= n + 0.002 && p.lon >= w - 0.002 && p.lon <= e + 0.002);
const items = [];
const seen = new Set();
const byArticle = {};
for (const [title, t] of texts) {
  for (const m of t.matchAll(/\{\{\s*([A-Za-z]+)\s*\|/g)) {
    if (!KINDS.test(m[1])) continue;
    const body = templateAt(t, m.index);
    if (!body) continue;
    const f = {};
    for (const part of splitTop(body).slice(1)) {
      const k = part.indexOf("=");
      if (k > 0) f[part.slice(0, k).trim().toLowerCase()] = part.slice(k + 1).trim();
    }
    let kind = m[1].toLowerCase();
    if (kind === "listing") kind = (f.type || "see").toLowerCase();
    if (!/^(see|do|eat|drink|buy|go)$/.test(kind)) continue; // 숙소 등 제외
    const lat = Number(f.lat), lon = Number(f.long ?? f.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !lat || !lon) continue;
    const area = inside({ lat, lon });
    if (!area) continue;
    const n = plain(f.name);
    const c = plain(f.content ?? f.description);
    if (!n || c.length < 30) continue;
    const key = `${n}|${lat.toFixed(4)}|${lon.toFixed(4)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const alt = plain(f.alt);
    const h = plain(f.hours);
    const p = plain(f.price);
    items.push({ n, ...(alt ? { alt } : {}), k: kind, lat: +lat.toFixed(6), lon: +lon.toFixed(6), c, ...(h ? { h: h.slice(0, 120) } : {}), ...(p ? { p: p.slice(0, 120) } : {}), a: title });
    (byArticle[area.id] ??= {})[title] = (byArticle[area.id][title] ?? 0) + 1;
  }
}
// ───────── 4) 우리 장소와 짝짓기: 가까운(200m) 장소 중 영어 이름이나 한글 다른 이름이 같은 곳 → 한글 이름(ko)을 붙여 둠
//   (앱의 핀 이름은 언어마다 달라서, 카드에서는 한글 이름 + 거리로 찾음)
const norm = (x) => String(x || "").replace(/\(.*?\)|（.*?）/g, "").replace(/\b(the)\b/gi, "").replace(/[^0-9a-z가-힣]/gi, "").toLowerCase();
const same = (a, b) => {
  const x = norm(a), y = norm(b);
  return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 5 && (x.includes(y) || y.includes(x))));
};
const ours = [];
const placesSrc = await readFile(join(ROOT, "src", "lib", "places.ts"), "utf8");
for (const m of placesSrc.matchAll(/lat: ([\d.]+), lon: ([\d.]+),[^\n]*\n\s*name: \{ ko: "([^"]+)", en: "([^"]+)"/g)) ours.push({ lat: +m[1], lon: +m[2], ko: m[3], en: m[4] });
const { readdir } = await import("node:fs/promises");
for (const f of (await readdir(join(ROOT, "public", "places")).catch(() => [])).filter((x) => x.endsWith(".json"))) {
  const j = JSON.parse(await readFile(join(ROOT, "public", "places", f), "utf8").catch(() => "{}") || "{}");
  for (const p of j.places ?? []) if (p.n?.ko) ours.push({ lat: p.lat, lon: p.lon, ko: p.n.ko, en: p.n.en || "" });
}
for (const [file, key] of [["restaurants.json", "restaurants"], ["cafes.json", "cafes"], ["michelin.json", "items"], ["legacy.json", "items"]]) {
  const j = JSON.parse(await readFile(join(ROOT, "public", file), "utf8").catch(() => "{}"));
  const arr = Array.isArray(j) ? j : (j[key] ?? []);
  for (const p of arr) if (p.n?.ko) ours.push({ lat: p.lat, lon: p.lon, ko: p.n.ko, en: p.n.en || "" });
}
const dm = (a, b) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);
let paired = 0;
for (const it of items) {
  const near = ours.filter((o) => dm(o, it) < 200).sort((a, b) => dm(a, it) - dm(b, it));
  const hit = near.find((o) => same(o.en, it.n) || (it.alt && same(o.ko, it.alt)) || same(o.ko, it.n));
  if (hit) {
    it.ko = hit.ko;
    paired++;
  }
}
console.log(`우리 장소 ${ours.length}곳 중 짝 ${paired}/${items.length}`);

// 지역마다 장소가 가장 많이 나온 문서 = 그 지역 여행 가이드
const areas = Object.fromEntries(Object.entries(byArticle).map(([id, m]) => [id, Object.entries(m).sort((a, b) => b[1] - a[1])[0][0]]));
console.log(`장소 ${items.length}곳, 지역 ${Object.keys(areas).length}곳`);
const kinds = {};
for (const it of items) kinds[it.k] = (kinds[it.k] ?? 0) + 1;
console.log("종류", kinds);
if (items.length < 50) {
  console.log("결과가 너무 적어 파일을 바꾸지 않음");
  process.exit(1);
}
await writeFile(OUT, JSON.stringify({ v: 1, updated: new Date().toISOString().slice(0, 10), license: "CC BY-SA 4.0", items, areas }));
