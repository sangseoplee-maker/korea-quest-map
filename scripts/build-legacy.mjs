#!/usr/bin/env node
/**
 * '방문할 가치' 식당·카페 — 공공 기관이 지정한 곳만 → public/legacy.json
 *
 *  - 백년가게 (중소벤처기업부·소상공인시장진흥공단 지정, 공공데이터포털 파일 15132695, 이용 제한 없음)
 *      매번 최신 CSV를 받아 서울·부산·강원 동해안(강릉·속초·양양·고성) 업체만. 업종 칸이 없어 OSM 음식점 점과 맞거나 이름이 음식점다운 곳만 남김
 *  - 서울미래유산 식당 (src/data/heritageFood.mjs, 서울시 공개 명단을 옮겨 적음)
 *  - 제주 (공공데이터포털 파일, 제주 동네 네모 안만): 비짓제주 음식점(제주관광공사 VISIT JEJU 콘텐츠 15049999, 좌표 있음),
 *    제주특별자치도 모범음식점 현황(15043694)·향토음식점 지정 현황(15043695, 좌표는 2022년 판 15110846·비짓제주·OSM·주소)
 * 좌표는 OpenStreetMap 식당·카페 점과 이름으로 맞춤(ODbL, 앱에 출처 표시). 못 찾으면 도로명 주소 → OSM 주소·Nominatim.
 * 구글·카카오·네이버 정보는 쓰지 않음. 결과·못 찾은 곳은 scripts/legacy-report.json.
 *
 *   node scripts/build-legacy.mjs
 *   node scripts/build-legacy.mjs --input osm.json --csv h100.csv --files dir   # 오프라인 시험 (주소 변환 없이, dir/<번호>.csv)
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { HERITAGE_FOOD, HERITAGE_EDITION, CUISINE_EN } from "../src/data/heritageFood.mjs";
import { TASTE100, DESSERT50, ASIA50, TASTE_EDITION, ASIA50_EDITION, GROUP_EN } from "../src/data/gourmetLists.mjs";
import { romanize } from "./romanize.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "legacy.json");
const REPORT = join(ROOT, "scripts", "legacy-report.json");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const UA = "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)";
const BROWSER_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";
const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const INPUT = arg("--input");
const CSV_IN = arg("--csv");
const OFFLINE = !!INPUT;
const FILE_DIR = arg("--files"); // 공공데이터포털 파일을 미리 받아 둔 폴더 (시험용)
const SEOUL = [37.413, 126.734, 37.716, 127.27];
const BUSAN = [34.88, 128.76, 35.4, 129.32];
const GANGWON = [37.483, 128.199, 38.632, 129.195]; // 강원 동해안 (고성·속초·양양·강릉)
const JEJU = [33.1, 126.1, 33.6, 127.0]; // 제주도 (우도·차귀도 포함)
const BOX = { seoul: SEOUL, busan: BUSAN, gangwon: GANGWON, jeju: JEJU };
const inBox = (p, [s, w, n, e]) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e;
const cityOfAddr = (addr) => (/^\s*부산/.test(addr || "") ? "busan" : /^\s*강원/.test(addr || "") ? "gangwon" : /^\s*제주/.test(addr || "") ? "jeju" : "seoul");
const H100_PK = "15132695";
const JEJU_PK = { vj: "15049999", jmo: "15043694", jhy: "15043695", jhy22: "15110846" };
const r6 = (v) => +Number(v).toFixed(6);
const distM = (a, b) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);
const areaOf = (p) => AREAS.find(({ bbox: [s, w, n, e] }) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e)?.id;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 자치구 대략 가운데 (같은 이름 가게가 여럿일 때 고르는 기준)
const GU = {
  종로구: [37.573, 126.9794], 중구: [37.5641, 126.9979], 용산구: [37.5326, 126.9905], 성동구: [37.5634, 127.0369], 광진구: [37.5385, 127.0823],
  동대문구: [37.5744, 127.0396], 중랑구: [37.6066, 127.0927], 성북구: [37.5894, 127.0167], 강북구: [37.6396, 127.0257], 도봉구: [37.6688, 127.0471],
  노원구: [37.6542, 127.0568], 은평구: [37.6027, 126.9291], 서대문구: [37.5791, 126.9368], 마포구: [37.5663, 126.9019], 양천구: [37.517, 126.8664],
  강서구: [37.5509, 126.8495], 구로구: [37.4954, 126.8874], 금천구: [37.4569, 126.8955], 영등포구: [37.5264, 126.8962], 동작구: [37.5124, 126.9393],
  관악구: [37.4784, 126.9516], 서초구: [37.4837, 127.0324], 강남구: [37.5172, 127.0473], 송파구: [37.5145, 127.1059], 강동구: [37.5301, 127.1238],
};
// 부산 구·군 (서울과 이름이 겹치는 중구·강서구가 있어 "부산 OO구"로 씀)
const BUSAN_GU = {
  중구: [35.1063, 129.0323], 서구: [35.0979, 129.0244], 동구: [35.1294, 129.0454], 영도구: [35.0911, 129.0679], 부산진구: [35.1629, 129.0532],
  동래구: [35.2049, 129.0838], 남구: [35.1366, 129.0843], 북구: [35.1972, 128.9903], 해운대구: [35.163, 129.1636], 사하구: [35.1046, 128.9748],
  금정구: [35.2429, 129.0922], 강서구: [35.2122, 128.9806], 연제구: [35.1762, 129.0799], 수영구: [35.1455, 129.1132], 사상구: [35.1526, 128.9911], 기장군: [35.2445, 129.2222],
};
for (const [g, c] of Object.entries(BUSAN_GU)) GU[`부산 ${g}`] = c;
// 강원 동해안 시·군 (지도에 있는 곳만)
const GANGWON_GU = { 강릉시: [37.7519, 128.8761], 속초시: [38.207, 128.5918], 양양군: [38.0754, 128.619], 고성군: [38.3806, 128.4679] };
for (const [g, c] of Object.entries(GANGWON_GU)) GU[`강원 ${g}`] = c;
const guOf = (addr) => {
  if (cityOfAddr(addr) === "gangwon") {
    const g = Object.keys(GANGWON_GU).find((x) => addr.includes(x));
    return g ? `강원 ${g}` : undefined;
  }
  if (cityOfAddr(addr) === "jeju") return undefined; // 제주시·서귀포시는 30km 넘게 넓어 구 가운데 거리로 거르면 안 됨
  if (cityOfAddr(addr) === "busan") {
    const g = Object.keys(BUSAN_GU).sort((a, b) => b.length - a.length).find((x) => addr.includes(x));
    return g ? `부산 ${g}` : undefined;
  }
  return Object.keys(GU).find((g) => !g.startsWith("부산") && !g.startsWith("강원") && addr.includes(g)) ?? (/충구/.test(addr) ? "중구" : undefined);
};

const norm = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/restaurant|레스토랑|주식회사|\(주\)|㈜/g, "")
    .replace(/[\s·・.,'’&\-_/]/g, "");
const slug = (s) => norm(s).replace(/[^a-z0-9]/g, "").slice(0, 24);

/** OSM 이름이 명단 이름과 같은 곳인지: 2 = 똑같음, 1 = 뒤에 'OO점'·'본점'만 붙었거나 긴 이름을 품음 */
function same(osmName, keys) {
  const n = norm(osmName);
  if (!n) return 0;
  if (keys.some((k) => k && n === k)) return 2;
  return keys.some((k) => k && ((n.startsWith(k) && /^(본점|[가-힣a-z0-9]{1,8}점)$/.test(n.slice(k.length))) || (k.length >= 4 && (n.includes(k) || (n.length >= 4 && k.includes(n)))))) ? 1 : 0;
}

