#!/usr/bin/env node
/**
 * 유튜버 맛집 — 유명 유튜버가 영상에서 다녀간 식당 → public/youtubers.json
 *
 *  - 명단: src/data/youtuberFood.mjs (유튜버 본인 채널 공개 영상의 제목·주소만 옮겨 적음, 영상 내용은 저장 안 함)
 *  - 위치 찾는 순서 (모두 영상 제목의 동네·역 이름 둘레 안에서만):
 *      1) 카카오 로컬 키워드 검색 (KAKAO_REST_KEY 있을 때, 음식점·카페 종류만) — 폐업한 곳은 보통 안 나옴
 *      2) 우리 지도에 이미 있는 식당 (관광공사·OSM 식당·카페·미쉐린·방문할 가치) 이름
 *      3) OpenStreetMap 식당·카페 이름 (Overpass)
 *      4) addr(도로명 주소)를 적어 둔 곳은 Nominatim
 *  - 못 찾은 곳(폐업·이전·이름 다름)은 지도에 안 넣고 scripts/youtubers-report.json 에 남김
 * 네이버·카카오 블로그·카페 글이나 유튜브 페이지는 긁지 않음.
 *
 *   node scripts/build-youtubers.mjs            # (Actions) 카카오·OSM까지
 *   node scripts/build-youtubers.mjs --offline  # 네트워크 없이 우리 지도 데이터만으로 (시험용)
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CREATORS, YT_FOOD, TITLES, YT_EDITION } from "../src/data/youtuberFood.mjs";
import { romanize } from "./romanize.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "youtubers.json");
const REPORT = join(ROOT, "scripts", "youtubers-report.json");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const UA = "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)";
const OFFLINE = process.argv.includes("--offline");
const KAKAO = OFFLINE ? "" : process.env.KAKAO_REST_KEY || "";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r6 = (v) => +Number(v).toFixed(6);
const distM = (a, b) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);
const areaOf = (p) => AREAS.find(({ bbox: [s, w, n, e] }) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e)?.id ?? null;

// 영상 제목에 나온 동네·역 → 대략 가운데와 찾을 반경(m). 영상 속 가게는 이 둘레에서만 받아들임
const HINT = {
  을지로: [37.5663, 126.991, 1500], 종로: [37.5704, 126.9831, 1500], 명동: [37.5609, 126.986, 1000], 충무로: [37.5612, 126.9945, 1000],
  남대문: [37.5592, 126.9775, 1000], 시청역: [37.5657, 126.9769, 1000], 독립문: [37.5723, 126.96, 1000], 서촌: [37.58, 126.97, 1200],
  이촌역: [37.5222, 126.974, 1500], 남영동: [37.544, 126.9715, 1000], 문배동: [37.536, 126.97, 1000], 한남동: [37.5345, 127.003, 1500],
  이태원: [37.5345, 126.9945, 1200], 녹사평역: [37.5345, 126.987, 1000], 경리단길: [37.539, 126.9905, 1000], 신당역: [37.5657, 127.0178, 1000],
  신당동: [37.565, 127.015, 1500], 성수동: [37.5445, 127.056, 1800], 성수역: [37.5445, 127.056, 1500], 서교동: [37.554, 126.918, 1500],
  망원역: [37.556, 126.91, 1000], 망원동: [37.556, 126.905, 1500], 연남동: [37.563, 126.923, 1200], 홍대: [37.556, 126.9236, 1500],
  신촌: [37.556, 126.937, 1500], 여의도: [37.525, 126.925, 2500], 신사역: [37.5163, 127.02, 1000], 잠원동: [37.515, 127.01, 1500],
  압구정로데오: [37.527, 127.04, 1000], 삼성역: [37.509, 127.063, 1200], 반포동: [37.505, 127.0, 2000],
  합정: [37.549, 126.914, 1000], 마포: [37.548, 126.93, 2500], 압구정: [37.527, 127.033, 1500], 청담: [37.524, 127.048, 1500],
  광화문: [37.5715, 126.9768, 900], 광장시장: [37.57, 126.9995, 500], 동대문시장: [37.5695, 127.006, 900], 평화시장: [37.5685, 127.007, 600],
  선릉: [37.5045, 127.049, 900], 강남역: [37.498, 127.0276, 1000], 강남: [37.505, 127.035, 2500], 용산: [37.53, 126.97, 1800],
  삼각지: [37.535, 126.973, 800], 신용산역: [37.529, 126.968, 700], 영등포: [37.517, 126.905, 2000], 해방촌: [37.543, 126.986, 900],
  종로5가: [37.5709, 127.002, 1200], 장충동: [37.557, 127.006, 1000], 잠실: [37.512, 127.1, 2500],
  광안리: [35.154, 129.118, 2500], 남천동: [35.141, 129.112, 1500], 서면: [35.157, 129.059, 1500],
  해운대: [35.163, 129.16, 3000], 중앙역: [35.104, 129.036, 1200], 부산: [35.16, 129.06, 22000], 속초: [38.207, 128.592, 9000],
};
const CITY_BOX = { seoul: [37.413, 126.734, 37.716, 127.27], busan: [34.88, 128.76, 35.4, 129.32], gangwon: [37.483, 128.199, 38.632, 129.195] };
const inBox = (p, [s, w, n, e]) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e;

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[\s·・.,'’&\-_/]/g, "");
/** 이름이 같은 가게인지: 2 = 똑같음, 1 = 뒤에 '본점'·'OO점'만 붙었거나 4글자 넘는 이름을 품음 */
function same(name, keys) {
  const n = norm(name);
  if (!n) return 0;
  if (keys.some((k) => n === k)) return 2;
  return keys.some((k) => (n.startsWith(k) && /^(본점|본관|별관|[가-힣a-z0-9]{1,6}점)$/.test(n.slice(k.length))) || (k.length >= 4 && n.includes(k)) || (n.length >= 4 && k.includes(n))) ? 1 : 0;
}

