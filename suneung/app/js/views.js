// 다섯 탭: 오늘·테스트·복습·기록·순위
import { SUBJECTS, SUBJECT_KEYS as KEYS, LEVELS, freshCount, summary, responses, recLevel, standing, league, weekKey, dayKey, pick, composeMock, areaOrder, RIVALS, MOCK, xpFor } from './core.js';
import { meta, question, cards } from './data.js';
import { state, me, save, reset, where } from './store.js';
import { esc, rich, dur, num, icon, plain1 } from './render.js';
import { $, $$, ask, toast, can, lvDots, lvText, dot, tags } from './ui.js';
import * as quiz from './quiz.js';

export const TABS = [['today', '오늘'], ['test', '테스트'], ['review', '복습'], ['record', '기록'], ['rank', '순위']];
const ui = { today: { s: 'kor', area: '', lv: 0, n: 5 }, test: { mode: 'drill', s: 'kor', area: '', unit: '', lv: 0, n: 10, variant: false }, bank: { s: 'kor', area: '', unit: '', type: '', lv: 0, st: '', page: 1 }, card: { q: '', s: '', saved: false, n: 24 }, rec: { s: 'kor' }, duel: { s: 'mix' } };
const view = () => $('#view');
const M = {};
export async function loadMetas() { const g = state().grade; const L = await Promise.all(KEYS.map((s) => meta(s, g))); KEYS.forEach((s, i) => (M[s] = L[i])); M.g = g; }
const ready = () => M.g === state().grade;
const kinds = (m, f) => { const x = new Set(); for (let i = 0; i < m.n; i++) if (f(i)) x.add(i); return x; };
const areas = (s) => (ready() ? [...M[s].area].sort((a, b) => (areaOrder(s, a) - areaOrder(s, b)) || a.localeCompare(b, 'ko')) : []);
const unitsOf = (s, area) => { const m = M[s], x = new Set(); for (let i = 0; i < m.n; i++) if (!area || m.area[m.c_a[i]] === area) x.add(m.unit[m.c_u[i]]); return [...x].sort((a, b) => a.localeCompare(b, 'ko')); };
const typesOf = (s, area, unit) => { const m = M[s], x = new Set(); for (let i = 0; i < m.n; i++) if ((!area || m.area[m.c_a[i]] === area) && (!unit || m.unit[m.c_u[i]] === unit)) x.add(m.type[m.c_t[i]]); return [...x].sort((a, b) => a.localeCompare(b, 'ko')); };
const seenOf = (s) => (me().seen[s] ||= {});
const doneIds = (s) => new Set(me().rec.filter((r) => r[2] === s).map((r) => r[1]));
const opts = (list, v, all) => `<option value="">${all}</option>${list.map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('')}`;
const gchip = () => `<button class="gchip" data-a="grade" aria-label="학년 바꾸기, 지금 고${state().grade}">고${state().grade}</button>`;
const head = (t) => `<header class="head"><h1>${t}</h1>${gchip()}</header>`;
const lvPick = (name, v) => `<fieldset><legend>난도${v ? ` ${v}단계, 예상 정답률 ${LEVELS[v].band}` : ', 내 기록에 맞춰 고릅니다'}</legend><div class="omr" role="radiogroup" aria-label="난도">${[0, 1, 2, 3, 4, 5].map((i) => `<button role="radio" aria-checked="${v === i}" data-a="set" data-v="${name}" data-k="lv" data-x="${i}" aria-label="${i ? lvText(i) : '추천 난도'}">${i || '추천'}</button>`).join('')}</div></fieldset>`;
const dueList = () => { const t = dayKey(); return Object.entries(me().rev).filter(([, r]) => r.due <= t).sort((a, b) => a[1].due.localeCompare(b[1].due)); };
const curSets = () => Object.values(me().cur).filter((c) => c && !c.end);
const honest = '<p class="note">모든 문항은 자체 출제이며 기출문제가 아닙니다. 정답과 형식은 자동 검사를 통과했고, 교과 교사 검수와 실제 정답률 측정은 받기 전이라 난도는 잠정입니다.</p>';