// 음식점·카페다운 이름 (백년가게는 도소매·수선 가게도 섞여 있어서)
const FOODY = /식당|장어|밀면|육개장|게장|물회|보리밥|삼계|감자국|파전|빙수|단팥죽|촌$|회관|면옥|냉면|국수|칼국수|막국수|만두|떡볶이|분식|김밥|순대|국밥|설렁탕|설농탕|곰탕|해장국|추어|삼계탕|감자탕|갈비|불고기|고기|숯불|구이|족발|보쌈|곱창|막창|치킨|통닭|횟집|수산|복집|아구|낙지|생선|찜|탕|찌개|두부|비빔|한정식|백반|밥상|반점|중화|짜장|짬뽕|양꼬치|돈까스|돈가스|스시|초밥|우동|라멘|빈대떡|부침|전집|주점|호프|막걸리|포차|다방|커피|카페|제과|베이커리|빵|과자|떡집|방앗간|한과|옥$|집$|관$/;
const NOT_FOOD = /목욕|사우나|미용|안경|양복|테일러|한복|세탁|화원|꽃집|서점|악기|사진관|기름집|철물|문구|시계|구두|양화|가구|인쇄|자전거|열쇠|표구|화방/;
const foody = (ko) => FOODY.test(ko.replace(/\s*본점$/, "")) && !NOT_FOOD.test(ko);
const CAFEY = /다방|커피|카페|cafe|coffee|제과|베이커리|bakery|빵|과자/i;

const MIRRORS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
async function overpass(q) {
  let last;
  for (const [i, url] of [...MIRRORS, ...MIRRORS, ...MIRRORS].entries()) {
    if (i && i % MIRRORS.length === 0) await sleep(60000 * (i / MIRRORS.length)); // 모두 바쁘면 1분·2분 쉬고 다시
    try {
      const res = await fetch(url, { method: "POST", body: new URLSearchParams({ data: q }), headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, signal: AbortSignal.timeout(200000) });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return (await res.json()).elements ?? [];
    } catch (e) {
      last = e;
      console.warn(String(e));
    }
  }
  throw last;
}

const cleanAddr = (addr) => addr.replace(/\(.*?\)/g, "").replace(/충구/, "중구").replace(/\s+/g, " ").trim();
const roadNo = (clean) => clean.match(/([가-힣0-9]+(?:로|길))\s?(\d+(?:-\d+)?)/);

// OSM 주소 점(도로명+건물번호): 필요한 도로 이름을 모아 한 번에 받아 둠 (주소마다 묻으면 너무 느림)
const ADDR = new Map(); // "도로|번호" → {lat, lon}
const ASKED = new Set(); // 이미 받아 본 도로
async function prefetchAddrs(addrs, city = "seoul") {
  if (OFFLINE) return;
  const streets = [...new Set(addrs.filter((a) => a && cityOfAddr(a) === city).map((a) => roadNo(cleanAddr(a))?.[1]).filter((x) => x && !ASKED.has(`${city}|${x}`)))];
  const [s, w, n, e] = BOX[city] ?? SEOUL;
  for (let i = 0; i < streets.length; i += 60) {
    const part = streets.slice(i, i + 60);
    try {
      const els = await overpass(`[out:json][timeout:180];nwr["addr:street"~"^(${part.join("|")})$"]["addr:housenumber"](${s},${w},${n},${e});out center tags;`);
      for (const x of els) {
        const lat = x.lat ?? x.center?.lat, lon = x.lon ?? x.center?.lon;
        const key = `${city}|${x.tags["addr:street"]}|${x.tags["addr:housenumber"]}`;
        if (lat && lon && !ADDR.has(key)) ADDR.set(key, { lat, lon });
      }
      part.forEach((x) => ASKED.add(`${city}|${x}`));
      console.log(`주소 점: 도로 ${Math.min(i + 60, streets.length)}/${streets.length}, 점 ${ADDR.size}`);
    } catch (err) {
      console.error(`! 주소 점 받기 실패 (${err.message}) → Nominatim으로`);
    }
    await sleep(2000);
  }
}

