// 문항 파일 읽기. 문제(q-)와 정답(a-)을 따로 받는다: 실전 모드에서는 제출한 뒤에야 정답 파일을 받는다.
const cache = new Map();
async function get(name) {
  if (!cache.has(name)) {
    const p = fetch(`data/${name}.json`).then((r) => { if (!r.ok) throw new Error(`${name} ${r.status}`); return r.json(); });
    cache.set(name, p);
    p.catch(() => cache.delete(name));
  }
  return cache.get(name);
}
export async function meta(s, g) {
  const m = await get(`m-${s}${g}`);
  if (!m.at) {
    m.at = new Map(m.c_i.map((id, i) => [id, i]));
    m.start = []; let n = 0;
    for (const z of m.size) { m.start.push(n); n += z; }
  }
  return m;
}
const place = (m, i) => { let c = m.size.length - 1; while (m.start[c] > i) c--; return [c, i - m.start[c]]; };
const un = (S, v) => (Array.isArray(v) ? v.map((x) => un(S, x)) : S[v]);

/** 문제 하나(정답 없음) */
export async function question(s, g, i) {
  const m = await meta(s, g), [c, k] = place(m, i), f = await get(`q-${s}${g}-${c}`), o = f.I[k], S = f.S;
  const q = { s, g, i, id: m.c_i[i], area: m.area[m.c_a[i]], unit: m.unit[m.c_u[i]], type: m.type[m.c_t[i]], fam: m.fam[m.c_f[i]], lv: m.c_l[i], pt: m.c_p[i] / 2, sec: m.c_s[i], no: m.c_n[i], grp: m.c_r[i], sa: !!m.c_m[i], cross: !!o.x, q: S[o.q] };
  for (const key of ['pas', 'box', 'fig', 'ch', 'cr', 'topic']) if (o[key] != null) q[key] = un(S, o[key]);
  if (o.scr) q.scr = o.scr.map(([w, t]) => [w, S[t]]);
  return q;
}
/** 정답과 해설. 채점할 때만 부른다. */
export async function answer(s, g, i) {
  const m = await meta(s, g), [c, k] = place(m, i), f = await get(`a-${s}${g}-${c}`), o = f.I[k], S = f.S;
  const a = { ans: o.ans, sol: S[o.sol], key: S[o.key], app: S[o.app], tip: S[o.tip] };
  if (o.why) { a.why = un(S, o.why); a.trap = un(S, o.trap); } else a.wr = o.wr.map(([v, w]) => [v, S[w]]);
  return a;
}
export const cards = () => get('cards');
export const loaded = () => [...cache.keys()];
