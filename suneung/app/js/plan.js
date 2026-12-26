// 목표·성적 → 심층 리포트, 목표에 닿을 가능성, 공부계획. 화면과 무관한 계산만 둔다(test/plan.test.mjs).
import { SUBJECTS, SUBJECT_KEYS, ability, chance, levelPos, normCdf, rng, dayKey } from './core.js';
export { blankProf, cleanProf, mergeProf } from './core.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/** 표준정규분포의 역함수(Acklam 근사) */
export function normInv(p) {
  p = clamp(p, 1e-6, 1 - 1e-6);
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572], c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p > 0.97575) return -normInv(1 - p);
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// ── 시험 날짜와 등급 ─────────────────────────
const SURE = { 2027: 18, 2028: 16 }; // 교육부가 발표한 수능 날짜(2028·2029학년도). 그 뒤는 11월 셋째 목요일로 어림한다.
const noonOf = (y, m, d) => new Date(y, m, d, 12);
/** 지금 학년이 치를 수능. 학년은 3월에 바뀌고, 이미 지났으면 다음 해 시험을 본다. */
export function csat(grade, now = new Date()) {
  const school = now.getMonth() < 2 ? now.getFullYear() - 1 : now.getFullYear();
  let y = school + 3 - grade;
  const day = (v) => SURE[v] || 1 + ((11 - noonOf(v, 10, 1).getDay()) % 7) + 14;
  if (noonOf(y, 10, day(y)) < now) y++;
  const at = noonOf(y, 10, day(y)), left = Math.round((at - noonOf(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  return { at, key: dayKey(at), left, weeks: left / 7, sure: !!SURE[y], year: y + 1 };
}
const FLOOR = [96, 89, 77, 60, 40, 23, 11, 4, 0], MID = [98, 92.5, 83, 68.5, 50, 31.5, 17, 7.5, 2];
export const gradeByPct = (p) => FLOOR.findIndex((f) => p >= f) + 1;
export const pctFloor = (g) => FLOOR[g - 1];
export const engByRaw = (r) => clamp(10 - Math.floor(r / 10), 1, 9);
/** 내신 5등급제의 누적 비율(위에서 몇 %까지) */
export const GPA5 = [10, 34, 66, 90, 100];
const engZ = (raw) => (raw - 60) / 17;
/** 성적 한 칸({ gr, v }): v는 백분위(영어는 원점수), 없으면 등급의 가운데로 본다 */
export function scoreZ(s, c) {
  if (!c || (!c.gr && c.v == null)) return null;
  if (s === 'eng') return engZ(c.v ?? (c.gr === 1 ? 94 : clamp(104 - c.gr * 10, 10, 94)));
  return normInv(clamp(c.v ?? MID[c.gr - 1], 0.5, 99.6) / 100);
}
export const gradeAt = (s, z) => (s === 'eng' ? engByRaw(clamp(z * 17 + 60, 0, 100)) : gradeByPct(normCdf(z) * 100));
export const valueAt = (s, z) => (s === 'eng' ? clamp(Math.round(z * 17 + 60), 0, 100) : clamp(Math.round(normCdf(z) * 100), 1, 99));
export const needZ = (s, g) => (s === 'eng' ? engZ(g >= 9 ? 0 : 100 - g * 10) : normInv(clamp(FLOOR[g - 1], 0.5, 99.6) / 100));

// ── 목표에 닿을 가능성 ─────────────────────────
// 가정: 한 과목을 H시간 공부하면 실력이 0.55·ln(1+H/150)만큼 오른다(표준편차 단위). 처음에는 빨리, 뒤로 갈수록 천천히.
// 실제 학생 자료로 맞춘 값이 아니므로 화면에는 반드시 '참고용'과 범위를 함께 보인다.
export const growth = (hours) => 0.55 * Math.log(1 + Math.max(0, hours) / 150);
const WEIGHT = { kor: 1, math: 1.1, eng: 0.8, soc: 0.7, sci: 0.7 };
/** 최근 모의고사 세 번의 성적(새것에 무게) */
export function standingZ(exams, s) {
  const L = exams.filter((x) => scoreZ(s, x.s?.[s]) != null).slice(-3).reverse(), w = [1, 0.5, 0.25];
  if (!L.length) return null;
  const W = L.reduce((a, _, i) => a + w[i], 0);
  return { z: L.reduce((a, x, i) => a + w[i] * scoreZ(s, x.s[s]), 0) / W, sd: 0.3 * Math.sqrt(L.reduce((a, _, i) => a + w[i] ** 2, 0)) / W, n: L.length, last: L[0], prev: L[1] || null };
}
/** 과목별 시간 비율: 목표와의 차이가 큰 과목에 더 준다 */
export function shares(prof, est = {}) {
  const raw = {};
  for (const s of SUBJECT_KEYS) { const a = standingZ(prof.exams, s) || est[s], g = prof.want[s]; raw[s] = WEIGHT[s] * clamp((a && g ? needZ(s, g) - a.z : 0.4) + 0.55, 0.3, 1.9); }
  const t = SUBJECT_KEYS.reduce((a, s) => a + raw[s], 0);
  return Object.fromEntries(SUBJECT_KEYS.map((s) => [s, raw[s] / t]));
}
export const weekMin = (prof) => prof.week.reduce((a, b) => a + b, 0);
const show = (p) => clamp(Math.round(p * 20) * 5, 5, 95);
/**
 * 과목마다 목표 등급에 닿을 가능성과, 국·수·탐 백분위 평균이 합격선(cut)에 닿을 가능성. pace: 계획한 시간의 몇 배를 하는가.
 * 성적이나 목표가 하나도 없으면 null
 */
export function outlook(prof, grade, { now = new Date(), pace = 1, extra = 0, est = {} } = {}) {
  const ex = csat(grade, now), sh = shares(prof, est), hours = ((weekMin(prof) + extra * 7) / 60) * ex.weeks * pace, by = {}, sdG = 0.2 + 0.15 * clamp(ex.weeks / 50, 0, 1);
  for (const s of SUBJECT_KEYS) {
    const a = standingZ(prof.exams, s) || est[s], g = prof.want[s];
    if (!a) continue;
    const up = growth(hours * sh[s]), sd = Math.hypot(a.sd, sdG), end = a.z + up, o = { s, z: a.z, end, sd, up, hours: hours * sh[s], now: gradeAt(s, a.z), val: valueAt(s, a.z), will: gradeAt(s, end), willVal: valueAt(s, end), est: !!a.est, last: a.last || null, prev: a.prev || null };
    if (g) { const nz = needZ(s, g), P = (k) => normCdf((a.z + up * k - nz) / sd); Object.assign(o, { want: g, need: nz, gap: nz - a.z, wantVal: s === 'eng' ? 100 - g * 10 : pctFloor(g), p: P(1), lo: show(P(0.6)), hi: show(P(1.4)), mid: show(P(1)) }); }
    by[s] = o;
  }
  const L = Object.values(by); if (!L.length) return null;
  const core = ['kor', 'math', 'soc', 'sci'].every((s) => by[s]), W = { kor: 1 / 3, math: 1 / 3, soc: 1 / 6, sci: 1 / 6 };
  let all = null;
  if (core) {
    const cut = prof.cut || (Object.keys(W).every((s) => by[s].want) ? Object.keys(W).reduce((a, s) => a + W[s] * pctFloor(by[s].want), 0) : null), avg = (f) => Object.keys(W).reduce((a, s) => a + W[s] * normCdf(f(by[s])) * 100, 0);
    all = { avg: avg((o) => o.z), end: avg((o) => o.end), from: avg((o) => o.z + o.up * 0.6), to: avg((o) => o.z + o.up * 1.4), cut, own: !!prof.cut };
    if (cut) {
      const P = (k) => { const r = rng(2028), g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); let ok = 0; const N = 3000; for (let i = 0; i < N; i++) { const c = g(); if (avg((o) => o.z + o.up * k + o.sd * (0.6 * c + 0.8 * g())) >= cut) ok++; } return ok / N; };
      Object.assign(all, { p: P(1), lo: show(P(0.6)), hi: show(P(1.4)), mid: show(P(1)) });
    }
  }
  return { exam: ex, hours, by, all, share: sh };
}
/** 다음 모의고사에서 받아야 할 점수: 목표까지 가는 길을 공부한 시간에 맞춰 나눈다 */
export function milestone(prof, grade, at, now = new Date(), est = {}) {
  const o = outlook(prof, grade, { now, est }); if (!o) return null;
  const f = clamp((at - now) / (o.exam.at - now), 0, 1);
  return Object.fromEntries(Object.values(o.by).filter((x) => x.want).map((x) => { const k = x.gap > 0 ? growth(x.hours * f) / Math.max(1e-6, growth(x.hours)) : 0; return [x.s, valueAt(x.s, x.z + Math.max(0, x.gap) * k)]; }));
}
/** 앞으로 볼 큰 시험. 날짜는 학교마다 안내가 다를 수 있어 달만 적는다. 2028학년도부터 하반기 평가원 모의평가는 8월 */
export function nextExams(grade, now = new Date()) {
  const ex = csat(grade, now), out = [];
  for (let y = now.getFullYear(), m = now.getMonth() + 1; y < ex.at.getFullYear() || (y === ex.at.getFullYear() && m < 10); m++) {
    if (m > 11) { m = 0; y++; }
    const third = y === ex.at.getFullYear();
    const n = m === 2 ? '3월 학력평가' : m === 5 ? (third ? '6월 모의평가' : '6월 학력평가') : third && m === 7 ? '8월 모의평가' : !third && m === 8 ? '9월 학력평가' : m === 9 ? '10월 학력평가' : null;
    if (n) out.push({ name: n, y, m: m + 1, at: noonOf(y, m, 15) });
    if (out.length > 12) break;
  }
  return out;
}

/** 가장 최근에 치렀을 시험부터 여섯 개. 고3은 6월과 9월(2028학년도부터 8월)이 평가원, 나머지는 교육청 시험이다. */
export function recentExams(grade, now = new Date()) {
  const yr = (y, m) => (m < 2 ? y - 1 : y), out = [], cur = yr(now.getFullYear(), now.getMonth());
  for (let y = now.getFullYear(), m = now.getMonth(), k = 0; k < 24 && out.length < 6; k++, m--) {
    if (m < 0) { m = 11; y--; }
    const g = grade - (cur - yr(y, m)); if (g < 1) break;
    const L = g < 3 ? { 2: '3월 학력평가', 5: '6월 학력평가', 8: '9월 학력평가', 9: '10월 학력평가' } : { 2: '3월 학력평가', 4: '5월 학력평가', 5: '6월 모의평가', 6: '7월 학력평가', [y > 2026 ? 7 : 8]: `${y > 2026 ? 8 : 9}월 모의평가`, 9: '10월 학력평가', 10: '수능' };
    if (L[m]) out.push({ t: `${y}-${String(m + 1).padStart(2, '0')}`, g, name: L[m], by: /모의평가|수능/.test(L[m]) ? '평가원' : '교육청' });
  }
  return out;
}
/** 모의고사 성적이 없는 과목은 앱에서 푼 기록으로 어림한다(10문항부터). 모의고사보다 넓은 범위로 본다. */
export function estimate(rec) {
  const out = {};
  for (const s of SUBJECT_KEYS) { const rs = rec.filter((r) => r[2] === s).map((r) => [r[3], r[4]]); if (rs.length < 10) continue; const a = ability(rs.slice(-120)); out[s] = { z: clamp(a.t, -2.2, 2.2), sd: Math.hypot(0.35, a.se), n: rs.length, est: true }; }
  return out;
}
/**
 * 내신: 목표 평균에 닿으려면 남은 학기에 몇 등급이 필요한가. 3학년 1학기까지 다섯 학기를 똑같이 센다.
 * best: 남은 학기를 모두 1등급으로 채웠을 때의 평균
 */
export function gpaPath(prof, grade, now = new Date()) {
  const m = now.getMonth(), done = Math.min(5, (grade - 1) * 2 + (m < 2 ? 2 : m < 8 ? 0 : 1)), left = 5 - done, { gpa, gpaWant: want } = prof;
  if (!want) return null;
  if (!gpa || !done) return { done, left, need: want, best: 1, ok: true };
  if (!left) return { done, left, need: null, best: gpa, ok: gpa <= want };
  const need = (want * 5 - gpa * done) / left, best = (gpa * done + left) / 5;
  return { done, left, need, best, ok: need >= 1 };
}

// ── 심층 리포트 ─────────────────────────
const HASTE = 0.55, SLOW = 1.35;
/** 킬러에만 나오는 단원은 빼고 센다 */
const baseUnits = (m) => (m.bu ||= [...new Set(m.c_u.slice(0, m.n))].sort((a, b) => a - b).map((u) => m.unit[u]));
/**
 * 한 학년의 풀이 기록을 과목마다 뜯어본다. metas: 과목 → 문항 표(없는 과목은 유형·권장 시간 분석을 건너뛴다).
 * lag: 같은 실력이면 맞혔을 문제 수보다 얼마나 덜(-)·더(+) 맞혔나. 문제가 적으면 0 쪽으로 당긴다.
 */
export function deep(per, metas = {}, now = new Date()) {
  const out = {};
  for (const s of SUBJECT_KEYS) {
    const R = per.rec.filter((r) => r[2] === s && SUBJECTS[s]), m = metas[s], rs = R.map((r) => [r[3], r[4]]), a = ability(rs.slice(-120));
    if (m && !m.at) m.at = new Map(m.c_i.map((id, i) => [id, i]));
    const U = {}, T = {}, X = {}, L = [1, 2, 3, 4, 5].map((lv) => ({ lv, ok: 0, n: 0, exp: chance(a.t, lv) })), q = { fastOk: 0, slowOk: 0, fastBad: 0, slowBad: 0 };
    let ok = 0, sec = 0, rec = 0, timed = 0;
    const add = (o, k, r, i, ratio) => { const e = (o[k] ||= { k, ok: 0, n: 0, exp: 0, fast: 0, slow: 0, traps: {}, last: 0 }); e.ok += r[4]; e.n++; e.exp += chance(a.t, r[3]); e.last = Math.max(e.last, r[0]); if (!r[4]) { if (ratio && ratio < HASTE) e.fast++; if (ratio && ratio > SLOW) e.slow++; if (r[6]) e.traps[r[6]] = (e.traps[r[6]] || 0) + 1; } };
    for (const r of R) {
      const i = m?.at.get(r[1]), std = i == null ? 0 : m.c_s[i], ratio = std && r[5] ? r[5] / std : 0;
      ok += r[4]; L[r[3] - 1].n++; L[r[3] - 1].ok += r[4];
      if (ratio) { timed++; sec += r[5]; rec += std; if (r[4]) q[ratio > SLOW ? 'slowOk' : 'fastOk']++; else if (ratio < HASTE) q.fastBad++; else if (ratio > SLOW) q.slowBad++; }
      if (!r[4] && r[6]) X[r[6]] = (X[r[6]] || 0) + 1;
      const u = r[7] || (i != null ? m.unit[m.c_u[i]] : ''); if (u) add(U, u, r, i, ratio);
      if (i != null) add(T, m.type[m.c_t[i]], r, i, ratio);
    }
    const rank = (o) => Object.values(o).map((e) => ({ ...e, lag: (e.ok - e.exp) / (e.n + 3) })).sort((x, y) => x.lag - y.lag);
    const units = rank(U), bad = R.length - ok, traps = Object.entries(X).sort((x, y) => y[1] - x[1]);
    // 주마다 그때까지의 최근 60문제로 다시 잰 실력(난도 눈금)
    const trend = []; for (let k = 5; k >= 0; k--) { const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7 * k, 23, 59).getTime(), b = R.filter((r) => r[0] <= end), w = b.filter((r) => r[0] > end - 7 * 864e5).length; trend.push({ k, w, pos: b.length >= 5 ? levelPos(ability(b.slice(-60).map((r) => [r[3], r[4]])).t) : null }); }
    out[s] = { s, n: R.length, ok, bad, rate: R.length ? ok / R.length : 0, t: a.t, pos: levelPos(a.t), lo: levelPos(a.t - a.se), hi: levelPos(a.t + a.se), level: L, units, types: rank(T), traps, time: timed ? sec / rec : 0, avgSec: timed ? sec / timed : 0, quad: q, trend,
      total: m ? baseUnits(m).length : units.length, touched: units.length, fresh: m ? baseUnits(m).filter((u) => !U[u]) : [], enough: R.length >= 10,
      weak: units.filter((u) => u.n >= 3 && u.lag < -0.06), strong: units.filter((u) => u.n >= 3 && u.lag > 0.08).reverse() };
  }
  return out;
}
/** 틀린 모양으로 본 까닭: rush 서두름, gap 개념 빈틈, trap 같은 함정, mix 섞임 */
export function cause(e) {
  const bad = e.n - e.ok; if (bad < 2) return { k: 'mix' };
  const [t, c] = Object.entries(e.traps || {}).sort((a, b) => b[1] - a[1])[0] || ['', 0];
  if (c >= 2 && c / bad >= 0.45) return { k: 'trap', t, c, bad };
  if (e.fast / bad >= 0.5) return { k: 'rush', c: e.fast, bad };
  if (e.slow / bad >= 0.4) return { k: 'gap', c: e.slow, bad };
  return { k: 'mix', bad };
}
/** 한 과목에서 눈에 띄는 점을 문장으로. good: 잘하는 점 */
export function findings(r) {
  const out = [], pc = (a, b) => `${Math.round((a / b) * 100)}%`, sum = (L, k) => L.reduce((a, l) => a + l[k], 0);
  if (!r.enough) return out;
  const lo = r.level.slice(0, 2), hi = r.level.slice(3), n1 = sum(lo, 'n'), n2 = sum(hi, 'n'), e1 = n1 && lo.reduce((a, l) => a + l.exp * l.n, 0) / n1, e2 = n2 && hi.reduce((a, l) => a + l.exp * l.n, 0) / n2, o1 = sum(lo, 'ok') / n1, o2 = sum(hi, 'ok') / n2;
  if (n1 >= 5 && o1 < e1 - 0.1) out.push({ k: 'easy', t: `쉬운 1·2단계에서 ${n1}문항 중 ${n1 - sum(lo, 'ok')}문항을 놓쳤습니다. 이 실력이면 ${Math.max(0, Math.round(n1 * (1 - e1)))}문항쯤 틀리는 것이 보통입니다.` });
  if (n2 >= 4 && o2 > e2 + 0.1) out.push({ k: 'hard', good: 1, t: `어려운 4·5단계를 ${pc(sum(hi, 'ok'), n2)} 맞혔습니다. 이 실력에서 기대되는 ${Math.round(e2 * 100)}%보다 높습니다.` });
  if (r.quad.fastBad >= 3 && r.quad.fastBad / r.bad >= 0.3) out.push({ k: 'rush', t: `틀린 ${r.bad}문항 가운데 ${r.quad.fastBad}문항은 권장 시간의 절반쯤만 쓰고 답했습니다.` });
  if (r.quad.slowBad >= 3 && r.quad.slowBad / r.bad >= 0.3) out.push({ k: 'slow', t: `오래 붙잡고도 틀린 문항이 ${r.quad.slowBad}개입니다. 시험에서는 표시해 두고 넘어가는 연습이 필요합니다.` });
  if (r.time > 1.2) out.push({ k: 'time', t: `한 문항에 권장 시간보다 평균 ${Math.round((r.time - 1) * 100)}% 더 씁니다.` });
  else if (r.time && r.time < 0.85 && r.rate >= 0.7) out.push({ k: 'time', good: 1, t: `권장 시간보다 ${Math.round((1 - r.time) * 100)}% 빨리 풀면서 ${pc(r.ok, r.n)} 맞힙니다.` });
  const [t, c] = r.traps[0] || []; if (c >= 3 && c / r.bad >= 0.25) out.push({ k: 'trap', t: `틀린 ${r.bad}문항 가운데 ${c}문항이 ‘${t}’ 함정입니다.` });
  const L = r.trend.filter((x) => x.pos != null), d = L.length > 1 ? L.at(-1).pos - L[0].pos : 0;
  if (Math.abs(d) >= 0.3) out.push({ k: 'trend', good: d > 0 ? 1 : 0, t: `${L[0].k}주 전보다 난도 눈금으로 ${Math.abs(d).toFixed(1)}단계 ${d > 0 ? '올랐습니다' : '내려왔습니다'}.` });
  if (r.fresh.length / r.total >= 0.4) out.push({ k: 'fresh', t: `단원 ${r.total}개 가운데 ${r.fresh.length}개는 아직 한 문제도 풀지 않았습니다.` });
  return out;
}
/** 먼저 손볼 곳. 약한 정도 × 목표와의 차이 × 과목 무게로 줄을 세운다. */
export function priorities(rep, prof, n = 6) {
  const out = [];
  for (const s of SUBJECT_KEYS) {
    const a = standingZ(prof.exams, s), g = prof.want[s], gap = a && g ? clamp(needZ(s, g) - a.z + 0.5, 0.35, 1.8) : 0.8;
    for (const u of rep[s].weak) out.push({ s, u: u.k, ok: u.ok, n: u.n, lag: u.lag, why: cause(u), score: -u.lag * gap * WEIGHT[s] * Math.sqrt(Math.min(u.n, 12)) });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, n);
}

// ── 공부계획 ─────────────────────────
const AVG = { kor: 105, math: 180, eng: 90, soc: 91, sci: 89 };
export const KIND = { weak: '약점 보충', rev: '오늘 복습', next: '새 단원', firm: '유형 다지기', irt: '실력 맞춤 테스트', mock: '모의고사 한 과목' };
/** 풀이에 해설 읽는 시간을 절반 더한다 */
export const countFor = (s, min) => clamp(Math.round((min * 60) / (AVG[s] * 1.5)), 3, 30);
/** 수능까지 남은 기간을 셋으로 나눈 단계 */
export function stage(weeks) {
  const S = [['개념 채우기', '안 풀어 본 단원을 열고 약한 단원을 메웁니다.', [2, 3]], ['유형 넓히기', '단원마다 여러 유형을 섞고 난도를 한 단계 올립니다.', [3, 4]], ['실전 감각', '모의고사와 시간 재고 풀기를 늘립니다.', [3, 4, 5]]];
  const i = weeks > 26 ? 0 : weeks > 11 ? 1 : 2; return { i, name: S[i][0], desc: S[i][1], lv: S[i][2] };
}
/**
 * from부터 7일 계획. 요일마다 정한 시간을 25분 안팎(오래 하는 날은 50분까지)의 덩어리로 나누고, 과목은 shares 비율대로, 약한 단원은 하루·사흘 간격으로 다시 나오게 한다.
 * keep: 이미 끝낸 덩어리(번호 → 시각). 같은 날짜의 끝낸 덩어리는 그대로 둔다.
 */
export function makePlan(prof, rep, grade, { now = new Date(), due = 0, old = null, est = {} } = {}) {
  const ex = csat(grade, now), st = stage(ex.weeks), sh = shares(prof, est), P = priorities(rep, prof, 10), used = Object.fromEntries(SUBJECT_KEYS.map((s) => [s, 0])), turn = {}, days = [];
  let total = 0;
  const lvFor = (s, d) => { const c = rep[s].enough ? clamp(Math.round(rep[s].pos) + d, 1, 5) : clamp(2 + d + (st.i > 0 ? 1 : 0), 1, 5); return c < 2 ? [1, 2] : [c - 1, c]; };
  const spot = (s, day, now) => {
    // 약한 단원 → (셋에 하나는) 새 단원 → 유형 다지기. 같은 단원은 이틀 이상 띄운다.
    const k = (turn[s] = (turn[s] || 0) + 1), W = P.filter((p) => p.s === s && (p.day == null || day - p.day >= (p.times > 1 ? 3 : 2)));
    if (W.length && k % 3) { const w = W[0]; w.day = day; w.times = (w.times || 0) + 1; return { k: 'weak', u: [w.u], lv: lvFor(s, w.times > 1 ? 0 : -1), why: w.why, ok: w.ok, m: w.n }; }
    const F = rep[s].fresh.filter((u) => ![...days, now].some((d) => d.blocks.some((b) => b.u?.[0] === u)));
    if (F.length && st.i < 2) return { k: 'next', u: [F[0]], lv: lvFor(s, -1) };
    return { k: 'firm', u: [], lv: lvFor(s, st.i === 2 ? 1 : 0) };
  };
  for (let d = 0; d < 7; d++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12), key = dayKey(at), wd = (at.getDay() + 6) % 7, day = { d: key, wd, min: prof.week[wd], blocks: [] }, had = old?.days?.find((x) => x.d === key);
    const kept = had ? had.blocks.filter((b) => old.done?.[b.id]) : []; day.blocks.push(...kept);
    let left = day.min - kept.reduce((a, b) => a + b.min, 0), no = kept.length, big = 0; const today = new Set(kept.map((b) => b.s)), id = () => { let i; do i = `${key}-${no++}`; while (kept.some((b) => b.id === i)); return i; };
    for (const b of kept) if (b.s) { used[b.s] += b.min; total += b.min; }
    if (left >= 25 && (d > 0 || due > 0) && !kept.some((b) => b.k === 'rev')) { const min = left >= 60 ? 15 : 10; day.blocks.push({ id: id(), k: 'rev', s: null, min, n: d ? null : Math.min(due, Math.round(min / 1.5)) }); left -= min; }
    const unit = clamp(Math.round(day.min / 30) * 5, 25, 50); // 하루 할 일이 여섯 개 안팎이 되게
    while (left >= 12) {
      const need = (s) => sh[s] * (total + left) - used[s] - (today.has(s) ? 18 : 0), s = SUBJECT_KEYS.reduce((a, b) => (need(b) > need(a) ? b : a));
      let min = left >= unit + 20 ? unit : left >= 38 ? Math.round(left / 10) * 5 : left; let b;
      if (wd >= 5 && !big && !today.has(s)) {
        big = 1; const full = SUBJECTS[s].min;
        if (st.i > 0 && left >= full + 10) { min = full; b = { k: 'mock' }; } else if (left >= 25) { min = Math.min(30, left); b = { k: 'irt', n: 15 }; }
      }
      b ||= spot(s, d, day);
      if (left - min < 12) min = b.k === 'mock' || b.k === 'irt' ? min : left;
      day.blocks.push({ id: id(), s, min, n: b.k === 'mock' ? SUBJECTS[s].items : countFor(s, min), ...b }); used[s] += min; total += min; left -= min; today.add(s);
    }
    days.push(day);
  }
  return { made: now.getTime(), g: grade, from: days[0].d, to: days[6].d, stage: st.i, days, done: old?.done ? Object.fromEntries(Object.entries(old.done).filter(([k]) => days.some((d) => d.blocks.some((b) => b.id === k)))) : {} };
}
/** 계획을 얼마나 지켰나: 오늘까지 잡힌 분 가운데 끝낸 분 */
export function kept(plan, today = dayKey()) {
  if (!plan) return null;
  let plan0 = 0, done = 0, late = 0;
  for (const d of plan.days) for (const b of d.blocks) { const ok = !!plan.done[b.id]; if (ok) done += b.min; if (d.d < today || (d.d === today && ok)) plan0 += b.min; if (d.d < today && !ok) late++; }
  return { plan: plan0, done, late, rate: plan0 ? done / plan0 : null, over: today > plan.to };
}
