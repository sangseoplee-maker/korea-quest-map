/** 하루 추천·추천 장소·오래된 집에 붙일 사진 주소 → src/data/spotPhotos.json
 *    node scripts/spot-photos.mjs
 *  public/places(한국관광공사 TourAPI)의 대표 사진 주소만 이름·거리로 짝지어 적음 (사진 파일은 저장하지 않음).
 *  장소를 더하거나 하루 추천을 고친 뒤 다시 돌릴 것. 짝을 못 찾은 곳은 아래에 찍히고, 앱에서는 색 판으로 보임 → photoExtra.json에 자유 이용 사진을 더할 것 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8"), json = (f) => JSON.parse(read(f));
const HOST = "https://tong.visitkorea.or.kr/cms/"; // 아래 resource/ 와 resource_photo/ 두 묶음
/** 이름이 달라 저절로 못 찾는 곳: 우리 id → 관광공사 id (null = 맞는 사진 없음) */
const SAME = json("src/data/spotPhotoSame.json");

const T = [];
for (const f of fs.readdirSync(path.join(ROOT, "public/places")).filter((f) => f.endsWith(".json"))) for (const p of json(`public/places/${f}`).places) if (p.img?.startsWith(HOST)) T.push(p);
const byId = new Map(T.map((p) => [p.id, p]));
const sq = (s = "") => s.replace(/[(（\[][^)）\]]*[)）\]]/g, "").replace(/[\s·・.,'’\-]/g, "").toLowerCase();
const dist = (a, b) => Math.hypot((a.lat - b.lat) * 110540, (a.lon - b.lon) * 111320 * Math.cos((a.lat * Math.PI) / 180));

const want = new Map();
for (const m of read("src/lib/places.ts").matchAll(/id: "([^"]+)"[\s\S]*?ko: "([^"]+)"[\s\S]*?lat: ([\d.]+), lon: ([\d.]+)/g)) want.set(m[1], { n: m[2], lat: +m[3], lon: +m[4] });
for (const m of read("src/lib/places.ts").matchAll(/id: "([^"]+)"[^{}]*?lat: ([\d.]+), lon: ([\d.]+)[\s\S]*?ko: "([^"]+)"/g)) want.set(m[1], { n: m[4], lat: +m[2], lon: +m[3] });
for (const [id, s] of Object.entries(json("src/data/planSpots.json"))) want.set(id, { n: s[3], lat: s[0], lon: s[1] });
for (const m of read("src/lib/foodStreets.ts").matchAll(/id: "(fs-[^"]+)",(?: tour: "([^"]+)",)? lat: ([\d.]+), lon: ([\d.]+),\s*name: \{ ko: "([^"]+)"/g)) want.set(m[1], { n: m[5], lat: +m[3], lon: +m[4], tour: m[2] });
const v = json("src/data/venues.json");
for (const x of Array.isArray(v) ? v : v.venues) want.set(`v-${x.id}`, { n: x.name?.ko ?? x.ko, lat: x.lat, lon: x.lon });
const old = new Set();
for (const x of json("public/legacy.json").items) if (x.y && x.y < 1990) want.set(x.id, { n: x.n.ko, lat: x.lat, lon: x.lon }), old.add(x.id);

// 지역 대표 사진(area:지역)과 포스터가 없는 행사 사진(ev:행사 id): spotPhotoSame.json에 관광공사 id를 적어 둠
for (const k of Object.keys(SAME)) if (/^(area|ev):/.test(k)) want.set(k, { n: k, lat: 0, lon: 0 });

/** 관광공사에 사진이 없는 곳: 위키미디어 공용 등 자유 이용 사진 (public/photos, 작가·라이선스는 src/data/photoExtra.json) */
const EXTRA = json("src/data/photoExtra.json").spots;
/** 한 번 고른 사진은 그대로 둠 (관광공사 목록이 날마다 바뀌어 숭례문이 '숭례문수입상가' 사진으로 바뀌던 것). 바꾸려면 spotPhotoSame.json에 적을 것 */
const KEEP = json("src/data/spotPhotos.json");
const out = {}, miss = [];
for (const [id, w] of want) {
  if (EXTRA[id]) continue;
  if (!(id in SAME) && KEEP[id]) {
    out[id] = KEEP[id];
    continue;
  }
  let p = byId.get(SAME[id]) ?? byId.get(id) ?? byId.get(w.tour);
  if (!p && SAME[id] !== null) {
    const a = sq(w.n), hit = T.filter((t) => t.ct !== 15).map((t) => ({ t, k: sq(t.n.ko), d: dist(w, t) })).filter(({ k, d }) => (k === a ? d < 1500 : a.length >= 3 && k.length >= 3 && (k.includes(a) || a.includes(k)) && d < (old.has(id) ? 120 : 500)));
    // 이름이 꼭 같은 곳 → 가게·행사가 아닌 곳 → 가까운 곳
    hit.sort((x, y) => (y.k === a) - (x.k === a) || Math.abs(x.k.length - a.length) - Math.abs(y.k.length - a.length) || x.d - y.d);
    p = hit[0]?.t;
  }
  if (p) out[id] = p.img.slice(HOST.length);
  else if (!old.has(id)) miss.push(`${id}(${w.n})`);
}
fs.writeFileSync(path.join(ROOT, "src/data/spotPhotos.json"), JSON.stringify(Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)))) + "\n");
// 하루 추천에 쓰는 곳 가운데 못 찾은 것
const plan = new Set([...read("src/lib/dayPlans.ts").matchAll(/^\s+"([^"]+)",$/gm)].flatMap((m) => m[1].split(" ").slice(1).map((w) => w.slice(w.indexOf(":") + 1))));
console.log(`사진 ${Object.keys(out).length} + ${Object.keys(EXTRA).length} / ${want.size}, 하루 추천 ${[...plan].filter((i) => out[i] || EXTRA[i]).length} / ${plan.size}`);
console.log("하루 추천인데 없음:", [...plan].filter((i) => !out[i] && !EXTRA[i]).map((i) => `${i}(${want.get(i)?.n ?? "?"})`).join(", "));
if (process.argv[2]) console.log("그 밖:", miss.join(", "));
