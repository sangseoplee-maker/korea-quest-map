// 시험지 인쇄 화면: 세트를 문제지·답안지 PDF로 만들어 저장하고, 종이로 푼 답을 옮겨 적어 채점한다.
// 만든 시험지는 학년 기록의 papers에 최근 10개까지 남아 언제든 다시 저장하거나 채점할 수 있다.
import { SUBJECTS, dayKey, PAPERS_MAX } from './core.js';
import { meta, question } from './data.js';
import { state, me, save } from './store.js';
import { esc, icon } from './render.js';
import { $, $$, ask, toast, dot } from './ui.js';
import { Player, stopAll } from './voice.js';
import * as quiz from './quiz.js';

const root = () => $('#prt');
let id = 0, mode = '', B = null, run = 0, pct = [0, ''], sa = [], L = null; // B: 지금 짜 둔 시험지 {id, tag, …build()}
/** 다른 기기의 기록이 합쳐지면 상태가 새로 만들어지므로 늘 번호로 찾아 쓴다 */
const paper = () => me().papers.find((x) => x.id === id);
function conf() {
  const c = (state().opt.prt ||= { size: 'a4', use: ['cover', 'paper', 'omr', 'key'], tag: false, two: true });
  if (c.two == null) { c.two = true; if (c.use.includes('paper')) c.use = ['cover', ...c.use]; } // 표지와 양면 맞춤이 없던 때에 고른 것
  return c;
}
/** 이 시험지에 넣을 수 있는 묶음. 표지는 모의고사에만 있다 */
const kindsOf = (p) => USE.filter(([k]) => k !== 'cover' || p.k === 'm');
const picked = (p) => kindsOf(p).map(([k]) => k).filter((k) => conf().use.includes(k));
export const live = () => !root().hidden;
let done = () => {};
export const onClose = (f) => { done = f; };

// ── 만들기와 목록 ───────────────────────────
/** set: {k:'m'|'p', title, name, g, items:[[과목, 문항]], pts?, short?, min?} */
export async function make(set) {
  const now = Date.now(), M = {};
  for (const [s, q] of set.items) { // 종이로 뽑은 문제도 본 문제로 적어 다음 세트에 겹치지 않게 한다
    const m = (M[s] ||= await meta(s, set.g)), i = m.at.get(q);
    if (i != null) (state().per[set.g].seen[s] ||= {})[m.fam[m.c_f[i]]] ||= now;
  }
  const P = me(); P.papers.push({ id: now, at: now, ans: {}, ...set });
  if (P.papers.length > PAPERS_MAX) P.papers.splice(0, P.papers.length - PAPERS_MAX);
  save(); return open(now);
}
const day = (t) => new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
const doneText = (p) => (!p.done ? '' : p.k === 'm' ? `${p.done.score}점${p.done.grade ? `, 예상 ${p.done.grade}등급` : ''}` : `${p.done.n}문항 중 ${p.done.ok}문항 맞힘`);
export function list() {
  const A = [...me().papers].reverse();
  return `<section class="sec"><h2>인쇄한 시험지</h2>${A.length ? `<ul class="list">${A.map((p) => { const n = Object.keys(p.ans).length; return `<li><div><strong>${p.s ? dot(p.s) : ''}${esc(p.title)}</strong><small>${day(p.id)}, ${p.items.length}문항, ${p.done ? doneText(p) : n ? `답 ${n}개 옮겨 적음` : '채점하지 않음'}</small></div><button class="btn sm" data-a="prt-open" data-id="${p.id}">열기</button></li>`; }).join('')}</ul>` : '<p>시험지를 PDF로 만들어 종이에 풀 수 있습니다. 다 푼 답은 여기에서 옮겨 적으면 채점합니다.</p>'}</section>`;
}

