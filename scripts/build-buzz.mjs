#!/usr/bin/env node
/**
 * 요즘 이야기(블로그·카페·커뮤니티) 정리 → public/buzz.json, scripts/buzz-report.json, scripts/buzz-history.json
 *
 * 수집: 공식 검색 API만 씀 (게시판을 직접 긁지 않음)
 *  - 네이버 검색 API: 블로그·카페글·웹문서 (NAVER_CLIENT_ID / NAVER_CLIENT_SECRET)
 *  - 다음(카카오) 검색 API: 블로그·카페·웹문서 (KAKAO_REST_KEY)
 *  웹문서 결과 중 디시·클리앙·뽐뿌·보배드림·에펨코리아·더쿠 등 커뮤니티 글만 골라 '커뮤니티'로 셈.
 *
 * 정리 (규칙만 씀, AI에 넣지 않음 — 검색 API 약관상 결과를 AI에 넣는 것이 제한됨):
 *  - 큐레이션 장소마다 최근 7일·30일 글 수, 평소보다 많이 오르내리는지(🔥), 자주 나오는 말(웨이팅·야경·팝업 …),
 *    '휴무·공사·폐업' 이야기가 겹치면 ⚠️, 최근 글 링크 3개(제목·주소·날짜만)
 *  - 지역마다 '맛집·카페·가볼만한곳·팝업' 글 제목에 자주 나오는 새 이름 → 큐레이션 후보 (관리자용 보고서)
 *
 * 저장: 본문·요약은 저장하지 않고 글 제목·링크·날짜·개수·태그만. 매번 새로 만들어 덮어씀.
 *   node scripts/build-buzz.mjs            (키가 없으면 아무것도 바꾸지 않고 끝)
 *   BUZZ_LIMIT=5 node scripts/build-buzz.mjs   (시험용: 장소 5곳만)
 */
import { readFile, writeFile, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "buzz.json");
const REPORT = join(ROOT, "scripts", "buzz-report.json");
const HISTORY = join(ROOT, "scripts", "buzz-history.json");
const NAVER_ID = process.env.NAVER_CLIENT_ID;
const NAVER_SECRET = process.env.NAVER_CLIENT_SECRET;
const NAVER_BASE = process.env.NAVER_SEARCH_BASE || "https://openapi.naver.com/v1/search";
const KAKAO = process.env.KAKAO_REST_KEY;
const LIMIT = Number(process.env.BUZZ_LIMIT || 0);
const DAY = 86400000;
const NOW = Date.now();
const today = new Date(NOW + 9 * 3600000).toISOString().slice(0, 10); // KST 날짜
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (!(NAVER_ID && NAVER_SECRET) && !KAKAO) {
  console.log("검색 API 키가 없어 건너뜀 (NAVER_CLIENT_ID/SECRET 또는 KAKAO_REST_KEY 필요)");
  process.exit(0);
}

// ───────── 장소 목록 (src/lib/places.ts 를 글자로 읽음)
const placesSrc = await readFile(join(ROOT, "src", "lib", "places.ts"), "utf8");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const PLACES = [];
for (const m of placesSrc.matchAll(/id: "([^"]+)", area: "([^"]+)", cat: "([^"]+)"[\s\S]*?name: \{ ko: "([^"]+)"/g)) {
  PLACES.push({ id: m[1], area: m[2], cat: m[3], ko: m[4] });
}
console.log("장소", PLACES.length);

/** 지역 검색 꼬리말: '강남·코엑스' → '강남', '경리단길·해방촌' → '경리단길' */
const AREA_HINT = Object.fromEntries(AREAS.map((a) => [a.id, a.name.ko.split(/[·(]/)[0].replace(/\s.*$/, "").trim()]));
/** 이름의 핵심: 괄호 빼고, '·'로 나뉜 조각들 */
const parts = (ko) =>
  ko
    .replace(/\(.*?\)/g, "")
    .split(/[·,]/)
    .map((x) => x.trim())
    .filter((x) => x.length >= 2);
const squash = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, "").toLowerCase();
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

/** 이름이 길거나 흔해서 검색어를 따로 정한 곳: 검색어, 관련 글 판단에 쓰는 말 */
const QUERY = {
  "seongsu-popup": ["성수 팝업스토어", ["팝업"]],
  "coex-wave": ["코엑스 전광판", ["전광판", "웨이브"]],
  kous: ["한국문화의집", ["한국문화의집", "KOUS"]],
  "noksapyeong-garden": ["녹사평역 지하예술정원", ["녹사평"]],
  "bugundang-park": ["이태원부군당", ["부군당"]],
  "olympic-park": ["나홀로나무", ["나홀로나무"]],
  "yeouido-bike": ["여의도 한강 자전거", ["자전거"]],
  "goto-mall": ["고투몰", ["고투몰", "고속터미널"]],
  haebangchon: ["해방촌", ["해방촌"]],
  "hs-mip": ["MIP 석촌호수", ["MIP"]],
  "lwt-cheeseroom": ["치즈룸 테이스팅룸", ["치즈룸"]],
  "lwt-samsam": ["쌤쌤쌤 롯데월드몰", ["쌤쌤쌤"]],
  "hyundai-trade": ["현대백화점 무역센터점", ["무역센터"]],
};

