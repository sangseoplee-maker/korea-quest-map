// 다섯 탭: 오늘·테스트·복습·기록·순위
import { SUBJECTS, SUBJECT_KEYS as KEYS, LEVELS, freshCount, summary, responses, recLevel, standing, league, weekKey, dayKey, pick, composeMock, areaOrder, RIVALS, MOCK, xpFor, scopeOk, composeMini, irtItem } from './core.js';
import { meta, question, cards, scope, has } from './data.js';
import { state, me, save, reset, where } from './store.js';
import { esc, rich, dur, num, icon, plain1 } from './render.js';
import { $, $$, ask, toast, mark, lvDots, lvText, dot, tags, pathChart } from './ui.js';
import * as quiz from './quiz.js';
import * as goal from './goal.js';
import * as skins from './skins.js';
import { deep } from './plan.js';
import * as pool from './pool.js';
import * as paper from './paper.js';
import { calib } from './data.js';
import { SEE, FIX } from './calib.js';

export const TABS = [['today', '오늘'], ['test', '테스트'], ['review', '복습'], ['record', '기록'], ['rank', '순위']];
const ui = { today: { s: 'kor', area: '', lv: 0, n: 5 }, test: { mode: 'mini' }, pick: { g: 0, s: ['kor'], one: 'kor', sc: {}, lv: [], kl: false, n: 10, way: 'one', variant: false, irtN: 15, from: 1 }, bank: { s: 'kor', kl: '', area: '', unit: '', type: '', lv: 0, st: '', page: 1 }, card: { q: '', s: '', saved: false, n: 24 }, rec: { s: 'kor', mode: 'deep' }, duel: { s: 'mix' } };
const view = () => $('#view');
const M = {};
export async function loadMetas() { const g = state().grade; const L = await Promise.all(KEYS.map((s) => meta(s, g))); KEYS.forEach((s, i) => (M[s] = L[i])); M.g = g; }
const ready = () => M.g === state().grade;
// 미니테스트와 실력 맞춤 테스트는 다른 학년 문제도 뽑을 수 있어 학년마다 따로 읽어 둔다
const X = {};
const loadG = async (g) => { const L = await Promise.all(KEYS.map((s) => meta(s, g))); X[g] = Object.fromEntries(KEYS.map((s, i) => [s, L[i]])); };
const pg = () => ui.pick.g || state().grade;
const G = (g) => state().per[g];
const areas = (s) => (ready() ? [...M[s].area].sort((a, b) => (areaOrder(s, a) - areaOrder(s, b)) || a.localeCompare(b, 'ko')) : []);
const unitsOf = (m, area) => { const x = new Set(); for (let i = m.lo || 0; i < m.n; i++) if (!area || m.area[m.c_a[i]] === area) x.add(m.unit[m.c_u[i]]); return [...x].sort((a, b) => a.localeCompare(b, 'ko')); };
const typesOf = (m, area, unit) => { const x = new Set(); for (let i = m.lo || 0; i < m.n; i++) if ((!area || m.area[m.c_a[i]] === area) && (!unit || m.unit[m.c_u[i]] === unit)) x.add(m.type[m.c_t[i]]); return [...x].sort((a, b) => a.localeCompare(b, 'ko')); };
/** 단원이 든 영역 */
const areaFor = (m, u) => { const i = m.c_u.indexOf(m.unit.indexOf(u)); return i < 0 ? '' : m.area[m.c_a[i]]; };
const seenOf = (s) => (me().seen[s] ||= {});
const doneIds = (s) => new Set(me().rec.filter((r) => r[2] === s).map((r) => r[1]));
const opts = (list, v, all) => `<option value="">${all}</option>${list.map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('')}`;
const gchip = () => `<button class="gchip" data-a="grade" aria-label="학년 바꾸기, 지금 고${state().grade}">고${state().grade}</button>`;
const head = (t, seg = '') => `<header class="hero hd"><div class="head"><h1>${t}</h1>${gchip()}</div>${seg}</header>`;
const lvPick = (name, v) => `<fieldset><legend>난도${v ? ` ${v}단계, 예상 정답률 ${LEVELS[v].band}` : ', 내 기록에 맞춰 고릅니다'}</legend><div class="omr" role="radiogroup" aria-label="난도">${[0, 1, 2, 3, 4, 5].map((i) => `<button role="radio" aria-checked="${v === i}" data-a="set" data-v="${name}" data-k="lv" data-x="${i}" aria-label="${i ? lvText(i) : '추천 난도'}">${i || '추천'}</button>`).join('')}</div></fieldset>`;
const dueList = () => { const t = dayKey(); return Object.entries(me().rev).filter(([, r]) => r.due <= t).sort((a, b) => a[1].due.localeCompare(b[1].due)); };
const curSets = () => Object.values(me().cur).filter((c) => c && !c.end);
const honest = () => { const n = Object.values(calib()).reduce((a, t) => a + t.split(';').length - 1, 0); return `<p class="note">모든 문항은 자체 출제이며 기출문제가 아닙니다. 정답과 형식은 자동 검사를 통과했고, 교과 교사 검수는 받기 전입니다. ${n ? `실제 정답률은 이 앱에서 ${SEE}명 넘게 푼 ${num(n)}문항에만 적혀 있고, 나머지 난도는 잠정입니다.` : '실제 정답률을 아직 재지 못해 난도는 잠정입니다.'}</p>`; };

// ── 오늘 ─────────────────────────────
export function today() {
  const u = ui.today, g = state().grade, ok = ready(), mix = u.s === 'mix', P = me(), due = dueList();
  const cnt = (s) => (ok ? `새 문제 ${num(freshCount(M[s], seenOf(s)))}` : '여는 중');
  const slot = (s, t) => `<button class="slot" role="radio" aria-checked="${u.s === s}" data-a="can" data-s="${s}" style="--c:var(--c-${s});--ci:var(--i-${s})" aria-label="${s === 'mix' ? '골고루, 다섯 과목에서 한 문항씩' : `${SUBJECTS[s].name}, ${t}`}"><b>${s === 'mix' ? '골고루' : SUBJECTS[s].name}</b><small>${t}</small></button>`;
  const weak = KEYS.flatMap((s) => summary(P.rec, s).weak.slice(0, 2).map(([n, v]) => ({ s, n, v }))).sort((a, b) => a.v[0] / a.v[1] - b.v[0] / b.v[1]).slice(0, 4);
  view().innerHTML = `<section class="hero th">${skins.today(goal.todayModel())}</section><div class="today"><section class="machine" aria-label="골라서 풀기">
    <div class="sign"><h2>골라서 풀기</h2><div class="grades" role="radiogroup" aria-label="학년">${[1, 2, 3].map((x) => `<button role="radio" aria-checked="${g === x}" data-a="grade-set" data-g="${x}">고${x}</button>`).join('')}</div></div>
    <div class="glass" role="radiogroup" aria-label="과목">${KEYS.map((s) => slot(s, cnt(s))).join('')}${slot('mix', '과목마다 1개')}</div>
    <div class="panel">${mix ? '<p class="note">다섯 과목에서 한 문항씩, 약한 단원을 먼저 골라 뽑습니다.</p>' : `<label class="f">세부 영역<select id="t-area" data-c="today.area">${opts(ok ? areas(u.s) : [], u.area, '전체 영역')}</select></label>${lvPick('today', u.lv)}<fieldset><legend>문항 수</legend><div class="seg" role="radiogroup" aria-label="문항 수">${[1, 3, 5].map((n) => `<button role="radio" aria-checked="${u.n === n}" data-a="set" data-v="today" data-k="n" data-x="${n}">${n}문항</button>`).join('')}</div></fieldset>`}
    <button class="go" data-a="vend" ${ok ? '' : 'disabled'}>${mix ? '골고루 5문항 뽑기' : `${SUBJECTS[u.s].name} ${u.n}문항 뽑기`}</button></div></section>
    <div class="side">${curSets().length ? `<section class="sec"><h2>이어 풀기</h2>${resumeList()}</section>` : ''}
    <section class="sec"><h2>오늘 복습</h2>${due.length ? `<ul class="list"><li><div><strong>${due.length}문항이 기다립니다</strong><small>틀렸거나 헷갈린 문제</small></div><button class="btn sm" data-a="review-go">복습 시작</button></li></ul>` : `<p>${Object.keys(P.rev).length ? '오늘 다시 풀 문제는 모두 끝냈어요.' : '틀리거나 ‘헷갈려요’를 누른 문제가 여기에 모입니다.'}</p>`}</section>
    ${mix ? '' : `<section class="sec"><h2>${SUBJECTS[u.s].name}만 공부한다면</h2><ul class="list"><li><div><strong>실력 맞춤 테스트</strong><small>맞힐수록 난도가 올라가고, 끝나면 지금 실력을 알려 줍니다</small></div><button class="btn sm" data-a="irt-today" data-s="${u.s}">열기</button></li></ul></section>`}
    <section class="sec"><h2>킬러 문제</h2><ul class="list"><li><div><strong>${mix ? '최고난도만' : `${SUBJECTS[u.s].name} 최고난도만`} 모아 풀기</strong><small>${ok ? `고${g} ${num(mix ? KEYS.reduce((a, s) => a + M[s].N - M[s].n, 0) : M[u.s].N - M[u.s].n)}문항, ` : ''}한 단계씩 짚는 자세한 해설</small></div><button class="btn sm" data-a="kill-open" data-s="${mix ? 'math' : u.s}">열기</button></li></ul></section>
    <section class="sec"><h2>약한 단원</h2>${weak.length ? `<ul class="list">${weak.map((w) => `<li><div><strong>${dot(w.s)}${esc(w.n)}</strong><small>${w.v[1]}문항 중 ${w.v[0]}문항 맞힘</small></div><button class="btn s sm" data-a="unit" data-s="${w.s}" data-u="${esc(w.n)}">5문항</button></li>`).join('')}</ul>` : '<p>단원마다 두 문항 넘게 풀면 약한 단원을 찾아 드립니다.</p>'}</section>
    ${pool.P.can && state().opt.share == null && P.rec.length >= 20 ? '<section class="sec"><h2>난도를 함께 맞춰요</h2><ul class="list"><li><div><strong>풀이 결과 나누기</strong><small>이름 없이 모아 문항마다 실제 정답률을 냅니다</small></div><button class="btn s sm" data-a="share">살펴보기</button></li></ul></section>' : ''}
    <section class="sec"><ul class="list"><li><div><strong>화면 모양: ${skins.SKINS[skins.skin()].name}</strong><small>아홉 가지 가운데 골라 쓸 수 있습니다</small></div><button class="btn s sm" data-a="sk-open">바꾸기</button></li></ul>${honest()}</section></div></div>`;
}
const resumeList = () => `<ul class="list">${curSets().map((c) => { const n = Object.keys(c.k === 'm' || c.hold ? c.ans : c.res).length; return `<li><div><strong>${esc(c.title)}</strong><small>${c.goal || c.items.length}문항 중 ${n}문항 풂${c.limit ? `, 남은 시간 ${dur(Math.max(0, c.limit - c.t))}` : ''}</small></div><button class="btn sm" data-a="resume" data-k="${c.k}">이어 풀기</button></li>`; }).join('')}</ul>`;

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
async function reviewGo(plan) {
  await begin('r', () => { const d = dueList().slice(0, 10); if (!d.length) return toast('오늘 다시 풀 문제가 없어요.'); quiz.start({ k: 'r', title: '오늘 복습', items: d.map(([k]) => k.split('.')), ...(plan ? { plan } : {}) }); });
}
function vend() {
  const u = ui.today;
  return u.s === 'mix' ? mixSet() : drill({ s: u.s, area: u.area, lv: u.lv, n: u.n });
}