// ── 열고 닫기 ──────────────────────────────
export async function open(n) {
  id = Number(n); const p = paper(); if (!p) return toast('시험지를 찾지 못했어요.');
  mode = 'view'; L = null; root().hidden = false; $('#shell').inert = true; document.documentElement.style.overflow = 'hidden';
  draw(); $('.qbody', root()).focus({ preventScroll: true });
  await compose();
}
/** 단답형 문항에는 숫자 칸을 보인다 */
async function kinds(p) { const M = {}; sa = []; for (const [k, [s, q]] of p.items.entries()) { const m = (M[s] ||= await meta(s, p.g)); sa[k] = !!m.c_m[m.at.get(q)]; } }
export function close() {
  run++; hush(); root().hidden = true; root().innerHTML = ''; $('#shell').inert = false; document.documentElement.style.overflow = ''; mode = '';
  done();
}
async function compose() {
  const p = paper(), tag = !!conf().tag, my = ++run;
  if (B?.id === p.id && B.tag === tag) return pages();
  B = null; pct = [0, '시험지를 준비하는 중입니다.']; pages();
  try {
    const { build } = await import('./print.js');
    const out = await build(p, { tag, say: (v, t) => { if (my !== run) return; pct = [v, t]; bar(); } });
    if (my !== run) return;
    B = { id: p.id, tag, ...out }; pages();
  } catch (e) { console.error(e); if (my !== run) return; pct = [-1, '']; pages(); }
}

// ── 시험지 보기 ─────────────────────────────
const bar = () => { const e = $('#prt-v .prt-bar'); if (!e) return; $('i', e).style.transform = `scaleX(${pct[0]})`; $('#prt-v p').textContent = pct[1]; };
/** 미리보기와 단추. 아직 채점하지 않은 시험지의 정답표와 해설은 여기에서 보이지 않게 한다 */
function pages() {
  if (mode !== 'view') return;
  const v = $('#prt-v'), p = paper(), on = !!B, use = picked(p);
  for (const b of $$('[data-need]', root())) b.disabled = !on || (b.dataset.need === 'use' && !use.length);
  $$('[data-prt-n]', root()).forEach((e) => { const x = B?.parts.find((y) => y.id === e.dataset.prtN); e.textContent = !x ? '' : x.id === 'omr' ? `앞뒤 ${x.pages.length / 2}장` : `${x.pages.length}쪽`; });
  if (!on) {
    v.className = 'prt-v wait';
    v.innerHTML = pct[0] < 0 ? '<p>글꼴이나 문제 파일을 받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.</p><button class="btn sm" data-a="prt-retry">다시 만들기</button>' : `<div class="prt-bar" aria-hidden="true"><i></i></div><p role="status">${pct[1]}</p>`;
    return bar();
  }
  const show = B.parts.filter((x) => use.includes(x.id) && (p.done || (x.id !== 'key' && x.id !== 'exp'))), hid = use.some((x) => x === 'key' || x === 'exp') && !p.done;
  v.className = 'prt-v';
  v.innerHTML = `<div class="prt-s" tabindex="0" role="group" aria-label="미리보기, 옆으로 넘겨 보세요"></div><p class="note">${show.length ? '옆으로 넘겨 볼 수 있습니다.' : '아래에서 넣을 것을 골라 주세요.'}${hid ? ' 정답이 미리 보이지 않도록 정답표와 해설은 여기에 그리지 않습니다.' : ''}</p>`;
  const r = B.host.shadowRoot; $('.shelf', r)?.remove(); $('.wrap', r).hidden = true;
  const row = document.createElement('div'); row.className = 'shelf';
  show.forEach((x) => x.pages.forEach((g, i) => { const f = document.createElement('div'); f.className = x.id === 'omr' ? 'th o' : 'th'; f.setAttribute('role', 'img'); f.setAttribute('aria-label', x.id === 'omr' ? `${x.name} ${i % 2 ? '뒷면' : '앞면'}` : `${x.name} ${i + 1}쪽`); f.append(g); row.append(f); }));
  r.append(row); $('.prt-s', v).append(B.host);
}
const SIZE = [['a4', 'A4'], ['b4', 'B4'], ['a3', 'A3']], SAY = { a4: 'A4로 뽑으면 실제 시험지의 80% 크기입니다.', b4: 'B4가 실제 시험지 크기와 가장 비슷합니다.', a3: 'A3로 뽑으면 실제 시험지보다 조금 큽니다.' };
const USE = [['cover', '표지'], ['paper', '문제지'], ['omr', 'OMR 답안지'], ['key', '정답표'], ['exp', '해설']];
function draw() {
  const p = paper(), c = conf(), top = (t, sub, a) => `<header class="qtop"><button data-a="${a}" aria-label="${a === 'prt-close' ? '닫기' : '시험지로 돌아가기'}">${icon('back')}</button><div class="ttl"><span>${t}</span><small>${sub}</small></div></header>`;
  if (mode === 'mark') { root().innerHTML = `${top('답 옮겨 적기', '', 'prt-view')}<div class="qbody" tabindex="-1"><div class="qin">${sheet(p)}</div></div><div class="qfoot"><button class="btn s" data-a="prt-view">시험지로</button><button class="btn r" data-a="prt-grade">채점하기</button></div>`; return left(); }
  const eng = p.items.some(([s]) => s === 'eng');
  root().innerHTML = `${top(esc(p.title), `${p.items.length}문항`, 'prt-close')}<div class="qbody" tabindex="-1"><div class="qin">
    ${p.done ? `<div class="tip"><h2>${doneText(p)}</h2><p>채점을 마친 시험지입니다. 정답표와 해설까지 넣어 저장할 수 있습니다.</p></div>` : ''}
    <div id="prt-v" class="prt-v wait"></div>
    <fieldset><legend>PDF에 넣을 것</legend><div class="prt-u">${kindsOf(p).map(([k, t]) => `<label class="chk"><input type="checkbox" data-a-in="prt-use" value="${k}" ${c.use.includes(k) ? 'checked' : ''}><span>${t} <small data-prt-n="${k}"></small></span></label>`).join('')}</div></fieldset>
    <fieldset><legend>종이 크기</legend><div class="seg" role="radiogroup" aria-label="종이 크기">${SIZE.map(([k, t]) => `<button role="radio" aria-checked="${c.size === k}" data-a="prt-size" data-x="${k}">${t}</button>`).join('')}</div><p class="note" id="prt-z">${SAY[c.size]} 답안지는 늘 A4 가로입니다.</p></fieldset>
    <div><label class="chk"><input type="checkbox" data-a-in="prt-two" ${c.two ? 'checked' : ''}><span>양면 인쇄에 맞추기</span></label>
    <p class="note">표지·문제지·답안지가 저마다 새 종이의 앞면에서 시작하도록 필요한 자리에 빈 쪽을 넣습니다. 한 면씩 뽑을 때는 꺼 주세요.</p></div>
    <div><label class="chk"><input type="checkbox" data-a-in="prt-tag" ${c.tag ? 'checked' : ''}><span>문제마다 난도·유형·단원도 적기</span></label>
    <p class="note">정답표와 해설에는 고르지 않아도 문항마다 난도·유형·단원이 들어갑니다.</p></div>
    ${eng ? '<section id="prt-l"></section>' : ''}
    <div class="prt-how"><h3>종이로 푸는 차례</h3><ol><li>PDF로 저장한 뒤, 그 파일을 열어 인쇄합니다. 양면으로 뽑으면 실제 시험지처럼 넘겨 볼 수 있고, 답안지 뒷면에는 준수사항이 찍힙니다.</li><li>${p.min ? `${p.min}분을 재고 ` : ''}답안지에 답을 칠합니다.</li><li>‘답 옮겨 적기’를 누르고 칠한 답을 옮기면 점수와 해설이 나옵니다.</li></ol></div>
  </div></div><div class="qfoot">${p.done ? '' : '<button class="btn s" data-a="prt-mark">답 옮겨 적기</button>'}<button class="btn r" data-a="prt-save" data-need="use" disabled>PDF 저장</button></div>`;
  if (eng) listen();
}

