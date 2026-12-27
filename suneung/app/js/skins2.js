// 인터페이스 다섯 가지(고리 카드·형광펜·불 켜진 교실·급식판·마킹)의 설명과 큰 그림, 손짓.
// 자료의 모양은 skins.js의 today·report·week·goalTop에 적혀 있다. 색과 글꼴은 css/skins2.css
import { SUBJECTS, SUBJECT_KEYS as KEYS } from './core.js';
import { esc, hm, icon } from './render.js';
import { $, $$ } from './ui.js';
import { clamp, sh, cc, WD, pressed, sayB, quickKeys, unitB, dayB, week0, OUT, run, rubber, spring, grab } from './skinkit.js';
import { food } from './food.js';

let V = {}; // goal.js가 넘겨주는 것: pick(번호), done(번호), start(번호), serve(과목, 분), model()
export const link2 = (o) => { V = o; };

export const SKINS2 = {
  ring: {
    name: '고리 카드', tag: '넘기며 외우는 카드', fonts: 'Gasoek+One', ro: '로',
    lead: '고리에 꿴 단어장처럼 할 일이 카드로 묶여 있습니다. 손가락으로 돌려 고르고, 다 푼 문제는 옆으로 넘깁니다.',
    about: [
      ['today', '오늘', '할 일마다 카드가 한 장입니다. 옆으로 끌면 고리를 중심으로 카드가 돌고, 맨 앞에 온 카드가 지금 고른 일입니다. 맨 앞 카드를 누르면 바로 시작합니다.'],
      ['report', '리포트', '단원마다 최근에 푼 문제를 작은 색인 조각으로 늘어놓습니다. 틀린 문제는 위로 튀어나온 빨간 조각이라, 어느 단원에서 자주 막히는지 한눈에 보입니다.'],
      ['plan', '계획', '요일마다 카드를 쌓습니다. 끝낸 카드는 색이 빠져 남은 양이 바로 보입니다. 요일을 누르면 그날 할 일이 열립니다.'],
      ['goal', '목표', '이름표 카드에 학교와 지망 학과가 적히고, 바로 아래에 목표에 닿을 가능성이 나옵니다.'],
      ['solve', '문제 풀기', '문제가 과목 색 카드 한 장에 담깁니다. 채점한 뒤 카드를 왼쪽으로 밀면 고리를 축으로 넘어가며 다음 문제가 나옵니다.'],
    ],
    fit: '단어장을 넘기며 외워 본 사람, 짧게 여러 번 공부하는 사람', how: '카드를 옆으로 끌어 돌립니다. 뒤쪽 카드를 눌러도 앞으로 나옵니다.',
  },
  marker: {
    name: '형광펜', tag: '줄을 그으며 읽기', fonts: 'Nanum+Myeongjo:wght@400;700;800', ro: '으로',
    lead: '흰 종이와 형광펜만 있습니다. 답이 아닌 선택지는 줄을 그어 지우고, 채점하면 지문의 근거에 형광펜이 그어집니다.',
    about: [
      ['today', '오늘', '오늘 할 단원 이름이 책 제목처럼 크게 적혀 있습니다. 이름을 옆으로 그으면 형광펜이 칠해지며 그 일을 고릅니다. 눌러도 됩니다.'],
      ['report', '리포트', '단원 이름에 그은 형광펜 길이가 정답률입니다. 맞힌 비율이 60%가 안 되는 단원은 분홍색이라 먼저 눈에 들어옵니다.'],
      ['plan', '계획', '하루가 한 줄입니다. 과목 색으로 그은 길이가 공부할 시간이고, 끝낸 일은 진하게 바뀝니다.'],
      ['goal', '목표', '눈금 위에 지금 자리, 수능 때 예상 구간, 목표를 형광펜 색으로 나누어 표시합니다.'],
      ['solve', '문제 풀기', '선택지를 옆으로 그으면 줄이 그어지며 흐려집니다. 채점하면 정답은 노란 줄, 내가 고른 오답은 분홍 줄로 바뀝니다. 오른쪽 가위표를 눌러도 지울 수 있습니다.'],
    ],
    fit: '긴 국어 지문을 표시하며 읽는 사람, 답이 아닌 것부터 지워 가는 사람', how: '이름이나 선택지를 옆으로 긋습니다. 답은 평소처럼 누릅니다.',
  },
  room: {
    name: '불 켜진 교실', tag: '끝내면 교실에 불이', fonts: 'Gaegu:wght@400;700', ro: '로',
    lead: '밤의 학교에 교실이 줄지어 있습니다. 할 일을 하나 끝낼 때마다 교실 하나에 불이 켜집니다.',
    about: [
      ['today', '오늘', '창문 하나가 할 일 하나입니다. 끝내고 돌아오면 형광등처럼 깜빡이다가 불이 켜집니다. 다음에 할 일은 노란 테두리로 알려 줍니다.'],
      ['report', '리포트', '한 층이 한 단원, 창문 다섯 개가 난도 1부터 5까지입니다. 많이 맞힌 칸일수록 밝고, 깜깜한 칸이 아직 약한 곳입니다.'],
      ['plan', '계획', '요일마다 창문을 쌓습니다. 끝낸 일의 창문에 불이 들어와 한 주를 얼마나 채웠는지 보입니다.'],
      ['goal', '목표', '밤하늘 위 눈금에 지금 자리와 예상 구간, 목표를 불빛으로 표시합니다.'],
      ['solve', '문제 풀기', '칠판에 분필로 쓴 모습입니다. 답을 고르고 아래 지우개를 오른쪽으로 밀면 채점하고, 풀이가 한 단계씩 분필로 써집니다. 긴 지문은 흰 종이로 붙여 두어 읽기 편합니다.'],
    ],
    fit: '밤에 공부하는 사람, 하루를 빈칸 없이 채우고 싶은 사람', how: '창문을 눌러 고릅니다. 칠판 아래 지우개는 밀어도 되고 눌러도 됩니다.',
  },
  tray: {
    name: '급식판', tag: '먹을 만큼 담기', fonts: 'Bagel+Fat+One', ro: '으로',
    lead: '과목이 급식판의 반찬입니다. 오늘 공부할 양을 먹을 만큼 담아 정합니다.',
    about: [
      ['today', '오늘', '칸을 위로 끌면 음식이 늘고 그 과목 시간이 5분씩 늘어납니다. 아래로 끌면 덜어 냅니다. 바꾼 시간은 오늘 계획에 바로 들어갑니다.'],
      ['report', '리포트', '과자 봉지 뒤의 영양 성분표처럼 단원마다 정답률을 적습니다. 모자란 단원은 빨간 막대로 표시합니다.'],
      ['plan', '계획', '일주일 식단표입니다. 요일마다 어떤 과목이 나오는지 음식 그림으로 보여 주고, 먹은 것은 흐려집니다.'],
      ['goal', '목표', '파란 식탁 위 눈금에 지금 자리와 예상 구간, 목표를 표시합니다.'],
      ['solve', '문제 풀기', '난도가 고추 개수로 나옵니다. 해설은 조리법처럼 재료를 살피고 순서대로 따라가게 적었습니다.'],
    ],
    fit: '하루 공부량을 스스로 정하고 싶은 사람, 딱딱한 화면이 싫은 사람', how: '칸을 위아래로 끕니다. 칸을 누른 뒤 아래의 빼기와 더하기를 눌러도 됩니다.',
  },
  omr: {
    name: '마킹', tag: '답안지에 칠하기', fonts: '', ro: '으로',
    lead: '수능 답안지를 그대로 옮겼습니다. 할 일도 답도 타원을 칠해 표시합니다.',
    about: [
      ['today', '오늘', '남은 날수가 답안지 숫자 칸에 칠해져 있습니다. 할 일마다 타원이 있고 하나가 10분입니다. 타원을 왼쪽에서 오른쪽으로 칠하면 끝낸 일이 됩니다.'],
      ['report', '리포트', '한 줄이 한 단원, 타원 다섯 개가 난도 1부터 5까지입니다. 아래에서부터 차오른 만큼이 정답률입니다.'],
      ['plan', '계획', '요일마다 한 줄씩, 10분에 타원 하나를 그립니다. 끝낸 만큼 칠해집니다.'],
      ['goal', '목표', '수험표에 학교와 지망 학과가 적히고, 그 아래 눈금에 지금 자리와 목표가 나옵니다.'],
      ['solve', '문제 풀기', '화면 아래에 큰 타원 다섯 개가 있습니다. 손가락을 옆으로 미끄러뜨려 답을 칠하고, 그대로 위로 밀면 채점합니다. 선택지를 직접 눌러도 됩니다.'],
    ],
    fit: '시험장과 같은 손놀림으로 연습하고 싶은 사람, 한 손으로 푸는 사람', how: '아래 타원 줄에서 손가락을 떼지 않고 옮기면 답이 따라 바뀝니다.',
  },
};

