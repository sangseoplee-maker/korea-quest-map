// 한 번만 쓰는 좌표 찾기: 이름(OSM 장소) → 주소(Nominatim) 순서로 시도하고 결과를 로그로만 출력 (저장하지 않음)
// GEO_BBOX: "남,서,북,동"  GEO_LIST: [{id,name,osm?,q?,addr?}]  GEO_DUMP=1 이면 범위 안 이름 있는 식당·카페·볼거리도 출력
const LIST = JSON.parse(process.env.GEO_LIST || "[]");
const BB = (process.env.GEO_BBOX || "37.503,127.043,37.519,127.068").split(",").map(Number);
const UA = { "user-agent": "korea-quest-map/0.1 (one-off geocode)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function overpass(q) {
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
  return j[0] ? { lat: +j[0].lat, lon: +j[0].lon, t: j[0].type, n: j[0].display_name.slice(0, 70) } : null;
}
const ll = (e) => [e.lat ?? e.center?.lat, e.lon ?? e.center?.lon];
const kind = (t) => t.amenity || t.shop || t.tourism || t.historic || t.leisure || t.building || "";
if (process.env.GEO_DUMP === "1") {
  const q = `[out:json][timeout:90];(nwr["name"]["amenity"~"restaurant|cafe|fast_food|bar|pub|theatre|cinema|arts_centre|library|place_of_worship"](${BB.join(",")});nwr["name"]["tourism"](${BB.join(",")});nwr["name"]["historic"](${BB.join(",")});nwr["name"]["shop"~"mall|department_store"](${BB.join(",")});nwr["name"]["leisure"~"park"](${BB.join(",")}););out center tags;`;
  const all = await overpass(q);
  console.log("DUMP", all.length);
  for (const e of all) {
    const t = e.tags || {};
    const [la, lo] = ll(e);
    console.log(`  D|${kind(t)}|${t.cuisine || ""}|${t.name}|${t["name:en"] || ""}|${la?.toFixed(6)},${lo?.toFixed(6)}`);
  }
}
if (LIST.length) {
  const re = LIST.map((x) => (x.osm || x.name).replace(/[.*+?^${}()[\]\\]/g, "")).join("|");
  const els = await overpass(`[out:json][timeout:60];(nwr["name"~"${re}"](${BB.join(",")}););out center tags;`);
  console.log("OSM 이름 일치 후보", els.length);
  for (const e of els) console.log("  OSM", e.tags?.name, ...ll(e), kind(e.tags || {}));
  const out = [];
  for (const x of LIST) {
    const keys = (x.osm || x.name).split("|");
    const e = els.find((e) => e.tags?.name && keys.some((k) => e.tags.name.includes(k) || k.includes(e.tags.name)));
    let res = e ? { lat: ll(e)[0], lon: ll(e)[1], via: "osm-name " + e.tags.name } : null;
    for (const q of (x.q || "").split("|").filter(Boolean)) {
      if (res) break;
      const a = await nomi(q);
      if (a) res = { ...a, via: "nominatim-name" };
    }
    if (!res && x.addr) {
      const a = await nomi(`${x.addr}, 강남구, 서울`);
      if (a) res = { ...a, via: "nominatim-addr" };
    }
    out.push({ id: x.id, name: x.name, ...res });
    console.log("결과", x.id, x.name, res ? `${res.lat.toFixed(6)},${res.lon.toFixed(6)} ${res.via} ${res.n ?? ""}` : "없음");
  }
  console.log("JSON_OUT " + JSON.stringify(out));
}