// ── 오늘 ─────────────────────────────
export function today() {
  const u = ui.today, g = state().grade, ok = ready(), mix = u.s === 'mix', P = me(), due = dueList();
  const cnt = (s) => (ok ? `새 문제 ${num(freshCount(M[s], seenOf(s)))}` : '여는 중');
  const slot = (s, t) => `<button class="slot" role="radio" aria-checked="${u.s === s}" data-a="can" data-s="${s}" aria-label="${s === 'mix' ? '골고루, 다섯 과목에서 한 문항씩' : `${SUBJECTS[s].name}, ${t}`}">${can(s)}<b>${t}</b></button>`;
  const weak = KEYS.flatMap((s) => summary(P.rec, s).weak.slice(0, 2).map(([n, v]) => ({ s, n, v }))).sort((a, b) => a.v[0] / a.v[1] - b.v[0] / b.v[1]).slice(0, 4);
  view().innerHTML = `<div class="today"><section class="machine" aria-label="문제 뽑기">
    <div class="sign"><h1>수능자판기</h1><div class="grades" role="radiogroup" aria-label="학년">${[1, 2, 3].map((x) => `<button role="radio" aria-checked="${g === x}" data-a="grade-set" data-g="${x}">고${x}</button>`).join('')}</div></div>
    <div class="glass" role="radiogroup" aria-label="과목"><div class="shelf">${['kor', 'math', 'eng'].map((s) => slot(s, cnt(s))).join('')}</div><div class="shelf">${['soc', 'sci'].map((s) => slot(s, cnt(s))).join('')}${slot('mix', '과목마다 1개')}</div></div>
    <div class="panel">${mix ? '<p class="note">다섯 과목에서 한 문항씩, 약한 단원을 먼저 골라 뽑습니다.</p>' : `<label class="f">세부 영역<select id="t-area" data-c="today.area">${opts(ok ? areas(u.s) : [], u.area, '전체 영역')}</select></label>${lvPick('today', u.lv)}<fieldset><legend>문항 수</legend><div class="seg" role="radiogroup" aria-label="문항 수">${[1, 3, 5].map((n) => `<button role="radio" aria-checked="${u.n === n}" data-a="set" data-v="today" data-k="n" data-x="${n}">${n}문항</button>`).join('')}</div></fieldset>`}
    <button class="go" data-a="vend" ${ok ? '' : 'disabled'}>${mix ? '골고루 5문항 뽑기' : `${SUBJECTS[u.s].name} ${u.n}문항 뽑기`}</button></div>
    <div class="outlet" aria-hidden="true"><span>문제 나오는 곳</span></div></section>
    <div class="side">${curSets().length ? `<section class="sec"><h2>이어 풀기</h2>${resumeList()}</section>` : ''}
    <section class="sec"><h2>오늘 복습</h2>${due.length ? `<ul class="list"><li><div><strong>${due.length}문항이 기다립니다</strong><small>틀렸거나 헷갈린 문제</small></div><button class="btn sm" data-a="review-go">복습 시작</button></li></ul>` : `<p>${Object.keys(P.rev).length ? '오늘 다시 풀 문제는 모두 끝냈어요.' : '틀리거나 ‘헷갈려요’를 누른 문제가 여기에 모입니다.'}</p>`}</section>
    <section class="sec"><h2>약한 단원</h2>${weak.length ? `<ul class="list">${weak.map((w) => `<li><div><strong>${dot(w.s)}${esc(w.n)}</strong><small>${w.v[1]}문항 중 ${w.v[0]}문항 맞힘</small></div><button class="btn s sm" data-a="unit" data-s="${w.s}" data-u="${esc(w.n)}">5문항</button></li>`).join('')}</ul>` : '<p>단원마다 두 문항 넘게 풀면 약한 단원을 찾아 드립니다.</p>'}</section>
    <section class="sec">${honest}</section></div></div>`;
}
const resumeList = () => `<ul class="list">${curSets().map((c) => { const n = Object.keys(c.k === 'm' ? c.ans : c.res).length; return `<li><div><strong>${esc(c.title)}</strong><small>${c.items.length}문항 중 ${n}문항 풂${c.limit ? `, 남은 시간 ${dur(Math.max(0, c.limit - c.t))}` : ''}</small></div><button class="btn sm" data-a="resume" data-k="${c.k}">이어 풀기</button></li>`; }).join('')}</ul>`;