// ── 그림 조각 ─────────────────────────
const W = 'fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"';
/** 고리 카드의 과목 그림: 국어는 글자꼴, 수학은 곡선과 극값, 영어는 A와 a, 사회는 막대, 과학은 부딪히는 두 공, 복습은 되돌이 화살표 */
const SYM = {
  kor: `<path d="M20 22H78V52M20 84H92M56 84V104" ${W}/><circle cx="128" cy="52" r="25" ${W}/>`,
  math: `<path d="M8 98C28 -34 58 8 78 58S128 118 164 8" ${W}/><circle cx="47" cy="17" r="10" fill="#d81e4a"/>`,
  eng: `<path d="M8 100L42 14L76 100M20 72H64" ${W}/><circle cx="122" cy="74" r="25" ${W}/><path d="M148 48V100" ${W}/>`,
  soc: '<path d="M14 100V64M50 100V22M86 100V46M122 100V78M158 100V36" fill="none" stroke="currentColor" stroke-width="20"/>',
  sci: `<circle cx="36" cy="58" r="28" ${W}/><circle cx="136" cy="58" r="28" fill="currentColor"/><path d="M74 58H98M88 46L100 58L88 70" ${W}/>`,
  rev: `<path d="M134 34A54 54 0 1 0 142 74" ${W}/><path d="M140 10V38H112" ${W}/>`,
};
const RING = '<svg class="rgo" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="38" fill="none" stroke="#7d8792" stroke-width="12"/><circle cx="50" cy="50" r="38" fill="none" stroke="#dfe5ea" stroke-width="7"/><path d="M22 30A35 35 0 0 1 48 13" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';
const STU = '<svg class="stu" viewBox="0 0 60 44" aria-hidden="true"><circle cx="30" cy="13" r="9"/><path d="M10 44C10 28 18 23 30 23S50 28 50 44Z"/></svg>';
const SKY = '<svg class="sky" viewBox="0 0 390 70" aria-hidden="true"><g fill="#fff3cf"><circle cx="318" cy="30" r="22"/><g class="tw"><circle cx="58" cy="12" r="1.6"/><circle cx="122" cy="34" r="2.1"/><circle cx="176" cy="9" r="1.5"/><circle cx="236" cy="26" r="2"/><circle cx="270" cy="8" r="1.4"/><circle cx="372" cy="14" r="1.7"/></g></g><circle cx="310" cy="24" r="4.500" fill="#ecd9a4"/><circle cx="325" cy="38" r="6" fill="#ecd9a4"/><g class="rf"><path d="M18 70V50M46 70V50M74 70V50M102 70V50M18 53H102" fill="none" stroke-width="4"/><path d="M196 70V42H246V70Z"/><path d="M190 44H252" fill="none" stroke-width="6"/></g></svg>';
const pct = (x) => Math.round(x * 100);
/** 할 일이 없을 때 쓸 과목 버튼 자료 */
const Q5 = (s) => `data-a="quick" data-s="${s}" aria-label="${SUBJECTS[s].name} 5문항 바로 풀기"`;
const lit = (a) => (clamp((a - 0.3) / 0.6, 0, 1) ** 1.25 * 0.94 + 0.03).toFixed(2);

