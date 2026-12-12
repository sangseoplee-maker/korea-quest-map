#!/usr/bin/env node
/**
 * 공연·전시·축제 정보 — 하루 한 번 수집해 public/events.json 으로 저장
 *
 *  1) 한국문화정보원 한눈에보는문화정보 (B553457/cultureinfo/area2): 도시(서울·부산)의 공연·전시(A), 행사·축제(B)
 *  2) 한국관광공사 TourAPI 축제(searchFestival2): 국문·영문·중문·일문 제목
 *  3) 서울시 문화행사 정보 (서울 열린데이터광장 culturalEventInfo) — SEOUL_KEY 가 있을 때
 *  4) 서울시가 발표한 대형 축제 일정 (src/data/featuredEvents.json, 예: 서울윈터페스티벌) — 항상
 *  5) 비짓부산 축제 (부산광역시 FestivalService, scripts/visitbusan.mjs) — 부산 지역이 있을 때. 활용신청 전이면 건너뜀
 * 서울 밖 도시의 행사에는 city(예: "busan")를 붙임 (앱은 지금 도시의 행사만 보여 줌).
 * 끝난 행사는 지우지 않고 60일 동안 남겨 앱에서 '지난 행사'로 보여 준다.
 *
 * 각 행사는 src/data/venues.json 의 공연장·미술관·박물관(이름 또는 250m 이내)과
 * src/data/areas.json 의 관광지역에 연결된다. 앱은 실시간 호출 없이 이 파일만 읽는다.
 *
 *   TOURAPI_KEY=<공공데이터포털 일반 인증키> node scripts/build-events.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodeEntities, lookup, translateMissing, translatorName } from "./translate.mjs";
import { fetchVisitBusan, pairLangs, plain, point } from "./visitbusan.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const CITIES = JSON.parse(await readFile(join(ROOT, "src", "data", "cities.json"), "utf8"));
// 지역이 하나라도 있는 도시만 (서울 먼저)
const USED = [...new Set(AREAS.map((a) => a.city || "seoul"))];
const tagCity = (e, id) => (id === "seoul" ? e : { ...e, city: id });
const VENUES = JSON.parse(await readFile(join(ROOT, "src", "data", "venues.json"), "utf8"));
const KEY = process.env.TOURAPI_KEY || "";
const SEOUL_KEY = process.env.SEOUL_KEY || "";
const FEATURED = JSON.parse(await readFile(join(ROOT, "src", "data", "featuredEvents.json"), "utf8")).events;
const KEEP_PAST_DAYS = 60;
const keyParam = KEY.includes("%") ? KEY : encodeURIComponent(KEY);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DETAIL_BUDGET = 250;

// 한국 시간 기준 날짜
const kst = (d = new Date()) => new Date(d.getTime() + 9 * 3600e3);
const ymd = (d) => kst(d).toISOString().slice(0, 10).replace(/-/g, "");
const iso = (s) => (s && s.length >= 8 ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : "");
const TODAY = ymd(new Date());
const UNTIL = ymd(new Date(Date.now() + 45 * 864e5));
const SINCE = ymd(new Date(Date.now() - 120 * 864e5));

const hide = (m) =>
  String(m)
    .replace(/serviceKey=[^&\s]+/g, "serviceKey=***")
    .replace(/openapi\.seoul\.go\.kr:8088\/[^/\s]+/g, "openapi.seoul.go.kr:8088/***")
    .slice(0, 220);

async function get(url) {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status} ${text.slice(0, 120)}`);
      return text;
    } catch (e) {
      last = e;
      await sleep(800 * (i + 1));
    }
  }
  throw last;
}

/** 간단한 XML 파서: <item> 목록을 객체 배열로 */
function xmlItems(xml) {
  const err = xml.match(/<(?:returnAuthMsg|errMsg|resultMsg)>([^<]*)</);
  const code = xml.match(/<resultCode>([^<]*)</)?.[1];
  if (code && !["00", "0000", "0"].includes(code)) throw new Error(`${code} ${err?.[1] || ""}`);
  if (/SERVICE_KEY|SERVICE ERROR|Unauthorized/i.test(xml) && !/<item>/.test(xml)) throw new Error(xml.slice(0, 200));
  const total = Number(xml.match(/<totalCount>(\d+)</)?.[1] || 0);
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const o = {};
    for (const f of m[1].matchAll(/<(\w+)>([\s\S]*?)<\/\1>/g)) {
      o[f[1]] = f[2].replace(/^<!\[CDATA\[|\]\]>$/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
    }
    return o;
  });
  return { items, total };
}

