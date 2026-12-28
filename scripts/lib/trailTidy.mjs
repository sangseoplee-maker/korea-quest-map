/**
 * 모은 길 자료 다듬기 (build-trails.mjs 가 씀, 인터넷 안 씀)
 * - 같은 길(서울둘레길 10코스 관계 + 우면산코스 관계 + 길 이름표)은 하나로
 * - 이름에 둘레길·올레 번호가 있는 산길은 그 둘레길로
 * - 출입 금지(비법정)·닫힌 길, 동네 길 이름(○○로12번길), 계단·다리 이름표는 안내에서 뺌
 */
import { nameRoute, pathName, peakName } from "../../src/data/trailNames.mjs";

const KX = 111320 * Math.cos((37 * Math.PI) / 180), KY = 110540;
/** [위도,경도,위도,경도…] 길이 m */
export const lenFlat = (p) => {
  let s = 0;
  for (let i = 0; i + 3 < p.length; i += 2) s += Math.hypot((p[i + 3] - p[i + 1]) * KX, (p[i + 2] - p[i]) * KY);
  return s;
};
/** 점이 줄들에서 떨어진 거리 m (tol 안이면 바로 그침) */
function away(la, lo, lines, tol) {
  let best = 1e9;
  for (const p of lines)
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = (p[i + 1] - lo) * KX, ay = (p[i] - la) * KY, dx = (p[i + 3] - p[i + 1]) * KX, dy = (p[i + 2] - p[i]) * KY, L = dx * dx + dy * dy;
      const t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0, d = Math.hypot(ax + dx * t, ay + dy * t);
      if (d < best && (best = d) < tol) return best;
    }
  return best;
}
/** b 줄이 이미 있는 줄들과 거의 겹치면(85%↑) 뺌 */
function addLines(have, more, tol = 14) {
  for (const p of more) {
    if (p.length < 4) continue;
    let n = 0, on = 0;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const L = Math.hypot((p[i + 3] - p[i + 1]) * KX, (p[i + 2] - p[i]) * KY), k = Math.max(1, Math.ceil(L / 25));
      for (let j = 0; j < k; j++) (n++, away(p[i] + ((p[i + 2] - p[i]) * j) / k, p[i + 1] + ((p[i + 3] - p[i + 1]) * j) / k, have, tol) < tol && on++);
    }
    if (on < n * 0.85) have.push(p);
  }
  return have;
}

/** 걷는 길 이름이 아닌 것 */
export const CLOSED = /비법정|폐쇄|통제|출입\s*금지|공사\s*중/;
const NOT_TRAIL = /^\d|\dKm|릿지|여우굴|북장대지|옥류동|자전거|계단|다리$|브릿지|나들목|출입로|보행로|트랙$|조깅|황토|맨발|지하|주차|가산|공원$|아파트|상가|통로|육교|횡단|Pathway|Cherry Tree|^산책로$|^등산로$|^둘[레랫]길$|외각|축제길|레드로드|강산책길|\d+-?\d*번?길$|\d+[가-하]길$|\d번$/;
/** '삼청로'·'중앙로'처럼 찻길 이름 (산책로·탐방로·등산로는 길) */
const STREET = /^[가-힣]{1,7}(대로|로)$/;
export const isPath = (n) => !CLOSED.test(n) && !NOT_TRAIL.test(n) && !(STREET.test(n) && !/(산책로|탐방로|등산로|순례로|올레)$/.test(n));
const isPeak = (n) => /(산|봉|오름|악|대|바위|미|름)$|백운대|한라산.*정상/.test(n) && !/가산|삼각점|봉화대|봉수대|^바위$/.test(n);

export function tidy(raw, relations = {}) {
  const routes = {}, areas = {};
  for (const [id, A] of Object.entries(raw.areas)) {
    const by = new Map();
    const put = (nm, p) => {
      const key = nm.kind === "etc" ? `etc-${nm.n.en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || nm.n.ko}` : nm.kind + (nm.no ? `-${nm.no}` : "");
      routes[key] ??= { n: nm.n, kind: nm.kind, ...(nm.no ? { no: nm.no } : {}) };
      by.set(key, addLines(by.get(key) ?? [], p.slice().sort((a, b) => lenFlat(b) - lenFlat(a))));
    };
    for (const l of A.routes) {
      const o = raw.routes[l.r], rel = relations[(l.r.match(/^r(\d+)$/) ?? [])[1]];
      if (!o && !rel) continue;
      const nm = rel ? nameRoute({ name: rel.name, "name:en": rel.en, ref: rel.ref }) : o;
      if (nm) put(nm, l.p);
    }
    const paths = [];
    for (const l of A.paths) {
      if (CLOSED.test(l.n)) continue;
      const nm = nameRoute({ name: l.n, "name:en": l.en });
      if (nm && nm.kind !== "etc" && (nm.no || nm.kind === "wall" || nm.kind === "bukhan" || nm.kind === "galmaet")) put(nm, l.p);
      else if (nm?.known) put(nm, l.p);
      else {
        const pn = isPath(l.n) && pathName(l.n);
        if (pn) paths.push({ ...pn, km: l.km, p: l.p });
      }
    }
    // 번호 없는 '서울둘레길'이 번호 있는 코스와 겹치면 번호 있는 쪽만
    const rows = [...by].map(([r, p]) => ({ r, p }));
    for (const x of rows) {
      const o = routes[x.r];
      if (o.no || o.kind === "etc") continue;
      const kin = rows.filter((y) => y !== x && routes[y.r].kind === o.kind).flatMap((y) => y.p);
      if (kin.length) x.p = addLines(kin.slice(), x.p).slice(kin.length);
    }
    const list = rows.map((x) => ({ r: x.r, km: +(x.p.reduce((s, p) => s + lenFlat(p), 0) / 1000).toFixed(1), p: x.p })).filter((x) => x.km >= 0.2).sort((a, b) => b.km - a.km);
    const all = list.flatMap((x) => x.p);
    const top = [];
    for (const k of (A.peaks ?? []).slice().map((k) => (/한라산.*정상/.test(k.n) ? { ...k, m: k.m ?? 1933 } : k)).sort((a, b) => (b.m ?? 0) - (a.m ?? 0))) {
      const n = isPeak(k.n) && peakName(k.n);
      if (!n || top.some((o) => o.n.ko === n.ko && Math.hypot((o.lat - k.lat) * KY, (o.lon - k.lon) * KX) < 400)) continue;
      top.push({ n, ...(k.m ? { m: k.m } : {}), lat: k.lat, lon: k.lon });
    }
    areas[id] = {
      routes: list,
      // 둘레길과 거의 겹치는 이름표는 둘레길만 남김
      paths: paths
        .filter((q) => q.km >= 0.15 && (q.top || !all.length || addLines(all.slice(), q.p).length > all.length))
        .sort((a, b) => b.km - a.km)
        .slice(0, 14)
        .map(({ n, km, p }) => ({ n, km, p })),
      peaks: top.slice(0, 10),
    };
  }
  const used = new Set(Object.values(areas).flatMap((a) => a.routes.map((l) => l.r)));
  return { routes: Object.fromEntries(Object.entries(routes).filter(([k]) => used.has(k)).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }))), areas };
}