// ── 고리 카드 ─────────────────────────
const STEP = 19, ARM = 404, fan = { p: 0, sp: null };
const lay = (box) => $$('.rc', box).forEach((c, i) => { const d = i - fan.p; c.style.transform = `rotate(${(d * STEP).toFixed(3)}deg)`; c.style.zIndex = 40 - Math.round(Math.abs(d) * 2); c.classList.toggle('on', Math.abs(d) < 0.5); });
function spin(box, to, v = 0) { fan.sp?.stop(); fan.sp = spring(fan.p, to, v, (p) => { fan.p = p; lay(box); }, { f: 0.4, b: v ? 0.2 : 0 }); }
/** 맨 앞에 온 카드를 고른 것으로 한다 */
function settle(box, i, v) { spin(box, i, v); const c = $$('.rc', box)[i]; if (c?.dataset.id) V.pick(c.dataset.id); }

// ── 급식판 ─────────────────────────
const DISH = [['eng', 18, 18, 106, 156], ['soc', 130, 18, 106, 156], ['sci', 242, 18, 106, 156], ['kor', 18, 182, 172, 178], ['math', 198, 182, 150, 178]];
const pc = (v, all) => `${((v / all) * 100).toFixed(3)}%`; // 식판은 366×378로 그리고 화면 너비에 맞춰 줄인다
const tray = { s: '' }; // 고른 칸
const size = (m) => (m <= 0 ? 0.0001 : 0.42 + 0.58 * Math.sqrt(clamp(m, 0, 90) / 80)).toFixed(4);
const minOf = (m, s, all = true) => m.blocks.reduce((a, b) => a + (b.s === s && (all || !b.done) ? b.min : 0), 0);
const nextOf = (m, s) => m.blocks.find((b) => b.s === s && !b.done) || m.blocks.find((b) => b.s === s);
function dishTag(m, s) { const n = minOf(m, s), left = minOf(m, s, false); return !n ? '비었음' : left ? `${left}분` : '다 먹음'; }
const total = (m) => { const left = m.min - m.doneMin; return m.blocks.length ? (left ? `${hm(left)} 남음` : '다 먹었어요') : '빈 식판'; };
const stepper = (m) => { const s = tray.s, n = s ? minOf(m, s, false) : 0; return `<div class="srv" ${s && s !== 'rev' ? '' : 'hidden'}><button class="btn s" data-a="dish-m" data-x="-5" aria-label="5분 덜기" ${n ? '' : 'disabled'}>−</button><output aria-live="polite">${s && s !== 'rev' ? `${sh(s)} ${n}분` : ''}</output><button class="btn s" data-a="dish-m" data-x="5" aria-label="5분 더 담기" ${n >= 120 ? 'disabled' : ''}>+</button></div>`; };
/** 담은 양이 바뀐 뒤 식판만 고친다 */
function layTray(m) {
  const box = $('.th .tray'); if (!box) return;
  for (const d of $$('[data-dish]', box)) {
    const s = d.dataset.dish, b = nextOf(m, s === 'rev' ? null : s), sub = s === 'rev' ? null : s;
    if (b) { d.dataset.a = 'tk'; d.dataset.id = b.id; } else { d.dataset.a = 'dish'; delete d.dataset.id; }
    d.setAttribute('aria-pressed', tray.s === s);
    d.setAttribute('aria-label', `${sh(sub)} ${dishTag(m, sub)}`); $('em', d).textContent = dishTag(m, sub); d.classList.toggle('end', !!b && !minOf(m, sub, false));
  }
  $('.srv').outerHTML = stepper(m); $('.tsum').textContent = total(m);
}
const scaleTo = (d, x) => { d.v = x; $('i', d).style.transform = `scale(${size(x)})`; };
function pour(d, to, v = 0) { d.sp?.stop(); d.sp = spring(d.v ?? Number(d.dataset.m), to, v, (x) => scaleTo(d, x), { f: 0.32, b: v ? 0.26 : 0.08, eps: 0.05 }); d.dataset.m = to; }
function serve(s, min) {
  const m = V.serve(s, min), d = $(`.th [data-dish=${s}]`); tray.s = s;
  if (d) pour(d, minOf(m, s)); layTray(m);
}