// ── PDF 저장 ────────────────────────────────
let dl; // 아티팩트 안에서 파일을 건네는 길. 아직 모르면 undefined, 쓸 수 없으면 null
const asked = window.claude?.use ? window.claude.use('downloads').then((d) => (dl = d || null), () => (dl = null)) : Promise.resolve((dl = null));
export const fileName = (p, use, t = dayKey(new Date(p.id))) => `수능자판기_${p.title.replace(/[^가-힣A-Za-z0-9·]+/g, '_')}${use.length === 1 ? { cover: '_표지', paper: '_문제지', omr: '_답안지', key: '_정답표', exp: '_해설' }[use[0]] : ''}_${t}.pdf`;
async function store(b) {
  if (!B || b.disabled) return;
  const p = paper(), c = conf(), use = picked(p), name = fileName(p, use);
  b.disabled = true; b.textContent = '저장하는 중';
  try {
    const data = await B.file(c.size, use, c.two);
    if (dl === undefined) await Promise.race([asked, new Promise((r) => setTimeout(r, 4000))]);
    if (dl) { await dl.save({ filename: name, data }); toast('PDF를 저장했어요.'); } else if (window.self !== window.top || window.claude) await cannot();
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('PDF를 저장했어요.'); }
  } catch (e) {
    if (e?.code === 'declined') toast('저장을 취소했어요.');
    else if (e?.code === 'rate_limited') toast('너무 자주 저장했어요. 잠시 뒤에 다시 눌러 주세요.');
    else { console.error(e); await cannot(); }
  } finally { b.disabled = false; b.textContent = 'PDF 저장'; }
}
const cannot = () => ask('여기에서는 파일을 저장할 수 없어요', '<p>지금 보고 있는 화면이 파일 저장을 받아 주지 않습니다. 휴대폰의 크롬 같은 브라우저나 컴퓨터에서 이 앱을 열면 저장할 수 있습니다.</p><p>이 시험지는 ‘테스트’의 ‘모의고사’에 있는 ‘인쇄한 시험지’에 남아 있어서, 같은 계정으로 열면 거기에서 이어서 저장하면 됩니다.</p>');

