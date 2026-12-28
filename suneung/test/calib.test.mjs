// 실제 정답률 계산 시험. 사용: node --test test/calib.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { pack, unpack, calibrate, publish, apply, levelOf, rateText, SEE, FIX } from '../app/js/calib.js';
import { DIFF, rng, blankState } from '../app/js/core.js';

const norm = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const qid = (i) => 'q' + i.toString(36).padStart(6, '0');
/** 난도를 일부러 틀리게 매긴 문항 200개를 학생 500명이 푼다. 잘하는 학생일수록 어려운 문항을 고른다. */
function world(seed = 7) {
  const r = rng(seed), items = Array.from({ length: 200 }, (_, i) => { const lv = 1 + (i % 5), real = i % 4 === 0 ? 1 + ((lv + 1) % 5) : lv; return { id: qid(i), lv, real, b: DIFF[real], key: i !== 21 }; });
  const prior = new Map(items.map((x) => [x.id, { s: 'math', g: 1, lv: x.lv, kl: false }]));
  const people = Array.from({ length: 500 }, () => {
    const t = norm(r), R = [];
    for (const x of items) if (r() < 1 / (1 + Math.exp(-(t * (x.lv - 3)) * 0.6))) { const p = 1 / (1 + Math.exp(x.b - t)); R.push([x.id, r() < (x.key ? p : 0.05) ? 1 : 0, 60]); }
    return { math: R };
  });
  return { items, prior, people };
}

test('풀이에서 나눌 것만 뽑고 그대로 되살린다', () => {
  const S = blankState();
  S.per[1].rec = [[5, 'aaaaaaa', 'kor', 3, 1, 62, '', '단원'], [1, 'aaaaaaa', 'kor', 3, 0, 40, '함정', '단원'], [2, 'bbbbbbb', 'math', 4, 0, 90, '', '단원'], [3, 'ccccccc', 'math', 4, 1, 2, '', '단원'], [4, 'OLD-1', 'math', 4, 1, 50, '', '단원']];
  S.per[2].rec = [[6, 'ddddddd', 'math', 2, 1, 99999, '', '단원']]; S.prof.school = '가람고';
  const o = pack(S.per), t = JSON.stringify(o);
  assert.deepEqual(unpack(t), { kor: [['aaaaaaa', 0, 40]], math: [['ddddddd', 1, 6475]] }); // 처음 푼 결과만, 답하지 않은 것·3초 안에 넘긴 것·옛 번호는 뺀다
  assert.ok(!/가람고|단원|함정/.test(t));
  assert.ok(JSON.stringify(pack({ 1: { rec: Array.from({ length: 21000 }, (_, i) => [i, qid(i), 'eng', 3, 1, 60, '', '']) } })).length < 250 * 1024, '문서 크기 한도 안');
});
test('이상한 묶음은 버린다', () => {
  for (const x of [undefined, '', '[]', 'null', '{"kor":5}', '{"kor":"짧음"}', '{"kor":"<script>x"}', '{"kor":"aaaaaaa7zz"}']) assert.deepEqual(unpack(x), {});
  assert.equal(unpack('{"kor":"aaaaaaa10caaaaaaa00c"}').kor.length, 1);
});
test('틀리게 매긴 난도를 바로잡고 맞는 난도는 그대로 둔다', () => {
  const { items, prior, people } = world(), L = calibrate(people, prior), at = new Map(L.map((x) => [x.id, x]));
  assert.ok(L.every((x) => x.n >= SEE));
  let near = 0, keep = 0, right = 0, all = 0, gap = 0, raw = 0;
  for (const x of items) {
    const y = at.get(x.id); if (!y || y.n < FIX || !x.key) continue;
    const want = 1 / (1 + Math.exp(x.b)); gap += Math.abs(y.q - want); raw += Math.abs(y.p - want); all++;
    if (x.real === x.lv) { right++; if (y.lv === x.lv) keep++; } else if (Math.abs(y.lv - x.real) <= 1 && y.lv !== x.lv) near++;
  }
  assert.ok(keep / right > 0.9, `맞는 난도 유지 ${keep}/${right}`);
  assert.ok(near / (all - right) > 0.85, `틀린 난도 고침 ${near}/${all - right}`);
  assert.ok(gap / all < 0.06 && gap < raw, `실력을 걷어 낸 정답률이 단순 비율보다 참값에 가까움 ${(gap / all).toFixed(3)} < ${(raw / all).toFixed(3)}`);
  const bad = L.filter((x) => /찍었을|맞히지/.test(x.bad)).map((x) => x.id);
  assert.ok(bad.includes(qid(21)) && bad.length <= 4, `정답이 틀린 문항을 찾음 ${bad}`);
});
test('사람이 적으면 정답률도 난도도 바꾸지 않는다', () => {
  const { prior, people } = world();
  assert.equal(calibrate(people.slice(0, 20), prior).length, 0);
  const L = calibrate(people.slice(0, 120), prior); assert.ok(L.length && L.filter((x) => x.n < FIX).every((x) => x.lv === x.lv0));
  assert.deepEqual(calibrate([], prior), []);
});
test('킬러 문항은 난도를 내리지 않고 쉬우면 살펴볼 문항으로 알린다', () => {
  const { prior, people } = world(); prior.set(qid(0), { s: 'math', g: 1, lv: 5, kl: true });
  const x = calibrate(people.map((p) => ({ math: p.math.map((r) => (r[0] === qid(0) ? [r[0], 1, 30] : r)) })), prior).find((y) => y.id === qid(0));
  assert.equal(x.lv, 5); assert.equal(x.bad, '킬러 문항치고 쉬움');
});
test('표로 올리고 읽어 문항 표에 붙인다', () => {
  const m = { n: 2, c_i: ['aaaaaa1', 'bbbbbb2', 'ccccccc'], c_l: [3, 2, 5] }; m.at = new Map(m.c_i.map((id, i) => [id, i]));
  const t = publish([{ id: 'bbbbbb2', s: 'kor', g: 1, n: 1234, p: 0.471, lv0: 2, lv: 4 }, { id: 'aaaaaa1', s: 'kor', g: 1, n: 45, p: 1, lv0: 3, lv: 3 }, { id: 'ccccccc', s: 'kor', g: 1, n: 200, p: 0.08, lv0: 5, lv: 3 }]).kor1;
  assert.equal(t, 'aaaaaa1100,45;bbbbbb247,1234,4;ccccccc8,200,3;');
  apply(m, t); assert.deepEqual(m.c_l, [3, 4, 5]); assert.deepEqual(m.real.get(1), [47, 1234]); assert.deepEqual(m.real.get(0), [100, 45]);
  apply(m, ''); assert.deepEqual(m.c_l, [3, 2, 5]); assert.equal(m.real.size, 0);
  apply(m, 'aaaaaa150,3;zzzzzzz50,99;쓰레기'); assert.equal(m.real.size, 0);
});
test('화면에 적는 정답률', () => {
  assert.equal(rateText({ lv: 3 }), '예상 정답률 50~70% (잠정)'); assert.equal(rateText({ lv: 5, kl: true }), '예상 정답률 20% 아래 (잠정)');
  assert.equal(rateText({ lv: 3, real: [47, 45] }), '실제 정답률 47% (앱에서 푼 45명, 난도는 잠정)'); assert.equal(rateText({ lv: 3, real: [47, 1234] }), '실제 정답률 47% (앱에서 푼 1,234명)');
  assert.deepEqual([0.9, 0.85, 0.7, 0.69, 0.5, 0.3, 0.29].map(levelOf), [1, 1, 2, 3, 3, 4, 5]);
});