function distM(a, b) {
  return Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);
}

function areaOf(p) {
  return AREAS.find((a) => p.lat >= a.bbox[0] && p.lat <= a.bbox[2] && p.lon >= a.bbox[1] && p.lon <= a.bbox[3])?.id;
}

function venueOf(place, p) {
  const byName = VENUES.find((v) => v.keywords.some((k) => place && place.includes(k)));
  if (byName && (!p.lat || distM(byName, p) < 1500)) return byName.id;
  if (!p.lat) return undefined;
  let best, bd = 250;
  for (const v of VENUES) {
    const d = distM(v, p);
    if (d < bd) {
      bd = d;
      best = v.id;
    }
  }
  return best;
}

async function cultureEvents(report, cityId) {
  const city = CITIES[cityId];
  const out = [];
  for (const tp of ["A", "B"]) {
    let page = 1, total = 0, got = 0;
    try {
      do {
        const url = `https://apis.data.go.kr/B553457/cultureinfo/area2?serviceKey=${keyParam}&PageNo=${page}&numOfrows=100&sido=${encodeURIComponent(city.sido)}&from=${TODAY}&to=${UNTIL}&serviceTp=${tp}&sortStdr=1`;
        const { items, total: t } = xmlItems(await get(url));
        total = t;
        for (const it of items) {
          got++;
          const lat = Number(it.gpsY), lon = Number(it.gpsX);
          out.push(tagCity({
            id: `c${it.seq}`,
            seq: it.seq,
            src: "culture",
            type: tp === "A" ? "show" : "festival",
            t: { ko: decodeEntities(it.title) },
            s: iso(it.startDate),
            e: iso(it.endDate),
            place: decodeEntities(it.place || ""),
            realm: it.realmName || "",
            lat: lat || undefined,
            lon: lon || undefined,
            img: it.thumbnail ? it.thumbnail.replace(/^http:/, "https:") : undefined,
          }, cityId));
        }
        page++;
        await sleep(200);
      } while ((page - 1) * 100 < total && page <= 15);
      report[`culture-${cityId}-${tp}`] = `${got}/${total}`;
    } catch (e) {
      report[`culture-${cityId}-${tp}`] = `오류: ${hide(e.message)}`;
    }
  }
  return out;
}

const TOUR = { ko: "KorService2", en: "EngService2", zh: "ChsService2", ja: "JpnService2" };

async function tourFestivals(report, cityId) {
  const city = CITIES[cityId];
  const byLang = {};
  for (const [lang, svc] of Object.entries(TOUR)) {
    byLang[lang] = [];
    try {
      for (let page = 1; page <= 5; page++) {
        const url = `https://apis.data.go.kr/B551011/${svc}/searchFestival2?serviceKey=${keyParam}&MobileOS=ETC&MobileApp=KoreaQuestMap&_type=json&numOfRows=100&pageNo=${page}&arrange=A&eventStartDate=${SINCE}&lDongRegnCd=${city.ldong}`;
        const text = await get(url);
        if (text.trim().startsWith("<")) throw new Error(text.slice(0, 160));
        const j = JSON.parse(text);
        const it = j?.response?.body?.items?.item;
        const list = Array.isArray(it) ? it : it ? [it] : [];
        byLang[lang].push(...list);
        if (page * 100 >= Number(j?.response?.body?.totalCount || 0)) break;
        await sleep(200);
      }
      report[`tour-${cityId}-${lang}`] = byLang[lang].length;
    } catch (e) {
      report[`tour-${cityId}-${lang}`] = `오류: ${hide(e.message)}`;
    }
  }
  const okImg = (x) => (x.firstimage && /^Type[13]$/.test(String(x.cpyrhtDivCd || "")) ? x.firstimage.replace(/^http:/, "https:") : undefined);
  const events = byLang.ko
    .filter((x) => (x.eventenddate || "") >= TODAY)
    .map((x) => tagCity({
      id: `f${x.contentid}`,
      src: "tour",
      type: "festival",
      t: { ko: decodeEntities(x.title) },
      s: iso(x.eventstartdate),
      e: iso(x.eventenddate),
      place: x.addr1 || "",
      realm: "축제",
      lat: Number(x.mapy) || undefined,
      lon: Number(x.mapx) || undefined,
      img: okImg(x),
    }, cityId));
  // 같은 축제의 외국어 제목: 위치(300m)·시작일로 짝지음
  for (const lang of ["en", "zh", "ja"]) {
    for (const f of byLang[lang]) {
      const p = { lat: Number(f.mapy), lon: Number(f.mapx) };
      const m = events.find((e) => e.lat && !e.t[lang] && distM(e, p) < 300 && e.s === iso(f.eventstartdate));
      if (m) m.t[lang] = f.title;
    }
  }
  return events;
}

