#!/usr/bin/env node
/**
 * 관광공사 공식 여행코스 (TourAPI 여행코스, 콘텐츠 타입 25) — '대한민국 구석구석'에 나오는 코스와 같은 데이터
 *
 * 서울 코스 목록을 받고, 코스마다 들르는 곳(detailInfo2)·거리·소요시간(detailIntro2)을 받아
 * 우리 지도 지역 안에 2곳 이상 들어오는 코스만 public/courses.json 으로 저장한다.
 * 들르는 곳 좌표는 public/places 에서 찾고, 없으면 공통정보(detailCommon2)로 받음.
 * 하루 한도가 있어 한 번에 COURSE_BUDGET 번까지만 부르고, 받은 코스는 다시 받지 않음 (60일마다 갱신).
 *
 *   TOURAPI_KEY=<인증키> node scripts/build-courses.mjs
 */
import { readFile, writeFile, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lookup, translateMissing } from "./translate.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "courses.json");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
const KEY = process.env.TOURAPI_KEY || "";
const keyParam = KEY.includes("%") ? KEY : encodeURIComponent(KEY);
const BUDGET = Number(process.env.COURSE_BUDGET || 150);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const redact = (s) => String(s).replace(/serviceKey=[^&\s]+/g, "serviceKey=***");

let calls = 0;
class Quota extends Error {}
async function call(op, params) {
  if (calls >= BUDGET) throw new Quota("이번 실행 한도");
  calls++;
  const qs = Object.entries({ MobileOS: "ETC", MobileApp: "KoreaQuestMap", _type: "json", ...params }).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
  // 첫 연결이 10초를 넘겨 끊기는 일이 잦아 세 번까지 다시 시도 (한 번 실패로 코스 전체를 못 받던 것)
  let res, text;
  for (let n = 0; ; n++) {
    try {
      res = await fetch(`https://apis.data.go.kr/B551011/KorService2/${op}?serviceKey=${keyParam}&${qs}`, { signal: AbortSignal.timeout(30000) });
      text = await res.text();
      break;
    } catch (e) {
      if (n >= 3) throw new Error(`${op} ${e.message} ${e.cause?.code ?? ""}`);
      await sleep(1500 * (n + 1));
    }
  }
  if (/LIMITED_NUMBER_OF_SERVICE_REQUESTS/.test(text) || res.status === 429) throw new Quota("하루 한도 도달");
  if (!res.ok || text.trim().startsWith("<")) throw new Error(`${op} ${res.status} ${text.slice(0, 120)}`);
  const j = JSON.parse(text);
  const code = j?.response?.header?.resultCode;
  if (code && code !== "0000" && code !== "00") throw new Error(`${op} ${code} ${j.response.header.resultMsg}`);
  const it = j?.response?.body?.items?.item;
  await sleep(120);
  return { list: Array.isArray(it) ? it : it ? [it] : [], total: Number(j?.response?.body?.totalCount || 0) };
}