// ── 테스트 ────────────────────────────
export function test() {
  const mode = ui.test.mode;
  view().innerHTML = `${head('테스트', `<div class="seg four" role="radiogroup" aria-label="테스트 종류">${[['mini', '미니테스트'], ['irt', '실력 맞춤'], ['mock', '모의고사'], ['bank', '문제은행']].map(([v, t]) => `<button role="radio" aria-checked="${mode === v}" data-a="mode" data-x="${v}">${t}</button>`).join('')}</div>`)}<div id="tbody">${ready() ? '' : '<p class="boot">문항 목록을 받는 중입니다.</p>'}</div>`;
  if (ready()) ({ mini: miniView, irt: irtView, mock: mockView, bank: bankView })[mode]();
}
const subjSeg = (v, name) => `<fieldset><legend>과목</legend><div class="seg" role="radiogroup" aria-label="과목">${KEYS.map((s) => `<button role="radio" aria-checked="${v === s}" data-a="set" data-v="${name}" data-k="s" data-x="${s}">${SUBJECTS[s].name}</button>`).join('')}</div></fieldset>`;
// ── 미니테스트·실력 맞춤 테스트에 같이 쓰는 조건 ──────────────
const SC0 = { u: [], y: [] };
/** 미니테스트에서 킬러 문제를 골랐으면 'k' */
const kind = () => (ui.test.mode === 'mini' && ui.pick.kl ? 'k' : '');
/** 고른 단원·유형 가운데 이 학년에 있는 것만 쓴다 */
const scOf = (s, g = pg(), k = kind()) => { const c = ui.pick.sc[s] || SC0; if (!X[g]?.[s]) return c; const h = has(scope(X[g][s], k)); return { u: c.u.filter((x) => h.u.has(x)), y: c.y.filter((x) => h.y.has(x)) }; };
const some = (L, all) => (!L.length ? all : L.length <= 2 ? L.join(', ') : `${L[0]} 외 ${L.length - 1}개`);
const gradeSeg = () => `<fieldset><legend>학년</legend><div class="seg" role="radiogroup" aria-label="학년">${[1, 2, 3].map((g) => `<button role="radio" aria-checked="${pg() === g}" data-a="pk-g" data-x="${g}">고${g}</button>`).join('')}</div>${pg() !== state().grade ? `<p class="note" style="margin-top:6px">고${pg()} 문제를 풀면 풀이 기록과 복습은 고${pg()}에 남습니다.</p>` : ''}</fieldset>`;
const scopeRow = (s, name) => { const c = scOf(s); return `<div class="scope">${name ? `<strong>${dot(s)}${SUBJECTS[s].name}</strong>` : ''}<button data-a="pk-u" data-s="${s}" aria-label="${SUBJECTS[s].name} 단원 고르기, 지금 ${esc(some(c.u, '전체'))}"><i>단원</i><b>${esc(some(c.u, '전체'))}</b></button><button data-a="pk-y" data-s="${s}" aria-label="${SUBJECTS[s].name} 유형 고르기, 지금 ${esc(some(c.y, '전체'))}"><i>유형</i><b>${esc(some(c.y, '전체'))}</b></button></div>`; };
const nPick = (k, list, max) => { const v = ui.pick[k]; return `<fieldset><legend>문항 수</legend><div class="seg num">${list.map((n) => `<button aria-pressed="${v === n}" data-a="pk-n" data-k="${k}" data-x="${n}">${n}</button>`).join('')}<label><span>직접</span><input type="number" inputmode="numeric" min="1" max="${max}" value="${v}" data-c="pick.${k}" aria-label="문항 수 직접 적기, ${max}까지"></label></div></fieldset>`; };
/** 다른 학년 목록을 아직 안 받았으면 받고 다시 그린다 */
function need() {
  const g = pg();
  if (X[g]) return true;
  if (g === state().grade && ready()) { X[g] = Object.fromEntries(KEYS.map((s) => [s, M[s]])); return true; }
  $('#tbody').innerHTML = '<p class="boot">문항 목록을 받는 중입니다.</p>';
  loadG(g).then(() => repaint()).catch(() => { ui.pick.g = 0; toast('문항 목록을 받지 못했어요. 연결을 확인하고 다시 눌러 주세요.'); repaint(); });
  return false;
}
const parts = (g, S, k = '') => S.map((s) => { const R = G(g).rec; return { s, meta: scope(X[g][s], k), sc: scOf(s, g, k), seen: (G(g).seen[s] ||= {}), used: new Set(R.filter((r) => r[2] === s).map((r) => r[1])), level: recLevel(responses(R, s)), weak: Object.fromEntries(summary(R, s).weak.map(([u, v]) => [u, 1 - v[0] / v[1]])) }; });
/** 이어 풀 세트가 있으면 그 칸을 먼저 보여 준다 */
const again = () => (curSets().length ? `<section class="sec"><h2>이어 풀기</h2>${resumeList()}</section>` : '');