/**
 * 비짓부산 축제: 날짜가 '2025. 10. 3.(금) ~ 10. 5.(일)'처럼 글로만 있어서, 첫 날짜와 끝 날짜를 읽음.
 * 연도가 없거나 읽을 수 없는 것(예: '매년 10월')은 뺌. 사진은 쓰지 않음.
 */
export function vbDates(text) {
  const t = plain(text);
  const m = [...t.matchAll(/(?:(20\d\d)\s*[.\-년]\s*)?(\d{1,2})\s*[.\-월]\s*(\d{1,2})/g)];
  if (!m.length || !m[0][1]) return null;
  const y0 = Number(m[0][1]);
  const d = (x, y) => `${y}-${String(x[2]).padStart(2, "0")}-${String(x[3]).padStart(2, "0")}`;
  const s = d(m[0], y0);
  const last = m.length > 1 ? m[1] : m[0];
  let e = d(last, last[1] ? Number(last[1]) : y0);
  if (e < s) e = d(last, y0 + 1); // 12월 ~ 1월
  if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s) || !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(e)) return null;
  return { s, e };
}

async function busanFestivals(report) {
  const byLang = await fetchVisitBusan("festival", KEY, report);
  const out = [];
  for (const m of pairLangs(byLang)) {
    const k = m.ko;
    const when = vbDates(k.USAGE_DAY || k.USAGE_DAY_WEEK_AND_TIME || "");
    const title = plain(k.MAIN_TITLE || k.TITLE);
    if (!when || !title || when.e < iso(TODAY)) continue;
    const p = point(k);
    const t = { ko: title };
    for (const l of ["en", "zh", "ja"]) if (m[l] && plain(m[l].MAIN_TITLE || m[l].TITLE)) t[l] = plain(m[l].MAIN_TITLE || m[l].TITLE);
    const url = plain(k.HOMEPAGE_URL);
    out.push(tagCity({
      id: `fvb${String(k.UC_SEQ).replace(/\D/g, "")}`,
      src: "vb",
      type: "festival",
      t,
      s: when.s,
      e: when.e,
      place: plain(k.MAIN_PLACE || k.PLACE || k.ADDR1 || ""),
      realm: "축제",
      lat: p?.lat,
      lon: p?.lon,
      ...(/^https?:\/\/\S+$/.test(url) ? { url: url.replace(/^http:/, "https:") } : {}),
    }, "busan"));
  }
  report["festival-busan-kept"] = out.length;
  return out;
}

export async function localize(events, report = {}) {
  const need = [];
  for (const e of events) {
    for (const l of ["en", "zh", "ja"]) if (!e.t[l] && e.t.ko) need.push(e.t.ko);
    if (!e.venue && e.place) need.push(e.place);
  }
  report.translate = { engine: translatorName() || "없음(저장된 번역만)", ...(await translateMissing(need)) };
  for (const e of events) {
    for (const l of ["en", "zh", "ja"]) {
      const v = !e.t[l] && e.t.ko ? lookup(e.t.ko, l) : "";
      if (v) e.t[l] = v;
    }
    if (!e.venue && e.place) {
      const pl = {};
      for (const l of ["en", "zh", "ja"]) {
        const v = lookup(e.place, l);
        if (v && v !== e.place) pl[l] = v;
      }
      if (Object.keys(pl).length) e.pl = pl;
    }
  }
}

