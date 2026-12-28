#!/usr/bin/env node
/**
 * 식당·카페가 아직 하는지 확인 (행정안전부 인허가 자료, 키·활용 신청 없음) → scripts/licence-report.json
 *
 *   node scripts/build-licence.mjs
 *   node scripts/build-licence.mjs --files <폴더>   # 받아 둔 <번호>.csv·.zip으로 (오프라인 시험)
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { distM, loadLicence } from "./lib/licence.mjs";
import { csvFiles, openFile } from "./lib/openFile.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FROM = process.argv.includes("--files") ? process.argv[process.argv.indexOf("--files") + 1] : null;
const json = async (f, d) => JSON.parse((await readFile(join(ROOT, f), "utf8").catch(() => "")) || JSON.stringify(d));
const AREAS = await json("src/data/areas.json");

// 상가정보(소상공인시장진흥공단, 분기마다) 파일 모양 살펴보기
if (!FROM) {
  try {
    const f = await openFile("15083033", join(tmpdir(), "licence"));
    console.log(f.name, f.size);
    for (const c of await csvFiles(f)) {
      if (!/서울|강원/.test(c.name)) {
        console.log(c.name);
        continue;
      }
      let n = 0;
      const t = Date.now(), big = {}, mid = {};
      let head = [];
      for await (const r of c.rows()) {
        if (!n++) {
          head = r;
          console.log(c.name, r.join(","));
          continue;
        }
        if (n < 4) console.log(r.join(","));
        const b = r[head.indexOf("상권업종대분류명")], m = r[head.indexOf("상권업종중분류명")], k = r[head.indexOf("상권업종소분류명")];
        big[b] = (big[b] ?? 0) + 1;
        if (b === "음식") mid[`${m}/${k}`] = (mid[`${m}/${k}`] ?? 0) + 1;
      }
      console.log(n, Date.now() - t, "ms", JSON.stringify(big), JSON.stringify(mid));
    }
  } catch (e) {
    console.log("상가정보:", e.message, e.links ?? "");
  }
}

const report = { at: new Date().toISOString(), files: {}, groups: {} };
let lic;
try {
  lic = await loadLicence(AREAS, { dir: join(tmpdir(), "licence"), from: FROM, report: report.files });
} catch (e) {
  console.log(JSON.stringify(report, null, 1));
  console.log("인허가 자료를 못 받음:", e.message, e.links ?? "");
  process.exit(1);
}
const on = lic.rows.filter((r) => r.on);
report.inAreas = { all: lic.rows.length, open: on.length, noName: on.filter((r) => !r.n).length };

const groups = { restaurants: (await json("public/restaurants.json", {})).restaurants, cafes: (await json("public/cafes.json", {})).cafes, legacy: (await json("public/legacy.json", {})).items, michelin: (await json("public/michelin.json", {})).items, youtubers: (await json("public/youtubers.json", {})).items, tour: [] };
for (const f of (await readdir(join(ROOT, "public/places"))).filter((x) => x.endsWith(".json"))) for (const p of (await json(`public/places/${f}`)).places) if (p.c === "food") groups.tour.push({ ...p, addr: p.a?.ko });
for (const [g, list] of Object.entries(groups)) {
  const r = (report.groups[g] = { all: list.length, open: 0, unknown: 0, shut: [], moved: [], off: [0, 0] }), dx = [], dy = [];
  for (const p of new Map(list.map((x) => [x.id, x])).values()) {
    const ko = p.n?.ko;
    if (!ko || !AREAS.some(({ bbox: [s, w, n, e] }) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e)) continue;
    const j = lic.judge(p, [ko], p.addr);
    if (j.state === "open") {
      r.open++;
      dx.push((j.r.lon - p.lon) * 88300);
      dy.push((j.r.lat - p.lat) * 110574);
    } else if (!j.state) r.unknown++;
    else r[j.state].push(`${p.id} ${ko} (${p.addr ?? ""}) 폐업 ${j.r.shut} · 문 연 날 ${j.r.open} · ${Math.round(distM(p, j.r))}m${j.to ? ` → ${j.to.addr} (${j.to.open})` : ""}`);
  }
  const mid = (a) => +(a.sort((u, v) => u - v)[a.length >> 1] ?? 0).toFixed(1);
  r.off = [mid(dx), mid(dy)];
}
report.kinds = Object.fromEntries(Object.entries(on.reduce((m, r) => ((m[`${r.src}/${r.kind}`] = (m[`${r.src}/${r.kind}`] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 40));
report.byArea = Object.fromEntries(AREAS.map(({ id, bbox: [s, w, n, e] }) => [id, on.filter((r) => r.lat >= s && r.lat <= n && r.lon >= w && r.lon <= e).length]));
for (const id of ["hwajinpo", "songjiho", "osaek", "beomeosa", "bijarim"]) {
  const [s, w, n, e] = AREAS.find((a) => a.id === id).bbox;
  (report.sample ??= {})[id] = on.filter((r) => r.lat >= s && r.lat <= n && r.lon >= w && r.lon <= e).sort((a, b) => (a.open < b.open ? -1 : 1)).map((r) => `${r.n} [${r.src} ${r.kind}] ${r.open} ${r.st}`).slice(0, 60);
}
console.log(JSON.stringify(report, null, 1));
await writeFile(join(ROOT, "scripts", "licence-report.json"), JSON.stringify(report, null, 1));