// ── 답 옮겨 적기 ─────────────────────────────
function sheet(p) {
  let s0 = '';
  return `<p>답안지에 칠한 답을 그대로 눌러 주세요. 칠하지 않은 문항은 비워 두면 됩니다.</p><ol class="prt-a">${p.items.map(([s], n) => {
    const head = s !== s0 && new Set(p.items.map((x) => x[0])).size > 1 ? `<li class="h"><h3>${SUBJECTS[(s0 = s)].name}</h3></li>` : '', my = p.ans[n];
    return `${head}<li class="${(n + 1) % 5 ? '' : 'five'}"><b>${n + 1}</b>${sa[n] ? `<input type="text" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="0부터 999까지" aria-label="${n + 1}번 답" data-prt="${n}" value="${my ?? ''}">` : `<div class="omr" role="radiogroup" aria-label="${n + 1}번">${[0, 1, 2, 3, 4].map((i) => `<button role="radio" aria-checked="${my === i}" data-a="prt-ans" data-n="${n}" data-i="${i}">${i + 1}</button>`).join('')}</div>`}</li>`;
  }).join('')}</ol>`;
}
const left = () => { const p = paper(), n = Object.keys(p.ans).length, e = $('.ttl small', root()); if (e) e.textContent = `${n} / ${p.items.length}`; return p.items.length - n; };
export function input(el) {
  const n = el.dataset.prt, p = paper(); el.value = el.value.replace(/\D/g, '').slice(0, 3);
  if (el.value === '') delete p.ans[n]; else p.ans[n] = String(Number(el.value));
  p.at = Date.now(); left(); save();
}
async function grade() {
  const p = paper(), n = left();
  const { v } = await ask('이 답으로 채점할까요?', `<p>${n ? `아직 ${n}문항이 비어 있습니다. 빈칸은 틀린 것으로 채점합니다. ` : '모든 문항의 답을 옮겨 적었습니다. '}채점한 뒤에는 답을 고칠 수 없습니다.</p>`, [['go', '채점하기', 'r'], ['', '더 살펴보기', 's']]);
  if (v !== 'go') return;
  close();
  quiz.start({ k: 'w', paper: p.id, title: p.title, items: p.items.map((x) => [...x]), g: p.g, ans: { ...p.ans }, ...(p.k === 'm' ? { pts: [...p.pts], short: !!p.short } : {}) });
}

