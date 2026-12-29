/**
 * 지금 영업 중인 식당·카페 (소상공인시장진흥공단 상가(상권)정보, 공공데이터포털 15083033)
 *  - 전국 상가를 분기마다 새로 내는 파일. 활용 신청·키 없이 받고 이용허락범위 제한 없음(출처만 적음)
 *  - 상호·업종·주소·좌표만 있고 폐업 표시는 없음 → 지난 분기에 있던 가게가 이번에 없으면 문 닫은 것으로 봄
 * 지역 네모(src/data/areas.json) 둘레의 '음식' 업종만 남김.
 */
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { csvFiles, openFile } from "./openFile.mjs";

export const SHOPS_PK = "15083033";
export const SHOPS_SRC = "소상공인시장진흥공단 상가(상권)정보 (공공데이터포털)";
const PAD = 0.0018; // 네모 둘레 여유 (약 200m)
const SIDO = /서울|부산|강원|제주/;

export const distM = (a, b) => Math.hypot((a.lon - b.lon) * 111320 * Math.cos((a.lat * Math.PI) / 180), (a.lat - b.lat) * 110574);
export const inBox = (p, [s, w, n, e], pad = 0) => p.lat >= s - pad && p.lat <= n + pad && p.lon >= w - pad && p.lon <= e + pad;

