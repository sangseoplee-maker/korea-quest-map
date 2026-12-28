#!/usr/bin/env node
/** 식당·카페가 아직 하는지 확인 (소상공인시장진흥공단 상가정보) — 시험: --files <폴더> */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fileIds } from "./lib/openFile.mjs";
import { distM, inBox, loadShops, SHOPS_PK } from "./lib/shops.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FROM = process.argv.includes("--files") ? process.argv[process.argv.indexOf("--files") + 1] : undefined;
const json = async (f, d) => JSON.parse((await readFile(join(ROOT, f), "utf8").catch(() => "")) || JSON.stringify(d));
const AREAS = await json("src/data/areas.json");
const dir = join(tmpdir(), "shops");
const report = { at: new Date().toISOString(), now: {}, groups: {} };

if (!FROM) {
  const { page, ids } = await fileIds(SHOPS_PK);
  console.log("파일", ids.length, ids);
  for (const m of [...page.matchAll(/상가\(상권\)정보_20\d{6}/g)].slice(0, 30)) console.log(m[0], page.slice(Math.max(0, m.index - 160), m.index + 160).replace(/\s+/g, " "));
}
const shops = await loadShops(AREAS, { dir, from: FROM, report: report.now });
const groups = { restaurants: (await json("public/restaurants.json", {})).restaurants, cafes: (await json("public/cafes.json", {})).cafes, legacy: (await json("public/legacy.json", {})).items, michelin: (await json("public/michelin.json", {})).items, youtubers: (await json("public/youtubers.json", {})).items, tour: [] };
for (const f of (await readdir(join(ROOT, "public/places"))).filter((x) => x.endsWith(".json"))) for (const p of (await json(`public/places/${f}`)).places) if (p.c === "food" || p.c === "cafe") groups.tour.push({ ...p, addr: p.a?.ko });
for (const [g, list] of Object.entries(groups)) {
  const r = (report.groups[g] = { all: 0, open: 0, far: [], miss: [] });
  for (const p of new Map(list.map((x) => [x.id, x])).values()) {
    if (!p.n?.ko || !AREAS.some((a) => inBox(p, a.bbox))) continue;
    r.all++;
    const hit = shops.find(p, [p.n.ko], p.addr);
    if (hit) r.open++;
    else r.miss.push(`${p.n.ko} (${p.addr ?? ""})`);
    if (hit && distM(p, hit) > 80) r.far.push(`${p.n.ko} → ${hit.n} ${Math.round(distM(p, hit))}m`);
  }
}
const cut = structuredClone(report);
for (const r of Object.values(cut.groups)) {
  r.missN = r.miss.length;
  r.miss = r.miss.filter((_, i) => i % Math.ceil(r.miss.length / 45) === 0);
  r.far = r.far.slice(0, 15);
}
console.log(JSON.stringify(cut, null, 1));
const born = {};
for (const r of shops.rows) born[r.id.slice(6, 12)] = (born[r.id.slice(6, 12)] ?? 0) + 1;
console.log("번호에 적힌 달", JSON.stringify(born));
for (const a of AREAS) console.log(a.id, shops.rows.filter((r) => inBox(r, a.bbox)).length);
await writeFile(join(ROOT, "scripts", "shops-report.json"), JSON.stringify(report, null, 1));
