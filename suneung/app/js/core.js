// 화면과 무관한 계산. node로 바로 시험한다(test/core.test.mjs).

export const SUBJECTS = {
  kor: { name: '국어', color: 'var(--c-kor)', items: 45, min: 80, full: 100 },
  math: { name: '수학', color: 'var(--c-math)', items: 30, min: 100, full: 100 },
  eng: { name: '영어', color: 'var(--c-eng)', items: 45, min: 70, full: 100 },
  soc: { name: '통합사회', color: 'var(--c-soc)', items: 25, min: 40, full: 50 },
  sci: { name: '통합과학', color: 'var(--c-sci)', items: 25, min: 40, full: 50 },
};
export const SUBJECT_KEYS = Object.keys(SUBJECTS);
export const LEVELS = [
  null,
  { name: '기본', band: '85~98%', p: 0.92 },
  { name: '쉬움', band: '70~85%', p: 0.78 },
  { name: '보통', band: '50~70%', p: 0.6 },
  { name: '어려움', band: '30~50%', p: 0.4 },
  { name: '최고난도', band: '30% 아래', p: 0.16 },
];
export const DIFF = LEVELS.map((l) => (l ? -Math.log(l.p / (1 - l.p)) : 0));

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const shuffle = (a, r) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (n, d = new Date()) => dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12));
export const weekKey = (d = new Date()) => addDays(-((d.getDay() + 6) % 7), d);