// ── 세트 만들기 ──────────────────────────
const conf = (k) => { const c = me().cur[k]; return c && !c.end && Object.keys(c.ans).length ? ask('풀던 세트가 있어요', `<p>${esc(c.title)}을 풀던 중입니다. 새로 시작하면 풀던 세트는 사라집니다. 이미 채점한 문항의 기록은 남습니다.</p>`, [['re', '이어 풀기'], ['new', '새로 시작', 's']]) : Promise.resolve({ v: 'new' }); };
async function begin(k, make) { const { v } = await conf(k); if (v === 're') return quiz.resume(k); if (v === 'new') { delete me().cur[k]; await make(); } }
/** 조건에 맞는 세트를 만들고, 새 문제가 모자라면 남은 수를 알리고 고르게 한다 */
async function drill({ s, area, unit, type, lv, n, variant, title, k = 'p' }) {
  await begin(k, async () => {
    const m = M[s], seen = seenOf(s), used = doneIds(s), level = lv || recLevel(responses(me().rec, s));
    const ok = (i) => (!area || m.area[m.c_a[i]] === area) && (!unit || m.unit[m.c_u[i]] === unit) && (!type || m.type[m.c_t[i]] === type);
    const W = Object.fromEntries(summary(me().rec, s).weak.map(([u, v]) => [u, 1 - v[0] / v[1]]));
    let p = pick(m, n, { seen, used, ok, lv: level, exact: !!lv, variant, weak: W });
    if (p.length < n && !variant) {
      const more = pick(m, n, { seen, used, ok, lv: level, exact: !!lv, variant: true }).length, due = dueList().length;
      const { v } = await ask(`새 문제가 ${p.length}문항 남았어요`, `<p>이 조건에서 아직 보지 않은 문항군이 모자랍니다. 범위를 넓히면 이미 본 문항에서 숫자나 표현을 바꾼 변형이 섞입니다.</p>`, [...(p.length ? [['few', `${p.length}문항만 풀기`]] : []), ...(more > p.length ? [['var', `변형까지 넣어 ${more}문항 풀기`, 's']] : []), ...(due ? [['rev', `복습 ${Math.min(10, due)}문항 하기`, 's']] : []), ['', '조건 바꾸기', 's']]);
      if (v === 'rev') return reviewGo();
      if (v === 'var') p = pick(m, n, { seen, used, ok, lv: level, exact: !!lv, variant: true });
      else if (v !== 'few') return;
    }
    if (!p.length) return toast('조건에 맞는 문항이 없어요. 영역이나 난도를 넓혀 보세요.');
    quiz.start({ k, title: title || `${SUBJECTS[s].name} ${unit || area || '연습'}`, items: p.map((i) => [s, m.c_i[i]]) });
  });
}
async function mixSet(n = 5, k = 'p', title = '골고루 5문항', extra = {}) {
  await begin(k, async () => {
    const items = [];
    for (const s of KEYS.slice(0, n)) { const m = M[s], W = Object.fromEntries(summary(me().rec, s).weak.map(([u, v]) => [u, 1 - v[0] / v[1]])), a = { used: doneIds(s), lv: recLevel(responses(me().rec, s)), weak: W, ok: (i) => !(s === 'eng' && m.c_n[i] < 18) && !m.c_r[i] }; const p = pick(m, 1, { ...a, seen: seenOf(s) }); (p.length ? p : pick(m, 1, { ...a, variant: true })).forEach((i) => items.push([s, m.c_i[i]])); }
    quiz.start({ k, title, items, ...extra });
  });
}
async function reviewGo() {
  await begin('r', () => { const d = dueList().slice(0, 10); if (!d.length) return toast('오늘 다시 풀 문제가 없어요.'); quiz.start({ k: 'r', title: '오늘 복습', items: d.map(([k]) => k.split('.')) }); });
}
async function vend(btn) {
  const u = ui.today, mac = btn.closest('.machine'), from = $(`.slot[data-s=${u.s}] svg`, mac), to = $('.outlet', mac), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const go = () => (u.s === 'mix' ? mixSet() : drill({ s: u.s, area: u.area, lv: u.lv, n: u.n }));
  if (still || !from?.animate) return go();
  to.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), c = from.cloneNode(true);
  c.classList.add('fall'); Object.assign(c.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px` });
  document.body.append(c); from.style.opacity = 0; mac.classList.add('drop');
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + 12 - a.top;
  await c.animate([{ transform: 'none' }, { transform: `translate(${dx * 0.15}px,-14px) rotate(-7deg)`, offset: 0.2, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${dx}px,${dy}px) rotate(82deg) scale(.72)` }], { duration: 620, fill: 'forwards' }).finished.catch(() => {});
  c.remove(); mac.classList.remove('drop'); from.style.opacity = '';
  go();
}

