// 시험지 인쇄: 글꼴에 빠진 글자, PDF 쓰기, OMR 답안지, 인쇄한 시험지 기록
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as C from '../app/js/core.js';
import { Font, Pdf, pathOf } from '../app/js/pdf.js';
import { omr, omrBack, PERIOD, TITLE } from '../app/js/print-omr.js';
import { prep, iga } from '../app/js/print.js';

globalThis.self ??= globalThis; // 브라우저 이름
const APP = new URL('../app/', import.meta.url), D = new URL('data/', APP), J = (f) => JSON.parse(readFileSync(new URL(f, D)));
const font = (n) => { const b = readFileSync(new URL(`vendor/print/${n}.ttf`, APP)); return new Font(n, b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const bare = (s) => String(s).replace(/\\\$/g, '\u0001').replace(/\$[^$]*\$/g, '').replace(/\u0001/g, '$').replace(/<[^>]*>/g, '').replace(/&[a-z]+;|[\s\u2060\u00a0\u00ad]/g, '');
const lack = (F, set) => [...set].filter((c) => !F.map.get(c.codePointAt(0))).join('');

test('문항·선택지·대본·정답 풀이의 글자가 모두 인쇄 글꼴에 있다', () => {
  const T = new Set(), add = (v) => { if (Array.isArray(v)) v.forEach(add); else if (typeof v === 'string') for (const c of bare(v)) T.add(c); };
  for (const f of readdirSync(D)) {
    if (/^q-/.test(f)) { const { I, S } = J(f); add(S); void I; }
    if (/^a-/.test(f)) { const { I, S } = J(f); for (const o of I) { add(S[o.sol]); add(S[o.key]); } }
  }
  assert(T.size > 1000); assert.equal(lack(font('pm'), T), '', '빠진 글자가 있으면 gen/pfonts.py를 다시 돌린다');
});
test('정답표에 적는 유형·단원·난도 글자가 고딕 글꼴에 있다', () => {
  const T = new Set(Object.values(C.LEVELS).map((l) => l?.name || '').join(''));
  for (const s of C.SUBJECT_KEYS) for (const g of [1, 2, 3]) { const m = J(`m-${s}${g}.json`); for (const x of [...m.type, ...m.unit]) for (const c of bare(x)) T.add(c); }
  assert.equal(lack(font('pg'), T), ''); assert.equal(lack(font('ph'), new Set('정답과해설문제지답안지홀수형'.split(''))), '');
});
test('PDF: 쪽수·글꼴·글자 되살리기 표가 들어 있고 끝까지 온전하다', async () => {
  const P = new Pdf('시험 (1)'), F = font('pm'); P.page(595.28, 841.89, 1); P.page(841.89, 595.28, 1);
  const t = Buffer.from(await P.bytes()).toString('latin1');
  assert(t.startsWith('%PDF-') && t.trimEnd().endsWith('%%EOF')); assert.equal((t.match(/\/Type ?\/Page\b(?!s)/g) || []).length, 2);
  const at = Number(/startxref\s+(\d+)/.exec(t)[1]); assert.equal(t.slice(at, at + 4), 'xref'); // 찾아보기 표가 적힌 자리에 있어야 읽기 프로그램이 연다
  assert(F.map.size > 1500);
});
test('SVG 길을 PDF 길로 옮긴다', () => {
  assert.equal(String(pathOf('M0 0L10 0l0 5H2V3Z').map((x) => x.join(' ')).join('/')), 'M 0 0/L 10 0/L 10 5/L 2 5/L 2 3/Z');
  for (const d of ['M0 0c1 2 3 4 5 6s1 1 2 2', 'M0 0Q5 5 10 0T20 0', 'M10 10a5 5 0 1 0 10 0', 'M10 10a5 5 0 1010 0']) { const L = pathOf(d); assert(L.some((x) => x[0] === 'C') && L.every((x) => x.slice(1).flat().every(Number.isFinite)), d); }
  const e = pathOf('M10 10a5 5 0 1 0 10 0').at(-1).slice(1).flat().slice(-2); assert(Math.abs(e[0] - 20) < 1e-6 && Math.abs(e[1] - 10) < 1e-6);
});
test('OMR 답안지: 문항마다 다섯 칸, 수학 단답형은 백·십·일, 많으면 여러 장', () => {
  const rows = (n, sa = 0) => Array.from({ length: n }, (_, i) => [i + 1, i >= n - sa]);
  for (const [s, n, sa, pages] of [['kor', 45, 0, 1], ['math', 30, 9, 1], ['eng', 45, 0, 1], ['soc', 25, 0, 1], ['sci', 25, 0, 1], ['kor', 50, 0, 2], ['soc', 50, 0, 2], ['math', 50, 14, 2]]) {
    const L = omr(s, '모의고사', rows(n, sa)); assert(L.length >= 1 && L.length <= pages + 1, `${s} ${n}문항 ${L.length}장`); if (pages === 1) assert.equal(L.length, 1, `${s} ${n}`);
    const all = L.join(''); for (let i = 1; i <= n; i++) assert(new RegExp(`>${i}(번)?<`).test(all), `${s} ${i}번`);
    assert(!/undefined|NaN/.test(all)); assert(all.includes('감독관') && all.includes('모의고사 답안지') && all.includes('2028학년도'));
  }
  assert.deepEqual(Object.keys(PERIOD).sort(), [...C.SUBJECT_KEYS].sort());
});
test('답안지와 문제지에 실제 시험 기관의 이름을 쓰지 않는다', () => {
  const src = ['js/print.js', 'js/print-omr.js', 'js/paper.js'].map((f) => readFileSync(new URL(f, APP), 'utf8')).join('');
  assert(!/교육과정평가원/.test(src)); assert(TITLE.includes('대비')); // 실제 수능이 아니라 대비용이라고 늘 적는다
});
test('답안지에 쓴 글자가 답안지 글꼴에 있고, 뒷면에 준수사항이 있다', () => {
  const t = [...C.SUBJECT_KEYS.map((s) => omr(s, '모의고사', [[1, false], [2, s === 'math']], true).join('')), omrBack()].join('').replace(/<[^>]*>/g, '').replace(/&[a-z]+;|\s/g, '');
  assert.equal(lack(font('pd'), new Set(t)), ''); assert.equal(lack(font('po'), new Set(t)), '');
  assert(omrBack().includes('수험생 준수사항')); assert(omr('kor', '모의고사', [[1, false]], true).join('').includes('문제지 표지에 안내된')); assert(!omr('kor', '미니테스트', [[1, false]]).join('').includes('표지'));
});
test('문항을 시험지의 적는 법으로 바꾼다', () => {
  const m = (q, o = {}) => prep({ s: 'math', sa: true, q, ...o }).q, e = (o) => prep({ s: 'eng', q: '', ...o });
  assert.equal(m('$a$의 값은?'), '$a$의 값을 구하시오.'); assert.equal(m('경우의 수는?'), '경우의 수를 구하시오.'); assert.equal(m('$a$의 값은? (단, $a$는 상수이다.)'), '$a$의 값을 구하시오. (단, $a$는 상수이다.)'); assert.equal(m('몇 cm인가?'), '몇 cm인가?'); assert.equal(m('$a$의 값은?', { sa: false }), '$a$의 값은?');
  assert.equal(e({ q: '밑줄 친 부분이 다음 글에서 의미하는 바로 가장 적절한 것은?', pas: 'It is <u>a tool</u>.' }).q, '밑줄 친 <u>a tool</u>이 다음 글에서 의미하는 바로 가장 적절한 것은?');
  assert.equal(e({ pas: "It's the boys' room, <i class='x'>" }).pas, "It’s the boys’ room, <i class='x'>"); assert.deepEqual(e({ ch: ['(B)-(A)-(C)'] }).ch, ['(B) – (A) – (C)']);
  assert(m('$f(x)=\\begin{cases}x\\\\1\\end{cases}$에 대하여 $(f\\circ f)(1)$과 $30^{\\circ}$', { sa: false }).startsWith('<span class="dsp">$f(x)=')); assert(m('$(f\\circ f)(1)$ $30^\\circ$', { sa: false }).includes('{\\circ}') && m('$30^\\circ$', { sa: false }) === '$30^\\circ$');
  for (const [w, j] of [['within reach', '가'], ['walk away', '가'], ['the modern map', '이'], ['a tool', '이'], ['tilling a field', '가'], ['an anchor', '가'], ['the season', '이'], ['a book', '이']]) assert.equal(iga(w), j, w);
});
test('인쇄한 시험지: 두 기기의 것을 합치고, 채점한 쪽을 남기며, 최근 10개만 둔다', () => {
  const a = C.blankState(), b = C.blankState(), pp = (id, o = {}) => ({ id, at: id, k: 'm', items: [], ans: {}, ...o }); a.grade = b.grade = 1; a.at = 10; b.at = 20;
  a.per[1].papers = [pp(5, { at: 9, ans: { 0: 1 } }), pp(6, { done: { score: 80 } })]; b.per[1].papers = [pp(5, { at: 7 }), pp(6, { at: 99, ans: { 1: 1 } }), pp(8)];
  for (const m of [C.mergeState(a, b), C.mergeState(b, a)]) { const P = m.per[1].papers; assert.deepEqual(P.map((x) => x.id), [5, 6, 8]); assert.deepEqual(P[0].ans, { 0: 1 }); assert.equal(P[1].done.score, 80); }
  b.per[1].papers = Array.from({ length: 10 }, (_, i) => pp(100 + i)); assert.equal(C.mergeState(a, b).per[1].papers.length, C.PAPERS_MAX); assert.equal(C.mergeState(a, b).per[1].papers.at(-1).id, 109);
  b.wiped = { 1: 105 }; assert.deepEqual(C.mergeState(a, b).per[1].papers.map((x) => x.id), [106, 107, 108, 109]);
  const old = C.migrate({ grade: 2, per: { 2: { rec: [], mocks: [] } } }); assert.deepEqual(old.per[2].papers, []);
});
test('종이로 푼 문항은 평균 시간에 넣지 않는다', () => {
  const r = (sec, ok = 1) => [1, 'x', 'kor', 3, ok, sec, '', 'u']; assert.equal(C.summary([r(60), r(0), r(100), r(0)], 'kor').sec, 80); assert.equal(C.summary([r(0)], 'kor').sec, 0);
});