// ── 상태 ─────────────────────────────
/** 인쇄한 시험지는 최근 이만큼만 남긴다 */
export const PAPERS_MAX = 10;
export const blankGrade = () => ({ rec: [], seen: {}, rev: {}, lvl: {}, cur: {}, mocks: [], papers: [], irt: [], xp: {}, duel: { w: 0, l: 0, d: 0 }, grad: 0, last: 'kor' });
/* 목표 정보(가입할 때 넣는 학교·성적·지망)는 학년이 바뀌어도 이어진다 */
/** 빈 목표 정보. week: 월~일에 스스로 공부하는 분 */
export const blankProf = () => ({ at: 0, ts: {}, school: '', univ: '', major: '', cut: null, want: {}, gpaSys: 5, gpa: null, gpaWant: null, exams: [], week: [90, 90, 90, 90, 90, 150, 150], plan: null });
export const PROF_KEYS = ['school', 'univ', 'major', 'cut', 'want', 'gpaSys', 'gpa', 'gpaWant', 'week', 'plan'];
export const cleanProf = (p) => {
  const b = blankProf(), o = p && typeof p === 'object' ? { ...b, ...p } : b;
  if (!Array.isArray(o.week) || o.week.length !== 7) o.week = b.week;
  if (!Array.isArray(o.exams)) o.exams = [];
  o.want = o.want && typeof o.want === 'object' ? o.want : {}; o.ts = o.ts && typeof o.ts === 'object' ? o.ts : {};
  return o;
};
/** 두 기기의 목표 정보: 칸마다 나중에 고친 쪽을 쓰고(ts), 모의고사 성적과 끝낸 계획은 합친다 */
export function mergeProf(a, b) {
  const [n, o] = (a?.at || 0) >= (b?.at || 0) ? [cleanProf(a), cleanProf(b)] : [cleanProf(b), cleanProf(a)], gone = new Set([...(n.gone || []), ...(o.gone || [])]);
  const ex = new Map([...o.exams, ...n.exams].filter((x) => !gone.has(x.id)).map((x) => [x.id, x]));
  const out = { ...n, exams: [...ex.values()].sort((x, y) => (x.t < y.t ? -1 : 1)) };
  if (gone.size) out.gone = [...gone];
  for (const k of PROF_KEYS) if ((o.ts[k] || 0) > (n.ts[k] || 0)) { out[k] = o[k]; out.ts = { ...out.ts, [k]: o.ts[k] }; }
  if (n.plan && o.plan && n.plan.made === o.plan.made) { const [x, y] = out.plan === o.plan ? [n.plan, o.plan] : [o.plan, n.plan]; out.plan = { ...y, done: { ...x.done, ...y.done } }; }
  return out;
}
export function blankState() {
  return { v: 1, prof: blankProf(), grade: 0, per: { 1: blankGrade(), 2: blankGrade(), 3: blankGrade() }, none: [], saved: [], reports: [], opt: { rate: 1, big: false }, at: 0 };
}
/** 옛 기록이나 빠진 칸이 있는 기록을 지금 모양으로 맞춘다. 학년을 알 수 없는 기록은 none(학년 미지정)으로 보낸다. */
export function migrate(raw) {
  const s = blankState();
  if (!raw || typeof raw !== 'object') return s;
  for (const k of ['grade', 'saved', 'reports', 'at', 'open', 'wiped']) if (raw[k] != null) s[k] = raw[k];
  s.opt = { ...s.opt, ...(raw.opt || {}) };
  s.prof = cleanProf(raw.prof);
  s.none = Array.isArray(raw.none) ? [...raw.none] : [];
  for (const g of [1, 2, 3]) if (raw.per?.[g]) s.per[g] = { ...blankGrade(), ...raw.per[g] };
  for (const r of raw.rec || raw.records || []) {
    const g = Number(r.g ?? r.grade);
    if ([1, 2, 3].includes(g) && r.id && SUBJECTS[r.s]) s.per[g].rec.push([r.t || 0, r.id, r.s, r.lv || 3, r.ok ? 1 : 0, r.sec || 0, r.trap || '', r.unit || '']);
    else s.none.push(r);
  }
  if (![0, 1, 2, 3].includes(s.grade)) s.grade = 0;
  return s;
}
/** 초기화한 시각 w 뒤에 남긴 것만 둔다. 이미 초기화한 기록에 다시 해도 결과가 같다. */
function afterWipe(p, w) {
  const old = p.rec.some((r) => r[0] <= w) || p.mocks.some((x) => x.t <= w);
  p.rec = p.rec.filter((r) => r[0] > w);
  p.papers = p.papers.filter((x) => x.id > w);
  p.mocks = p.mocks.filter((x) => x.t > w); p.irt = p.irt.filter((x) => x.t > w);
  for (const s in p.seen) p.seen[s] = Object.fromEntries(Object.entries(p.seen[s]).filter(([, t]) => t > w));
  for (const k in p.rev) if (!p.rec.some((r) => `${r[2]}.${r[1]}` === k)) delete p.rev[k];
  for (const k in p.cur) if ((p.cur[k]?.made || 0) <= w) delete p.cur[k];
  if (!old) return;
  Object.assign(p, { lvl: {}, duel: { w: 0, l: 0, d: 0 }, grad: 0, xp: {} });
  for (const r of p.rec) { const k = weekKey(new Date(r[0])); p.xp[k] = (p.xp[k] || 0) + xpFor(r[3], r[4]); }
}
const union = (a, b) => [...new Map([...a, ...b].map((x) => [JSON.stringify(x), x])).values()];
/** 풀던 세트에서 n번째 문항을 뺀다. 답·시간·채점은 차례 번호로 적혀 있어 뒤의 것을 한 칸씩 당긴다. */
export function dropItem(set, n) {
  set.items.splice(n, 1); set.pts?.splice?.(n, 1);
  for (const k of ['ans', 'sec', 'conf', 'res']) if (set[k]) set[k] = Object.fromEntries(Object.entries(set[k]).filter(([i]) => +i !== n).map(([i, v]) => [+i > n ? i - 1 : i, v]));
}
/** 두 기기의 기록을 합친다. 풀이 기록은 시각+문항으로 하나씩만 남기고, 한쪽에서 초기화한 기록은 되살리지 않는다. */
export function mergeState(a, b) {
  const [n, o] = ((a.at || 0) >= (b.at || 0) ? [a, b] : [b, a]).map((x) => migrate(JSON.parse(JSON.stringify(x)))), out = n;
  const wiped = { ...o.wiped };
  for (const k in n.wiped) wiped[k] = Math.max(wiped[k] || 0, n.wiped[k]);
  if (Object.keys(wiped).length) out.wiped = wiped;
  for (const g of [1, 2, 3]) {
    const p = out.per[g], q = o.per[g], w = Math.max(wiped.all || 0, wiped[g] || 0), m = new Map();
    if (w) { afterWipe(p, w); afterWipe(q, w); }
    // 새 쪽에 없는 세트: 거기서 이미 풀어 끝낸 것이 아니면 살린다
    for (const k in q.cur) if (!p.cur[k] && !(out.per[q.cur[k].g] || p).rec.some((r) => r[0] >= q.cur[k].made && q.cur[k].items.some(([s, id]) => s === r[2] && id === r[1]))) p.cur[k] = q.cur[k];
    for (const k in q.rev) if (!p.rev[k] && !p.rec.some((r) => `${r[2]}.${r[1]}` === k && r[0] > (o.at || 0))) p.rev[k] = q.rev[k];
    for (const r of [...q.rec, ...p.rec]) m.set(r[0] + r[1], r);
    p.rec = [...m.values()].sort((x, y) => x[0] - y[0]);
    for (const s in q.seen) p.seen[s] = { ...q.seen[s], ...(p.seen[s] || {}) };
    for (const k in q.xp) p.xp[k] = Math.max(p.xp[k] || 0, q.xp[k]);
    const mk = new Map([...q.mocks, ...p.mocks].map((x) => [x.t, x]));
    p.mocks = [...mk.values()].sort((x, y) => x.t - y.t);
    p.irt = [...new Map([...q.irt, ...p.irt].map((x) => [x.t, x])).values()].sort((x, y) => x.t - y.t);
    // 인쇄한 시험지: 같은 것이면 채점을 마친 쪽, 그다음 나중에 고친 쪽을 남긴다
    const pp = new Map();
    for (const x of [...q.papers, ...p.papers]) { const y = pp.get(x.id); if (!y || (!!x.done !== !!y.done ? x.done : (x.at || 0) >= (y.at || 0))) pp.set(x.id, x); }
    p.papers = [...pp.values()].sort((x, y) => x.id - y.id).slice(-PAPERS_MAX);
    p.lvl = { ...q.lvl, ...p.lvl };
    p.grad = Math.max(p.grad, q.grad);
    if (q.duel.w + q.duel.l + q.duel.d > p.duel.w + p.duel.l + p.duel.d) p.duel = q.duel;
  }
  out.grade ||= o.grade;
  out.opt = { ...o.opt, ...n.opt };
  out.prof = mergeProf(n.prof, o.prof);
  out.saved = [...new Set([...n.saved, ...o.saved])];
  out.none = union(o.none, n.none);
  out.reports = union(o.reports, n.reports);
  return out;
}