// ── 테스트 ────────────────────────────
export function test() {
  const mode = ui.test.mode;
  view().innerHTML = `${head('테스트')}<div class="seg" role="radiogroup" aria-label="테스트 종류">${[['drill', '연습'], ['mock', '모의고사'], ['bank', '문제은행']].map(([v, t]) => `<button role="radio" aria-checked="${mode === v}" data-a="mode" data-x="${v}">${t}</button>`).join('')}</div><div id="tbody">${ready() ? '' : '<p class="boot">문항 목록을 받는 중입니다.</p>'}</div>`;
  if (ready()) ({ drill: drillView, mock: mockView, bank: bankView })[mode]();
}
const subjSeg = (v, name) => `<fieldset><legend>과목</legend><div class="seg" role="radiogroup" aria-label="과목">${KEYS.map((s) => `<button role="radio" aria-checked="${v === s}" data-a="set" data-v="${name}" data-k="s" data-x="${s}">${SUBJECTS[s].name}</button>`).join('')}</div></fieldset>`;
function drillView() {
  const u = ui.test, m = M[u.s], ok = (i) => (!u.area || m.area[m.c_a[i]] === u.area) && (!u.unit || m.unit[m.c_u[i]] === u.unit) && (!u.lv || m.c_l[i] === u.lv);
  const left = freshCount(m, seenOf(u.s), ok), all = kinds(m, ok).size;
  $('#tbody').innerHTML = `${curSets().some((c) => c.k === 'p') ? `<section class="sec"><h2>이어 풀기</h2>${resumeList()}</section>` : ''}<section class="sec" style="display:grid;gap:16px">${subjSeg(u.s, 'test')}
    <div class="filters" style="grid-template-columns:repeat(2,minmax(0,1fr))"><label class="f">영역<select data-c="test.area">${opts(areas(u.s), u.area, '전체')}</select></label><label class="f">단원<select data-c="test.unit">${opts(unitsOf(u.s, u.area), u.unit, '전체')}</select></label></div>
    ${lvPick('test', u.lv)}<fieldset><legend>문항 수</legend><div class="seg" role="radiogroup" aria-label="문항 수">${[5, 10, 20, 30].map((n) => `<button role="radio" aria-checked="${u.n === n}" data-a="set" data-v="test" data-k="n" data-x="${n}">${n}문항</button>`).join('')}</div></fieldset>
    <label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" id="variant" ${u.variant ? 'checked' : ''} data-c="test.variant" style="width:22px;height:22px;accent-color:var(--rose)">이미 본 문항의 변형도 넣기</label>
    <p>이 조건의 새 문항군은 <b>${num(left)}가지</b>, 변형까지 모두 ${num(all)}문항입니다.</p><button class="btn w" data-a="drill">연습 시작</button><p class="note">한 문제를 풀 때마다 바로 채점하고 해설을 보여 줍니다.</p></section>`;
}
const COMP = { kor: '독서 20, 문학 15, 언어 6, 화법·작문 4', math: '객관식 21, 단답형 9', eng: '듣기 17, 독해 28', soc: '10개 영역 골고루', sci: '6개 영역 골고루' };
function mockView() {
  const P = me();
  $('#tbody').innerHTML = `${curSets().some((c) => c.k === 'm') ? `<section class="sec"><h2>이어 풀기</h2>${resumeList()}</section>` : ''}<section class="sec"><p>시간을 재며 한 번에 풀고, 제출한 뒤에 채점합니다. 2028학년도 수능의 통합형 구성을 따랐습니다.</p><ul class="mocks">${KEYS.map((s) => { const c = SUBJECTS[s]; return `<li><span class="can-s">${can(s)}</span><div><strong>${c.name}</strong><small>${c.items}문항, ${c.min}분, ${c.full}점 만점</small><small>${COMP[s]}</small></div><button class="btn r sm" data-a="mock" data-s="${s}">시작</button></li>`; }).join('')}</ul></section>
    <section class="sec"><h2>지난 모의고사</h2>${P.mocks.length ? `<ul class="list">${[...P.mocks].reverse().slice(0, 20).map((x) => `<li><div><strong>${dot(x.s)}${SUBJECTS[x.s].name} ${x.score}점${x.short ? ' (축소)' : ''}</strong><small>${new Date(x.t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}, ${x.n}문항 중 ${x.ok}문항, ${dur(x.sec)}</small></div><b>${x.grade ? `예상 ${x.grade}등급` : ''}</b></li>`).join('')}</ul>` : '<p>아직 본 모의고사가 없습니다.</p>'}</section>`;
}
async function mock(s) {
  await begin('m', async () => {
    const m = M[s], C = SUBJECTS[s], a = { seen: seenOf(s), used: doneIds(s) };
    let x = composeMock(s, m, a), short = false;
    if (x.idx.length < x.need) {
      const { v } = await ask(`새 문제로는 ${x.idx.length}문항까지 만들 수 있어요`, `<p>온전한 ${C.name} 모의고사는 ${x.need}문항입니다. 이미 본 문항의 변형을 넣으면 ${x.need}문항을 채울 수 있고, 새 문제만으로 하면 시간을 줄인 축소 연습이 됩니다.</p>`, [['var', '변형을 넣어 온전히 풀기'], ...(x.idx.length ? [['few', `새 문제 ${x.idx.length}문항 축소 연습`, 's']] : []), ['', '그만두기', 's']]);
      if (v === 'var') x = composeMock(s, m, { ...a, variant: true });
      else if (v !== 'few') return;
      short = x.idx.length < x.need;
    }
    const min = Math.max(5, Math.round((C.min * x.idx.length) / x.need));
    const { v } = await ask(`${C.name} ${short ? '축소 연습' : '모의고사'}`, `<p>${x.idx.length}문항을 ${min}분 동안 풉니다. 시간이 다 되면 저절로 제출됩니다. 나가면 남은 시간과 함께 보관해서 이어 풀 수 있습니다.</p>${s === 'eng' ? '<p style="margin-top:8px">1번부터 17번까지는 듣기입니다. 소리를 켜 주세요.</p>' : ''}`, [['go', '시험 시작', 'r'], ['', '나중에', 's']]);
    if (v !== 'go') return;
    quiz.start({ k: 'm', title: `${C.name} ${short ? '축소 연습' : '모의고사'}`, items: x.idx.map((i) => [s, m.c_i[i]]), pts: x.pts, limit: min * 60, short });
  });
}
const CROSS = '영역 융합';
let bankRun = 0;
function bankView() {
  const u = ui.bank, m = M[u.s], P = me(), last = new Map(P.rec.filter((r) => r[2] === u.s).map((r) => [r[1], r[4]])), seen = seenOf(u.s), hit = [];
  for (let i = 0; i < m.n; i++) {
    if ((u.area && m.area[m.c_a[i]] !== u.area) || (u.unit && m.unit[m.c_u[i]] !== u.unit) || (u.type && m.type[m.c_t[i]] !== u.type) || (u.lv && m.c_l[i] !== u.lv)) continue;
    const d = last.get(m.c_i[i]);
    if (u.st === '새 문제' ? seen[m.fam[m.c_f[i]]] : u.st === '맞힌 문제' ? d !== 1 : u.st === '틀린 문제' ? d !== 0 : false) continue;
    hit.push(i);
  }
  const rows = hit.slice(0, u.page * 20), run = ++bankRun;
  $('#tbody').innerHTML = `<section class="sec" style="display:grid;gap:14px">${subjSeg(u.s, 'bank')}<div class="filters">
    <label class="f">영역<select data-c="bank.area">${opts(areas(u.s), u.area, '전체')}</select></label><label class="f">단원<select data-c="bank.unit">${opts(unitsOf(u.s, u.area), u.unit, '전체')}</select></label>
    <label class="f">유형<select data-c="bank.type">${opts(typesOf(u.s, u.area, u.unit), u.type, '전체')}</select></label><label class="f">풀이 상태<select data-c="bank.st">${opts(['새 문제', '맞힌 문제', '틀린 문제'], u.st, '전체')}</select></label></div>
    <fieldset><legend>난도</legend><div class="omr" role="radiogroup" aria-label="난도">${[0, 1, 2, 3, 4, 5].map((l) => `<button role="radio" aria-checked="${u.lv === l}" data-a="set" data-v="bank" data-k="lv" data-x="${l}" aria-label="${l ? lvText(l) : '모든 난도'}">${l || '모두'}</button>`).join('')}</div></fieldset>
    ${typesOf(u.s, '', '').includes(CROSS) ? `<button class="btn s sm" data-a="cross" aria-pressed="${u.type === CROSS}">${u.type === CROSS ? '모든 유형 보기' : '융합 문항만 모아 보기'}</button>` : ''}
    <p><b>${num(hit.length)}문항</b>이 있습니다.</p></section><div class="bank">${rows.map((i) => { const d = last.get(m.c_i[i]); return `<button data-a="one" data-i="${i}"><span class="st">${d === 1 ? '○' : d === 0 ? '／' : ''}</span><span><span class="pv" data-pv="${i}">${esc(m.type[m.c_t[i]])}</span>${tags(m.c_l[i], m.type[m.c_t[i]], m.unit[m.c_u[i]])}<small>${esc(m.area[m.c_a[i]])}, ${m.c_p[i] / 2}점</small></span></button>`; }).join('')}</div>
    ${rows.length < hit.length ? '<div style="padding:16px 0"><button class="btn s w" data-a="more">20문항 더 보기</button></div>' : ''}`;
  rows.forEach((i) => question(u.s, state().grade, i).then((q) => { const e = run === bankRun && $(`[data-pv="${i}"]`); if (e) e.innerHTML = q.pas && u.s !== 'math' ? `<b>${rich(plain1(q.q))}</b> ${rich(plain1(q.pas))}` : rich(q.q); }).catch(() => {}));
}