// ───────── 1) 카카오 로컬 (공식 API, 키는 GitHub 비밀값)
const usage = { kakao: 0, overpass: 0, nominatim: 0, youtube: 0, fail: 0 };
async function kakaoFind(q, near) {
  if (!KAKAO) return null;
  const [lat, lon, r] = near;
  const u = `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(q)}&x=${lon}&y=${lat}&radius=${Math.min(20000, r)}&size=15&sort=accuracy`;
  try {
    usage.kakao++;
    const res = await fetch(u, { headers: { Authorization: `KakaoAK ${KAKAO}` }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`kakao ${res.status}`);
    return (await res.json()).documents ?? [];
  } catch (e) {
    usage.fail++;
    console.warn(String(e));
    return null;
  }
}

// ───────── 2) 우리 지도에 이미 있는 식당·카페
async function loadOurs() {
  const J = async (f) => JSON.parse(await readFile(join(ROOT, "public", f), "utf8").catch(() => "{}") || "{}");
  const out = [];
  const add = (arr, src, id = (x) => x.id) => {
    for (const x of arr ?? []) if (x?.n?.ko && Number.isFinite(x.lat)) out.push({ id: id(x), name: x.n.ko, lat: x.lat, lon: x.lon, src });
  };
  add((await J("restaurants.json")).restaurants, "osm-food");
  add((await J("cafes.json")).cafes, "osm-cafe");
  add((await J("michelin.json")).items, "michelin");
  add((await J("legacy.json")).items, "legacy");
  for (const f of await readdir(join(ROOT, "public", "places")).catch(() => [])) {
    const d = await J(`places/${f}`);
    add((d.places ?? []).filter((p) => p.c === "food" || p.c === "cafe"), "tour");
  }
  return out;
}

// ───────── 3) OpenStreetMap
const MIRRORS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
async function overpass(q) {
  for (const url of MIRRORS) {
    try {
      usage.overpass++;
      const res = await fetch(url, { method: "POST", body: new URLSearchParams({ data: q }), headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, signal: AbortSignal.timeout(200000) });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return (await res.json()).elements ?? [];
    } catch (e) {
      console.warn(String(e));
      await sleep(5000);
    }
  }
  usage.fail++;
  return [];
}
const esc = (s) => s.replace(/[\\"^$.|?*+()[\]{}]/g, (c) => `\\${c}`);
/** 도시마다 한 번: 명단의 모든 이름을 한 번에 OSM 식당·카페에서 찾아 둠 (가게마다 물으면 너무 느림) */
const osmPool = { seoul: [], busan: [], gangwon: [] };
const osmCount = {};
const osmFailed = []; // 이름이 많은데 OSM이 한 곳도 안 준 도시 = 서버 실패
async function osmPrefetch() {
  if (OFFLINE) return;
  for (const [city, box] of Object.entries(CITY_BOX)) {
    const names = Object.values(YT_FOOD)
      .flat()
      .filter(([, , , o = {}]) => (o.city ?? "seoul") === city)
      .flatMap(([name, , , o = {}]) => [name, ...(o.alias ?? [])]);
    if (!names.length) continue;
    const rx = [...new Set(names.map(norm))].map((k) => [...k].map(esc).join("\\s*")).join("|");
    let els = [];
    for (let i = 0; i < 3 && !els.length; i++) {
      if (i) await sleep(30000);
      els = await overpass(`[out:json][timeout:180];nwr["name"~"${rx}"]["amenity"~"restaurant|cafe|fast_food|pub|bar|food_court"](${box.join(",")});out center tags;`);
    }
    if (!els.length && names.length > 30) osmFailed.push(city);
    osmPool[city] = els.map((x) => ({ id: `${x.type}/${x.id}`, name: x.tags?.name ?? "", lat: x.lat ?? x.center?.lat, lon: x.lon ?? x.center?.lon })).filter((x) => Number.isFinite(x.lat));
    console.log(`OSM ${city}: ${osmPool[city].length}`);
    osmCount[city] = els.length ? osmPool[city].length : "실패 또는 0";
    await sleep(3000);
  }
}

// ───────── 4) 주소 (Nominatim, 초당 1회)
async function nominatim(q) {
  if (OFFLINE) return null;
  try {
    usage.nominatim++;
    const u = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=kr&accept-language=ko&q=${encodeURIComponent(q)}`;
    const list = await (await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30000) })).json();
    await sleep(1100);
    return list[0] ? { lat: Number(list[0].lat), lon: Number(list[0].lon) } : null;
  } catch {
    usage.fail++;
    return null;
  }
}

// ───────── 영상 확인: 채널(ch·handle)을 적어 둔 유튜버는 유튜브에서 직접 확인한 영상만 씀
//  1) oEmbed(유튜브 공식 미리보기)로 영상이 그 유튜버 채널 것인지 보고 공식 제목을 받음
//  2) 가게 이름이 영상 제목에 있거나, 그 채널 영상 설명(RSS·채널 검색 결과의 설명 줄)에 있어야 함
// 설명은 확인에만 쓰고 저장 안 함. 유튜브를 못 읽으면 지난번에 확인된 영상만 그대로 둠
const PREV = await readFile(OUT, "utf8").then(JSON.parse).catch(() => ({ items: [] }));
const prevV = new Map(PREV.items.flatMap((it) => it.v.map((v) => [`${v.c}:${v.id}`, v])));
const YH = { "accept-language": "ko-KR,ko;q=0.9", cookie: "CONSENT=YES+1; SOCS=CAI", "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36" };
async function ytGet(u) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(u, { headers: YH, signal: AbortSignal.timeout(15000) });
      usage.youtube++;
      if (r.ok) return await r.text();
      if (r.status === 404 || r.status === 401) return "";
    } catch {}
    await sleep(1500);
  }
  usage.fail++;
  return null;
}
const decodeHtml = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const ytText = (o) => (o ? (o.simpleText ?? o.content ?? (o.runs || []).map((r) => r.text).join("")) : "");
function ytWalk(o, out) {
  if (!o || typeof o !== "object") return;
  if (Array.isArray(o)) return o.forEach((x) => ytWalk(x, out));
  if (typeof o.videoId === "string" && o.title) out.set(o.videoId, `${ytText(o.title)}\n${ytText(o.descriptionSnippet)}`);
  for (const k in o) ytWalk(o[k], out);
}
const rssCache = new Map();
async function rssOf(ch) {
  if (!rssCache.has(ch)) {
    const x = (await ytGet(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch}`)) ?? "";
    const m = new Map();
    for (const e of x.split("<entry>").slice(1)) {
      const id = e.match(/<yt:videoId>([^<]+)/)?.[1];
      if (id) m.set(id, decodeHtml(`${e.match(/<title>([^<]*)/)?.[1] ?? ""}\n${e.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1] ?? ""}`));
    }
    rssCache.set(ch, m);
  }
  return rssCache.get(ch);
}
/** → { ok, t, why } / null(유튜브를 못 읽음) */
async function ytCheck(who, id, name, keys, src, alias = []) {
  if (OFFLINE) return null;
  const oe = await ytGet(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`);
  if (oe === null) return null;
  let j = null;
  try {
    j = JSON.parse(oe);
  } catch {}
  // 퍼가기를 막은 영상은 oEmbed가 답하지 않음 → 그 채널 안 검색 결과에 영상이 나오는지로 주인 확인
  if (j && !String(j.author_url || "").toLowerCase().endsWith(`/${who.handle.toLowerCase()}`)) return { ok: false, why: `다른 채널 영상(${j.author_name})` };
  const has = (s) => keys.some((k) => norm(s).includes(k));
  let t = j?.title || "";
  if (j && has(t)) return { ok: true, t };
  if (j && has((await rssOf(who.ch)).get(id) ?? "")) return { ok: true, t };
  const found = new Map();
  for (const q of [name, ...alias]) {
    const h = await ytGet(`https://www.youtube.com/channel/${who.ch}/search?query=${encodeURIComponent(q)}`);
    const m = h?.match(/var ytInitialData = (\{.*?\});<\/script>/s);
    try {
      if (m) ytWalk(JSON.parse(m[1]), found);
    } catch {}
    await sleep(400);
    if (found.has(id)) break;
  }
  const hit = found.get(id);
  if (!j) {
    if (!hit) return { ok: false, why: "그 채널에서 영상을 못 찾음(비공개·삭제일 수 있음)" };
    t = hit.split("\n")[0];
    if (has(hit)) return { ok: true, t };
    if (has((await rssOf(who.ch)).get(id) ?? "")) return { ok: true, t };
  } else if (has(hit ?? "")) return { ok: true, t };
  // 제목·설명에 가게 이름이 없는 회차(또간집 등): 그 채널 영상인 것만 확인하고, 가게 이름은 명단에 적은 기사(src)를 근거로 받음
  if (src) return { ok: true, t, src };
  return { ok: false, why: "제목·설명에서 가게 이름을 못 찾음" };
}

// ───────── 명단 → 좌표
const ours = await loadOurs();
await osmPrefetch();
const items = new Map(); // id → item (같은 가게가 여러 유튜버·영상에 나오면 영상만 더함)
const report = { at: new Date().toISOString(), kakao: !!KAKAO, offline: OFFLINE, found: [], missing: [], offMap: [], closed: [], unverified: [] };
const slug = (s) => romanize(s).toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 28);

