/**
 * 지금 영업 중인 식당·카페 (소상공인시장진흥공단 상가(상권)정보, 공공데이터포털 15083033)
 *  - 전국 상가를 분기마다 새로 내는 파일. 활용 신청·키 없이 받고 이용허락범위 제한 없음(출처만 적음)
 *  - 상호·업종·주소·좌표만 있고 폐업 표시는 없음 → 지난 분기에 있던 가게가 이번에 없으면 문 닫은 것으로 봄
 * 지역 네모(src/data/areas.json) 둘레의 '음식' 업종만 남김.
 */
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
/** 같은 이름으로 볼 만한지: 한쪽이 다른 쪽을 품음 (두 글자 이름은 앞이 같거나 바로 그 자리일 때만) */
export function likeName(a, b, here = false) {
  const x = nameKey(a), y = nameKey(b);
  if (!x || !y) return false;
  const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  return s === l || (s.length >= 3 ? l.includes(s) : s.length === 2 && (here ? l.includes(s) : l.startsWith(s)));
}
/** 도로명 주소 → "종로구 우정국로 38-13" */
export function roadOf(addr) {
  const s = String(addr || "").replace(/((?:로|길))\s+(\d+(?:번|가|나|다|라)?길)/g, "$1$2");
  const m = s.match(/([가-힣][가-힣\d·]*(?:로|길))\s+(?:지하\s*)?(\d+(?:-\d+)?)(?!\d)/);
  if (!m) return "";
  const gu = [...s.slice(0, m.index).matchAll(/([가-힣]+(?:구|군|시))(?=\s)/g)].map((x) => x[1]).filter((x) => !/특별시|광역시/.test(x)).pop() ?? "";
  return `${gu} ${m[1]} ${m[2]}`.trim();
}

const COLS = { id: "상가업소번호", n: "상호명", br: "지점명", big: "상권업종대분류명", mid: "상권업종중분류명", kind: "상권업종소분류명", addr: "도로명주소", lon: "경도", lat: "위도" };

/** 받아서 읽기 → Shops. nth 1부터는 지난 판(포털에 남아 있을 때) */
export async function loadShops(areas, { dir, from, nth = 0, report = {} }) {
  const t0 = Date.now(), file = await openFile(SHOPS_PK, dir, { from, nth });
  Object.assign(report, { file: file.name, mb: Math.round(file.size / 1e6), got: Math.round((Date.now() - t0) / 1000), rows: 0, bad: 0, food: 0 });
  const rows = [];
  for (const f of await csvFiles(file)) {
    if (!SIDO.test(f.name) && f.name !== file.name) continue;
    let at = null, need = 0;
    for await (const c of f.rows()) {
      if (!at) {
        const head = c.map((h) => h.replace(/^\uFEFF/, "").trim());
        at = Object.fromEntries(Object.entries(COLS).map(([k, h]) => [k, head.indexOf(h)]));
        need = head.length;
        const miss = Object.keys(at).filter((k) => at[k] < 0);
        if (miss.length) throw new Error(`상가정보 칸 이름이 바뀜 (${miss}): ${head.join(",")}`);
        continue;
      }
      report.rows++;
      if (c.length < need) {
        report.bad++;
        continue;
      }
      if (c[at.big] !== "음식") continue;
      const p = { lat: +c[at.lat], lon: +c[at.lon] };
      if (!p.lat || !p.lon || !areas.some((a) => inBox(p, a.bbox, PAD))) continue;
      report.food++;
      rows.push({ id: c[at.id], n: [c[at.n], c[at.br]].map((x) => x.trim()).filter(Boolean).join(" "), mid: c[at.mid].trim(), kind: c[at.kind].trim(), road: roadOf(c[at.addr]), lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6) });
    }
  }
  report.took = Math.round((Date.now() - t0) / 1000);
  report.q = file.name.match(/20\d{4}/)?.[0] ?? "";
  return new Shops(rows, report.q);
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