const clean = (h) =>
  String(h || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .trim();
const inBox = (p, [s, w, n, e]) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e;

async function main() {
  if (!KEY) {
    console.log("TOURAPI_KEY가 없어 여행코스 수집을 건너뜁니다.");
    return;
  }
  let prev = { courses: [], skipped: {} };
  try {
    prev = JSON.parse(await readFile(OUT, "utf8"));
  } catch {
    /* 처음 */
  }
  const known = new Map(prev.courses.map((c) => [c.cid, c]));
  const skipped = prev.skipped ?? {}; // 지역 밖이라 버린 코스 (다시 받지 않게)

  // 우리 지도에 있는 장소 좌표 (들르는 곳 좌표 찾기)
  const coords = new Map();
  for (const f of (await readdir(join(ROOT, "public", "places"))).filter((f) => f.endsWith(".json"))) {
    for (const p of JSON.parse(await readFile(join(ROOT, "public", "places", f), "utf8")).places ?? []) {
      const m = /^t(\d+)$/.exec(p.id);
      if (m) coords.set(m[1], { lat: p.lat, lon: p.lon });
    }
  }

  const report = { at: new Date().toISOString(), listed: 0, fetched: 0, kept: 0, stopped: "" };
  const now = Date.now();
  try {
    // 1) 서울 여행코스 목록 — 코스는 법정동 코드가 비어 있는 경우가 많아 여러 방법으로 받음
    const list = [];
    const seen = new Set();
    const ways = [
      { op: "areaBasedList2", p: { lDongRegnCd: 11 } },
      { op: "areaBasedList2", p: { areaCode: 1 } },
      { op: "locationBasedList2", p: { mapX: 126.978, mapY: 37.5665, radius: 20000 } },
      // 부산
      { op: "areaBasedList2", p: { lDongRegnCd: 26 } },
      { op: "areaBasedList2", p: { areaCode: 6 } },
      { op: "locationBasedList2", p: { mapX: 129.075, mapY: 35.165, radius: 20000 } },
      // 강원 동해안 (고성·속초·양양·강릉)
      { op: "areaBasedList2", p: { lDongRegnCd: 51 } },
      { op: "areaBasedList2", p: { areaCode: 32 } },
      { op: "locationBasedList2", p: { mapX: 128.59, mapY: 38.2, radius: 20000 } },
      { op: "locationBasedList2", p: { mapX: 128.9, mapY: 37.77, radius: 20000 } },
      // 제주 (제주시·서귀포시)
      { op: "areaBasedList2", p: { lDongRegnCd: 50 } },
      { op: "areaBasedList2", p: { areaCode: 39 } },
      { op: "locationBasedList2", p: { mapX: 126.5, mapY: 33.46, radius: 20000 } },
      { op: "locationBasedList2", p: { mapX: 126.48, mapY: 33.25, radius: 20000 } },
      { op: "locationBasedList2", p: { mapX: 126.85, mapY: 33.45, radius: 20000 } },
      { op: "locationBasedList2", p: { mapX: 126.25, mapY: 33.33, radius: 20000 } },
    ];
    report.ways = {};
    for (const w of ways) {
      let got = 0;
      for (let page = 1; page <= 5; page++) {
        const r = await call(w.op, { ...w.p, contentTypeId: 25, numOfRows: 100, pageNo: page, arrange: "C" });
        for (const c of r.list) {
          if (seen.has(String(c.contentid))) continue;
          seen.add(String(c.contentid));
          list.push(c);
          got++;
        }
        if (page * 100 >= r.total) break;
      }
      report.ways[`${w.op} ${Object.keys(w.p)[0]}`] = got;
    }
    report.listed = list.length;
    // 2) 새 코스(또는 60일 지난 코스)만 상세
    const todo = list.filter((c) => {
      const k = known.get(String(c.contentid));
      if (skipped[c.contentid] && now - Date.parse(skipped[c.contentid]) < 60 * 864e5) return false;
      return !k || now - Date.parse(k.at) > 60 * 864e5;
    });
    for (const c of todo) {
      const cid = String(c.contentid);
      const { list: subs } = await call("detailInfo2", { contentId: cid, contentTypeId: 25, numOfRows: 50, pageNo: 1 });
      const stops = [];
      for (const s of subs.sort((a, b) => Number(a.subnum) - Number(b.subnum))) {
        const sid = String(s.subcontentid || "");
        let pos = sid ? coords.get(sid) : undefined;
        if (!pos && sid) {
          const { list: d } = await call("detailCommon2", { contentId: sid });
          const it = d[0];
          if (it?.mapy && it?.mapx) pos = { lat: Number(it.mapy), lon: Number(it.mapx) };
          if (pos) coords.set(sid, pos);
        }
        if (!pos) continue;
        stops.push({ id: sid ? `t${sid}` : `s${cid}-${s.subnum}`, n: clean(s.subname), lat: +pos.lat.toFixed(6), lon: +pos.lon.toFixed(6), o: clean(s.subdetailoverview).slice(0, 400) });
      }
      // 들르는 곳이 가장 많이 들어가는 지역, 그 지역 안의 곳만 (2곳 이상일 때)
      let best = null;
      for (const a of AREAS) {
        const inside = stops.filter((p) => inBox(p, a.bbox));
        if (inside.length >= 2 && (!best || inside.length > best.stops.length)) best = { area: a.id, stops: inside };
      }
      report.fetched++;
      if (!best) {
        skipped[cid] = new Date().toISOString().slice(0, 10);
        known.delete(cid);
        continue;
      }
      let intro = {};
      try {
        intro = (await call("detailIntro2", { contentId: cid, contentTypeId: 25 })).list[0] ?? {};
      } catch (e) {
        if (e instanceof Quota) throw e;
      }
      known.set(cid, {
        cid,
        area: best.area,
        n: { ko: clean(c.title) },
        img: c.firstimage && /^Type[13]$/.test(String(c.cpyrhtDivCd || "")) ? c.firstimage.replace(/^http:/, "https:") : undefined,
        dist: clean(intro.distance) || undefined,
        time: clean(intro.taketime) || undefined,
        stops: best.stops,
        at: new Date().toISOString().slice(0, 10),
      });
    }
  } catch (e) {
    report.stopped = e instanceof Quota ? e.message : redact(e.message).slice(0, 200);
  }

  // 코스·들르는 곳 이름 번역 (키가 있으면 새 문장만, 없으면 저장된 번역만)
  const courses = [...known.values()];
  report.translate = await translateMissing([...courses.map((c) => c.n.ko), ...courses.flatMap((c) => c.stops.map((s) => s.n))]);
  for (const c of courses) {
    for (const l of ["en", "zh", "ja"]) {
      const v = lookup(c.n.ko, l);
      if (v) c.n[l] = v;
    }
    for (const s of c.stops) {
      const t = {};
      for (const l of ["en", "zh", "ja"]) {
        const v = lookup(s.n, l);
        if (v && v !== s.n) t[l] = v;
      }
      if (Object.keys(t).length) s.t = t;
    }
  }
  report.kept = courses.length;
  report.calls = calls;
  console.log(JSON.stringify(report));
  await writeFile(OUT, JSON.stringify({ v: 1, updated: new Date().toISOString().slice(0, 10), courses, skipped }));
  await writeFile(join(ROOT, "scripts", "courses-report.json"), JSON.stringify(report, null, 1));
}

main().catch((e) => {
  console.error(redact(e.stack || e));
  process.exit(1);
});
