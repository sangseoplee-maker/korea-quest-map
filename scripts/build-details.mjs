#!/usr/bin/env node
/**
 * 장소 상세 설명 수집기 — 한국관광공사 TourAPI 공통정보(detailCommon2)
 *
 * public/places/*.json 의 장소마다 개요(overview)와 홈페이지를 언어별로 받아
 * public/details/<장소 id>.json 으로 저장한다. 앱은 장소를 열 때 이 파일 하나만 읽는다.
 *
 *   TOURAPI_KEY=<공공데이터포털 인증키> node scripts/build-details.mjs
 *   DETAIL_BUDGET=700   # 하루에 서비스(언어)마다 부를 최대 횟수 (개발계정 하루 한도 안에서)
 *
 * 하루 한도가 있어서 매일 조금씩 채운다: 역사·문화 → 자연 → 놀거리 → 쇼핑 → 음식 순서,
 * 이미 받은 장소는 건너뛰고, 오래된 것부터 날마다 조금씩 다시 받아 30일 안에 한 바퀴를 돈다(이용 시간·요금이 바뀌므로).
 * 다시 받는 동안에도 예전 내용은 그대로 두고, 새로 받은 것만 바꿔 넣는다.
 * 남은 국문 한도로는 소개정보(detailIntro2: 이용 시간·쉬는 날·요금·주차·대표 메뉴)도 받아 `i`에 넣는다
 * (강원 동해안 지역 먼저). 장소 파일의 ct(콘텐츠 종류)가 있어야 부를 수 있음.
 * 관광정보 출처: 한국관광공사 TourAPI (공공누리 제1유형).
 */
import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PLACES = join(ROOT, "public", "places");
const OUT = join(ROOT, "public", "details");
const BASE = "https://apis.data.go.kr/B551011";
const SVC = { ko: "KorService", en: "EngService", zh: "ChsService", ja: "JpnService" };
const BUDGET = Number(process.env.DETAIL_BUDGET || 700);
const MAX_AGE_DAYS = 30; // 이보다 오래되면 무조건 다시
const ROUND = 50; // 한 번에 전체의 1/50씩 (하루 2번 × 30일 = 60번이라 30일 안에 한 바퀴)
const REST_DAYS = 7; // 받은 지 이만큼은 그대로 둠
const ORDER = { culture: 0, nature: 1, fun: 2, view: 2, shop: 3, food: 4 };

const KEY = process.env.TOURAPI_KEY || "";
const keyParam = KEY.includes("%") ? KEY : encodeURIComponent(KEY);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const redact = (s) => String(s).replace(/serviceKey=[^&\s]+/g, "serviceKey=***");

/** 개요 HTML → 줄바꿈 있는 글 */
function clean(html) {
  if (!html) return "";
  let t = String(html)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .trim();
  if (t.length > 3000) t = t.slice(0, 3000).replace(/[^.。!?！？\n]*$/, "").trim() + " …";
  return t;
}