function miniView() {
  if (!need()) return;
  const u = ui.pick, g = pg(), P = parts(g, u.s, kind()), solo = u.s.length === 1 ? u.s[0] : '', LV = u.kl ? [] : u.lv;
  const left = P.reduce((a, p) => a + freshCount(p.meta, p.seen, scopeOk(p.meta, { ...p.sc, lv: LV })), 0), all = P.reduce((a, p) => { const f = scopeOk(p.meta, { ...p.sc, lv: LV }); let n = 0; for (let i = p.meta.lo || 0; i < p.meta.n; i++) if (f(i) && !p.used.has(p.meta.c_i[i])) n++; return a + n; }, 0);
  const lvT = !u.lv.length ? '내 기록에 맞춰 고릅니다' : u.lv.length === 1 ? `${u.lv[0]}단계, 예상 정답률 ${LEVELS[u.lv[0]].band}` : `${u.lv.join('·')}단계를 고르게 섞습니다`;
  $('#tbody').innerHTML = `${again()}<section class="sec pick"><fieldset><legend>문제 종류</legend><div class="seg" role="radiogroup" aria-label="문제 종류">${[['', '일반 문제'], ['1', '킬러 문제']].map(([v, t]) => `<button role="radio" aria-checked="${!!v === u.kl}" data-a="pk-kl" data-x="${v}">${t}</button>`).join('')}</div>${u.kl ? '<p class="note" style="margin-top:8px">수험생 다섯 가운데 한 명도 맞히기 어려운 수준으로 따로 낸 문제입니다. 채점하면 왜 어려운지, 어떤 차례로 풀어야 하는지를 한 단계씩 보여 줍니다.</p>' : ''}</fieldset>
    ${gradeSeg()}
    <fieldset><legend>과목, 여러 개를 고를 수 있습니다</legend><div class="seg" role="group" aria-label="과목">${KEYS.map((s) => `<button aria-pressed="${u.s.includes(s)}" data-a="pk-s" data-x="${s}">${SUBJECTS[s].name}</button>`).join('')}</div></fieldset>
    <fieldset><legend>단원과 유형</legend><div class="scopes">${u.s.map((s) => scopeRow(s, !solo)).join('')}</div></fieldset>
    ${u.kl ? '' : `<fieldset><legend>난도: ${lvT}</legend><div class="omr" role="group" aria-label="난도, 여러 개를 고를 수 있습니다">${[0, 1, 2, 3, 4, 5].map((i) => `<button aria-pressed="${i ? u.lv.includes(i) : !u.lv.length}" data-a="pk-lv" data-x="${i}" aria-label="${i ? lvText(i) : '추천 난도'}">${i || '추천'}</button>`).join('')}</div></fieldset>`}
    ${nPick('n', u.kl ? [3, 5, 10, 20] : [5, 10, 20, 30], 50)}
    <fieldset><legend>채점</legend><div class="seg" role="radiogroup" aria-label="채점">${[['one', '한 문제씩 바로'], ['all', '다 풀고 한꺼번에']].map(([v, t]) => `<button role="radio" aria-checked="${u.way === v}" data-a="pk-way" data-x="${v}">${t}</button>`).join('')}</div></fieldset>
    <label class="chk"><input type="checkbox" id="variant" ${u.variant ? 'checked' : ''} data-c="pick.variant">이미 본 문항의 변형도 넣기</label>
    <p>${u.kl ? `이 조건의 킬러 문제는 <b>${num(all)}문항</b>입니다.${all && all < 5 ? ' 단원이나 유형을 넓히면 더 나옵니다.' : ''}` : `이 조건의 새 문제는 <b>${num(left)}가지</b>, 변형까지 모두 ${num(all)}문항입니다.`}</p><button class="btn w" data-a="mini-go" ${all ? '' : 'disabled'}>${solo ? `${SUBJECTS[solo].name} ` : `${u.s.length}과목 `}${u.kl ? '킬러 ' : ''}${u.n}문항 뽑기</button><button class="btn s w" data-a="prt-mini" ${all ? '' : 'disabled'}>시험지로 인쇄하기</button></section>
    ${solo && !u.kl ? `<section class="sec"><div class="tip"><h2>${SUBJECTS[solo].name}만 공부할 때는</h2><p><b>실력 맞춤 테스트(IRT)</b>가 좋습니다. 쉬운 문제에서 시작해 맞힐수록 난도가 올라가고, 끝나면 지금 실력을 단계로 알려 줍니다.</p><button class="btn r" data-a="irt-open" data-s="${solo}">같은 범위로 실력 맞춤 테스트 보기</button></div></section>` : ''}`;
}
/** 단원이나 유형을 여러 개 고르는 창. 아무것도 고르지 않으면 전체 */
async function pickList(s, k) {
  const g = pg(), m = scope(X[g][s], kind()), c = scOf(s), nU = {}, nY = {}, byA = new Map(), byU = new Map(), inU = scopeOk(m, { u: c.u });
  for (let i = m.lo || 0; i < m.n; i++) {
    const a = m.area[m.c_a[i]], u = m.unit[m.c_u[i]], y = m.type[m.c_t[i]];
    nU[u] = (nU[u] || 0) + 1; if (!byA.has(a)) byA.set(a, new Set()); byA.get(a).add(u);
    if (inU(i)) { if (!nY[y]) { if (!byU.has(u)) byU.set(u, new Set()); byU.get(u).add(y); } nY[y] = (nY[y] || 0) + 1; }
  }
  const ko = (a, b) => a.localeCompare(b, 'ko'), on = new Set(c[k]), N = k === 'u' ? nU : nY, many = Object.keys(N).length > 40;
  const row = (x) => `<label data-t="${esc(x.toLowerCase())}"><input type="checkbox" name="x" value="${esc(x)}" ${on.has(x) ? 'checked' : ''}><span>${esc(x)}</span><small>${N[x]}</small></label>`;
  const groups = k === 'u' ? areasOf(s, m).filter((a) => byA.has(a)).map((a) => [a, [...byA.get(a)].sort(ko)]) : many ? [...byU].sort((a, b) => ko(a[0], b[0])).map(([u, y]) => [u, [...y].sort(ko)]) : [['', Object.keys(N).sort(ko)]];
  const what = k === 'u' ? '단원' : '유형';
  const p = ask(`${SUBJECTS[s].name} ${what} 고르기`, `<p class="note">여러 개를 고를 수 있습니다. 아무것도 고르지 않으면 전체에서 뽑습니다. 오른쪽 숫자는 문항 수입니다.</p>${Object.keys(N).length > 12 ? `<div class="srch">${icon('search')}<label class="sr" for="ckq">${what} 찾기</label><input type="search" id="ckq" placeholder="${what} 이름으로 찾기"></div>` : ''}<div class="ck">${groups.map(([t, L]) => `<fieldset>${t ? `<legend>${esc(t)}</legend><button type="button" class="all" aria-label="${esc(t)} 모두 고르거나 풀기">모두</button>` : ''}${L.map(row).join('')}</fieldset>`).join('')}</div><p class="none" hidden>찾는 ${what}이 없습니다. 다른 낱말로 찾아보세요.</p>`, [['ok', '이대로 정하기'], ['clear', `${what} 전체로`, 's'], ['', '취소', 's']], 'wide tall');
  const d = $('#dlg'), box = $('.ck', d), okBtn = $('.btn[value=ok]', d), clear = $('.btn[value=clear]', d);
  const paint = () => { const n = $$('input:checked', box).length; okBtn.textContent = n ? `${n}개 정하기` : `${what} 전체로 정하기`; clear.hidden = !n; };
  box.addEventListener('change', paint); paint();
  box.addEventListener('click', (e) => { const b = e.target.closest('.all'); if (!b) return; const I = $$('label:not([hidden]) input', b.parentNode), v = I.some((x) => !x.checked); I.forEach((x) => (x.checked = v)); paint(); });
  $('#ckq', d)?.addEventListener('input', (e) => { const q = e.target.value.trim().toLowerCase(); $$('fieldset', box).forEach((f) => { const hit = $('legend', f)?.textContent.toLowerCase().includes(q); let n = 0; $$('label', f).forEach((l) => { l.hidden = !(hit || l.dataset.t.includes(q)); if (!l.hidden) n++; }); f.hidden = !n; }); $('.none', d).hidden = $$('fieldset', box).some((f) => !f.hidden); });
  const { v } = await p;
  if (!v) return;
  const got = v === 'clear' ? [] : [...new Set($$('input:checked', box).map((x) => x.value))], old = (ui.pick.sc[s] ||= { u: [], y: [] });
  ui.pick.sc[s] = { ...old, [k]: got };
  if (k === 'u' && got.length) { const f = scopeOk(m, { u: got }), Y = new Set(); for (let i = m.lo || 0; i < m.n; i++) if (f(i)) Y.add(m.type[m.c_t[i]]); const keep = old.y.filter((y) => Y.has(y)); if (keep.length < old.y.length) toast('고른 단원에 없는 유형은 뺐어요.'); ui.pick.sc[s].y = keep; }
  repaint();
}
const areasOf = (s, m) => [...m.area].sort((a, b) => (areaOrder(s, a) - areaOrder(s, b)) || a.localeCompare(b, 'ko'));
const keepPick = () => { const { g, ...o } = ui.pick; state().opt.pick = JSON.parse(JSON.stringify(o)); save(); };
/** 고른 조건으로 문항을 뽑는다. 모자라면 어떻게 할지 묻고, 그만두면 null */
async function miniSet() {
  const u = ui.pick, g = pg();
  if (!X[g]) await loadG(g);
  const P = parts(g, KEYS.filter((s) => u.s.includes(s)), kind()), o = { lv: u.kl ? [5] : u.lv, variant: u.variant };
  let L = composeMini(P, u.n, o);
  if (L.length < u.n) {
    const more = u.variant ? L.length : composeMini(P, u.n, { ...o, variant: true }).length;
    const { v } = await ask(L.length ? `${u.variant ? '남은' : '새'} 문제가 ${L.length}문항입니다` : '새 문제가 없습니다', `<p>고른 조건에서 ${u.variant ? '아직 풀지 않은 문항' : '아직 보지 않은 문제'}이 ${u.n}문항보다 적습니다. ${more > L.length ? '이미 본 문항에서 숫자나 표현을 바꾼 변형을 넣거나, ' : ''}단원·유형·난도를 넓혀 보세요.</p>`, [...(L.length ? [['few', `${L.length}문항만 뽑기`]] : []), ...(more > L.length ? [['var', `변형까지 넣어 ${more}문항 뽑기`, L.length ? 's' : '']] : []), ['', '조건 바꾸기', 's']]);
    if (v === 'var') L = composeMini(P, u.n, { ...o, variant: true });
    else if (v !== 'few') return null;
  }
  keepPick();
  const S = [...new Set(L.map(([s]) => s))], c = S.length === 1 ? scOf(S[0], g) : SC0, sub = c.u.length === 1 ? c.u[0] : c.y.length === 1 ? c.y[0] : '';
  return { g, ...(u.kl ? { kl: 1 } : {}), title: `${g !== state().grade ? `고${g} ` : ''}${u.kl ? '킬러 ' : ''}${S.length === 1 ? SUBJECTS[S[0]].name : `${S.length}과목`} ${sub || '미니테스트'}`, items: L.map(([s, i]) => [s, X[g][s].c_i[i]]) };
}
async function miniGo() {
  if (quiz.live()) await quiz.leave();
  await begin('p', async () => { const x = await miniSet(); if (x) quiz.start({ k: 'p', mini: 1, hold: ui.pick.way === 'all', ...x }); });
}
async function miniPrint() {
  const x = await miniSet(); if (!x) return;
  const S = new Set(x.items.map(([s]) => s));
  return paper.make({ k: 'p', name: '미니테스트', ...x, s: S.size === 1 ? [...S][0] : '' });
}