// Nominatim 결과는 저장해 두고 다음 달에 다시 묻지 않음 (OSM 자료, 초당 1회 규칙)
const CACHE_F = join(ROOT, "scripts", "legacy-geocache.json");
// v3: 길 이름만 맞은 결과는 hw = 그 길 네모의 대각선 길이(m) — 예전 판은 버리고 다시 물음
const CACHE = Object.fromEntries(Object.entries(JSON.parse(await readFile(CACHE_F, "utf8").catch(() => "{}"))).filter(([k]) => k.startsWith("v3|")));

/** 도로명 주소 → 좌표: OSM 주소 점 → Nominatim */
async function geocode(addr) {
  if (OFFLINE || !addr) return null;
  const clean = cleanAddr(addr);
  const m = roadNo(clean);
  const gu = guOf(clean);
  const city = cityOfAddr(clean);
  const hit = m && ADDR.get(`${city}|${m[1]}|${m[2]}`);
  // OSM 주소 점도 구가 안 맞으면 버림 (같은 길 이름·번호가 다른 구에 잘못 붙은 경우)
  if (hit && (!gu || !GU[gu] || distM(hit, { lat: GU[gu][0], lon: GU[gu][1] }) < 6000)) return { ...hit, how: "osm-addr" };
  // 층·건물 이름이 붙으면 Nominatim이 못 찾음 → '서울 구 도로 번호'까지만, 안 되면 본번만
  // 건물 번호를 못 찾고 길 전체가 나오면(hw) 길이 짧을 때만 씀 — 긴 길은 가운데 점이 엉뚱한 곳이라
  // (림스치킨 대학로 143이 종로5가에 찍혔음). 짧은 골목 '…길'은 마지막 수단으로 길 가운데 점
  const inGu = (r) => !r || !gu || !GU[gu] || distM(r, { lat: GU[gu][0], lon: GU[gu][1] }) < 6000; // 다른 구의 비슷한 길을 잡은 결과는 버림
  const house = (r) => (r && (!r.hw || r.hw < 450) && inGu(r) ? r : null);
  if (m) {
    const pre = city === "busan" ? `${gu ?? "부산"} ${m[1]}` : city === "gangwon" ? `${gu ? gu.replace(/^강원 /, "") : "강원특별자치도"} ${m[1]}` : city === "jeju" ? `제주특별자치도 ${(clean.match(/(제주시|서귀포시)/) || [])[1] ?? ""} ${m[1]}`.replace(/\s+/g, " ") : `서울 ${gu ? gu + " " : ""}${m[1]}`;
    const r = house(await nominatim(`${pre} ${m[2]}`)) ?? (m[2].includes("-") ? house(await nominatim(`${pre} ${m[2].split("-")[0]}`)) : null);
    if (r) return r;
    if (/길$/.test(m[1])) {
      const road = await nominatim(pre);
      if (road && (!road.hw || road.hw < 700) && inGu(road)) return { ...road, how: "road" };
    }
    return null;
  }
  return house(await nominatim(clean.replace(/^서울(특별)?시?\s*/, "서울 ").replace(/^부산(광역)?시?\s*/, "부산 ").replace(/^강원(특별자치)?도?\s*/, "강원특별자치도 ").split(",")[0]));
}
async function nominatim(q) {
  if (OFFLINE) return null;
  const key = `v3|${q}`;
  if (key in CACHE) return CACHE[key] && { ...CACHE[key], how: "nominatim" };
  try {
    const u = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=kr&accept-language=ko&q=${encodeURIComponent(q)}`;
    const list = await (await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30000) })).json();
    await sleep(1100);
    const p = list[0] && { lat: Number(list[0].lat), lon: Number(list[0].lon) };
    const ok = p && (inBox(p, SEOUL) || inBox(p, BUSAN) || inBox(p, GANGWON) || inBox(p, JEJU));
    const bb = (list[0]?.boundingbox ?? []).map(Number); // [남, 북, 서, 동]
    const diag = bb.length === 4 ? Math.round(Math.hypot((bb[3] - bb[2]) * 88300, (bb[1] - bb[0]) * 110540)) : 9999;
    CACHE[key] = ok ? { lat: r6(p.lat), lon: r6(p.lon), ...(list[0].class === "highway" ? { hw: Math.max(1, diag) } : {}) } : null;
    if (ok) return { ...CACHE[key], how: "nominatim" };
  } catch {
    /* 못 찾음 */
  }
  return null;
}

// ───────── 백년가게 CSV (공공데이터포털 파일데이터)

function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") row.push(cell), (cell = "");
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell), rows.push(row), (row = []), (cell = "");
    } else cell += c;
  }
  if (cell || row.length) row.push(cell), rows.push(row);
  return rows.filter((r) => r.some((x) => x.trim()));
}

async function downloadH100() {
  return downloadFile(H100_PK, /업체명/, "백년가게");
}
/** 공공데이터포털 파일데이터 받기 (최신 판, CSV는 UTF-8·EUC-KR 둘 다) */
async function downloadFile(pk, mustHave, label) {
  // 공공데이터포털이 가끔 느려 끊김 → 세 번까지
  for (let i = 0; ; i++) {
    try {
      return await downloadOnce(pk, mustHave, label);
    } catch (e) {
      if (i >= 2 || /칸 이름/.test(e.message)) throw e;
      console.warn(`${label} 다시 받기 (${e.message})`);
      await sleep(15000 * (i + 1));
    }
  }
}
async function downloadOnce(pk, mustHave, label) {
  if (FILE_DIR) {
    // 오프라인 시험: --files <폴더>/<번호>.csv
    const buf = new Uint8Array(await readFile(join(FILE_DIR, `${pk}.csv`)));
    let text = new TextDecoder("utf-8", { fatal: false }).decode(buf);
    if (!mustHave.test(text)) text = new TextDecoder("euc-kr").decode(buf);
    return { text, file: `${pk}.csv` };
  }
  const H100_PK = pk;
  const page = await (await fetch(`https://www.data.go.kr/data/${H100_PK}/fileData.do`, { headers: { "User-Agent": BROWSER_UA }, signal: AbortSignal.timeout(60000) })).text();
  const uddi = page.match(/fn_fileDataDown\('\d+',\s*'(uddi:[^']+)'/)?.[1];
  if (!uddi) throw new Error(`${label} 파일 id를 못 찾음`);
  const info = await (await fetch(`https://www.data.go.kr/tcs/dss/selectFileDataDownload.do?publicDataPk=${H100_PK}&fileDetailSn=1&publicDataDetailPk=${uddi}`, { headers: { "User-Agent": BROWSER_UA }, signal: AbortSignal.timeout(60000) })).json();
  const v = info.fileDataRegistVO ?? info.dataSetFileDetailInfo ?? info;
  const atch = v.atchFileId ?? JSON.stringify(info).match(/"atchFileId":"([^"]+)"/)?.[1];
  const sn = v.fileDetailSn ?? 1;
  if (!atch) throw new Error(`${label} 첨부 파일 id를 못 찾음`);
  const res = await fetch(`https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId=${atch}&fileDetailSn=${sn}&insertDataPrcus=N`, { headers: { "User-Agent": BROWSER_UA }, signal: AbortSignal.timeout(90000) });
  if (!res.ok) throw new Error(`${label} 파일 ${res.status}`);
  const buf = new Uint8Array(await res.arrayBuffer());
  let text = new TextDecoder("utf-8", { fatal: false }).decode(buf);
  if (!mustHave.test(text)) text = new TextDecoder("euc-kr").decode(buf);
  if (!mustHave.test(text)) throw new Error(`${label} 파일 칸 이름이 바뀜`);
  return { text, file: v.orginlFileNm ?? v.dataNm ?? "" };
}