for (const [c, list] of Object.entries(YT_FOOD)) {
  const who = CREATORS[c];
  for (const [name, near, vids, o = {}] of list) {
    if (o.closed) {
      report.closed.push(`${who.name.ko.split(" · ")[0]} · ${name} (${near})`);
      continue;
    }
    const keys = [name, ...(o.alias ?? [])].map(norm);
    let videos = (Array.isArray(vids) ? vids : [vids]).map((id) => ({ c, id, t: TITLES[id] ?? who.title?.(name, near) ?? name }));
    if (who.ch) {
      const ok = [];
      for (const v of videos) {
        if (OFFLINE) {
          ok.push(prevV.get(`${c}:${v.id}`) ?? v); // 미리보기용: 확인은 Actions에서
          continue;
        }
        const r = await ytCheck(who, v.id, name, keys, o.src, o.alias);
        const prev = prevV.get(`${c}:${v.id}`);
        if (r?.ok) ok.push({ c, id: v.id, t: r.t || v.t, ...(r.src ? { s: r.src } : {}) });
        else if (!r && prev) ok.push(prev);
        else report.unverified.push(`${who.name.ko} · ${name} (${v.id}) — ${r?.why ?? "유튜브를 못 읽음"}`);
      }
      if (!ok.length) continue;
      videos = ok;
    }
    const city = o.city ?? "seoul";
    const h = HINT[near] ?? (city === "busan" ? HINT["부산"] : city === "gangwon" ? HINT["속초"] : null);
    if (!h) {
      report.missing.push(`${who.name.ko.split(" · ")[0]} · ${name} (${near}) — 동네 힌트 없음`);
      continue;
    }
    const center = { lat: h[0], lon: h[1] };
    const okAt = (p) => p && inBox(p, CITY_BOX[city]) && distM(p, center) <= h[2];
    let at = null, how = "", pin;

    // 1) 카카오: '동네 이름 + 가게 이름'으로, 음식점(FD6)·카페(CE7)만
    const docs = await kakaoFind(`${near === "부산" ? "부산" : near} ${name}`, h);
    if (docs?.length) {
      const hit = docs
        .filter((d) => ["FD6", "CE7"].includes(d.category_group_code) || /음식점|카페/.test(d.category_name || ""))
        .map((d) => ({ d, s: same(d.place_name, keys), p: { lat: Number(d.y), lon: Number(d.x) } }))
        .filter((x) => x.s && okAt(x.p))
        .sort((a, b) => b.s - a.s || distM(a.p, center) - distM(b.p, center))[0];
      if (hit) {
        at = hit.p;
        how = "kakao";
        o.addr ??= hit.d.road_address_name || hit.d.address_name;
        o.kakaoName = hit.d.place_name;
      }
      await sleep(120);
    }
    // 2) 우리 지도 데이터
    const mine = ours
      .map((p) => ({ p, s: same(p.name, keys) }))
      .filter((x) => x.s && okAt(x.p))
      .sort((a, b) => b.s - a.s || distM(a.p, at ?? center) - distM(b.p, at ?? center))[0];
    if (mine && (!at || distM(mine.p, at) < 120)) {
      pin = mine.p.id;
      if (!at) {
        at = mine.p;
        how = mine.p.src;
      }
    }
    // 3) OpenStreetMap
    if (!at) {
      const osm = osmPool[city].map((p) => ({ p, s: same(p.name, keys) })).filter((x) => x.s && okAt(x.p)).sort((a, b) => b.s - a.s || distM(a.p, center) - distM(b.p, center))[0];
      if (osm) {
        at = osm.p;
        how = `osm ${osm.p.id}`;
      }
    }
    // 4) 적어 둔 주소
    if (!at && o.addr) {
      const g = await nominatim(o.addr);
      if (okAt(g)) {
        at = g;
        how = "addr";
      }
    }
    if (!at) {
      // 이름이 비슷한 OSM 점이 있으면 무엇이 얼마나 떨어졌는지 남김 (명단 이름·별칭 보충용)
      const near1 = osmPool[city].filter((p) => same(p.name, keys)).sort((a, b) => distM(a, center) - distM(b, center))[0];
      report.missing.push(`${who.name.ko.split(" · ")[0]} · ${name} (${near})${near1 ? ` — OSM '${near1.name}' ${Math.round(distM(near1, center))}m` : ""}`);
      continue;
    }
    let id = pin ?? `yt-${slug(name) || norm(name)}`;
    // 이름만 같은 다른 가게(예: 문배동·마포 진미식당)는 따로
    if (items.has(id) && distM(items.get(id), at) > 300) id += `-${slug(near)}`;
    const area = areaOf(at);
    const prev = items.get(id);
    if (prev) {
      for (const v of videos) if (!prev.v.some((x) => x.id === v.id && x.c === v.c)) prev.v.push(v);
      continue;
    }
    items.set(id, {
      id,
      ...(pin ? { pin } : {}),
      n: { ko: name, en: romanize(name) },
      lat: r6(at.lat),
      lon: r6(at.lon),
      area,
      city,
      cat: o.cafe ? "cafe" : "food",
      ...(o.addr ? { addr: o.addr.replace(/^서울(특별시)?\s*/, "") } : {}),
      v: videos,
    });
    (area ? report.found : report.offMap).push(`${who.name.ko.split(" · ")[0]} · ${name} (${near}) → ${area ?? "지도 지역 밖"} · ${how}${o.kakaoName && o.kakaoName !== name ? ` · 카카오 '${o.kakaoName}'` : ""}`);
  }
}

