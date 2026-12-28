import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as C from '../app/js/core.js';
import { scope, has } from '../app/js/data.js';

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
    assert.equal(n, m.N);
  }
});
test('킬러 1,000문항: 꼬리에 따로 있고, 보통 뽑기에는 섞이지 않으며, 단계별 해설이 있다', () => {
  const need = { kor: 265, math: 176, eng: 265, soc: 147, sci: 147 };
  for (const s in need) assert.equal([1, 2, 3].reduce((a, g) => a + metas[s + g].N - metas[s + g].n, 0), need[s], s);
  for (const k in metas) {
    const m = metas[k], s = k.slice(0, -1), K = scope(m, 'k'), A = scope(m, 'a');
    assert.equal(K.lo, m.n); assert.equal(K.n, m.N); assert.equal(A.n, m.N); assert(!A.lo);
    for (let i = m.n; i < m.N; i++) assert.equal(m.c_l[i], 5);
    const P = (meta) => [{ s, meta, sc: { u: [], y: [] }, seen: {}, used: new Set(), level: 5, weak: {} }];
    assert(C.composeMock(s, m, { r: C.rng(3) }).idx.every((i) => i < m.n));
    assert(C.pick(m, 20, { lv: 5, r: C.rng(3) }).every((i) => i < m.n));
    assert(C.composeMini(P(m), 20, { lv: [5], r: C.rng(3) }).every(([, i]) => i < m.n));
    const L = C.composeMini(P(K), 20, { lv: [5], r: C.rng(3) });
    const fam = Math.min(20, new Set(m.c_f.slice(m.n)).size); // 수학 킬러는 한 틀에서 숫자를 바꾼 변형이 여럿이다
    assert.equal(L.length, fam, k); assert(L.every(([, i]) => i >= m.n)); assert.equal(new Set(L.map(([, i]) => m.c_f[i])).size, fam);
    assert.equal(C.composeMini(P(K), 20, { lv: [5], variant: true, r: C.rng(3) }).length, 20, k);
    for (const u of has(K).u) assert(m.unit.includes(u));
    let at = 0;
    m.size.forEach((z, c) => {
      if (at >= m.n) {
        const a = J(`a-${k}-${c}.json`), un = (v) => (Array.isArray(v) ? v.map(un) : a.S[v]);
        for (const x of a.I) {
          const st = un(x.st);
          assert(st.length >= 3 && st.every(([t, b]) => t.length > 0 && b.length > 4), `${k} 단계`);
          assert(a.S[x.hd].length > 30, `${k} 어려운 까닭`);
          if (s === 'eng') { assert(x.rd.length >= 5 && un(x.rd).every((r) => r.length >= 2 && /[가-힣]/.test(r[1])), `${k} 해석`); assert(x.vo.length >= 4, `${k} 낱말`); }
        }
      }
      at += z;
    });
  }
});
test('영어 듣기: 대본의 문장마다 우리말 해석이 하나씩 있고, 영어 선택지에는 뜻이 있다', () => {
  assert.deepEqual(C.cutEn('Hi, Mr. Kim. It opens at 9 a.m. on Monday. “Stop!” It is 5 p.m. We are closed.'), ['Hi, Mr. Kim.', 'It opens at 9 a.m. on Monday.', '“Stop!”', 'It is 5 p.m.', 'We are closed.']);
  let n = 0;
  for (const g of [1, 2, 3]) metas[`eng${g}`].size.forEach((_, c) => {
    const q = J(`q-eng${g}-${c}.json`), a = J(`a-eng${g}-${c}.json`);
    q.I.forEach((x, i) => {
      if (!x.scr) return;
      const y = a.I[i], ch = x.ch.length ? x.ch.map((t) => q.S[t]) : []; n++;
      assert.equal(y.rd.length, x.scr.length);
      x.scr.forEach(([, t], k) => { assert.equal(y.rd[k].length, C.cutEn(q.S[t]).length, q.S[t]); assert(y.rd[k].every((r) => /[가-힣]/.test(a.S[r]) && !/[{}]/.test(a.S[r]))); });
      if (ch.every((t) => /^[A-Za-z]/.test(t)) && !/^Model/.test(ch[0])) assert(y.ck.length === 5 && y.ck.every((r) => /[가-힣]/.test(a.S[r])), ch[0]);
    });
  });
  assert.equal(n, 2000);
});
test('영어 읽기: 영어 선택지 다섯 개의 뜻이 있고, 오답의 까닭에 옮긴 문장이 그 글의 해석에 있다', () => {
  const T = ['빈칸 추론', '글의 주제', '글의 제목', '함축 의미 추론', '장문 제목'], z = (t) => t.replace(/[“”‘’.]/g, ''); let n = 0, against = 0, quoted = 0;
  for (const g of [1, 2, 3]) {
    const m = metas[`eng${g}`]; let at = 0;
    m.size.forEach((w, c) => {
      const q = J(`q-eng${g}-${c}.json`), a = J(`a-eng${g}-${c}.json`);
      a.I.forEach((y, i) => {
        if (at + i >= m.n || !T.includes(m.type[m.c_t[at + i]]) || !/^[A-Za-z“‘]/.test(q.S[q.I[i].ch[0]])) return;
        n++; assert(y.ck.length === 5 && y.ck.every((r) => /[가-힣]/.test(a.S[r])));
        const ko = z(y.rd.map((r) => a.S[r[1]]).join(' '));
        y.why.forEach((r, k) => {
          const t = a.S[r], b = t.match(/글(?:에는|에) “([^”]+)”라/); if (/글의 내용과 반대이다/.test(t)) against++;
          if (b) { quoted++; assert(ko.includes(z(b[1])), b[1]); assert(C.shortWhy(t, k, a.S[y.sol]).includes(b[1])); }
        });
      });
      at += w;
    });
  }
  assert(n > 780 && against > 1200 && quoted > against + 500, `${n} ${against} ${quoted}`);
});
test('해설 다듬기: 문장 나누기, 진술 나누기, 되풀이 덜기', () => {
  assert.deepEqual(C.lines('첫째 항은 $a_1=3$이다. 따라서 답은 $5$이다.'), ['첫째 항은 $a_1=3$이다.', '따라서 답은 $5$이다.']);
  assert.deepEqual(C.lines('“No problem.”(그럼요. 바로 할게요.)라고 답했다. 그래서 답이다.'), ['“No problem.”(그럼요. 바로 할게요.)라고 답했다.', '그래서 답이다.']);
  assert.equal(C.lines('“밥을 먹었다. 배가 불렀다.”라고 했다.').length, 1);
  assert.deepEqual(C.judged('ㄱ은 옳다. A는 사막이다. ㄴ은 옳지 않다. B는 바다이다.'), [{ k: 'ㄱ', ok: true, t: 'A는 사막이다.' }, { k: 'ㄴ', ok: false, t: 'B는 바다이다.' }]);
  assert.equal(C.judged('답은 3이다.'), null);
  assert.equal(C.shortWhy('ㄱ은 옳은데 빠졌다. A는 사막이다. ㄷ은 옳지 않은데 골랐다. C이다.', 0, ''), 'ㄱ은 옳은데 빠졌다. ㄷ은 옳지 않은데 골랐다.');
  assert.equal(C.shortWhy('③ 글과 다르다. 풀이이다.', 2, '풀이이다.'), '글과 다르다.');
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
// ── 미니테스트·실력 맞춤 테스트 ─────────
test('사회·과학 해설: 모든 문항에 개념 글과 자료 풀이가 있고, 눈여겨보라는 말은 그 문항의 글에 있다', () => {
  const un = (v) => v.replace(/<[^>]+>/g, ''), kinds = { soc: new Set(), sci: new Set() }; let n = 0, clue = 0;
  for (const s of ['soc', 'sci']) for (const g of [1, 2, 3]) metas[s + g].size.forEach((_, c) => {
    const a = J(`a-${s}${g}-${c}.json`), q = J(`q-${s}${g}-${c}.json`);
    a.I.forEach((y, k) => {
      if (y.st) return; // 킬러 문항은 단계별 풀이가 따로 있다
      n++; const x = q.I[k], gd = a.S[y.gd]; assert(gd && gd.length >= 50, y.id); kinds[s].add(gd); assert(y.rd?.length, `${y.id} 자료 풀이`);
      const R = y.rd.map((r) => r.map((v) => a.S[v])); for (const t of [gd, y.hd != null ? a.S[y.hd] : '', ...R.flat()]) assert(!/undefined|None|\$|[{}]/.test(t), t);
      const all = un([x.pas, x.fig, x.box, x.q].filter((v) => v != null).map((v) => (typeof v === 'number' ? q.S[v] : JSON.stringify(v))).join(' '));
      for (const [, t] of R) for (const [, w] of t.matchAll(/“([^”]+)”(?:이)?라는 말을 눈여겨본다/g)) { clue++; assert(all.includes(w), `${y.id}: ${w} / ${all.slice(0, 200)}`); }
    });
  });
  assert.equal(n, 2941 * 2); assert(clue > 2000, clue); assert(kinds.soc.size >= 80 && kinds.sci.size >= 190, `${kinds.soc.size} ${kinds.sci.size}`);
});
test('국어 문법 해설: 모든 문항에 개념 글이 있고, 선택지의 낱말과 문장을 하나씩 풀며, 답과 어긋나지 않는다', () => {
  let n = 0; const kinds = new Set(), C = '①②③④⑤';
  for (const g of [1, 2, 3]) { const m = metas['kor' + g]; let i = 0; m.size.forEach((_, c) => {
    const a = J(`a-kor${g}-${c}.json`), q = J(`q-kor${g}-${c}.json`);
    a.I.forEach((y, k) => {
      const j = i++, x = q.I[k]; if (m.area[m.c_a[j]] !== '언어' || y.st) return;
      n++; const gd = a.S[y.gd], R = y.rd.map((r) => r.map((v) => a.S[v])), ch = x.ch.map((v) => q.S[v]), Q = q.S[x.q], box = x.box != null ? q.S[x.box] : '', id = `${m.c_i[j]} ${Q}`; kinds.add(gd);
      assert(gd.length >= 60 && a.S[y.hd].length >= 20, id); assert.equal(R[0][0], '푸는 순서'); assert(R.length >= 5, `${id} ${R.length}`);
      for (const t of [gd, a.S[y.hd], ...R.flat()]) assert(t && !/undefined|None|\$|[ㄱ-ㅎ]’[가는를와]|‘-?’/.test(t), `${id}: ${t}`);
      const by = Object.fromEntries(R.map((r) => [r[0], r]));
      if (R.some((r) => C.includes(r[0]))) assert(ch.every((_, z) => by[C[z]]), `${id} 선택지 다섯`);
      // 푼 것끼리 견주어 답을 다시 확인한다
      const row = (z) => by[C[z]]?.[2], same = (z) => row(z) === by['보기']?.[2], kind = (t) => t?.match(/(명사절|관형절|부사절|서술절|인용절)$/)?.[1];
      if (/문맥적 의미가 가장 가까운/.test(Q)) assert(ch.every((_, z) => same(z) === (z === y.ans)), id);
      if (/같은 종류의 절/.test(Q)) assert(ch.every((_, z) => (kind(row(z)) === kind(by['보기'][2])) === (z === y.ans)), id);
      if (/음운의 수가 변하지 않은/.test(Q)) for (const [z, t] of ch.entries()) { const u = by[t.split('[')[0]][1].match(/음운은 (\d+)개.*?(\d+)개\([^)]*\)(?:가 되었다|이다)\.$/); assert.equal(u[1] === u[2], z === y.ans, `${id} ${t}`); }
      if (/실현된 것을 \[\+\]/.test(Q)) { const w = Q.match(/\[(주체 .)\], \[(객체 .)\], \[(상대 .)\]/).slice(1).join(', '); assert(ch.every((_, z) => (row(z) === w) === (z === y.ans)), `${id} ${w} ${ch.map((_, z) => row(z))}`); }
      if (/맞춤법에 맞는 문장/.test(Q)) for (const [z, t] of ch.entries()) { const [o, b] = row(z).split(', ').map((v) => v.slice(0, -4)); if (z === y.ans) assert(t.includes(o), `${id} ${t} ${o}`); else assert(t.includes(b), `${id} ${t} ${b}`); }
      if (box && by['보기'] && /같은 종류의 절/.test(Q)) assert(box.includes(by['보기'][2].match(/‘(.+)’/)[1]), id);
    });
  }); }
  assert.equal(n, 929); assert(kinds.size >= 25, kinds.size);
});
test('영어 해설: 낱말은 그 글에 나오는 것만 적고, 구문 표시는 지문의 문장과 같다', () => {
  let n = 0, syn = 0, long = 0; const no = [], miss = [];
  for (const g of [1, 2, 3]) metas['eng' + g].size.forEach((_, c) => {
    const a = J(`a-eng${g}-${c}.json`), q = J(`q-eng${g}-${c}.json`);
    a.I.forEach((y, k) => {
      if (q.I[k].scr || !y.rd) return; const R = y.rd.map((r) => r.map((v) => a.S[v]));
      for (const [en, , mark, ...notes] of R) { // 15낱말 이상인 문장에는(킬러 지문도) 구문 풀이가 두 가지 이상 있다
        if ((en.match(/[A-Za-z0-9’'-]+/g) || []).length >= 15) { long++; if (!mark || notes.length < 2) miss.push(en); }
        if (mark) { syn++; assert.equal(mark.replace(/[_*]| \/(?= )/g, ''), en.replace(/<[^>]+>/g, '')); assert(/\*[^*]+\*/.test(mark), mark); for (const t of notes) assert(/^[^|]+\|.{5,}/.test(t), t); }
      }
      if (y.st || !y.vo) return; n++; const T = [...R.map((r) => r[0]), ...(q.I[k].ch || []).map((v) => q.S[v]), q.I[k].pas != null ? q.S[q.I[k].pas] : ''].join(' ').toLowerCase();
      assert(y.vo.length >= 3, `${y.vo.length}`); for (const [w] of y.vo) { const e = a.S[w].toLowerCase(); if (/^[a-z]{6,}$/.test(e) && !T.includes(e.slice(0, 2))) no.push(e); }
    });
  });
  assert(n > 3000, n); assert(long > 17000 && syn >= long, `${long} ${syn}`); assert.deepEqual([...new Set(miss)], []); assert.deepEqual([...new Set(no)], []);
});
const part = (s, g, sc = {}, seen = {}) => ({ s, meta: metas[s + g], sc, seen, used: new Set(), level: 3 });
test('수학 해설: 모든 문항에 ‘왜 이렇게 풀까’가 있고 수식 표기가 깨지지 않는다', () => {
  const katex = createRequire(import.meta.url)('../app/vendor/katex/katex.min.js'), seen = new Set(), bad = []; let n = 0;
  for (const g of [1, 2, 3]) metas['math' + g].size.forEach((_, c) => {
    const a = J(`a-math${g}-${c}.json`);
    for (const y of a.I) {
      if (y.st) continue; // 킬러 문항은 단계별 풀이가 따로 있다
      n++; assert(y.gd != null); const t = a.S[y.gd]; assert(t.length >= 60 && /[가-힣]/.test(t));
      for (const s of [t, a.S[y.sol], a.S[y.key], a.S[y.app]]) if (!seen.has(s)) { seen.add(s); assert.equal(s.split('$').length % 2, 1, s); if (/\\\\[a-z]/.test(s)) bad.push(s); for (const m of s.matchAll(/\$([^$]+)\$/g)) try { katex.renderToString(m[1], { throwOnError: true, strict: false }); } catch (e) { bad.push(m[1] + ' ' + e.message.slice(0, 80)); } }
    }
  });
  assert.equal(n, 3530); assert.deepEqual(bad.slice(0, 5), []);
});
test('미니테스트: 과목·단원·유형·난도 조건을 지키고 고르게 나눈다', () => {
  for (let k = 0; k < 20; k++) {
    const r = C.rng(k + 1), S = ['kor', 'math', 'eng'].slice(0, 1 + (k % 3)), n = [5, 7, 10, 30][k % 4], lv = [[], [3], [2, 4], [1, 2, 3, 4, 5]][k % 4], L = C.composeMini(S.map((s) => part(s, 1 + (k % 3))), n, { lv, r });
    assert.equal(L.length, n); assert.equal(new Set(L.map(String)).size, n);
    const by = S.map((s) => L.filter((x) => x[0] === s).length); assert(Math.max(...by) - Math.min(...by) <= 1, String(by));
    if (lv.length) { const c = lv.map((l) => L.filter(([s, i]) => metas[s + (1 + (k % 3))].c_l[i] === l).length); assert.equal(c.reduce((a, b) => a + b, 0), n); if (S.length === 1) assert(Math.max(...c) - Math.min(...c) <= 2, `난도 ${c}`); }
  }
  const m = metas.math3, u = ['지수와 로그', '삼각함수', '수열'].filter((x) => m.unit.includes(x)); assert(u.length > 1);
  for (let k = 0; k < 10; k++) { const L = C.composeMini([part('math', 3, { u, y: [] })], 9, { r: C.rng(k) }), c = u.map((x) => L.filter(([, i]) => m.unit[m.c_u[i]] === x).length); assert.equal(c.reduce((a, b) => a + b, 0), 9); assert(Math.min(...c) >= 2, `단원 ${c}`); }
  const y = m.type[m.c_t[0]], T = C.composeMini([part('math', 3, { u: [], y: [y] })], 50, { variant: true, r: C.rng(1) }); assert(T.length && T.every(([, i]) => m.type[m.c_t[i]] === y));
});
test('미니테스트: 한 과목이 모자라면 다른 과목으로 채우고, 이미 본 문항군은 빼며, 변형을 허락하면 넣는다', () => {
  const m = metas.math1, seen = Object.fromEntries(m.fam.map((f) => [f, 1]));
  const L = C.composeMini([part('math', 1, {}, seen), part('soc', 1)], 10, { r: C.rng(2) }); assert.equal(L.length, 10); assert(L.every(([s]) => s === 'soc'));
  assert.equal(C.composeMini([part('math', 1, {}, seen)], 10, { r: C.rng(2) }).length, 0); assert.equal(C.composeMini([part('math', 1, {}, seen)], 10, { variant: true, r: C.rng(2) }).length, 10);
});
test('실력 맞춤: 맞히면 오르고 틀리면 내리되 한 번에 한 단계, 실력을 되찾는다', () => {
  assert.equal(C.irtNext([], 2), 2); let rs = []; const up = []; for (let k = 0; k < 9; k++) { const l = C.irtNext(rs, 1); up.push(l); rs.push([l, 1]); } assert.deepEqual(up.slice(0, 4), [1, 2, 3, 4]); assert.equal(up.at(-1), 5); assert(up.every((l, i) => !i || l >= up[i - 1]));
  rs = []; const dn = []; for (let k = 0; k < 9; k++) { const l = C.irtNext(rs, 4); dn.push(l); rs.push([l, 0]); } assert.equal(dn.at(-1), 1); assert(dn.every((l, i) => !i || (l <= dn[i - 1] && dn[i - 1] - l <= 1)));
  for (const s of C.SUBJECT_KEYS) {
    const m = metas[s + 3], got = [];
    for (const t of [-1.5, 0, 1.5]) { let a = 0; for (let k = 0; k < 40; k++) { const r = C.rng(k * 7 + t * 10 + 50), R = [], done = []; for (let j = 0; j < 20; j++) { const want = C.irtNext(R, 1), i = C.irtItem(m, want, { done, r }); assert(i != null && !done.includes(i)); assert.equal(m.c_l[i], want, `${s} 난도`); assert(!done.some((d) => m.c_f[d] === m.c_f[i])); done.push(i); R.push([m.c_l[i], r() < C.chance(t, m.c_l[i]) ? 1 : 0]); } const x = C.irtResult(R); a += x.t / 40; assert(x.lo <= x.pos && x.pos <= x.hi && x.pos >= 1 && x.pos <= 5 && x.next >= 1 && x.next <= 5); } got.push(a); }
    assert(got[0] < -0.8 && Math.abs(got[1]) < 0.35 && got[2] > 0.8, `${s} ${got}`);
  }
  const m = metas.sci1, few = m.unit[0], ok = C.scopeOk(m, { u: [few] }), done = []; for (;;) { const i = C.irtItem(m, 5, { ok, done, r: C.rng(3) }); if (i == null) break; assert(ok(i)); done.push(i); assert(done.length < 500); }
});
test('실력 맞춤 결과는 기기를 합쳐도 겹치지 않고, 다른 학년 세트는 끝난 뒤 되살아나지 않는다', () => {
  const a = C.blankState(), b = C.blankState(); a.at = 10; b.at = 5; a.per[1].irt = [{ t: 1, s: 'kor' }, { t: 3, s: 'kor' }]; b.per[1].irt = [{ t: 1, s: 'kor' }, { t: 2, s: 'kor' }];
  b.per[3].cur.p = { k: 'p', g: 1, made: 100, items: [['kor', 'zz']] }; a.per[1].rec = [[150, 'zz', 'kor', 3, 1, 5, '', '']];
  const c = C.mergeState(a, b); assert.deepEqual(c.per[1].irt.map((x) => x.t), [1, 2, 3]); assert(!c.per[3].cur.p);
  const old = C.blankState(); delete old.per[2].irt; assert.deepEqual(C.migrate(old).per[2].irt, []);
});
test('표시: 모든 문항에 난도·유형·단원이 있고 유형과 단원이 같은 말이 아니다', () => {
  let n = 0; const bad = [];
  for (const [k, m] of Object.entries(metas)) for (let i = 0; i < m.n; i++) { n++; const u = m.unit[m.c_u[i]], t = m.type[m.c_t[i]], l = m.c_l[i]; if (!u?.trim() || !t?.trim() || u === t || ![1, 2, 3, 4, 5].includes(l)) bad.push([k, m.c_i[i], l, t, u]); }
  assert.equal(n, 20000); assert.deepEqual(bad.slice(0, 5), []);
});
test('목표 정보: 옛 기록에도 빈 칸이 생기고, 모두 지우면 되살아나지 않는다', () => {
  assert.equal(C.migrate({ grade: 2 }).prof.exams.length, 0);
  const a = C.blankState(), b = C.blankState(); a.at = 1; a.prof = { ...a.prof, at: 1, univ: '가', ts: { univ: 1 }, exams: [{ id: 'e', t: '2026-10', s: {} }] };
  b.at = 9; b.prof = { ...b.prof, at: 9, gone: ['e'], ts: Object.fromEntries(C.PROF_KEYS.map((k) => [k, 9])) };
  for (const m of [C.mergeState(a, b), C.mergeState(b, a)]) { assert.equal(m.prof.univ, ''); assert.equal(m.prof.exams.length, 0); }
});

test('화면 설정은 기기끼리 합친다: 새로 고른 것이 앞서고, 한쪽에만 있는 것은 남는다', () => {
  const a = C.blankState(), b = C.blankState(); a.at = 10; a.opt = { skin: 'track', big: true }; b.at = 20; b.opt = { big: false };
  const o = C.mergeState(a, b).opt; assert.deepEqual([o.skin, o.big], ['track', false]); b.opt.skin = 'dial'; assert.equal(C.mergeState(a, b).opt.skin, 'dial');
});
