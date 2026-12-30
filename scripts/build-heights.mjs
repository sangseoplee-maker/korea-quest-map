/**
 * 건물 높이 자료 만들기: 건축물대장 표제부(층수·높이)를 지도 위 자리로 → scripts/heights/<지역>.json
 *  - 대장에는 좌표가 없어, 좌표와 필지 번호가 같이 있는 상가정보(15083033)로 필지 자리를 찾음 (가게 이름은 쓰지도 남기지도 않음)
 *  - 가게가 없는 건물(주택 등)을 위해 법정동마다 '바닥 넓이별 층수 분포'도 같이 적음
 *  - 가게가 없는 필지는 도로명 건물번호로 자리를 어림: 번호 2 = 길로 20m, 홀·짝이 길 양쪽이라 같은 쪽 앞뒤 번호 사이를 나눔
 * 중간 자료라 저장소에는 올리지 않음. build-areas가 같은 작업 안에서 이 파일을 읽어 건물마다 높이를 정함(scripts/lib/realHeights.mjs).
 *
 *   node scripts/build-heights.mjs [--ledger <표제부.zip>] [--seoul <서울.csv>] [--shops <폴더>]
 * GitHub에서는 받은 파일을 LEDGER_KEEP·SHOPS_KEEP 폴더(캐시)에 둠.
 */
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { roadCode, codeLot, fetchLedger, fetchSeoul, ledgerRows, nameLot, seoulRows } from "./lib/ledger.mjs";
import { csvFiles, openFile } from "./lib/openFile.mjs";
import { EDGES, metres } from "./lib/realHeights.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const areas = JSON.parse(await readFile(join(HERE, "../src/data/areas.json"), "utf8"));
const has = (p) => stat(p).then((s) => s.size > 1e6, () => false);
const t0 = Date.now(), lap = () => Math.round((Date.now() - t0) / 1000) + "초";
const report = { made: new Date().toISOString().slice(0, 10) };

// ── 1. 대장 파일 (전국 → 안 되면 지난달 것 → 서울만)
const keep = process.env.LEDGER_KEEP || join(tmpdir(), "ledger"), month = new Date().toISOString().slice(0, 7);
await mkdir(keep, { recursive: true });
let zip = arg("--ledger"), seoul = arg("--seoul");
if (!zip && !seoul) {
  zip = join(keep, "ledger.zip");
  const was = await readFile(join(keep, "month"), "utf8").catch(() => "");
  if (!(await has(zip)) || was !== month) {
    try {
      const f = await fetchLedger(keep);
      report.ledger = `${f.id} ${f.mb}MB`;
      await writeFile(join(keep, "month"), month);
    } catch (e) {
      report.ledgerError = e.message.slice(0, 200);
      console.warn(`전국 표제부를 못 받음: ${e.message}`);
    }
  }
  if (!(await has(zip))) {
    zip = undefined;
    seoul = join(keep, "seoul.csv");
    if (!(await has(seoul))) report.seoul = `${(await fetchSeoul(keep)).mb}MB`;
  }
}
console.log(`대장: ${zip ?? seoul} (${lap()})`);
const byCode = !!zip;

