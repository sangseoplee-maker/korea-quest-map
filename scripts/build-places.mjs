#!/usr/bin/env node
/**
 * 관광지 정보 수집기 — 한국관광공사 TourAPI 4.0
 *
 * 지역(src/data/areas.json)마다 위치기반 목록을 국문·영문·중문(간체)·일문 서비스에서 받아
 * 하나로 합친 뒤 public/places/<지역>.json 으로 저장한다. 앱은 이 파일만 읽는다.
 *
 *   TOURAPI_KEY=<공공데이터포털 일반 인증키> node scripts/build-places.mjs [지역...]
 *   node scripts/build-places.mjs --mock <폴더>   # 저장된 응답으로 오프라인 테스트
 *
 * 관광정보 출처: 한국관광공사 TourAPI (공공누리). 사진은 상업 이용이 가능한 유형(1·3)만 사용.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isVenueName } from "../src/data/venueName.mjs";
import { FOOD_STREET } from "../src/data/foodStreet.mjs";
import { closedIds } from "./lib/shops.mjs";
import { isCafe, tourKind } from "./lib/foodKinds.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "places");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const BASE = "https://apis.data.go.kr/B551011";

// 언어별 서비스와 콘텐츠 타입 (우리 카테고리로 변환)
const LANGS = {
  // 2025 분류 개편 이후 타입 필터로 받으면 누락이 많아, 타입 없이 받은 뒤 아래 표로 분류 (숙박·코스는 제외).
  // 축제·행사(15, 외국어 85)도 제외: 이 목록에는 날짜가 없어 끝난 축제가 남음. 날짜 있는 축제는 build-events가 맡음
  ko: { svc: "KorService", types: { 12: "sight", 14: "culture", 28: "fun", 38: "shop", 39: "food" } },
  en: { svc: "EngService", types: { 76: "sight", 78: "culture", 75: "fun", 79: "shop", 82: "food" } },
  zh: { svc: "ChsService", types: { 76: "sight", 78: "culture", 75: "fun", 79: "shop", 82: "food" } },
  ja: { svc: "JpnService", types: { 76: "sight", 78: "culture", 75: "fun", 79: "shop", 82: "food" } },
};
const MAX_PER_AREA = 420;

const KEY = process.env.TOURAPI_KEY || "";
const keyParam = KEY.includes("%") ? KEY : encodeURIComponent(KEY);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function distM(a, b) {
  const kx = 111320 * Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot((a.lon - b.lon) * kx, (a.lat - b.lat) * 110540);
}

function inBox(p, [s, w, n, e]) {
  return p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e;
}

function asList(json) {
  const items = json?.response?.body?.items;
  if (!items || items === "") return [];
  const it = items.item;
  return Array.isArray(it) ? it : it ? [it] : [];
}

/** 버전2 엔드포인트를 먼저, 안 되면 버전1로 */
async function call(svc, op, params) {
  const qs = Object.entries({ MobileOS: "ETC", MobileApp: "KoreaQuestMap", _type: "json", ...params })
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&");
  let lastErr;
  for (const [s, o] of [[`${svc}2`, `${op}2`], [`${svc}1`, `${op}1`]]) {
    const url = `${BASE}/${s}/${o}?serviceKey=${keyParam}&${qs}`;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(url, { headers: { accept: "application/json" } });
        const text = await res.text();
        if (!res.ok) throw new Error(`${s}/${o} HTTP ${res.status}`);
        if (text.trim().startsWith("<")) throw new Error(`${s}/${o} XML 오류: ${text.slice(0, 160).replace(/\s+/g, " ")}`);
        const json = JSON.parse(text);
        const code = json?.response?.header?.resultCode;
        if (code && code !== "0000" && code !== "00") throw new Error(`${s}/${o} ${code} ${json.response.header.resultMsg}`);
        json._endpoint = s;
        return json;
      } catch (e) {
        lastErr = e;
        await sleep(800 * (attempt + 1));
      }
    }
  }
  throw lastErr;
}

