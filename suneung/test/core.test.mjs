import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as C from '../app/js/core.js';

const D = new URL('../app/data/', import.meta.url), J = (f) => JSON.parse(readFileSync(new URL(f, D)));
const metas = {};
for (const s of C.SUBJECT_KEYS) for (const g of [1, 2, 3]) metas[s + g] = J(`m-${s}${g}.json`);

test('문항 수: 모두 2만, 학년별 6천·6천·8천', () => {
  const n = [1, 2, 3].map((g) => C.SUBJECT_KEYS.reduce((a, s) => a + metas[s + g].n, 0));
  assert.deepEqual(n, [6000, 6000, 8000]);
});
test('문항 번호는 모두 다르고 문제 파일과 정답 파일이 짝이 맞는다', () => {
  const all = new Set();
  for (const k in metas) {
    const m = metas[k]; m.c_i.forEach((i) => { assert(!all.has(k[0] + k.slice(0, 3) + i)); all.add(k[0] + k.slice(0, 3) + i); });
    let n = 0;
    m.size.forEach((z, c) => { const q = J(`q-${k}-${c}.json`), a = J(`a-${k}-${c}.json`); assert.equal(q.I.length, z); assert.equal(a.I.length, z); n += z; assert(!('ans' in q.I[0]) && !('sol' in q.I[0])); });
    assert.equal(n, m.n);
  }
});
test('모의고사: 과목별 문항 수·배점 합·문항군 겹침 없음', () => {
  for (const k in metas) {
    const s = k.slice(0, -1), m = metas[k], r = C.rng(5), x = C.composeMock(s, m, { r });
    assert.equal(x.idx.length, C.SUBJECTS[s].items, k);
    assert.equal(new Set(x.idx).size, x.idx.length);
    assert.equal(new Set(x.idx.map((i) => m.c_f[i])).size, x.idx.length, k + ' 문항군');
    assert.equal(x.pts.reduce((a, b) => a + b, 0), C.SUBJECTS[s].full, k);
    if (s === 'math') assert.equal(x.idx.filter((i) => m.c_m[i]).length, 9);
    if (s === 'eng') assert.deepEqual(x.idx.map((i) => m.c_n[i]), Array.from({ length: 45 }, (_, i) => i + 1));
  }
});
test('본 문항군은 다시 나오지 않고, 모자라면 짧은 세트가 된다', () => {
  const m = metas.math1, seen = {}; let sets = 0;
  for (;;) { const x = C.composeMock('math', m, { seen, r: C.rng(sets) }); if (x.idx.length < 30) break; for (const i of x.idx) { assert(!seen[m.fam[m.c_f[i]]]); seen[m.fam[m.c_f[i]]] = 1; } sets++; assert(sets < 50); }
  assert(sets >= 1);
  assert.equal(C.composeMock('math', m, { seen, variant: true, r: C.rng(9) }).idx.length, 30);
  const p = C.pick(m, 5, { seen, r: C.rng(1) }); assert(p.every((i) => !seen[m.fam[m.c_f[i]]]));
});
test('고르기: 난도·영역 조건을 지킨다', () => {
  const m = metas.soc2, a = m.area.indexOf('문화와 다양성');
  const p = C.pick(m, 5, { ok: (i) => m.c_a[i] === a, lv: 3, exact: true, r: C.rng(3) });
  assert.equal(p.length, 5); assert(p.every((i) => m.c_a[i] === a && m.c_l[i] === 3));
});
test('복습 간격 1·3·7일 뒤 졸업, 틀리면 처음부터', () => {
  const d = new Date(2026, 1, 27, 10); let r = { st: 0, due: '2026-02-27' };
  r = C.nextReview(r, true, d); assert.equal(r.due, '2026-02-28');
  r = C.nextReview(r, true, d); assert.equal(r.due, '2026-03-02');
  r = C.nextReview(r, true, d); assert.equal(r.due, '2026-03-06');
  assert.equal(C.nextReview(r, true, d), null); assert.equal(C.nextReview(r, false, d).st, 0);
});
test('추천 난도와 예상 등급이 실력에 따라 움직인다', () => {
  assert.equal(C.recLevel([]), 2); assert(C.recLevel(Array(20).fill([4, 1])) >= 4); assert.equal(C.recLevel(Array(20).fill([2, 0])), 1);
  assert.equal(C.standing([[3, 1]]), null);
  const hi = C.standing(Array(40).fill([4, 1])), lo = C.standing(Array(40).fill([2, 0])); assert(hi.mid <= 2 && lo.mid >= 7 && hi.rank < lo.rank && hi.lo <= hi.hi);
  assert.equal(C.mockGrade('eng', 90, []), 1); assert.equal(C.mockGrade('eng', 89, []), 2); assert.equal(C.mockGrade('eng', 100, []), 1); assert.equal(C.mockGrade('eng', 5, []), 9);
});
test('옛 기록 옮기기: 학년이 없으면 학년 미지정', () => {
  const s = C.migrate({ records: [{ t: 1, id: 'x', s: 'math', ok: true }, { t: 2, id: 'y', s: 'math', ok: true, grade: 2 }] });
  assert.equal(s.none.length, 1); assert.equal(s.per[2].rec.length, 1);
});
test('두 기기 기록 합치기', () => {
  const a = C.blankState(), b = C.blankState(); a.at = 5; b.at = 3; a.per[1].rec.push([1, 'x', 'kor', 2, 1, 9, '', 'u']); b.per[1].rec.push([1, 'x', 'kor', 2, 1, 9, '', 'u'], [2, 'y', 'kor', 2, 0, 9, '', 'u']);
  assert.equal(C.mergeState(a, b).per[1].rec.length, 2);
});
test('합치기: 초기화한 기록은 되살아나지 않고, 그 뒤 기록과 풀던 세트는 남는다', () => {
  const old = C.blankState(), P = old.per[1]; Object.assign(old, { grade: 1, at: 100 });
  P.rec.push([50, 'x', 'kor', 2, 0, 9, '', 'u']); P.rev['kor.x'] = { due: '2026-01-01', n: 0 }; P.seen.kor = { f1: 50 }; P.xp['2026-01-05'] = 40; P.mocks.push({ t: 40 }); P.cur.kor = { k: 'kor', made: 45, items: [['kor', 'x']] };
  const wiped = C.blankState(); Object.assign(wiped, { grade: 1, at: 200, wiped: { 1: 150 } });
  const late = JSON.parse(JSON.stringify(old)); late.at = 300; late.per[1].rec.push([250, 'y', 'kor', 3, 1, 9, '', 'u']); // 초기화를 모른 채 더 푼 기기
  for (const [a, b, n] of [[old, wiped, 0], [wiped, old, 0], [late, wiped, 1], [wiped, late, 1]]) {
    const m = C.mergeState(a, b), p = m.per[1]; assert.equal(p.rec.length, n); assert.deepEqual([Object.keys(p.rev), Object.keys(p.seen.kor || {}), p.mocks, Object.keys(p.cur)], [[], [], [], []]); assert.equal(Object.values(p.xp).reduce((x, y) => x + y, 0), n * 30); assert.equal(m.wiped[1], 150);
  }
  const fresh = C.blankState(); Object.assign(fresh, { grade: 2, at: 400 }); const m = C.mergeState(fresh, old); assert.equal(m.grade, 2); assert.equal(m.per[1].cur.kor.made, 45);
  const done = C.blankState(); done.at = 400; done.per[1].rec.push([60, 'x', 'kor', 2, 1, 9, '', 'u']); assert.equal(C.mergeState(done, old).per[1].cur.kor, undefined);
});
test('바뀐 문항을 세트에서 빼도 나머지 답이 제자리에 남는다', () => {
  const s = { items: [['kor', 'a'], ['kor', 'b'], ['kor', 'c'], ['kor', 'd']], pts: [2, 3, 2, 3], ans: { 0: 1, 1: 4, 3: 2 }, sec: { 0: 9, 1: 5, 2: 7, 3: 3 }, conf: { 3: 1 }, res: { 1: { ok: 0 }, 3: { ok: 1 } } };
  C.dropItem(s, 1); assert.deepEqual([s.items.map((x) => x[1]).join(''), s.pts, s.ans, s.sec, s.conf, s.res], ['acd', [2, 2, 3], { 0: 1, 2: 2 }, { 0: 9, 1: 7, 2: 3 }, { 2: 1 }, { 2: { ok: 1 } }]);
});
test('수식 읽기', () => {
  assert.equal(C.readTex('\\dfrac{2}{3}'), '3 분의 2'); assert.match(C.readTex('x^2+3x=0'), /x 제곱 더하기 3x 은 0/); assert.match(C.readTex('\\sqrt{3}'), /루트 3/);
  assert.equal(C.readTex('\\dfrac12'), '2 분의 1'); assert.equal(C.readTex('\\sqrt2'), '루트 2'); assert.equal(C.readTex('{}_{10}\\mathrm{C}_8'), '10 씨 8'); assert.match(C.readTex('\\lim_{x\\to1+}f(x)'), /x 가 1 의 오른쪽에서/); assert.ok(!/cases|&/.test(C.readTex('\\begin{cases}x&(x<1)\\\\2&(x\\ge1)\\end{cases}')));
  assert(!/[\\{}$^_]/.test(C.plain('값은 $\\int_0^2 (x^2-1)\\,dx=\\dfrac{2}{3}$이고 \\$25이다.')));
});
test('강의 대본: 5단계이고 길이가 알맞으며 기호가 남지 않는다', () => {
  let n = 0, mid = 0, bad = [];
  for (const f of readdirSync(D).filter((x) => /^a-.*-0\.json$/.test(x))) {
    const k = f.slice(2, -7), m = metas[k], A = J(f);
    A.I.slice(0, 120).forEach((y, i) => {
      const t = (v) => (Array.isArray(v) ? v.map(t) : A.S[v]), a = { ans: y.ans, sol: t(y.sol), key: t(y.key), app: t(y.app), tip: t(y.tip), ...(y.why ? { why: t(y.why) } : { wr: y.wr.map(([v, w]) => [v, t(w)]) }) };
      const L = C.lecture({}, a, a.why ? (a.ans + 1) % 5 : 0, { unit: m.unit[m.c_u[i]], type: m.type[m.c_t[i]], lv: m.c_l[i], sec: m.c_s[i] }), z = L.reduce((q, s) => q + s.text.length, 0);
      assert.equal(L.length, 5); assert(L.every((s) => s.text)); n++; if (z >= 430 && z <= 680) mid++; const o = L.map((s) => s.text).join(' '); if (/[\\{}$_^]|<[a-z]/.test(o)) bad.push(o.match(/.{0,30}([\\{}$_^]|<[a-z]).{0,30}/)[0]);
    });
  }
  console.log(`   강의 ${n}개 가운데 450~650자 안팎 ${(mid / n * 100).toFixed(1)}%`); assert(mid / n > 0.93); assert.deepEqual(bad.slice(0, 5), []);
});
test('표시: 모든 문항에 난도·유형·단원이 있고 유형과 단원이 같은 말이 아니다', () => {
  let n = 0; const bad = [];
  for (const [k, m] of Object.entries(metas)) for (let i = 0; i < m.n; i++) { n++; const u = m.unit[m.c_u[i]], t = m.type[m.c_t[i]], l = m.c_l[i]; if (!u?.trim() || !t?.trim() || u === t || ![1, 2, 3, 4, 5].includes(l)) bad.push([k, m.c_i[i], l, t, u]); }
  assert.equal(n, 20000); assert.deepEqual(bad.slice(0, 5), []);
});