// ── 영어 듣기: 문항을 차례로 틀고, 사이에 답할 시간을 둔다 ─────────────
const GAP = 10;
async function listen() {
  const p = paper(), my = run, Q = [];
  try {
    for (const [n, [s, q]] of p.items.entries()) {
      if (s !== 'eng') continue;
      const m = await meta(s, p.g), i = m.at.get(q), x = i == null ? null : await question(s, p.g, i); if (!x?.scr) continue;
      const key = JSON.stringify(x.scr), last = Q[Q.length - 1];
      if (last?.key === key) { last.no[1] = n + 1; continue; } // 한 번 듣고 두 문제에 답하는 문항은 묶는다
      Q.push({ key, no: [n + 1, n + 1], scr: x.scr });
    }
  } catch { return; }
  const el = $('#prt-l'); if (!Q.length || !el || (mode !== 'view' && my === run)) return el?.remove();
  L = { Q, i: 0, P: null, gap: 0 }; ear();
}
const nm = (x) => (x.no[0] === x.no[1] ? `${x.no[0]}번` : `${x.no[0]}~${x.no[1]}번`);
function ear() {
  const el = $('#prt-l'); if (!el || !L) return;
  const on = L.P?.on || L.gap, x = L.Q[L.i], bad = L.P?.error;
  el.innerHTML = `<h3>듣기</h3><div class="player"><div class="top"><button class="pp" data-a="prt-play" aria-label="${on ? '멈추기' : '듣기 틀기'}">${icon(on ? 'pause' : 'play')}</button><strong>${nm(x)}${L.gap ? ' 답을 고르는 시간' : ''}</strong><time>${L.i + 1} / ${L.Q.length}</time></div><div class="ctl"><button class="t" data-a="prt-hop" data-d="-1" ${L.i ? '' : 'disabled'}>이전 문제</button><button class="t" data-a="prt-hop" data-d="1" ${L.i < L.Q.length - 1 ? '' : 'disabled'}>다음 문제</button></div><p>${bad ? '이 기기에서는 음성을 틀 수 없습니다. 해설의 듣기 대본을 읽고 풀어 주세요.' : `문제마다 ${GAP}초를 쉬고 다음 문제를 이어서 틉니다. 두 문제에 답하는 듣기는 두 번 들려줍니다.`}</p></div>`;
}
function hush() { if (L) { clearTimeout(L.gap); L.gap = 0; } stopAll(); }
function play(i) {
  hush(); L.i = i;
  const x = L.Q[i], one = x.scr.map(([who, t]) => ({ text: t.replace(/\\\$/g, '$'), who })), P = (L.P = new Player(x.no[0] === x.no[1] ? one : [...one, ...one], 'en', 1));
  P.cb = () => {
    if (!L || L.P !== P) return;
    if (P.plays && !L.gap && !P.on && !P.over) { P.over = 1; if (L.i < L.Q.length - 1) L.gap = setTimeout(() => { L.gap = 0; play(L.i + 1); }, GAP * 1000); }
    ear();
  };
  P.play();
}

export const actions = {
  'prt-open': (d) => open(d.id),
  'prt-close': close,
  'prt-retry': compose,
  'prt-view': () => { mode = 'view'; draw(); pages(); $('.qbody', root()).focus({ preventScroll: true }); },
  'prt-mark': async () => { hush(); await kinds(paper()); mode = 'mark'; draw(); $('.qbody', root()).focus({ preventScroll: true }); },
  'prt-size': (d) => { conf().size = d.x; save(); $$('[data-a=prt-size]', root()).forEach((b) => b.setAttribute('aria-checked', b.dataset.x === d.x)); $('#prt-z').textContent = `${SAY[d.x]} 답안지는 늘 A4 가로입니다.`; },
  'prt-save': (d, b) => store(b),
  'prt-ans': (d) => { const p = paper(), n = d.n, i = Number(d.i); if (p.ans[n] === i) delete p.ans[n]; else p.ans[n] = i; $$(`[data-a=prt-ans][data-n="${n}"]`, root()).forEach((b, k) => b.setAttribute('aria-checked', p.ans[n] === k)); p.at = Date.now(); left(); save(); },
  'prt-grade': grade,
  'prt-play': () => { if (L.gap) { clearTimeout(L.gap); L.gap = 0; L.i++; L.P = null; return ear(); } if (L.P?.on) L.P.pause(); else if (L.P && !L.P.over) L.P.play(); else play(L.i); },
  'prt-hop': (d) => { const on = L.P?.on || L.gap, i = L.i + Number(d.d); if (on) return play(i); hush(); L.i = i; L.P = null; ear(); },
};
export const inputs = {
  'prt-use': () => { const c = conf(), hid = c.use.includes('cover') && paper().k !== 'm' ? ['cover'] : []; c.use = [...hid, ...$$('[data-a-in=prt-use]:checked', root()).map((x) => x.value)]; save(); pages(); },
  'prt-two': (el) => { conf().two = el.checked; save(); },
  'prt-tag': (el) => { conf().tag = el.checked; save(); compose(); },
};