/**
 * 한 언어의 구(시군구) 단위 전체 목록. 위치기반 검색은 반경 안 장소를 일부만 돌려줘서
 * 지역기반(areaCode=1 서울 + sigunguCode)으로 구 전체를 받고, 지도 범위 안의 것만 쓴다.
 */
const districtCache = new Map();
// 도시별 관광공사 코드: 법정동 시도(국문) · 옛 지역코드(외국어)
const CITY_CODE = { seoul: { regn: 11, area: 1 }, busan: { regn: 26, area: 6 }, gangwon: { regn: 51, area: 32 }, jeju: { regn: 50, area: 39 } }; // 강원특별자치도 법정동 51·관광공사 지역 32, 제주특별자치도 50·39 (제주시 110/4·서귀포시 130/3)
async function fetchDistrict(lang, code, city = "seoul") {
  const cc = CITY_CODE[city] || CITY_CODE.seoul;
  const key = `${lang}-${city}-${code}`;
  if (districtCache.has(key)) return districtCache.get(key);
  const out = [];
  out.total = 0;
  for (let page = 1; page <= 30; page++) {
    // 국문은 2025 개편 후 법정동 코드(서울 11 + 시군구), 외국어는 기존 지역코드(서울 1 + 시군구)
    const where = lang === "ko" ? { lDongRegnCd: cc.regn, lDongSignguCd: code } : { areaCode: cc.area, sigunguCode: code };
    const json = await call(LANGS[lang].svc, "areaBasedList", { ...where, arrange: "C", numOfRows: 200, pageNo: page });
    out.push(...asList(json));
    out.endpoint = json._endpoint;
    out.total = Number(json?.response?.body?.totalCount || 0);
    if (page * 200 >= out.total) break;
    await sleep(200);
  }
  districtCache.set(key, out);
  return out;
}

async function fetchList(lang, _typeId, area) {
  const out = [];
  out.total = 0;
  for (const code of (lang === "ko" ? area.ldong : area.sigungu) || []) {
    const list = await fetchDistrict(lang, code, area.city);
    out.push(...list);
    out.total += list.total;
    out.endpoint = list.endpoint;
  }
  return out;
}

// 관광공사 등록일(createdtime YYYYMMDDhhmmss)이 90일 안
const fresh = (t) => {
  const m = /^(\d{4})(\d{2})(\d{2})/.exec(String(t || ""));
  return !!m && Date.now() - Date.parse(`${m[1]}-${m[2]}-${m[3]}`) < 90 * 864e5;
};

const okImage = (it) => {
  const img = it.firstimage || it.firstimage2 || "";
  const lic = String(it.cpyrhtDivCd || "");
  // Type1(출처표시), Type3(출처표시+변경금지)만 상업 서비스에서 사용
  if (!img || !/^Type[13]$/.test(lic)) return "";
  return img.replace(/^http:/, "https:");
};

function categoryOf(kind, it) {
  // 공연장은 '문화시설'로 오지만 이름으로 공연·전시로 옮김 (난타극장, 라이브홀, 소극장 …)
  if ((kind === "culture" || kind === "sight") && isVenueName(String(it.title || ""))) return "show";
  // 음식점 중 카페·찻집·빵집은 식당과 따로 (요즘은 예전 분류 cat3가 비어 있어 새 분류 FD05·FD0301로 가림)
  if (kind === "food") return isCafe(tourKind(foodCode(it))) ? "cafe" : "food";
  if (kind !== "sight") return kind;
  const c1 = String(it.cat1 || "");
  const l1 = String(it.lclsSystm1 || "");
  if (c1 === "A01" || l1 === "NA") return "nature";
  if (c1 === "A03" || l1 === "LS") return "fun";
  return "culture";
}

/** 음식점의 관광공사 분류 코드 (신분류 FD… , 없으면 예전 cat3) → 앱·분류 스크립트가 요리 종류를 정하는 데 씀 */
const foodCode = (it) => String(it.lclsSystm3 || it.lclsSystm2 || it.cat3 || "") || undefined;

const REPORT = {};
const FOOD_CODES = {}; // 분류 코드마다 몇 곳·어떤 곳인지 (scripts/places-report.json의 _food)

