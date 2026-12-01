#!/usr/bin/env node
/**
 * K-푸드 도감 데이터 — 한국관광공사 관광음식 정보 서비스 (FoodService)
 *
 * 음식 목록(국문·영문·중문간체·일문)과 음식 설명을 받아 public/foods.json 으로 저장한다.
 * 설명(foodDetailInfo)은 음식·언어마다 한 번씩 호출해야 해서, 하루 호출 한도를 넘지 않게
 * 이미 받아 둔 설명은 재사용하고 실행마다 정해진 수만큼만 새로 받는다(점진 수집).
 *
 *   TOURAPI_KEY=<공공데이터포털 일반 인증키> node scripts/build-foods.mjs
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "foods.json");
const BASE = "https://apis.data.go.kr/B551011/FoodService";
const LANGS = { ko: "kor", en: "eng", zh: "chs", ja: "jpn" };
const DETAIL_BUDGET = Number(process.env.FOOD_DETAIL_BUDGET || 700); // 실행당 상세 호출 수 (개발계정 하루 1,000건)

const KEY = process.env.TOURAPI_KEY || "";
const keyParam = KEY.includes("%") ? KEY : encodeURIComponent(KEY);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let calls = 0;

function asList(json) {
  const items = json?.response?.body?.items;
  if (!items || items === "") return [];
  const it = items.item;
  return Array.isArray(it) ? it : it ? [it] : [];
}

async function call(op, params) {
  const qs = Object.entries({ MobileOS: "ETC", MobileApp: "KoreaQuestMap", _type: "json", ...params })
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&");
  const url = `${BASE}/${op}?serviceKey=${keyParam}&${qs}`;
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      calls++;
      const res = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(30000) });
      const text = await res.text();
      if (!res.ok) throw new Error(`${op} HTTP ${res.status}`);
      if (text.trim().startsWith("<")) throw new Error(`${op} XML: ${text.slice(0, 160).replace(/\s+/g, " ")}`);
      const json = JSON.parse(text);
      const code = json?.response?.header?.resultCode;
      if (code && code !== "0000" && code !== "00") throw new Error(`${op} ${code} ${json.response.header.resultMsg}`);
      return json;
    } catch (e) {
      lastErr = e;
      await sleep(800 * (attempt + 1));
    }
  }
  throw lastErr;
}

const https = (u) => (u ? String(u).replace(/^http:/, "https:") : "");
const keyOf = (it) => String(it.enFoodNm || it.contentId || it.foodNm).trim().toLowerCase();

async function main() {
  if (!KEY) {
    console.log("TOURAPI_KEY가 없어 음식 정보 수집을 건너뜁니다.");
    return;
  }
  await mkdir(dirname(OUT), { recursive: true });
  let prev = { foods: [] };
  try {
    prev = JSON.parse(await readFile(OUT, "utf8"));
  } catch {
    /* 첫 실행 */
  }
  const prevByKey = new Map(prev.foods.map((f) => [f.k, f]));

  // 진단: 언어 코드 없이, 카테고리 코드 조회
  const diag = {};
  for (const [name, op, params] of [
    ["목록(언어 미지정)", "foodList", { numOfRows: 3, pageNo: 1 }],
    ["카테고리(kor)", "foodCtgryCode", { langDivCd: "kor", numOfRows: 50, pageNo: 1 }],
    ["동기화목록(eng)", "foodSyncList", { langDivCd: "eng", numOfRows: 3, pageNo: 1 }],
  ]) {
    try {
      const j = await call(op, params);
      diag[name] = { total: j?.response?.body?.totalCount, sample: asList(j).slice(0, 5).map((x) => x.foodNm || x.name || JSON.stringify(x).slice(0, 80)) };
    } catch (e) {
      diag[name] = String(e.message).replace(/serviceKey=[^&\s]+/g, "***").slice(0, 200);
    }
  }

  // 1) 언어별 전체 목록
  const foods = new Map();
  const report = {};
  for (const [lang, code] of Object.entries(LANGS)) {
    let page = 1, total = 0, got = 0;
    try {
      do {
        const json = await call("foodList", { langDivCd: code, numOfRows: 100, pageNo: page, arrange: "A" });
        total = Number(json?.response?.body?.totalCount || 0);
        for (const it of asList(json)) {
          got++;
          const k = keyOf(it);
          const f = foods.get(k) || { k, ids: {}, n: {}, d: {}, c: it.foodCtgry1 || "", img: "" };
          f.ids[lang] = String(it.contentId);
          // 예: "Abalone Porridge (전복죽 / Jeonbokjuk)" → 영문 "Abalone Porridge", 한글 "전복죽"
          const m = String(it.foodNm || "").match(/^(.*?)\s*\(([^/()]+?)\s*\/\s*([^()]+)\)\s*$/);
          if (m && /[가-힣]/.test(m[2])) {
            f.n[lang] = m[1].trim();
            f.n.ko = f.n.ko || m[2].trim();
            f.rom = m[3].trim();
          } else f.n[lang] = it.foodNm;
          f.img = f.img || https(it.firstimage || it.firstimage2);
          foods.set(k, f);
        }
        page++;
        await sleep(200);
      } while ((page - 1) * 100 < total && page <= 20);
      report[lang] = `${got}/${total}`;
    } catch (e) {
      report[lang] = `오류: ${String(e.message).replace(/serviceKey=[^&\s]+/g, "serviceKey=***").slice(0, 200)}`;
    }
    console.log(`  · ${lang}: ${report[lang]}`);
  }
  if (!foods.size) {
    console.warn("받은 음식이 없어 기존 파일을 유지합니다.");
    await writeFile(join(ROOT, "scripts", "foods-report.json"), JSON.stringify({ at: new Date().toISOString(), report, diag }, null, 1));
    return;
  }

  // 2) 설명: 기존 것 재사용, 없는 것만 한도 안에서 새로 받음 (영어·한국어 먼저)
  let budget = DETAIL_BUDGET, fetched = 0;
  for (const f of foods.values()) {
    const old = prevByKey.get(f.k);
    if (old?.d) Object.assign(f.d, old.d);
  }
  for (const lang of ["en", "ko", "zh", "ja"]) {
    for (const f of foods.values()) {
      if (budget <= 0) break;
      if (f.d[lang] || !f.ids[lang]) continue;
      try {
        const item = asList(await call("foodDetailInfo", { contentId: f.ids[lang] }))[0];
        if (item?.foodDesc) f.d[lang] = String(item.foodDesc).replace(/<[^>]+>/g, "").trim();
        fetched++;
      } catch (e) {
        console.warn(`  ! ${f.k} ${lang}: ${e.message.replace(/serviceKey=[^&\s]+/g, "***")}`);
      }
      budget--;
      await sleep(120);
    }
  }

  const list = [...foods.values()]
    .filter((f) => f.n.ko || f.n.en)
    .map(({ k, n, d, c, img, rom }) => ({ k, c, ...(img ? { img } : {}), ...(rom ? { rom } : {}), n, d }))
    .sort((a, b) => Number(!!b.img) - Number(!!a.img) || (a.n.en || a.n.ko).localeCompare(b.n.en || b.n.ko));
  const json = JSON.stringify({ v: 1, source: "TourAPI FoodService", updated: new Date().toISOString().slice(0, 10), foods: list });
  await writeFile(OUT, json);
  const withDesc = list.filter((f) => Object.keys(f.d).length).length;
  await writeFile(
    join(ROOT, "scripts", "foods-report.json"),
    JSON.stringify({ at: new Date().toISOString(), report, diag, foods: list.length, withDesc, detailCallsThisRun: fetched, totalCalls: calls }, null, 1),
  );
  console.log(`✓ 음식 ${list.length}종 (설명 있는 음식 ${withDesc}종, 이번에 받은 설명 ${fetched}건) → ${(json.length / 1024).toFixed(0)} KB`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
