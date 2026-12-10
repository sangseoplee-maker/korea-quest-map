// 한 번만 쓰는 좌표 찾기: 이름(OSM 장소) → 주소(Nominatim) → 도로 중심 순서로 시도하고 결과를 로그로 출력
const LIST = JSON.parse(process.env.GEO_LIST);
const BB = [37.500, 127.090, 37.520, 127.122]; // 남,서,북,동
const UA = { "user-agent": "korea-quest-map/0.1 (one-off geocode)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function overpassByName(names) {
  const re = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "")).join("|");
  const q = `[out:json][timeout:60];(nwr["name"~"${re}"](${BB.join(",")}););out center tags;`;
  for (const u of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
    try {
      const r = await fetch(u, { method: "POST", headers: { ...UA, "content-type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q) });
      if (r.ok) return (await r.json()).elements;
      console.log("overpass", u, r.status);
    } catch (e) {
      console.log("overpass", u, e.message);
    }
  }
  return [];
}
async function nomi(q) {
  const u = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=kr&q=${encodeURIComponent(q)}`;
  const r = await fetch(u, { headers: UA });
  await sleep(1100);
  if (!r.ok) return null;
  const j = await r.json();
  return j[0] ? { lat: +j[0].lat, lon: +j[0].lon, t: j[0].type, n: j[0].display_name.slice(0, 60) } : null;
}
const els = await overpassByName(LIST.map((x) => x.osm || x.name));
console.log("OSM 이름 일치 후보", els.length);
for (const e of els) console.log("  OSM", e.tags?.name, e.lat ?? e.center?.lat, e.lon ?? e.center?.lon, e.tags?.amenity || e.tags?.shop || "");
const out = [];
for (const x of LIST) {
  const key = (x.osm || x.name).split("|")[0];
  const e = els.find((e) => e.tags?.name && (e.tags.name.includes(key) || key.includes(e.tags.name)));
  let res = e ? { lat: e.lat ?? e.center.lat, lon: e.lon ?? e.center.lon, via: "osm-name" } : null;
  if (!res && x.q) {
    for (const q of x.q.split("|")) {
      const a = await nomi(q);
      if (a) {
        res = { ...a, via: "nominatim-name" };
        break;
      }
    }
  }
  if (!res && x.addr) {
    const a = await nomi(`${x.addr}, 송파구, 서울`);
    if (a) res = { ...a, via: "nominatim-addr" };
  }
  if (!res && x.addr) {
    const road = x.addr.replace(/\s*\d+(-\d+)?.*$/, "");
    const a = await nomi(`${road}, 송파구, 서울`);
    if (a) res = { ...a, via: "nominatim-road" };
  }
  out.push({ id: x.id, name: x.name, ...res });
  console.log("결과", x.id, x.name, res ? `${res.lat.toFixed(6)},${res.lon.toFixed(6)} ${res.via} ${res.n ?? ""}` : "없음");
}
console.log("JSON_OUT " + JSON.stringify(out));