// ── 화면마다의 큰 그림 ─────────────────────────
const lights = new Set(); let lamps = false; // 이미 불이 켜진 할 일. 새로 끝낸 것만 깜빡인다
const h1 = (t) => `<h1>${t}</h1>`;
export const T2 = {
  ring: {
    today(m) {
      const L = m.blocks, left = L.filter((b) => !b.done).length, at = L.length ? Math.max(0, L.findIndex((b) => b.id === m.sel)) : 0; fan.sp?.stop(); fan.p = at;
      const card = (attr, s, t, foot, i, cls = '') => `<button class="rc ${cls} ${i === at ? 'on' : ''}" ${attr} style="${cc(s)};transform:rotate(${(i - at) * STEP}deg);z-index:${40 - Math.abs(i - at) * 2}"><b>${sh(s)}</b><span>${esc(t)}</span><small>${foot}</small><svg viewBox="0 0 176 112" aria-hidden="true">${SYM[s || 'rev']}</svg></button>`;
      return `${m.top}${h1(L.length ? (left ? `남은 카드 ${left}장` : '카드를 다 넘겼어요') : '한 장 골라 다섯 문항')}<div class="fan" role="group" aria-label="${L.length ? '오늘 할 일. 옆으로 끌어 돌립니다' : '과목마다 5문항'}" style="--arm:${ARM}px">${L.length ? L.map((b, i) => card(`${pressed(m, b)} data-b="${b.id}" aria-label="${esc(sayB(b))}"`, b.s, b.t, b.done ? '끝냄' : `${b.min}분`, i, b.done ? 'end' : '')).join('') : quickKeys(m, (s, i, n) => card(Q5(s), s, '다섯 문항', n ? `오늘 ${n}문항` : '누르면 시작', i)).join('')}${RING}</div>${m.todo}`;
    },
    report: (r) => `<div class="ixs" role="group" aria-label="단원마다 최근에 푼 문제">${r.U.map((u) => `<button class="ixr ${u.weak ? 'weak' : ''}" ${unitB(r, u)}><b>${esc(u.k)}</b><em>${pct(u.rate)}%</em><span aria-hidden="true">${u.seq.map((o) => `<i class="${o ? '' : 'x'}"></i>`).join('')}</span></button>`).join('')}</div><p class="note">튀어나온 빨간 조각이 틀린 문제입니다. 오른쪽이 최근입니다.</p>`,
    week: week0,
    goal: (g) => `<div class="nmc"><p>${esc(g.school) || '학교를 넣어 주세요'}</p><b>${esc(`${g.univ} ${g.major}`.trim()) || '지망 학과를 넣어 주세요'}</b></div>`,
  },
  marker: {
    today(m) {
      const L = m.blocks, left = L.filter((b) => !b.done).length, row = (attr, s, a, t, cls = '') => `<li><button class="mkb ${cls}" ${attr} style="${cc(s)}"><small>${a}</small><b><span class="hl">${esc(t)}</span></b></button></li>`;
      return `${m.top}${h1(L.length ? (left ? `오늘 그을 줄 ${left}개` : '오늘 줄을 다 그었어요') : '한 줄 긋고 다섯 문항')}<ul class="mks">${L.length ? L.map((b) => row(`${pressed(m, b)} data-b="${b.id}" aria-label="${esc(sayB(b))}"`, b.s, `${sh(b.s)} ${b.min}분${b.done ? ', 끝냄' : ''}`, b.t, b.done ? 'end' : '')).join('') : quickKeys(m, (s, i, n) => row(Q5(s), s, n ? `오늘 ${n}문항 풂` : '5문항', SUBJECTS[s].name)).join('')}</ul>${m.todo}`;
    },
    report: (r) => `<div class="mkr" role="group" aria-label="단원마다 정답률">${r.U.map((u) => `<button class="${u.rate < 0.6 ? 'weak' : ''}" ${unitB(r, u)}><b style="--w:${Math.max(6, u.rate * 78).toFixed(1)}%">${esc(u.k)}</b><em>${pct(u.rate)}%</em></button>`).join('')}</div>`,
    week(w) { const top = Math.max(60, ...w.days.map((d) => d.min)); return `<div class="mkw" role="radiogroup" aria-label="요일">${w.days.map((d) => `<button ${dayB(w, d)} class="${d.today ? 'td' : ''}"><b>${WD[d.wd]}</b><small>${d.num}</small><span><u style="width:${(d.min / top) * 100}%">${d.blocks.map((b) => `<i data-seg="${b.id}" class="${b.done ? 'on' : ''}" style="flex-grow:${b.min};${cc(b.s)}"></i>`).join('')}</u></span><em>${d.min ? hm(d.min) : '쉼'}</em></button>`).join('')}</div>`; },
    goal: () => '',
  },
  room: {
    today(m) {
      const L = m.blocks, left = L.filter((b) => !b.done).length, fresh = (b) => b.done && lamps && !lights.has(b.id);
      const win = (attr, s, t, foot, cls = '') => `<button class="cls ${cls}" ${attr} style="${cc(s)}"><i></i>${STU}<b>${sh(s)}</b><span>${esc(t)}</span><small>${foot}</small></button>`;
      const h = `${m.top}${h1(L.length ? (left ? `불 꺼진 교실이 ${left}곳 남았어요` : '모든 교실에 불이 켜졌어요') : '교실 하나에 불을 켜 보세요')}<div class="skl">${SKY}<div class="bld" role="group" aria-label="${L.length ? '오늘 할 일' : '과목마다 5문항'}">${L.length ? L.map((b) => win(`${pressed(m, b)} data-b="${b.id}" aria-label="${esc(sayB(b))}"`, b.s, b.t, b.done ? '끝냄' : `${b.min}분`, `${b.done ? 'end' : ''} ${fresh(b) ? 'new' : ''}`)).join('') : quickKeys(m, (s, i, n) => win(Q5(s), s, '다섯 문항', n ? `오늘 ${n}문항` : '누르면 시작', n ? 'end' : '')).join('')}</div></div>${m.todo}`;
      if (L[0]?.id !== 'rev') { lamps = true; L.forEach((b) => (b.done ? lights.add(b.id) : lights.delete(b.id))); } // 미리보기 자료(rev)는 세지 않는다
      return h;
    },
    report: (r) => `<div class="flr" role="group" aria-label="단원과 난도마다 정답률"><p aria-hidden="true"><span>난도</span>${[1, 2, 3, 4, 5].map((l) => `<span>${l}</span>`).join('')}</p>${r.U.map((u) => `<button ${unitB(r, u)}><b>${esc(u.k)}<small>${pct(u.rate)}%</small></b>${u.lv.map(([ok, n]) => `<i class="${n ? '' : 'no'}" style="--l:${n ? lit(ok / n) : 0}"></i>`).join('')}</button>`).join('')}</div>`,
    week: week0,
    goal: () => '',
  },
  tray: {
    today(m) {
      const L = m.blocks, cur = L.find((b) => b.id === m.sel); tray.s = cur ? cur.s || 'rev' : tray.s;
      const dish = ([s, x, y, w, h]) => { const n = L.length ? minOf(m, s) : 40, b = nextOf(m, s), z = Math.round(Math.min(w, h) * (s === 'kor' || s === 'math' ? 1.02 : 1.38)); return `<button class="dsh dsh-${s} ${b && !minOf(m, s, false) ? 'end' : ''}" data-dish="${s}" data-m="${n}" ${L.length ? `${b ? `data-a="tk" data-id="${b.id}"` : 'data-a="dish"'} aria-pressed="${tray.s === s}"` : Q5(s)} ${L.length ? `aria-label="${sh(s)} ${dishTag(m, s)}"` : ''} style="left:${pc(x, 366)};top:${pc(y, 378)};width:${pc(w, 366)};height:${pc(h, 378)};--z:${(z / 3.66).toFixed(2)}cqw"><i style="transform:scale(${size(n)})">${food(s)}</i><b>${sh(s)}</b><em>${L.length ? dishTag(m, s) : m.quick?.[s] ? `${m.quick[s]}문항` : '5문항'}</em></button>`; };
      const rev = L.find((b) => !b.s);
      return `${m.top}${h1(L.length ? '오늘 먹을 만큼<br>담아 보세요' : '하나 골라<br>다섯 문항만')}<div class="tray" role="group" aria-label="${L.length ? '오늘 할 일. 칸을 위아래로 끌면 시간이 바뀝니다' : '과목마다 5문항'}">${DISH.map(dish).join('')}</div>${L.length ? `<div class="tbar">${rev ? `<button class="mlk ${rev.done ? 'end' : ''}" data-dish="rev" data-m="0" ${pressed(m, rev)} aria-label="${esc(sayB(rev))}"><i>${food('rev')}</i><b>복습</b><em>${dishTag(m, null)}</em></button>` : ''}<p class="tsum">${total(m)}</p>${stepper(m)}</div>` : ''}${m.todo}`;
    },
    report: (r) => { const n = r.U.reduce((a, u) => a + u.n, 0), ok = r.U.reduce((a, u) => a + u.ok, 0); return `<div class="nut" role="group" aria-label="단원마다 정답률"><p class="n1">공부 성분표<small>${sh(r.s)}</small></p><p class="n2"><span>푼 문제 ${n}개</span><span>맞은 문제 ${ok}개</span></p><p class="n3">정답률</p>${r.U.map((u) => `<button class="${u.weak ? 'weak' : ''}" ${unitB(r, u)}><b>${esc(u.k)}</b><span><i style="width:${Math.max(3, pct(u.rate))}%"></i></span><em>${pct(u.rate)}%</em></button>`).join('')}</div>`; },
    week: (w) => `<div class="mnu" role="radiogroup" aria-label="요일마다 식단">${w.days.map((d) => `<button ${dayB(w, d)} class="${d.today ? 'td' : ''}"><b>${WD[d.wd]}</b><small>${d.num}</small><span>${d.blocks.map((b) => `<i data-seg="${b.id}" class="${b.done ? 'on' : ''}">${food(b.s)}</i>`).join('')}</span><em>${d.min || '쉼'}</em></button>`).join('')}</div><p class="note">숫자는 그날 공부할 분입니다. 흐린 그림은 먹은 것입니다.</p>`,
    goal: () => '',
  },
  omr: {
    today(m) {
      const L = m.blocks, dg = String(m.left ?? 0).padStart(3, '0').slice(-3).split('').map(Number), o = (n, on = 0) => Array.from({ length: n }, (_, i) => `<i class="${i < on ? 'on' : ''}" style="--n:${i}"></i>`).join('');
      const row = (attr, s, t, foot) => `<button class="omn" ${attr} style="${cc(s)}"><b>${sh(s)}</b><span>${esc(t)}</span><small>${foot}</small></button>`;
      return `${m.top}${h1(L.length ? (m.doneMin >= m.min ? '오늘 칸을 다 칠했어요' : `오늘 ${hm(m.min - m.doneMin)}만 칠하면 돼요`) : '다섯 문항만 칠해 볼까요')}<div class="ddm" aria-hidden="true">${dg.map((x) => `<p><b>${x}</b>${Array.from({ length: 10 }, (_, i) => `<i class="${i === x ? 'on' : ''}">${i}</i>`).join('')}</p>`).join('')}</div>
        <ul class="oms">${L.length ? L.map((b) => `<li data-b="${b.id}" class="${b.done ? 'end' : ''}">${row(`${pressed(m, b)} aria-label="${esc(sayB(b))}"`, b.s, b.t, `${b.min}분`)}<button class="omb" data-a="pl-done" data-id="${b.id}" aria-pressed="${b.done}" aria-label="${esc(`${sh(b.s)} ${b.t}`)} 끝냄으로 표시">${o(clamp(Math.round(b.min / 10), 1, 6))}</button></li>`).join('') : quickKeys(m, (s, i, n) => `<li>${row(Q5(s), s, '5문항 풀기', n ? `오늘 ${n}문항` : '누르면 시작')}<span class="omb" aria-hidden="true">${o(5, n)}</span></li>`).join('')}</ul>${m.todo}`;
    },
    report: (r) => `<div class="omg" role="group" aria-label="단원과 난도마다 정답률"><p aria-hidden="true"><span>난도</span>${[1, 2, 3, 4, 5].map((l) => `<span>${l}</span>`).join('')}</p>${r.U.map((u) => `<button ${unitB(r, u)}><b>${esc(u.k)}<small>${pct(u.rate)}%</small></b>${u.lv.map(([ok, n]) => `<i class="${n ? '' : 'no'}" style="--v:${n ? 100 - pct(ok / n) : 100}%"></i>`).join('')}</button>`).join('')}</div>`,
    week: (w) => `<div class="omw" role="radiogroup" aria-label="요일">${w.days.map((d) => `<button ${dayB(w, d)} class="${d.today ? 'td' : ''}"><b>${WD[d.wd]}</b><small>${d.num}</small><span>${d.blocks.map((b) => `<u data-seg="${b.id}" class="${b.done ? 'on' : ''}" style="${cc(b.s)}">${'<i></i>'.repeat(clamp(Math.round(b.min / 10), 1, 12))}</u>`).join('')}</span></button>`).join('')}</div>`,
    goal: (g) => `<div class="tkt"><p>수험표</p><dl><div><dt>학교</dt><dd>${esc(g.school) || '비어 있음'}</dd></div><div><dt>지망</dt><dd>${esc(`${g.univ} ${g.major}`.trim()) || '비어 있음'}</dd></div></dl></div>`,
  },
};

