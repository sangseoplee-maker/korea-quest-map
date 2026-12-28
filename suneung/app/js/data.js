// 문항 파일 읽기. 문제(q-)와 정답(a-)을 따로 받는다: 실전 모드에서는 제출한 뒤에야 정답 파일을 받는다.
import { apply } from './calib.js';

const cache = new Map();
async function get(name) {
  if (!cache.has(name)) {
    const p = fetch(`data/${name}.json`).then((r) => { if (!r.ok) throw new Error(`${name} ${r.status}`); return r.json(); });
    cache.set(name, p);
    p.catch(() => cache.delete(name));
  }
  return cache.get(name);
}
/** 여러 사람의 풀이로 낸 실제 정답률({과목학년: 표}). 넣으면 이미 읽은 문항 표에도 바로 붙는다. */
let real = {};
const metas = new Set();
export function calib(o) { if (o) { const old = real; real = o; for (const m of metas) if (real[m.s + m.g] || old[m.s + m.g]) apply(m, real[m.s + m.g]); } return real; }
export const metaKeys = ['kor', 'math', 'eng', 'soc', 'sci'].flatMap((s) => [1, 2, 3].map((g) => s + g));
export async function meta(s, g) {
  const m = await get(`m-${s}${g}`);
  if (!m.at) {
    m.at = new Map(m.c_i.map((id, i) => [id, i]));
    m.start = []; let n = 0;
    for (const z of m.size) { m.start.push(n); n += z; }
    metas.add(m); if (real[m.s + m.g]) apply(m, real[m.s + m.g]);
  }
  return m;
}
// 킬러 문항은 표의 꼬리(n부터 N까지)에 따로 붙어 있다. 보통 뽑기는 n까지만 보므로 섞이지 않는다.
const views = new WeakMap();
/** 표를 보는 범위. kind: '' 보통 문항만, 'k' 킬러만, 'a' 모두 */
export function scope(m, kind = '') {
  if (!kind) return m;
  if (!views.has(m)) views.set(m, { k: { ...m, lo: m.n, n: m.N || m.n }, a: { ...m, n: m.N || m.n } });
  return views.get(m)[kind];
}
const names = new WeakMap();
/** 그 범위에 실제로 있는 단원과 유형 */
export function has(m) {
  if (!names.has(m)) { const u = new Set(), y = new Set(); for (let i = m.lo || 0; i < m.n; i++) { u.add(m.unit[m.c_u[i]]); y.add(m.type[m.c_t[i]]); } names.set(m, { u, y }); }
  return names.get(m);
}
const place = (m, i) => { let c = m.size.length - 1; while (m.start[c] > i) c--; return [c, i - m.start[c]]; };
const un = (S, v) => (Array.isArray(v) ? v.map((x) => un(S, x)) : S[v]);

/** 문제 하나(정답 없음) */
export async function question(s, g, i) {
  const m = await meta(s, g), [c, k] = place(m, i), f = await get(`q-${s}${g}-${c}`), o = f.I[k], S = f.S;
  const q = { s, g, i, id: m.c_i[i], area: m.area[m.c_a[i]], unit: m.unit[m.c_u[i]], type: m.type[m.c_t[i]], fam: m.fam[m.c_f[i]], lv: m.c_l[i], pt: m.c_p[i] / 2, sec: m.c_s[i], no: m.c_n[i], grp: m.c_r[i], sa: !!m.c_m[i], kl: i >= m.n, real: m.real?.get(i), cross: !!o.x, q: S[o.q] };
  for (const key of ['pas', 'box', 'fig', 'ch', 'cr', 'topic']) if (o[key] != null) q[key] = un(S, o[key]);
  if (o.scr) q.scr = o.scr.map(([w, t]) => [w, S[t]]);
  return q;
}
/** 정답과 해설. 채점할 때만 부른다. */
export async function answer(s, g, i) {
  const m = await meta(s, g), [c, k] = place(m, i), f = await get(`a-${s}${g}-${c}`), o = f.I[k], S = f.S;
  const a = { ans: o.ans, sol: S[o.sol], key: S[o.key], app: S[o.app], tip: S[o.tip] };
  if (o.why) { a.why = un(S, o.why); a.trap = un(S, o.trap); } else a.wr = o.wr.map(([v, w]) => [v, S[w]]);
  for (const key of ['hd', 'gd']) if (o[key] != null) a[key] = S[o[key]];
  for (const key of ['st', 'rd', 'vo', 'ck']) if (o[key]) a[key] = un(S, o[key]);
  return a;
}
export const cards = () => get('cards');
export const loaded = () => [...cache.keys()];