const out = {
  updated: YT_EDITION,
  src: KAKAO ? "YouTube 영상 제목 · 위치: 카카오 로컬, OpenStreetMap" : "YouTube 영상 제목 · 위치: OpenStreetMap contributors (ODbL), 한국관광공사",
  creators: Object.fromEntries(Object.entries(CREATORS).map(([k, v]) => [k, { name: v.name, icon: v.icon }])),
  items: [...items.values()].sort((a, b) => (a.area ?? "~").localeCompare(b.area ?? "~") || a.n.ko.localeCompare(b.n.ko, "ko")),
};
// 유튜버별 개수: 지도 안 / 지도 밖
report.perCreator = Object.fromEntries(
  Object.keys(CREATORS).map((c) => {
    const mine = out.items.filter((x) => x.v.some((v) => v.c === c));
    return [c, { map: mine.filter((x) => x.area).length, offMap: mine.filter((x) => !x.area).length }];
  }),
);
if (osmFailed.length && !OFFLINE) {
  // OSM 서버가 답을 안 하면 좌표 대부분이 빠지므로, 이번 결과는 쓰지 않고 이전 파일을 그대로 둠(다음 실행 때 다시)
  console.error(`OSM 실패(${osmFailed.join(", ")}): 결과를 저장하지 않음`);
  process.exit(1);
}
if (!OFFLINE || process.argv.includes("--write")) {
  await writeFile(OUT, JSON.stringify(out) + "\n");
  await writeFile(REPORT, JSON.stringify({ ...report, usage, osm: osmCount }, null, 1) + "\n");
}
console.log(`유튜버 맛집 ${out.items.length}곳 (지도 안 ${out.items.filter((x) => x.area).length}), 못 찾음 ${report.missing.length}, 카카오 ${usage.kakao}·OSM ${usage.overpass}·주소 ${usage.nominatim}회, 실패 ${usage.fail}`);
if (OFFLINE) console.log(JSON.stringify(report, null, 1));
