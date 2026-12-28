#!/usr/bin/env node
/**
 * 사람이 고른 식당을 지도에 더하기 → src/data/foodPicks.json (상가업소번호와 상가정보에 적힌 이름만)
 *
 * - 받은 목록([[이름, 주소], …])은 '어떤 가게인지' 찾는 데만 쓰고 저장소·로그에 남기지 않음
 *   (네이버·카카오 같은 업체 자료의 평점·리뷰 수·순위·장소 번호는 약관상 저장하지 않음)
 * - 가게는 소상공인시장진흥공단 상가정보에서 같은 도로명 주소 + 비슷한 이름으로 찾고, 이름·주소·좌표는 모두 이 공공자료 것을 씀
 * - 프랜차이즈·구내식당 등은 뺌. 이미 지도에 있는 곳은 build-restaurants가 겹치지 않게 걸러 냄
 *
 * GitHub에서: Actions › Pick restaurants (입력 list = JSON을 gzip → base64)
 *   node scripts/pick-restaurants.mjs --list 목록.json --shops <폴더>   # 오프라인 시험
 */
import { readFile, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CHAIN, NOT_FOOD } from "./lib/foodRules.mjs";
import { closedIds, inBox, likeName, nameKey, roadOf, tryShops } from "./lib/shops.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "src/data/foodPicks.json");
const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const AREAS = JSON.parse(await readFile(join(ROOT, "src/data/areas.json"), "utf8"));
const list = arg("--list")
  ? JSON.parse(await readFile(arg("--list"), "utf8"))
  : JSON.parse(gunzipSync(Buffer.from(JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH, "utf8")).inputs.list, "base64")).toString("utf8"));

const info = {}, shops = await tryShops(AREAS, info), closed = await closedIds();
if (!shops) throw new Error(info.error);
const old = JSON.parse(await readFile(OUT, "utf8").catch(() => '{"picks":{}}'));

const street = (road) => road.replace(/ \d+(-\d+)?$/, "");
const streets = new Set(shops.rows.map((r) => r.road && street(r.road)));
/** 지점 말을 뗀 이름 — 같은 이름의 가게가 우리 지역 안에 몇 곳인지 셈 */
const brand = (n) => nameKey(String(n).replace(/\s+\S*점$/, ""));
const many = shops.rows.reduce((m, r) => m.set(brand(r.n), (m.get(brand(r.n)) ?? 0) + 1), new Map());
/** 얼마나 비슷한지: 같은 이름 2, 아니면 겹치는 길이의 비율 */
const alike = (a, b) => {
  const x = nameKey(a), y = nameKey(b);
  return x === y ? 2 : Math.min(x.length, y.length) / Math.max(x.length, y.length);
};

const picks = { ...old.picks }, got = [], out = { chain: [], area: [], none: [] };
list.forEach(([name, addr], i) => {
  if (CHAIN.test(name) || NOT_FOOD.test(name)) return out.chain.push(i);
  const road = roadOf(addr);
  const best = (rows) => rows.map((r) => ({ r, s: Math.max(alike(r.n, name), alike(r.n.replace(/\s+\S*점$/, ""), name.replace(/\s+\S*점$/, ""))) })).sort((a, b) => b.s - a.s)[0]?.r;
  const bare = name.replace(/\s+\S*점$/, "");
  let r = best((shops.roads.get(road) ?? []).filter((x) => likeName(x.n, name, true) || likeName(x.n, bare, true)));
  // 번지가 조금 다르게 적힌 곳: 같은 길에서 이름이 똑같은 가게가 하나뿐일 때
  if (!r && road) {
    const same = shops.rows.filter((x) => x.road && street(x.road) === street(road) && [name, bare].some((n) => nameKey(x.n) === nameKey(n)));
    if (same.length === 1) r = same[0];
  }
  if (!r) return (road && streets.has(street(road)) ? out.none : out.area).push(i);
  if (closed.has(`sh-${r.id}`) || !AREAS.some((a) => inBox(r, a.bbox))) return out.area.push(i);
  picks[r.id] = r.n;
  got.push([i, r.id, r.n, r.kind, AREAS.find((a) => inBox(r, a.bbox)).id, many.get(brand(r.n))]);
});

await writeFile(OUT, `{\n "src": "소상공인시장진흥공단 상가(상권)정보의 상가업소번호·상호 (scripts/pick-restaurants.mjs)",\n "picks": {\n${Object.entries(picks).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n }\n}\n`);
console.log(`목록 ${list.length}곳 → 상가정보에서 찾음 ${got.length} · 프랜차이즈 등 ${out.chain.length} · 우리 지도 밖 ${out.area.length} · 지도 안인데 못 찾음 ${out.none.length}`);
console.log(`찾음 ${JSON.stringify(got)}`);
console.log(`번호만: 프랜차이즈 ${JSON.stringify(out.chain)} · 못 찾음 ${JSON.stringify(out.none)}`);
