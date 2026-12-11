#!/usr/bin/env node
// 한 번만 쓰는 조사용: 미쉐린 가이드 서울 목록(이름·등급·요리)을 읽고,
// 우리 지역 안 식당을 OpenStreetMap 식당 점과 맞춰 본 결과를 로그로만 출력한다. (저장 안 함, 확인 후 삭제)
import { readFile } from "node:fs/promises";

const UA = { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36", "Accept-Language": "ko,en;q=0.8" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const areas = JSON.parse(await readFile(new URL("../src/data/areas.json", import.meta.url)));
const AREAS = Array.isArray(areas) ? areas : areas.areas;

function cards(html) {
  const out = [];
  const parts = html.split(/(?=<div[^>]+data-lat=)/);
  for (const p of parts.slice(1)) {
    const attr = (k) => (p.match(new RegExp(`${k}="([^"]*)"`)) || [])[1];
    const title = p.match(/card__menu-content--title[\s\S]*?<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!title) continue;
    const foot = [...p.matchAll(/card__menu-footer--score[^>]*>([\s\S]*?)<\/div>/g)].map((m) => m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
    out.push({
      id: attr("data-id"),
      lat: Number(attr("data-lat")),
      lng: Number(attr("data-lng")),
      dist: attr("data-dtm-distinction"),
      cuisine: attr("data-cooking-type") || attr("data-dtm-cuisine"),
      href: title[1],
      name: title[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(),
      foot,
    });
  }
  return out;
}

async function list(lang) {
  const all = [];
  for (let n = 1; n <= 25; n++) {
    const url = `https://guide.michelin.com/kr/${lang}/seoul-capital-area/kr-seoul/restaurants${n > 1 ? `/page/${n}` : ""}`;
    const res = await fetch(url, { headers: UA });
    const html = await res.text();
    const c = cards(html);
    console.log(`# ${lang} page ${n}: HTTP ${res.status}, ${html.length} bytes, ${c.length} cards`);
    if (n === 1 && !c.length) console.log(html.slice(0, 3000));
    if (n === 1 && c.length) console.log("# sample", JSON.stringify(c[0]));
    if (!c.length) break;
    all.push(...c);
    await sleep(1500);
  }
  return all;
}

const ko = await list("ko");
const en = await list("en");
const enById = new Map(en.map((c) => [c.id, c]));
console.log(`# 총 ${ko.length}곳 (영문 ${en.length})`);

const inArea = (c) => AREAS.find((a) => c.lat >= a.bbox[0] - 0.002 && c.lat <= a.bbox[2] + 0.002 && c.lng >= a.bbox[1] - 0.002 && c.lng <= a.bbox[3] + 0.002);
const picked = ko.map((c) => ({ ...c, en: enById.get(c.id)?.name, area: inArea(c)?.id })).filter((c) => c.area);
console.log(`# 우리 지역 안 ${picked.length}곳`);

// 지역별로 OSM 이름 있는 음식점 점을 한 번에 받아 가까운 것과 이름을 비교
const norm = (s = "") => s.toLowerCase().replace(/[\s·・.,'’&()\-_/]/g, "").replace(/restaurant|레스토랑|seoul|서울/g, "");
const dm = (a, b) => Math.hypot((a.lon - b.lng) * 88300, (a.lat - b.lat) * 110540);
for (const area of AREAS) {
  const here = picked.filter((c) => c.area === area.id);
  if (!here.length) continue;
  const [s, w, n, e] = area.bbox.map((v, i) => v + (i < 2 ? -0.003 : 0.003));
  const q = `[out:json][timeout:90];nwr["name"]["amenity"~"^(restaurant|cafe|bar|pub|fast_food|food_court|ice_cream)$"](${s},${w},${n},${e});out center tags;`;
  let pois = [];
  for (let t = 0; t < 3 && !pois.length; t++) {
    try {
      const r = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "korea-quest-map/1.0" } });
      pois = ((await r.json()).elements || []).map((x) => ({ lat: x.lat ?? x.center?.lat, lon: x.lon ?? x.center?.lon, tags: x.tags, id: `${x.type}/${x.id}` }));
    } catch (err) {
      console.log("# overpass 실패", area.id, String(err));
      await sleep(8000);
    }
  }
  console.log(`## ${area.id}: 미쉐린 ${here.length}곳, OSM 음식점 ${pois.length}곳`);
  for (const c of here) {
    const keys = [norm(c.name), norm(c.en)].filter((k) => k.length >= 2);
    const near = pois
      .map((p) => ({ p, d: Math.round(dm(p, c)) }))
      .filter((x) => x.d < 250)
      .map((x) => {
        const names = ["name", "name:ko", "name:en", "alt_name", "old_name"].map((k) => norm(x.p.tags[k])).filter(Boolean);
        const hit = names.some((nm) => keys.some((k) => nm.includes(k) || k.includes(nm)));
        return { ...x, hit };
      })
      .sort((a, b) => b.hit - a.hit || a.d - b.d);
    const best = near.find((x) => x.hit);
    console.log(
      "M " +
        JSON.stringify({
          area: c.area, ko: c.name, en: c.en, dist: c.dist, cuisine: c.cuisine, lat: c.lat, lng: c.lng, href: c.href,
          osm: best ? { name: best.p.tags.name, en: best.p.tags["name:en"], lat: best.p.lat, lon: best.p.lon, d: best.d, id: best.p.id } : null,
          near: best ? undefined : near.slice(0, 3).map((x) => `${x.p.tags.name}@${x.d}m`),
        }),
    );
  }
  await sleep(3000);
}