// 서울시 문화행사 정보 (서울 열린데이터광장) — 서울시가 주최·후원하는 축제·공연·전시
async function seoulEvents(report) {
  if (!SEOUL_KEY) {
    report.seoul = "SEOUL_KEY 없음 (건너뜀)";
    return [];
  }
  const out = [];
  try {
    for (let start = 1; start <= 4000; start += 1000) {
      const url = `http://openapi.seoul.go.kr:8088/${encodeURIComponent(SEOUL_KEY)}/json/culturalEventInfo/${start}/${start + 999}/`;
      const j = JSON.parse(await get(url));
      const rows = j?.culturalEventInfo?.row ?? [];
      for (const r of rows) {
        const s = String(r.STRTDATE || "").slice(0, 10);
        const e = String(r.END_DATE || "").slice(0, 10);
        if (!s || !e || e < iso(SINCE)) continue;
        let lat = Number(r.LAT), lon = Number(r.LOT);
        if (lat > 100 && lon < 90) [lat, lon] = [lon, lat]; // 위·경도가 바뀌어 오는 경우
        const realm = String(r.CODENAME || "");
        out.push({
          id: `s${String(r.TITLE || "").length}-${s}-${Math.round((lat || 0) * 1e4)}`,
          src: "seoul",
          type: /축제|행사/.test(realm) ? "festival" : "show",
          t: { ko: decodeEntities(r.TITLE || "") },
          s,
          e,
          place: decodeEntities(r.PLACE || ""),
          realm: realm.replace(/^[^-]*-/, "") || realm,
          lat: lat > 33 && lat < 39 ? lat : undefined,
          lon: lon > 124 && lon < 132 ? lon : undefined,
          img: r.MAIN_IMG ? String(r.MAIN_IMG).replace(/^http:/, "https:") : undefined,
          url: (r.ORG_LINK || r.HMPG_ADDR || "").replace(/^http:/, "https:") || undefined,
          price: r.USE_FEE ? String(r.USE_FEE).slice(0, 120) : undefined,
        });
      }
      const total = Number(j?.culturalEventInfo?.list_total_count || 0);
      if (start + 999 >= total) break;
      await sleep(200);
    }
    report.seoul = out.length;
  } catch (e) {
    report.seoul = `오류: ${hide(e.message)}`;
  }
  return out;
}

// 서울시 발표 대형 축제 (featuredEvents.json) — 출처와 상관없이 항상 넣음
function featuredEvents() {
  return FEATURED.map((f) => ({ src: "seoul", type: "festival", realm: "축제", ...f }));
}