// ── 복습 ─────────────────────────────
let CARDS = null;
export function review() {
  const P = me(), due = dueList(), all = Object.entries(P.rev), next = all.filter(([, r]) => r.due > dayKey()).sort((a, b) => a[1].due.localeCompare(b[1].due));
  const line = ([k, r]) => { const [s, id] = k.split('.'), m = ready() ? M[s] : null, i = m?.at.get(id) ?? -1, lv = i < 0 ? r.lv : m.c_l[i], ty = i < 0 ? r.y : m.type[m.c_t[i]], un = i < 0 ? r.u : m.unit[m.c_u[i]]; return `<li><div>${tags(lv, ty || '기록 없음', un || '기록 없음')}<small>${dot(s)}${SUBJECTS[s].name}, ${r.w}${r.st ? `, 복습 ${r.st}번 맞힘` : ''}</small></div><small>${r.due > dayKey() ? `${Number(r.due.slice(5, 7))}월 ${Number(r.due.slice(8))}일` : '오늘'}</small></li>`; };
  view().innerHTML = `${head('복습')}<div class="two"><section><h2>오늘 다시 풀 문제 ${due.length}개</h2><p style="margin:8px 0 14px">맞히면 1일, 3일, 7일 뒤에 다시 나오고, 세 번 모두 맞히면 상자에서 빠집니다.</p><button class="btn r w" data-a="review-go" ${due.length ? '' : 'disabled'}>${due.length ? `${Math.min(10, due.length)}문항 복습 시작` : '오늘 복습할 문제 없음'}</button>
    ${curSets().some((c) => c.k === 'r') ? `<div class="sec">${resumeList()}</div>` : ''}<ul class="list">${[...due, ...next].slice(0, 12).map(line).join('')}</ul>${all.length > 12 ? `<p class="note">모두 ${all.length}문항이 상자에 있습니다.</p>` : ''}${P.grad ? `<p class="note">지금까지 ${P.grad}문항을 끝까지 복습했습니다.</p>` : ''}</section>
    <section class="sec" style="padding-top:26px"><h2>개념 카드</h2><div style="display:grid;gap:12px"><div class="srch">${icon('search')}<label class="sr" for="cq">개념 검색</label><input type="search" id="cq" placeholder="단원이나 개념을 찾으세요" value="${esc(ui.card.q)}"></div>
    <div class="seg" role="group" aria-label="카드 거르기">${[['', '전체'], ...KEYS.map((s) => [s, SUBJECTS[s].name])].map(([v, t]) => `<button aria-pressed="${ui.card.s === v}" data-a="cs" data-x="${v}">${t}</button>`).join('')}<button aria-pressed="${ui.card.saved}" data-a="csaved">저장한 카드</button></div></div><div id="cards"><p class="note" style="padding:20px 0">카드를 꺼내는 중입니다.</p></div></section></div>`;
  (CARDS ? Promise.resolve(CARDS) : cards()).then((c) => { CARDS = c; drawCards(); }).catch(() => { const e = $('#cards'); if (e) e.innerHTML = '<p class="note" style="padding:20px 0">카드를 받지 못했어요. 연결을 확인하고 이 탭을 다시 눌러 주세요.</p>'; });
}
const cid = (c) => `${c.s}|${c.u}`;
export function drawCards() {
  const e = $('#cards'); if (!e || !CARDS) return;
  const u = ui.card, q = u.q.trim().toLowerCase(), g = state().grade, S = new Set(state().saved);
  const hit = CARDS.filter((c) => (!u.s || c.s === u.s) && (!u.saved || S.has(cid(c))) && (q || u.saved || c.g.includes(g)) && (!q || `${c.u} ${c.a} ${c.p.flat().join(' ')} ${c.t.join(' ')}`.toLowerCase().includes(q)));
  const open = new Set($$('details[open]', e).map((d) => d.dataset.id));
  e.innerHTML = hit.length ? `<p class="note" style="padding:12px 0 2px">${hit.length}장</p>${hit.slice(0, u.n).map((c) => `<details class="cc" data-id="${esc(cid(c))}" ${open.has(cid(c)) ? 'open' : ''}><summary><span>${dot(c.s)}${esc(c.u)} <small>${esc(c.a)}</small></span></summary><div class="in"><dl style="margin:0">${c.p.map(([t, b]) => `${t ? `<dt>${rich(t)}</dt>` : ''}<dd>${rich(b)}</dd>`).join('')}</dl>${c.t.length ? `<p class="note">자주 빠지는 함정: ${c.t.map(esc).join(', ')}</p>` : ''}<div class="row-btns"><button class="btn s sm star" data-a="star" data-id="${esc(cid(c))}" aria-pressed="${S.has(cid(c))}">${icon('star')}${S.has(cid(c)) ? '저장됨' : '카드 저장'}</button>${c.g.includes(g) ? `<button class="btn sm" data-a="unit" data-s="${c.s}" data-u="${esc(c.u)}" data-ar="${esc(c.a)}">이 단원 5문항</button>` : ''}</div></div></details>`).join('')}${hit.length > u.n ? '<div style="padding:16px 0"><button class="btn s w" data-a="cmore">카드 더 보기</button></div>' : ''}` : `<p style="padding:20px 0">${u.saved ? '저장한 카드가 없습니다. 카드를 열어 ‘카드 저장’을 누르세요.' : `‘${esc(u.q)}’에 맞는 카드가 없습니다. 단원 이름의 일부만 적어 보세요.`}</p>`;
}