/** 홈페이지 칸에서 첫 http(s) 주소만 */
function homepage(h) {
  const m = String(h || "").match(/https?:\/\/[^\s"'<>]+/i);
  if (m) return m[0].replace(/[).,]+$/, "");
  const w = String(h || "").match(/\bwww\.[^\s"'<>]+/i);
  return w ? `https://${w[0].replace(/[).,]+$/, "")}` : "";
}

class Quota extends Error {}

async function getOne(lang, cid) {
  const base = `MobileOS=ETC&MobileApp=KoreaQuestMap&_type=json&contentId=${cid}`;
  const tries = [
    `${BASE}/${SVC[lang]}2/detailCommon2?serviceKey=${keyParam}&${base}`,
    `${BASE}/${SVC[lang]}2/detailCommon2?serviceKey=${keyParam}&${base}&defaultYN=Y&overviewYN=Y`,
    `${BASE}/${SVC[lang]}1/detailCommon1?serviceKey=${keyParam}&${base}&defaultYN=Y&overviewYN=Y`,
  ];
  let last;
  for (const url of tries) {
    try {
      const res = await fetch(url, { headers: { accept: "application/json" } });
      const text = await res.text();
      if (/LIMITED_NUMBER_OF_SERVICE_REQUESTS|"resultCode"\s*:\s*"22"|<returnReasonCode>22</.test(text) || res.status === 429) throw new Quota(`${lang} 하루 한도 도달`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (text.trim().startsWith("<")) throw new Error(`XML ${text.slice(0, 120).replace(/\s+/g, " ")}`);
      const json = JSON.parse(text);
      const code = json?.response?.header?.resultCode;
      if (code && code !== "0000" && code !== "00") throw new Error(`${code} ${json.response.header.resultMsg}`);
      const it = json?.response?.body?.items?.item;
      const item = Array.isArray(it) ? it[0] : it;
      if (!item) return { o: "", h: "" };
      return { o: clean(item.overview), h: homepage(item.homepage) };
    } catch (e) {
      if (e instanceof Quota) throw e;
      last = e;
    }
  }
  throw last;
}

/** 소개정보: 종류별 칸 이름 → { t: 이용·영업 시간, r: 쉬는 날, f: 요금, p: 주차, m: 대표 메뉴 } */
const INTRO = {
  12: { t: "usetime", r: "restdate", p: "parking" },
  14: { t: "usetimeculture", r: "restdateculture", f: "usefee", p: "parkingculture" },
  15: { t: "playtime", f: "usetimefestival" },
  28: { t: "usetimeleports", r: "restdateleports", f: "usefeeleports", p: "parkingleports" },
  38: { t: "opentime", r: "restdateshopping", p: "parkingshopping" },
  39: { t: "opentimefood", r: "restdatefood", p: "parkingfood", m: "firstmenu" },
};
const short = (v) => {
  const t = clean(v).replace(/\n+/g, " / ").trim();
  return !t || /^(없음|-|x|해당\s?없음|null)$/i.test(t) ? "" : t.length > 160 ? t.slice(0, 157) + "…" : t;
};
async function getIntro(cid, ct) {
  const url = `${BASE}/KorService2/detailIntro2?serviceKey=${keyParam}&MobileOS=ETC&MobileApp=KoreaQuestMap&_type=json&contentId=${cid}&contentTypeId=${ct}`;
  // 첫 연결이 자주 끊겨 세 번까지 다시 시도
  let res, text;
  for (let n = 0; ; n++) {
    try {
      res = await fetch(url, { headers: { accept: "application/json" } });
      text = await res.text();
      break;
    } catch (e) {
      if (n >= 3) throw e;
      await sleep(1500 * (n + 1));
    }
  }
  if (/LIMITED_NUMBER_OF_SERVICE_REQUESTS|"resultCode"\s*:\s*"22"|<returnReasonCode>22</.test(text) || res.status === 429) throw new Quota("ko 하루 한도 도달");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (text.trim().startsWith("<")) throw new Error(`XML ${text.slice(0, 120).replace(/\s+/g, " ")}`);
  const it = JSON.parse(text)?.response?.body?.items?.item;
  const item = Array.isArray(it) ? it[0] : it;
  if (!item) return null; // 답이 비어 있으면 예전 내용을 지우지 않음
  const out = {};
  for (const [k, f] of Object.entries(INTRO[ct] ?? {})) {
    const v = short(item?.[f]);
    if (v) out[k] = v;
  }
  return out;
}

async function main() {
  if (!KEY) {
    console.log("TOURAPI_KEY가 없어 상세 설명 수집을 건너뜁니다.");
    return;
  }
  await mkdir(OUT, { recursive: true });
  const files = (await readdir(PLACES)).filter((f) => f.endsWith(".json"));
  const areas = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));
  const gangwon = new Set(areas.filter((a) => a.city === "gangwon" || a.city === "jeju").map((a) => a.id)); // 강원·제주: 소개정보 먼저 (새로 넣은 지역)
  const all = [];
  for (const f of files) {
    const data = JSON.parse(await readFile(join(PLACES, f), "utf8"));
    for (const p of data.places ?? []) all.push({ ...p, gw: gangwon.has(f.replace(/\.json$/, "")) });
  }
  // 우선순위: 종류 → 외국어 이름 수 → 사진
  const score = (p) => (ORDER[p.c] ?? 5) * 100 - Object.keys(p.n || {}).length * 10 - (p.img ? 5 : 0);
  all.sort((a, b) => score(a) - score(b));

  const now = Date.now();
  const jobs = { ko: [], en: [], zh: [], ja: [] };
  const existing = new Map();
  const again = []; // 다시 받을 때가 된 곳 [장소, 받은 날]
  for (const p of all) {
    if (existing.has(p.id)) continue; // 두 지역에 걸친 곳은 한 번만
    const path = join(OUT, `${p.id}.json`);
    let d = null;
    if (existsSync(path)) {
      try {
        d = JSON.parse(await readFile(path, "utf8"));
      } catch {
        d = null;
      }
    }
    existing.set(p.id, d ? { ...d, o: d.o ?? {} } : { o: {}, at: null, done: [] });
    if (d) again.push([p.id, Date.parse(d.at) || 0]);
  }
  // 오래된 것부터 전체의 1/ROUND + 30일이 넘은 것은 모두: 받은 표시만 지우고 내용은 둠
  again.sort((a, b) => a[1] - b[1]);
  const share = Math.ceil(again.length / ROUND);
  const renew = new Set(again.filter(([, at], i) => now - at > MAX_AGE_DAYS * 864e5 || (i < share && now - at > REST_DAYS * 864e5)).map(([id]) => id));
  for (const id of renew) Object.assign(existing.get(id), { done: [], at: null });
  const seen = new Set();
  for (const p of [...all.filter((p) => !renew.has(p.id)), ...all.filter((p) => renew.has(p.id))]) {
    if (seen.has(p.id)) continue; // 처음 받는 곳 먼저, 다시 받는 곳은 그다음
    seen.add(p.id);
    const done = new Set(existing.get(p.id).done || []);
    const ko = /^t(\d+)$/.exec(p.id)?.[1];
    if (ko && !done.has("ko")) jobs.ko.push([p.id, ko]);
    for (const l of ["en", "zh", "ja"]) if (p.f?.[l] && !done.has(l)) jobs[l].push([p.id, p.f[l]]);
  }
  console.log(`  · 다시 받을 곳 ${renew.size}곳 (받아 둔 ${again.length}곳 가운데)`);

  const report = { at: new Date().toISOString(), budget: BUDGET, places: seen.size, renew: renew.size, langs: {} };
  const touched = new Set();
  await Promise.all(
    Object.keys(jobs).map(async (lang) => {
      const list = jobs[lang].slice(0, BUDGET);
      const r = (report.langs[lang] = { waiting: jobs[lang].length, called: 0, withText: 0, errors: 0, stopped: "" });
      for (const [id, cid] of list) {
        try {
          const { o, h } = await getOne(lang, cid);
          r.called++;
          const d = existing.get(id);
          if (o) {
            d.o[lang] = o;
            r.withText++;
          }
          if (h && (!d.h || lang === "ko")) d.h = h;
          d.done = [...new Set([...(d.done || []), lang])];
          touched.add(id);
        } catch (e) {
          if (e instanceof Quota) {
            r.stopped = e.message;
            break;
          }
          r.errors++;
          if (r.errors <= 3) console.warn(`  ! ${lang} ${id}: ${redact(e.message)}`);
          if (r.errors >= 25 && r.withText === 0) {
            r.stopped = `오류가 계속돼 멈춤: ${redact(e.message).slice(0, 160)}`;
            break;
          }
        }
        await sleep(120);
      }
      console.log(`  · ${lang}: ${r.called}/${r.waiting} 호출, 설명 ${r.withText}곳${r.stopped ? ` (${r.stopped})` : ""}`);
    }),
  );

  // 소개정보: 국문 한도에서 남은 만큼 (강원 동해안·제주 먼저, 그다음 우선순위 순서)
  const left = report.langs.ko.stopped ? 0 : Math.max(0, BUDGET - report.langs.ko.called);
  const once = new Set();
  const introJobs = all
    .filter((p) => !once.has(p.id) && once.add(p.id) && /^t\d+$/.test(p.id) && INTRO[p.ct] && !(existing.get(p.id)?.done || []).includes("i"))
    .sort((a, b) => Number(renew.has(a.id)) - Number(renew.has(b.id)) || Number(b.gw) - Number(a.gw));
  const ri = (report.intro = { waiting: introJobs.length, called: 0, withInfo: 0, errors: 0, stopped: "" });
  for (const p of introJobs.slice(0, left)) {
    try {
      const i = await getIntro(p.id.slice(1), p.ct);
      ri.called++;
      const d = existing.get(p.id);
      if (i && Object.keys(i).length) {
        d.i = i;
        ri.withInfo++;
      } else if (i) delete d.i;
      d.done = [...new Set([...(d.done || []), "i"])];
      touched.add(p.id);
    } catch (e) {
      if (e instanceof Quota) {
        ri.stopped = e.message;
        break;
      }
      ri.errors++;
      if (ri.errors <= 3) console.warn(`  ! intro ${p.id}: ${redact(e.message)}`);
      if (ri.errors >= 25 && ri.withInfo === 0) {
        ri.stopped = `오류가 계속돼 멈춤: ${redact(e.message).slice(0, 160)}`;
        break;
      }
    }
    await sleep(120);
  }
  console.log(`  · 소개정보: ${ri.called}/${ri.waiting} 호출, 정보 ${ri.withInfo}곳${ri.stopped ? ` (${ri.stopped})` : ""}`);

  const stamp = new Date().toISOString().slice(0, 10);
  for (const id of touched) {
    const d = existing.get(id);
    d.at ??= stamp;
    await writeFile(join(OUT, `${id}.json`), JSON.stringify({ o: d.o, ...(d.h ? { h: d.h } : {}), ...(d.i ? { i: d.i } : {}), done: d.done, at: d.at }));
  }
  report.written = touched.size;
  await writeFile(join(ROOT, "scripts", "details-report.json"), JSON.stringify(report, null, 1));
  console.log(`상세 설명 ${touched.size}곳 저장`);
}

main().catch((e) => {
  console.error(redact(e.stack || e));
  process.exit(1);
});