// ── 실력 추정 ─────────────────────────
/** 최근 응답으로 능력값을 잰다(평균 0, 표준편차 1인 집단을 가정). 응답: [난도, 맞음] */
export function ability(rs) {
  let t = 0, info = 1;
  for (let k = 0; k < 25; k++) {
    let g = -t;
    info = 1;
    for (const [lv, ok] of rs) {
      const p = 1 / (1 + Math.exp(DIFF[lv] - t));
      g += ok - p;
      info += p * (1 - p);
    }
    const d = g / info;
    t += d;
    if (Math.abs(d) < 1e-6) break;
  }
  return { t, se: 1 / Math.sqrt(info), n: rs.length };
}
export function recLevel(rs) {
  if (rs.length < 5) return 2;
  const { t } = ability(rs.slice(-60));
  let best = 1, gap = 9;
  for (let l = 1; l <= 5; l++) {
    const p = 1 / (1 + Math.exp(DIFF[l] - t));
    if (Math.abs(p - 0.65) < gap) { gap = Math.abs(p - 0.65); best = l; }
  }
  return best;
}
// ── 실력 맞춤 테스트(IRT, 1모수 모형) ─────────────────
/** 능력값을 난도 눈금으로 옮긴다. 3.4라면 3단계와 4단계 사이의 문제를 절반쯤 맞히는 실력이다. */
export function levelPos(t) {
  if (t <= DIFF[1]) return 1;
  for (let l = 1; l < 5; l++) if (t <= DIFF[l + 1]) return l + (t - DIFF[l]) / (DIFF[l + 1] - DIFF[l]);
  return 5;
}
/** 난도 lv 문제를 맞힐 확률 */
export const chance = (t, lv) => 1 / (1 + Math.exp(DIFF[lv] - t));
/**
 * 지금까지의 응답([난도, 맞음])을 보고 다음 문제의 난도를 정한다. 능력값에 가장 가까운 난도를 고르되 한 번에 한 단계만 움직인다.
 * 맞히면 내려가지 않고 틀리면 올라가지 않으며, 같은 난도에서 두 번 이어 맞히면(틀리면) 반드시 한 단계 올린다(내린다).
 */
export function irtNext(rs, start = 1) {
  if (!rs.length) return start;
  const { t } = ability(rs), [lv, ok] = rs[rs.length - 1], prev = rs[rs.length - 2], twice = prev && prev[0] === lv && !!prev[1] === !!ok;
  let best = 1;
  for (let l = 2; l <= 5; l++) if (Math.abs(DIFF[l] - t) < Math.abs(DIFF[best] - t)) best = l;
  return ok ? Math.min(5, twice ? lv + 1 : Math.max(lv, Math.min(best, lv + 1))) : Math.max(1, twice ? lv - 1 : Math.min(lv, Math.max(best, lv - 1)));
}
/** 난도 lv에 맞는 문항 하나. done: 이 테스트에서 이미 낸 문항 차례. 같은 지문은 세 문항까지 이어 내고, 단원은 고루 섞는다. */
export function irtItem(meta, lv, { seen = {}, used = new Set(), ok = () => true, done = [], r = Math.random } = {}) {
  const fam = new Set(done.map((i) => meta.c_f[i])), had = new Set(done), U = {}, last = done[done.length - 1], grp = last == null ? 0 : meta.c_r[last];
  for (const i of done) U[meta.c_u[i]] = (U[meta.c_u[i]] || 0) + 1;
  const pool = []; for (let i = meta.lo || 0; i < meta.n; i++) if (ok(i) && !had.has(i) && !used.has(meta.c_i[i]) && !fam.has(meta.c_f[i])) pool.push(i);
  if (grp && done.filter((i) => meta.c_r[i] === grp).length < 3) { const same = pool.filter((i) => meta.c_r[i] === grp && meta.c_l[i] === lv); if (same.length) return same[0]; }
  for (const d of [0, 1, 2, 3, 4]) for (const fresh of [true, false]) {
    const L = pool.filter((i) => Math.abs(meta.c_l[i] - lv) === d && (!fresh || !seen[meta.fam[meta.c_f[i]]]));
    if (!L.length) continue;
    const least = Math.min(...L.map((i) => U[meta.c_u[i]] || 0)), names = [...new Set(L.filter((i) => (U[meta.c_u[i]] || 0) === least).map((i) => meta.c_u[i]))], u = names[Math.floor(r() * names.length)], C = L.filter((i) => meta.c_u[i] === u);
    return C[Math.floor(r() * C.length)];
  }
  return null;
}
/** 실력 맞춤 테스트의 결과: 실력(난도 눈금)과 그 범위, 다음에 풀면 좋은 난도 */
export function irtResult(rs) {
  const { t, se } = ability(rs);
  let next = 1; for (let l = 2; l <= 5; l++) if (Math.abs(chance(t, l) - 0.65) < Math.abs(chance(t, next) - 0.65)) next = l;
  return { t, se, pos: levelPos(t), lo: levelPos(t - se), hi: levelPos(t + se), next, ok: rs.filter((x) => x[1]).length, n: rs.length };
}

export const normCdf = (z) => {
  const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
};
const CUT = [4, 11, 23, 40, 60, 77, 89, 96, 100];
export const gradeOf = (topPct) => CUT.findIndex((c) => topPct <= c) + 1 || 9;
/** 능력값 → 예상 등급 범위와 가상 등수. 응답이 10문항보다 적으면 null */
export function standing(rs, crowd = 450000) {
  if (rs.length < 10) return null;
  const a = ability(rs.slice(-120)), top = (z) => (1 - normCdf(z)) * 100;
  const lo = gradeOf(top(a.t + 0.67 * a.se)), hi = gradeOf(top(a.t - 0.67 * a.se));
  return { lo, hi, mid: gradeOf(top(a.t)), top: top(a.t), rank: Math.max(1, Math.round((top(a.t) / 100) * crowd)), t: a.t, n: rs.length };
}
/** 원점수로 보는 등급. 영어는 90·80·70…점 절대평가 */
export function mockGrade(s, score, items) {
  if (s === 'eng') return Math.max(1, Math.min(9, 10 - Math.floor(score / 10) + (score >= 100 ? 1 : 0)));
  return gradeOf((1 - normCdf(ability(items).t)) * 100);
}