// ── 기록 ─────────────────────────────
export function record() {
  const P = me(), u = ui.rec, r = summary(P.rec, u.s), S = state(), goal = r.n && ready() ? (() => { const m = M[u.s]; let t = 0, k = 0; for (const x of P.rec) if (x[2] === u.s) { const i = m.at.get(x[1]); if (i != null) { t += m.c_s[i]; k++; } } return k ? t / k : 0; })() : 0;
  const bar = (name, a, b, txt) => `<li><span>${name}</span><span class="tr"><i style="width:${b ? Math.max(3, (a / b) * 100) : 0}%"></i></span><span>${txt ?? (b ? `${a} / ${b}` : '없음')}</span></li>`;
  view().innerHTML = `${head('기록')}<div class="seg" role="radiogroup" aria-label="과목">${KEYS.map((s) => `<button role="radio" aria-checked="${u.s === s}" data-a="set" data-v="rec" data-k="s" data-x="${s}">${SUBJECTS[s].name}</button>`).join('')}</div>
    ${r.n ? `<section class="sec"><p class="score">${Math.round(r.rate * 100)}<small>% 맞힘</small></p><dl class="stats" style="margin-top:14px"><div><dt>푼 문항</dt><dd>${num(r.n)}</dd></div><div><dt>평균 시간</dt><dd>${dur(r.sec)}</dd></div><div><dt>권장 시간</dt><dd>${goal ? dur(goal) : '없음'}</dd></div></dl></section>
    <div class="two"><section class="sec"><h2>난도별 정답</h2><ul class="bars">${[1, 2, 3, 4, 5].map((l) => bar(`${l} ${LEVELS[l].name}`, ...r.level[l])).join('')}</ul></section>
    <section class="sec"><h2>약한 단원</h2>${r.weak.length ? `<ul class="list">${r.weak.slice(0, 5).map(([n, v]) => `<li><div><strong>${esc(n)}</strong><small>${v[1]}문항 중 ${v[0]}문항 맞힘</small></div><button class="btn s sm" data-a="unit" data-s="${u.s}" data-u="${esc(n)}">5문항</button></li>`).join('')}</ul>` : '<p>정답률이 70%보다 낮은 단원이 없습니다. 단원마다 두 문항 넘게 풀어야 셉니다.</p>'}</section>
    <section class="sec"><h2>자주 빠지는 함정</h2>${r.traps.length ? `<ul class="bars">${r.traps.slice(0, 6).map(([t, c]) => bar(esc(t), c, r.traps[0][1], `${c}번`)).join('')}</ul>` : '<p>오답을 고른 적이 없습니다.</p>'}</section>
    <section class="sec"><h2>추천 난도</h2><p>${lvDots(recLevel(responses(P.rec, u.s)))} 다음에는 <b>${lvText(recLevel(responses(P.rec, u.s)))}</b> 문제가 알맞습니다.${r.n < 5 ? ' 5문항을 풀 때까지는 2단계를 권합니다.' : ''}</p></section></div>` : `<section class="sec"><h2>아직 푼 ${SUBJECTS[u.s].name} 문제가 없습니다</h2><p style="margin:8px 0 14px">5문항만 풀어도 정답률과 추천 난도가 나옵니다.</p><button class="btn r" data-a="unit" data-s="${u.s}" data-u="">${SUBJECTS[u.s].name} 5문항 풀기</button></section>`}
    <section class="sec"><h2>설정과 보관</h2><ul class="list"><li><div><strong>지문 글씨</strong><small>${S.opt.big ? '크게 보고 있습니다' : '보통 크기입니다'}</small></div><button class="btn s sm" data-a="big">${S.opt.big ? '보통으로' : '크게'}</button></li>
    <li><div><strong>신고한 문항 ${S.reports.length}개</strong><small>복사해서 만든 사람에게 보내 주세요</small></div><button class="btn s sm" data-a="copy-rep" ${S.reports.length ? '' : 'disabled'}>복사</button></li>
    ${S.none.length ? `<li><div><strong>학년 미지정 기록 ${S.none.length}개</strong><small>학년을 알 수 없는 옛 기록이라 성적 계산에서 뺐습니다</small></div></li>` : ''}
    <li><div><strong>기록 초기화</strong><small>고${S.grade} 기록은 ${where}에 있습니다. 학년을 바꿔도 지워지지 않습니다</small></div><button class="btn s sm" data-a="wipe">초기화</button></li></ul>${honest}</section>`;
}