/** 다른 할 일을 골랐을 때(카드가 돌거나 칸이 바뀐다) */
export function picked2(m) {
  const box = $('.th .fan'); if (box) { const i = $$('.rc', box).findIndex((c) => c.dataset.id === m.sel); if (i >= 0 && Math.round(fan.sp?.on ? NaN : fan.p) !== i) spin(box, i); }
  if ($('.th .tray')) { const b = m.blocks.find((x) => x.id === m.sel); if (b) tray.s = b.s || 'rev'; layTray(m); }
}
/** 끝냄 표시가 바뀐 뒤: 큰 그림의 표시만 고친다 */
export function ticked2(m) {
  for (const e of $$('.th [data-b]')) { const b = m.blocks.find((x) => x.id === e.dataset.b); if (!b || e.classList.contains('end') === b.done) continue; e.classList.toggle('end', b.done); if (e.matches('.cls')) { e.classList.toggle('new', b.done); if (b.done) lights.add(b.id); else lights.delete(b.id); } }
  picked2(m);
}
export const actions2 = {
  dish: (d) => { tray.s = d.dish; layTray(V.model()); },
  'dish-m': (d) => { const s = tray.s; if (!s || s === 'rev') return; const m = V.model(), rest = minOf(m, s, false); serve(s, clamp(rest + Number(d.x), 0, 120)); $(`.srv [data-x="${d.x}"]`)?.focus({ preventScroll: true }); },
};

