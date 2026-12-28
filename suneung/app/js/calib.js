// 여러 사람의 첫 풀이로 문항의 실제 정답률과 난도를 잰다. 화면과 무관한 계산이라 node로 바로 시험한다(test/calib.test.mjs).
import { DIFF, LEVELS, SUBJECT_KEYS } from './core.js';

export const SEE = 30, FIX = 100; // 정답률을 보여 줄 사람 수, 난도를 고칠 사람 수
const ID = /^[a-z0-9]{7}$/, W = 10, MOST = 6000; // 풀이 하나 = 문항 번호 7자 + 맞음 1자 + 시간(5초 단위, 36진수) 2자

/**
 * 내 기록에서 나눌 것만 뽑는다: 문항마다 처음 푼 결과 하나. 날짜, 고른 답, 학교 같은 것은 넣지 않는다.
 * 답하지 않은 문항과 3초 안에 넘긴 문항은 실력을 말해 주지 않으므로 뺀다(그 문항의 두 번째 풀이도 첫 풀이로 치지 않는다).
 */
export function pack(per) {
  const seen = new Set(), all = [];
  for (const r of [1, 2, 3].flatMap((g) => per[g]?.rec || []).sort((a, b) => a[0] - b[0])) {
    const [, id, s, , ok, sec, trap] = r;
    if (seen.has(id) || !ID.test(id) || !SUBJECT_KEYS.includes(s)) continue;
    seen.add(id);
    if ((!ok && !trap) || sec <= 3) continue;
    all.push([s, id + (ok ? 1 : 0) + Math.min(1295, Math.round(sec / 5)).toString(36).padStart(2, '0')]);
  }
  const out = {};
  for (const [s, x] of all.slice(-MOST)) out[s] = (out[s] || '') + x;
  return out;
}
/** 받은 묶음을 푼다. 남이 보낸 것이므로 꼴이 맞는 것만 받는다. → {과목: [[문항, 맞음, 초], …]} */
export function unpack(json) {
  let o; try { o = JSON.parse(json); } catch { return {}; }
  const out = {}, seen = new Set();
  for (const s of SUBJECT_KEYS) {
    const t = typeof o?.[s] === 'string' ? o[s].slice(0, MOST * W) : '';
    for (let i = 0; i + W <= t.length; i += W) {
      const id = t.slice(i, i + 7), ok = t[i + 7], sec = parseInt(t.slice(i + 8, i + W), 36) * 5;
      if (!ID.test(id) || !/[01]/.test(ok) || !(sec >= 0) || seen.has(id)) continue;
      seen.add(id); (out[s] ||= []).push([id, +ok, sec]);
    }
  }
  return out;
}

const sig = (x) => 1 / (1 + Math.exp(-x));
const BAND = [0.85, 0.7, 0.5, 0.3]; // LEVELS의 정답률 범위와 같은 금
export const levelOf = (p) => { const i = BAND.findIndex((b) => p >= b); return i < 0 ? 5 : i + 1; };
/** 킬러 문항은 예상 정답률 20% 아래로 낸 것이라 10%쯤에서 시작한다 */
const start = (lv, kl) => (kl ? Math.log(9) : DIFF[lv]);

/**
 * 사람의 실력과 문항의 난도를 함께 잰다(1모수 문항반응모형, 사전분포가 있는 결합 추정).
 * 어려운 문항은 잘하는 사람이 더 많이 풀기 때문에 맞힌 비율만으로는 난도를 알 수 없다. 실력을 재서 그 차이를 걷어 낸다.
 * people: unpack()의 결과들, prior: Map(문항 → {s, g, lv, kl})
 * → [{id, s, g, n, p(맞힌 비율), q(평균인 사람이 맞힐 확률), se, r(변별도), sec, lv0, lv, bad}], n이 많은 순서
 */