/** 이름 견주기용: 괄호·띄어쓰기·법인 표시·지점 말을 떼고 소문자로 */
export const nameKey = (s) => {
  const k = String(s || "")
    .normalize("NFKC")
    .replace(/\(주\)|주식회사|유한회사/g, "")
    .replace(/\([^)]*\)|\[[^\]]*\]/g, "")
    .replace(/[\s·.,'’‘"“”\-_&+/!~*:]/g, "")
    .toLowerCase();
  return k.replace(/(본점|본관|별관|직영점|분점|지점|\d+호점)$/, "") || k;
};
// 동네·역 이름뿐인 상호 ('인사동'은 '인사동그집'이 아님)
const TOWN = /^(인사동|북촌|서촌|종로|명동|을지로|충무로|홍대|신촌|이태원|한남동?|성수동?|잠실|강남|서초|압구정동?|청담동?|신사동?|여의도|용산|동대문|남대문|경복궁|경희궁|광화문|대학로|망원동?|연남동?|합정|해운대|광안리|남포동?|서면|송정|기장|영도|동래|센텀|속초|강릉|양양|주문진|경포|안목|제주|서귀포|성산|애월|함덕|협재|중문|표선|우도|비자|올레)(시장|역|거리|골목|본점)?$|시장$|거리$/;
/** 같은 가게로 볼 만한지: 이름이 같거나, 짧은 쪽이 긴 쪽의 절반은 되면서 들어 있음 (바로 그 자리면 조금 느슨하게) */
export function likeName(a, b, here = false) {
  const x = nameKey(a), y = nameKey(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  if (s.length < 2 || TOWN.test(s) || !l.includes(s)) return false;
  return here ? s.length >= 3 || s.length / l.length >= 0.3 : s.length >= 5 || s.length / l.length >= 0.5;
}
/** 도로명 주소 → "종로구 우정국로 38-13" */
export function roadOf(addr) {
  const s = String(addr || "").replace(/((?:로|길))\s+(\d+(?:번|가|나|다|라)?길)/g, "$1$2");
  const m = s.match(/([가-힣][가-힣\d·]*(?:로|길))\s+(?:지하\s*)?(\d+(?:-\d+)?)(?!\d)/);
  if (!m) return "";
  const gu = [...s.slice(0, m.index).matchAll(/([가-힣]+(?:구|군|시))(?=\s)/g)].map((x) => x[1]).filter((x) => !/특별시|광역시/.test(x)).pop() ?? "";
  return `${gu} ${m[1]} ${m[2]}`.trim();
}

/** 지번 주소 → "중구 태평로1가 84" (행정동 '거여1동'·'응암제3동'은 법정동 이름으로) */
export function lotOf(addr) {
  const s = String(addr || ""), m = s.match(/([가-힣]+(?:동\d+가|\d*가|제?\d*동|리))\s+(산\s*)?(\d+(?:-\d+)?)(?![\d가-힣]*(?:층|호))/);
  if (!m) return "";
  const gu = [...s.matchAll(/([가-힣]+(?:구|군|시))(?=\s|$)/g)].map((x) => x[1]).filter((x) => !/특별시|광역시/.test(x)).pop() ?? "";
  // 제주시 원도심은 법정동 이름이 '일도이동'처럼 한글 숫자
  const old = m[1].match(/^(일도|이도|삼도|용담|화북|삼양|외도|이호|도두)([1-5])동$/);
  const dong = gu === "제주시" && old ? `${old[1]}${"일이삼사오"[old[2] - 1]}동` : m[1].replace(/제?\d+동$/, "동");
  return `${gu} ${dong} ${m[2] ? "산" : ""}${m[3]}`.trim();
}

const COLS = { id: "상가업소번호", n: "상호명", br: "지점명", big: "상권업종대분류명", mid: "상권업종중분류명", kind: "상권업종소분류명", addr: "도로명주소", lon: "경도", lat: "위도" };

/** 받아서 읽기 → Shops. nth 1부터는 지난 판(포털에 남아 있을 때) */
export async function loadShops(areas, { dir, from, nth = 0, report = {}, also, roads = [] }) {
  const t0 = Date.now(), file = await openFile(SHOPS_PK, dir, { from, nth });
  Object.assign(report, { file: file.name, mb: Math.round(file.size / 1e6), got: Math.round((Date.now() - t0) / 1000), rows: 0, bad: 0, food: 0 });
  const rows = [], streets = new Set(roads.map((r) => roadOf(r).replace(/ [\d-]+$/, ""))), doors = new Map();
  for (const f of await csvFiles(file)) {
    if (!SIDO.test(f.name) && f.name !== file.name) continue;
    let at = null, need = 0;
    for await (const c of f.rows()) {
      if (!at) {
        const head = c.map((h) => h.replace(/^\uFEFF/, "").trim());
        at = Object.fromEntries(Object.entries(COLS).map(([k, h]) => [k, head.indexOf(h)]));
        need = head.length;
        const lot = head.indexOf("지번주소"); // 없어도 되는 칸 (고른 식당 찾기에서만 씀)
        if (lot >= 0) at.lot = lot;
        const miss = Object.keys(at).filter((k) => at[k] < 0);
        if (miss.length) throw new Error(`상가정보 칸 이름이 바뀜 (${miss}): ${head.join(",")}`);
        continue;
      }
      report.rows++;
      if (c.length < need) {
        report.bad++;
        continue;
      }
      if (streets.size) {
        // roads = 새 가게 주소들: 그 길의 건물 번호마다 좌표 (업종과 상관없이 자리만)
        const door = roadOf(c[at.addr]);
        if (+c[at.lat] && streets.has(door.replace(/ [\d-]+$/, ""))) doors.set(door, { lat: +(+c[at.lat]).toFixed(6), lon: +(+c[at.lon]).toFixed(6) });
      }
      if (c[at.big] !== "음식" && !also?.test(c[at.kind])) continue; // also = 음식점 말고도 볼 업종 (빵·과자 소매 등)
      const p = { lat: +c[at.lat], lon: +c[at.lon] };
      if (!p.lat || !p.lon || !areas.some((a) => inBox(p, a.bbox, PAD))) continue;
      report.food++;
      rows.push({ id: c[at.id], n: [c[at.n], c[at.br]].map((x) => x.trim()).filter(Boolean).join(" "), mid: c[at.mid].trim(), kind: c[at.kind].trim(), road: roadOf(c[at.addr]), ...(at.lot >= 0 ? { lot: lotOf(c[at.lot]) } : {}), lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6) });
    }
  }
  report.took = Math.round((Date.now() - t0) / 1000);
  report.q = file.name.match(/20\d{4}/)?.[0] ?? "";
  return Object.assign(new Shops(rows, report.q), { file, doors });
}

const CELL = 0.002;
export class Shops {
  constructor(rows, q) {
    this.rows = rows;
    this.q = q;
    this.ids = new Map(rows.map((r) => [r.id, r]));
    this.grid = new Map();
    this.roads = new Map();
    const put = (m, k, v) => (m.get(k) ?? m.set(k, []).get(k)).push(v);
    for (const r of rows) {
      put(this.grid, `${Math.floor(r.lat / CELL)},${Math.floor(r.lon / CELL)}`, r);
      if (r.road) put(this.roads, r.road, r);
    }
  }
  /** 도로명 주소의 자리: 같은 건물, 없으면 같은 길에서 번호가 4 안인 옆 건물 (건물 번호 2 = 길로 20m), 그것도 없으면 앞뒤 번호 사이를 번호대로 나눈 자리 */
  door(addr) {
    const road = roadOf(addr), hit = this.doors?.get(road);
    if (hit) return { ...hit, off: 0 };
    const cut = (r) => [r.replace(/ [\d-]+$/, ""), +(r.match(/ (\d+)(?:-\d+)?$/)?.[1] ?? NaN)], [st, no] = cut(road);
    const side = [...(this.doors ?? [])].map(([r, p]) => ({ p, r: cut(r) })).filter((x) => x.r[0] === st).map((x) => ({ ...x.p, off: Math.abs(x.r[1] - no) + ((x.r[1] - no) % 2 ? 0.5 : 0) })).sort((a, b) => a.off - b.off)[0];
    if (side && side.off <= 4) return side;
    const all = [...(this.doors ?? [])].map(([r, p]) => ({ ...p, no: cut(r)[1], st: cut(r)[0] })).filter((x) => x.st === st && Math.abs(x.no - no) <= 14).sort((a, b) => Math.abs(a.no - no) - Math.abs(b.no - no));
    // 되도록 같은 쪽(홀·짝) 번호끼리
    const pick = (f) => all.find((x) => f(x) && !((x.no - no) % 2)) ?? all.find(f), a = pick((x) => x.no < no), b = pick((x) => x.no > no);
    if (!a || !b) return null;
    const t = (no - a.no) / (b.no - a.no);
    return { lat: +(a.lat + (b.lat - a.lat) * t).toFixed(6), lon: +(a.lon + (b.lon - a.lon) * t).toFixed(6), off: `${a.no}~${b.no} 사이` };
  }
  near(p, m) {
    const out = [], a = Math.floor(p.lat / CELL), b = Math.floor(p.lon / CELL);
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const r of this.grid.get(`${i},${j}`) ?? []) if (distM(p, r) <= m) out.push(r);
    return out;
  }
  /** 우리 지도의 가게를 이 자료에서 찾기: 같은 주소나 150m 안의 비슷한 이름 (가장 가까운 것) */
  find(p, names, addr) {
    const rk = roadOf(addr), here = [...(this.roads.get(rk) ?? []), ...this.near(p, 150)];
    return here.filter((r) => names.some((n) => likeName(r.n, n, distM(p, r) < 40))).sort((a, b) => distM(p, a) - distM(p, b))[0];
  }
}