function queryFor(p) {
  if (QUERY[p.id]) return QUERY[p.id][0];
  const core = parts(p.ko)[0] || p.ko;
  const hint = AREA_HINT[p.area];
  // 짧은 가게·시설 이름은 같은 이름이 많아 지역을 붙임
  const needHint = ["food", "shop", "fun", "show"].includes(p.cat) && core.replace(/\s/g, "").length <= 6 && hint && !core.includes(hint);
  return needHint ? `${core} ${hint}` : core;
}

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
        if (usage.fail <= 5) console.log("검색 실패", r.status, url.replace(/query=[^&]+/, "query=…"), (await r.text()).slice(0, 160));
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

/** 공통 모양: { t: 제목, u: 주소, d: 'YYYY-MM-DD' | null, s: 출처, x: 본문 조각(정리용, 저장 안 함) } */
async function naver(kind, q, display = 100) {
  if (!NAVER_ID) return [];
  usage.naver++;
  const sort = kind === "webkr" ? "" : "&sort=date";
  const j = await getJson(`${NAVER_BASE}/${kind}.json?query=${encodeURIComponent(q)}&display=${display}${sort}`, {
    "X-Naver-Client-Id": NAVER_ID,
    "X-Naver-Client-Secret": NAVER_SECRET,
  });
  await sleep(120);
  return (j?.items ?? []).map((it) => {
    const d = it.postdate && /^\d{8}$/.test(it.postdate) ? `${it.postdate.slice(0, 4)}-${it.postdate.slice(4, 6)}-${it.postdate.slice(6)}` : null;
    const s = kind === "blog" ? "블로그" : kind === "cafearticle" ? "카페" : communityOf(it.link) ?? null;
    return { t: clean(it.title), u: it.link, d, s, x: clean(it.description), via: "naver" };
  });
}
async function kakao(kind, q, size = 50) {
  if (!KAKAO) return [];
  usage.kakao++;
  const j = await getJson(`https://dapi.kakao.com/v2/search/${kind}?query=${encodeURIComponent(q)}&sort=recency&size=${size}`, {
    Authorization: `KakaoAK ${KAKAO}`,
  });
  await sleep(120);
  return (j?.documents ?? []).map((it) => ({
    t: clean(it.title),
    u: it.url,
    d: it.datetime ? new Date(new Date(it.datetime).getTime() + 9 * 3600000).toISOString().slice(0, 10) : null,
    s: kind === "blog" ? "블로그" : kind === "cafe" ? "카페" : communityOf(it.url) ?? null,
    x: clean(it.contents),
    via: "daum",
  }));
}
async function searchAll(q, { web = true } = {}) {
  const lists = await Promise.all([
    naver("blog", q),
    naver("cafearticle", q),
    web ? naver("webkr", q) : [],
    kakao("blog", q),
    kakao("cafe", q),
    web ? kakao("web", q) : [],
  ]);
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

// ───────── 정리 규칙
const AD = /체험단|협찬|원고료|제공\s?받아|광고\s?포함|유료\s?광고|소정의|서포터즈|업체로부터/;
const ageDays = (d) => (d ? (NOW - Date.parse(d + "T12:00:00+09:00")) / DAY : null);

/** 자주 나오는 말 → 태그 (화면 글자는 앱이 4개 언어로 바꿈) */
const TAGS = [
  ["wait", /웨이팅|대기\s?(시간|줄|번호|등록)|줄\s?서|오픈런|대기\s?없이/],
  ["reserve", /예약\s?(필수|제|필요|추천|권장)|캐치테이블|테이블링|사전\s?예약/],
  ["night", /야경|노을|일몰|밤\s?산책|밤에\s?(가|보)/],
  ["photo", /포토\s?스팟|사진\s?맛집|인생\s?샷|사진\s?명소|포토존/],
  ["popup", /팝업/],
  ["exhibit", /전시회?|展|아트\s?페어/],
  ["event", /축제|페스티벌|플리\s?마켓|마켓|공연|행사/],
  ["date", /데이트/],
  ["kids", /아이와|아이랑|애기랑|아기랑|키즈|가족\s?나들이|아이\s?동반/],
  ["pet", /반려견|애견\s?동반|강아지\s?(동반|랑|와)|펫\s?프렌들리/],
  ["indoor", /비\s?(오는|올\s?때)|실내\s?(데이트|놀거리|가볼)/],
  ["value", /가성비|무료\s?(입장|관람|전시)|입장료\s?무료|저렴/],
  ["parking", /주차/],
  ["blossom", /벚꽃/],
  ["foliage", /단풍/],
  ["xmas", /크리스마스|트리\s?점등|일루미네이션/],
  ["new", /새로\s?생긴|신상|그랜드\s?오픈|오픈\s?(했|기념|소식|예정)|새단장|리뉴얼\s?오픈/],
  ["foreigner", /외국인\s?(친구|관광객)|외국\s?친구/],
];
const WARN = /폐업|영업\s?종료|문(을)?\s?닫(았|아|는다)|휴업|임시\s?휴무|휴관|공사\s?중|운영\s?(중단|중지)|철거|이전\s?(했|합니다|안내)/;

function relevant(p, it) {
  const hay = squash(it.t + " " + it.x);
  return [...parts(p.ko), ...(QUERY[p.id]?.[1] ?? [])].some((x) => hay.includes(squash(x)));
}

function summarize(p, items, hist) {
  const ok = items.filter((it) => relevant(p, it) && !AD.test(it.t + " " + it.x));
  const dated = ok.filter((it) => it.d);
  const n7 = dated.filter((it) => ageDays(it.d) <= 7).length;
  const n30 = dated.filter((it) => ageDays(it.d) <= 30).length;
  // 가져온 글이 전부 7일 안이면 실제로는 더 많음 → '+' 표시
  const oldest = Math.max(0, ...dated.map((it) => ageDays(it.d)));
  const more = dated.length >= 40 && oldest <= 7;
  const recent = ok.filter((it) => it.d == null || ageDays(it.d) <= 30);
  const tags = [];
  for (const [k, re] of TAGS) {
    const c = recent.filter((it) => re.test(it.t + " " + it.x)).length;
    if (c >= 2 && c / Math.max(recent.length, 1) >= 0.12) tags.push([k, c]);
  }
  tags.sort((a, b) => b[1] - a[1]);
  const warnItems = ok.filter((it) => it.d && ageDays(it.d) <= 14 && WARN.test(it.t + " " + it.x));
  // 평소(지난 기록의 중간값)보다 크게 늘면 🔥
  const past = (hist ?? []).filter(([d]) => d !== today).map(([, n]) => n).sort((a, b) => a - b);
  const median = past.length ? past[Math.floor(past.length / 2)] : null;
  const hot = median != null && past.length >= 3 && n7 >= 6 && n7 >= median * 1.8;
  const links = [...ok]
    .sort((a, b) => (b.d ?? "0").localeCompare(a.d ?? "0"))
    .filter((it, i, arr) => arr.findIndex((y) => squash(y.t) === squash(it.t)) === i)
    .slice(0, 3)
    .map((it) => ({ t: it.t.slice(0, 70), u: it.u, d: it.d, s: it.s }));
  const bySrc = {};
  for (const it of recent) bySrc[it.s] = (bySrc[it.s] ?? 0) + 1;
  return {
    entry: ok.length
      ? { n7, n30, ...(more ? { more: 1 } : {}), ...(hot ? { hot: 1 } : {}), tags: tags.slice(0, 4).map(([k]) => k), ...(warnItems.length >= 2 ? { warn: 1 } : {}), src: bySrc, links }
      : null,
    warnItems,
    n7,
  };
}

// ───────── 새 장소 후보 (지역별 글 제목에 자주 나오는 이름)
const STOP = new Set(
  "맛집 카페 후기 추천 데이트 내돈내산 방문 리뷰 메뉴 가격 주차 웨이팅 위치 영업시간 솔직 솔직후기 최고 인생 감성 분위기 가볼만한곳 가볼만한 여행 코스 산책 나들이 서울 근처 주변 신상 오픈 신규 브런치 디저트 베이커리 빵집 술집 이자카야 와인바 바 펍 점심 저녁 혼밥 모임 회식 가족 아이와 아이랑 주말 평일 오늘 이번 2024 2025 2026 2027 1월 2월 3월 4월 5월 6월 7월 8월 9월 10월 11월 12월 팝업 팝업스토어 전시 전시회 행사 축제 일상 기록 블로그 다녀왔어요 다녀옴 다녀온 먹방 맛있는 맛있어요 존맛 찐맛집 핫플 핫플레이스 jpg ft vs 및 그리고 에서 에서의 으로 까지 정보 총정리 정리 BEST 베스트 TOP top 곳 집 편 탐방 투어 여행기 브이로그 vlog 1탄 2탄 the and".split(
    /\s+/,
  ),
);
function candidates(area, items, known) {
  const hint = AREA_HINT[area.id];
  const areaWords = new Set(area.name.ko.split(/[·\s()]/).filter(Boolean).concat(hint));
  const cnt = new Map();
  for (const it of items) {
    if (AD.test(it.t + " " + it.x) || (it.d && ageDays(it.d) > 30)) continue;
    const words = new Set(
      it.t
        .replace(/[\[\]()<>{}「」『』"'“”‘’!?~.,:;|/#&+*=_^…·•-]/g, " ")
        .split(/\s+/)
        .map((w) => w.replace(/(에서|으로|에|의|은|는|이|가|을|를|와|과|도|랑)$/, ""))
        .filter((w) => w.length >= 2 && w.length <= 15 && !/^\d+$/.test(w) && !STOP.has(w) && !STOP.has(w.toLowerCase()) && ![...areaWords].some((a) => w.includes(a) || a.includes(w))),
    );
    for (const w of words) {
      const c = cnt.get(w) ?? { n: 0, ex: null };
      c.n++;
      c.ex ??= { t: it.t.slice(0, 70), u: it.u };
      cnt.set(w, c);
    }
  }
  return [...cnt.entries()]
    .filter(([, c]) => c.n >= 3)
    .sort((a, b) => b[1].n - a[1].n)
    .slice(0, 25)
    .map(([w, c]) => ({ w, n: c.n, known: known(w), ex: c.ex }));
}

// ───────── 실행
const history = JSON.parse(await readFile(HISTORY, "utf8").catch(() => "{}"));
const out = { v: 1, updated: today, src: [NAVER_ID && "naver", KAKAO && "daum"].filter(Boolean), places: {} };
const report = { updated: today, usage, alerts: [], areas: {} };
const list = LIMIT ? PLACES.slice(0, LIMIT) : PLACES;
for (const [i, p] of list.entries()) {
  const q = queryFor(p);
  const items = await searchAll(q);
  const { entry, warnItems, n7 } = summarize(p, items, history[p.id]);
  if (entry) out.places[p.id] = entry;
  history[p.id] = [...(history[p.id] ?? []).filter(([d]) => d !== today), [today, n7]].slice(-60);
  if (entry?.warn) report.alerts.push({ id: p.id, name: p.ko, q, posts: warnItems.slice(0, 5).map((it) => ({ t: it.t.slice(0, 70), u: it.u, d: it.d })) });
  if (i % 20 === 0) console.log(`${i + 1}/${list.length} ${p.ko} ← "${q}" 글 ${items.length} → 7일 ${entry?.n7 ?? 0}`);
}

// 큐레이션 후보: 지역마다 4가지 검색
const tourNames = new Map();
for (const f of await readdir(join(ROOT, "public", "places")).catch(() => [])) {
  const j = JSON.parse(await readFile(join(ROOT, "public", "places", f), "utf8"));
  tourNames.set(f.replace(/\.json$/, ""), (j.places ?? []).map((x) => squash(x.n?.ko ?? "")).filter(Boolean));
}
for (const a of LIMIT ? AREAS.slice(0, 1) : AREAS) {
  const hint = AREA_HINT[a.id];
  const items = [];
  for (const kw of ["맛집", "카페", "가볼만한곳", "팝업"]) items.push(...(await searchAll(`${hint} ${kw}`, { web: false })));
  const curated = PLACES.filter((p) => p.area === a.id).flatMap((p) => parts(p.ko).map(squash));
  const tour = tourNames.get(a.id) ?? [];
  const known = (w) => {
    const k = squash(w);
    if (curated.some((c) => c.includes(k) || k.includes(c))) return "curated";
    if (tour.some((c) => c.includes(k))) return "tour";
    return null;
  };
  report.areas[a.id] = { q: hint, posts: items.length, candidates: candidates(a, items, known) };
  console.log(`후보 ${a.id} (${hint}) 글 ${items.length}:`, report.areas[a.id].candidates.slice(0, 8).map((c) => `${c.w}(${c.n})`).join(" "));
}

const n = Object.keys(out.places).length;
console.log(`장소 ${n}곳 정리, 검색 네이버 ${usage.naver}·다음 ${usage.kakao}회, 실패 ${usage.fail}, 경고 ${report.alerts.length}`);
if (!n && usage.fail) {
  console.log("결과가 없어 파일을 바꾸지 않음");
  process.exit(1);
}
await writeFile(OUT, JSON.stringify(out));
await writeFile(REPORT, JSON.stringify(report, null, 1) + "\n");
await writeFile(HISTORY, JSON.stringify(history) + "\n");