function h100Rows(text) {
  const rows = parseCsv(text.replace(/^﻿/, ""));
  const head = rows[0].map((h) => h.trim());
  const iName = head.findIndex((h) => /업체명|상호/.test(h));
  const iAddr = head.findIndex((h) => /주소/.test(h));
  if (iName < 0 || iAddr < 0) throw new Error(`백년가게 CSV 칸 이름이 바뀜: ${head.join(",")}`);
  return rows
    .slice(1)
    .map((r) => ({ ko: (r[iName] || "").trim(), addr: (r[iAddr] || "").trim() }))
    .filter((r) => r.ko && (/^\s*(서울|부산)/.test(r.addr) || (/^\s*강원/.test(r.addr) && /강릉시|속초시|양양군|고성군/.test(r.addr)) || /^\s*제주/.test(r.addr)));
}

/** CSV → [{칸 이름: 값}] */
function csvObjects(text) {
  const rows = parseCsv(text.replace(/^\uFEFF/, ""));
  const head = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()])));
}
const JEJU_FOOD_EN = { 한식: "Korean", 중식: "Chinese", 일식: "Japanese", 양식: "Western", 경양식: "Western", 기타: "Other", 기타외국식: "Other", 분식: "Snacks", 향토: "Jeju local dishes" };

// ───────── 맞추기

