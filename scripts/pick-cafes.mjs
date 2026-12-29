#!/usr/bin/env node
/**
 * 받은 카페·빵집·디저트 목록이 공공자료(상가정보·OpenStreetMap)에 어떤 이름으로 있는지 찾아 로그에 적음.
 * 사람이 보고 src/data/cafePicks.mjs에 '간판 이름=등록 이름'으로 더하면 build-cafes가 지도에 넣음.
 *  - 목록([[이름, 다른 이름…, 주소], …], 주소는 없으면 "")은 찾는 데만 쓰고 저장소·로그에 남기지 않음. 로그에는 번호와 찾은 가게만
 * GitHub에서: Actions › Pick cafes (입력 list = JSON을 gzip → base64)
 */
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { loadShops, inBox, nameKey, roadOf } from "./lib/shops.mjs";
import { homedir } from "node:os";

const AREAS = JSON.parse(await readFile(new URL("../src/data/areas.json", import.meta.url), "utf8"));
const list = JSON.parse(gunzipSync(Buffer.from(JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH, "utf8")).inputs.list, "base64")).toString("utf8"));
const SWEET = /카페|커피|빵|제과|떡|과자|아이스크림|디저트|서양식|브런치|토스트/;
const areaIds = (p) => AREAS.filter((a) => inBox(p, a.bbox)).map((a) => a.id).join("+") || "지도 밖";
const shops = await loadShops(AREAS, { from: process.env.SHOPS_KEEP || `${homedir()}/shops`, also: /빵|과자|떡|커피|케이크/ });

const osm = [];
const boxes = [[37.42, 126.76, 37.7, 127.19], [34.98, 128.8, 35.4, 129.32], [33.1, 126.1, 33.6, 127], [37.6, 128.3, 38.6, 129.15]];
const re = [...new Set(list.flatMap((r) => r.slice(0, -1)))].map((n) => n.replace(/[^가-힣A-Za-z0-9 ]/g, ".").replace(/ /g, " ?")).join("|");
const q = `[out:json][timeout:120];(${boxes.map((b) => `nwr["name"~"${re}",i]["amenity"~"cafe|restaurant|ice_cream"](${b});nwr["name"~"${re}",i]["shop"](${b});`).join("")});out center tags;`;
for (const url of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"])
  try {
    const res = await fetch(url, { method: "POST", headers: { "User-Agent": "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)", "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(130000) });
    osm.push(...(await res.json()).elements);
    console.log(`OSM ${osm.length}곳`);
    break;
  } catch (e) {
    console.log(`OSM 오류 ${String(e.message).slice(0, 80)}`);
  }

const say = (r) => `${r.n} [${r.kind}] ${r.road} (${areaIds(r)})`;
list.forEach((row, i) => {
  const names = row.slice(0, -1), road = roadOf(row.at(-1)), keys = names.map(nameKey);
  const named = shops.rows.filter((r) => SWEET.test(r.kind) && keys.some((k) => { const a = nameKey(r.n); return k.length >= 3 ? a.includes(k) : a === k || (a.startsWith(k) && /점$/.test(a)); }));
  const here = road ? (shops.roads.get(road) ?? []).filter((r) => SWEET.test(r.kind) && !named.includes(r)) : [];
  const map = osm.filter((e) => keys.some((k) => nameKey(e.tags["name:ko"] || e.tags.name).includes(k) || nameKey(e.tags.name).includes(k))).map((e) => `${e.tags["name:ko"] || e.tags.name} ${e.type[0]}${e.id} (${areaIds({ lat: e.lat ?? e.center.lat, lon: e.lon ?? e.center.lon })})`);
  console.log(`#${i} 이름: ${named.slice(0, 6).map(say).join(" / ") || "-"} | 같은 주소: ${here.slice(0, 6).map(say).join(" / ") || "-"} | OSM: ${map.slice(0, 5).join(" / ") || "-"}`);
});
