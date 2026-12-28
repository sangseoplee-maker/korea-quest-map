#!/usr/bin/env node
/**
 * 먹거리 분류 → public/foodkinds.json  { 장소 id: "dwaejigukbap,bossam" }
 *
 * - 우리 지도의 식당·카페 모두(관광공사·OpenStreetMap·상가정보·미쉐린·방문할 가치·유튜버·직접 고른 곳)에
 *   나라 → 묶음 → 주요리를 붙임. 첫째가 주요리, 셋까지. 이름표는 src/data/foodDishes.mjs, 가려내는 규칙은 scripts/lib/foodKinds.mjs
 * - 술집·바(public/bars.json)도 같은 표에 담음: 맨 위 갈래가 BAR_GROUPS면 앱이 🍺 칩으로
 * - 근거: 가게 이름 → 공식 명단의 요리 → 관광공사 대표 메뉴 → 상가정보 업종(scripts/shops-kind.json) → 관광공사 분류 코드 → OSM cuisine.
 *   근거가 없으면 비워 둠(지어내지 않음)
 * - 같은 가게가 여러 자료에 있으면(이름이 비슷하고 100m 안) 더 또렷한 쪽 것을 같이 씀
 * 인터넷을 쓰지 않아 몇 초면 끝남 → 식당·카페를 바꾸는 작업마다 마지막에 돌림
 *
 *   node scripts/build-foodkinds.mjs
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { foodKinds, groupOf, isCafe, isDish } from "./lib/foodKinds.mjs";
import { distM, likeName } from "./lib/shops.mjs";
import { CURATED_KINDS } from "../src/data/foodDishes.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const json = async (f, d) => JSON.parse((await readFile(join(ROOT, f), "utf8").catch(() => "")) || JSON.stringify(d));
const shop = await json("scripts/shops-kind.json", {});
// 외국어 이름은 우리가 옮긴 말일 수 있어 한국어·영어 이름이 없을 때만
const names = (n) => [n.ko, n.en, ...(n.ko || n.en ? [] : [n.ja, n.zh])].filter(Boolean);

const all = new Map(); // id → { p, src, k }
const add = (src, p, opt) => all.has(p.id) || all.set(p.id, { p, src, k: foodKinds({ names: names(p.n), shop: shop[p.id], ...opt }) });

for (const f of (await readdir(join(ROOT, "public/places"))).filter((x) => x.endsWith(".json")).sort())
  for (const p of (await json(`public/places/${f}`, { places: [] })).places) {
    if ((p.c !== "food" && p.c !== "cafe") || p.s) continue; // 먹자골목·음식 거리는 가게가 아님
    const d = await json(`public/details/${p.id}.json`, {});
    add("tour", p, { menu: d.i?.m, code: p.fc, cafe: p.c === "cafe" });
  }
for (const p of (await json("public/michelin.json", {})).items ?? []) add("michelin", p, { cu: p.cu?.[0] });
for (const p of (await json("public/legacy.json", {})).items ?? []) add("legacy", p, { menu: [p.cu?.[0], p.d?.d50?.[0]].filter(Boolean).join(", "), osm: "", cafe: p.cat === "cafe", ...(!p.cu && p.d?.t100 && p.cat !== "cafe" ? { menu: p.d.t100[0] } : {}) });
for (const p of (await json("public/youtubers.json", {})).items ?? []) add("youtubers", p, { cafe: p.cat === "cafe" });
for (const p of (await json("public/restaurants.json", {})).restaurants ?? []) add("restaurants", p, { osm: p.cu });
for (const p of (await json("public/cafes.json", {})).cafes ?? []) add("cafes", p, { osm: p.cu ?? (p.bakery ? "bakery" : ""), cafe: true });
// 술집 (종류는 수집할 때 정해 둠). same = 이미 있는 식당 핀이 술집인 곳: 뚜렷한 요리가 없던 곳만 술집으로
const bars = await json("public/bars.json", {});
for (const p of bars.bars ?? []) all.has(p.id) || all.set(p.id, { p, src: "bars", k: p.k });
for (const [id, k] of Object.entries(bars.same ?? {})) {
  const x = all.get(id);
  if (x && x.src !== "michelin" && !(x.k ?? "").split(",").some(isDish)) (x.k = k), (x.bar = true);
}

// 같은 가게가 여러 자료에 있으면 서로 채워 줌: 얼마나 또렷한지 = 주요리 2 · 나라나 묶음 1 · 모름 0
const clear = (k) => (!k ? 0 : k.split(",").some(isDish) ? 2 : k === "coffee" ? 0.5 : 1);
const CELL = 0.002, grid = new Map(), cell = (p, i = 0, j = 0) => `${Math.floor(p.lat / CELL) + i},${Math.floor(p.lon / CELL) + j}`;
for (const x of all.values()) (grid.get(cell(x.p)) ?? grid.set(cell(x.p), []).get(cell(x.p))).push(x);
let borrowed = 0;
const own = new Map([...all].map(([id, x]) => [id, x.k]));
for (const x of all.values()) {
  if (clear(x.k) === 2 || !x.p.n.ko || x.src === "bars" || x.bar) continue;
  let best;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const y of grid.get(cell(x.p, i, j)) ?? []) {
    const k = own.get(y.p.id);
    if (y === x || !y.p.n.ko || clear(k) <= clear(best ?? own.get(x.p.id))) continue;
    const m = distM(x.p, y.p);
    if (m < 100 && likeName(x.p.n.ko, y.p.n.ko, m < 40)) best = k;
  }
  if (best) (x.k = best), borrowed++;
}
for (const [id, k] of Object.entries(CURATED_KINDS)) all.set(id, { p: { id }, src: "curated", k });

const rep = { borrowed, bySource: {}, byGroup: {}, byDish: {}, unknown: {} };
for (const { p, src, k } of all.values()) {
  const s = (rep.bySource[src] ??= { all: 0, dish: 0, unknown: 0 });
  s.all++;
  if (!k) {
    s.unknown++;
    (rep.unknown[src] ??= []).length < 60 && rep.unknown[src].push(`${p.n?.ko ?? p.n?.en ?? p.id}${shop[p.id] ? ` [${shop[p.id]}]` : ""}`);
    continue;
  }
  const top = k.split(",")[0];
  if (isDish(top) || isCafe(top)) s.dish++;
  rep.byGroup[groupOf(top)] = (rep.byGroup[groupOf(top)] ?? 0) + 1;
  rep.byDish[top] = (rep.byDish[top] ?? 0) + 1;
}
const down = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]));
rep.byGroup = down(rep.byGroup);
rep.byDish = down(rep.byDish);
console.log(JSON.stringify({ borrowed: rep.borrowed, bySource: rep.bySource, byGroup: rep.byGroup }));
const items = [...all].filter(([, x]) => x.k).map(([id, x]) => [id, x.k]).sort(([a], [b]) => (a < b ? -1 : 1));
await writeFile(join(ROOT, "public", "foodkinds.json"), `{\n${items.map(([id, k]) => `${JSON.stringify(id)}:${JSON.stringify(k)}`).join(",\n")},\n"~":""\n}\n`); // 끝줄은 늘 같게: 작업 둘이 같이 고쳐도 줄 단위로 합쳐짐
await writeFile(join(ROOT, "scripts", "foodkinds-report.json"), JSON.stringify(rep, null, 1) + "\n");
