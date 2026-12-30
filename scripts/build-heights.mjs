/**
 * 건물 높이 자료 만들기: 건축물대장 표제부(층수·높이)를 지도 위 자리로 → scripts/heights/<지역>.json
 *  - 대장에는 좌표가 없어, 좌표와 필지 번호가 같이 있는 상가정보(15083033)로 필지 자리를 찾음 (가게 이름은 쓰지도 남기지도 않음)
 *  - 가게가 없는 건물(주택 등)을 위해 법정동마다 '바닥 넓이별 층수 분포'도 같이 적음
 * 중간 자료라 저장소에는 올리지 않음. build-areas가 같은 작업 안에서 이 파일을 읽어 건물마다 높이를 정함(scripts/lib/realHeights.mjs).
 *
 *   node scripts/build-heights.mjs [--ledger <표제부.zip>] [--seoul <서울.csv>] [--shops <폴더>]
 * GitHub에서는 받은 파일을 LEDGER_KEEP·SHOPS_KEEP 폴더(캐시)에 둠.
 */
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { codeLot, fetchLedger, fetchSeoul, ledgerRows, nameLot, seoulRows } from "./lib/ledger.mjs";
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
const lots = new Map(); // 필지 → { at: [[위도, 경도]…], in: 지역 번호들, dong }
{
  const kept = process.env.SHOPS_KEEP, from = arg("--shops") ?? (kept && (await readdir(kept).catch(() => [])).some((f) => f.startsWith("15083033")) ? kept : undefined);
  const file = await openFile("15083033", join(tmpdir(), "shops"), { from });
  const COLS = { code: "지번코드", sido: "시도명", gu: "시군구명", dong: "법정동명", san: "대지구분명", bon: "지번본번지", bu: "지번부번지", lon: "경도", lat: "위도" };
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
      if (!l.at.some((p) => Math.abs(p[0] - lat) < 3e-5 && Math.abs(p[1] - lon) < 4e-5)) l.at.push([+lat.toFixed(6), +lon.toFixed(6)]);
    }
  }
}
const dongs = new Map([...lots.values()].map((l) => [l.dong, EDGES.map(() => [])]));
report.lots = lots.size;
console.log(`필지 ${lots.size}곳, 법정동 ${dongs.size}곳 (${lap()})`);

// ── 3. 대장 읽기
const gus = new Set([...dongs.keys()].map((d) => d.slice(0, 5)));
let rows = 0, hit = 0;
for await (const r of byCode ? ledgerRows(zip, (gu) => gus.has(gu.replace(/^42/, "51").replace(/^45/, "52"))) : seoulRows(seoul)) {
  rows++;
  const h = metres(r.fl, r.h);
  if (r.area) dongs.get(r.dong)?.[EDGES.findIndex((e) => r.area < e)].push(r.fl);
  const l = lots.get(r.key);
  if (l) { l.of.push([Math.round(h * 10), Math.round(r.area)]); hit++; }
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
  const json = `{"from":"${from}","d":${JSON.stringify(ds.map((d) => dist.get(d)))},"p":[\n${p.join(",\n")}\n]}\n`;
  await writeFile(join(HERE, "heights", `${a.id}.json`), json);
  bytes += json.length;
  report.areas[a.id] = mine.filter((l) => l.of.length).length;
}
await writeFile(join(HERE, "heights-report.json"), JSON.stringify(report, null, 1) + "\n");
console.log(`${areas.length}곳 ${(bytes / 1e6).toFixed(1)}MB (${lap()})`);
