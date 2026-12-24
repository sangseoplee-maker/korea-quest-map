/**
 * 디오라마 창 '실제 지도 조각'(src/components/map/dioramaSlice.ts)의 높이 자료 → public/models/dem/<이름>.json
 * 지역 데이터에 실제 지형이 없거나(서울·부산) 더 촘촘히 필요한 곳만. 자료: AWS Terrain Tiles (scripts/lib/dem.mjs)
 *
 *   node scripts/dio-dem.mjs            (이미 있는 곳은 그대로, 없는 곳·반너비가 바뀐 곳만 새로)
 *
 * 형식: { r: 반너비(m), n: 한 변 칸 수, h: [0.1m 정수… 북→남, 서→동] }
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { heightAt } from "./lib/dem.mjs";

/** 이름: [가운데 위도, 경도, 반너비 m] — 장면(dioramaModels12·dioramaCoast·dioramaTown)의 at·r 보다 넓게 */
const SPOTS = JSON.parse(readFileSync(new URL("./dio-dem-spots.json", import.meta.url)));
const DIR = new URL("../public/models/dem/", import.meta.url);
mkdirSync(DIR, { recursive: true });
for (const [id, [lat, lon, r]] of Object.entries(SPOTS)) {
  const key = [lat, lon, r].join(), out = new URL(`${id}.json`, DIR);
  if (existsSync(out) && JSON.parse(readFileSync(out)).at === key) continue;
  const n = Math.min(121, Math.round((2 * r) / 8) + 1), h = [], kx = 111320 * Math.cos((lat * Math.PI) / 180);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h.push(Math.max(0, Math.round(10 * (await heightAt(lat - (-r + (2 * r * j) / (n - 1)) / 110540, lon + (-r + (2 * r * i) / (n - 1)) / kx)))));
  writeFileSync(out, JSON.stringify({ at: key, r, n, h }));
  console.log(id, n, "최고", Math.max(...h) / 10);
}