// ── 순위 ─────────────────────────────
export function rank() {
  const P = me(), wk = weekKey(), xp = P.xp[wk] || 0, L = league(wk, xp), my = L.findIndex((x) => x.me) + 1;
  const row = (s) => { const t = standing(responses(P.rec, s)), n = P.rec.filter((r) => r[2] === s).length; return `<li style="display:block;padding:14px 0"><div style="display:flex;justify-content:space-between;gap:12px;align-items:baseline"><strong>${dot(s)}${SUBJECTS[s].name}</strong><span>${t ? (t.lo === t.hi ? `예상 ${t.mid}등급` : `예상 ${t.lo}~${t.hi}등급`) : `${10 - n}문항 더 풀면 나옵니다`}</span></div>${t ? `<div class="nine" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => `<i class="${g === t.mid ? 'mid' : g >= t.lo && g <= t.hi ? 'in' : ''}">${g}</i>`).join('')}</div><small>가상 전국 등수 ${num(t.rank)}등 (45만 명 가운데 상위 ${t.top < 1 ? t.top.toFixed(1) : Math.round(t.top)}%)</small>` : ''}</li>`; };
  view().innerHTML = `${head('순위')}<p>등급과 등수는 내 풀이 기록으로 계산한 <b>시뮬레이션</b>입니다. 실제 응시자 자료가 아니며, 함께 나오는 상대도 모두 가상입니다.</p><div class="two"><section class="sec"><h2>예상 등급</h2><ul class="list">${KEYS.map(row).join('')}</ul></section>
    <div><section class="sec"><h2>이번 주 경험치 ${num(xp)}점, ${my}위</h2><p class="note" style="margin-bottom:8px">맞히면 난도 × 10점, 틀려도 2점입니다. 월요일마다 새로 시작합니다.</p><ol class="lg">${L.map((x, i) => `<li class="${x.me ? 'me' : ''}"><span>${i + 1}</span><span>${x.name}</span><span>${num(x.xp)}점</span></li>`).join('')}</ol></section>
    <section class="sec"><h2>5문항 대결</h2><p class="note">과목마다 한 문항씩 풉니다. 많이 맞힌 쪽, 같으면 빨리 푼 쪽이 이깁니다. 지금까지 ${P.duel.w}승 ${P.duel.l}패입니다.</p><ul class="list">${RIVALS.map((r) => `<li><div><strong>${r.name}</strong><small>${r.desc}</small></div><button class="btn sm" data-a="duel" data-r="${r.id}">대결</button></li>`).join('')}</ul></section></div></div>`;
}