// ── 2. 필지 자리 (상가정보)
const PAD = 0.0004;
const doors = new Map(); // 도로명코드 → 건물번호(본번) → [위도, 경도, 몇 곳]
const lots = new Map(); // 필지 → { at: [[위도, 경도]…], in: 지역 번호들, dong }
{
  const kept = process.env.SHOPS_KEEP, from = arg("--shops") ?? (kept && (await readdir(kept).catch(() => [])).some((f) => f.startsWith("15083033")) ? kept : undefined);
  const file = await openFile("15083033", join(tmpdir(), "shops"), { from });
  const COLS = { code: "지번코드", sido: "시도명", gu: "시군구명", dong: "법정동명", san: "대지구분명", bon: "지번본번지", bu: "지번부번지", lon: "경도", lat: "위도", road: "도로명코드", no: "건물본번지", no2: "건물부번지" };
  for (const f of await csvFiles(file)) {
    if (!/서울|부산|강원|제주/.test(f.name) && f.name !== file.name) continue;
    let at = null;
    for await (const c of f.rows()) {
      if (!at) {
        const head = c.map((h) => h.replace(/^\uFEFF/, "").trim());
        at = Object.fromEntries(Object.entries(COLS).map(([k, h]) => [k, head.indexOf(h)]));
        const miss = Object.keys(at).filter((k) => at[k] < 0);
        if (miss.length) throw new Error(`상가정보 칸 이름이 바뀜 (${miss}): ${head.join(",")}`);
        continue;
      }
      const lat = +c[at.lat], lon = +c[at.lon];
      if (!lat || !lon) continue;
      const inn = [];
      areas.forEach((a, i) => { const [s, w, n, e] = a.bbox; if (lat >= s - PAD && lat <= n + PAD && lon >= w - PAD && lon <= e + PAD) inn.push(i); });
      if (!inn.length) continue;
      const code = c[at.code], gu = `${c[at.sido].slice(0, 2)} ${c[at.gu]}`;
      // 지번코드 19자리 = 법정동 10 + 대지구분 1(1 대지, 2 산) + 본번 4 + 부번 4
      const key = byCode ? codeLot(code.slice(0, 10), code[10] === "2" ? 1 : 0, code.slice(11, 15), code.slice(15, 19)) : nameLot(gu, c[at.dong], c[at.san], c[at.bon], c[at.bu]);
      let l = lots.get(key);
      if (!l) lots.set(key, (l = { at: [], in: new Set(), dong: byCode ? codeLot(code.slice(0, 10), 0, 0, 0).slice(0, 10) : nameLot(gu, c[at.dong], "", 0, 0).replace(/ 0 0-0$/, ""), of: [] }));
      inn.forEach((i) => l.in.add(i));
      const no = +c[at.no];
      if (no) {
        const road = roadCode(c[at.road]), d = doors.get(road) ?? doors.set(road, new Map()).get(road), k = `${no}-${+c[at.no2] || 0}`;
        if (!d.has(k)) d.set(k, [lat, lon, no, +c[at.no2] || 0]);
      }
      if (!l.at.some((p) => Math.abs(p[0] - lat) < 3e-5 && Math.abs(p[1] - lon) < 4e-5)) l.at.push([+lat.toFixed(6), +lon.toFixed(6)]);
    }
  }
}
const dongs = new Map([...lots.values()].map((l) => [l.dong, EDGES.map(() => [])]));
report.lots = lots.size;
console.log(`필지 ${lots.size}곳, 법정동 ${dongs.size}곳 (${lap()})`);

