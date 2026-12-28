/**
 * 식당·카페 인허가 자료 (행정안전부, 공공데이터포털 파일 — 활용 신청·키 없이 받음, 매일 새로 나옴)
 *  - 15045016 식품_일반음식점, 15006730 식품_휴게음식점 (이용허락범위 제한 없음, 출처만 적음)
 * 가게마다 인허가일자·영업/폐업·폐업일자·좌표가 있어, 우리 지도 가게가 아직 하는지 가리고
 * 가게가 드문 지역에 넣을 곳을 찾는 데 씀. 지역 네모(src/data/areas.json) 둘레만 남김.
 */
import { csvFiles, openFile } from "./openFile.mjs";
import { from5174 } from "./tm5174.mjs";

export const LICENCE_FILES = { food: "15045016", snack: "15006730" };
export const LICENCE_SRC = "행정안전부 식품 인허가 정보 (공공데이터포털)";

const RAD = 0.0018; // 네모 둘레 여유 (약 200m)
export const distM = (a, b) => Math.hypot((a.lon - b.lon) * 111320 * Math.cos((a.lat * Math.PI) / 180), (a.lat - b.lat) * 110574);

/** 이름 견주기용: 괄호·띄어쓰기·법인 표시를 떼고 소문자로 */
export const nameKey = (s) =>
  String(s || "")
    .normalize("NFKC")
    .replace(/\(주\)|㈜|주식회사|유한회사/g, "")
    .replace(/\([^)]*\)|\[[^\]]*\]/g, "")
    .replace(/[\s·.,'’‘"“”\-_&+/!~*:]/g, "")
    .toLowerCase();
/** 지점 이름까지 뗌 ("하동관명동본점" → "하동관명동"은 안 되게 '본점·직영점·점'만) */
const bare = (k) => k.replace(/(본점|본관|별관|직영점|분점|지점|1호점|2호점|\d+호점)$/, "") || k;

export function sameName(a, b) {
  const x = bare(nameKey(a)), y = bare(nameKey(b));
  return !!x && x === y;
}
/** 느슨하게 같은 이름: 한쪽이 다른 쪽을 품음 (두 글자 이름은 앞이 같을 때만) */
export function likeName(a, b) {
  const x = bare(nameKey(a)), y = bare(nameKey(b));
  if (!x || !y) return false;
  if (x === y) return true;
  const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  if (s.length >= 3) return l.includes(s);
  return s.length === 2 && l.startsWith(s);
}

/** 도로명 주소 → "종로구 우정국로 38-13" 꼴 열쇠 */
export function roadKey(addr) {
  const s = String(addr || "").replace(/((?:로|길))\s+(\d+(?:번|가|나|다|라)?길)/g, "$1$2");
  const gu = s.match(/([가-힣]+(?:구|군))(?=\s)/)?.[1] ?? s.match(/([가-힣]+시)(?=\s)(?!.*[가-힣]+시\s)/)?.[1] ?? "";
  const m = s.match(/([가-힣][가-힣\d·]*(?:로|길))\s+(?:지하\s*)?(\d+(?:-\d+)?)(?!\d)/);
  return m ? `${gu} ${m[1]} ${m[2]}`.trim() : "";
}

const COL = {
  name: /^사업장명$/,
  id: /^관리번호$/,
  open: /^인허가일자$/,
  state: /^영업상태(구분)?명$/,
  detail: /^상세영업상태명$/,
  shut: /^폐업일자$/,
  road: /^도로명(전체)?주소$/,
  lot: /^(소재지전체|지번)주소$/,
  kind: /^업태구분명$/,
  x: /^좌표정보\s*\(?\s*x/i,
  y: /^좌표정보\s*\(?\s*y/i,
  seen: /^(데이터갱신일자|데이터갱신시점|최종수정(시점|일자))$/,
};
const day = (s) => {
  const m = String(s || "").match(/^(\d{4})-?(\d{2})-?(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : "";
};

export async function loadLicence(areas, { dir, from, report = {} }) {
  const rows = [];
  for (const [src, pk] of Object.entries(LICENCE_FILES)) {
    const t0 = Date.now(), file = await openFile(pk, dir, from), r = (report[src] = { file: file.name, mb: +(file.size / 1e6).toFixed(1), down: Math.round((Date.now() - t0) / 1000), csv: [], rows: 0, kept: 0, bad: 0, newest: "" });
    for (const f of await csvFiles(file)) {
      let head = null, at = {}, need = 0;
      for await (const c of f.rows()) {
        if (!head) {
          head = c.map((h) => h.replace(/^\uFEFF/, "").trim());
          for (const [k, re] of Object.entries(COL)) at[k] = head.findIndex((h) => re.test(h));
          need = head.length;
          r.csv.push({ name: f.name, head });
          for (const k of ["name", "state", "x", "y"]) if (at[k] < 0) throw new Error(`${pk} 칸 이름이 바뀜 (${k}): ${head.join(",")}`);
          continue;
        }
        r.rows++;
        if (c.length < need) {
          r.bad++;
          continue;
        }
        const g = (k) => (at[k] < 0 ? "" : (c[at[k]] || "").trim());
        const seen = day(g("seen"));
        if (seen > r.newest && seen < "2100") r.newest = seen;
        const x = parseFloat(g("x")), y = parseFloat(g("y"));
        if (!(x > 0) || !(y !== 0) || !Number.isFinite(y)) continue;
        const p = from5174(x, y);
        const near = areas.filter(({ bbox: [s, w, n, e] }) => p.lat >= s - RAD && p.lat <= n + RAD && p.lon >= w - RAD && p.lon <= e + RAD);
        if (!near.length) continue;
        r.kept++;
        rows.push({ src, id: g("id"), n: g("name"), on: /영업|정상/.test(g("state")) && !/폐업|취소|말소|만료/.test(g("state")), st: g("detail") || g("state"), open: day(g("open")), shut: day(g("shut")), kind: g("kind"), road: roadKey(g("road")), addr: g("road") || g("lot"), lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6) });
      }
    }
    r.took = Math.round((Date.now() - t0) / 1000);
  }
  return new Licence(rows);
}

const CELL = 0.002;
export class Licence {
  constructor(rows) {
    this.rows = rows;
    this.grid = new Map();
    this.byRoad = new Map();
    this.byName = new Map();
    const put = (m, k, v) => (m.get(k) ?? m.set(k, []).get(k)).push(v);
    for (const r of rows) {
      put(this.grid, `${Math.floor(r.lat / CELL)},${Math.floor(r.lon / CELL)}`, r);
      if (r.road) put(this.byRoad, r.road, r);
      put(this.byName, bare(nameKey(r.n)), r);
    }
  }
  near(p, m) {
    const out = [], a = Math.floor(p.lat / CELL), b = Math.floor(p.lon / CELL);
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const r of this.grid.get(`${i},${j}`) ?? []) if (distM(p, r) <= m) out.push(r);
    return out;
  }
  /**
   * 아직 하는 가게인지: open(하고 있음) · shut(폐업 신고됨) · moved(다른 자리에서 하고 있음) · ""(알 수 없음)
   * '폐업'은 이름이 똑같은 폐업 기록이 같은 자리에 있고, 비슷한 이름으로 하고 있는 가게가 둘레에 하나도 없을 때만.
   */
  judge(p, names, addr) {
    const rk = roadKey(addr), near = this.near(p, 150), here = rk ? [...new Set([...near, ...(this.byRoad.get(rk) ?? [])])] : near;
    const alive = here.find((r) => r.on && names.some((n) => likeName(r.n, n)));
    if (alive) return { state: "open", r: alive };
    const dead = here.filter((r) => !r.on && r.shut && names.some((n) => sameName(r.n, n)) && (distM(p, r) <= 70 || (rk && r.road === rk))).sort((a, b) => (a.shut < b.shut ? 1 : -1))[0];
    if (!dead) return { state: "" };
    const other = names.flatMap((n) => (nameKey(n).length >= 4 ? (this.byName.get(bare(nameKey(n))) ?? []) : [])).find((r) => r.on && distM(p, r) < 3000 && r.open >= dead.open);
    if (other) return { state: "moved", r: dead, to: other };
    return { state: "shut", r: dead };
  }
}