// ── 문항 고르기 ────────────────────────
/** 묶음(같은 지문)을 한 단위로 만든다 */
export function units(meta, ok) {
  const m = new Map();
  for (let i = meta.lo || 0; i < meta.n; i++) if (ok(i)) { const k = meta.c_r[i] ? 'g' + meta.c_r[i] : 'i' + i; if (!m.has(k)) m.set(k, []); m.get(k).push(i); }
  return [...m.values()];
}
export const freshCount = (meta, seen, ok = () => true) => {
  const f = new Set();
  for (let i = meta.lo || 0; i < meta.n; i++) if (ok(i) && !seen[meta.fam[meta.c_f[i]]]) f.add(meta.c_f[i]);
  return f.size;
};
/** 조건에 맞는 새 문항 n개. lv: 추천 난도(가까울수록 잘 뽑힘), exact: 그 난도만, used: 이미 푼 문항 번호, variant: 본 문항군의 변형 허용 */
export function pick(meta, n, { seen = {}, used = new Set(), ok = () => true, lv = 3, exact = false, variant = false, avoid = new Set(), weak = null, r = Math.random } = {}) {
  const good = (i) => ok(i) && (!exact || meta.c_l[i] === lv) && !used.has(meta.c_i[i]) && !avoid.has(meta.c_i[i]) && (variant || !seen[meta.fam[meta.c_f[i]]]);
  const pool = units(meta, good).map((u) => {
    const d = Math.min(...u.map((i) => Math.abs(meta.c_l[i] - lv)));
    let w = [6, 2, 0.4, 0.1, 0.05][d];
    if (weak) w *= 1 + 3 * (weak[meta.unit[meta.c_u[u[0]]]] || 0);
    return [Math.pow(r(), 1 / w), u];
  });
  pool.sort((a, b) => b[0] - a[0]);
  const out = [], fam = new Set();
  for (const [, u] of pool) {
    const v = u.filter((i) => !fam.has(meta.c_f[i]) || variant).sort((a, b) => Math.abs(meta.c_l[a] - lv) - Math.abs(meta.c_l[b] - lv)).slice(0, Math.min(n - out.length, 4)).sort((a, b) => a - b);
    for (const i of v) { if (out.length < n) { out.push(i); fam.add(meta.c_f[i]); } }
    if (out.length >= n) break;
  }
  return out;
}

const share = (n, k) => Array.from({ length: k }, (_, i) => Math.floor(n / k) + (i < n % k ? 1 : 0));
/** 단원·유형 조건을 문항을 거르는 함수로 바꾼다. 비어 있으면 모두 */
export function scopeOk(meta, { u = [], y = [], lv = [] } = {}) {
  const U = u.length && new Set(u), Y = y.length && new Set(y), L = lv.length && new Set(lv);
  return (i) => (!U || U.has(meta.unit[meta.c_u[i]])) && (!Y || Y.has(meta.type[meta.c_t[i]])) && (!L || L.has(meta.c_l[i]));
}
/**
 * 미니테스트. parts: 과목마다 { s, meta, sc:{u,y}, seen, used, level(추천 난도), weak }, lv: 고른 난도들(비면 추천 난도 둘레).
 * 과목 → 난도 → 단원·유형 차례로 고르게 나누고, 한 과목이 모자라면 다른 과목에서 채운다. 돌려주는 값: [[과목, 문항 차례], …]
 */
export function composeMini(parts, n, { lv = [], variant = false, r = Math.random } = {}) {
  const got = parts.map(() => []), dry = parts.map(() => false);
  const fill = (p, k, out) => {
    const m = p.meta, ok = scopeOk(m, { ...p.sc, lv }), fam = new Set(out.map((i) => m.c_f[i])), had = new Set(out), U = {}, T = {}, total = out.length + k, left = [0, 0, 0, 0, 0, 0];
    if (lv.length) { const q = share(total, lv.length), o = shuffle(lv, r); o.forEach((l, i) => (left[l] = q[i])); }
    else { const c = p.level || 3, side = [c - 1, c + 1].filter((l) => l > 0 && l < 6); side.forEach((l) => (left[l] = Math.floor(total * 0.25))); left[c] = total - left.reduce((a, b) => a + b, 0); }
    for (const i of out) { left[m.c_l[i]]--; U[m.c_u[i]] = (U[m.c_u[i]] || 0) + 1; T[m.c_t[i]] = (T[m.c_t[i]] || 0) + 1; }
    const free = (i) => !had.has(i) && !p.used.has(m.c_i[i]) && (variant || (!p.seen[m.fam[m.c_f[i]]] && !fam.has(m.c_f[i])));
    const cap = Math.min(4, Math.max(1, Math.ceil(total / Math.max(1, p.sc?.u?.length || p.sc?.y?.length || 1))));
    let pool = units(m, (i) => ok(i) && free(i)), c = 0;
    // 한 묶음에서 아직 모자란 난도의 문항만 꺼낸다. 모자란 난도가 없는 묶음은 하나만 꺼내고 뒤로 미룬다.
    const cut = (u) => { const F = new Set(), q = [...left], L = u.filter(free).filter((i) => variant || (!F.has(m.c_f[i]) && F.add(m.c_f[i]))).sort((a, b) => left[m.c_l[b]] - left[m.c_l[a]]), out = L.filter((i) => q[m.c_l[i]]-- > 0); return (out.length ? out : L.slice(0, 1)).slice(0, Math.min(cap, k - c)); };
    while (c < k && pool.length) {
      let best = null, bs = -1e9;
      for (const u of pool) {
        const x = cut(u); if (!x.length) continue;
        let v = 0; for (const i of x) v += (left[m.c_l[i]] > 0 ? 1 + left[m.c_l[i]] / total : -1.5) - 0.8 * (U[m.c_u[i]] || 0) - 0.4 * (T[m.c_t[i]] || 0) + (p.weak?.[m.unit[m.c_u[i]]] || 0);
        v = v / x.length + r() * 0.5; if (v > bs) { bs = v; best = [u, x]; }
      }
      if (!best) break;
      for (const i of best[1].sort((a, b) => a - b)) { out.push(i); had.add(i); fam.add(m.c_f[i]); left[m.c_l[i]]--; U[m.c_u[i]] = (U[m.c_u[i]] || 0) + 1; T[m.c_t[i]] = (T[m.c_t[i]] || 0) + 1; c++; }
      pool = pool.filter((u) => u !== best[0]);
    }
    return c;
  };
  for (let need = n; need > 0 && dry.includes(false);) {
    const live = parts.map((_, i) => i).filter((i) => !dry[i]), q = share(need, live.length);
    live.forEach((i, j) => { if (!q[j]) return; const c = fill(parts[i], q[j], got[i]); need -= c; if (c < q[j]) dry[i] = true; });
  }
  // 과목 안에서는 쉬운 것부터. 같은 지문의 문항은 붙여 둔다.
  return parts.flatMap((p, k) => { const m = p.meta, g = new Map(); for (const i of got[k]) { const x = m.c_r[i] ? 'g' + m.c_r[i] : 'i' + i; if (!g.has(x)) g.set(x, []); g.get(x).push(i); } const avg = (u) => u.reduce((a, i) => a + m.c_l[i], 0) / u.length; return [...g.values()].sort((a, b) => avg(a) - avg(b)).flat().map((i) => [p.s, i]); });
}

