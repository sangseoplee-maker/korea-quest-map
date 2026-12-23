// 높이 추정 점검: 실제 높이(OSM height·building:levels)가 있는 건물에 추정을 돌려 실제와 비교
// node scripts/height-check.mjs <지역.json> <건물정보.json>
import { readFileSync } from "node:fs";
import { estimateHeights } from "./lib/buildingHeight.mjs";
const [file, infoFile] = process.argv.slice(2);
const area = JSON.parse(readFileSync(file, "utf8"));
const info = JSON.parse(readFileSync(infoFile, "utf8"));
const seen = new Set();
const keep = [];
area.b.forEach((b, i) => {
  const o = info[i];
  const k = o?.rid ?? `x${i}`;
  if (seen.has(k)) return;
  seen.add(k);
  keep.push(i);
});
const out = { ...area, b: keep.map((i) => area.b[i]) };
const truth = keep.map((i) => {
  const o = info[i];
  if (!o) return null;
  return o.h > 0 ? o.h : o.f > 0 ? o.f * 3.3 + 1 : null;
});
const meta = keep.map((i, k) => ({ known: null, type: info[i]?.cls ?? "yes", id: k }));
const est = estimateHeights(out, meta);
// 예전 방식(아이디로 정한 임의 높이)을 같은 건물에 돌려 비교
const oldPseudo = (t, id) => {
  const pseudo = ((id * 2654435761) >>> 0) / 4294967295;
  if (["house", "detached", "hanok", "garage", "shed", "kiosk", "roof"].includes(t)) return 5 + pseudo * 4;
  if (["apartments", "office", "commercial", "hotel"].includes(t)) return 22 + pseudo * 40;
  return 8 + pseudo * 14;
};
const old = keep.map((i) => oldPseudo(info[i]?.cls ?? "yes", Number(String(info[i]?.rid ?? "w0").replace(/\D/g, "").slice(0, -1) || i)));
let n = 0, eNew = 0, eOld = 0, within = 0, withinOld = 0;
const rows = [];
truth.forEach((t, k) => {
  if (t == null || out.b[k][1] === 1 || info[keep[k]].kind === "p") return;
  n++;
  const dn = Math.abs(est[k].h - t), dO = Math.abs(old[k] - t);
  eNew += dn; eOld += dO;
  if (dn <= Math.max(4, t * 0.3)) within++;
  if (dO <= Math.max(4, t * 0.3)) withinOld++;
  rows.push([Math.round(t), Math.round(est[k].h), Math.round(old[k]), info[keep[k]].name ?? "", info[keep[k]].cls ?? ""]);
});
console.log(`실제 높이가 있는 건물 ${n}곳 · 평균 오차: 추정 ${(eNew / n).toFixed(1)}m (예전 임의 높이 ${(eOld / n).toFixed(1)}m) · 30% 안: 추정 ${within} / 예전 ${withinOld}`);
if (process.argv.includes("-v")) rows.sort((a, b) => Math.abs(b[0] - b[1]) - Math.abs(a[0] - a[1])).slice(0, 40).forEach((r) => console.log(r.join("\t")));
const unknown = est.filter((e, k) => truth[k] == null && out.b[k][1] !== 1 && !e.canopy);
const hist = {};
unknown.forEach((e) => { const f = Math.round((e.h - 1) / 3.3); hist[f] = (hist[f] ?? 0) + 1; });
console.log("높이 없던 건물 추정 층수 분포", hist, "건물 수(중복 뺌)", out.b.length, "원래", area.b.length);
const bins = [[0, 15], [15, 30], [30, 60], [60, 500]];
for (const [a, z] of bins) {
  const r = rows.filter((x) => x[0] >= a && x[0] < z);
  if (r.length) console.log(`실제 ${a}~${z}m: ${r.length}곳, 평균 오차 ${(r.reduce((s, x) => s + Math.abs(x[0] - x[1]), 0) / r.length).toFixed(1)}m (예전 ${(r.reduce((s, x) => s + Math.abs(x[0] - x[2]), 0) / r.length).toFixed(1)}m)`);
}