async function buildArea(area, loader) {
  const raw = {};
  const rep = (REPORT[area.id] = {});
  for (const lang of Object.keys(LANGS)) {
    raw[lang] = [];
    try {
      const list = await loader(lang, null, area);
      const types = {};
      for (const it of list) {
        const t = String(it.contenttypeid);
        types[t] = (types[t] || 0) + 1;
        const kind = LANGS[lang].types[t];
        if (!kind) continue; // 숙박·여행코스 등
        const p = { lat: Number(it.mapy), lon: Number(it.mapx) };
        if (!p.lat || !p.lon || !inBox(p, area.bbox)) continue;
        // 먹자골목·음식문화거리는 관광지가 아니라 먹거리로
        const street = FOOD_STREET.test(String(it.title || ""));
        if (kind === "food") {
          const f = (FOOD_CODES[`${lang} ${it.lclsSystm3 || "-"} ${it.cat3 || "-"}`] ??= { n: 0, some: [] });
          if (f.n++ < 12) f.some.push(it.title);
        }
        raw[lang].push({ ...p, kind, cat: street ? "food" : categoryOf(kind, it), street, it });
      }
      rep[lang] = `${list.length}/${list.total ?? "?"} via ${list.endpoint ?? "-"} 타입 ${JSON.stringify(types)}`;
    } catch (e) {
      const msg = String(e.message).replace(/serviceKey=[^&\s]+/g, "serviceKey=***");
      rep[lang] = `오류: ${msg.slice(0, 200)}`;
      console.warn(`  ! ${area.id} ${lang}: ${msg}`);
    }
    console.log(`  · ${lang}: ${raw[lang].length}곳`);
  }

  // 국문을 기준으로 다른 언어를 위치·종류로 짝지음 (없으면 외국어 전용 항목으로 추가)
  const places = raw.ko.map((r) => ({
    id: `t${r.it.contentid}`,
    c: r.cat,
    ct: Number(r.it.contenttypeid) || undefined, // 관광공사 콘텐츠 종류 (소개정보 detailIntro2에 필요)
    ...(r.kind === "food" ? { fc: foodCode(r.it) } : {}),
    lat: +r.lat.toFixed(6),
    lon: +r.lon.toFixed(6),
    n: { ko: String(r.it.title ?? "").replace(/\s*\(외국어\s?사이트용\)/, "") }, // 관광공사가 제 쓰임으로 붙인 말은 뺌
    a: { ko: r.it.addr1 || "" },
    ...(fresh(r.it.createdtime) ? { cr: String(r.it.createdtime).slice(0, 8) } : {}),
    img: okImage(r.it),
    tel: r.it.tel || "",
    ...(r.street ? { s: 1 } : {}),
  }));
  // 외국어 제목 속 괄호의 한국어 이름 → 같은 장소 (예: "Sejong Village Food Street (세종마을 음식문화거리)")
  const byKo = new Map(places.map((p, i) => [p.n.ko.replace(/\s/g, ""), i]));
  for (const lang of ["en", "zh", "ja"]) {
    const used = new Set();
    for (const r of raw[lang]) {
      // 같은 종류는 45m, 종류가 달라도 15m 안이면 같은 장소로 봄
      let best = -1, bd = Infinity;
      const ko = String(r.it.title || "").match(/[(（]([^()（）]*[가-힣][^()（）]*)[)）]\s*$/)?.[1]?.replace(/\s/g, "");
      const named = ko != null ? byKo.get(ko) : undefined;
      if (named != null && !used.has(named) && !places[named].n[lang] && distM(places[named], r) < 600) {
        best = named;
        bd = 0;
      }
      if (best < 0) places.forEach((p, i) => {
        if (used.has(i) || p.n[lang]) return;
        // 외국어 제목 괄호 속 한국어 이름이 다른 곳을 가리키면 짝짓지 않음 (예: 같은 건물의 에이랜드 ↔ 난타전용관)
        if (ko && p.n.ko && !p.n.ko.replace(/\s/g, "").includes(ko) && !ko.includes(p.n.ko.replace(/\s/g, ""))) return;
        const d = distM(p, r);
        const lim = p.c === r.cat ? 45 : 15;
        if (d < lim && d < bd) {
          bd = d;
          best = i;
        }
      });
      if (best >= 0) {
        used.add(best);
        places[best].n[lang] = r.it.title;
        places[best].f = { ...(places[best].f || {}), [lang]: Number(r.it.contentid) }; // 외국어 서비스 콘텐츠 id (상세 설명·VisitKorea 링크용)
        places[best].a[lang] = r.it.addr1 || "";
        if (!places[best].img) places[best].img = okImage(r.it);
      } else {
        places.push({
          id: `t${lang}${r.it.contentid}`,
          c: r.cat,
          lat: +r.lat.toFixed(6),
          lon: +r.lon.toFixed(6),
          n: { [lang]: r.it.title },
          a: { [lang]: r.it.addr1 || "" },
          ...(r.kind === "food" ? { fc: foodCode(r.it) } : {}),
          f: { [lang]: Number(r.it.contentid) },
          ...(r.street ? { s: 1 } : {}),
          img: okImage(r.it),
          tel: r.it.tel || "",
        });
      }
    }
  }

  // 외국어 이름이 있고 사진이 있는 곳을 우선 (외국인 관광객 기준)
  // 관광공사에 새로 등록된 곳(90일 안)도 앞쪽으로 — 지도가 최신 정보를 놓치지 않게
  const score = (p) => Object.keys(p.n).length * 2 + (p.img ? 3 : 0) + (p.s ? 100 : 0) + (p.cr ? 4 : 0); // 음식 거리는 꼭 남김
  places.sort((a, b) => score(b) - score(a));
  // 카테고리별로 번갈아 뽑아 한 종류(예: 쇼핑)가 지도를 덮지 않게
  const byCat = new Map();
  for (const p of places) {
    if (!byCat.has(p.c)) byCat.set(p.c, []);
    byCat.get(p.c).push(p);
  }
  // 쇼핑은 일반 상점이 대부분이라 지역 전체의 30%까지만 (사진·외국어 이름 있는 곳 우선)
  if (byCat.has("shop")) {
    const others = places.length - byCat.get("shop").length;
    byCat.set("shop", byCat.get("shop").slice(0, Math.max(20, Math.round(others * 0.43))));
  }
  const picked = [];
  const queues = [...byCat.values()];
  while (picked.length < MAX_PER_AREA && queues.some((q) => q.length)) {
    for (const q of queues) if (q.length && picked.length < MAX_PER_AREA) picked.push(q.shift());
  }
  return picked.map((p) => {
    if (!p.img) delete p.img;
    if (!p.tel) delete p.tel;
    return p;
  });
}

