// 서울시 실시간 도시데이터(citydata)의 주요 장소 목록을 만든다.
// POI 코드를 차례로 불러 장소명·코드를 얻고, 응답 속 역·정류소·주차장·따릉이 좌표의
// 중앙값으로 위치를 잡아 지도 구역에 배정한다. 실시간 값은 저장하지 않는다(목록만).
import fs from "node:fs";

const KEY = process.env.SEOUL_KEY;
if (!KEY) { console.log("SEOUL_KEY 없음 — 건너뜀"); process.exit(0); }
const OUT = "public/city-places.json";
const areas = JSON.parse(fs.readFileSync("src/data/areas.json", "utf8"));
const AREAS = Array.isArray(areas) ? areas : areas.areas || Object.values(areas);
const hide = (s) => String(s).split(KEY).join("***");

async function get(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
      const t = await r.text();
      try { return JSON.parse(t); } catch { return { _text: t.slice(0, 300) }; }
    } catch (e) {
      if (i === tries - 1) return { _err: hide(e.message) };
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
}

function coords(o, out = []) {
  if (Array.isArray(o)) { for (const x of o) coords(x, out); return out; }
  if (!o || typeof o !== "object") return out;
  const keys = Object.keys(o);
  for (const k of keys) {
    let other = null;
    if (/_X$/.test(k)) other = k.replace(/_X$/, "_Y");
    else if (k === "LNG" || k === "LON") other = "LAT";
    if (other && o[other] != null) {
      let x = parseFloat(o[k]), y = parseFloat(o[other]);
      if (y > 120 && x < 40) [x, y] = [y, x];
      if (y > 37.3 && y < 37.8 && x > 126.7 && x < 127.3) out.push([y, x]);
    }
  }
  for (const k of keys) if (typeof o[k] === "object") coords(o[k], out);
  return out;
}
const median = (a) => { const s = [...a].sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };

function shape(o, pre = "", depth = 0, lines = []) {
  if (depth > 4 || lines.length > 260) return lines;
  if (Array.isArray(o)) { lines.push(`${pre} [${o.length}]`); if (o.length) shape(o[0], pre + "[0]", depth + 1, lines); return lines; }
  if (o && typeof o === "object") { for (const k of Object.keys(o)) shape(o[k], pre ? pre + "." + k : k, depth + 1, lines); return lines; }
  lines.push(`${pre} = ${JSON.stringify(o)?.slice(0, 60)}`);
  return lines;
}

function areaOf(lat, lon) {
  const m = 0.003;
  let best = null, bd = 1e9;
  for (const a of AREAS) {
    const [s, w, n, e] = a.bbox || a.b;
    if (lat >= s - m && lat <= n + m && lon >= w - m && lon <= e + m) {
      const d = Math.hypot(lat - (s + n) / 2, lon - (w + e) / 2);
      if (d < bd) { bd = d; best = a.id; }
    }
  }
  return best;
}

const base = `http://openapi.seoul.go.kr:8088/${KEY}/json/citydata/1/5/`;
const list = [];
let shown = false, misses = 0;
for (let i = 1; i <= 140 && misses < 25; i++) {
  const code = "POI" + String(i).padStart(3, "0");
  const j = await get(base + code);
  const c = j?.CITYDATA;
  if (!c?.AREA_NM) {
    misses++;
    if (i <= 3) console.log(code, "응답:", hide(JSON.stringify(j).slice(0, 300)));
    continue;
  }
  misses = 0;
  if (!shown) { shown = true; console.log("=== 응답 구조 (" + code + ") ===\n" + shape(c).join("\n")); }
  const pts = coords(c);
  const lat = pts.length ? median(pts.map((p) => p[0])) : null;
  const lon = pts.length ? median(pts.map((p) => p[1])) : null;
  const area = lat ? areaOf(lat, lon) : null;
  list.push({ code: c.AREA_CD || code, name: c.AREA_NM, lat: lat && +lat.toFixed(5), lon: lon && +lon.toFixed(5), n: pts.length, area });
  console.log(code, c.AREA_NM, lat?.toFixed(4), lon?.toFixed(4), "점", pts.length, "→", area || "-");
}

// 영문 장소명 (있으면)
for (const ep of ["citydata_eng", "citydataEng"]) {
  const j = await get(`http://openapi.seoul.go.kr:8088/${KEY}/json/${ep}/1/5/POI001`);
  const nm = j?.CITYDATA?.AREA_NM || j?.["SeoulRtd.citydata_eng"]?.[0]?.AREA_NM;
  console.log("영문 엔드포인트", ep, "→", nm || hide(JSON.stringify(j).slice(0, 160)));
  if (nm) {
    for (const p of list) {
      if (!p.area) continue;
      const k = await get(`http://openapi.seoul.go.kr:8088/${KEY}/json/${ep}/1/5/${p.code}`);
      const en = k?.CITYDATA?.AREA_NM;
      if (en && en !== p.name) p.en = en;
    }
    break;
  }
}

if (list.length < 20) { console.log("장소가 너무 적음(", list.length, ") — 저장 안 함"); process.exit(0); }
fs.writeFileSync(OUT, JSON.stringify({ updated: new Date().toISOString(), places: list }, null, 0));
console.log("저장:", list.length, "곳, 지도 구역 안:", list.filter((p) => p.area).length);