// ───────── 문 닫은 곳 (scripts/build-shops.mjs가 분기마다 견주어 만듦) · 영업이 확인된 곳

const HERE = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f, d) => readFile(join(HERE, f), "utf8").then(JSON.parse, () => d);
/** 문 닫은 곳의 id — 수집기들은 이 id를 목록에서 뺌 */
export const closedIds = async () => new Set(Object.keys((await read("shops-closed.json", {})).items ?? {}));
/** 지난번에 영업을 확인한 곳 { 장소 id: 상가업소번호 } */
export const seenIds = async () => (await read("shops-seen.json", {})).ids ?? {};

/** 우리 지도 가게의 상가정보 업종 { 장소 id: "돼지고기 구이/찜" } — 요리 분류(build-foodkinds)가 씀. 지난 것에 더함 */
export async function saveShopKinds(kinds, { fresh = false } = {}) {
  const all = { ...(fresh ? {} : await read("shops-kind.json", {})), ...kinds };
  const rows = Object.entries(all).filter(([id, k]) => k && id !== "~").sort(([a], [b]) => (a < b ? -1 : 1));
  await writeFile(join(HERE, "shops-kind.json"), `{\n${rows.map(([id, k]) => `${JSON.stringify(id)}:${JSON.stringify(k)}`).join(",\n")},\n"~":""\n}\n`);
}

/**
 * 수집기용: 받지 못하면 null (그때는 지난번에 확인한 것으로).
 * GitHub에서는 build-shops가 받은 파일을 SHOPS_KEEP 폴더(작업끼리 나눠 쓰는 캐시)에 두고, 식당·카페 수집기는 그것을 씀 —
 * 자료 사이트에 아예 연결이 안 되는 서버가 걸릴 때가 있어서. fresh = 새로 받아 보고, 안 되면 둔 파일로
 */