async function main() {
  const report = {};
  const culture = [];
  const tour = [];
  if (KEY) {
    for (const id of USED) {
      culture.push(...(await cultureEvents(report, id)));
      tour.push(...(await tourFestivals(report, id)));
    }
  }
  // 비짓부산 축제 (활용신청 전이면 빈 목록)
  const vb = KEY && USED.includes("busan") ? await busanFestivals(report) : [];
  const seoul = await seoulEvents(report);
  const featured = featuredEvents();
  if (!KEY) report.tour = "TOURAPI_KEY 없음 (건너뜀)";

  // 같은 행사가 여러 출처에 있으면: 서울시 발표 > TourAPI(다국어) > 비짓부산 > 서울시 문화행사 > 문화포털
  const all = [...featured];
  const same = (a, b) => a.s === b.s && a.lat && b.lat && distM(a, b) < 400;
  for (const list of [tour, vb, seoul, culture]) {
    for (const c of list) {
      const dup = all.some((t) => same(t, c) || (t.t.ko && c.t.ko && t.t.ko.replace(/\s/g, "") === c.t.ko.replace(/\s/g, "")));
      if (!dup) all.push(c);
    }
  }
  for (const e of all) {
    // 공연장 목록은 서울 곳이라, 다른 도시 행사는 좌표가 가까울 때만 연결 (이름만으로 잇지 않음)
    e.venue = e.city && !e.lat ? undefined : venueOf(e.place, e);
    if (e.lat) e.area = areaOf(e);
  }
  // 상세(예매 링크·가격): 공연장 또는 관광지역에 걸린 행사부터
  let budget = DETAIL_BUDGET;
  for (const e of all.filter((x) => x.src === "culture" && (x.venue || x.area))) {
    if (budget-- <= 0) break;
    try {
      const { items } = xmlItems(await get(`https://apis.data.go.kr/B553457/cultureinfo/detail2?serviceKey=${keyParam}&seq=${e.seq}`));
      const d = items[0] || {};
      if (d.url) e.url = d.url.replace(/^http:/, "https:");
      if (d.price) e.price = d.price.slice(0, 120);
      if (!e.img && d.imgUrl) e.img = d.imgUrl.replace(/^http:/, "https:");
    } catch {
      /* 상세 실패는 무시 */
    }
    await sleep(120);
  }
  for (const e of all) delete e.seq;
  // 끝난 행사도 KEEP_PAST_DAYS 동안 남김 (앱에서 '지난 행사'). 지난 파일에만 있는 것도 이어 붙임
  const pastFrom = new Date(Date.parse(iso(TODAY)) - KEEP_PAST_DAYS * 864e5).toISOString().slice(0, 10);
  try {
    const prev = JSON.parse(await readFile(join(ROOT, "public", "events.json"), "utf8")).events ?? [];
    let kept = 0;
    for (const p of prev) {
      if (p.e >= pastFrom && p.e < iso(TODAY) && !all.some((x) => x.id === p.id)) {
        all.push(p);
        kept++;
      }
    }
    report.keptPast = kept;
  } catch {
    /* 처음 */
  }
  const order = (a, b) => Number(a.e < iso(TODAY)) - Number(b.e < iso(TODAY)) || Number(!!b.venue) - Number(!!a.venue) || a.s.localeCompare(b.s);
  const kept = all.filter((e) => e.e >= pastFrom && e.s <= iso(UNTIL)).sort(order);
  // 도시마다 따로 자름 (서울 1100, 다른 도시 500) — 부산 행사가 서울 행사를 밀어내지 않게
  const events = USED.flatMap((id) => kept.filter((e) => (e.city || "seoul") === id).slice(0, id === "seoul" ? 1100 : 500)).sort(order);

  // 제목·장소를 영어·중국어·일본어로 (저장된 번역 + 새 문장은 번역기). 공연장으로 연결된 곳은 앱이 공연장 이름을 씀
  await localize(events, report);

  report.events = events.length;
  report.withVenue = events.filter((e) => e.venue).length;
  report.inArea = events.filter((e) => e.area).length;
  console.log(JSON.stringify(report, null, 1));
  await writeFile(join(ROOT, "scripts", "events-report.json"), JSON.stringify({ at: new Date().toISOString(), report }, null, 1));
  if (!events.length) {
    console.warn("받은 행사가 없어 기존 파일을 유지합니다.");
    return;
  }
  await writeFile(join(ROOT, "public", "events.json"), JSON.stringify({ v: 1, updated: iso(TODAY), events }));
}

// --localize-only: 기존 public/events.json 에 번역만 다시 입힘 (수집 없이)
if (process.argv.includes("--localize-only")) {
  const path = join(ROOT, "public", "events.json");
  const data = JSON.parse(await readFile(path, "utf8"));
  for (const e of data.events) {
    for (const k of Object.keys(e.t)) e.t[k] = decodeEntities(e.t[k]);
    e.place = decodeEntities(e.place);
  }
  const report = {};
  await localize(data.events, report);
  console.log(JSON.stringify(report.translate));
  await writeFile(path, JSON.stringify(data));
} else {
  main().catch((e) => {
    console.error(hide(e.message));
    process.exit(1);
  });
}
