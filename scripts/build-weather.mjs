#!/usr/bin/env node
/**
 * 서울·부산·강원 동해안 날씨·미세먼지 예보 — 하루 한 번 받아 public/weather.json 으로 저장
 *  - 기상청 단기예보 (VilageFcstInfoService_2.0/getVilageFcst): 하늘상태(SKY)·강수형태(PTY)·기온(TMP), 서울 중구 격자 60,127
 *  - 에어코리아 대기질 예보통보 (ArpltnInforInqireSvc/getMinuDustFrcstDspth): PM10·PM2.5 서울 등급
 * 앱은 지금 시각에 맞는 시간대 값을 골라 하늘·비·눈·연무 효과에 쓴다.
 *
 *   TOURAPI_KEY=<공공데이터포털 일반 인증키> node scripts/build-weather.mjs
 */
import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const KEY = process.env.TOURAPI_KEY || "";
const keyParam = KEY.includes("%") ? KEY : encodeURIComponent(KEY);
const hide = (m) => String(m).replace(/serviceKey=[^&\s]+/g, "serviceKey=***").slice(0, 220);
const kst = new Date(Date.now() + 9 * 3600e3);
const ymd = kst.toISOString().slice(0, 10).replace(/-/g, "");
const ymdDash = kst.toISOString().slice(0, 10);
const GRADE = { 좋음: 0, 보통: 1, 나쁨: 2, 매우나쁨: 3 };

async function getJson(url) {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status} ${text.slice(0, 120)}`);
      if (text.trim().startsWith("<")) throw new Error(text.slice(0, 200).replace(/\s+/g, " "));
      return JSON.parse(text);
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
    }
  }
  throw last;
}

async function forecast(report, nx = 60, ny = 127, tag = "kma") {
  // 02시 발표분: 오늘 03시 ~ 모레까지 1시간 단위
  const base = kst.getUTCHours() >= 3 ? "0200" : null;
  let baseDate = ymd;
  if (!base) baseDate = new Date(kst.getTime() - 864e5).toISOString().slice(0, 10).replace(/-/g, "");
  const url = `https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst?serviceKey=${keyParam}&pageNo=1&numOfRows=1000&dataType=JSON&base_date=${baseDate}&base_time=${base || "2300"}&nx=${nx}&ny=${ny}`;
  try {
    const j = await getJson(url);
    const code = j?.response?.header?.resultCode;
    if (code !== "00") throw new Error(`${code} ${j?.response?.header?.resultMsg}`);
    const items = j.response.body.items.item || [];
    const hours = new Map();
    for (const it of items) {
      if (!["SKY", "PTY", "TMP"].includes(it.category)) continue;
      const t = `${it.fcstDate.slice(0, 4)}-${it.fcstDate.slice(4, 6)}-${it.fcstDate.slice(6, 8)}T${it.fcstTime.slice(0, 2)}:00`;
      const h = hours.get(t) || { t, sky: 1, pty: 0 };
      if (it.category === "SKY") h.sky = Number(it.fcstValue);
      if (it.category === "PTY") h.pty = Number(it.fcstValue);
      if (it.category === "TMP") h.tmp = Math.round(Number(it.fcstValue));
      hours.set(t, h);
    }
    report[tag] = `${hours.size}시간`;
    return [...hours.values()].sort((a, b) => a.t.localeCompare(b.t));
  } catch (e) {
    report[tag] = `오류: ${hide(e.message)}`;
    return [];
  }
}

async function dust(report, city = "서울") {
  const out = {};
  const re = new RegExp(`${city}\\s*:\\s*([가-힣]+)`);
  for (const code of ["PM10", "PM25"]) {
    try {
      const url = `https://apis.data.go.kr/B552584/ArpltnInforInqireSvc/getMinuDustFrcstDspth?serviceKey=${keyParam}&returnType=json&numOfRows=100&pageNo=1&searchDate=${ymdDash}&InformCode=${code}`;
      const j = await getJson(url);
      const rc = j?.response?.header?.resultCode;
      if (rc !== "00") throw new Error(`${rc} ${j?.response?.header?.resultMsg}`);
      const items = j.response.body.items || [];
      let n = 0;
      for (const it of items) {
        const m = String(it.informGrade || "").match(re);
        if (!m || !(m[1] in GRADE) || !it.informData) continue;
        out[it.informData] = Math.max(out[it.informData] ?? 0, GRADE[m[1]]); // 둘 중 나쁜 쪽
        n++;
      }
      report[`${city}-${code}`] = `${n}건`;
    } catch (e) {
      report[`${city}-${code}`] = `오류: ${hide(e.message)}`;
    }
  }
  return out;
}

async function main() {
  if (!KEY) return console.log("TOURAPI_KEY가 없어 날씨 수집을 건너뜁니다.");
  const report = {};
  const hours = await forecast(report);
  const d = await dust(report);
  // 부산 (연제구 격자 98,76)
  const bHours = await forecast(report, 98, 76, "kma-busan");
  const bDust = await dust(report, "부산");
  // 강원 동해안 (강릉 격자 92,131 · 미세먼지 예보 권역 '영동')
  const gHours = await forecast(report, 92, 131, "kma-gangwon");
  const gDust = await dust(report, "영동");
  // 제주 (제주시 격자 53,38 · 미세먼지 예보 권역 '제주')
  const jHours = await forecast(report, 53, 38, "kma-jeju");
  const jDust = await dust(report, "제주");
  console.log(JSON.stringify(report));
  await writeFile(join(ROOT, "scripts", "weather-report.json"), JSON.stringify({ at: new Date().toISOString(), report }, null, 1));
  if (!hours.length && !Object.keys(d).length) return console.warn("받은 날씨가 없어 기존 파일을 유지합니다.");
  await writeFile(join(ROOT, "public", "weather.json"), JSON.stringify({ updated: ymdDash, hours, dust: d, cities: { busan: { hours: bHours, dust: bDust }, gangwon: { hours: gHours, dust: gDust }, jeju: { hours: jHours, dust: jDust } } }));
}

main().catch((e) => {
  console.error(hide(e.message));
  process.exit(1);
});
