// 한 번만 쓰는 작업: OSM 건물 조각(building:part) 윤곽·높이를 로그로 찍음 (돌린 뒤 지움)
const M = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
const P = { lct: [35.1605, 129.169, 330], sebit: [37.5118, 126.9948, 260], ddp: [37.5667, 127.0095, 260], marine: [35.156, 129.145, 480], jagalchi: [35.0966, 129.0306, 180], light: [35.0525, 129.0925, 260], oryuk: [35.1005, 129.1245, 200], osulloc: [33.306, 126.2895, 220], seokchon: [37.5095, 127.1, 500], abai: [38.2015, 128.5945, 350] };
const wait = (t) => new Promise((r) => setTimeout(r, t));
for (const [id, [la, lo, r]] of Object.entries(P)) {
  const a = `(around:${r},${la},${lo})`;
  const q = `[out:json][timeout:90];(way["building"]${a};way["building:part"]${a};relation["building"]${a};relation["building:part"]${a};way["man_made"]${a};node["man_made"]${a};way["natural"="water"]${a};relation["natural"="water"]${a};way["bridge"]${a};way["tourism"]${a};node["tourism"]${a};);out geom;`;
  let j = null;
  for (let t = 0; t < 7 && !j; t++) {
    try {
      const s = await fetch(M[t % 3], { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "map-build" } });
      if (s.ok) j = await s.json();
      else await wait(8000);
    } catch { await wait(8000); }
  }
  if (!j) { console.log("MISS", id); continue; }
  const kx = 111320 * Math.cos((la * Math.PI) / 180), kz = 110574;
  const L = (g) => (g || []).map((p) => `${((p.lon - lo) * kx).toFixed(1)},${(-(p.lat - la) * kz).toFixed(1)}`).join(" ");
  for (const e of j.elements) {
    const t = e.tags || {}, keep = Object.entries(t).filter(([k]) => /^(name|name:en|building|building:.*|height|min_height|roof:.*|man_made|bridge|tourism|natural|levels|railway|highway)$/.test(k)).map(([k, v]) => `${k}=${v}`).join(";");
    if (e.type === "node") console.log("OSM", id, "n" + e.id, keep, "|", L([e]));
    else if (e.type === "way") console.log("OSM", id, "w" + e.id, keep, "|", L(e.geometry));
    else for (const m of e.members || []) if (m.geometry) console.log("OSM", id, "r" + e.id + ":" + m.role, keep, "|", L(m.geometry));
  }
  await wait(3000);
}