export async function tryShops(areas, report, { fresh = false, roads } = {}) {
  const arg = process.argv.indexOf("--shops"), from = arg > 0 ? process.argv[arg + 1] : undefined, keep = process.env.SHOPS_KEEP;
  if (process.argv.includes("--input") && !from) return null; // 오프라인 시험
  const kept = !from && keep && (await readdir(keep).catch(() => [])).some((f) => f.startsWith(SHOPS_PK)) ? keep : undefined;
  const why = [];
  for (const use of from ? [from] : !kept ? ["new"] : fresh ? ["new", kept] : [kept, "new"]) {
    try {
      const shops = await loadShops(areas, { dir: join(tmpdir(), "shops"), from: use === "new" ? undefined : use, report, roads });
      if (keep && use === "new") await keepFile(keep, shops.file);
      return shops;
    } catch (e) {
      why.push(String(e.message).slice(0, 160));
      report.error = `상가정보를 못 받음: ${why.join(" / ")}`;
    }
  }
  return null;
}
async function keepFile(dir, file) {
  const day = file.name.match(/20\d{6}/)?.[0];
  if (!day) return;
  await rm(dir, { recursive: true, force: true }); // 지난 판
  await mkdir(dir, { recursive: true });
  await copyFile(file.path, join(dir, `${SHOPS_PK}_${day}.zip`));
}

const ODD = /\/|^[^(]*\)|\([^)]*$/; // 업종을 이름 칸에 적었거나 괄호가 깨진 것
/**
 * 가게가 드문 지역 채우기: 영업 중인 곳 가운데 고를 만한 곳을 점수(score, 0보다 작으면 안 씀) 순으로 need곳.
 * 이미 있는 가게(have: 이름·자리)와 같은 곳은 빼고, 한 건물·골목에 몰리지 않게 100m 안에는 셋까지.
 */
export function fillArea(shops, area, have, need, score) {
  if (need <= 0) return [];
  const near = have.filter((h) => inBox(h, area.bbox, PAD));
  // 여러 곳에 같은 이름이 있으면 체인이거나 흔한 이름이라 찾아가기 어려움
  shops.many ??= shops.rows.reduce((m, r) => m.set(nameKey(r.n), (m.get(nameKey(r.n)) ?? 0) + 1), new Map());
  const cand = shops.rows
    .filter((r) => inBox(r, area.bbox) && shops.many.get(nameKey(r.n)) <= 3 && /[가-힣]{2}/.test(r.n) && !ODD.test(r.n) && !TOWN.test(nameKey(r.n)))
    .map((r) => ({ r, s: score(r) + (r.id.slice(6, 14) <= "20220831" ? 1 : 0) }))
    .filter((c) => c.s > 0 && !near.some((h) => distM(h, c.r) < 200 && h.names.some((n) => likeName(n, c.r.n, distM(h, c.r) < 40))))
    .sort((a, b) => b.s - a.s || (a.r.id < b.r.id ? -1 : 1));
  const out = [];
  for (const { r } of cand) {
    if (out.length >= need) break;
    if (out.some((o) => nameKey(o.n) === nameKey(r.n)) || out.filter((o) => distM(o, r) < 100).length >= 3) continue;
    out.push(r);
  }
  return out;
}

/** 우리 지도에 이미 있는 먹거리·카페 핀 (관광공사·미쉐린·방문할 가치·유튜버) → [{ names, lat, lon, cat, k 요리 분류 }] */
export async function foodPins() {
  const out = [], pub = (f, d) => read(`../public/${f}`, d);
  const kinds = await pub("foodkinds.json", {});
  const add = (list, cat) => list.forEach((p) => out.push({ id: p.id, names: [p.n?.ko, p.n?.en].filter(Boolean), lat: p.lat, lon: p.lon, cat: p.cat ?? p.c ?? cat, k: kinds[p.id] }));
  for (const f of (await readdir(join(HERE, "../public/places")).catch(() => [])).filter((x) => x.endsWith(".json"))) add((await pub(`places/${f}`, { places: [] })).places.filter((p) => p.c === "food" || p.c === "cafe"));
  for (const f of ["michelin", "legacy", "youtubers"]) add((await pub(`${f}.json`, { items: [] })).items, "food");
  return out;
}