async function main() {
  const args = process.argv.slice(2);
  await mkdir(OUT, { recursive: true });
  let loader = fetchList;
  const mockIdx = args.indexOf("--mock");
  if (mockIdx >= 0) {
    const dir = args[mockIdx + 1];
    const { readdir } = await import("node:fs/promises");
    loader = async (lang, _t, area) => {
      const files = (await readdir(dir)).filter((f) => f.startsWith(`${area.id}-${lang}-`));
      const out = [];
      for (const f of files) {
        const tid = f.split("-").pop().replace(".json", "");
        for (const it of asList(JSON.parse(await readFile(join(dir, f), "utf8")))) out.push({ contenttypeid: tid, ...it });
      }
      return out;
    };
  } else if (!KEY) {
    console.log("TOURAPI_KEY가 없어 관광지 수집을 건너뜁니다.");
    return;
  }
  // 진단: 서울 전체(지역기반)·반경 20km(위치기반)에서 서버가 알려주는 전체 개수
  const diag = {};
  for (const [name, op, params] of [
    ["ko 서울 관광지(areaCode=1)", "areaBasedList", { areaCode: 1, contentTypeId: 12, numOfRows: 1, pageNo: 1, arrange: "A" }],
    ["ko 서울 음식점(areaCode=1)", "areaBasedList", { areaCode: 1, contentTypeId: 39, numOfRows: 1, pageNo: 1, arrange: "A" }],
    ["ko 서울 전체(lDongRegnCd=11)", "areaBasedList", { lDongRegnCd: 11, numOfRows: 1, pageNo: 1, arrange: "A" }],
    ["ko 시청 반경20km 관광지", "locationBasedList", { mapX: 126.978, mapY: 37.5665, radius: 20000, contentTypeId: 12, numOfRows: 1, pageNo: 1, arrange: "E" }],
    ["ko 경복궁 반경2km 전체", "locationBasedList", { mapX: 126.977, mapY: 37.5788, radius: 2000, numOfRows: 3, pageNo: 1, arrange: "E" }],
    ["en 서울 관광지(areaCode=1)", "areaBasedList", { areaCode: 1, contentTypeId: 76, numOfRows: 1, pageNo: 1, arrange: "A" }],
  ]) {
    try {
      const svc = name.startsWith("en") ? "EngService" : "KorService";
      const j = await call(svc, op, params);
      diag[name] = { total: j?.response?.body?.totalCount, sample: asList(j).slice(0, 3).map((x) => `${x.title} (${x.contenttypeid}) ${x.mapy},${x.mapx}`) };
    } catch (e) {
      diag[name] = String(e.message).replace(/serviceKey=[^&\s]+/g, "***").slice(0, 200);
    }
  }
  REPORT._diag = diag;
  REPORT._food = FOOD_CODES;
  console.log(JSON.stringify(diag, null, 1));

  const only = args.filter((a, i) => !a.startsWith("--") && (mockIdx < 0 || i !== mockIdx + 1)); // --mock 이 없을 때 첫 지역 id가 빠지던 문제
  const list = only.length ? AREAS.filter((a) => only.includes(a.id)) : AREAS;
  for (const area of list) {
    console.log(`▶ ${area.id} (${area.name.ko})`);
    let places = await buildArea(area, loader);
    // 국문 목록을 못 받았으면 (하루 한도 초과 등) 외국어만으로 덮어쓰지 않음
    if (String(REPORT[area.id]?.ko ?? "").startsWith("오류") || !places.some((p) => p.n.ko)) {
      console.warn(`  ! ${area.id}: 국문 목록을 받지 못해 기존 파일을 유지합니다`);
      continue;
    }
    if (!places.length) {
      console.warn(`  ! ${area.id}: 받은 장소가 없어 기존 파일을 유지합니다`);
      continue;
    }
    // 문 닫은 식당·카페는 뺌 (scripts/build-shops.mjs가 상가정보와 분기마다 견주어 적어 둠)
    const shut = await closedIds();
    REPORT[area.id].closed = places.filter((p) => shut.has(p.id)).map((p) => p.n.ko ?? p.id);
    places = places.filter((p) => !shut.has(p.id));
    // 처음 본 날(since): 지난 파일에 없던 곳 = 오늘 새로 추가. 60일 지나면 지움 (앱에서 🆕 표시)
    const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜
    let prevSeen = null;
    try {
      prevSeen = new Map(JSON.parse(await readFile(join(OUT, `${area.id}.json`), "utf8")).places.map((p) => [p.id, p.since ?? ""]));
    } catch {
      /* 처음 만드는 지역: 모두 기존 장소로 봄 */
    }
    const cutoff = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
    let added = 0;
    for (const p of places) {
      const since = prevSeen ? (prevSeen.has(p.id) ? prevSeen.get(p.id) : today) : "";
      if (since && since >= cutoff) p.since = since;
      else delete p.since;
      if (since === today) added++;
    }
    REPORT[area.id].added = added;
    const json = JSON.stringify({ v: 1, source: "TourAPI", updated: today, places });
    REPORT[area.id].total = places.length;
    await writeFile(join(OUT, `${area.id}.json`), json);
    const by = places.reduce((m, p) => ((m[p.c] = (m[p.c] || 0) + 1), m), {});
    console.log(`  ✓ ${places.length}곳 ${JSON.stringify(by)} → ${(json.length / 1024).toFixed(0)} KB`);
  }
  // 언어·타입별로 몇 곳을 받았는지, 어떤 오류가 났는지 남김 (인증키는 기록하지 않음)
  await writeFile(join(ROOT, "scripts", "places-report.json"), JSON.stringify({ at: new Date().toISOString(), areas: REPORT }, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
