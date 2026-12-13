#!/usr/bin/env node
/**
 * 비짓부산 명소·맛집·도보여행 → public/visitbusan/<부산 지역>.json (+ 설명 public/details/vb<번호>.json)
 *
 * 부산광역시가 공공데이터포털로 내는 비짓부산 API(scripts/visitbusan.mjs)를 하루 한 번 받는다.
 * 지역(src/data/areas.json, city "busan")의 범위 안에 있는 곳만 남기고, 앱은 관광공사 장소와 함께 보여 준다.
 * 사진은 쓰지 않는다. 설명은 부산광역시(비짓부산) 출처로 표시한다.
 * 축제는 scripts/build-events.mjs 가 같은 API로 받는다.
 *
 * 키(TOURAPI_KEY, 공공데이터포털 일반 인증키)가 없거나 활용신청 전이라 통하지 않으면
 * 기존 파일을 그대로 두고 정상 종료한다(빌드·다른 수집이 깨지지 않게).
 *
 *   TOURAPI_KEY=<일반 인증키> node scripts/build-busan.mjs
 */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { clip, fetchVisitBusan, pairLangs, plain, point } from "./visitbusan.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "visitbusan");
const DETAILS = join(ROOT, "public", "details");
const KEY = process.env.TOURAPI_KEY || "";
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8")).filter((a) => a.city === "busan");
const KINDS = ["spot", "food", "walk"];
const LANGS = ["ko", "en", "zh", "ja"];

function areaOf({ lat, lon }) {
  const m = 0.003;
  let best = null;
  let bd = 1e9;
  for (const a of AREAS) {
    const [s, w, n, e] = a.bbox;
    if (lat >= s - m && lat <= n + m && lon >= w - m && lon <= e + m) {
      const d = Math.hypot(lat - (s + n) / 2, lon - (w + e) / 2);
      if (d < bd) {
        bd = d;
        best = a.id;
      }
    }
  }
  return best;
}

const NATURE = /해수욕장|해변|공원|산$|봉$|섬|대$|숲|수목원|계곡|폭포|생태|습지|등대|해안|갈맷길/;
const VIEW = /전망|스카이|타워|야경|케이블카|다리|대교/;
const FUN = /아쿠아|랜드|월드|체험|스카이캡슐|해변열차|레일|요트|루지/;
const SHOP = /시장|백화점|아울렛|쇼핑|거리$/;
const CULTURE = /박물관|미술관|기념관|역사|사$|사찰|절$|문화|마을|유적|성지|성$/;

function category(kind, ko) {
  const t = `${ko.MAIN_TITLE ?? ""} ${ko.PLACE ?? ""}`;
  if (kind === "food") return /카페|커피|베이커리|빵|디저트/.test(t) ? "cafe" : "food";
  if (kind === "walk") return "outdoor";
  if (FUN.test(t)) return "fun";
  if (VIEW.test(t)) return "view";
  if (SHOP.test(t)) return "shop";
  if (CULTURE.test(t)) return "culture";
  if (NATURE.test(t)) return "nature";
  return "culture";
}

const name = (x) => plain(x?.MAIN_TITLE || x?.TITLE || x?.PLACE || "");

function describe(kind, x) {
  if (!x) return "";
  const body = plain(x.ITEMCNTNTS || x.SUBTITLE || "");
  const parts = [];
  if (kind === "food" && plain(x.RPRSNTV_MENU)) parts.push(`🍽 ${plain(x.RPRSNTV_MENU)}`);
  if (kind === "walk" && plain(x.SUBTITLE) && body !== plain(x.SUBTITLE)) parts.push(plain(x.SUBTITLE));
  if (body) parts.push(body);
  return clip(parts.join(" · "), 600);
}

const homepage = (x) => {
  const h = plain(x?.HOMEPAGE_URL || "");
  return /^https?:\/\/[^\s]+$/.test(h) ? h.replace(/^http:/, "https:") : undefined;
};