export const MOCK = {
  kor: { parts: [['독서', 20, ['독서']], ['문학', 15, ['문학']], ['언어', 6, ['언어']], ['화법·작문', 4, ['화법', '작문']]], lv: [3, 9, 17, 11, 5], pts: [[2, 35], [3, 10]] },
  math: { parts: [['객관식', 21, null, 0], ['단답형', 9, null, 1]], lv: [3, 9, 10, 5, 3], pts: [[2, 3], [3, 14], [4, 13]] },
  eng: { parts: [['듣기', 17], ['독해', 28]], lv: [9, 13, 13, 7, 3], pts: [[2, 35], [3, 10]] },
  soc: { areas: [1, 2, 3, 3, 2, 3, 3, 4, 2, 2], lv: [3, 7, 9, 4, 2], pts: [[1.5, 7], [2, 11], [2.5, 7]] },
  sci: { areas: [3, 5, 5, 5, 5, 2], lv: [3, 7, 9, 4, 2], pts: [[1.5, 7], [2, 11], [2.5, 7]] },
};
const SOC_AREAS = ['통합적 관점', '인간, 사회, 환경과 행복', '자연환경과 인간', '문화와 다양성', '생활공간과 사회', '인권 보장과 헌법', '사회 정의와 불평등', '시장경제와 지속가능발전', '세계화와 평화', '미래와 지속가능한 삶'];
const SCI_AREAS = ['과학의 기초', '물질과 규칙성', '시스템과 상호작용', '변화와 다양성', '환경과 에너지', '과학과 미래 사회'];
export const areaOrder = (s, a) => (s === 'soc' ? SOC_AREAS : s === 'sci' ? SCI_AREAS : []).indexOf(a);