/** 도로명 번호로 어림한 자리 (그 번호 자신은 쓰지 않음 — 그래야 아는 건물로 얼마나 맞는지 셈할 수 있음) */
const roads = new Map([...doors].map(([k, d]) => [k, [...d.values()]]));
function guess(road, no, no2) {
  const d = roads.get(road);
  if (!d) return null;
  // 같은 본번의 다른 부번 (12-1, 12-3 …): 바로 그 어귀
  const same = d.filter((p) => p[2] === no && p[3] !== no2);
  if (same.length) {
    const b = same.sort((p, q) => Math.abs(p[3] - no2) - Math.abs(q[3] - no2))[0];
    return Math.abs(b[3] - no2) <= 6 ? [b[0], b[1]] : null;
  }
  let a = null, b = null;
  for (const p of d) {
    if (p[2] === no || (p[2] - no) % 2) continue;
    if (p[2] < no && no - p[2] <= 10 && (!a || p[2] > a[2] || (p[2] === a[2] && p[3] < a[3]))) a = p;
    if (p[2] > no && p[2] - no <= 10 && (!b || p[2] < b[2] || (p[2] === b[2] && p[3] < b[3]))) b = p;
  }
  if (!a || !b) return null;
  const far = Math.hypot((a[0] - b[0]) * 110540, (a[1] - b[1]) * 88800);
  if (far > (b[2] - a[2]) * 16 + 25) return null; // 번호 차이보다 너무 멂 = 길이 꺾이거나 갈라짐
  const t = (no - a[2]) / (b[2] - a[2]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
const roadside = areas.map(() => []); // 지역마다 [위도, 경도, 높이(0.1m), 바닥 넓이, 1 = 자리를 이미 아는 것(셈해 보기용)]

// ── 3. 대장 읽기
const gus = new Set([...dongs.keys()].map((d) => d.slice(0, 5)));
let rows = 0, hit = 0;
for await (const r of byCode ? ledgerRows(zip, (gu) => gus.has(gu.replace(/^42/, "51").replace(/^45/, "52"))) : seoulRows(seoul)) {
  rows++;
  const h = metres(r.fl, r.h);
  if (r.area) dongs.get(r.dong)?.[EDGES.findIndex((e) => r.area < e)].push(r.fl);
  const l = lots.get(r.key);
  if (l) { l.of.push([Math.round(h * 10), Math.round(r.area)]); hit++; }
  if (!r.road || r.area < 15) continue;
  const g = guess(r.road, r.no, r.no2);
  if (!g) continue;
  const row = [+g[0].toFixed(6), +g[1].toFixed(6), Math.round(h * 10), Math.round(r.area), l ? 1 : 0];
  areas.forEach((a, i) => { const [s, w, n, e] = a.bbox; if (g[0] >= s && g[0] <= n && g[1] >= w && g[1] <= e) roadside[i].push(row); });
}
Object.assign(report, { rows, hit, found: [...lots.values()].filter((l) => l.of.length).length });
console.log(`대장 ${rows}동, 필지에 맞은 것 ${hit}동 — 필지 ${report.found}/${lots.size} (${lap()})`);
if (report.found < lots.size * 0.2) throw new Error("필지가 너무 적게 맞음 — 열쇠를 확인할 것");

// ── 4. 적기
const quant = (a) => (a.length < 8 ? 0 : (a.sort((p, q) => p - q), [0.1, 0.3, 0.5, 0.7, 0.9].map((q) => a[Math.round((a.length - 1) * q)])));
const dist = new Map([...dongs].map(([k, v]) => [k, v.map(quant)]));
await mkdir(join(HERE, "heights"), { recursive: true });
let bytes = 0;
report.areas = {};
for (const [i, a] of areas.entries()) {
  const mine = [...lots].filter(([, l]) => l.in.has(i)).sort(([p], [q]) => (p < q ? -1 : 1)).map(([, l]) => l), ds = [...new Set(mine.map((l) => l.dong))];
  const from = byCode ? "전국" : "서울";
  if (!mine.some((l) => l.of.length)) { report.areas[a.id] = 0; continue; } // 자료가 없는 지역은 지난 파일 그대로
  // 필지 = [법정동 번호, [자리…위도, 경도], [건물…높이(0.1m), 바닥 넓이]]
  const p = mine.map((l) => JSON.stringify([ds.indexOf(l.dong), l.at.flat(), l.of.sort((x, y) => y[1] - x[1]).slice(0, 40).flat()]));
  const json = `{"from":"${from}","d":${JSON.stringify(ds.map((d) => dist.get(d)))},"r":${JSON.stringify(roadside[i].sort((x, y) => x[0] - y[0] || x[1] - y[1]))},"p":[\n${p.join(",\n")}\n]}\n`;
  await writeFile(join(HERE, "heights", `${a.id}.json`), json);
  bytes += json.length;
  report.road = (report.road ?? 0) + roadside[i].filter((r) => !r[4]).length;
  report.areas[a.id] = mine.filter((l) => l.of.length).length;
}
await writeFile(join(HERE, "heights-report.json"), JSON.stringify(report, null, 1) + "\n");
console.log(`${areas.length}곳 ${(bytes / 1e6).toFixed(1)}MB (${lap()})`);
