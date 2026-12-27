// 인터페이스 아홉 가지를 고르는 화면과, 오늘·리포트·계획·목표 화면 위쪽의 큰 그림.
// 책장·트랙·플래너·다이얼은 여기에, 고리 카드·형광펜·불 켜진 교실·급식판·마킹은 skins2.js에 있다.
// 자료는 goal.js가 넘겨주고 여기서는 그리기와 손짓만 맡는다. 색과 글꼴은 css/skins.css와 css/skins2.css에 있다.
import { SUBJECTS, SUBJECT_KEYS as KEYS } from './core.js';
import { state, save } from './store.js';
import { esc, hm, icon } from './render.js';
import { $, $$, toast } from './ui.js';
import { clamp, sh, cc, WD, pressed, sayB, quickKeys, week0 } from './skinkit.js';
import { SKINS2, T2, actions2, picked2, ticked2, enter2, link2 } from './skins2.js';

let V = {}; // goal.js가 넘겨주는 것: turn(분), setDay(요일, 분), move(번호, 날짜) 그리고 skins2.js가 쓰는 것
export const link = (o) => { V = o; link2(o); };

export const SKINS = {
  shelf: {
    name: '책장', tag: '할 일을 책으로', fonts: 'Black+Han+Sans&family=Do+Hyeon&family=Gowun+Batang:wght@400;700',
    lead: '오늘 할 일이 책장에 책으로 꽂혀 있습니다. 한 권씩 꺼내 끝냅니다.',
    about: [
      ['today', '오늘', '할 일마다 책이 한 권입니다. 오래 걸리는 일일수록 책이 두껍습니다. 책등을 누르면 앞으로 나오고, 왜 이 단원인지와 걸리는 시간이 아래에 나옵니다. 끝낸 책은 돌려 꽂혀 종이 쪽이 보입니다.'],
      ['report', '리포트', '단원마다 책이 한 권이고, 책의 키가 정답률입니다. 약한 단원은 옆으로 기울어 있어 바로 눈에 띕니다. 책을 누르면 까닭과 풀 문제가 나옵니다.'],
      ['plan', '계획', '요일마다 책을 눕혀 쌓습니다. 많이 쌓인 날이 오래 공부하는 날입니다. 요일을 누르면 그날 할 일이 열립니다.'],
      ['goal', '목표', '교과서 이름표에 학교와 지망 학과가 적히고, 바로 아래에 목표에 닿을 가능성이 나옵니다.'],
      ['solve', '문제 풀기', '흰 종이에 책 본문 같은 글꼴로 문제가 나옵니다. 긴 국어 지문을 오래 읽을 때 편합니다.'],
    ],
    fit: '무엇부터 할지 자주 망설이거나, 하나씩 끝내는 맛이 필요한 사람', how: '책등을 눌러 꺼내고, 아래의 ‘시작’을 누릅니다.',
  },
  track: {
    name: '트랙', tag: '목표까지 달리기', fonts: 'Black+Han+Sans&family=Saira+Stencil+One',
    lead: '다섯 과목이 다섯 레인을 달립니다. 목표까지 남은 거리가 늘 보입니다.',
    about: [
      ['today', '오늘', '번호표의 숫자는 지금 점수(백분위, 영어는 원점수)이고 결승선은 목표 등급입니다. 결승선 옆에 남은 점수가 적힙니다. 아래 막대는 오늘 달릴 구간이라, 누르면 어떤 문제인지 나옵니다.'],
      ['report', '리포트', '단원마다 허들이 하나입니다. 잘하는 단원은 서 있고 약한 단원은 넘어져 있습니다. 허들을 누르면 까닭과 다시 세울 문제가 나옵니다.'],
      ['plan', '계획', '한 주가 트랙 한 바퀴입니다. 할 일을 끝낼 때마다 노란 선이 길어집니다. 요일을 누르면 그날 할 일이 열립니다.'],
      ['goal', '목표', '레인 위에 지금 자리, 수능 때 예상 구간, 결승선을 함께 그려 얼마나 남았는지 보여 줍니다.'],
      ['solve', '문제 풀기', '한 문제를 풀 때마다 위쪽 레인의 번호표가 앞으로 갑니다. 지금 몇 번째인지 숫자를 읽지 않아도 압니다.'],
    ],
    fit: '점수와 목표의 차이를 보면 힘이 나는 사람', how: '레인을 누르면 그 과목의 리포트가, 구간을 누르면 할 일이 나옵니다.',
  },
  planner: {
    name: '플래너', tag: '종이 플래너처럼', fonts: 'Nanum+Pen+Script',
    lead: '종이 스터디 플래너를 옮겼습니다. 색은 형광펜과 빨간 펜뿐이라 화면이 가장 조용합니다.',
    about: [
      ['today', '오늘', '왼쪽에는 할 일과 확인 칸, 오른쪽에는 10분씩 나눈 시간표가 있습니다. 문제를 푼 시간은 저절로 형광펜으로 칠해집니다. 책으로 공부했다면 확인 칸을 누르세요. 그 시간만큼 칠해집니다.'],
      ['report', '리포트', '단원과 난도를 표로 나누고, 맞힌 비율만큼 색을 진하게 칠합니다. 가장 급한 칸에는 빨간 동그라미를 칩니다.'],
      ['plan', '계획', '한 주를 일곱 칸으로 펼칩니다. 할 일을 옆 칸으로 끌면 다른 날로 옮겨집니다.'],
      ['goal', '목표', '눈금 위에 지금 자리는 검은 칸으로, 예상 구간은 형광펜으로, 목표는 빨간 선으로 표시합니다.'],
      ['solve', '문제 풀기', '흰 종이에 문제만 있습니다. 채점하면 정답 번호에 빨간 펜으로 동그라미를 칩니다.'],
    ],
    fit: '종이 플래너를 써 봤거나, 시간을 어디에 썼는지 돌아보는 사람', how: '왼쪽 칸을 눌러 확인 표시를 하고, 할 일 이름을 누르면 아래에 ‘시작’이 나옵니다.',
  },
  dial: {
    name: '다이얼', tag: '손잡이와 버튼', fonts: 'Orbit',
    lead: '작은 기계를 다루듯 손잡이를 돌리고 버튼을 누릅니다. 바꾸면 숫자가 바로 따라 바뀝니다.',
    about: [
      ['today', '오늘', '화면 창에 목표에 닿을 가능성이 뜹니다. 손잡이를 돌려 하루 공부 시간을 늘리면 그 자리에서 다시 셈합니다. 할 일은 버튼마다 하나이고, 고른 일에 주황 불이 켜집니다.'],
      ['report', '리포트', '화면 창에 단원마다 막대가 하나씩 섭니다. 막대를 누르면 단원 이름과 까닭이 나오고, 약한 단원은 막대 아래에 표시가 붙습니다.'],
      ['plan', '계획', '요일마다 위아래로 미는 조절기가 있습니다. 밀어서 그날 공부 시간을 바꾸고 계획을 다시 짭니다.'],
      ['goal', '목표', '화면 창에 가능성을 큰 숫자로 띄우고, 눈금 위에 지금 자리와 목표를 표시합니다.'],
      ['solve', '문제 풀기', '보기가 눌리는 버튼 모양입니다. 고른 번호에 주황 불이 켜집니다.'],
    ],
    fit: '이것저것 바꿔 보며 정하는 사람, 글보다 숫자가 편한 사람', how: '손잡이는 둥글게 끌고, 조절기는 위아래로 밉니다. 키보드 화살표로도 됩니다.',
  },
  ...SKINS2,
};
const NAMES = Object.keys(SKINS), ro = (k) => SKINS[k].ro || (k === 'shelf' || k === 'track' ? '으로' : '로');