export function calibrate(people, prior) {
  const out = [];
  for (const s of SUBJECT_KEYS) {
    const P = people.map((x) => (x[s] || []).filter(([id]) => prior.get(id)?.s === s)).filter((R) => R.length >= 5), I = new Map();
    P.forEach((R, u) => R.forEach(([id, ok, sec]) => { if (!I.has(id)) { const v = prior.get(id), b = start(v.lv, v.kl); I.set(id, { id, b0: b, b, R: [] }); } I.get(id).R.push([u, ok, sec]); }));
    const th = new Float64Array(P.length), inf = new Float64Array(P.length), L = [...I.values()];
    for (let k = 0, far = 1; k < 40 && far > 1e-3; k++) {
      far = 0;
      for (let u = 0; u < P.length; u++) {
        let g = -th[u], h = 1;
        for (const [id, ok] of P[u]) { const p = sig(th[u] - I.get(id).b); g += ok - p; h += p * (1 - p); }
        const d = Math.max(-1, Math.min(1, g / h)); th[u] += d; inf[u] = h; far = Math.max(far, Math.abs(d));
      }
      for (const x of L) {
        let g = x.b0 - x.b, h = 1;
        for (const [u, ok] of x.R) { const p = sig(th[u] - x.b); g += p - ok; h += p * (1 - p); }
        const d = Math.max(-1, Math.min(1, g / h)); x.b += d; x.h = h; far = Math.max(far, Math.abs(d));
      }
    }
    for (const x of L) {
      const n = x.R.length; if (n < SEE) continue;
      const v = prior.get(x.id), ok = x.R.reduce((a, r) => a + r[1], 0), p = ok / n, q = sig(-x.b), se = q * (1 - q) / Math.sqrt(x.h);
      // 변별도: 이 문항을 뺀 실력과 맞음의 상관. 잘하는 사람이 더 틀리면 0보다 작다
      const z = x.R.map(([u, o]) => th[u] - (o - sig(th[u] - x.b)) / inf[u]), m = z.reduce((a, b) => a + b, 0) / n;
      let c = 0, w = 0; x.R.forEach(([, o], i) => { c += (o - p) * (z[i] - m); w += (z[i] - m) ** 2; });
      const r = p > 0 && p < 1 && w > 0 ? c / Math.sqrt(w * n * p * (1 - p)) : null;
      const far = [q - se, q, q + se].every((y) => levelOf(y) !== v.lv), lv = !v.kl && n >= FIX && far ? levelOf(q) : v.lv;
      const bad = p < 0.1 && n >= 50 ? '정답률이 찍었을 때보다 낮음' : n >= FIX && r != null && r < 0.05 ? '잘하는 학생이 더 맞히지 못함' : v.kl && n >= FIX && q - se > 0.35 ? '킬러 문항치고 쉬움' : Math.abs(lv - v.lv) >= 2 ? '예상한 난도와 두 단계 넘게 다름' : '';
      const S = x.R.map((y) => y[2]).sort((a, b) => a - b);
      out.push({ id: x.id, s, g: v.g, n, p, q, se, r, sec: S[S.length >> 1], lv0: v.lv, lv, bad });
    }
  }
  return out.sort((a, b) => b.n - a.n);
}

/** 모두가 읽을 표: 과목·학년마다 한 줄 글. 문항 번호, 정답률(%), 사람 수, 고친 난도(바뀐 것만) */
export function publish(L) {
  const out = {};
  for (const x of [...L].sort((a, b) => (a.id < b.id ? -1 : 1))) out[x.s + x.g] = (out[x.s + x.g] || '') + `${x.id}${Math.round(x.p * 100)},${x.n}${x.lv !== x.lv0 ? `,${x.lv}` : ''};`;
  return out;
}
/** 문항 표(m-*.json)에 실제 정답률을 붙이고 난도를 고친다. 여러 번 불러도 처음 난도에서 다시 고친다. */
export function apply(m, text) {
  m.c_l0 ||= [...m.c_l]; m.c_l0.forEach((l, i) => { m.c_l[i] = l; });
  m.real = new Map();
  for (const [, id, p, n, lv] of String(text || '').matchAll(/([a-z0-9]{7})(\d{1,3}),(\d+)(?:,([1-5]))?;/g)) {
    const i = m.at.get(id); if (i == null || p > 100 || n < SEE) continue;
    if (lv && i < m.n) m.c_l[i] = Number(lv);
    m.real.set(i, [Number(p), Number(n)]);
  }
  return m;
}
/** 문항에 붙일 정답률 글 */
export const rateText = (q) => (q.real ? `실제 정답률 ${q.real[0]}% (앱에서 푼 ${q.real[1].toLocaleString('ko-KR')}명${q.real[1] < FIX ? ', 난도는 잠정' : ''})` : `예상 정답률 ${q.kl ? '20% 아래' : LEVELS[q.lv].band} (잠정)`);
