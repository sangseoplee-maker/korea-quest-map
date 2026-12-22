#!/usr/bin/env node
/**
 * 현지인 추천 '찐맛집' → public/localpicks.json, scripts/localpicks-report.json
 *
 * 수집: 공식 검색 API만 씀 (디시·클리앙·뽐뿌·보배드림 같은 게시판을 직접 긁지 않음 — 각 사이트 약관이 자동 수집을 막음)
 *  - 네이버 검색 API: 블로그·카페글·웹문서 (NAVER_CLIENT_ID / NAVER_CLIENT_SECRET)
 *  - 다음(카카오) 검색 API: 블로그·카페·웹문서 (KAKAO_REST_KEY)
 *  지역마다 '현지인 맛집·로컬 맛집·찐맛집·노포·동네 맛집'과 '맛집 + 커뮤니티 이름'으로 찾고,
 *  웹문서는 커뮤니티(디시·클리앙·뽐뿌·보배드림·에펨코리아·더쿠·루리웹·엠팍·82쿡·오늘의유머·인스티즈) 글만 씀.
 *
 * 고르기 (규칙만, AI에 넣지 않음):
 *  - 우리 지도에 이미 있는 식당 이름(OSM 식당·관광공사 먹거리·미쉐린·방문할 가치)이 글 제목·요약에 나오면 셈
 *  - 커뮤니티 글 3점, 카페글 2점, 블로그 1점, '현지인·토박이·단골·숨은 맛집' 같은 말이 같이 나오면 +1
 *  - 광고·체험단 글은 뺌. 서로 다른 글 2개 이상 + (커뮤니티나 카페 글 1개 이상, 또는 '현지인' 글 2개 이상)인 곳만
 *  - 우리 식당이 3곳 넘게 나오는 글은 '잘 정리된 맛집 리스트'로 보고 지역 '정리 글'(최대 5개 링크)로, 거기 나온 곳은 +1
 *  - 지역마다 점수 높은 순 최대 15곳
 *
 * 저장: 글 제목·주소·날짜·출처·개수만 (본문 저장 안 함). 좌표는 원래 핀(OSM·공공데이터) 것.
 *   node scripts/build-localpicks.mjs                (키가 없으면 아무것도 바꾸지 않고 끝)
 *   LOCAL_LIMIT=2 node scripts/build-localpicks.mjs  (시험용: 지역 2곳만, 파일 안 씀)
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "localpicks.json");
const REPORT = join(ROOT, "scripts", "localpicks-report.json");
const NAVER_ID = process.env.NAVER_CLIENT_ID;
const NAVER_SECRET = process.env.NAVER_CLIENT_SECRET;
const NAVER_BASE = process.env.NAVER_SEARCH_BASE || "https://openapi.naver.com/v1/search";
const KAKAO = process.env.KAKAO_REST_KEY;
const LIMIT = Number(process.env.LOCAL_LIMIT || 0);
const NOW = Date.now();
const today = new Date(NOW + 9 * 3600000).toISOString().slice(0, 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const readJson = async (p, d) => JSON.parse(await readFile(p, "utf8").catch(() => JSON.stringify(d)));

if (!(NAVER_ID && NAVER_SECRET) && !KAKAO) {
  console.log("검색 API 키가 없어 건너뜀 (NAVER_CLIENT_ID/SECRET 또는 KAKAO_REST_KEY 필요)");
  process.exit(0);
}

const AREAS = await readJson(join(ROOT, "src", "data", "areas.json"), []);
/** 검색 꼬리말: 지역 이름 첫 조각, 헷갈리는 곳은 따로 */
const HINT = {
  seorak: "설악동",
  ulsanbawi: null,
  gongryong: null,
  abai: "속초 아바이마을",
  sokcho: "속초",
  cheonggan: "고성 아야진",
  hwajinpo: "고성 거진",
  songjiho: "고성 송지호",
  osaek: "양양 오색",
  naksan: "양양 낙산",
  hajodae: "양양 하조대",
  jukdo: "양양 죽도",
  gangneung: "강릉",
  gyeongpo: "강릉 경포",
  anmok: "강릉 안목",
  jumunjin: "주문진",
  // 제주: 지역 이름 첫 조각이 '제주'·'서귀포'처럼 너무 넓은 곳은 동네 이름으로
  "jeju-oldtown": "제주시 동문시장",
  iho: "제주 이호",
  aewol: "애월",
  hyeopjae: "협재",
  sinchang: "제주 신창",
  suwolbong: "제주 고산",
  jeoji: "제주 저지",
  osulloc: "제주 안덕",
  bangju: "제주 안덕",
  sanbang: "산방산",
  songaksan: "모슬포",
  jungmun: "중문",
  hallasan: null,
  seogwipo: "서귀포 올레시장",
  soesokkak: "서귀포 하효",
  namwon: "서귀포 위미",
  pyoseon: "표선",
  seongeup: "성읍",
  seopjikoji: "성산 섭지코지",
  seongsan: "성산",
  udo: "우도",
  sehwa: "세화",
  woljeong: "월정리",
  bijarim: "제주 송당",
  jeolmul: "제주 교래",
  hamdeok: "함덕",
};
const hintOf = (a) => (a.id in HINT ? HINT[a.id] : a.name.ko.split(/[·(]/)[0].replace(/\s.*$/, "").trim());

const squash = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/&[a-z#0-9]+;/gi, " ").replace(/[\s·.,'’()\[\]-]/g, "").toLowerCase();
const clean = (s) =>
  String(s || "")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

// ───────── 우리 지도의 식당 이름 (지역별)
const inBox = (a, p) => p.lat >= a.bbox[0] && p.lat <= a.bbox[2] && p.lon >= a.bbox[1] && p.lon <= a.bbox[3];
const rests = (await readJson(join(ROOT, "public", "restaurants.json"), { restaurants: [] })).restaurants ?? [];
const mich = (await readJson(join(ROOT, "public", "michelin.json"), { items: [] })).items ?? [];
const legacy = ((await readJson(join(ROOT, "public", "legacy.json"), { items: [] })).items ?? []).filter((x) => x.cat === "food");
/** 이름만으로는 어느 가게인지 모르는 흔한 이름 */
const GENERIC =
  /^(본점|원조|식당|맛집|한식|중식|일식|양식|분식|횟집|회센터|고깃집|고기집|국밥|국밥집|칼국수|짜장면|중국집|김밥|치킨|족발|보쌈|곱창|막국수|순두부|물회|대게|해장국|감자탕|삼겹살|돈까스|라멘|초밥|스시|우동|냉면|빵집|포차|호프|술집|이자카야|뷔페|휴게소|기사식당|함바집|시장|수산|회집|식육식당|정육식당|할매집|할머니집|엄마손|고향집|시골집|옛날집|원조집|명가|본가|별미|진미|대박집)$/;

function namesFor(a) {
  const out = new Map(); // squashed → {id, n, lat, lon}
  const add = (id, n, lat, lon) => {
    const ko = n?.ko;
    if (!ko || !Number.isFinite(lat)) return;
    const core = ko.replace(/\(.*?\)/g, "").replace(/\s*(본점|본관|[0-9]+호점|[가-힣]+점)$/, "").trim();
    const k = squash(core);
    if (k.length < 3 || GENERIC.test(core.replace(/\s/g, "")) || /^[a-z0-9]+$/.test(k) && k.length < 5) return;
    if (!out.has(k)) out.set(k, { id, n: { ko, ...(n.en ? { en: n.en } : {}) }, lat, lon });
  };
  for (const r of rests) if (r.area === a.id || inBox(a, r)) add(r.id, r.n, r.lat, r.lon);
  for (const m of mich) if (inBox(a, m)) add(m.id, m.n, m.lat, m.lon);
  for (const m of legacy) if (inBox(a, m)) add(m.id, m.n, m.lat, m.lon);
  return out;
}
const tourFood = async (a, names) => {
  const j = await readJson(join(ROOT, "public", "places", `${a.id}.json`), { places: [] });
  for (const p of j.places ?? []) {
    if (p.c !== "food") continue;
    const ko = p.n?.ko?.replace(/\(.*?\)/g, "").trim();
    const k = squash(ko);
    if (!ko || k.length < 3 || GENERIC.test(ko.replace(/\s/g, "")) || names.has(k)) continue;
    names.set(k, { id: p.id, n: { ko: p.n.ko, ...(p.n.en ? { en: p.n.en.replace(/\s*\(.*\)$/, "") } : {}) }, lat: p.lat, lon: p.lon });
  }
};

// ───────── 검색 API
const COMMUNITY = [
  ["dcinside.com", "디시"],
  ["clien.net", "클리앙"],
  ["ppomppu.co.kr", "뽐뿌"],
  ["bobaedream.co.kr", "보배드림"],
  ["fmkorea.com", "에펨코리아"],
  ["theqoo.net", "더쿠"],
  ["ruliweb.com", "루리웹"],
  ["instiz.net", "인스티즈"],
  ["82cook.com", "82쿡"],
  ["todayhumor.co.kr", "오늘의유머"],
  ["mlbpark.donga.com", "엠팍"],
];
const COMM_NAMES = new Set(COMMUNITY.map(([, n]) => n));
const communityOf = (url) => COMMUNITY.find(([d]) => url.includes(d))?.[1];
const usage = { naver: 0, kakao: 0, fail: 0 };

async function getJson(url, headers) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers });
      if (r.status === 429) {
        await sleep(1500 * (i + 1));
        continue;
      }
      if (!r.ok) {
        usage.fail++;
        if (usage.fail <= 5) console.log("검색 실패", r.status, (await r.text()).slice(0, 160));
        return null;
      }
      return await r.json();
    } catch (e) {
      await sleep(800);
      if (i === 2) {
        usage.fail++;
        console.log("검색 오류", e.message);
      }
    }
  }
  return null;
}
async function naver(kind, q) {
  if (!NAVER_ID) return [];
  usage.naver++;
  const j = await getJson(`${NAVER_BASE}/${kind}.json?query=${encodeURIComponent(q)}&display=100`, { "X-Naver-Client-Id": NAVER_ID, "X-Naver-Client-Secret": NAVER_SECRET });
  await sleep(120);
  return (j?.items ?? []).map((it) => ({
    t: clean(it.title),
    u: it.link,
    d: it.postdate && /^\d{8}$/.test(it.postdate) ? `${it.postdate.slice(0, 4)}-${it.postdate.slice(4, 6)}-${it.postdate.slice(6)}` : null,
    s: kind === "blog" ? "블로그" : kind === "cafearticle" ? "카페" : (communityOf(it.link) ?? null),
    x: clean(it.description),
  }));
}
async function kakao(kind, q) {
  if (!KAKAO) return [];
  usage.kakao++;
  const j = await getJson(`https://dapi.kakao.com/v2/search/${kind}?query=${encodeURIComponent(q)}&size=50`, { Authorization: `KakaoAK ${KAKAO}` });
  await sleep(120);
  return (j?.documents ?? []).map((it) => ({
    t: clean(it.title),
    u: it.url,
    d: it.datetime ? new Date(new Date(it.datetime).getTime() + 9 * 3600000).toISOString().slice(0, 10) : null,
    s: kind === "blog" ? "블로그" : kind === "cafe" ? "카페" : (communityOf(it.url) ?? null),
    x: clean(it.contents),
  }));
}
const LOCAL_Q = ["현지인 맛집", "현지인 추천 맛집", "로컬 맛집", "찐맛집", "노포 맛집", "동네 맛집"];
const LIST_Q = ["맛집 리스트", "맛집 정리", "맛집 총정리", "현지인 맛집 리스트", "맛집 지도"];
const COMM_Q = ["맛집 디시", "맛집 클리앙", "맛집 뽐뿌", "맛집 보배드림", "맛집 에펨코리아", "맛집 더쿠", "맛집 추천 커뮤니티"];
async function collect(hint) {
  const lists = [];
  for (const q of LOCAL_Q) lists.push(...(await Promise.all([naver("blog", `${hint} ${q}`), naver("cafearticle", `${hint} ${q}`), naver("webkr", `${hint} ${q}`), kakao("blog", `${hint} ${q}`), kakao("cafe", `${hint} ${q}`), kakao("web", `${hint} ${q}`)])));
  for (const q of LIST_Q) lists.push(...(await Promise.all([naver("cafearticle", `${hint} ${q}`), naver("webkr", `${hint} ${q}`), kakao("cafe", `${hint} ${q}`), kakao("web", `${hint} ${q}`)])));
  for (const q of COMM_Q) lists.push(...(await Promise.all([naver("webkr", `${hint} ${q}`), kakao("web", `${hint} ${q}`)])));
  const seen = new Set();
  const out = [];
  for (const it of lists.flat()) {
    if (!it.s || !it.u) continue; // 웹문서는 커뮤니티 글만
    const key = it.u.replace(/^https?:\/\/(m\.)?/, "").replace(/[?#].*$/, "");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(it);
  }
  return out;
}

// ───────── 고르기
const AD = /체험단|협찬|원고료|제공\s?받아|광고\s?포함|유료\s?광고|소정의|서포터즈|업체로부터|광고입니다/;
const LOCAL = /현지인|토박이|로컬|동네\s?사람|주민|단골|찐\s?맛집|숨은\s?맛집|숨겨진\s?맛집|노포|관광객\s?(말고|없는|모르는)|아는\s?사람만/;
const weight = (s) => (COMM_NAMES.has(s) ? 3 : s === "카페" ? 2 : 1);

function pick(names, items) {
  const keys = [...names.keys()].sort((a, b) => b.length - a.length);
  const hits = new Map();
  const listPosts = [];
  for (const it of items) {
    const raw = it.t + " " + it.x;
    if (AD.test(raw)) continue;
    const hay = squash(raw);
    const local = LOCAL.test(raw);
    const found = [];
    for (const k of keys) {
      if (!hay.includes(k) || found.some((f) => f.includes(k))) continue; // 긴 이름에 들어 있는 짧은 이름은 한 번만
      found.push(k);
    }
    // 우리 지도 식당이 3곳 넘게 나오는 글 = 잘 정리된 맛집 리스트 → 지역 '정리 글'로, 거기 나온 곳은 +1
    const isList = found.length >= 3 && /맛집|먹|식당|노포/.test(raw);
    if (isList) listPosts.push({ t: it.t.slice(0, 80), u: it.u, d: it.d, s: it.s, k: found.length, loc: local ? 1 : 0 });
    for (const k of found) {
      const h = hits.get(k) ?? { score: 0, posts: [], loc: 0, src: {}, list: 0 };
      h.score += weight(it.s) + (local ? 1 : 0) + (isList ? 1 : 0);
      h.list += isList ? 1 : 0;
      h.loc += local ? 1 : 0;
      h.src[it.s] = (h.src[it.s] ?? 0) + 1;
      h.posts.push(it);
      hits.set(k, h);
    }
  }
  const out = [];
  for (const [k, h] of hits) {
    const comm = Object.entries(h.src).filter(([s]) => COMM_NAMES.has(s)).reduce((a, [, n]) => a + n, 0);
    const strong = comm >= 1 || (h.src["카페"] ?? 0) >= 1 || h.loc >= 2 || h.list >= 2;
    if (h.posts.length < 2 || !strong) continue;
    const order = (it) => (COMM_NAMES.has(it.s) ? 0 : it.s === "카페" ? 1 : 2);
    const links = [...h.posts]
      .sort((a, b) => order(a) - order(b) || (b.d ?? "0").localeCompare(a.d ?? "0"))
      .slice(0, 3)
      .map((it) => ({ t: it.t.slice(0, 70), u: it.u, d: it.d, s: it.s }));
    const m = names.get(k);
    out.push({ id: m.id, n: m.n, lat: m.lat, lon: m.lon, p: h.posts.length, c: comm, loc: h.loc, ...(h.list ? { li: h.list } : {}), src: h.src, l: links, score: h.score });
  }
  // 정리 글: 커뮤니티·카페 먼저, 이름 많이 나온 순, 최대 5개
  const lists = listPosts
    .sort((a, b) => (COMM_NAMES.has(b.s) ? 1 : 0) - (COMM_NAMES.has(a.s) ? 1 : 0) || b.loc - a.loc || b.k - a.k || (b.d ?? "0").localeCompare(a.d ?? "0"))
    .filter((it, i, arr) => arr.findIndex((y) => squash(y.t) === squash(it.t)) === i)
    .slice(0, 5)
    .map(({ t, u, d, s, k }) => ({ t, u, d, s, k }));
  return { picks: out.sort((a, b) => b.score - a.score).slice(0, 15), lists };
}

// ───────── 실행
const prev = await readJson(OUT, { items: [] });
const out = { v: 1, updated: today, src: [NAVER_ID && "naver", KAKAO && "daum"].filter(Boolean), items: [], lists: {} };
const report = { updated: today, usage, areas: {} };
const done = new Set();
for (const a of LIMIT ? AREAS.slice(0, LIMIT) : AREAS) {
  const hint = hintOf(a);
  if (!hint) continue;
  const names = namesFor(a);
  await tourFood(a, names);
  const items = await collect(hint);
  const { picks, lists } = pick(names, items);
  if (lists.length) out.lists[a.id] = lists;
  for (const p of picks) {
    if (done.has(p.id)) continue; // 겹친 지역은 처음 고른 쪽에만
    done.add(p.id);
    const { score, ...rest } = p;
    out.items.push({ ...rest, area: a.id });
  }
  const bySrc = {};
  for (const it of items) bySrc[it.s] = (bySrc[it.s] ?? 0) + 1;
  report.areas[a.id] = { q: hint, names: names.size, posts: items.length, src: bySrc, picks: picks.map((p) => `${p.n.ko}(${p.p}글·커뮤니티 ${p.c}·현지인 ${p.loc}·리스트 ${p.li ?? 0})`), lists };
  console.log(`${a.id} (${hint}) 이름 ${names.size} 글 ${items.length} → ${picks.length}곳:`, picks.slice(0, 6).map((p) => p.n.ko).join(", "));
}

console.log(`현지인 추천 ${out.items.length}곳, 검색 네이버 ${usage.naver}·다음 ${usage.kakao}회, 실패 ${usage.fail}`);
if (LIMIT) process.exit(0);
if (!out.items.length && (usage.fail || prev.items?.length)) {
  console.log("결과가 없어 파일을 바꾸지 않음");
  process.exit(usage.fail ? 1 : 0);
}
await writeFile(OUT, JSON.stringify(out));
await writeFile(REPORT, JSON.stringify(report, null, 1) + "\n");