// ── 적용과 고르기 ─────────────────────────
const P = { open: false, x: '', v: 'today' }; // 고르는 화면의 상태. x: 눌러 본 인터페이스
export const skin = () => (SKINS[state().opt.skin] ? state().opt.skin : 'shelf');
const loaded = new Set();
function fonts(k) { if (loaded.has(k) || !SKINS[k].fonts) return; loaded.add(k); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${SKINS[k].fonts}&display=swap`; document.head.append(l); }
export function apply(k = (P.open && P.x) || skin()) { document.documentElement.dataset.skin = k; fonts(k); }
export const picking = () => P.open || !SKINS[state().opt.skin];
export const reopen = () => { P.open = true; P.x = skin(); P.v = 'today'; };

export function picker() {
  const k = (P.x ||= skin()), S = SKINS[k], back = !!SKINS[state().opt.skin];
  apply(k); NAMES.forEach(fonts);
  $('#view').innerHTML = `<section class="skins"><header class="hero"><h1>${back ? '화면 모양 바꾸기' : '어떤 모습으로 공부할까요?'}</h1><p>인터페이스가 아홉 가지 있습니다. 문제와 기록, 기능은 모두 같고 보이는 모습과 누르는 방법만 다릅니다. ${back ? '바꿔도 기록은 그대로입니다.' : '나중에 언제든 바꿀 수 있습니다.'}</p>
    <div class="skg" role="radiogroup" aria-label="인터페이스">${NAMES.map((n) => `<button role="radio" aria-checked="${n === k}" data-a="sk" data-x="${n}"><span class="pv" data-k="${n}" data-w="today" inert aria-hidden="true"></span><b>${SKINS[n].name}</b><small>${SKINS[n].tag}</small></button>`).join('')}</div></header>
    <article class="skd"><div class="skp"><h2>${S.name}</h2><p>${S.lead}</p><div class="seg" role="radiogroup" aria-label="미리 볼 화면">${S.about.map(([v, t]) => `<button role="radio" aria-checked="${v === P.v}" data-a="sk-v" data-x="${v}">${t}</button>`).join('')}</div><div class="pvb"><span class="pv big" data-k="${k}" data-w="${P.v}" role="img" aria-label="${S.name}의 ${S.about.find(([v]) => v === P.v)[1]} 화면 미리보기"></span></div><p class="note">미리보기의 성적과 단원은 보기로 넣은 것입니다.</p></div>
    <div class="skx"><dl>${S.about.map(([v, t, d]) => `<div class="${v === P.v ? 'on' : ''}" data-v="${v}"><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl><dl class="fit"><div><dt>이런 사람에게 맞습니다</dt><dd>${S.fit}</dd></div><div><dt>누르는 방법</dt><dd>${S.how}</dd></div></dl></div></article>
    <footer class="skf"><button class="btn r" data-a="sk-ok">${back ? `${S.name}${ro(k)} 바꾸기` : `${S.name}${ro(k)} 시작하기`}</button>${back ? '<button class="btn s" data-a="sk-no">그만두기</button>' : ''}</footer></section>`;
  mount();
}
/** 미리보기는 고른 인터페이스의 규칙이 새어 들어가지 않게 따로 떼어(shadow DOM) 그린다 */
function mount() {
  for (const h of $$('.pv')) {
    const r = h.shadowRoot || h.attachShadow({ mode: 'open' }), k = h.dataset.k, w = h.dataset.w, big = h.classList.contains('big');
    r.innerHTML = `<link rel="stylesheet" href="css/app.css"><link rel="stylesheet" href="css/skins.css"><link rel="stylesheet" href="css/skins2.css"><div class="pvw" data-skin="${k}" inert>${PV[w](k)}${w === 'solve' ? '' : bar(w)}</div>`;
    const box = $('.pvw', r), L = $$('link', r); let left = L.length;
    box.style.visibility = 'hidden'; box.style.setProperty('--k', h.clientWidth / 390); box.style.height = `${(h.clientHeight / h.clientWidth) * 390}px`;
    L.forEach((l) => l.addEventListener('load', () => { if (!--left) box.style.visibility = ''; }));
    if (big) h.dataset.on = 1;
  }
}
addEventListener('resize', () => $$('.pv').forEach((h) => { const b = h.shadowRoot && $('.pvw', h.shadowRoot); if (b) { b.style.setProperty('--k', h.clientWidth / 390); b.style.height = `${(h.clientHeight / h.clientWidth) * 390}px`; } }));

/** repaint: 화면을 다시 그리는 함수 */
export const actions = (repaint) => ({
  'sk-open': () => { reopen(); repaint(); scrollTo(0, 0); $('#view').focus({ preventScroll: true }); },
  sk: (d) => { P.x = d.x; const y = scrollY; repaint(); scrollTo(0, y); },
  'sk-v': (d) => { P.v = d.x; const h = $('.pv.big'); h.dataset.w = d.x; h.setAttribute('aria-label', `${SKINS[P.x].name}의 ${SKINS[P.x].about.find(([v]) => v === d.x)[1]} 화면 미리보기`); $$('[data-a=sk-v]').forEach((b) => b.setAttribute('aria-checked', b.dataset.x === d.x)); $$('.skx [data-v]').forEach((e) => e.classList.toggle('on', e.dataset.v === d.x)); mount(); },
  'sk-ok': () => { const had = SKINS[state().opt.skin], k = P.x || skin(); state().opt.skin = k; P.open = false; P.x = ''; save(); apply(); repaint(); scrollTo(0, 0); if (had) toast(had === SKINS[k] ? `${SKINS[k].name} 그대로 씁니다.` : `${SKINS[k].name}${ro(k)} 바꿨어요.`); },
  'sk-no': () => { P.open = false; P.x = ''; apply(); repaint(); scrollTo(0, 0); },
  ...actions2,
});

// ── 오늘 ─────────────────────────────
/**
 * m: { date:{m,d,wd}, left: 수능까지 남은 날, blocks:[{id,s,t,min,done}], sel, by:{과목:{val,wantVal,want}}, odds, name, min, doneMin, study:[{s,a,b}], week:[과목…], quick:{과목: 오늘 푼 수}, top, todo }
 * top은 남은 날과 가능성 줄, todo는 고른 할 일 상자(둘 다 goal.js가 만든 글)
 */
let opened = false;
export const today = (m) => { if (!opened) { opened = true; queueMicrotask(enter2); } return T[skin()].today(m); };
/** 할 일을 골랐을 때 큰 그림을 맞춘다 */
export const picked = (m) => picked2(m);
const len = (t) => [...t].reduce((a, c) => a + (c === ' ' ? 0.35 : 1), 0);
/** 책 한 권. h: 높이(px), room: 제목이 들어갈 길이 */
const book = (attr, s, t, foot, h, cls, i, label, style = '') => `<button class="bk ${cls}" ${attr} style="${cc(s)};--h:${h}px;--fs:${clamp((h - 84) / len(t), 14, 23).toFixed(1)}px;--n:${i};${style}" aria-label="${esc(label)}"><small>${sh(s)}</small><b class="f${i % 3}">${esc(t)}</b><em>${foot}</em></button>`;

const T = {
  shelf: {
    today(m) {
      const H = [1, 0.9, 0.96, 0.84, 0.93, 0.88, 0.98, 0.86], L = m.blocks, left = L.filter((b) => !b.done).length;
      const books = L.length ? L.map((b, i) => book(pressed(m, b), b.s, b.t, b.done ? icon('check') : `${b.min}분`, Math.round(300 * H[i % 8]), b.done ? 'end' : '', i, sayB(b), `flex-grow:${b.min}`)).join('')
        : quickKeys(m, (s, i, n) => book(`data-a="quick" data-s="${s}"`, s, '다섯 문항', n ? `${n}개` : '시작', Math.round(286 * H[i]), '', i, `${SUBJECTS[s].name} 5문항 바로 풀기`, 'flex-grow:1'));
      return `${m.top}<h1>${L.length ? (left ? `오늘 읽을 책이 ${left}권 남았어요` : '오늘 책을 모두 읽었어요') : '한 권 골라 다섯 문항만 풀어요'}</h1><div class="bks" role="group" aria-label="${L.length ? '오늘 할 일' : '과목마다 5문항'}">${L.length ? books : books.join('')}</div><div class="board">${m.week.length ? `<span>이번 주에 끝낸 책 ${m.week.length}권</span><i>${m.week.slice(-24).map((s) => `<u style="${cc(s)}"></u>`).join('')}</i>` : ''}</div>${m.todo}`;
    },
    report: (r) => `<div class="bks rep" role="group" aria-label="단원마다 정답률">${r.U.map((u, i) => book(`data-a="uh" data-u="${esc(u.k)}" aria-pressed="${u.k === r.sel}"`, r.s, u.k, `${Math.round(u.rate * 100)}%`, Math.round(150 + u.rate * 150), u.weak ? 'lean' : '', i, `${u.k}, ${u.n}문항 중 ${u.ok}문항 맞힘${u.weak ? ', 약한 단원' : ''}`)).join('')}</div><div class="board"></div>`,
    week: week0,
    goal: (g) => `<div class="plate"><p><span>학교</span><b>${esc(g.school) || '비어 있음'}</b></p><p><span>지망</span><b>${esc(`${g.univ} ${g.major}`.trim()) || '비어 있음'}</b></p></div>`,
  },
  track: {
    today(m) {
      const L = m.blocks, lane = (s) => {
        const o = m.by[s], gap = o ? (o.want ? Math.max(0, o.wantVal - o.val) : null) : null, x = !o ? 0 : clamp(1 - (o.want ? gap : 100 - o.val) / 40, 0, 1), end = !o ? '기록 없음' : gap == null ? '목표 없음' : gap ? `${gap}점` : '도착';
        return `<button class="lane" data-a="rec-s" data-s="${s}" style="--x:${x.toFixed(3)}" aria-label="${SUBJECTS[s].name}, ${o ? `지금 ${o.val}, ${gap == null ? '목표 등급 없음' : gap ? `목표까지 ${gap}점` : '목표에 닿음'}` : '아직 기록 없음'}. 리포트 보기"><span class="nm">${sh(s)}</span><span class="run"><i class="bib">${o ? o.val : '?'}</i></span><span class="fin">${end}</span></button>`;
      };
      return `${m.top}<h1>${L.length ? (m.doneMin >= m.min ? '오늘 구간을 다 달렸어요' : `오늘 ${hm(m.min - m.doneMin)}만 달리면 돼요`) : '다섯 과목이 출발선에 섰어요'}</h1><div class="lanes">${KEYS.map(lane).join('')}</div>${L.length ? `<div class="segs" role="group" aria-label="오늘 달릴 구간">${L.map((b) => `<button class="sgm ${b.done ? 'end' : ''}" ${pressed(m, b)} style="flex-grow:${b.min}" aria-label="${esc(sayB(b))}"><b>${sh(b.s)}</b><small>${b.min}</small></button>`).join('')}</div>` : `<div class="segs" role="group" aria-label="과목마다 5문항">${quickKeys(m, (s) => `<button class="sgm" data-a="quick" data-s="${s}" style="flex-grow:1" aria-label="${SUBJECTS[s].name} 5문항 바로 풀기"><b>${sh(s)}</b><small>5문항</small></button>`).join('')}</div>`}${m.todo}`;
    },
    report: (r) => `<ul class="hurs">${r.U.map((u) => `<li><button class="hur ${u.weak ? 'down' : ''}" data-a="uh" data-u="${esc(u.k)}" aria-pressed="${u.k === r.sel}" aria-label="${esc(u.k)}, ${u.n}문항 중 ${u.ok}문항 맞힘${u.weak ? ', 약한 단원' : ''}"><span class="nm">${esc(u.k)}</span><svg viewBox="0 0 74 46" aria-hidden="true"><path class="leg" d="M10 14v29M64 14v29M3 43h14M57 43h14"/><rect x="4" y="6" width="66" height="13"/><path class="tip" d="M4 6h9v13H4zM61 6h9v13h-9z"/></svg><b>${Math.round(u.rate * 100)}</b></button></li>`).join('')}</ul>`,
    week(w) {
      const all = w.days.reduce((a, d) => a + d.min, 0), ok = w.days.reduce((a, d) => a + d.blocks.reduce((x, b) => x + (b.done ? b.min : 0), 0), 0), D = w.days.find((d) => d.d === w.sel) || w.days[0], path = 'M104 185H254A75 75 0 0 0 254 35H104A75 75 0 0 0 104 185Z';
      return `<div class="lap"><svg viewBox="0 0 358 220" aria-hidden="true"><path class="tr" d="${path}"/><path class="ln" d="${path}"/><path class="go2" d="${path}" pathLength="100" style="stroke-dasharray:${all ? ((ok / all) * 100).toFixed(1) : 0} 200"/><path class="fin" d="M104 164v42"/></svg><p><b>${WD[D.wd]}요일</b><span>${D.min ? hm(D.min) : '쉬는 날'}</span></p><div role="radiogroup" aria-label="요일">${w.days.map((d, i) => { const [x, y] = oval((i + 0.5) / 7), o = d.blocks.filter((b) => b.done).length; return `<button role="radio" aria-checked="${d.d === w.sel}" data-a="pl-day" data-x="${d.d}" class="${d.today ? 'td' : ''} ${d.blocks.length && o === d.blocks.length ? 'end' : ''}" style="left:${(x / 3.58).toFixed(2)}%;top:${(y / 2.2).toFixed(2)}%" aria-label="${d.say}">${WD[d.wd]}</button>`; }).join('')}</div></div>`;
    },
    goal: () => '',
  },
  planner: {
    today(m) {
      const L = m.blocks, { m: mo, d, wd } = m.date;
      return `${m.top}<header class="phead"><h1>${mo}월 ${d}일 ${WD[wd]}요일</h1><p class="hand">${esc(m.memo)}</p></header><div class="pday"><ul class="pts">${L.length ? L.map((b) => `<li style="${cc(b.s)}" class="${b.done ? 'end' : ''}"><button class="ckb" data-a="pl-done" data-id="${b.id}" aria-pressed="${b.done}" aria-label="${esc(`${sh(b.s)} ${b.t}`)} 끝냄으로 표시"><i></i></button><button class="pt1" ${pressed(m, b)}><b>${sh(b.s)}</b><span>${esc(b.t)}</span><small>${b.min}분</small></button></li>`).join('') : quickKeys(m, (s, i, n) => `<li style="${cc(s)}"><button class="pt1 q" data-a="quick" data-s="${s}"><b>${sh(s)}</b><span>5문항 풀기</span><small>${n ? `오늘 ${n}문항` : ''}</small></button></li>`).join('')}</ul>${ten(m)}</div>${m.todo}`;
    },
    report(r) {
      const worst = r.U.flatMap((u) => u.lv.map(([ok, n], i) => ({ u: u.k, i, n, v: n ? ok / n : 1 }))).filter((c) => c.n >= 2 && c.v < 0.6 && r.U.find((u) => u.k === c.u).weak).sort((a, b) => a.v - b.v || b.n - a.n)[0];
      return `<table class="heat" style="${cc(r.s)}"><thead><tr><th scope="col">단원과 난도</th>${[1, 2, 3, 4, 5].map((l) => `<th scope="col">${l}</th>`).join('')}</tr></thead><tbody>${r.U.map((u) => `<tr><th scope="row"><button data-a="uh" data-u="${esc(u.k)}" aria-pressed="${u.k === r.sel}">${esc(u.k)}</button></th>${u.lv.map(([ok, n], i) => `<td>${n ? `<i style="--v:${Math.round((ok / n) * 88 + 12)}%">${Math.round((ok / n) * 100)}</i>` : '<i class="no"><span class="sr">안 풂</span></i>'}${worst && worst.u === u.k && worst.i === i ? '<svg class="pen" viewBox="0 0 60 46" preserveAspectRatio="none" aria-hidden="true"><path d="M32 3C14 1 3 10 4 23s14 20 28 19 25-8 24-20S42 2 22 6"/></svg>' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    },
    week(w) {
      const top = Math.max(120, ...w.days.map((d) => d.min));
      return `<div class="wkp" role="group" aria-label="7일 계획. 할 일을 옆으로 끌면 다른 날로 옮겨집니다">${w.days.map((d) => `<div class="col ${d.past ? 'past' : ''} ${d.d === w.sel ? 'on' : ''}" data-col="${d.d}"><button data-a="pl-day" data-x="${d.d}" aria-pressed="${d.d === w.sel}" class="${d.today ? 'td' : ''}" aria-label="${d.say}"><b>${WD[d.wd]}</b><small>${d.num}</small></button>${d.blocks.map((b) => `<button class="blk ${b.done ? 'on' : ''}" data-a="pl-edit" data-id="${b.id}" data-blk="${b.id}" data-seg="${b.id}" style="${cc(b.s)};height:${Math.max(44, Math.round((b.min / top) * 300))}px" aria-label="${WD[d.wd]}요일 ${esc(sayB(b))}. 누르면 고치기, 좌우 화살표로 옮기기"><b>${sh(b.s)}</b><small>${b.min}</small></button>`).join('')}</div>`).join('')}</div>`;
    },
    goal: () => '',
  },
  dial: {
    today(m) {
      const L = m.blocks, a = m.odds;
      const lcd = a ? `<p class="big" data-odds>${span(a)}</p>${scale(a)}<p>${esc(m.name)} ${Math.round(a.cut * 10) / 10}에 닿을 가능성</p>` : `<p class="big">${L.length ? hm(m.min - m.doneMin) : '5문항'}</p><p>${L.length ? '오늘 남은 공부' : '과목 버튼을 누르면 바로 시작합니다'}</p>`;
      const knob = a ? `<div class="kn"><div class="knob" role="slider" tabindex="0" data-v="0" aria-label="하루 공부 시간을 더하기" aria-valuemin="0" aria-valuemax="180" aria-valuenow="0" aria-valuetext="지금 그대로" style="--a:-135deg"><i></i></div><div><p>하루 공부 시간</p><output>지금 그대로</output><button class="btn sm" data-a="gl-more" hidden>계획에 넣기</button><small>손잡이를 돌려 보세요</small></div></div>` : '';
      return `<h1 class="sr">오늘</h1><div class="lcd">${m.top}${lcd}</div>${knob}<div class="keys" role="group" aria-label="${L.length ? '오늘 할 일' : '과목마다 5문항'}">${L.length ? L.map((b) => `<button class="key ${b.done ? 'end' : ''}" ${pressed(m, b)} style="${cc(b.s)}" aria-label="${esc(sayB(b))}"><i></i><b>${sh(b.s)}</b><span>${esc(b.t)}</span><small>${b.done ? '끝냄' : `${b.min}분`}</small></button>`).join('') : quickKeys(m, (s, i, n) => `<button class="key" data-a="quick" data-s="${s}" style="${cc(s)}" aria-label="${SUBJECTS[s].name} 5문항 바로 풀기"><i></i><b>${sh(s)}</b><span>5문항</span><small>${n ? `오늘 ${n}개` : '시작'}</small></button>`).join('')}</div>${m.todo}`;
    },
    report: (r) => `<div class="lcd ub"><p class="lh"><span>${sh(r.s)} 단원별 정답률</span><b data-un>${esc(r.sel || '')}</b></p><div class="ubs" role="group" aria-label="단원마다 정답률">${r.U.map((u) => `<button data-a="uh" data-u="${esc(u.k)}" aria-pressed="${u.k === r.sel}" class="${u.weak ? 'weak' : ''}" aria-label="${esc(u.k)}, ${u.n}문항 중 ${u.ok}문항 맞힘${u.weak ? ', 약한 단원' : ''}"><span><i style="height:${Math.max(4, u.rate * 100)}%"></i></span><b>${Math.round(u.rate * 100)}</b></button>`).join('')}</div></div>`,
    week: (w) => `<div class="fads">${w.days.map((d) => `<div class="fc ${d.d === w.sel ? 'on' : ''}"><div class="fad" role="slider" tabindex="0" data-wd="${d.wd}" data-v="${d.set}" aria-orientation="vertical" aria-label="${WD[d.wd]}요일 공부 시간" aria-valuemin="0" aria-valuemax="480" aria-valuenow="${d.set}" aria-valuetext="${d.set ? hm(d.set) : '쉼'}" style="--v:${d.set / 480}"><i></i></div><output>${short(d.set)}</output><button data-a="pl-day" data-x="${d.d}" aria-pressed="${d.d === w.sel}" class="${d.today ? 'td' : ''}" aria-label="${d.say}"><b>${WD[d.wd]}</b><span class="lamps">${d.blocks.map((b) => `<i data-seg="${b.id}" class="${b.done ? 'on' : ''}"></i>`).join('')}</span></button></div>`).join('')}</div><button class="btn r w" data-a="pl-make" data-fsave hidden>이 시간으로 계획 다시 짜기</button>`,
    goal: () => '',
  },
  ...T2,
};
const short = (m) => (m ? `${m % 60 ? (m / 60).toFixed(1) : m / 60}` : '쉼');
const span = (a) => `${a.lo === a.hi ? a.lo : `${a.lo}~${a.hi}`}<small>%</small>`;
const scale = (a) => `<div class="tick" aria-hidden="true"><i style="left:${a.lo}%;width:${Math.max(3, a.hi - a.lo)}%"></i></div>`;
/** 트랙 한 바퀴(둘레를 1로 본 자리). 아래 직선의 왼쪽 끝에서 출발해 반시계로 돈다 */
function oval(t) {
  const L = 150, r = 75, C = Math.PI * r; let d = t * 2 * (L + C);
  if (d < L) return [104 + d, 185]; d -= L;
  if (d < C) return [254 + Math.sin(d / r) * r, 110 + Math.cos(d / r) * r]; d -= C;
  if (d < L) return [254 - d, 35]; d -= L;
  return [104 - Math.sin(d / r) * r, 110 - Math.cos(d / r) * r];
}
/** 10분씩 나눈 시간표. study: 하루 가운데 공부한 구간(분) */
function ten(m) {
  const S = m.study, h0 = Math.min(6, ...S.map((x) => Math.floor(x.a / 60))), n = 24 - h0, sum = Math.round(S.reduce((a, x) => a + x.b - x.a, 0));
  const cut = S.flatMap((x) => { const out = []; for (let h = Math.floor(x.a / 60); h * 60 < x.b; h++) out.push([x.s, h, Math.max(x.a, h * 60) - h * 60, Math.min(x.b, h * 60 + 60) - h * 60]); return out; });
  return `<div class="ten" role="img" aria-label="오늘 공부한 시간 ${sum ? hm(sum) : '아직 없음'}"><p>${sum ? hm(sum) : '0분'}</p><div class="tg" style="--rows:${n}">${Array.from({ length: n }, (_, i) => `<span>${h0 + i}</span>`).join('')}<div>${cut.map(([s, h, a, b]) => `<i style="${cc(s)};top:${(((h - h0) / n) * 100).toFixed(3)}%;left:${(a / 0.6).toFixed(1)}%;width:${Math.max(4, (b - a) / 0.6).toFixed(1)}%"></i>`).join('')}</div></div></div>`;
}

// ── 리포트·계획·목표 ─────────────────────────
/** r: { s, U:[{k, n, ok, rate, weak, seq:[최근 결과…], lv:[[맞음, 푼 수]×5]}], sel } */
export const report = (r) => T[skin()].report(r);
/** w: { days:[{d, wd, num, today, past, min, set, say, blocks}], sel } */
export const week = (w) => T[skin()].week(w);
export const goalTop = (g) => T[skin()].goal(g);
/** 할 일을 끝냈다고 표시한 뒤 큰 그림만 고친다 */
export function ticked(m, w) {
  ticked2(m);
  const t = $('.th .ten'); if (t) { t.outerHTML = ten(m); $$('.th .pts li').forEach((li, i) => li.classList.toggle('end', !!m.blocks[i]?.done)); const h = $('.phead .hand'); if (h) h.textContent = m.memo; }
  const g = $('.lap .go2'); if (g) { const all = w.days.reduce((a, d) => a + d.min, 0), ok = w.days.reduce((a, d) => a + d.blocks.reduce((x, b) => x + (b.done ? b.min : 0), 0), 0); g.style.strokeDasharray = `${all ? (ok / all) * 100 : 0} 200`; }
}

// ── 손짓: 손잡이, 조절기, 끌어 옮기기 ─────────────────────────
function turnTo(k, v) {
  if (v === Number(k.dataset.v)) return;
  k.dataset.v = v; k.style.setProperty('--a', `${-135 + (v / 180) * 270}deg`);
  const t = v ? `${hm(v)} 더` : '지금 그대로', box = k.closest('.hero'), a = V.turn(v);
  k.setAttribute('aria-valuenow', v); k.setAttribute('aria-valuetext', `${t}, 가능성 ${a.lo}에서 ${a.hi}퍼센트`); $('output', box).textContent = t; $('[data-a=gl-more]', box).hidden = !v;
  $('[data-odds]', box).innerHTML = span(a); $('.tick', box).outerHTML = scale(a);
}
function slideTo(f, v) {
  if (v === Number(f.dataset.v)) return;
  f.dataset.v = v; f.style.setProperty('--v', v / 480); f.setAttribute('aria-valuenow', v); f.setAttribute('aria-valuetext', v ? hm(v) : '쉼');
  $('output', f.parentElement).textContent = short(v); V.setDay(Number(f.dataset.wd), v); $('[data-fsave]').hidden = false;
}
const drag = (el, e, move, end = () => {}) => {
  el.setPointerCapture(e.pointerId);
  const up = (x) => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); end(x); };
  el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
};
addEventListener('pointerdown', (e) => {
  if (e.button) return;
  const k = e.target.closest?.('.knob'), f = e.target.closest?.('.fad'), b = e.target.closest?.('[data-blk]');
  if (k) { const m = (x) => { const r = k.getBoundingClientRect(), a = (Math.atan2(x.clientX - r.left - r.width / 2, r.top + r.height / 2 - x.clientY) * 180) / Math.PI, v = clamp(Math.round(((clamp(a, -135, 135) + 135) / 270) * 12), 0, 12) * 15; if (Math.abs(v - Number(k.dataset.v)) <= 90 || x.type === 'pointerdown') turnTo(k, v); }; m(e); drag(k, e, m); }
  if (f) { const m = (x) => { const r = f.getBoundingClientRect(); slideTo(f, clamp(Math.round(((r.bottom - 12 - x.clientY) / (r.height - 24)) * 16), 0, 16) * 30); }; m(e); drag(f, e, m); }
  if (b) hold(b, e);
});
/** 플래너의 할 일 덩어리를 옆 칸으로 끈다. 조금 움직이면 누른 것으로 본다 */
function hold(b, e) {
  const x0 = e.clientX, y0 = e.clientY, from = b.closest('[data-col]').dataset.col, cols = $$('[data-col]').map((c) => ({ c, r: c.getBoundingClientRect() })); let on = false, to = from;
  drag(b, e, (x) => {
    const dx = x.clientX - x0, dy = x.clientY - y0; if (!on && Math.abs(dx) < 8) return;
    on = true; b.classList.add('lift'); b.style.transform = `translate(${dx}px,${dy}px) scale(1.04)`;
    const hit = cols.find(({ c, r }) => x.clientX >= r.left && x.clientX < r.right && !c.classList.contains('past')); to = hit ? hit.c.dataset.col : from;
    cols.forEach(({ c }) => c.classList.toggle('over', c.dataset.col === to && to !== from));
  }, (x) => {
    b.classList.remove('lift'); b.style.transform = ''; cols.forEach(({ c }) => c.classList.remove('over')); if (!on) return;
    const stop = (c) => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', stop, true); setTimeout(() => removeEventListener('click', stop, true), 60); // 놓을 때 생기는 누름은 무시한다
    if (x.type === 'pointerup' && to !== from) V.move(b.dataset.blk, to);
  });
}
addEventListener('keydown', (e) => {
  const t = e.target, up = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (!t.matches) return;
  const k = t.matches('.knob'), f = t.matches('.fad'); if (!k && !f) { if (t.dataset.blk && /Left|Right/.test(e.key)) { const C = $$('[data-col]'), i = C.indexOf(t.closest('[data-col]')) + up; if (C[i] && !C[i].classList.contains('past')) { e.preventDefault(); V.move(t.dataset.blk, C[i].dataset.col); $(`[data-blk="${t.dataset.blk}"]`)?.focus(); } } return; }
  const [max, step, now] = k ? [180, 15, Number(t.dataset.v)] : [480, 30, Number(t.dataset.v)], v = e.key === 'Home' ? 0 : e.key === 'End' ? max : up ? clamp(now + up * step, 0, max) : null; if (v == null) return;
  e.preventDefault(); (k ? turnTo : slideTo)(t, v);
});

// ── 고르는 화면의 미리보기(보기로 넣은 자료) ─────────────────────────
const bar = (w) => `<nav class="tabs" style="--i:${w === 'today' ? 0 : 3}">${['오늘', '테스트', '복습', '기록', '순위'].map((t, i) => `<button ${(w === 'today' ? 0 : 3) === i ? 'aria-current="page"' : ''}>${icon(['today', 'test', 'review', 'record', 'rank'][i])}<span>${t}</span></button>`).join('')}</nav>`;
const EXB = [['rev', null, '오늘 복습', 15, true], ['math', 'math', '도함수의 활용', 45], ['kor', 'kor', '경제 지문', 50], ['sci', 'sci', '운동량과 충격량', 30], ['eng', 'eng', '빈칸 추론', 40]].map(([id, s, t, min, done]) => ({ id, s, t, min, done: !!done }));
const ODDS = { lo: 35, hi: 55, mid: 45, cut: 88 };
const EXU = [['삼각함수', 24, 19], ['도함수의 활용', 18, 5, 1], ['수열의 합', 16, 12], ['이항정리', 14, 5, 1], ['함수의 극한', 12, 10], ['정규분포', 15, 10]].map(([k, n, ok, weak]) => ({ k, n, ok, weak: !!weak, rate: ok / n, seq: Array.from({ length: Math.min(24, n) }, (_, i) => ((i * 7 + 3) % n < ok ? 1 : 0)), lv: (weak ? [[3, 4], [2, 4], [0, 5], [0, 3], [0, 0]] : [[3, 3], [6, 7], [4, 5], [2, 4], [0, 0]]) }));
const topLine = `<button class="dline"><b>수능까지 327일</b><span>목표 가능성 <b>35~55%</b></span>${icon('go')}</button>`;
const todoBox = '<div class="todo"><div><strong>수학 도함수의 활용</strong><small>약점 보충, 45분, 9문항</small></div><button class="btn sm">시작</button></div>';
const EXM = { date: { m: 12, d: 26, wd: 5 }, left: 327, blocks: EXB, sel: 'math', by: { kor: { val: 82, wantVal: 89, want: 2 }, math: { val: 71, wantVal: 89, want: 2 }, eng: { val: 84, wantVal: 90, want: 1 }, soc: { val: 90, wantVal: 89, want: 2 }, sci: { val: 68, wantVal: 89, want: 2 } }, odds: ODDS, name: '목표 등급 평균', min: 180, doneMin: 15, study: [{ s: 'rev', a: 540, b: 562 }, { s: 'math', a: 570, b: 622 }, { s: 'eng', a: 850, b: 905 }, { s: 'kor', a: 1150, b: 1195 }], week: ['kor', 'math', 'rev', 'eng', 'sci', 'math', 'kor', 'rev', 'soc'], memo: '복습 끝! 다음은 수학.', top: topLine, todo: todoBox };
const EXW = { sel: '5', days: [5, 6, 0, 1, 2, 3, 4].map((wd, i) => { const L = [[['', 15], ['math', 45], ['kor', 50], ['sci', 30], ['eng', 40]], [['', 15], ['math', 50], ['soc', 40], ['eng', 35], ['kor', 40]], [['', 10], ['sci', 25], ['math', 35]], [['', 10], ['kor', 30], ['math', 30]], [['', 10], ['eng', 25], ['soc', 25]], [['', 10], ['math', 30], ['sci', 30]], [['', 10], ['kor', 25], ['math', 30]]][i]; return { d: String(wd), wd, num: i < 6 ? 26 + i : 1, today: !i, min: L.reduce((a, [, m]) => a + m, 0), set: i < 2 ? 180 : 75, say: '', blocks: L.map(([s, min], j) => ({ id: `${i}${j}`, s: s || null, t: '', min, done: !i && !j })) }; }) };
const head = (t, m) => `<header class="hero hd"><div class="head"><h1>기록</h1><button class="gchip">고2</button></div><div class="seg four">${['리포트', '목표', '계획', '과목별'].map((x) => `<button aria-checked="${x === t}">${x}</button>`).join('')}</div></header>`;
/** 문제 화면 미리보기의 선택지. 형광펜은 지운 모습, 교실과 마킹은 답을 고른 모습, 나머지는 채점한 모습 */
const DONE = (k) => !['room', 'omr'].includes(k);
const PCH = (k, v, i) => { const me = i === 2, g = me && DONE(k), cut = k === 'marker' && (i === 0 || i === 4), b = `<button class="ch ${g ? 'good' : ''} ${cut ? 'cut' : ''}" aria-checked="${me}" ${g ? 'disabled' : ''}><span class="bub">${i + 1}</span><span class="tt">${v}</span>${g ? '<span class="tag">정답</span>' : ''}</button>`; return b; };
const PV = {
  today: (k) => `<section class="hero th">${T[k].today(EXM)}</section>`,
  report: (k) => `${head('리포트')}<section class="hero rh"><h2 class="big">먼저 손볼 곳은 수학 ‘도함수의 활용’입니다</h2>${T[k].report({ s: 'math', U: EXU, sel: '도함수의 활용' })}<div class="ud"><div><strong>도함수의 활용</strong><small>18문항 중 5문항 맞힘. 틀린 13문항 중 8문항이 ‘조건 누락’ 함정입니다.</small></div><button class="btn sm">5문항</button></div></section>`,
  plan: (k) => `${head('계획')}<section class="hero wh"><h2>12월 26일부터 1월 1일까지</h2><p>7일 동안 <b>11시간 35분</b>입니다.</p>${T[k].week(EXW)}</section><section class="sec day"><h2>오늘 3시간</h2><ul class="pb">${EXB.slice(0, 3).map((b) => `<li><button class="ckb" aria-pressed="${b.done}"><i></i></button><button class="bt"><strong>${sh(b.s)} ${b.t}</strong><small>${b.min}분</small></button><button class="btn s sm">시작</button></li>`).join('')}</ul></section>`,
  goal: (k) => `${head('목표')}<section class="hero gh"><p class="dd"><b>327일</b><span>2028학년도 수능 2027년 11월 18일</span></p>${T[k].goal({ school: '한빛고등학교', univ: '한빛대', major: '기계공학부' })}<div class="road"><p class="pr"><b>35~55%</b><span>목표 등급 평균 88에 닿을 가능성</span></p><div class="ax"><i class="cut" style="left:76%"></i><i class="bnd" style="left:52%;width:20%"></i><i class="now" style="left:42%"></i></div><dl class="axl"><div><dt><i class="now"></i>지금</dt><dd>77</dd></div><div><dt><i class="bnd"></i>수능 때</dt><dd>81~87</dd></div><div><dt><i class="cut"></i>목표</dt><dd>88</dd></div></dl></div></section><section class="sec"><h2>과목별 가능성</h2><p>반반입니다. 하루 공부 시간이 결과를 가릅니다.</p></section>`,
  solve: (k) => `<div class="pvq" id="quiz" data-s="math"><header class="qtop"><button>${icon('back')}</button><div class="ttl"><span>수학 도함수의 활용</span><small>4 / 9</small></div><time>2:14</time><button>${icon('sheet')}</button><div class="prog"><i style="width:44%"></i></div></header><div class="qbody"><div class="qin"><div class="qmeta"><span class="tags"><span><i>난도</i> <span class="lv">${[1, 2, 3, 4, 5].map((i) => `<i class="${i < 4 ? 'on' : ''}"></i>`).join('')}</span> <b>3 보통</b></span> <span><i>유형</i> <b>극값 구하기</b></span> <span><i>단원</i> <b>도함수의 활용</b></span></span></div><div class="stem"><span class="no">4</span><div>함수 f(x) = x³ − 3x² + 5의 극댓값과 극솟값의 합은? <span class="pt">[3점]</span></div></div><div class="chs">${[4, 5, 6, 7, 8].map((v, i) => PCH(k, v, i)).join('')}</div></div></div><div class="qfoot">${k === 'omr' ? `<div class="mrow">${[0, 1, 2, 3, 4].map((i) => `<button aria-checked="${i === 2}"><i></i><b>${i + 1}</b></button>`).join('')}</div>` : ''}<button class="btn s conf">헷갈려요</button><button class="btn" ${DONE(k) ? '' : 'data-a="q-grade"'}>${DONE(k) ? '다음 문제' : '채점하기'}</button></div></div>`,
};
