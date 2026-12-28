#!/usr/bin/env node
/**
 * 식당·카페가 아직 하는지 확인 → scripts/shops-seen.json(영업을 확인한 곳), scripts/shops-closed.json(문 닫은 곳),
 *   scripts/shops-kind.json(찾은 가게의 업종 — 요리 분류 build-foodkinds가 씀)
 *
 * - 소상공인시장진흥공단 상가(상권)정보(공공데이터포털 15083033, 분기마다 새 파일, 활용 신청·키 없음)와 우리 지도 가게를
 *   같은 주소나 150m 안의 비슷한 이름으로 맞춰 봄
 * - 자료에 다른 이름으로 올라 있는 가게가 많아(정식당·사미헌 등) '못 찾음'만으로는 닫았다고 보지 않음.
 *   지난 분기에 찾았던 가게가 새 분기 자료에서 번호도 이름도 사라졌을 때만 문 닫은 곳으로 적음
 * - 문 닫은 곳은 build-places·build-restaurants·build-cafes·build-youtubers가 목록에서 뺌.
 *   미쉐린·백년가게 같은 공식 명단은 빼지 않고 report에만 남김
 *
 *   node scripts/build-shops.mjs
 *   node scripts/build-shops.mjs --shops <폴더>   # 받아 둔 15083033.csv·.zip으로 (오프라인 시험)
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { distM, inBox, saveShopKinds, SHOPS_SRC, tryShops } from "./lib/shops.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const json = async (f, d) => JSON.parse((await readFile(join(ROOT, f), "utf8").catch(() => "")) || JSON.stringify(d));
const AREAS = await json("src/data/areas.json");

const report = { at: new Date().toISOString(), file: {}, groups: {}, closed: [], listed: [] };
const shops = await tryShops(AREAS, report.file, { fresh: true });
if (!shops) {
  console.log(JSON.stringify(report, null, 1));
  console.log("지난 결과 유지");
  process.exit(0);
}

const old = await json("scripts/shops-seen.json", { q: "", rows: 0, ids: {} });
const shut = (await json("scripts/shops-closed.json", { items: {} })).items;
if (old.rows && shops.rows.length < old.rows * 0.8) {
  // 새 파일에 지역이 빠졌거나 업종이 바뀐 것일 수 있음 → 멀쩡한 가게를 지우지 않게 멈춤
  console.log(JSON.stringify(report, null, 1));
  console.log(`가게 수가 ${old.rows} → ${shops.rows.length}로 크게 줄어 확인하지 않음`);
  process.exit(1);
}
const fresh = !!old.q && shops.q > old.q; // 새 분기 자료인지

const groups = {
  tour: [],
  restaurants: (await json("public/restaurants.json", {})).restaurants ?? [],
  cafes: (await json("public/cafes.json", {})).cafes ?? [],
  bars: (await json("public/bars.json", {})).bars ?? [],
  youtubers: (await json("public/youtubers.json", {})).items ?? [],
  legacy: (await json("public/legacy.json", {})).items ?? [],
  michelin: (await json("public/michelin.json", {})).items ?? [],
};
for (const f of (await readdir(join(ROOT, "public/places"))).filter((x) => x.endsWith(".json")).sort())
  for (const p of (await json(`public/places/${f}`, { places: [] })).places) if ((p.c === "food" || p.c === "cafe") && !p.s) groups.tour.push({ ...p, addr: p.a?.ko });

// 닫은 것으로 적었던 곳이 다시 보이면 되살림 (목록에서는 이미 빠져 있어 적어 둔 자리로 찾음)
report.back = [];
for (const [id, p] of Object.entries(shut))
  if (shops.find(p, [p.n], p.addr)) {
    report.back.push(p.n);
    delete shut[id];
  }

const ids = {};
for (const [g, list] of Object.entries(groups)) {
  const r = (report.groups[g] = { all: 0, open: 0, missing: [] });
  for (const p of new Map(list.map((x) => [x.id, x])).values()) {
    if (!p.n?.ko || p.id.startsWith("sh-") || !AREAS.some((a) => inBox(p, a.bbox))) continue;
    r.all++;
    const hit = shops.find(p, [p.n.ko], p.addr);
    if (hit) {
      r.open++;
      ids[p.id] = hit.id;
      continue;
    }
    const was = old.ids[p.id];
    if (was && (shops.ids.has(was) || !fresh)) ids[p.id] = was; // 이름만 바뀌었거나 같은 분기 자료
    else if (was) {
      const line = `${p.n.ko} (${p.addr ?? ""}) ${old.q} → ${shops.q}`;
      if (g === "legacy" || g === "michelin") report.listed.push(line);
      else {
        shut[p.id] = { n: p.n.ko, q: shops.q, lat: p.lat, lon: p.lon, addr: p.addr };
        report.closed.push(line);
      }
    } else r.missing.push(p.n.ko);
  }
  r.missing = { n: r.missing.length, some: r.missing.slice(0, 40) };
}
// 채운 곳(sh-)은 번호로 바로 앎
const extra = [...groups.restaurants, ...groups.cafes].filter((p) => p.id.startsWith("sh-"));
report.filled = { all: extra.length, gone: extra.filter((p) => !shops.ids.has(p.id.slice(3)) && !shops.near(p, 5).length).map((p) => p.n.ko) };
// 찾은 가게의 업종 (요리 분류용)
await saveShopKinds(Object.fromEntries([...Object.entries(ids), ...extra.map((p) => [p.id, p.id.slice(3)])].map(([id, no]) => [id, shops.ids.get(no)?.kind])), { fresh: true });
report.far = [...groups.tour, ...groups.legacy].flatMap((p) => {
  const hit = ids[p.id] && shops.ids.get(ids[p.id]), d = hit ? distM(p, hit) : 0;
  return d > 200 ? [`${p.n.ko} → ${hit.n} ${Math.round(d)}m`] : [];
}).slice(0, 40);

console.log(JSON.stringify(report, null, 1));
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
await writeFile(join(ROOT, "scripts", "shops-seen.json"), JSON.stringify({ q: shops.q, rows: shops.rows.length, src: SHOPS_SRC, ids: sorted(ids) }, null, 0).replaceAll('","', '",\n"') + "\n");
await writeFile(join(ROOT, "scripts", "shops-closed.json"), JSON.stringify({ q: shops.q, items: sorted(shut) }, null, 1) + "\n");
await writeFile(join(ROOT, "scripts", "shops-report.json"), JSON.stringify(report, null, 1) + "\n");