// ── 손짓 ─────────────────────────
addEventListener('pointerdown', (e) => {
  if (e.button || !e.target.closest) return;
  const box = e.target.closest('.th .fan'), dish = e.target.closest('.th [data-dish]:not(.mlk)'), mk = e.target.closest('.th .mkb'), om = e.target.closest('.th button.omb');
  if (box) {
    const n = $$('.rc', box).length, arc = (ARM * STEP * Math.PI) / 180; let p0 = fan.p;
    if (fan.sp?.on) { fan.sp.stop(); p0 = fan.p; }
    grab(box, e, { axis: 'x', start() { fan.sp?.stop(); p0 = fan.p; }, move(dx) { fan.p = rubber(p0 - dx / arc, 0, n - 1); lay(box); }, end(dx, dy, vx) { settle(box, clamp(Math.round(fan.p - (vx * 160) / arc), 0, n - 1), -vx / arc); } });
    if (Math.abs(fan.p - Math.round(fan.p)) > 0.01) addEventListener('pointerup', () => setTimeout(() => { if (!fan.sp?.on) spin(box, clamp(Math.round(fan.p), 0, n - 1)); }, 80), { once: true });
  }
  if (dish && V.model().blocks.length) {
    const s = dish.dataset.dish, m0 = V.model(), fixed = minOf(m0, s) - minOf(m0, s, false); let from = 0, now = -1;
    grab(dish, e, { axis: 'y', start() { dish.sp?.stop(); from = dish.v ?? Number(dish.dataset.m); dish.classList.add('up'); },
      move(dx, dy) { scaleTo(dish, rubber(from - dy / 1.7, fixed, 120, 0.14)); const v = Math.round(clamp(dish.v - fixed, 0, 120) / 5) * 5; if (v !== now) { now = v; $('em', dish).textContent = v ? `${v}분` : fixed ? '다 먹음' : '비었음'; } },
      end(dx, dy, vx, vy) { dish.classList.remove('up'); serve(s, clamp(Math.round((dish.v - fixed - vy * 26) / 5) * 5, 0, 120)); } });
  }
  if (mk) {
    const b = $('.hl', mk); let r;
    grab(mk, e, { axis: 'x', start() { r = b.getBoundingClientRect(); b.classList.add('drag'); }, move(dx, dy, m) { b.style.setProperty('--w', `${clamp(((m.clientX - r.left) / r.width) * 100, 0, 100)}%`); },
      end(dx, dy, vx) { b.classList.remove('drag'); b.style.removeProperty('--w'); if (dx > r.width * 0.4 || vx > 0.11) { if (mk.dataset.id) V.pick(mk.dataset.id); else mk.click(); } } });
  }
  if (om) {
    const I = $$('i', om); let r, k = 0;
    grab(om, e, { axis: 'x', start() { r = I.map((x) => x.getBoundingClientRect().left); om.classList.add('drag'); }, move(dx, dy, m) { k = r.filter((x) => m.clientX > x).length; I.forEach((x, i) => x.classList.toggle('on', i < k)); },
      end(dx) { om.classList.remove('drag'); I.forEach((x) => x.classList.remove('on')); const was = om.getAttribute('aria-pressed') === 'true'; if ((dx > 0 && k >= I.length * 0.6 && !was) || (dx < 0 && k <= I.length * 0.4 && was)) V.done(om.dataset.id, om); } });
  }
});
/** 고리 카드: 맨 앞 카드를 누르면 시작하고, 뒤에 있는 카드는 앞으로 돌려 온다 */
addEventListener('click', (e) => {
  const c = e.target.closest?.('.th .rc'); if (!c) return;
  const box = c.closest('.fan'), i = $$('.rc', box).indexOf(c), front = Math.round(fan.p) === i;
  if (front && c.dataset.id && c.getAttribute('aria-pressed') === 'true') { e.stopPropagation(); V.start(c.dataset.id); }
  if (!front && !c.dataset.id) { e.stopPropagation(); spin(box, i); }
}, true);
/** 처음 한 번: 카드가 부채처럼 펼쳐지고, 음식이 담긴다 */
export function enter2() {
  const box = $('.th .fan'); if (box) $$('.rc', box).forEach((c) => run(c, [{ transform: 'rotate(0deg)', opacity: 0 }, { transform: c.style.transform, opacity: 1 }], 420, { easing: OUT, fill: 'backwards' }));
  $$('.th [data-dish] i svg').forEach((f, i) => run(f, [{ transform: 'translateY(-26px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], 380, { delay: [90, 150, 205, 250, 285, 310][i], fill: 'backwards' }));
}