/** 모의고사 한 세트. 새 문항이 모자라면 짧은 세트(short)를 돌려준다. */
export function composeMock(s, meta, { seen = {}, used = new Set(), variant = false, r = Math.random } = {}) {
  const spec = MOCK[s], left = [0, ...spec.lv], fam = new Set(), uUse = {}, out = [];
  const free = (i) => !used.has(meta.c_i[i]) && (variant || !seen[meta.fam[meta.c_f[i]]]) && (variant || !fam.has(meta.c_f[i]));
  const area = (i) => meta.area[meta.c_a[i]];
  const score = (u) => u.reduce((a, i) => a + Math.max(-1, left[meta.c_l[i]]) / (spec.lv[meta.c_l[i] - 1] || 1), 0) / u.length - 0.5 * (uUse[meta.c_u[u[0]]] || 0) + r() * 0.35;
  const take = (u) => { for (const i of u) { out.push(i); fam.add(meta.c_f[i]); left[meta.c_l[i]]--; } uUse[meta.c_u[u[0]]] = (uUse[meta.c_u[u[0]]] || 0) + 1; };
  const fill = (n, ok) => {
    let pool = units(meta, (i) => ok(i) && free(i)), k = 0, guard = 0;
    while (k < n && pool.length && guard++ < 200) {
      let best = null, bs = -1e9;
      for (const u of pool) { const v = u.length <= n - k ? score(u) : score(u) - 1.2; if (v > bs) { bs = v; best = u; } }
      const u = best.filter(free).filter((i, a, all) => variant || all.findIndex((j) => meta.c_f[j] === meta.c_f[i]) === a).slice(0, n - k);
      take(u); k += u.length;
      pool = pool.filter((p) => p !== best).map((p) => p.filter(free)).filter((p) => p.length);
    }
    return k;
  };
  if (s === 'eng') {
    const by = new Map();
    for (const u of units(meta, free)) { const k = meta.c_n[u[0]]; if (!by.has(k)) by.set(k, []); by.get(k).push(u); }
    for (let no = 1; no <= 45; no++) {
      if (out.some((i) => i.no === no) || out.filter((i) => meta.c_n[i] === no).length) continue;
      const us = (by.get(no) || []).filter((u) => u.every((i) => variant || !fam.has(meta.c_f[i])));
      if (us.length) take(us.reduce((a, b) => (score(b) > score(a) ? b : a)));
    }
    out.sort((a, b) => meta.c_n[a] - meta.c_n[b]);
  } else if (spec.areas) {
    const A = s === 'soc' ? SOC_AREAS : SCI_AREAS;
    A.forEach((a, k) => fill(spec.areas[k], (i) => area(i) === a));
  } else for (const [, n, areas, sa] of spec.parts) {
    const from = out.length;
    fill(n, (i) => (areas ? areas.includes(area(i)) : meta.c_m[i] === sa));
    if (s === 'math') out.push(...out.splice(from).sort((a, b) => meta.c_l[a] - meta.c_l[b]));
  }
  const need = SUBJECTS[s].items, idx = out.slice(0, need);
  const pts = Array(idx.length).fill(spec.pts[0][0]);
  if (idx.length === need) {
    const o = idx.map((i, k) => [meta.c_l[i], k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let p = 0;
    for (const [v, n] of spec.pts) for (let j = 0; j < n; j++) pts[o[p++][1]] = v;
  } else idx.forEach((i, k) => (pts[k] = meta.c_p[i] / 2));
  return { idx, pts, need };
}

// ── 복습 ─────────────────────────────
export const STEPS = [1, 3, 7];
/** 복습 결과를 반영한다. 맞히면 1·3·7일 뒤, 다 맞히면 졸업(null), 틀리면 처음부터 */
export function nextReview(r, ok, now = new Date()) {
  if (!ok) return { ...r, st: 0, due: dayKey(now), n: (r?.n || 0) + 1 };
  const st = (r?.st || 0) + 1;
  return st > STEPS.length ? null : { ...r, st, due: addDays(STEPS[st - 1], now) };
}

// ── 통계 ─────────────────────────────
export function summary(rec, s) {
  const R = rec.filter((r) => r[2] === s), U = {}, T = {}, L = [null, [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]];
  let ok = 0, sec = 0, tn = 0;
  for (const r of R) {
    ok += r[4]; if (r[5]) { sec += r[5]; tn++; } // 종이로 푼 문항은 걸린 시간을 모른다
    L[r[3]][0] += r[4]; L[r[3]][1]++;
    if (r[7]) { U[r[7]] ||= [0, 0]; U[r[7]][0] += r[4]; U[r[7]][1]++; }
    if (!r[4] && r[6]) T[r[6]] = (T[r[6]] || 0) + 1;
  }
  const weak = Object.entries(U).filter(([, v]) => v[1] >= 2 && v[0] / v[1] < 0.7).sort((a, b) => (a[1][0] + 1) / (a[1][1] + 2) - (b[1][0] + 1) / (b[1][1] + 2));
  return { n: R.length, ok, rate: R.length ? ok / R.length : 0, sec: tn ? sec / tn : 0, level: L, weak, traps: Object.entries(T).sort((a, b) => b[1] - a[1]) };
}
export const responses = (rec, s) => rec.filter((r) => r[2] === s).map((r) => [r[3], r[4]]);
export const xpFor = (lv, ok) => (ok ? lv * 10 : 2);

// ── 대결·순위(모두 가상) ─────────────────────
export const RIVALS = [
  { id: 'a', name: '새벽 자판기', t: -0.2, desc: '5등급쯤, 느긋하게 푸는 상대' },
  { id: 'b', name: '도서관 자판기', t: 0.75, desc: '3등급쯤, 고르게 푸는 상대' },
  { id: 'c', name: '교무실 자판기', t: 1.85, desc: '1등급쯤, 어려운 문제도 빠른 상대' },
];
export function rivalPlay(rv, lv, sec, r) {
  const p = 1 / (1 + Math.exp(DIFF[lv] - rv.t));
  return { ok: r() < p ? 1 : 0, sec: Math.round(sec * (0.55 + r() * 0.6) * (1.15 - 0.12 * rv.t)) };
}
const NAMES = ['커피 자판기', '생수 자판기', '컵라면 자판기', '우산 자판기', '책 자판기', '꽃 자판기', '우유 자판기', '과자 자판기', '배터리 자판기'];
export function league(week, xp, now = new Date()) {
  const r = rng([...week].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)), f = (((now.getDay() + 6) % 7) + now.getHours() / 24) / 7;
  const rows = NAMES.map((name) => { const goal = 120 + r() * r() * 1900, bend = 0.7 + r() * 0.7; return { name, xp: Math.round(goal * Math.pow(f, bend)) }; });
  rows.push({ name: '나', xp, me: true });
  return rows.sort((a, b) => b.xp - a.xp || (a.me ? -1 : 1));
}

// ── 수식 읽기 ──────────────────────────
const READ = [
  [/\\left|\\right|\\displaystyle|\\,|\\;|\\!|\\quad|\\qquad|~/g, ' '], [/\\(?:text|mathrm|mbox|textbf)\{([^{}]*)\}/g, ' $1 '],
  [/\\(?:overline|bar)\{([^{}]*)\}/g, ' $1 '], [/\\vec\{([^{}]*)\}/g, ' 벡터 $1 '], [/\\hat\{?([a-z])\}?/g, ' $1 햇 '],
  [/\\lim_\{([^{}]*?)\\to([^{}]*?)([+-])\}/g, (_, a, b, c) => ` 리미트 ${a} 가 ${b} 의 ${c === '+' ? '오른쪽' : '왼쪽'}에서 다가갈 때 `], [/\^(?:\{(\d*)([+-])\}|([+-]))/g, (_, n, a, b) => ` ${n || ''} ${(a || b) === '+' ? '플러스' : '마이너스'} `],
  [/\\lim_\{([^{}]*?)\\to([^{}]*)\}/g, ' 리미트 $1 가 $2 로 갈 때 '], [/\\int_\{?([^{}^\s]+)\}?\^\{?([^{}\s]+)\}?/g, ' 인테그랄 $1 에서 $2 까지 '], [/\\int/g, ' 인테그랄 '],
  [/\\sum_\{([a-z])=([^{}]*)\}\^\{?([^{}\s]+)\}?/g, ' 시그마 $1 은 $2 부터 $3 까지 '],
  [/\\log_\{?([^{}\s\\])\}?/g, ' 로그 $1 의 '], [/\\log_\{([^{}]*)\}/g, ' 로그 $1 의 '], [/\\log/g, ' 로그 '], [/\\ln/g, ' 자연로그 '],
  [/\\sin/g, ' 사인 '], [/\\cos/g, ' 코사인 '], [/\\tan/g, ' 탄젠트 '],
  [/\{\}_\{?([^{}]+?)\}?\s*(?:\\mathrm)?\{?P\}?\s*_\{?([^{}])\}?/g, ' $1 피 $2 '], [/\{\}_\{?([^{}]+?)\}?\s*(?:\\mathrm)?\{?C\}?\s*_\{?([^{}])\}?/g, ' $1 씨 $2 '],
  [/\{\}_\{?([^{}]+?)\}?\s*(?:\\mathrm)?\{?H\}?\s*_\{?([^{}])\}?/g, ' $1 에이치 $2 '], [/\{\}_\{?([^{}])\}?\s*\\Pi_\{?([^{}])\}?/g, ' $1 파이 $2 '],
  [/\^\{?\\prime\\prime\}?/g, ' 투 프라임 '], [/\^\{?\\prime\}?/g, ' 프라임 '], [/([fgh])\^\{-1\}/g, ' $1 의 역함수 '], [/\^\{?C\}?(?![a-zA-Z])/g, ' 의 여집합 '], [/\^\{?\\circ\}?/g, ' 도 '], [/\^(?:\{2\}|2)/g, ' 제곱 '], [/\^(?:\{3\}|3)/g, ' 세제곱 '], [/\^\{([^{}]*)\}/g, ' 의 $1 승 '], [/\^([0-9a-zA-Z])/g, ' 의 $1 승 '], [/\^(\\[a-zA-Z]+)/g, ' 의 $1 승 '],
  [/_\{([^{}]*)\}/g, ' $1 '], [/_([0-9a-zA-Z])/g, ' $1 '], [/'/g, ' 프라임 '],
  [/\\times|\\cdot/g, ' 곱하기 '], [/\\div/g, ' 나누기 '], [/\\pm/g, ' 플러스마이너스 '], [/\\leq?|≤/g, ' 작거나 같다 '], [/\\geq?|≥/g, ' 크거나 같다 '], [/\\neq?/g, ' 같지 않다 '],
  [/\\pi/g, ' 파이 '], [/\\theta/g, ' 세타 '], [/\\alpha/g, ' 알파 '], [/\\beta/g, ' 베타 '], [/\\sigma/g, ' 시그마 '], [/\\Delta/g, ' 델타 '], [/\\infty/g, ' 무한대 '],
  [/\\cap/g, ' 교집합 '], [/\\cup/g, ' 합집합 '], [/\\subset/g, ' 은 부분집합 '], [/\\in\b/g, ' 은 원소 '], [/\\to|\\rightarrow|→/g, ' 에서 '], [/\\cdots|\\ldots|\\dots/g, ' 이어서 '],
  [/\\approx/g, ' 약 '], [/\\triangle/g, ' 삼각형 '], [/\\angle/g, ' 각 '], [/\\%/g, ' 퍼센트 '], [/=/g, ' 은 '], [/\+/g, ' 더하기 '], [/<|&lt;/g, ' 보다 작다 '], [/>|&gt;/g, ' 보다 크다 '], [/\|/g, ' '], [/:/g, ' 대 '],
  [/(^|[(,\s])-/g, '$1 마이너스 '], [/-/g, ' 빼기 '], [/\\[a-zA-Z]+/g, ' '], [/[{}\\]/g, ' '],
];
const ARG = '(?:\\{((?:[^{}]|\\{(?:[^{}]|\\{[^{}]*\\})*\\})*)\\}|([0-9a-zA-Z]|\\\\[a-zA-Z]+))', FRAC = new RegExp(`\\\\[dt]?frac\\s*${ARG}\\s*${ARG}`, 'g'), CBRT = new RegExp(`\\\\sqrt\\[(\\d|n)\\]\\s*${ARG}`, 'g'), SQRT = new RegExp(`\\\\sqrt\\s*${ARG}`, 'g');
export function readTex(t) {
  t = t.replace(/\\(?:begin|end)\{[a-z]+\}(?:\{[a-z|]*\})?/g, ' ').replace(/\\\\/g, ', ').replace(/&(?!lt;|gt;|amp;)/g, ' ');
  for (let k = 0; k < 6; k++) {
    const u = t.replace(FRAC, (_, a, b, c, d) => ` ${c ?? d} 분의 ${a ?? b} `).replace(CBRT, (_, n, a, b) => ` ${n === '3' ? '세' : n === '4' ? '네' : n + ' '}제곱근 ${a ?? b} `).replace(SQRT, (_, a, b) => ` 루트 ${a ?? b} `);
    if (u === t) break;
    t = u;
  }
  for (const [a, b] of READ) t = t.replace(a, b);
  return t.replace(/\s+/g, ' ').trim();
}
export function plain(html) {
  const s = String(html).replace(/\\\$/g, '\u0001').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<\/(p|tr|li|div)>/g, ' ').replace(/<[a-z/][^<>]*>/gi, '');
  return s.split('$').map((p, i) => (i % 2 ? readTex(p) : p)).join(' ').replace(/\u0001/g, '달러 ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/[“”‘’〈〉「」]/g, '').replace(/→/g, ', ').replace(/\s+([,.을를은는이가과와도의로])/g, '$1').replace(/\s+/g, ' ').trim();
}
export const sentences = (t) => (t.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)|[^\s]+/g) || [t]).map((x) => x.trim()).filter(Boolean).reduce((a, x) => { const l = a[a.length - 1]; if (l && (l.length < 14 || /\d\.$/.test(l) || /(^|\s)[ㄱ-ㅎ가-라]\.$/.test(l))) a[a.length - 1] = `${l} ${x}`; else a.push(x); return a; }, []);

/** 풀이를 문장마다 나눈다. 따옴표나 수식 안에서는 끊지 않는다. */
export function lines(s) {
  return String(s ?? '').split(/(?<=[다까요]\.) +/).filter(Boolean).reduce((a, x) => { const l = a[a.length - 1]; if (l && ((l.match(/“/g) || []).length > (l.match(/”/g) || []).length || /\([^()]*$/.test(l) || ((l.match(/(?<!\\)\$/g) || []).length % 2))) a[a.length - 1] = `${l} ${x}`; else a.push(x); return a; }, []);
}
/** 영어 글을 문장으로 나눈다. 출제 쪽 lis_ko.py의 cut과 같은 규칙이라 해석과 짝이 맞는다. a.m.·p.m. 뒤는 새 문장일 때만 끊는다. */
export const cutEn = (t) => String(t).split(/(?<=[.!?][”’])\s+(?=[A-Z“‘])|(?<=(?<!\bMr)(?<!\bMs)(?<!\bDr)(?<!\bMrs)[.!?])\s+(?=[A-Z“‘0-9])/);
const JUDGE = /(?:^| )([ㄱ-ㅎA-E])[은는] (옳다|옳지 않다)\. /g;
/** 'ㄱ은 옳다. … ㄴ은 옳지 않다. …' 꼴의 풀이를 진술마다 나눈다. 그 꼴이 아니면 null */
export function judged(sol) {
  const H = [...String(sol).matchAll(JUDGE)];
  return H.length < 2 || H[0].index ? null : H.map((m, i) => ({ k: m[1], ok: m[2] === '옳다', t: sol.slice(m.index + m[0].length, H[i + 1]?.index).trim() }));
}
/** 다른 선택지의 까닭에서 되풀이되는 부분(정답 풀이, 번호, 진술마다의 까닭)을 덜어 낸다 */
export function shortWhy(w, i, sol) {
  w = String(w).replace(new RegExp(`^${'①②③④⑤'[i]}\\s*`), '');
  if (sol && w.length > sol.length && w.endsWith(sol)) w = w.slice(0, -sol.length).trim();
  const H = [...w.matchAll(/(?:^| )([ㄱ-ㅎA-E][은는] (?:옳지 않은데 골랐다|옳은데 빠졌다|옳지 않다|옳다))\. /g)];
  return H.length && !H[0].index ? `${H.map((m) => m[1]).join('. ')}.` : w;
}
export const isFill = (w) => /^조건에 맞지 않는 값이다/.test(w);

const N = ['1번', '2번', '3번', '4번', '5번'];
/** 5단계 음성 강의 대본(450~650자를 목표). q: 문제, a: 정답 파일의 항목, my: 내가 고른 답 */
export function lecture(q, a, my, info) {
  const P = (x) => plain(x).replace(/([^.!?])$/, '$1.');
  const mc = Array.isArray(a.why), W = [];
  if (mc) for (const i of [my, ...a.why.keys()]) { if (i == null || i < 0 || i === a.ans || W.some((w) => w[0] === i)) continue; W.push([i, `${N[i]}은 답이 아닙니다. ${P(a.why[i])}`]); }
  else for (const [v, w] of a.wr || []) W.push([v, `${v}${josaRa(v)} 답했다면, ${P(w)}`]);
  const cut = (t, n) => { if (t.length <= n) return t; const s = sentences(t); let o = s[0]; for (const x of s.slice(1)) { if ((o + x).length > n) break; o += ' ' + x; } return o; };
  const steps = [
    ['핵심 포인트', `${info.unit} 단원에서 나온 ${info.type} 문제입니다. 먼저 이것을 기억하세요. ${P(a.key)}`],
    ['접근법', P(a.app)],
    ['정답 풀이', `${mc ? `정답은 ${N[a.ans]}입니다.` : `정답은 ${a.ans}입니다.`} ${cut(P(a.sol), 260)}`],
    ['오답 체크', ''],
    ['시험장 팁', `${P(a.tip)} 이 문제의 난도는 ${info.lv}단계이고, 시험장에서는 ${info.sec >= 60 ? `${Math.floor(info.sec / 60)}분${info.sec % 60 ? ` ${info.sec % 60}초` : ''}` : `${info.sec}초`} 안에 푸는 것이 목표입니다.`],
  ];
  const size = () => steps.reduce((t, s) => t + s[1].length, 0);
  for (const [, w] of W) { const x = cut(w, 150); if (steps[3][1] && size() + x.length > 640) continue; steps[3][1] = `${steps[3][1]} ${x}`.trim(); }
  if (!steps[3][1]) steps[3][1] = '선택지를 하나씩 근거와 맞춰 보며 지워 나가세요.';
  const PAD = [[1, '문제를 다시 읽으면서 주어진 조건에 밑줄을 긋고, 무엇을 묻는지 한 문장으로 말해 보세요.'], [3, '틀린 선택지는 어디에서 틀렸는지 낱말 하나를 짚어 말할 수 있어야 합니다.'], [4, '풀이를 덮고 처음부터 혼자 다시 풀어 본 뒤, 막힌 곳이 있으면 복습 상자에 넣어 두세요.'], [0, '이 내용이 낯설다면 개념 카드에서 같은 단원을 찾아 먼저 읽어도 좋습니다.']];
  for (const [i, t] of PAD) if (size() < 450) steps[i][1] += ' ' + t;
  return steps.map(([name, text]) => ({ name, text }));
}
/** 숫자를 읽은 끝소리에 맞춰 이/가를 고른다 */
export const iga = (v) => (/[013678]$/.test(String(v)) ? '이' : '가');
const josaRa = (v) => (/[1378]$/.test(String(v)) ? '이라고' : /[06]$/.test(String(v)) ? '이라고' : '라고');
