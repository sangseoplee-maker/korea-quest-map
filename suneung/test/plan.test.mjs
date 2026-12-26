// 목표·리포트·계획 계산 시험. node --test suneung/test/plan.test.mjs (문항 데이터가 있어야 한다: gen/build.py)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SUBJECT_KEYS, blankGrade, rng, normCdf } from '../app/js/core.js';
import * as P from '../app/js/plan.js';

const meta = (s, g) => JSON.parse(readFileSync(new URL(`../app/data/m-${s}${g}.json`, import.meta.url)));
const NOW = new Date(2026, 11, 26, 12);
const prof = (o = {}) => P.cleanProf({ exams: [{ id: 'a', t: '2026-10', s: { kor: { gr: 3, v: 82 }, math: { gr: 4, v: 71 }, eng: { gr: 2, v: 84 }, soc: { gr: 3, v: 80 }, sci: { gr: 4, v: 68 } } }], want: { kor: 2, math: 2, eng: 1, soc: 2, sci: 2 }, week: [120, 120, 120, 120, 120, 240, 240], ...o });

test('수능 날짜: 발표된 날짜와 셋째 목요일, 학년이 바뀌는 때', () => {
  assert.equal(P.csat(2, NOW).key, '2027-11-18');
  assert.equal(P.csat(2, NOW).left, 327);
  assert.equal(P.csat(1, NOW).key, '2028-11-16');
  assert.equal(P.csat(3, NOW).key, '2027-11-18', '2026년 수능은 지났다');
  assert.equal(P.csat(3, new Date(2027, 2, 2, 12)).key, '2027-11-18');
  assert.equal(P.csat(1, new Date(2027, 2, 2, 12)).key, '2029-11-15');
  assert.equal(P.csat(2, new Date(2027, 1, 3, 12)).key, '2027-11-18', '2월은 아직 지난 학년도');
  assert.equal(P.csat(1, new Date(2027, 2, 2, 12)).sure, false);
  assert.deepEqual(P.nextExams(2, NOW).map((x) => `${x.y} ${x.name}`), ['2027 3월 학력평가', '2027 6월 모의평가', '2027 8월 모의평가', '2027 10월 학력평가']);
  assert.ok(P.nextExams(1, NOW).some((x) => x.y === 2027 && x.name === '9월 학력평가'));
});
test('백분위와 등급이 서로 맞는다', () => {
  for (const p of [0.01, 0.04, 0.2, 0.5, 0.77, 0.89, 0.96, 0.995]) assert.ok(Math.abs(normCdf(P.normInv(p)) - p) < 1e-4, `${p}`);
  assert.deepEqual([96, 95, 89, 77, 60, 40, 23, 11, 4, 3].map(P.gradeByPct), [1, 2, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual([100, 90, 89, 80, 20, 19, 0].map(P.engByRaw), [1, 1, 2, 2, 8, 9, 9]);
  for (const s of SUBJECT_KEYS) for (let g = 1; g <= 9; g++) assert.equal(P.gradeAt(s, P.scoreZ(s, { gr: g })), g, `${s} ${g}등급`);
  for (const s of SUBJECT_KEYS) for (let g = 1; g <= 8; g++) assert.equal(P.gradeAt(s, P.needZ(s, g) + 1e-3), g, `${s} 목표 ${g}`);
});
test('가능성: 시간을 더 쓰면 오르고, 목표가 높으면 내려간다', () => {
  const o = P.outlook(prof(), 2, { now: NOW }), half = P.outlook(prof(), 2, { now: NOW, pace: 0.5 }), high = P.outlook(prof({ want: { kor: 1, math: 1, eng: 1, soc: 1, sci: 1 } }), 2, { now: NOW });
  assert.ok(o.all.p > half.all.p && o.all.p > high.all.p);
  for (const s of SUBJECT_KEYS) { assert.ok(o.by[s].lo <= o.by[s].mid && o.by[s].mid <= o.by[s].hi); assert.ok(o.by[s].mid >= 5 && o.by[s].mid <= 95); assert.ok(o.by[s].p > half.by[s].p); }
  assert.ok(Math.abs(Object.values(o.share).reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.ok(o.share.math > o.share.kor, '차이가 큰 수학에 시간을 더 준다');
  assert.equal(o.all.own, false); assert.equal(P.outlook(prof({ cut: 88 }), 2, { now: NOW }).all.cut, 88);
  assert.equal(P.outlook(P.blankProf(), 2, { now: NOW }), null, '성적이 없으면 셈하지 않는다');
  const one = P.outlook(P.cleanProf({ exams: [{ id: 'x', t: '2026-10', s: { math: { gr: 4 } } }], want: { math: 3 } }), 1, { now: NOW });
  assert.equal(one.all, null); assert.ok(one.by.math.p > 0.3);
  const m = P.milestone(prof(), 2, new Date(2027, 2, 15, 12), NOW); assert.ok(m.math > 71 && m.math < 89, `3월 목표 ${m.math}`);
});
test('두 기기의 목표 정보를 합친다', () => {
  const a = prof({ at: 5, univ: '가' }), b = prof({ at: 9, univ: '나', exams: [{ id: 'b', t: '2026-06', s: {} }], gone: ['z'] });
  const m = P.mergeProf(a, b); assert.equal(m.univ, '나'); assert.deepEqual(m.exams.map((x) => x.id), ['b', 'a']);
  assert.deepEqual(P.mergeProf({ ...b, at: 10, gone: ['a'] }, a).exams.map((x) => x.id), ['b'], '지운 성적은 되살아나지 않는다');
  assert.equal(P.mergeProf(undefined, undefined).exams.length, 0);
});

/** 도함수의 활용만 약한 학생의 기록 */
function record(metas, now = NOW) {
  const r = rng(7), per = blankGrade();
  for (const s of SUBJECT_KEYS) { const m = metas[s]; for (let k = 0; k < 70; k++) { const i = Math.floor(r() * (k % 3 ? m.n : m.n / 3)), u = m.unit[m.c_u[i]], p = u === '도함수의 활용' ? 0.12 : [0, 0.92, 0.8, 0.62, 0.4, 0.2][m.c_l[i]], ok = r() < p ? 1 : 0; per.rec.push([now.getTime() - (70 - k) * 11 * 36e5, m.c_i[i], s, m.c_l[i], ok, Math.round(m.c_s[i] * (0.4 + r() * 1.2)), ok ? '' : u === '도함수의 활용' ? '부호 착각' : '내용 왜곡', u]); } }
  return per;
}
const metas = Object.fromEntries(SUBJECT_KEYS.map((s) => [s, meta(s, 3)]));
test('심층 리포트: 일부러 약하게 만든 단원을 찾아낸다', () => {
  const m = metas.math, per = record(metas), r = rng(3), D = [...Array(m.n).keys()].filter((i) => m.unit[m.c_u[i]] === '도함수의 활용' && m.c_l[i] <= 3);
  for (let k = 0; k < 12; k++) per.rec.push([NOW.getTime() - k * 36e5, m.c_i[D[Math.floor(r() * D.length)]], 'math', 2, k % 6 ? 0 : 1, 60, k % 6 ? '부호 착각' : '', '도함수의 활용']);
  const rep = P.deep(per, metas, NOW), x = rep.math;
  assert.equal(x.weak[0].k, '도함수의 활용'); assert.deepEqual(P.cause(x.weak[0]).t, '부호 착각');
  assert.equal(P.priorities(rep, prof())[0].u, '도함수의 활용');
  for (const s of SUBJECT_KEYS) { const y = rep[s]; assert.equal(y.level.reduce((a, l) => a + l.n, 0), y.n); assert.equal(y.ok + y.bad, y.n); assert.equal(y.trend.length, 6); assert.ok(y.time > 0.5 && y.time < 1.5); assert.equal(y.touched + y.fresh.length, y.total); assert.ok(y.types.length); }
  const none = P.deep(blankGrade(), metas, NOW); for (const s of SUBJECT_KEYS) { assert.equal(none[s].enough, false); assert.equal(none[s].fresh.length, new Set(metas[s].c_u.slice(0, metas[s].n)).size); }
});
test('공부계획: 정한 시간만큼, 약한 단원부터, 간격을 두고', () => {
  const rep = P.deep(record(metas), metas, NOW), pr = prof(), pl = P.makePlan(pr, rep, 3, { now: NOW, due: 8 });
  assert.equal(pl.days.length, 7); assert.equal(pl.from, '2026-12-26');
  const mins = Object.fromEntries(SUBJECT_KEYS.map((s) => [s, 0])), seen = {}; let weak = 0;
  for (const [k, d] of pl.days.entries()) {
    const sum = d.blocks.reduce((a, b) => a + b.min, 0); assert.ok(Math.abs(sum - d.min) <= 12, `${d.d} ${sum}/${d.min}분`);
    assert.equal(new Set(d.blocks.map((b) => b.id)).size, d.blocks.length);
    for (const b of d.blocks) { assert.ok(b.k === 'rev' || (b.n >= 3 && b.n <= 45 && b.min >= 12)); if (b.s) mins[b.s] += b.min; if (b.k === 'weak') { weak++; if (seen[b.u[0]] != null) assert.ok(k - seen[b.u[0]] >= 2, '같은 단원은 이틀 이상 띄운다'); seen[b.u[0]] = k; assert.ok(metas[b.s].unit.includes(b.u[0])); } if (b.lv) assert.ok(b.lv.every((l) => l >= 1 && l <= 5)); }
  }
  assert.ok(weak >= 5, `약점 ${weak}번`);
  const sh = P.shares(pr), tot = Object.values(mins).reduce((a, b) => a + b, 0); for (const s of SUBJECT_KEYS) assert.ok(Math.abs(mins[s] / tot - sh[s]) < 0.07, `${s} ${(mins[s] / tot).toFixed(2)} / ${sh[s].toFixed(2)}`);
  // 다시 짜도 끝낸 것은 남는다
  pl.done[pl.days[0].blocks[1].id] = 1; const next = P.makePlan(pr, rep, 3, { now: NOW, due: 0, old: pl });
  assert.ok(next.done[pl.days[0].blocks[1].id]); assert.ok(next.days[0].blocks.some((b) => b.id === pl.days[0].blocks[1].id));
  const k = P.kept(pl, '2026-12-27'); assert.ok(k.done > 0 && k.late >= 1 && k.rate < 1);
  // 하루 0분인 날은 쉰다, 기록이 없어도 짤 수 있다
  const rest = P.makePlan(prof({ week: [0, 30, 0, 30, 0, 0, 60] }), P.deep(blankGrade(), metas, NOW), 1, { now: NOW });
  for (const d of rest.days) assert.ok(d.min ? d.blocks.length : !d.blocks.length);
  assert.ok(rest.days.some((d) => d.blocks.some((b) => b.k === 'next')));
});
test('칸마다 나중에 고친 쪽을 쓴다', () => {
  const a = prof({ at: 5, univ: '가', school: '가고', ts: { univ: 5, school: 3 } }), b = P.cleanProf({ at: 9, school: '나고', ts: { school: 9 } });
  for (const m of [P.mergeProf(a, b), P.mergeProf(b, a)]) { assert.equal(m.univ, '가', '새 기기에 비어 있는 칸은 옛 기기 것을 쓴다'); assert.equal(m.school, '나고'); assert.equal(m.exams.length, 1); }
  const plan = { made: 1, days: [], done: { x: 5, y: 7 } }, m = P.mergeProf({ ...a, plan: { ...plan, done: { x: 0 } }, at: 20, ts: { plan: 20 } }, { ...a, plan, ts: { plan: 10 } });
  assert.deepEqual(m.plan.done, { x: 0, y: 7 }, '끝냄을 푼 것은 되살아나지 않는다');
});
test('최근 본 시험 고르기, 내신 경로, 앱 풀이로 어림', () => {
  assert.deepEqual(P.recentExams(2, NOW).slice(0, 5).map((x) => `${x.t} 고${x.g} ${x.name}`), ['2026-10 고2 10월 학력평가', '2026-09 고2 9월 학력평가', '2026-06 고2 6월 학력평가', '2026-03 고2 3월 학력평가', '2025-10 고1 10월 학력평가']);
  assert.deepEqual(P.recentExams(3, NOW).slice(0, 3).map((x) => `${x.name} ${x.by}`), ['수능 평가원', '10월 학력평가 교육청', '9월 모의평가 평가원']);
  assert.ok(P.recentExams(3, new Date(2027, 8, 20, 12)).some((x) => x.name === '8월 모의평가')); assert.deepEqual(P.recentExams(1, new Date(2027, 2, 1, 12)).map((x) => x.name), ['3월 학력평가']);
  const g = P.gpaPath({ gpa: 2.4, gpaWant: 2 }, 2, NOW); assert.deepEqual([g.done, g.left, g.ok], [3, 2, true]); assert.ok(Math.abs(g.need - 1.4) < 1e-9);
  assert.equal(P.gpaPath({ gpa: 3, gpaWant: 1.5 }, 2, NOW).ok, false); assert.equal(P.gpaPath({ gpa: 3, gpaWant: 3.2 }, 3, NOW).left, 0); assert.equal(P.gpaPath({ gpa: 2, gpaWant: null }, 1, NOW), null);
  const rec = record(metas).rec, est = P.estimate(rec); assert.ok(est.math.est && Math.abs(est.math.z) < 2.3); assert.equal(P.estimate(rec.slice(0, 9)).kor, undefined);
  const o = P.outlook(P.cleanProf({ want: { math: 3 } }), 2, { now: NOW, est }); assert.ok(o.by.math.est && o.by.math.p > 0 && o.all.cut === null);
});
test('눈에 띄는 점을 문장으로', () => {
  const m = metas.math, per = blankGrade(), at = (l) => [...Array(m.n).keys()].filter((i) => m.c_l[i] === l);
  for (let k = 0; k < 40; k++) { const l = (k % 5) + 1, i = at(l)[k], ok = l < 3 ? (k % 2) : l > 3 ? 1 : 0; per.rec.push([NOW.getTime() - (40 - k) * 864e5, m.c_i[i], 'math', l, ok, Math.round(m.c_s[i] * (ok ? 1 : 0.4)), ok ? '' : '계산 실수', m.unit[m.c_u[i]]]); }
  const F = P.findings(P.deep(per, metas, NOW).math), K = F.map((f) => f.k); for (const k of ['easy', 'hard', 'rush', 'trap']) assert.ok(K.includes(k), `${k} / ${K}`);
  assert.ok(F.every((f) => !/NaN|undefined|Infinity/.test(f.t))); assert.deepEqual(P.findings(P.deep(blankGrade(), metas, NOW).kor), []);
});