// ── 누르기 ────────────────────────────
export let repaint = () => {};
export const onRepaint = (f) => { repaint = f; };
const vals = { lv: Number, n: Number };
export const actions = {
  set: (d) => { const o = ui[d.v]; o[d.k] = (vals[d.k] || String)(d.x); if (d.k === 's') Object.assign(o, { area: '', unit: '', type: '' }); if (d.v === 'bank') o.page = 1; repaint(); },
  can: (d) => { ui.today.s = d.s; ui.today.area = ''; repaint(); },
  vend: (d, b) => vend(b),
  mode: (d) => { ui.test.mode = d.x; repaint(); },
  drill: () => { const u = ui.test; drill({ s: u.s, area: u.area, unit: u.unit, lv: u.lv, n: u.n, variant: u.variant }); },
  unit: (d) => { const m = M[d.s], un = m.unit.includes(d.u), ty = !un && m.type.includes(d.u); drill({ s: d.s, unit: un ? d.u : '', type: ty ? d.u : '', area: !un && !ty ? d.ar || '' : '', title: ty ? `${SUBJECTS[d.s].name} ${d.u}` : '', lv: 0, n: 5 }); }, // 예전 기록에는 영어 유형 이름이 단원 자리에 있다
  mock: (d) => mock(d.s),
  one: (d) => begin('b', () => { const u = ui.bank, m = M[u.s], i = Number(d.i); quiz.start({ k: 'b', title: `${SUBJECTS[u.s].name} 문제은행`, items: [[u.s, m.c_i[i]]] }); }),
  cross: () => { const u = ui.bank; Object.assign(u, u.type === CROSS ? { type: '' } : { type: CROSS, area: '', unit: '', lv: 0, st: '' }); u.page = 1; repaint(); },
  more: () => { ui.bank.page++; const y = scrollY; repaint(); scrollTo(0, y); },
  resume: (d) => quiz.resume(d.k),
  'review-go': reviewGo,
  cs: (d) => { ui.card.s = d.x; ui.card.n = 24; $$('[data-a=cs]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.x === d.x)); drawCards(); },
  csaved: (d, b) => { ui.card.saved = !ui.card.saved; b.setAttribute('aria-pressed', ui.card.saved); drawCards(); },
  cmore: () => { ui.card.n += 40; drawCards(); },
  star: (d) => { const S = state(), k = S.saved.indexOf(d.id); if (k < 0) S.saved.push(d.id); else S.saved.splice(k, 1); save(); drawCards(); toast(k < 0 ? '카드를 저장했어요.' : '저장한 카드에서 뺐어요.'); },
  duel: (d) => mixSet(5, 'd', `${RIVALS.find((r) => r.id === d.r).name}와 대결`, { rival: d.r }),
  big: () => { state().opt.big = !state().opt.big; save(); applyOpt(); repaint(); },
  'copy-rep': async () => { const t = state().reports.map((r) => `고${r.g} ${SUBJECTS[r.s].name} ${r.u} ${r.y} [${r.s}${r.g}.${r.id}] ${r.why}${r.memo ? ` / ${r.memo}` : ''}`).join('\n'); try { await navigator.clipboard.writeText(t); toast('신고 목록을 복사했어요.'); } catch { ask('신고 목록', `<textarea rows="10" readonly>${esc(t)}</textarea><p class="note">글을 길게 눌러 복사하세요.</p>`); } },
  wipe: async () => { const g = state().grade, { v } = await ask(`고${g} 기록을 지울까요?`, `<p>고${g}의 풀이 기록 ${num(me().rec.length)}개, 복습 상자, 모의고사 성적, 경험치가 사라지고 되돌릴 수 없습니다. 다른 학년 기록과 저장한 카드는 그대로 둡니다.</p>`, [['go', `고${g} 기록 지우기`, 'r'], ['', '그대로 두기', 's']]); if (v === 'go') { reset(g); toast(`고${g} 기록을 지웠어요.`); repaint(); } },
  grade: async () => { const { v } = await ask('학년 바꾸기', '<p>지금 학년의 기록과 풀던 세트는 그대로 보관합니다.</p>', [1, 2, 3].map((g) => [String(g), `고${g}`, g === state().grade ? '' : 's'])); if (v) actions['grade-set']({ g: v }); },
  'grade-set': async (d) => { const g = Number(d.g); if (g === state().grade) return; const had = curSets().length, first = !state().grade; state().grade = g; save(); ui.today.area = ui.test.area = ui.test.unit = ui.bank.area = ui.bank.unit = ui.bank.type = ''; ui.bank.page = 1; repaint(); if (!first) toast(had ? `고${g}로 바꿨어요. 풀던 세트는 보관했어요.` : `고${g}로 바꿨어요.`); try { await loadMetas(); } catch { return toast('문항 목록을 받지 못했어요. 연결을 확인하고 다시 눌러 주세요.'); } repaint(); },
};
export function change(el) {
  const [v, k] = el.dataset.c.split('.'), o = ui[v];
  o[k] = el.type === 'checkbox' ? el.checked : el.value;
  if (k === 'area') { o.unit = ''; o.type = ''; }
  if (k === 'unit') o.type = '';
  if (v === 'bank') o.page = 1;
  if (v !== 'today') repaint();
}
export const setCardQuery = (q) => { ui.card.q = q; ui.card.n = 24; drawCards(); };
export const setMode = (m) => { ui.test.mode = m; };
export const applyOpt = () => document.documentElement.style.setProperty('--q', state().opt.big ? '20px' : '17px');
export function first() {
  view().innerHTML = `<section class="first"><div class="cans" aria-hidden="true">${KEYS.map(can).join('')}</div><h1>수능자판기</h1><p>몇 학년 수능을 준비하나요? 나중에 언제든 바꿀 수 있고, 기록은 학년마다 따로 남습니다.</p><div class="g3">${[1, 2, 3].map((g) => `<button data-a="grade-set" data-g="${g}">고${g}</button>`).join('')}</div></section>`;
}
export { MOCK, xpFor };
