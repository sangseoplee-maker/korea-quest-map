#!/usr/bin/env node
/**
 * 사용자가 고른 '종합평점 우수식당' 표시를 켜고, 끄고, 지움. (Actions › 우수식당 표시, 또는 여기서 직접)
 *
 *   node scripts/best.mjs on      표시를 다시 보임
 *   node scripts/best.mjs off     표시만 숨김 (목록은 남음)
 *   node scripts/best.mjs delete  목록까지 지움
 *
 * 목록 src/data/bestPicks.json (가게 번호만, 평점·리뷰 수·순위는 없음) → scripts/build-restaurants.mjs가
 * 지금 지도의 핀 번호로 이어 public/best.json 을 만듦. 식당 핀 자체와 공개 자료로 고른 우수식당은 그대로 남음.
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), SRC = join(ROOT, "src/data/bestPicks.json"), OUT = join(ROOT, "public/best.json");
const read = (f, d) => readFile(f, "utf8").then(JSON.parse, () => d);
const lines = (o) => JSON.stringify(o).replace(/\[(?=")/g, "[\n").replace(/","(?=[^:]*?["\]])/g, '",\n"').replace(/"\]/g, '"\n]') + "\n";

export const bestSource = () => read(SRC, { on: false, pins: [], shops: [] });
export const bestNow = () => read(OUT, { v: 1, on: false, ids: [] });
export const saveBest = (ids, on = true) => writeFile(OUT, lines({ v: 1, on, ids: [...new Set(ids)].sort() }));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const how = process.argv[2], src = await bestSource(), now = await bestNow();
  if (!["on", "off", "delete"].includes(how)) throw new Error("on, off, delete 가운데 하나를 적어 주세요");
  if (how === "on" && !src.pins.length && !src.shops.length) throw new Error("목록이 지워져 있어 켤 것이 없어요. git 기록에서 src/data/bestPicks.json과 public/best.json을 되살려 주세요");
  await writeFile(SRC, lines(how === "delete" ? { on: false, pins: [], shops: [] } : { ...src, on: how === "on" }));
  await saveBest(how === "delete" ? [] : now.ids, how === "on");
  console.log({ on: "표시를 켰어요", off: "표시를 숨겼어요", delete: "목록을 지웠어요" }[how], (await bestNow()).ids.length + "곳");
}