async function previous() {
  const prev = {};
  if (!existsSync(OUT)) return prev;
  for (const f of await readdir(OUT)) {
    if (!f.endsWith(".json")) continue;
    try {
      const d = JSON.parse(await readFile(join(OUT, f), "utf8"));
      const area = f.replace(/\.json$/, "");
      for (const p of d.places ?? []) (prev[p.vb] ??= []).push({ ...p, area });
    } catch {
      /* 깨진 파일은 무시 */
    }
  }
  return prev;
}

async function main() {
  if (!KEY) {
    console.log("TOURAPI_KEY가 없어 비짓부산 수집을 건너뜁니다.");
    return;
  }
  const report = {};
  const prev = await previous();
  const places = [];
  const details = new Map();
  const fresh = new Set();
  for (const kind of KINDS) {
    const byLang = await fetchVisitBusan(kind, KEY, report);
    if (!byLang.ko?.length) {
      // 활용신청 전·장애: 지난번 것을 그대로 씀
      places.push(...(prev[kind] ?? []));
      report[`${kind}-kept`] = (prev[kind] ?? []).length;
      continue;
    }
    fresh.add(kind);
    let outside = 0;
    for (const m of pairLangs(byLang)) {
      const p = point(m.ko);
      const ko = name(m.ko);
      if (!p || !ko) continue;
      const area = areaOf(p);
      if (!area) {
        outside++;
        continue;
      }
      const id = `vb${String(m.ko.UC_SEQ).replace(/\D/g, "")}`;
      if (id === "vb" || places.some((x) => x.id === id)) continue;
      const n = {};
      const a = {};
      const o = {};
      for (const l of LANGS) {
        const x = m[l];
        if (!x) continue;
        const nm = name(x);
        if (nm) n[l] = nm;
        const ad = plain(x.ADDR1 || x.GUGUN_NM || "");
        if (ad) a[l] = ad;
        const d = describe(kind, x);
        if (d) o[l] = d;
      }
      const tel = plain(m.ko.CNTCT_TEL || "");
      places.push({ id, vb: kind, area, c: category(kind, m.ko), lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6), n, a, ...(tel ? { tel } : {}) });
      if (Object.keys(o).length || homepage(m.ko)) details.set(id, { o, ...(homepage(m.ko) ? { h: homepage(m.ko) } : {}), src: "vb" });
    }
    report[`${kind}-outside`] = outside;
  }
  report.places = places.length;
  console.log(JSON.stringify(report, null, 1));
  await writeFile(join(ROOT, "scripts", "visitbusan-report.json"), JSON.stringify({ at: new Date().toISOString(), report }, null, 1));
  if (!fresh.size) {
    console.log("비짓부산에서 새로 받은 것이 없어 기존 파일을 유지합니다. (공공데이터포털 활용신청 승인 여부를 확인하세요)");
    return;
  }

  await mkdir(OUT, { recursive: true });
  await mkdir(DETAILS, { recursive: true });
  for (const a of AREAS) {
    const list = places.filter((p) => p.area === a.id).map((p) => {
      const q = { ...p };
      delete q.area;
      return q;
    });
    await writeFile(join(OUT, `${a.id}.json`), JSON.stringify({ v: 1, src: "visitbusan", places: list }));
  }
  for (const [id, d] of details) await writeFile(join(DETAILS, `${id}.json`), JSON.stringify(d));
  // 새로 받은 종류에서 빠진 곳의 설명 파일은 지움
  const keep = new Set(places.map((p) => p.id));
  for (const f of await readdir(DETAILS)) {
    const id = f.replace(/\.json$/, "");
    if (/^vb\d+$/.test(id) && !keep.has(id)) await unlink(join(DETAILS, f));
  }
}

main().catch((e) => {
  // 이 수집이 실패해도 다른 수집·커밋은 이어지게
  console.error("비짓부산 수집 실패:", String(e?.message ?? e).replace(/serviceKey=[^&\s]+/g, "serviceKey=***").slice(0, 200));
});
