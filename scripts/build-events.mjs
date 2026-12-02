#!/usr/bin/env node
/**
 * 공연·전시·축제 정보 — 하루 한 번 수집해 public/events.json 으로 저장
 *
 *  1) 한국문화정보원 한눈에보는문화정보 (B553457/cultureinfo/area2): 서울의 공연·전시(A), 행사·축제(B)
 *  2) 한국관광공사 TourAPI 축제(searchFestival2): 국문·영문·중문·일문 제목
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

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const VENUES = JSON.parse(await readFile(join(ROOT, "src", "data", "venues.json"), "utf8"));
const KEY = process.env.TOURAPI_KEY || "";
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

const hide = (m) => String(m).replace(/serviceKey=[^&\s]+/g, "serviceKey=***").slice(0, 220);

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

async function cultureEvents(report) {
  const out = [];
  for (const tp of ["A", "B"]) {
    let page = 1, total = 0, got = 0;
    try {
      do {
        const url = `https://apis.data.go.kr/B553457/cultureinfo/area2?serviceKey=${keyParam}&PageNo=${page}&numOfrows=100&sido=${encodeURIComponent("서울")}&from=${TODAY}&to=${UNTIL}&serviceTp=${tp}&sortStdr=1`;
        const { items, total: t } = xmlItems(await get(url));
        total = t;
        for (const it of items) {
          got++;
          const lat = Number(it.gpsY), lon = Number(it.gpsX);
          out.push({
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
          });
        }
        page++;
        await sleep(200);
      } while ((page - 1) * 100 < total && page <= 15);
      report[`culture-${tp}`] = `${got}/${total}`;
    } catch (e) {
      report[`culture-${tp}`] = `오류: ${hide(e.message)}`;
    }
  }
  return out;
}

const TOUR = { ko: "KorService2", en: "EngService2", zh: "ChsService2", ja: "JpnService2" };

async function tourFestivals(report) {
  const byLang = {};
  for (const [lang, svc] of Object.entries(TOUR)) {
    byLang[lang] = [];
    try {
      for (let page = 1; page <= 5; page++) {
        const url = `https://apis.data.go.kr/B551011/${svc}/searchFestival2?serviceKey=${keyParam}&MobileOS=ETC&MobileApp=KoreaQuestMap&_type=json&numOfRows=100&pageNo=${page}&arrange=A&eventStartDate=${SINCE}&lDongRegnCd=11`;
        const text = await get(url);
        if (text.trim().startsWith("<")) throw new Error(text.slice(0, 160));
        const j = JSON.parse(text);
        const it = j?.response?.body?.items?.item;
        const list = Array.isArray(it) ? it : it ? [it] : [];
        byLang[lang].push(...list);
        if (page * 100 >= Number(j?.response?.body?.totalCount || 0)) break;
        await sleep(200);
      }
      report[`tour-${lang}`] = byLang[lang].length;
    } catch (e) {
      report[`tour-${lang}`] = `오류: ${hide(e.message)}`;
    }
  }
  const okImg = (x) => (x.firstimage && /^Type[13]$/.test(String(x.cpyrhtDivCd || "")) ? x.firstimage.replace(/^http:/, "https:") : undefined);
  const events = byLang.ko
    .filter((x) => (x.eventenddate || "") >= TODAY)
    .map((x) => ({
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
    }));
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

async function main() {
  if (!KEY) {
    console.log("TOURAPI_KEY가 없어 공연·축제 수집을 건너뜁니다.");
    return;
  }
  const report = {};
  const culture = await cultureEvents(report);
  const tour = await tourFestivals(report);

  // 같은 행사가 두 출처에 다 있으면 TourAPI(다국어) 쪽을 남김
  const all = [...tour];
  for (const c of culture) {
    const dup = tour.some((t) => t.s === c.s && c.lat && t.lat && distM(c, t) < 400);
    if (!dup) all.push(c);
  }
  for (const e of all) {
    e.venue = venueOf(e.place, e);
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
  const events = all
    .filter((e) => e.e >= iso(TODAY) && e.s <= iso(UNTIL))
    .sort((a, b) => Number(!!b.venue) - Number(!!a.venue) || a.s.localeCompare(b.s))
    .slice(0, 900);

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