async function main() {
  // 서울·부산 음식점·카페 점
  const q = ([s, w, n, e]) => `nwr["amenity"~"^(restaurant|cafe|fast_food|bar|pub|food_court|ice_cream)$"]["name"](${s},${w},${n},${e});nwr["shop"~"^(bakery|confectionery|pastry)$"]["name"](${s},${w},${n},${e});`;
  const els = INPUT ? JSON.parse(await readFile(INPUT, "utf8")).elements ?? [] : [...(await overpass(`[out:json][timeout:180];(${q(SEOUL)});out center tags;`)), ...(await overpass(`[out:json][timeout:180];(${q(BUSAN)});out center tags;`)), ...(await overpass(`[out:json][timeout:180];(${q(GANGWON)});out center tags;`)), ...(await overpass(`[out:json][timeout:180];(${q(JEJU)});out center tags;`))];
  const pois = els.map((x) => ({ id: `${x.type}/${x.id}`, lat: x.lat ?? x.center?.lat, lon: x.lon ?? x.center?.lon, t: x.tags || {} })).filter((p) => p.lat && p.lon);
  const prev = JSON.parse(await readFile(OUT, "utf8").catch(() => "{}"));
  const report = { at: new Date().toISOString(), osmFood: pois.length, h100: { file: "", seoul: 0, busan: 0, gangwon: 0, jeju: 0, kept: 0, dropped: [], missing: [] }, heritage: { list: HERITAGE_FOOD.length, kept: 0, ambiguous: [], missing: [] }, lists: { t100: { list: TASTE100.length, kept: 0, missing: [] }, d50: { list: DESSERT50.length, kept: 0, missing: [] }, a50: { list: ASIA50.length, kept: 0, missing: [] } }, jeju: { vj: { file: "", rows: 0, kept: 0 }, jmo: { file: "", rows: 0, kept: 0, outside: 0, missing: [] }, jhy: { file: "", rows: 0, kept: 0, outside: 0, missing: [] } }, picked: [] };

  await prefetchAddrs([...HERITAGE_FOOD.map((h) => h.addr), ...TASTE100.map((t) => t.addr), ...DESSERT50.map((t) => t.addr), ...ASIA50.map((t) => t.addr)]);

  // 같은 이름은 그 도시 안에서만 찾음 (서울 명단은 서울, 부산 백년가게는 부산)
  const hitsFor = (keys, city = "seoul") => {
    const box = BOX[city] ?? SEOUL;
    const scored = pois.filter((p) => inBox(p, box)).map((p) => ({ p, sc: Math.max(...["name", "name:ko", "alt_name", "official_name", "old_name", "brand"].map((k) => same(p.t[k], keys))) })).filter((x) => x.sc > 0);
    const top = Math.max(0, ...scored.map((x) => x.sc));
    return scored.filter((x) => x.sc === top).map((x) => x.p);
  };
  const isCafe = (name, p) => CAFEY.test(name) || (p && (p.t.amenity === "cafe" || /bakery|confectionery|pastry/.test(p.t.shop ?? "")));
  const items = [];
  const add = (it, k, how) => {
    // 백년가게이면서 미래유산인 곳은 한 핀에 배지 둘
    // 같은 OSM 점, 80m 안 같은 이름, 또는 500m 안 긴 이름(5자↑)이 겹치는 같은 가게 (주소 점이 길 가운데로 잡혀 조금 어긋난 경우)
    const nm = (x) => same(x.n.ko, [norm(it.n.ko)]) || same(it.n.ko, [norm(x.n.ko)]);
    const twin = items.find((x) => (it.osm && x.osm === it.osm) || (distM(x, it) < 80 && nm(x)) || (distM(x, it) < 500 && Math.min(norm(x.n.ko).length, norm(it.n.ko).length) >= 5 && nm(x)));
    if (twin) {
      if (!twin.k.includes(k)) twin.k.push(k);
      if (it.y && !twin.y) twin.y = it.y;
      if (it.cu && !twin.cu) twin.cu = it.cu;
      if (it.d) twin.d = { ...twin.d, ...it.d };
      if (it.enOk) twin.n.en = it.n.en; // 공식 영어 이름이 로마자보다 우선
      return;
    }
    items.push({ ...it, k: [k] });
    delete items[items.length - 1].enOk;
    report.picked.push(`${k} ${it.n.ko} → ${areaOf(it) ?? "지역 밖"} (${how})`);
  };

  // 1) 서울미래유산 식당
  for (const h of HERITAGE_FOOD) {
    const keys = [h.ko, ...(h.alt ?? [])].map(norm).filter((k) => k.length >= 2);
    const center = h.near ? { lat: h.near[0], lon: h.near[1] } : GU[h.gu] ? { lat: GU[h.gu][0], lon: GU[h.gu][1] } : null;
    let at = null, how = "", poi = null;
    if (h.at) (at = { lat: h.at[0], lon: h.at[1] }), (how = "at");
    else if (h.addr && (at = await geocode(h.addr))) {
      // 주소가 있으면 주소 300m 안의 같은 이름 OSM 점 → 없으면 주소 점 (체인·같은 이름 가게와 헷갈리지 않게)
      const near = hitsFor(keys).filter((p) => distM(p, at) < 300).sort((a, b) => distM(a, at) - distM(b, at))[0];
      if (near) (poi = near), (at = near), (how = near.id);
      else how = at.how;
    } else {
      const hits = hitsFor(keys).filter((p) => !center || distM(p, center) < (h.near ? 1500 : 6000));
      const sorted = center ? [...hits].sort((a, b) => distM(a, center) - distM(b, center)) : hits;
      const spread = hits.length ? Math.max(...hits.map((x) => distM(x, sorted[0]))) : 0;
      if (hits.length && (spread < 300 || h.near)) (poi = sorted[0]), (at = poi), (how = poi.id);
      else if (hits.length > 1) report.heritage.ambiguous.push({ ko: h.ko, gu: h.gu, hits: hits.map((x) => `${x.t.name} ${r6(x.lat)},${r6(x.lon)}`) });
      else if ((at = h.addr ? await geocode(h.addr) : await nominatim(`${h.ko} ${h.gu}`))) how = at.how;
      if (at && center && !h.near && !h.at && distM(at, center) > 6000) (at = null), report.heritage.missing.push(`${h.ko} (${h.gu}) 구에서 너무 멂`);
    }
    if (!at) {
      if (!report.heritage.ambiguous.some((x) => x.ko === h.ko) && !report.heritage.missing.some((x) => x.startsWith(h.ko))) report.heritage.missing.push(`${h.ko} (${h.gu})`);
      continue;
    }
    report.heritage.kept++;
    add(
      {
        id: `lg-${slug(h.en || romanize(h.ko)) || slug(h.ko)}`,
        n: { ko: h.ko, en: h.en || romanize(h.ko) },
        lat: r6(at.lat), lon: r6(at.lon), cat: isCafe(h.ko, poi) ? "cafe" : "food", y: h.y,
        cu: [h.cu, CUISINE_EN[h.cu] ?? romanize(h.cu)], ...(poi ? { osm: poi.id } : {}),
      },
      "heri",
      how,
    );
  }

  // 2) 백년가게
  let rows = [];
  try {
    const { text, file } = CSV_IN ? { text: await readFile(CSV_IN, "utf8"), file: CSV_IN } : await downloadH100();
    rows = h100Rows(text);
    report.h100.file = file;
  } catch (e) {
    console.error(`! 백년가게 파일 실패: ${e.message} → 지난 결과 유지`);
    report.h100.file = `실패: ${e.message}`;
    for (const it of prev.items ?? []) if (it.k?.includes("h100")) add({ ...it, k: undefined }, "h100", "지난 결과");
  }
  report.h100.seoul = rows.filter((r) => cityOfAddr(r.addr) === "seoul").length;
  report.h100.busan = rows.filter((r) => cityOfAddr(r.addr) === "busan").length;
  report.h100.gangwon = rows.filter((r) => cityOfAddr(r.addr) === "gangwon").length;
  report.h100.jeju = rows.filter((r) => cityOfAddr(r.addr) === "jeju").length;
  await prefetchAddrs(rows.map((r) => r.addr), "seoul");
  await prefetchAddrs(rows.map((r) => r.addr), "busan");
  await prefetchAddrs(rows.map((r) => r.addr), "gangwon");
  await prefetchAddrs(rows.map((r) => r.addr), "jeju");
  for (const r of rows) {
    const ko = r.ko.replace(/\s*\(.*?\)\s*/g, "").trim();
    const keys = [norm(ko)].filter((k) => k.length >= 2);
    if (!keys.length) continue;
    const gu = guOf(r.addr);
    const ref = await geocode(r.addr);
    if (!ref && gu) {
      // 주소를 못 찾았어도 같은 구에 이미 올린 같은 이름 가게(미래유산 등)가 있으면 그 핀에 배지만 더함
      const g = { lat: GU[gu][0], lon: GU[gu][1] };
      const twin = items.find((x) => (same(ko, [norm(x.n.ko)]) || same(x.n.ko, keys)) && distM(x, g) < 6000);
      if (twin) {
        add({ ...twin, k: undefined }, "h100", "같은 이름");
        report.h100.kept++;
        continue;
      }
    }
    const center = ref ?? (gu ? { lat: GU[gu][0], lon: GU[gu][1] } : null);
    const hits = hitsFor(keys, cityOfAddr(r.addr)).filter((p) => center && distM(p, center) < (ref ? 400 : 3000));
    let at = null, how = "", poi = null;
    if (hits.length) {
      poi = [...hits].sort((a, b) => distM(a, center) - distM(b, center))[0];
      at = poi;
      how = poi.id;
    } else if (ref && foody(ko)) {
      at = ref;
      how = ref.how;
    }
    if (!at) {
      (ref || !foody(ko) ? report.h100.dropped : report.h100.missing).push(`${ko} · ${r.addr}${ref ? "" : " (주소 못 찾음)"}`);
      continue;
    }
    report.h100.kept++;
    add({ id: `lg-${slug(romanize(ko)) || slug(ko)}`, n: { ko, en: romanize(ko) }, lat: r6(at.lat), lon: r6(at.lon), cat: isCafe(ko, poi) ? "cafe" : "food", ...(poi ? { osm: poi.id } : {}) }, "h100", how);
  }

  // 3) 서울미식 100선·서울 카페·디저트 50선 (주소가 있음): 주소 근처의 같은 이름 OSM 점, 없으면 주소 점
  const variants = (ko, alt = []) => {
    const base = ko.replace(/\s+(본점|[가-힣A-Za-z0-9]+점)$/, "");
    const first = ko.split(/\s+/)[0];
    const generic = /^(카페|레스토랑|바|더|스타벅스|하우스오브신세계|오설록|리스토란테|파티세리)$/.test(first);
    return [...new Set([ko, base, ...(first.length >= 2 && first !== ko && !generic ? [first] : []), ...alt].map(norm).filter((k) => k.length >= 2))];
  };
  const byAddr = async (e) => {
    const ref = await geocode(e.addr);
    const gu = guOf(e.addr ?? "");
    const center = ref ?? (gu ? { lat: GU[gu][0], lon: GU[gu][1] } : null);
    if (!center) return null;
    const hits = hitsFor(variants(e.ko, e.alt)).filter((p) => distM(p, center) < (ref ? 300 : 2500));
    const poi = hits.sort((a, b) => distM(a, center) - distM(b, center))[0];
    if (poi && (ref || hits.length === 1)) return { at: poi, poi, how: poi.id };
    return ref ? { at: ref, poi: null, how: ref.how } : null;
  };
  for (const e of TASTE100) {
    const r = await byAddr(e);
    if (!r) {
      report.lists.t100.missing.push(`${e.ko} · ${e.addr}`);
      continue;
    }
    report.lists.t100.kept++;
    const cafe = e.c === "카페·디저트" || isCafe(e.ko, r.poi);
    add({ id: `lg-${slug(romanize(e.ko)) || slug(e.ko)}`, n: { ko: e.ko, en: romanize(e.ko) }, lat: r6(r.at.lat), lon: r6(r.at.lon), cat: cafe ? "cafe" : "food", d: { t100: [e.c, GROUP_EN[e.c] ?? e.c] }, ...(r.poi ? { osm: r.poi.id } : {}) }, "t100", r.how);
  }
  for (const e of DESSERT50) {
    const r = await byAddr(e);
    if (!r) {
      report.lists.d50.missing.push(`${e.ko} · ${e.addr}`);
      continue;
    }
    report.lists.d50.kept++;
    add({ id: `lg-${slug(romanize(e.ko)) || slug(e.ko)}`, n: { ko: e.ko, en: romanize(e.ko) }, lat: r6(r.at.lat), lon: r6(r.at.lon), cat: "cafe", d: { d50: [e.m, GROUP_EN[e.g] ?? e.g] }, ...(r.poi ? { osm: r.poi.id } : {}) }, "d50", r.how);
  }
  // 4) 아시아 50 베스트: 주소가 없어서 위 명단에 이미 있는 곳이면 배지만, 아니면 서울 전체에서 이름이 하나뿐인 OSM 점
  for (const e of ASIA50) {
    const keys = variants(e.ko, [...(e.alt ?? []), e.en]);
    const known = items.find((x) => x.n.ko === e.ko || same(x.n.ko, keys) === 2 || keys.includes(norm(x.n.ko)));
    const d = { a50: [String(e.r), String(e.r)] };
    if (known) {
      add({ ...known, d, n: { ko: known.n.ko, en: e.en }, enOk: true }, "a50", "명단");
      report.lists.a50.kept++;
      continue;
    }
    if (e.addr) {
      // 주소가 있으면 주소 근처 OSM 점 → 없으면 주소 점
      const r = await byAddr({ ...e, alt: [...(e.alt ?? []), e.en] });
      if (r) {
        report.lists.a50.kept++;
        add({ id: `lg-${slug(e.en)}`, n: { ko: e.ko, en: e.en }, enOk: true, lat: r6(r.at.lat), lon: r6(r.at.lon), cat: "food", d, ...(r.poi ? { osm: r.poi.id } : {}) }, "a50", r.how);
        continue;
      }
    }
    const hits = hitsFor(keys);
    const spread = hits.length ? Math.max(...hits.map((x) => distM(x, hits[0]))) : 0;
    if (!hits.length || spread > 300) {
      report.lists.a50.missing.push(`${e.r}. ${e.ko} (${e.en})${hits.length ? ` 같은 이름 ${hits.length}곳` : ""}`);
      continue;
    }
    report.lists.a50.kept++;
    add({ id: `lg-${slug(e.en)}`, n: { ko: e.ko, en: e.en }, enOk: true, lat: r6(hits[0].lat), lon: r6(hits[0].lon), cat: "food", d, osm: hits[0].id }, "a50", hits[0].id);
  }

  // 5) 제주 — 비짓제주 음식점(좌표 있음) · 모범음식점 · 향토음식점. 제주 동네 네모 안만 (밖은 앱이 안 씀)
  const inJeju = (p) => AREAS.some((a) => a.city === "jeju" && inBox(p, [a.bbox[0] - 0.003, a.bbox[1] - 0.003, a.bbox[2] + 0.003, a.bbox[3] + 0.003]));
  const keep = (k, why) => {
    console.error(`! ${k} 파일 실패: ${why} → 지난 결과 유지`);
    for (const it of prev.items ?? []) if (it.k?.includes(k)) add({ ...it, k: undefined }, k, "지난 결과");
  };
  const roadOf = (a) => roadNo(cleanAddr(a || ""))?.slice(1, 3).join(" ") ?? "";
  // 비짓제주: 국문·공개·사용 중인 '음식점' 콘텐츠
  let vj = [];
  try {
    const { text, file } = await downloadFile(JEJU_PK.vj, /콘텐츠분류/, "비짓제주 콘텐츠");
    report.jeju.vj.file = file;
    vj = csvObjects(text)
      .filter((r) => r["콘텐츠분류"] === "음식점" && r["언어"] === "국문" && r["공개여부"] === "y" && r["사용여부"] !== "n")
      .map((r) => ({ ko: (r["제목"] || r["타이틀"]).replace(/\s+/g, " ").trim(), addr: r["도로명주소"] || r["지번주소"], lat: Number(r["위도"]), lon: Number(r["경도"]), pop: Number(r["인기점수"]) || 0 }))
      .filter((r) => r.ko && Number.isFinite(r.lat) && Number.isFinite(r.lon) && inBox(r, JEJU));
    report.jeju.vj.rows = vj.length;
  } catch (e) {
    report.jeju.vj.file = `실패: ${e.message}`;
    keep("vj", e.message);
  }
  for (const r of vj) {
    if (!inJeju(r)) continue;
    const keys = [norm(r.ko)].filter((k) => k.length >= 2);
    const poi = hitsFor(keys, "jeju").filter((p) => distM(p, r) < 120).sort((a, b) => distM(a, r) - distM(b, r))[0];
    report.jeju.vj.kept++;
    add({ id: `lg-${slug(romanize(r.ko)) || slug(r.ko)}`, n: { ko: r.ko, en: romanize(r.ko) }, lat: r6(r.lat), lon: r6(r.lon), cat: isCafe(r.ko, poi) ? "cafe" : "food", ...(poi ? { osm: poi.id } : {}) }, "vj", "비짓제주 좌표");
  }
  // 이름(+같은 도로)으로 비짓제주·2022년 향토음식점 좌표 찾기
  const byName = (list, ko, addr) => {
    const k = norm(ko.replace(/\s*\(.*?\)\s*/g, ""));
    if (k.length < 2) return null;
    const hits = list.filter((x) => norm(x.ko.replace(/\s*\(.*?\)\s*/g, "")) === k);
    const rd = roadOf(addr).split(" ")[0];
    return hits.find((x) => rd && roadOf(x.addr).startsWith(rd)) ?? (hits.length === 1 ? hits[0] : null);
  };
  const locate = async (ko, addr, extra = []) => {
    const hit = byName([...extra, ...vj], ko, addr);
    if (hit) return { at: hit, how: "같은 이름 공공 좌표" };
    const ref = await geocode(addr);
    const keys = [norm(ko.replace(/\s*\(.*?\)\s*/g, ""))].filter((k) => k.length >= 2);
    const near = ref && hitsFor(keys, "jeju").filter((p) => distM(p, ref) < 400).sort((a, b) => distM(a, ref) - distM(b, ref))[0];
    if (near) return { at: near, poi: near, how: near.id };
    return ref ? { at: ref, how: ref.how } : null;
  };
  // 모범음식점
  let jmo = [];
  try {
    const { text, file } = await downloadFile(JEJU_PK.jmo, /업소명/, "제주 모범음식점");
    report.jeju.jmo.file = file;
    jmo = csvObjects(text).map((r) => ({ ko: r["업소명"], addr: r["소재지(도로명)"] || r["소재지"] || "", g: r["구분"] })).filter((r) => r.ko && /^\s*제주/.test(r.addr));
    report.jeju.jmo.rows = jmo.length;
  } catch (e) {
    report.jeju.jmo.file = `실패: ${e.message}`;
    keep("jmo", e.message);
  }
  // 향토음식점 (지금 판 + 좌표 있는 2022년 판)
  let jhy = [], jhy22 = [];
  try {
    const { text, file } = await downloadFile(JEJU_PK.jhy, /업소명/, "제주 향토음식점");
    report.jeju.jhy.file = file;
    jhy = csvObjects(text).map((r) => ({ ko: r["업소명"], addr: r["소재지"] || "", menu: r["향토음식 주메뉴"] || "" })).filter((r) => r.ko);
    report.jeju.jhy.rows = jhy.length;
  } catch (e) {
    report.jeju.jhy.file = `실패: ${e.message}`;
    keep("jhy", e.message);
  }
  try {
    const { text } = await downloadFile(JEJU_PK.jhy22, /위도/, "제주 향토음식점 2022");
    jhy22 = csvObjects(text).map((r) => ({ ko: r["일반정보"] || r["업소명"] || "", addr: r["소재지 도로명주소"] || "", lat: Number(r["위도"]), lon: Number(r["경도"]) })).filter((r) => r.ko && Number.isFinite(r.lat) && inBox(r, JEJU));
  } catch (e) {
    console.error(`! 향토음식점 2022 좌표 파일 실패: ${e.message}`);
  }
  await prefetchAddrs([...jmo, ...jhy].map((r) => r.addr), "jeju");
  for (const [k, rows] of [["jhy", jhy], ["jmo", jmo]]) {
    const rep = report.jeju[k];
    for (const r of rows) {
      const ko = r.ko.replace(/\s+/g, " ").trim();
      const got = await locate(ko, r.addr, k === "jhy" ? jhy22 : []);
      if (!got) {
        rep.missing.push(`${ko} · ${r.addr}`);
        continue;
      }
      if (!inJeju(got.at)) {
        rep.outside++;
        continue;
      }
      rep.kept++;
      const cu = k === "jhy" ? (r.menu ? [r.menu.replace(/\s*[·,]\s*/g, "·"), JEJU_FOOD_EN.향토] : undefined) : r.g ? [r.g, JEJU_FOOD_EN[r.g] ?? romanize(r.g)] : undefined;
      add({ id: `lg-${slug(romanize(ko)) || slug(ko)}`, n: { ko, en: romanize(ko) }, lat: r6(got.at.lat), lon: r6(got.at.lon), cat: isCafe(ko, got.poi) ? "cafe" : "food", ...(cu ? { cu } : {}), ...(got.poi ? { osm: got.poi.id } : {}) }, k, got.how);
    }
  }

  // 같은 id가 겹치지 않게
  const ids = new Set();
  for (const it of items) {
    let id = it.id, i = 2;
    while (ids.has(id)) id = `${it.id}-${i++}`;
    ids.add((it.id = id));
  }
  const out = { updated: new Date().toISOString().slice(0, 10), ed: { heri: HERITAGE_EDITION, t100: TASTE_EDITION, d50: TASTE_EDITION, a50: ASIA50_EDITION }, items };
  await writeFile(OUT, JSON.stringify(out) + "\n");
  await writeFile(REPORT, JSON.stringify(report, null, 1) + "\n");
  if (!OFFLINE) await writeFile(CACHE_F, "{\n" + Object.entries(CACHE).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n}\n");
  console.log(`미래유산 ${report.heritage.kept}/${HERITAGE_FOOD.length}, 백년가게 ${report.h100.kept}/${rows.length}, 미식100 ${report.lists.t100.kept}, 디저트50 ${report.lists.d50.kept}, 아시아50 ${report.lists.a50.kept}, 비짓제주 ${report.jeju.vj.kept}/${report.jeju.vj.rows}, 제주 모범 ${report.jeju.jmo.kept}/${report.jeju.jmo.rows}, 제주 향토 ${report.jeju.jhy.kept}/${report.jeju.jhy.rows} → 핀 ${items.length}곳 (지역 안 ${items.filter((x) => areaOf(x)).length})`);
  console.log(JSON.stringify(report, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