// ── 실력 맞춤 테스트(IRT) ──────────────────────
const irtList = (s, g, n = 6) => { const L = G(g).irt.filter((x) => x.s === s).slice(-n).reverse(), f = (v) => v.toFixed(1); return L.length ? `<ul class="list">${L.map((x) => `<li><div><strong>난도 ${f(x.pos)}단계</strong><small>${new Date(x.t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}, ${x.sc ? `${esc(x.sc)}, ` : ''}${x.n}문항 중 ${x.ok}문항, ${f(x.lo)}~${f(x.hi)} 사이</small></div></li>`).join('')}</ul>` : ''; };
const DEMO = [[1, 1], [2, 1], [3, 1], [4, 0], [4, 0], [3, 1], [4, 1], [4, 1], [5, 0], [4, 1]];
/** 한 테스트에는 같은 문항군을 두 번 내지 않으므로, 낼 수 있는 수는 남은 문항군의 수다 */
const famLeft = (p, f) => { const F = new Set(); for (let i = p.meta.lo || 0; i < p.meta.n; i++) if (f(i) && !p.used.has(p.meta.c_i[i])) F.add(p.meta.c_f[i]); return F.size; };
function irtView() {
  if (!need()) return;
  const u = ui.pick, g = pg(), s = u.one, [p] = parts(g, [s]), f = scopeOk(p.meta, p.sc), L = [0, 0, 0, 0, 0, 0];
  for (let i = p.meta.lo || 0; i < p.meta.n; i++) if (f(i) && !p.used.has(p.meta.c_i[i])) L[p.meta.c_l[i]]++;
  const pool = famLeft(p, f), lack = [1, 2, 3, 4, 5].filter((l) => L[l] < 3), past = irtList(s, g);
  $('#tbody').innerHTML = `${again()}<section class="sec pick"><div><h2>맞힐수록 어려워지는 테스트</h2><p style="margin-top:8px">쉬운 문제에서 시작해 맞히면 난도를 올리고, 틀리면 같은 난도를 한 번 더 내거나 한 단계 내립니다. 끝나면 <b>절반쯤 맞힐 수 있는 난도</b>를 지금 실력으로 알려 줍니다.</p>${pathChart(DEMO)}<p class="note">예시입니다. 세 문제를 이어 맞혀 4단계까지 올라간 뒤 그 둘레에서 실력을 재고 있습니다.</p></div>
    ${gradeSeg()}<fieldset><legend>과목</legend><div class="seg" role="radiogroup" aria-label="과목">${KEYS.map((x) => `<button role="radio" aria-checked="${s === x}" data-a="pk-one" data-x="${x}">${SUBJECTS[x].name}</button>`).join('')}</div></fieldset>
    <fieldset><legend>단원과 유형</legend><div class="scopes">${scopeRow(s)}</div></fieldset>
    <fieldset><legend>시작 난도: ${u.from ? `${lvText(u.from).replace('난도 ', '')}부터` : `내 기록에 맞춰 ${p.level}단계부터`}</legend><div class="omr" role="radiogroup" aria-label="시작 난도">${[0, 1, 2, 3, 4].map((i) => `<button role="radio" aria-checked="${u.from === i}" data-a="pk-from" data-x="${i}" aria-label="${i ? lvText(i) : '내 기록에 맞춰'}">${i || '추천'}</button>`).join('')}</div></fieldset>
    ${nPick('irtN', [10, 15, 20, 30], 40)}<p class="note">많이 풀수록 실력을 좁게 잽니다. 처음이라면 15문항을 권합니다.</p>
    ${pool < u.irtN ? `<p class="note"><b>이 범위에는 서로 다른 문제가 ${pool}가지라 ${pool}문항에서 끝납니다.</b> 단원이나 유형을 넓히면 끝까지 잴 수 있습니다.</p>` : lack.length ? `<p class="note"><b>이 범위에는 ${lack.join('·')}단계 문제가 ${lack.length === 5 ? '모두 ' : ''}적습니다.</b> 단원이나 유형을 넓히면 더 정확합니다.</p>` : ''}
    <button class="btn w r" data-a="irt-go" ${pool ? '' : 'disabled'}>${SUBJECTS[s].name} 실력 맞춤 테스트 시작</button></section>
    ${past ? `<section class="sec"><h2>지난 ${SUBJECTS[s].name} 결과</h2>${past}</section>` : ''}
    <section class="sec"><details class="what"><summary>IRT는 무엇인가요?</summary><p>문항반응이론(Item Response Theory)을 줄인 말입니다. 몇 개를 맞혔는지가 아니라 <b>얼마나 어려운 문제를 맞히고 틀렸는지</b>로 실력을 셈합니다. 그래서 사람마다 다른 문제를 풀어도 같은 눈금으로 견줄 수 있습니다.</p><p>이 앱은 문항마다 난도 하나만 쓰는 1모수 모형으로 계산합니다. 난도가 실제 응시 자료로 정한 값이 아니라 잠정이므로 결과는 참고용입니다.</p></details></section>`;
}
async function irtGo(o) {
  if (quiz.live()) await quiz.leave();
  if (o) { ui.pick.one = o.s; ui.pick.g = 0; }
  const u = o ? { from: 0, irtN: o.n } : ui.pick, g = pg(), s = ui.pick.one;
  if (!X[g]) await loadG(g);
  await begin('i', async () => {
    const [p] = parts(g, [s]); if (o) p.sc = SC0;
    const from = u.from || p.level, i = irtItem(p.meta, from, { seen: p.seen, used: p.used, ok: scopeOk(p.meta, p.sc) });
    if (i == null) return toast('조건에 맞는 문항이 없어요. 단원이나 유형을 넓혀 보세요.');
    if (!o) keepPick();
    const name = [p.sc.u, p.sc.y].filter((x) => x.length).map((x) => some(x, '')).join(', ');
    quiz.start({ k: 'i', g, goal: Math.min(u.irtN, famLeft(p, scopeOk(p.meta, p.sc))), from, sc: p.sc, name, ...(o ? { plan: o.plan } : {}), title: `${g !== state().grade ? `고${g} ` : ''}${SUBJECTS[s].name} 실력 맞춤`, items: [[s, p.meta.c_i[i]]] });
  });
}
// ── 공부계획의 할 일 열기 ──────────────────────
async function planGo(id) {
  if (quiz.live()) await quiz.leave();
  const b = goal.blockOf(id), g = state().grade; if (!b) return toast('계획이 바뀌었어요. 다시 골라 주세요.');
  const old = Object.values(me().cur).find((c) => c && !c.end && c.plan === id); if (old) return quiz.resume(old.k);
  if (b.k === 'rev') { if (dueList().length) return reviewGo(id); goal.finishBlock(id); toast('오늘 복습할 문제가 없어 끝낸 것으로 적었어요.'); return repaint(); }
  if (b.k === 'mock') return mock(b.s, id);
  if (b.k === 'irt') return irtGo({ s: b.s, n: b.n, plan: id });
  if (!X[g]) await loadG(g);
  await begin('p', () => { const [p] = parts(g, [b.s]), L = widen(p, b.u, b.n, b.lv); if (!L.length) return toast('이 단원에서 낼 문제를 모두 풀었어요. 다른 할 일을 골라 주세요.'); quiz.start({ k: 'p', g, plan: id, title: `${SUBJECTS[b.s].name} ${b.u[0] || '유형 다지기'}`, items: L.map(([s, i]) => [s, X[g][s].c_i[i]]) }); });
}
/** 정한 단원·난도의 새 문제가 모자라면 난도를 풀고, 그래도 모자라면 변형을 넣는다 */
function widen(p, u, n, lv) {
  let best = [];
  const h = has(p.meta); u = [...new Set(u.flatMap((x) => (h.u.has(x) ? [x] : unitsOf(p.meta, areaFor(p.meta, x)))))];
  for (const o of [{ lv }, {}, { lv, variant: true }, { variant: true }]) { const L = composeMini([{ ...p, sc: { u, y: [] } }], n, o); if (L.length > best.length) best = L; if (best.length >= n) break; }
  return best;
}
/** 리포트가 나올 만큼(10문항) 한 과목을 골고루 푼다 */
async function diag(s) {
  const g = state().grade; if (!X[g]) await loadG(g);
  const n = Math.max(3, 10 - me().rec.filter((r) => r[2] === s).length);
  await begin('p', () => quiz.start({ k: 'p', g, title: `${SUBJECTS[s].name} 진단`, items: widen(parts(g, [s])[0], [], n, [2, 3, 4]).map(([, i]) => [s, X[g][s].c_i[i]]) }));
}
const COMP = { kor: '독서 20, 문학 15, 언어 6, 화법·작문 4', math: '객관식 21, 단답형 9', eng: '듣기 17, 독해 28', soc: '10개 영역 골고루', sci: '6개 영역 골고루' };
function mockView() {
  const P = me();
  $('#tbody').innerHTML = `${curSets().some((c) => c.k === 'm') ? `<section class="sec"><h2>이어 풀기</h2>${resumeList()}</section>` : ''}<section class="sec"><p>시간을 재며 한 번에 풀고, 제출한 뒤에 채점합니다. 2028학년도 수능의 통합형 구성을 따랐습니다. ‘인쇄’를 누르면 수능 문제지 모양의 시험지와 OMR 답안지를 PDF로 만들어 드립니다.</p><ul class="mocks">${KEYS.map((s) => { const c = SUBJECTS[s]; return `<li>${mark(s)}<div><strong>${c.name}</strong><small>${c.items}문항, ${c.min}분, ${c.full}점 만점</small><small>${COMP[s]}</small></div><div class="mk2"><button class="btn r sm" data-a="mock" data-s="${s}">시작</button><button class="btn s sm" data-a="prt-mock" data-s="${s}" aria-label="${c.name} 모의고사를 시험지로 인쇄하기">인쇄</button></div></li>`; }).join('')}</ul></section>
    ${paper.list()}
    <section class="sec"><h2>지난 모의고사</h2>${P.mocks.length ? `<ul class="list">${[...P.mocks].reverse().slice(0, 20).map((x) => `<li><div><strong>${dot(x.s)}${SUBJECTS[x.s].name} ${x.score}점${x.short ? ' (축소)' : ''}</strong><small>${new Date(x.t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}, ${x.n}문항 중 ${x.ok}문항, ${x.paper ? '종이로 풂' : dur(x.sec)}</small></div><b>${x.grade ? `예상 ${x.grade}등급` : ''}</b></li>`).join('')}</ul>` : '<p>아직 본 모의고사가 없습니다.</p>'}</section>`;
}
/** 모의고사 한 벌을 짠다. 새 문제가 모자라면 어떻게 할지 묻고, 그만두면 null */
async function mockSet(s, w = '풀기') {
  const m = M[s], C = SUBJECTS[s], a = { seen: seenOf(s), used: doneIds(s) };
  let x = composeMock(s, m, a), short = false;
  if (x.idx.length < x.need) {
    const { v } = await ask(`새 문제로는 ${x.idx.length}문항까지 만들 수 있어요`, `<p>온전한 ${C.name} 모의고사는 ${x.need}문항입니다. 이미 본 문항의 변형을 넣으면 ${x.need}문항을 채울 수 있고, 새 문제만으로 하면 시간을 줄인 축소 연습이 됩니다.</p>`, [['var', `변형을 넣어 온전히 ${w}`], ...(x.idx.length ? [['few', `새 문제 ${x.idx.length}문항 축소 연습`, 's']] : []), ['', '그만두기', 's']]);
    if (v === 'var') x = composeMock(s, m, { ...a, variant: true });
    else if (v !== 'few') return null;
    short = x.idx.length < x.need;
  }
  return { min: Math.max(5, Math.round((C.min * x.idx.length) / x.need)), short, set: { title: `${C.name} ${short ? '축소 연습' : '모의고사'}`, items: x.idx.map((i) => [s, m.c_i[i]]), pts: x.pts, short } };
}
async function mock(s, plan) {
  await begin('m', async () => {
    const x = await mockSet(s); if (!x) return;
    const { v } = await ask(x.set.title, `<p>${x.set.items.length}문항을 ${x.min}분 동안 풉니다. 시간이 다 되면 저절로 제출됩니다. 나가면 남은 시간과 함께 보관해서 이어 풀 수 있습니다.</p>${s === 'eng' ? '<p style="margin-top:8px">1번부터 17번까지는 듣기입니다. 소리를 켜 주세요.</p>' : ''}`, [['go', '시험 시작', 'r'], ['', '나중에', 's']]);
    if (v !== 'go') return;
    quiz.start({ k: 'm', ...x.set, limit: x.min * 60, ...(plan ? { plan } : {}) });
  });
}
async function mockPrint(s) { const x = await mockSet(s, '만들기'); if (x) return paper.make({ k: 'm', s, name: '모의고사', g: state().grade, min: x.min, ...x.set }); }
const CROSS = '영역 융합';
let bankRun = 0;
function bankView() {
  const u = ui.bank, m = scope(M[u.s], { '': 'a', '킬러 문제': 'k' }[u.kl] || ''), P = me(), last = new Map(P.rec.filter((r) => r[2] === u.s).map((r) => [r[1], r[4]])), seen = seenOf(u.s), hit = [];
  for (let i = m.lo || 0; i < m.n; i++) {
    if ((u.area && m.area[m.c_a[i]] !== u.area) || (u.unit && m.unit[m.c_u[i]] !== u.unit) || (u.type && m.type[m.c_t[i]] !== u.type) || (u.lv && m.c_l[i] !== u.lv)) continue;
    const d = last.get(m.c_i[i]);
    if (u.st === '새 문제' ? seen[m.fam[m.c_f[i]]] : u.st === '맞힌 문제' ? d !== 1 : u.st === '틀린 문제' ? d !== 0 : false) continue;
    hit.push(i);
  }
  const rows = hit.slice(0, u.page * 20), run = ++bankRun;
  $('#tbody').innerHTML = `<section class="sec" style="display:grid;gap:14px">${subjSeg(u.s, 'bank')}<div class="filters">
    <label class="f">종류<select data-c="bank.kl">${opts(['일반 문제', '킬러 문제'], u.kl, '전체')}</select></label><label class="f">영역<select data-c="bank.area">${opts(areas(u.s), u.area, '전체')}</select></label><label class="f">단원<select data-c="bank.unit">${opts(unitsOf(m, u.area), u.unit, '전체')}</select></label>
    <label class="f">유형<select data-c="bank.type">${opts(typesOf(m, u.area, u.unit), u.type, '전체')}</select></label><label class="f">풀이 상태<select data-c="bank.st">${opts(['새 문제', '맞힌 문제', '틀린 문제'], u.st, '전체')}</select></label></div>
    <fieldset><legend>난도</legend><div class="omr" role="radiogroup" aria-label="난도">${[0, 1, 2, 3, 4, 5].map((l) => `<button role="radio" aria-checked="${u.lv === l}" data-a="set" data-v="bank" data-k="lv" data-x="${l}" aria-label="${l ? lvText(l) : '모든 난도'}">${l || '모두'}</button>`).join('')}</div></fieldset>
    ${typesOf(m, '', '').includes(CROSS) ? `<button class="btn s sm" data-a="cross" aria-pressed="${u.type === CROSS}">${u.type === CROSS ? '모든 유형 보기' : '융합 문항만 모아 보기'}</button>` : ''}
    <p><b>${num(hit.length)}문항</b>이 있습니다.</p></section><div class="bank">${rows.map((i) => { const d = last.get(m.c_i[i]); return `<button data-a="one" data-i="${i}"><span class="st">${d === 1 ? '○' : d === 0 ? '／' : ''}</span><span><span class="pv" data-pv="${i}">${esc(m.type[m.c_t[i]])}</span>${tags(m.c_l[i], m.type[m.c_t[i]], m.unit[m.c_u[i]], i >= M[u.s].n)}<small>${esc(m.area[m.c_a[i]])}, ${m.c_p[i] / 2}점</small></span></button>`; }).join('')}</div>
    ${rows.length < hit.length ? '<div style="padding:16px 0"><button class="btn s w" data-a="more">20문항 더 보기</button></div>' : ''}`;
  rows.forEach((i) => question(u.s, state().grade, i).then((q) => { const e = run === bankRun && $(`[data-pv="${i}"]`); if (e) e.innerHTML = q.pas && u.s !== 'math' ? `<b>${rich(plain1(q.q))}</b> ${rich(plain1(q.pas))}` : rich(q.q); }).catch(() => {}));
}

// ── 복습 ─────────────────────────────
let CARDS = null;
export function review() {
  const P = me(), due = dueList(), all = Object.entries(P.rev), next = all.filter(([, r]) => r.due > dayKey()).sort((a, b) => a[1].due.localeCompare(b[1].due));
  const line = ([k, r]) => { const [s, id] = k.split('.'), m = ready() ? M[s] : null, i = m?.at.get(id) ?? -1, lv = i < 0 ? r.lv : m.c_l[i], ty = i < 0 ? r.y : m.type[m.c_t[i]], un = i < 0 ? r.u : m.unit[m.c_u[i]]; return `<li><div>${tags(lv, ty || '기록 없음', un || '기록 없음', m && i >= m.n)}<small>${dot(s)}${SUBJECTS[s].name}, ${r.w}${r.st ? `, 복습 ${r.st}번 맞힘` : ''}</small></div><small>${r.due > dayKey() ? `${Number(r.due.slice(5, 7))}월 ${Number(r.due.slice(8))}일` : '오늘'}</small></li>`; };
  view().innerHTML = `${head('복습')}<div class="two"><section class="sec"><h2>오늘 다시 풀 문제 ${due.length}개</h2><p style="margin:8px 0 14px">맞히면 1일, 3일, 7일 뒤에 다시 나오고, 세 번 모두 맞히면 상자에서 빠집니다.</p><button class="btn r w" data-a="review-go" ${due.length ? '' : 'disabled'}>${due.length ? `${Math.min(10, due.length)}문항 복습 시작` : '오늘 복습할 문제 없음'}</button>
    ${curSets().some((c) => c.k === 'r') ? `<div class="sec">${resumeList()}</div>` : ''}<ul class="list">${[...due, ...next].slice(0, 12).map(line).join('')}</ul>${all.length > 12 ? `<p class="note">모두 ${all.length}문항이 상자에 있습니다.</p>` : ''}${P.grad ? `<p class="note">지금까지 ${P.grad}문항을 끝까지 복습했습니다.</p>` : ''}</section>
    <section class="sec"><h2>개념 카드</h2><div style="display:grid;gap:12px"><div class="srch">${icon('search')}<label class="sr" for="cq">개념 검색</label><input type="search" id="cq" placeholder="단원이나 개념을 찾으세요" value="${esc(ui.card.q)}"></div>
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
const RMODE = [['deep', '리포트'], ['goal', '목표'], ['plan', '계획'], ['subj', '과목별']];
goal.link({ rep: () => deep(me(), ready() ? M : {}), due: () => dueList().length, repaint: () => repaint(), subject: (s) => { ui.rec.s = s; repaint(); }, recS: () => ui.rec.s, start: (id) => planGo(id), go: (m) => { ui.rec.mode = m; goTab('record'); } });
export function record() {
  const u = ui.rec, m = u.mode;
  view().innerHTML = `${head('기록', `<div class="seg four" role="radiogroup" aria-label="기록 종류">${RMODE.map(([v, t]) => `<button role="radio" aria-checked="${m === v}" data-a="rec-mode" data-x="${v}">${t}</button>`).join('')}</div>`)}${m === 'subj' ? subj() : m !== 'deep' ? `<div class="nar">${goal[m]()}</div>` : ready() ? goal.report(u.s) + settings() : '<p class="boot">문항 목록을 받는 중입니다.</p>'}`;
}
function subj() {
  const P = me(), u = ui.rec, r = summary(P.rec, u.s), goal = r.n && ready() ? (() => { const m = M[u.s]; let t = 0, k = 0; for (const x of P.rec) if (x[2] === u.s) { const i = m.at.get(x[1]); if (i != null) { t += m.c_s[i]; k++; } } return k ? t / k : 0; })() : 0;
  const bar = (name, a, b, txt) => `<li><span>${name}</span><span class="tr"><i style="width:${b ? Math.max(3, (a / b) * 100) : 0}%"></i></span><span>${txt ?? (b ? `${a} / ${b}` : '없음')}</span></li>`;
  return `<div class="seg" style="margin-top:14px" role="radiogroup" aria-label="과목">${KEYS.map((s) => `<button role="radio" aria-checked="${u.s === s}" data-a="set" data-v="rec" data-k="s" data-x="${s}">${SUBJECTS[s].name}</button>`).join('')}</div>
    ${r.n ? `<section class="sec"><p class="score">${Math.round(r.rate * 100)}<small>% 맞힘</small></p><dl class="stats" style="margin-top:14px"><div><dt>푼 문항</dt><dd>${num(r.n)}</dd></div><div><dt>평균 시간</dt><dd>${dur(r.sec)}</dd></div><div><dt>권장 시간</dt><dd>${goal ? dur(goal) : '없음'}</dd></div></dl></section>
    <div class="two"><section class="sec"><h2>난도별 정답</h2><ul class="bars">${[1, 2, 3, 4, 5].map((l) => bar(`${l} ${LEVELS[l].name}`, ...r.level[l])).join('')}</ul></section>
    <section class="sec"><h2>약한 단원</h2>${r.weak.length ? `<ul class="list">${r.weak.slice(0, 5).map(([n, v]) => `<li><div><strong>${esc(n)}</strong><small>${v[1]}문항 중 ${v[0]}문항 맞힘</small></div><button class="btn s sm" data-a="unit" data-s="${u.s}" data-u="${esc(n)}">5문항</button></li>`).join('')}</ul>` : '<p>정답률이 70%보다 낮은 단원이 없습니다. 단원마다 두 문항 넘게 풀어야 셉니다.</p>'}</section>
    <section class="sec"><h2>자주 빠지는 함정</h2>${r.traps.length ? `<ul class="bars">${r.traps.slice(0, 6).map(([t, c]) => bar(esc(t), c, r.traps[0][1], `${c}번`)).join('')}</ul>` : '<p>오답을 고른 적이 없습니다.</p>'}</section>
    ${irtList(u.s, state().grade, 4) ? `<section class="sec"><h2>실력 맞춤 테스트</h2>${irtList(u.s, state().grade, 4)}</section>` : ''}
    <section class="sec"><h2>추천 난도</h2><p>${lvDots(recLevel(responses(P.rec, u.s)))} 다음에는 <b>${lvText(recLevel(responses(P.rec, u.s)))}</b> 문제가 알맞습니다.${r.n < 5 ? ' 5문항을 풀 때까지는 2단계를 권합니다.' : ''}</p></section></div>` : `<section class="sec"><h2>아직 푼 ${SUBJECTS[u.s].name} 문제가 없습니다</h2><p style="margin:8px 0 14px">5문항만 풀어도 정답률과 추천 난도가 나옵니다.</p><button class="btn r" data-a="unit" data-s="${u.s}" data-u="">${SUBJECTS[u.s].name} 5문항 풀기</button></section>`}${settings()}`;
}
function settings() {
  const S = state();
  return `<section class="sec"><h2>설정과 보관</h2><ul class="list"><li><div><strong>화면 모양: ${skins.SKINS[skins.skin()].name}</strong><small>책장, 고리 카드, 형광펜, 마킹 등 아홉 가지 가운데 고릅니다. 기록은 그대로입니다</small></div><button class="btn s sm" data-a="sk-open">바꾸기</button></li><li><div><strong>지문 글씨</strong><small>${S.opt.big ? '크게 보고 있습니다' : '보통 크기입니다'}</small></div><button class="btn s sm" data-a="big">${S.opt.big ? '보통으로' : '크게'}</button></li>
    <li><div><strong>신고한 문항 ${S.reports.length}개</strong><small>복사해서 만든 사람에게 보내 주세요</small></div><button class="btn s sm" data-a="copy-rep" ${S.reports.length ? '' : 'disabled'}>복사</button></li>
    <li><div><strong>풀이 결과 나누기</strong><small>${!pool.P.can ? '이 앱의 참여자로 로그인해 열면 쓸 수 있습니다' : S.opt.share ? '켜져 있습니다. 실제 정답률을 내는 데 쓰입니다' : '꺼져 있습니다. 켜면 실제 정답률을 내는 데 쓰입니다'}</small></div><button class="btn s sm" data-a="share" ${pool.P.can ? '' : 'disabled'}>${S.opt.share ? '끄기' : '켜기'}</button></li>
    ${S.none.length ? `<li><div><strong>학년 미지정 기록 ${S.none.length}개</strong><small>학년을 알 수 없는 옛 기록이라 성적 계산에서 뺐습니다</small></div></li>` : ''}
    <li><div><strong>기록 초기화</strong><small>고${S.grade} 기록은 ${where}에 있습니다. 학년을 바꿔도 지워지지 않습니다</small></div><button class="btn s sm" data-a="wipe">초기화</button></li></ul>${honest()}</section>${sums()}`;
}
/** 앱 주인에게만 보이는 모은 결과 */
function sums() {
  const x = pool.P.sum; if (!pool.P.owner || !x) return '';
  const L = x.list, moved = L.filter((y) => y.lv !== y.lv0), bad = L.filter((y) => y.bad), one = (y) => `<li><div><strong>${dot(y.s)}고${y.g} ${SUBJECTS[y.s].name} ${y.id}</strong><small>${y.bad || `난도 ${y.lv0}에서 ${y.lv}로`}. ${y.n}명, 정답률 ${Math.round(y.p * 100)}%</small></div></li>`;
  return `<section class="sec"><h2>모은 풀이</h2><p class="note">앱 주인에게만 보입니다.</p>${x.people ? `<dl class="stats" style="margin:12px 0"><div><dt>보낸 사람</dt><dd>${num(x.people)}</dd></div><div><dt>모은 풀이</dt><dd>${num(x.n)}</dd></div><div><dt>정답률이 나온 문항</dt><dd>${num(L.length)}</dd></div></dl>` : ''}
    <p>${!x.people ? '아직 모은 풀이가 없습니다. 이 앱을 함께 쓰는 사람이 ‘풀이 결과 나누기’를 켜면 여기에 모입니다.' : !L.length ? `가장 많이 푼 문항이 ${x.max}명입니다. 한 문항을 ${SEE}명이 풀면 실제 정답률이 나오고, ${FIX}명이 풀면 난도를 고칩니다.` : `난도를 고친 문항은 ${num(moved.length)}개, 정답이나 문장을 다시 살펴볼 문항은 ${num(bad.length)}개입니다.`}</p>
    ${bad.length ? `<details class="what"><summary>살펴볼 문항</summary><ul class="list">${bad.slice(0, 40).map(one).join('')}</ul></details>` : ''}${L.length ? '<button class="btn s sm" data-a="pool-copy" style="margin-top:12px">계산 결과를 표로 복사</button>' : ''}</section>`;
}
/** 풀이 결과 나누기를 켜기 전에 무엇을 보내는지 알린다 */
async function share() {
  const S = state(), on = S.opt.share;
  if (!on) {
    const { v } = await ask('풀이 결과를 나눌까요?', '<p>여러 사람의 결과가 모이면 문항마다 실제 정답률을 적고, 어긋난 난도를 고칩니다.</p><p><b>보내는 것</b><br>문항 번호, 맞았는지, 걸린 시간. 문항마다 처음 푼 결과 하나만 보냅니다.</p><p><b>보내지 않는 것</b><br>이름, 학교, 성적, 지망 대학, 고른 답, 푼 날짜.</p><p>보낸 결과는 이 앱의 주인만 봅니다. 이름 대신 임의 번호로 한 사람씩 묶이고 마지막으로 보낸 시각이 남아서, 쓰는 사람이 적으면 누구인지 짐작할 수도 있습니다.</p><p>언제든 끌 수 있고, 끄면 보낸 결과를 지웁니다.</p>', [['go', '나누기'], ['no', '나누지 않기', 's']]);
    if (!v) return;
    S.opt.share = v === 'go' ? 1 : 0;
  } else S.opt.share = 0;
  save(); const ok = await pool.send();
  toast(S.opt.share ? (ok ? '고마워요. 이제부터 풀이 결과를 나눕니다.' : '켰어요. 지금은 연결되지 않아 다음에 열 때 보냅니다.') : !on ? '나누지 않기로 했어요. 설정에서 바꿀 수 있어요.' : ok ? '껐어요. 보낸 결과도 지웠어요.' : '껐어요. 보낸 결과는 다음에 연결될 때 지웁니다.'); repaint();
}

// ── 순위 ─────────────────────────────
export function rank() {
  const P = me(), wk = weekKey(), xp = P.xp[wk] || 0, L = league(wk, xp), my = L.findIndex((x) => x.me) + 1;
  const row = (s) => { const t = standing(responses(P.rec, s)), n = P.rec.filter((r) => r[2] === s).length; return `<li style="display:block;padding:14px 0"><div style="display:flex;justify-content:space-between;gap:12px;align-items:baseline"><strong>${dot(s)}${SUBJECTS[s].name}</strong><span>${t ? (t.lo === t.hi ? `예상 ${t.mid}등급` : `예상 ${t.lo}~${t.hi}등급`) : `${10 - n}문항 더 풀면 나옵니다`}</span></div>${t ? `<div class="nine" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => `<i class="${g === t.mid ? 'mid' : g >= t.lo && g <= t.hi ? 'in' : ''}">${g}</i>`).join('')}</div><small>가상 전국 등수 ${num(t.rank)}등 (45만 명 가운데 상위 ${t.top < 1 ? t.top.toFixed(1) : Math.round(t.top)}%)</small>` : ''}</li>`; };
  view().innerHTML = `${head('순위')}<p class="lead">등급과 등수는 내 풀이 기록으로 계산한 <b>시뮬레이션</b>입니다. 실제 응시자 자료가 아니며, 함께 나오는 상대도 모두 가상입니다.</p><div class="two"><section class="sec"><h2>예상 등급</h2><ul class="list">${KEYS.map(row).join('')}</ul></section>
    <div><section class="sec"><h2>이번 주 경험치 ${num(xp)}점, ${my}위</h2><p class="note" style="margin-bottom:8px">맞히면 난도 × 10점, 틀려도 2점입니다. 월요일마다 새로 시작합니다.</p><ol class="lg">${L.map((x, i) => `<li class="${x.me ? 'me' : ''}"><span>${i + 1}</span><span>${x.name}</span><span>${num(x.xp)}점</span></li>`).join('')}</ol></section>
    <section class="sec"><h2>5문항 대결</h2><p class="note">과목마다 한 문항씩 풉니다. 많이 맞힌 쪽, 같으면 빨리 푼 쪽이 이깁니다. 지금까지 ${P.duel.w}승 ${P.duel.l}패입니다.</p><ul class="list">${RIVALS.map((r) => `<li><div><strong>${r.name}</strong><small>${r.desc}</small></div><button class="btn sm" data-a="duel" data-r="${r.id}">대결</button></li>`).join('')}</ul></section></div></div>`;
}

// ── 누르기 ────────────────────────────
let goTab = () => {};
export const onTab = (f) => { goTab = f; };
export let repaint = () => {};
export const onRepaint = (f) => { repaint = f; };
const vals = { lv: Number, n: Number };
export const actions = {
  set: (d) => { const o = ui[d.v]; o[d.k] = (vals[d.k] || String)(d.x); if (d.k === 's') Object.assign(o, { area: '', unit: '', type: '' }); if (d.v === 'bank') o.page = 1; repaint(); },
  can: (d) => { ui.today.s = d.s; ui.today.area = ''; repaint(); },
  vend: () => vend(),
  quick: (d) => { if (!ready()) return toast('문항 목록을 받는 중이에요. 잠시 뒤에 다시 눌러 주세요.'); drill({ s: d.s, lv: 0, n: 5 }); },
  'rec-s': (d) => { ui.rec.s = d.s; ui.rec.mode = 'deep'; goTab('record'); },
  ...skins.actions(() => repaint()),
  mode: (d) => { ui.test.mode = d.x; repaint(); },
  'rec-mode': (d) => { ui.rec.mode = d.x; repaint(); },
  'rec-go': (d) => { ui.rec.mode = d.x; goTab('record'); },
  'pl-go': (d) => planGo(d.id),
  'pl-next': async () => { await quiz.leave(); const b = goal.nextBlock(); if (b) return planGo(b.id); toast('오늘 계획을 모두 끝냈어요.'); },
  diag: (d) => diag(d.s),
  'pk-g': (d) => { ui.pick.g = Number(d.x); repaint(); },
  'pk-s': (d) => { const u = ui.pick, k = u.s.indexOf(d.x); if (k < 0) u.s = KEYS.filter((s) => s === d.x || u.s.includes(s)); else if (u.s.length > 1) u.s = u.s.filter((s) => s !== d.x); else toast('과목은 하나 넘게 골라야 해요.'); repaint(); },
  'pk-kl': (d) => { const u = ui.pick; u.kl = !!d.x; if (u.kl && u.n > 20) u.n = 5; repaint(); },
  'kill-open': (d) => { Object.assign(ui.pick, { kl: true, g: 0, s: [d.s], n: 5 }); ui.test.mode = 'mini'; goTab('test'); },
  'pk-one': (d) => { ui.pick.one = d.x; repaint(); },
  'pk-u': (d) => pickList(d.s, 'u'),
  'pk-y': (d) => pickList(d.s, 'y'),
  'pk-lv': (d) => { const u = ui.pick, l = Number(d.x); u.lv = !l ? [] : u.lv.includes(l) ? u.lv.filter((x) => x !== l) : [...u.lv, l].sort(); repaint(); },
  'pk-from': (d) => { ui.pick.from = Number(d.x); repaint(); },
  'pk-n': (d) => { ui.pick[d.k] = Number(d.x); repaint(); },
  'pk-way': (d) => { ui.pick.way = d.x; repaint(); },
  'mini-go': miniGo,
  'prt-mini': miniPrint,
  'prt-mock': (d) => mockPrint(d.s),
  'irt-go': () => irtGo(),
  'irt-today': (d) => { ui.pick.one = d.s; ui.pick.g = 0; ui.test.mode = 'irt'; $('#tabs [data-x=test]').click(); },
  'irt-open': (d) => { ui.pick.one = d.s; ui.test.mode = 'irt'; repaint(); scrollTo(0, 0); },
  'irt-more': async (d) => { await quiz.leave(); Object.assign(ui.pick, { s: [ui.pick.one], lv: [Number(d.lv)], n: 10, kl: false }); ui.test.mode = 'mini'; await miniGo(); },
  unit: (d) => { const m = M[d.s], h = has(m), un = h.u.has(d.u), ty = !un && h.y.has(d.u); drill({ s: d.s, unit: un ? d.u : '', type: ty ? d.u : '', area: !un && !ty ? d.ar || areaFor(m, d.u) : '', title: ty ? `${SUBJECTS[d.s].name} ${d.u}` : '', lv: 0, n: 5 }); }, // 예전 기록에는 영어 유형 이름이 단원 자리에 있다
  mock: (d) => mock(d.s),
  one: (d) => begin('b', () => { const u = ui.bank, m = M[u.s], i = Number(d.i); quiz.start({ k: 'b', title: `${SUBJECTS[u.s].name} 문제은행`, items: [[u.s, m.c_i[i]]] }); }),
  cross: () => { const u = ui.bank; Object.assign(u, u.type === CROSS ? { type: '' } : { type: CROSS, kl: '', area: '', unit: '', lv: 0, st: '' }); u.page = 1; repaint(); },
  more: () => { ui.bank.page++; const y = scrollY; repaint(); scrollTo(0, y); },
  resume: (d) => quiz.resume(d.k),
  'review-go': () => reviewGo(),
  cs: (d) => { ui.card.s = d.x; ui.card.n = 24; $$('[data-a=cs]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.x === d.x)); drawCards(); },
  csaved: (d, b) => { ui.card.saved = !ui.card.saved; b.setAttribute('aria-pressed', ui.card.saved); drawCards(); },
  cmore: () => { ui.card.n += 40; drawCards(); },
  star: (d) => { const S = state(), k = S.saved.indexOf(d.id); if (k < 0) S.saved.push(d.id); else S.saved.splice(k, 1); save(); drawCards(); toast(k < 0 ? '카드를 저장했어요.' : '저장한 카드에서 뺐어요.'); },
  duel: (d) => mixSet(5, 'd', `${RIVALS.find((r) => r.id === d.r).name}와 대결`, { rival: d.r }),
  share: () => share(),
  'pool-copy': async () => { const t = pool.table(); try { await navigator.clipboard.writeText(t); toast('표를 복사했어요.'); } catch { ask('계산 결과', `<textarea rows="10" readonly>${esc(t)}</textarea><p class="note">글을 길게 눌러 복사하세요.</p>`); } },
  big: () => { state().opt.big = !state().opt.big; save(); applyOpt(); repaint(); },
  'copy-rep': async () => { const t = state().reports.map((r) => `고${r.g} ${SUBJECTS[r.s].name} ${r.u} ${r.y} [${r.s}${r.g}.${r.id}] ${r.why}${r.memo ? ` / ${r.memo}` : ''}`).join('\n'); try { await navigator.clipboard.writeText(t); toast('신고 목록을 복사했어요.'); } catch { ask('신고 목록', `<textarea rows="10" readonly>${esc(t)}</textarea><p class="note">글을 길게 눌러 복사하세요.</p>`); } },
  wipe: async () => { const g = state().grade, { v } = await ask(`고${g} 기록을 지울까요?`, `<p>고${g}의 풀이 기록 ${num(me().rec.length)}개, 복습 상자, 모의고사 성적, 경험치가 사라지고 되돌릴 수 없습니다. 다른 학년 기록과 저장한 카드, 목표 정보는 그대로 둡니다.</p>`, [['go', `고${g} 기록 지우기`, 'r'], ['', '그대로 두기', 's']]); if (v === 'go') { reset(g); pool.send(); toast(`고${g} 기록을 지웠어요.`); repaint(); } },
  grade: async () => { const { v } = await ask('학년 바꾸기', '<p>지금 학년의 기록과 풀던 세트는 그대로 보관합니다.</p>', [1, 2, 3].map((g) => [String(g), `고${g}`, g === state().grade ? '' : 's'])); if (v) actions['grade-set']({ g: v }); },
  'grade-set': async (d) => { const g = Number(d.g); if (g === state().grade) return; const had = curSets().length, first = !state().grade; state().grade = g; save(); if (first && !goal.any()) goal.openJoin(1); ui.pick.g = 0; ui.today.area = ui.bank.area = ui.bank.unit = ui.bank.type = ''; ui.bank.page = 1; repaint(); if (!first) toast(had ? `고${g}로 바꿨어요. 풀던 세트는 보관했어요.` : `고${g}로 바꿨어요.`); try { await loadMetas(); } catch { return toast('문항 목록을 받지 못했어요. 연결을 확인하고 다시 눌러 주세요.'); } if (!goal.joining()) repaint(); },
};
export function change(el) {
  const [v, k] = el.dataset.c.split('.'), o = ui[v];
  o[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Math.max(1, Math.min(Number(el.max), Math.round(Number(el.value)) || 10)) : el.value;
  if (k === 'area') { o.unit = ''; o.type = ''; }
  if (k === 'unit') o.type = '';
  if (k === 'kl') { o.area = ''; o.unit = ''; o.type = ''; }
  if (v === 'bank') o.page = 1;
  if (v !== 'today') repaint();
}
export const setCardQuery = (q) => { ui.card.q = q; ui.card.n = 24; drawCards(); };
export const setMode = (m) => { ui.test.mode = m; };
export const setRec = (m) => { if (RMODE.some(([k]) => k === m)) ui.rec.mode = m; };
/** 지난번에 뽑은 조건을 그대로 이어 쓴다 */
export function recall() {
  const o = state().opt.pick, u = ui.pick; if (!o) return;
  const S = KEYS.filter((s) => o.s?.includes?.(s)), int = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d);
  Object.assign(u, { s: S.length ? S : u.s, one: SUBJECTS[o.one] ? o.one : u.one, kl: !!o.kl, lv: (o.lv || []).filter((l) => l >= 1 && l <= 5), n: int(o.n, 1, 50, 10), irtN: int(o.irtN, 1, 40, 15), from: int(o.from, 0, 4, 1), way: o.way === 'all' ? 'all' : 'one', variant: !!o.variant });
  for (const s of KEYS) if (Array.isArray(o.sc?.[s]?.u) && Array.isArray(o.sc[s].y)) u.sc[s] = { u: [...o.sc[s].u], y: [...o.sc[s].y] };
}
export const applyOpt = () => { document.documentElement.style.setProperty('--q', state().opt.big ? '20px' : '17px'); skins.apply(); };
export function first() {
  view().innerHTML = `<section class="first hero"><div class="cans" aria-hidden="true">${KEYS.map(mark).join('')}</div><h1>수능자판기</h1><p>몇 학년 수능을 준비하나요? 나중에 언제든 바꿀 수 있고, 기록은 학년마다 따로 남습니다.</p><div class="g3">${[1, 2, 3].map((g) => `<button data-a="grade-set" data-g="${g}">고${g}</button>`).join('')}</div></section>`;
}
export { MOCK, xpFor };
