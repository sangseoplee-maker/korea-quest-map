// 가입 정보, 목표 가능성, 전 과목 심층 리포트, 7일 공부계획 화면. 계산은 plan.js에 있다.
import { SUBJECTS, SUBJECT_KEYS as KEYS, LEVELS, dayKey, blankProf, PROF_KEYS } from './core.js';
import * as P from './plan.js';
import { state, me, save, where } from './store.js';
import { esc, num, dur, icon, hm } from './render.js';
import { $, $$, ask, toast, dot } from './ui.js';
import * as skins from './skins.js';

const J = { step: 0, one: false, ex: null, typed: false }; // 가입 정보 화면의 상태
let V = {}; // views.js가 넘겨주는 것: metas(), due(), repaint(), go(칸)
export const link = (o) => { V = o; };
const view = () => $('#view');
export const prof = () => state().prof;
/** 저장. 바꾼 칸의 시각을 적어 두어 두 기기의 정보를 칸마다 합친다 */
const put = (...f) => { const p = prof(), t = Date.now(); p.at = t; p.ts = { ...p.ts }; for (const k of f) p.ts[k] = t; J.typed = true; save(); };
const nm = (s) => SUBJECTS[s].name, sh = (s) => nm(s).replace('통합', ''); // 좁은 표에서는 사회·과학
/** 받침에 맞춰 조사를 붙인다 */
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 44032; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
const range = (o) => (o.lo === o.hi ? `${o.lo}% 안팎` : `${o.lo}~${o.hi}%`);
const est = () => P.estimate(me().rec);
const look = (o = {}) => P.outlook(prof(), state().grade, { est: est(), ...o });
export const any = () => { const p = prof(); return !!(p.exams.length || p.univ || Object.keys(p.want).length); };
const WD = ['월', '화', '수', '목', '금', '토', '일'];
const md = (k) => `${Number(k.slice(5, 7))}월 ${Number(k.slice(8))}일`;

// ── 가입 정보 넣기 ─────────────────────────
export const joining = () => J.step > 0;
/** 계정에 있던 정보가 뒤늦게 도착했을 때. 아직 아무것도 적지 않았으면 가입 정보 화면을 닫는다. 화면을 다시 그려도 되면 true */
export const arrive = () => { if (J.step && !J.one && any() && !J.typed) J.step = 0; return !J.step; };
export function openJoin(step = 1, one = false, ex = null) { J.step = step; J.one = one; J.typed = false; J.ex = ex ? JSON.parse(JSON.stringify(ex)) : null; J.sig = sigOf(); V.repaint(); scrollTo(0, 0); $('#view').focus({ preventScroll: true }); }
const UNIV = ['서울대학교', '연세대학교', '고려대학교', '서강대학교', '성균관대학교', '한양대학교', '이화여자대학교', '중앙대학교', '경희대학교', '한국외국어대학교', '서울시립대학교', '건국대학교', '동국대학교', '홍익대학교', '숙명여자대학교', '국민대학교', '숭실대학교', '세종대학교', '단국대학교', '광운대학교', '명지대학교', '상명대학교', '가천대학교', '아주대학교', '인하대학교', '인천대학교', '서울과학기술대학교', '부산대학교', '경북대학교', '전남대학교', '전북대학교', '충남대학교', '충북대학교', '강원대학교', '제주대학교', '경상국립대학교', '한국과학기술원', '포항공과대학교', '울산과학기술원', '광주과학기술원', '대구경북과학기술원', '서울교육대학교', '경인교육대학교', '한국교원대학교'];
const field = (label, html, help = '') => `<label class="f">${label}${html}</label>${help ? `<p class="note">${help}</p>` : ''}`;
const numIn = (path, v, min, max, step, ph, label = '') => `<input type="number" inputmode="${step < 1 ? 'decimal' : 'numeric'}" min="${min}" max="${max}" step="${step}" value="${v ?? ''}" placeholder="${ph}" data-p="${path}" ${label ? `aria-label="${label}"` : ''}>`;
const grades = (v, none) => `<option value="">${none}</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => `<option value="${g}" ${v === g ? 'selected' : ''}>${g}</option>`).join('')}`;
const err = '<p class="err" role="alert" hidden></p>';

const STEP = [null,
  () => {
    const p = prof(), sys = p.gpaSys === 9 ? 9 : 5;
    return ['학교와 내신', '목표를 세우는 데만 씁니다. 비워 두어도 됩니다.', `${field('학교 이름', `<input type="text" maxlength="30" autocomplete="off" value="${esc(p.school)}" placeholder="○○고등학교" data-p="school">`)}
      <fieldset><legend>내신 등급제</legend><div class="seg" role="radiogroup" aria-label="내신 등급제">${[5, 9].map((n) => `<button type="button" role="radio" aria-checked="${sys === n}" data-a="jn-sys" data-x="${n}">${n}등급제</button>`).join('')}</div></fieldset>
      ${field('지금까지의 내신 평균 등급', numIn('gpa', p.gpa, 1, sys, 0.01, sys === 5 ? '보기: 2.3' : '보기: 3.4'), '2025년 고1부터 5등급제입니다. 성적표에 9등급이 있으면 9등급제를 고르세요.')}${err}`];
  },
  () => {
    const e = (J.ex ||= (!J.one && prof().exams.length ? JSON.parse(JSON.stringify(prof().exams.at(-1))) : newExam())), L = P.recentExams(state().grade), known = L.some((x) => x.t === e.t && x.name === e.name), cell = (s) => e.s[s] || {};
    return ['최근 모의고사 성적', '교육청 학력평가나 평가원 모의평가 성적표를 보고 적으세요. 등급만 적어도 됩니다.', `${field('시험', `<select data-p="exam">${L.map((x) => `<option value="${x.t}|${x.name}" ${x.t === e.t && x.name === e.name ? 'selected' : ''}>${x.t.slice(0, 4)}년 고${x.g} ${x.name} (${x.by})</option>`).join('')}<option value="etc" ${known ? '' : 'selected'}>다른 시험</option></select>`)}
      ${known ? '' : field('시험 이름', `<input type="text" maxlength="30" value="${esc(e.name)}" placeholder="보기: 학교 모의고사" data-p="exname">`)}
      <div class="scs"><div class="sch" aria-hidden="true"><span></span><span>등급</span><span>백분위</span></div>${KEYS.map((s) => `<div class="sc" role="group" aria-label="${nm(s)}"><strong>${dot(s)}${nm(s)}</strong><select data-p="ex.${s}.gr" aria-label="${nm(s)} 등급">${grades(cell(s).gr, '없음')}</select>${numIn(`ex.${s}.v`, cell(s).v, 0, 100, 1, s === 'eng' ? '원점수' : '0~100', `${nm(s)} ${s === 'eng' ? '원점수' : '백분위'}`)}</div>`).join('')}</div>${err}
      <p class="note">백분위를 적으면 등급은 저절로 채웁니다. 영어는 절대평가라 백분위 대신 원점수를 적으세요.</p>`];
  },
  () => {
    const p = prof(), all = KEYS.every((s) => p.want[s] === p.want.kor) ? p.want.kor : 0, sys = p.gpaSys === 9 ? 9 : 5;
    return ['지망 대학과 목표 등급', '아직 정하지 않았다면 목표 등급만 골라도 됩니다.', `${field('지망 대학', `<input type="text" maxlength="30" list="univ" autocomplete="off" value="${esc(p.univ)}" placeholder="대학 이름" data-p="univ">`)}<datalist id="univ">${UNIV.map((u) => `<option value="${u}">`).join('')}</datalist>
      ${field('학과', `<input type="text" maxlength="30" autocomplete="off" value="${esc(p.major)}" placeholder="학과나 학부 이름" data-p="major">`)}
      <fieldset><legend>수능 목표 등급. 위에서 한 번에, 아래에서 과목마다</legend><div class="seg" role="radiogroup" aria-label="모든 과목 목표 등급">${[1, 2, 3, 4].map((g) => `<button type="button" role="radio" aria-checked="${all === g}" data-a="jn-all" data-x="${g}">${g}등급</button>`).join('')}</div>
      <div class="w5">${KEYS.map((s) => `<label>${sh(s)}<select data-p="want.${s}" aria-label="${nm(s)} 목표 등급">${grades(p.want[s], '')}</select></label>`).join('')}</div></fieldset>
      ${field('합격선: 국어·수학·탐구 백분위 평균', numIn('cut', p.cut, 1, 100, 0.1, '알면 적으세요. 보기: 88.5'))}
      <details class="what"><summary>합격선은 어디서 보나요?</summary><p>대입정보포털 ‘어디가’의 대학별 입시정보에서 지망 학과의 수능 위주 전형을 찾아 70% 컷의 백분위 평균을 옮겨 적으세요. 이 앱은 대학별 합격선을 지어내지 않습니다. 비워 두면 목표 등급의 평균으로 셈합니다.</p></details>
      ${field('목표 내신 평균', numIn('gpaWant', p.gpaWant, 1, sys, 0.01, '학교장 추천이나 수시도 준비한다면'))}${err}`];
  },
  () => {
    const w = prof().week, wd = w[0], we = w[5], rg = (k, t, v) => `<label class="rg"><span>${t}</span><output id="o-${k}">${hm(v)}</output><input type="range" min="0" max="480" step="15" value="${v}" data-gi="${k}" aria-valuetext="${hm(v)}"></label>`;
    return ['스스로 공부하는 시간', '학교와 학원 수업을 뺀 시간입니다. 지킬 수 있는 만큼만 잡으세요.', `${rg('wd', '평일 하루', wd)}${rg('we', '토요일과 일요일 하루', we)}
      <details class="what" ${w.slice(0, 5).some((x) => x !== wd) || w[6] !== we ? 'open' : ''}><summary>요일마다 다르게</summary><div class="w7">${WD.map((t, i) => `<label>${t}<select data-p="week.${i}">${[...new Set([0, 30, 60, 90, 120, 150, 180, 210, 240, 300, 360, 420, 480, w[i]])].sort((a, b) => a - b).map((m) => `<option value="${m}" ${m === w[i] ? 'selected' : ''}>${m ? hm(m) : '쉼'}</option>`).join('')}</select></label>`).join('')}</div></details><p id="o-sum">${sumText()}</p>`];
  },
  () => {
    const o = look(), p = prof();
    return [o ? (o.all?.cut || Object.values(o.by).some((x) => x.want) ? '지금 속도로 간다면' : '목표 등급을 고르면 끝입니다') : '성적을 넣으면 가능성을 보여 드립니다', '', o ? `${road(o)}${words(o)}${subjects(o)}<p class="note">${HOW}</p>` : `<p>모의고사 성적이 없어도 괜찮습니다. 앱에서 과목마다 10문항을 풀면 그 기록으로 어림합니다.</p><p>${p.univ ? `${esc(p.univ)} ${esc(p.major)} 목표는 저장했습니다. ` : ''}지금은 단원을 고르게 여는 7일 계획부터 만들 수 있습니다.</p>`];
  }];
const HOW = '참고용으로 어림한 값입니다. 공부한 시간만큼 점수가 오르는 정도를 가정해 셈했고, 실제 학생 자료로 맞춘 값이 아닙니다.';
const newExam = () => { const x = P.recentExams(state().grade).find((y) => !prof().exams.some((e) => e.t === y.t && e.name === y.name)), id = `x${Date.now().toString(36)}`; return x ? { id, ...x, s: {} } : { id, t: dayKey().slice(0, 7), name: '', by: '', g: state().grade, s: {} }; };
const sumText = () => { const w = P.weekMin(prof()), ex = P.csat(state().grade); return `한 주에 <b>${hm(w)}</b>, 수능까지 모두 <b>${num(Math.round((w / 60) * ex.weeks))}시간</b>입니다.`; };
const LAST = 5;

export function join() {
  const k = J.step, [t, d, html] = STEP[k](), end = k === LAST;
  view().innerHTML = `<section class="join" data-step="${k}"><header class="jh"><button type="button" data-a="jn-back" aria-label="${J.one ? '닫기' : '이전으로'}">${icon(J.one ? 'close' : 'back')}</button>${J.one ? '<span></span>' : `<ol class="jp" aria-label="5단계 중 ${k}단계">${[1, 2, 3, 4, 5].map((i) => `<li class="${i < k ? 'on' : i === k ? 'now' : ''}"></li>`).join('')}</ol>`}${J.one || end ? '<span></span>' : `<button type="button" class="tx" data-a="jn-skip">${k === 1 ? '나중에' : '건너뛰기'}</button>`}</header>
    <div class="jb"><h1>${t}</h1>${d ? `<p>${d}</p>` : ''}${html}</div>
    <div class="jf">${end ? '<button class="btn r w" data-a="pl-make">7일 공부계획 만들기</button><button class="btn s w" data-a="jn-done">나중에 하고 문제부터 풀기</button>' : `<button class="btn w" data-a="jn-next">${J.one ? '저장하기' : '다음'}</button>`}${k === 1 && !J.one ? `<p class="note">${icon('lock')}학교, 성적, 지망은 이 기기와 내 계정에만 저장하고 다른 사람에게 보이지 않습니다. ‘기록’의 ‘목표’에서 언제든 지울 수 있습니다.</p>` : ''}</div></section>`;
}
const clean = () => { const e = $('.join [aria-invalid=true]'); if (e) { e.focus(); return false; } return true; };
/** 적던 시험 성적을 저장한다. 같은 시험이 이미 있으면 그것을 바꾼다. */
function putExam() {
  const e = J.ex; if (!e) return true;
  for (const s of KEYS) if (e.s[s] && !e.s[s].gr && e.s[s].v == null) delete e.s[s];
  const L = prof().exams, i = L.findIndex((x) => x.id === e.id || (x.t === e.t && x.name === e.name));
  if (!Object.keys(e.s).length) return i < 0;
  if (!e.name) e.name = '모의고사';
  if (i >= 0) L[i] = { ...e, id: L[i].id }; else L.push({ ...e });
  L.sort((a, b) => (a.t < b.t ? -1 : 1)); put();
  return true;
}
const sigOf = () => JSON.stringify([prof().exams, prof().want, prof().week, prof().cut]);
async function finish() {
  const one = J.one, old = J.sig; J.step = 0; J.one = false; J.ex = null;
  V.repaint(); scrollTo(0, 0);
  if (!one) return;
  toast('저장했어요.');
  if (prof().plan?.g === state().grade && sigOf() !== old) { const { v } = await ask('공부계획도 다시 짤까요?', '<p>바뀐 성적과 시간에 맞춰 오늘부터 7일을 다시 짭니다. 오늘 끝낸 것은 그대로 둡니다.</p>', [['go', '다시 짜기'], ['', '그대로 두기', 's']]); if (v === 'go') make(); }
}

/** 입력 칸에서 벗어났을 때 */
export function change(el) {
  const p = prof(), [a, b, c] = el.dataset.p.split('.'), box = $('.join .err');
  let v = el.value.trim();
  if (el.type === 'number') {
    const n = Number(v), lo = Number(el.min), hi = Number(el.max), bad = el.validity.badInput || (v !== '' && (!Number.isFinite(n) || n < lo || n > hi));
    el.setAttribute('aria-invalid', bad); if (box) { box.hidden = !$('.join [aria-invalid=true]'); box.textContent = bad ? `${lo}에서 ${hi} 사이의 수로 적어 주세요.` : box.textContent; }
    if (bad) return;
    v = v === '' ? null : n;
  }
  if (a === 'exam') { const L = P.recentExams(state().grade), x = L.find((y) => `${y.t}|${y.name}` === v), had = x && p.exams.find((y) => y.t === x.t && y.name === x.name), keep = J.ex; J.ex = had ? JSON.parse(JSON.stringify(had)) : { id: newExam().id, ...(x || { t: dayKey().slice(0, 7), name: '', by: '', g: state().grade }), s: Object.keys(keep.s).length && !p.exams.some((y) => y.id === keep.id) ? keep.s : {} }; return V.repaint(); }
  if (a === 'exname') { J.ex.name = v; return; }
  if (a === 'ex') { const e = (J.ex.s[b] ||= {}); if (c === 'gr') { e.gr = Number(v) || null; } else { e.v = v; if (v != null) { e.gr = b === 'eng' ? P.engByRaw(v) : P.gradeByPct(v); $(`[data-p="ex.${b}.gr"]`).value = e.gr; } } return; }
  if (a === 'want') { if (v) p.want[b] = Number(v); else delete p.want[b]; const all = KEYS.every((s) => p.want[s] === p.want.kor) ? p.want.kor : 0; $$('[data-a=jn-all]').forEach((x) => x.setAttribute('aria-checked', Number(x.dataset.x) === all)); }
  else if (a === 'week') { p.week[Number(b)] = Number(v); $('#o-sum').innerHTML = sumText(); }
  else p[a] = v;
  put(a);
}
/** 막대를 끄는 동안 */
export function input(el) {
  const k = el.dataset.gi, v = Number(el.value), p = prof();
  if (k === 'more') return more(v);
  if (k === 'wd') p.week.splice(0, 5, v, v, v, v, v); else p.week.splice(5, 2, v, v);
  $(`#o-${k}`).textContent = hm(v); el.setAttribute('aria-valuetext', hm(v));
  $$('.w7 select').forEach((s, i) => { if ((k === 'wd') === (i < 5)) { if (![...s.options].some((o) => Number(o.value) === v)) s.add(new Option(hm(v), v)); s.value = v; } });
  $('#o-sum').innerHTML = sumText(); put('week');
}

// ── 목표와 가능성 ─────────────────────────
/** 국·수·탐 백분위 평균의 자리: 지금 → 이대로면 → 목표. 목표가 없으면 비운다. */
function road(o) {
  const a = o.all, p = prof();
  if (!a?.cut) return '';
  const lo = Math.max(0, Math.floor((Math.min(a.avg, a.cut) - 6) / 10) * 10), x = (v) => `${Math.max(0, Math.min(100, ((v - lo) / (100 - lo)) * 100)).toFixed(2)}%`, name = p.univ ? `${esc(p.univ)}${p.major ? ` ${esc(p.major)}` : ''}` : '목표 등급 평균';
  return `<div class="road"><p class="pr"><b id="g-p">${range(a)}</b><span>${name}${a.own ? ' 합격선' : p.univ ? ', 목표 등급 평균' : ''} ${Math.round(a.cut * 10) / 10}에 닿을 가능성</span></p>
    <div class="ax" role="img" aria-label="국어, 수학, 탐구 백분위 평균. 지금 ${Math.round(a.avg)}, 이대로면 ${Math.round(a.from)}에서 ${Math.round(a.to)}, 목표 ${Math.round(a.cut)}"><i class="cut" style="left:${x(a.cut)}"></i><i class="bnd" id="g-b" style="left:${x(a.from)};width:calc(${x(a.to)} - ${x(a.from)})"></i><i class="now" style="left:${x(a.avg)}"></i></div>
    <dl class="axl"><div><dt><i class="now"></i>지금</dt><dd>${Math.round(a.avg)}</dd></div><div><dt><i class="bnd"></i>수능 때</dt><dd id="g-w">${Math.round(a.from)}~${Math.round(a.to)}</dd></div><div><dt><i class="cut"></i>목표</dt><dd>${Math.round(a.cut * 10) / 10}</dd></div></dl></div>`;
}
/** 가능성을 한두 문장으로. 낮을 때는 다음 한 걸음을 말한다. */
function words(o) {
  const a = o.all, W = Object.values(o.by).filter((x) => x.want), far = W.filter((x) => x.gap > 0).sort((x, y) => y.gap - x.gap), plus = look({ extra: 30 });
  if (!W.length && !a?.cut) return '<p>목표 등급을 고르면 과목마다 닿을 가능성을 보여 드립니다.</p>';
  const mid = a?.cut ? a.mid : Math.min(...W.map((x) => x.mid)), pick = a?.cut ? plus.all : W.length ? plus.by[W.sort((x, y) => x.mid - y.mid)[0].s] : null;
  const up = pick ? `하루 30분을 더 하면 ${a?.cut ? '' : `${nm(pick.s)} 목표에 닿을 가능성이 `}${range(pick)}입니다.` : '', gap = far.length ? `목표까지 가장 먼 과목은 ${far.slice(0, 2).map((x) => `${nm(x.s)}(${x.s === 'eng' ? '원점수' : '백분위'} ${Math.max(1, x.wantVal - x.val)}점)`).join(', ')}입니다.` : '모든 과목이 이미 목표 등급 안에 있습니다. 수능까지 지키는 것이 일입니다.';
  return `<p>${mid >= 70 ? '이 속도면 닿을 가능성이 높습니다.' : mid >= 40 ? '반반입니다. 하루 공부 시간이 결과를 가릅니다.' : '아직 거리가 있지만 남은 시간도 깁니다.'} ${gap} ${mid < 95 ? up : ''}</p>`;
}
const nine = (x) => `<div class="nine" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => `<i class="${g === x.now ? 'mid' : g >= Math.min(x.will, x.now) && g <= Math.max(x.will, x.now) ? 'in' : ''} ${g === x.want ? 'want' : ''}">${g}</i>`).join('')}</div>`;
const unitOf = (s) => (s === 'eng' ? '원점수' : '백분위');
function subjects(o) {
  const L = Object.values(o.by), miss = KEYS.filter((s) => !o.by[s]);
  return `<ul class="list gs">${L.map((x) => `<li data-s="${x.s}"><div class="gt"><strong>${dot(x.s)}${nm(x.s)}</strong><b class="gp">${x.want ? range(x) : '목표 없음'}</b></div>${nine(x)}<small>지금 ${x.now}등급(${x.est ? '앱 풀이로 어림' : `${unitOf(x.s)} ${x.val}`}), <span class="gw">이대로면 ${x.will}등급</span>${x.want ? `, 목표 ${x.want}등급` : ''}</small></li>`).join('')}</ul><p class="nl"><span><i class="mid"></i>지금</span><span><i class="in"></i>이대로면</span><span><i class="want"></i>목표</span></p>${miss.length ? `<p class="note">${jo(miss.map(nm).join(', '), '은', '는')} 성적이 없어 뺐습니다. 모의고사 성적을 넣거나 10문항을 풀면 나옵니다.</p>` : ''}`;
}
let extra = 0;
function more(v) {
  extra = v; const o = look({ extra: v }), a = o.all;
  $('#o-more').textContent = v ? `${hm(v)} 더` : '지금 그대로';
  $('[data-gi=more]').setAttribute('aria-valuetext', v ? `${hm(v)} 더` : '지금 그대로');
  if (a?.cut) { $('#g-p').textContent = range(a); const lo = Math.max(0, Math.floor((Math.min(a.avg, a.cut) - 6) / 10) * 10), x = (y) => ((y - lo) / (100 - lo)) * 100, b = $('#g-b'); b.style.left = `${x(a.from)}%`; b.style.width = `${x(a.to) - x(a.from)}%`; $('#g-w').textContent = `${Math.round(a.from)}~${Math.round(a.to)}`; }
  for (const x of Object.values(o.by)) { const li = $(`.gs [data-s=${x.s}]`); if (x.want) $('.gp', li).textContent = range(x); $('.gw', li).textContent = `이대로면 ${x.will}등급`; $('.nine', li).outerHTML = nine(x); }
  $('[data-a=gl-more]').hidden = !v;
}
export function goal() {
  extra = 0;
  const p = prof(), g = state().grade, ex = P.csat(g), o = look(), nx = P.nextExams(g)[0], ms = nx && o ? P.milestone(p, g, nx.at, new Date(), est()) : null, gp = P.gpaPath(p, g), L = [...p.exams].reverse(), hasW = o && Object.values(o.by).some((x) => x.want), k = p.plan?.g === g ? P.kept(p.plan) : null;
  const dday = `<p class="dd"><b>${num(ex.left)}일</b><span>${ex.year}학년도 수능 ${ex.at.getFullYear()}년 ${md(ex.key)}${ex.sure ? '' : ' 예상'}</span></p>`;
  const cell = (x, s) => (x.s[s] ? `${x.s[s].gr ?? ''}${x.s[s].v != null ? `<small>${x.s[s].v}</small>` : ''}` : '');
  return `<section class="hero gh">${dday}${any() || p.school ? skins.goalTop(p) : ''}${o ? `<div class="gl">${road(o)}${words(o)}${hasW ? `<label class="rg"><span>하루 공부 시간을</span><output id="o-more">지금 그대로</output><input type="range" min="0" max="180" step="15" value="0" data-gi="more" aria-valuetext="지금 그대로"></label><button class="btn w" data-a="gl-more" hidden>이만큼 더 하는 계획으로 바꾸기</button>` : ''}</div>` : ''}</section>${!any() ? `<section class="sec"><h2>목표를 넣으면 길이 보입니다</h2><p style="margin:8px 0 14px">최근 모의고사 성적과 지망 대학, 목표 등급을 넣으면 닿을 가능성과 다음 시험에서 받을 점수를 셈하고 7일 공부계획을 짜 드립니다.</p><button class="btn r w" data-a="jn-open">목표 넣기</button></section>` : ''}
    ${o ? `<section class="sec"><h2>과목별 가능성</h2>${subjects(o)}${k?.rate != null && k.rate < 1 && hasW ? `<p class="note">지난 계획은 잡은 시간의 ${Math.round(k.rate * 100)}%를 지켰습니다. 위 값은 정한 시간을 모두 지킬 때입니다.</p>` : ''}</section>` : any() ? '<section class="sec"><p>모의고사 성적을 넣거나 과목마다 10문항을 풀면 목표에 닿을 가능성이 나옵니다.</p></section>' : ''}
    ${ms && Object.keys(ms).length ? `<section class="sec"><h2>${nx.y}년 ${nx.name}에서 받을 점수</h2><p>${nx.m}월까지 이만큼 받으면 목표로 가는 길 위에 있습니다.</p><table class="gtb"><thead><tr><th></th>${Object.keys(ms).map((s) => `<th scope="col">${sh(s)}</th>`).join('')}</tr></thead><tbody><tr><th scope="row">지금</th>${Object.keys(ms).map((s) => `<td>${o.by[s].val}</td>`).join('')}</tr><tr class="t"><th scope="row">다음</th>${Object.entries(ms).map(([, v]) => `<td>${v}</td>`).join('')}</tr></tbody></table><p class="note">영어는 원점수, 나머지는 백분위입니다.</p></section>` : ''}
    ${any() || p.school ? `<section class="sec"><h2>모의고사 성적</h2>${L.length ? `<div class="scx"><table class="gtb ex"><thead><tr><th scope="col">시험</th>${KEYS.map((s) => `<th scope="col">${sh(s)}</th>`).join('')}</tr></thead><tbody>${L.map((x) => `<tr><th scope="row"><button data-a="ex-edit" data-id="${esc(x.id)}">${x.t.slice(2, 4)}년 ${esc(x.name)}</button></th>${KEYS.map((s) => `<td>${cell(x, s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="note">큰 숫자는 등급, 작은 숫자는 백분위(영어는 원점수)입니다. 시험 이름을 누르면 고치거나 지울 수 있습니다.</p>` : '<p>아직 넣은 성적이 없습니다.</p>'}<button class="btn s w" data-a="ex-add">성적 더하기</button></section>
    ${gp ? `<section class="sec"><h2>내신</h2><p>${gpaText(gp, p)}</p></section>` : ''}
    <section class="sec"><h2>내 정보</h2><ul class="list"><li><div><strong>${p.school ? esc(p.school) : '학교를 넣지 않았습니다'}</strong><small>${p.gpa ? `내신 평균 ${p.gpa}등급 (${p.gpaSys === 9 ? 9 : 5}등급제)` : '내신을 넣지 않았습니다'}</small></div><button class="btn s sm" data-a="jn-edit" data-x="1" aria-label="학교와 내신 고치기">고치기</button></li>
      <li><div><strong>${p.univ ? `${esc(p.univ)} ${esc(p.major)}` : '지망 대학을 넣지 않았습니다'}</strong><small>${KEYS.some((s) => p.want[s]) ? `목표 ${KEYS.filter((s) => p.want[s]).map((s) => `${nm(s)} ${p.want[s]}`).join(', ')}등급` : '목표 등급을 넣지 않았습니다'}</small></div><button class="btn s sm" data-a="jn-edit" data-x="3" aria-label="지망과 목표 고치기">고치기</button></li>
      <li><div><strong>한 주 ${hm(P.weekMin(p))} 공부</strong><small>평일 ${hm(p.week[0])}, 토요일 ${hm(p.week[5])}</small></div><button class="btn s sm" data-a="jn-edit" data-x="4" aria-label="공부 시간 고치기">고치기</button></li>
      <li><div><strong>목표 정보 지우기</strong><small>${where}에만 있습니다. 다른 사람에게 보이지 않습니다</small></div><button class="btn s sm" data-a="gl-wipe">지우기</button></li></ul></section>` : ''}
    ${o ? `<section class="sec"><details class="what"><summary>가능성은 어떻게 셈하나요?</summary><p>최근 모의고사 세 번의 등급과 백분위로 지금 자리를 정하고(새 시험에 무게를 더 둡니다), 수능까지 남은 공부 시간을 과목에 나누어 점수가 오를 만큼을 더합니다. 처음에는 빨리 오르고 갈수록 천천히 오른다고 봅니다.</p><p>범위는 시간의 효과가 가정보다 작을 때와 클 때이고, 시험마다 점수가 흔들리는 폭도 넣었습니다. 수시, 대학별 반영 비율, 가산점, 그해 경쟁률은 넣지 않았습니다.</p><p>${HOW}</p></details></section>` : ''}`;
}
function gpaText(x, p) {
  const f = (v) => (Math.floor(v * 100) / 100).toFixed(2).replace(/0$/, '');
  if (!p.gpa || !x.done) return `목표 내신은 평균 ${p.gpaWant}등급입니다. 3학년 1학기까지 ${x.left}학기가 남았습니다.${p.gpa ? '' : ' 지금 내신을 넣으면 남은 학기에 필요한 등급을 셈합니다.'}`;
  if (!x.left) return `3학년 1학기까지 내신이 끝났습니다. 평균 ${p.gpa}등급으로 목표 ${p.gpaWant}등급${x.ok ? '을 지켰습니다' : `보다 ${f(p.gpa - p.gpaWant)} 모자랍니다. 수능 위주로 준비하는 편이 낫습니다`}.`;
  if (p.gpa <= p.gpaWant) return `평균 ${p.gpa}등급으로 이미 목표 ${p.gpaWant}등급 안에 있습니다. ${x.need >= (p.gpaSys === 9 ? 9 : 5) ? '남은 학기에 크게 흔들리지만 않으면 지킵니다.' : `남은 ${x.left}학기 평균이 ${f(x.need)}등급까지 내려가도 목표를 지킵니다.`}`;
  if (x.ok) return `평균 ${p.gpa}등급에서 목표 ${p.gpaWant}등급까지 가려면 남은 ${x.left}학기에 평균 <b>${f(x.need)}등급</b>이 필요합니다.`;
  return `남은 ${x.left}학기를 모두 1등급으로 채우면 평균 <b>${f(x.best)}등급</b>입니다. 목표 ${p.gpaWant}등급보다 이 값을 새 목표로 잡아 보세요.`;
}

// ── 전 과목 심층 리포트 ─────────────────────────
const why = (c) => (c.k === 'trap' ? `${c.c === c.bad ? `틀린 ${c.bad}문항이 모두` : `틀린 ${c.bad}문항 중 ${c.c}문항이`} ‘${esc(c.t)}’ 함정입니다.` : c.k === 'rush' ? `틀린 ${c.bad}문항 중 ${c.c}문항은 서둘러 답했습니다.` : c.k === 'gap' ? `오래 붙잡고도 ${c.c}문항을 틀려 개념부터 다시 볼 곳입니다.` : '');
const fix = (c) => ({ trap: '해설에서 그 함정이 나온 줄을 먼저 읽고 푸세요.', rush: '답을 고른 뒤 근거 한 줄을 짚고 넘어가세요.', gap: '개념 카드를 읽고 쉬운 난도부터 다시 푸세요.' })[c.k] || '쉬운 난도부터 다시 푸세요.';
const lag = (e) => { const d = Math.round(e.exp - e.ok); return d >= 1 ? `비슷한 실력이면 ${Math.round(e.exp)}문항쯤 맞힙니다.` : ''; };
const f1 = (v) => v.toFixed(1);
function trend(L) {
  const W = 340, H = 118, x = (k) => 30 + (5 - k) * 58, y = (p) => 12 + (5 - p) * 21, pt = L.filter((t) => t.pos != null);
  if (pt.length < 2) return '<p>2주 넘게 풀면 실력이 움직인 모양이 나옵니다.</p>';
  return `<figure class="path"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${pt.map((t) => `${t.k ? `${t.k}주 전` : '이번 주'} ${f1(t.pos)}단계`).join(', ')}">${[1, 2, 3, 4, 5].map((l) => `<line class="g" x1="24" x2="${W - 8}" y1="${y(l)}" y2="${y(l)}"/><text x="16" y="${y(l) + 4}" text-anchor="end">${l}</text>`).join('')}<polyline class="ln" points="${pt.map((t) => `${x(t.k)},${y(t.pos).toFixed(1)}`).join(' ')}"/>${pt.map((t, i) => `<circle class="${i === pt.length - 1 ? 'ok' : 'pt'}" cx="${x(t.k)}" cy="${y(t.pos).toFixed(1)}" r="${i === pt.length - 1 ? 6 : 3.5}"/>`).join('')}${L.map((t) => `<text x="${x(t.k)}" y="${H - 2}" text-anchor="middle">${t.k ? `${t.k}주 전` : '이번 주'}</text>`).join('')}<text class="v" x="${x(0)}" y="${(y(pt.at(-1).pos) + (pt.at(-1).pos > 4.2 ? 22 : -10)).toFixed(1)}" text-anchor="middle">${f1(pt.at(-1).pos)}</text></svg></figure>`;
}
export function report(s) {
  const R = V.rep(), pr = prof(), N = KEYS.reduce((a, k) => a + R[k].n, 0), on = KEYS.filter((k) => R[k].enough), top = P.priorities(R, pr, 5), r = R[s], x = (p) => ((p - 1) / 4) * 100;
  if (!on.length) return `<section class="hero rh"><h2 class="big">${N ? '조금만 더 풀면 리포트가 나옵니다' : '과목마다 10문항으로 진단합니다'}</h2><p style="margin:8px 0 14px">과목마다 10문항부터 단원, 유형, 난도, 시간, 함정을 뜯어봅니다. 하루에 한 과목씩 풀어도 됩니다.</p><ul class="bars">${KEYS.map((k) => `<li><span>${dot(k)}${nm(k)}</span><span class="tr"><i style="width:${Math.min(100, R[k].n * 10)}%"></i></span><span>${R[k].n} / 10문항</span></li>`).join('')}</ul><button class="btn r w" style="margin-top:16px" data-a="diag" data-s="${KEYS.find((k) => !R[k].enough)}">${nm(KEYS.find((k) => !R[k].enough))} ${10 - R[KEYS.find((k) => !R[k].enough)].n}문항 진단 시작</button></section>`;
  const miss = KEYS.filter((k) => !R[k].enough), F = P.findings(r), bad = r.bad - r.quad.fastBad - r.quad.slowBad, bar = (t, n, max, txt) => `<li><span>${t}</span><span class="tr"><i style="width:${max ? Math.max(n ? 3 : 0, (n / max) * 100) : 0}%"></i></span><span>${txt}</span></li>`;
  const uRow = (u, btn) => `<li><div><strong>${esc(u.k)}</strong><small>${u.n}문항 중 ${u.ok}문항 맞힘. ${lag(u)} ${why(P.cause(u))}</small></div>${btn ? `<button class="btn s sm" data-a="unit" data-s="${s}" data-u="${esc(u.k)}">5문항</button>` : ''}</li>`;
  const tw = r.types.filter((t) => t.n >= 3 && t.lag < -0.06).slice(0, 4), sk = r.strong.slice(0, 3);
  return `<section class="hero rh"><h2 class="big">${top.length ? `먼저 손볼 곳은 ${nm(top[0].s)} ‘${esc(top[0].u)}’입니다` : '뚜렷하게 약한 단원이 없습니다'}</h2><div class="seg" role="radiogroup" aria-label="과목">${KEYS.map((k) => `<button role="radio" aria-checked="${s === k}" data-a="set" data-v="rec" data-k="s" data-x="${k}">${sh(k)}</button>`).join('')}</div>${unitArt(s, r)}</section>
    <section class="sec"><h2>먼저 손볼 순서</h2><p>${num(N)}문항을 풀어 ${Math.round((KEYS.reduce((a, k) => a + R[k].ok, 0) / N) * 100)}%를 맞혔습니다.${top.length ? '' : ' 난도를 한 단계 올리거나 안 풀어 본 단원을 여세요.'}</p>
    ${top.length ? `<ol class="list pri">${top.map((t, i) => `<li><div><strong>${dot(t.s)}${nm(t.s)} ${esc(t.u)}</strong><small>${t.n}문항 중 ${t.ok}문항 맞힘. ${why(t.why)} ${top.findIndex((y) => y.why.k === t.why.k) === i ? fix(t.why) : ''}</small></div><button class="btn s sm" data-a="unit" data-s="${t.s}" data-u="${esc(t.u)}">5문항</button></li>`).join('')}</ol><button class="btn r w" data-a="pl-make">${pr.plan?.g === state().grade ? '이 순서로 계획 다시 짜기' : '이 순서로 7일 계획 짜기'}</button>` : ''}</section>
    <section class="sec"><h2>과목마다 지금 자리</h2><p class="note">점은 절반쯤 맞힐 수 있는 난도, 띠는 그 범위입니다. 문항을 많이 풀수록 좁아집니다.</p><div class="pos5"><div class="pt" aria-hidden="true"><span></span><span class="tk">${[1, 2, 3, 4, 5].map((l) => `<i style="left:${x(l)}%">${l === 1 || l === 3 || l === 5 ? LEVELS[l].name : ''}</i>`).join('')}</span></div>${KEYS.map((k) => { const y = R[k], d = y.trend[5].pos != null && y.trend[4].pos != null ? y.trend[5].pos - y.trend[4].pos : 0; return `<button data-a="rp-s" data-x="${k}" aria-label="${nm(k)} 자세히 보기. ${y.enough ? `난도 ${f1(y.pos)}단계, ${y.n}문항 중 ${y.ok}문항 맞힘` : `${y.n}문항 풂`}"><span class="nm">${dot(k)}${nm(k)}</span><span class="tk">${y.enough ? `<i class="bd" style="left:${x(y.lo)}%;width:${x(y.hi) - x(y.lo)}%"></i><i class="dt" style="left:${x(y.pos)}%"></i>` : `<em>${10 - y.n}문항 더</em>`}</span><small>${y.n ? `${y.n}문항, ${Math.round(y.rate * 100)}% 맞힘${Math.abs(d) >= 0.1 ? `, 지난주보다 ${f1(Math.abs(d))}단계 ${d > 0 ? '오름' : '내림'}` : ''}` : '아직 안 풂'}</small></button>`; }).join('')}</div>${miss.length ? `<button class="btn s w" data-a="diag" data-s="${miss[0]}">${nm(miss[0])} ${10 - R[miss[0]].n}문항 진단하기</button>` : ''}</section>
    <section class="sec" id="rp-one"><h2>${nm(s)} 뜯어보기</h2><div class="seg" role="radiogroup" aria-label="과목">${KEYS.map((k) => `<button role="radio" aria-checked="${s === k}" data-a="set" data-v="rec" data-k="s" data-x="${k}">${sh(k)}</button>`).join('')}</div>
    ${!r.enough ? `<p style="margin:14px 0">${jo(nm(s), '은', '는')} ${r.n}문항을 풀었습니다. 10문항부터 뜯어볼 수 있습니다.</p><button class="btn s" data-a="diag" data-s="${s}">${nm(s)} ${10 - r.n}문항 진단하기</button></section>` : `${F.length ? `<ul class="fd">${F.map((f) => `<li class="${f.good ? 'g' : ''}"><b>${f.good ? '잘하는 점' : '볼 점'}</b><span>${esc(f.t)}</span></li>`).join('')}</ul>` : '<p style="margin-top:14px">크게 튀는 점이 없습니다. 지금 난도를 이어 가세요.</p>'}</section>
    <div class="two"><section class="sec"><h2>난도별 정답률</h2><ul class="bars ex">${r.level.map((l) => `<li><span>${l.lv} ${LEVELS[l.lv].name}</span><span class="tr"><i style="width:${l.n ? Math.max(3, (l.ok / l.n) * 100) : 0}%"></i>${l.n ? `<u style="left:${l.exp * 100}%"></u>` : ''}</span><span>${l.n ? `${l.ok} / ${l.n}` : '없음'}</span></li>`).join('')}</ul><p class="note">세로줄은 같은 실력에서 기대되는 정답률입니다. 막대가 못 미치면 실수나 빈틈이 있는 난도입니다.</p></section>
    <section class="sec"><h2>약한 단원</h2>${r.weak.length ? `<ul class="list">${r.weak.slice(0, 5).map((u) => uRow(u, 1)).join('')}</ul>` : '<p>세 문항 넘게 푼 단원 가운데 약한 곳이 없습니다.</p>'}${sk.length ? `<p class="note">잘하는 단원: ${sk.map((u) => `${esc(u.k)}(${u.n}문항 중 ${u.ok})`).join(', ')}</p>` : ''}</section>
    <section class="sec"><h2>약한 유형</h2>${tw.length ? `<ul class="list">${tw.map((u) => uRow(u, 1)).join('')}</ul>` : '<p>세 문항 넘게 푼 유형 가운데 약한 것이 없습니다.</p>'}</section>
    <section class="sec"><h2>틀릴 때 쓴 시간</h2>${r.bad ? `<ul class="bars">${bar('서둘러 틀림', r.quad.fastBad, r.bad, `${r.quad.fastBad}문항`)}${bar('제때 풀고 틀림', bad, r.bad, `${bad}문항`)}${bar('오래 걸려 틀림', r.quad.slowBad, r.bad, `${r.quad.slowBad}문항`)}</ul><p class="note">서두름은 권장 시간의 절반쯤, 오래 걸림은 1.35배 넘게 쓴 경우입니다. 한 문항에 평균 ${dur(r.avgSec)}를 썼고 권장 시간의 ${Math.round(r.time * 100)}%입니다.</p>` : '<p>아직 틀린 문항이 없습니다.</p>'}</section>
    <section class="sec"><h2>자주 빠지는 함정</h2>${r.traps.length ? `<ul class="bars">${r.traps.slice(0, 5).map(([t, c]) => bar(esc(t), c, r.traps[0][1], `${c}번`)).join('')}</ul>` : '<p>오답을 고른 적이 없습니다.</p>'}</section>
    <section class="sec"><h2>실력이 움직인 모양</h2>${trend(r.trend)}</section></div>
    ${r.fresh.length ? `<section class="sec"><details class="what"><summary>아직 안 풀어 본 단원 ${r.fresh.length}개</summary><div class="chips">${r.fresh.map((u) => `<button data-a="unit" data-s="${s}" data-u="${esc(u)}">${esc(u)}</button>`).join('')}</div></details></section>` : ''}`}
    <section class="sec"><p class="note">앱에서 푼 기록만으로 셈했습니다. 난도가 잠정이라 단계와 기대 정답률은 참고용입니다.</p></section>`;
}

// ── 7일 공부계획 ─────────────────────────
let day = '';
const mine = () => { const p = prof().plan; return p?.g === state().grade ? p : null; };
const blocks = (pl) => pl.days.flatMap((d) => d.blocks);
const find = (id) => { for (const d of mine()?.days || []) { const b = d.blocks.find((x) => x.id === id); if (b) return [b, d]; } return []; };
export const blockOf = (id) => find(id)[0];
const title = (b) => (b.k === 'rev' ? '오늘 복습' : `${nm(b.s)} ${b.k === 'weak' || b.k === 'next' ? b.u[0] : P.KIND[b.k]}`);
const desc = (b) => `${b.k === 'weak' || b.k === 'next' ? `${P.KIND[b.k]}, ` : ''}${b.min}분${b.n ? `, ${b.n}문항` : ''}${b.lv ? `, 난도 ${b.lv.join('·')}` : ''}`;
const say = (b) => (b.k === 'weak' ? (b.why && why(b.why)) || `${b.m}문항 중 ${b.ok}문항을 맞힌 단원입니다.` : b.k === 'next' ? '아직 풀지 않은 단원입니다.' : b.k === 'rev' ? '틀렸거나 헷갈린 문제를 다시 풉니다.' : b.k === 'irt' ? '맞힐수록 어려워집니다. 지금 실력을 잽니다.' : b.k === 'mock' ? '시간을 재고 한 과목을 끝까지 풉니다.' : '여러 단원의 유형을 섞어 풉니다.');
export function make(quiet) {
  const p = prof(), pl = mine();
  p.plan = P.makePlan(p, V.rep(), state().grade, { due: V.due(), old: pl, est: est() });
  day = ''; J.step = 0; J.one = false; put('plan'); V.go('plan');
  if (!quiet) toast('오늘부터 7일 계획을 짰어요.');
}
/** 계획의 할 일을 끝냈다고 적는다. 풀이 화면이 결과에 보일 글을 돌려준다. */
export function finishBlock(id) {
  const [b, d] = find(id); if (!b) return '';
  mine().done[id] = Date.now(); put('plan');
  const n = d.blocks.length, k = d.blocks.filter((x) => mine().done[x.id]).length, today = d.d === dayKey();
  return `공부계획에 끝냄으로 표시했습니다. ${today ? '오늘' : md(d.d)} 할 일 ${n}개 가운데 ${k}개를 끝냈습니다.`;
}
export const nextBlock = () => { const pl = mine(), t = dayKey(), d = pl?.days.find((x) => x.d === t); return d?.blocks.find((b) => !pl.done[b.id]) || null; };
const bub = (pl, b) => `<button class="ckb" data-a="pl-done" data-id="${b.id}" aria-pressed="${!!pl.done[b.id]}" aria-label="${esc(title(b))} 끝냄으로 표시"><i></i></button>`;
const row = (pl, b) => `<li data-b="${b.id}">${bub(pl, b)}<button class="bt" data-a="pl-edit" data-id="${b.id}"><strong>${b.s ? dot(b.s) : ''}${esc(title(b))}</strong><small>${desc(b)}</small><small>${say(b)}</small></button><button class="btn s sm" data-a="pl-go" data-id="${b.id}">시작</button></li>`;
const sums = (pl) => { const all = blocks(pl).reduce((a, b) => a + b.min, 0), ok = blocks(pl).filter((b) => pl.done[b.id]).reduce((a, b) => a + b.min, 0); return ok ? `7일 ${hm(all)} 가운데 <b>${hm(ok)}</b>을 끝냈습니다.` : `7일 동안 <b>${hm(all)}</b>입니다.`; };
export function plan() {
  const pl = mine(), g = state().grade, ex = P.csat(g), st = P.stage(ex.weeks), t = dayKey(), names = ['개념 채우기', '유형 넓히기', '실전 감각'];
  const era = `<section class="sec"><h2>지금은 ${st.name} 시기</h2><p>${st.desc} 수능까지 ${num(ex.left)}일 남았습니다.</p><ol class="era" aria-label="수능까지의 시기">${names.map((n, i) => `<li class="${i < st.i ? 'on' : i === st.i ? 'now' : ''}" ${i === st.i ? 'aria-current="step"' : ''}>${n}</li>`).join('')}</ol></section>`;
  if (!pl) return `${era}<section class="sec"><h2>7일 공부계획</h2><p style="margin:8px 0 14px">요일마다 공부할 시간을 25분 안팎으로 나누고, 약한 단원을 이틀이나 사흘 간격으로 다시 넣습니다. 목표와 차이가 큰 과목에 시간을 더 줍니다.</p><p>지금 정한 시간은 한 주 ${hm(P.weekMin(prof()))}입니다.</p><div class="row-btns" style="margin-top:16px"><button class="btn r w" data-a="pl-make">7일 계획 만들기</button><button class="btn s w" data-a="jn-edit" data-x="4">공부 시간 바꾸기</button></div></section>`;
  const k = P.kept(pl, t), D = pl.days.find((d) => d.d === day) || pl.days.find((d) => d.d === t) || pl.days[0];
  day = D.d;
  const w = weekModel();
  return `<section class="hero wh">${k.over ? `<h2>${md(pl.from)}부터 7일이 끝났습니다</h2><p>잡은 시간의 ${Math.round((k.rate || 0) * 100)}%를 지켰습니다. 그동안 푼 기록으로 다음 7일을 짭니다.</p><button class="btn r w" style="margin-top:12px" data-a="pl-make">다음 7일 계획 만들기</button>` : `<h2>${md(pl.from)}부터 ${md(pl.to)}까지</h2><p id="pl-sum">${sums(pl)}</p>${k.late ? `<div class="tip" style="margin-top:12px"><p>지난 할 일 ${k.late}개가 남았습니다. 오늘부터 다시 짜면 남은 날에 나누어 들어갑니다.</p><button class="btn" data-a="pl-make">오늘부터 다시 짜기</button></div>` : ''}`}
    ${skins.week(w)}</section>
    <section class="sec day"><h2>${D.d === t ? '오늘' : `${md(D.d)} ${WD[D.wd]}요일`} ${D.blocks.length ? hm(D.blocks.reduce((a, b) => a + b.min, 0)) : '쉬는 날'}</h2>${D.blocks.length ? `<ul class="pb">${D.blocks.map((b) => row(pl, b)).join('')}</ul><p class="note">할 일 이름을 누르면 다른 날로 옮기거나 뺄 수 있습니다. 왼쪽 칸은 앱 밖에서 공부했을 때 직접 칠하세요.</p>` : '<p>공부 시간을 0분으로 정한 날입니다. 푹 쉬세요.</p>'}</section>
    <section class="sec"><div class="row-btns"><button class="btn s" data-a="pl-make">오늘부터 다시 짜기</button><button class="btn s" data-a="jn-edit" data-x="4">공부 시간 바꾸기</button></div></section>${era}`;
}
/** 칠한 표시만 바꾼다(화면을 다시 그리면 칠하는 움직임이 끊긴다) */
function toggle(id, b) {
  const pl = mine(), on = !pl.done[id]; pl.done[id] = on ? Date.now() : 0; put('plan'); // 0으로 남겨야 다른 기기의 옛 표시가 되살아나지 않는다
  b.setAttribute('aria-pressed', on); $(`[data-seg="${id}"]`)?.classList.toggle('on', on);
  if ($('#pl-sum')) $('#pl-sum').innerHTML = sums(pl);
  if (on && sel === id) sel = '';
  const m = todayModel(); skins.ticked(m, weekModel()); $$('[data-a=tk]').forEach((e) => e.setAttribute('aria-pressed', e.dataset.id === m.sel)); if ($('.th .todo')) $('.th .todo').outerHTML = m.todo;
}
/** 오늘 탭 맨 위: 수능까지 남은 날과 목표 가능성 */
function dline() {
  const ex = P.csat(state().grade), o = any() ? look() : null, chev = icon('go');
  if (!any() && !mine()) return `<button class="dline" data-a="jn-open"><b>수능까지 ${num(ex.left)}일</b><span>목표 넣고 계획 받기</span>${chev}</button>`;
  return `<button class="dline" data-a="rec-go" data-x="goal"><b>수능까지 ${num(ex.left)}일</b><span>${o?.all?.cut ? `목표 가능성 <b>${range(o.all)}</b>` : ''}</span>${chev}</button>`;
}
/** 고른 할 일(없으면 다음 할 일) 상자 */
function todo(id) {
  const pl = mine(), d = today(), box = (t, m, b) => `<div class="todo"><div><strong>${t}</strong><small>${m}</small></div>${b}</div>`;
  if (!pl && !any()) return '';
  if (!d) return box(pl ? '지난 7일이 끝났습니다' : '7일 공부계획이 아직 없습니다', pl ? '그동안 푼 기록으로 다음 계획을 짭니다' : '약한 단원과 목표에 맞춰 짜 드립니다', '<button class="btn sm" data-a="pl-make">계획 만들기</button>');
  if (!d.blocks.length) return box('오늘은 쉬는 날입니다', '계획에서 0분으로 정했습니다', '<button class="btn s sm" data-a="rec-go" data-x="plan">계획 보기</button>');
  const n = d.blocks.filter((b) => pl.done[b.id]).length, x = d.blocks.find((b) => b.id === id) || nextBlock();
  return `<div class="todo"><button class="prg" data-a="rec-go" data-x="plan" aria-label="오늘 할 일 ${d.blocks.length}개 중 ${n}개 끝냄. 계획 보기"><small>오늘 ${d.blocks.length}개 중 ${n}개 끝냄</small><small>계획 보기</small></button>${x ? `<div><strong>${esc(title(x))}</strong><small>${desc(x)}</small><small>${pl.done[x.id] ? '끝낸 일입니다. 한 번 더 풀 수 있습니다.' : say(x)}</small></div><button class="btn sm" data-a="pl-go" data-id="${x.id}">시작</button>` : '<div><strong>오늘 계획을 모두 끝냈습니다</strong><small>더 풀고 싶으면 아래에서 고르세요</small></div><button class="btn s sm" data-a="rec-go" data-x="plan">내일 보기</button>'}</div>`;
}

// ── 인터페이스마다 다른 큰 그림에 넘겨줄 값 ─────────────────────────
let sel = '', selU = '';
const short = (b) => (b.k === 'rev' ? '오늘 복습' : b.k === 'weak' || b.k === 'next' ? b.u[0] : P.KIND[b.k]);
const item = (pl, b) => ({ id: b.id, s: b.s, t: short(b), min: b.min, done: !!pl.done[b.id] });
const today = () => mine()?.days.find((x) => x.d === dayKey());
/** 오늘 공부한 구간(하루 가운데 분). 푼 기록은 문항마다 쓴 시간으로, 직접 표시한 할 일은 잡은 시간만큼 */
function study() {
  const t0 = new Date(new Date().setHours(0, 0, 0, 0)).getTime(), out = []; let end = Infinity;
  for (const r of me().rec.filter((x) => x[0] >= t0).reverse()) { const b = Math.min(r[0], end), a = Math.max(t0, b - Math.max(5, r[5] || 0) * 1000); if (b <= t0) break; out.push([r[2], a, b]); end = a; }
  const pl = mine(); let e = Infinity;
  for (const b of (today()?.blocks || []).filter((x) => pl.done[x.id]).sort((x, y) => pl.done[y.id] - pl.done[x.id])) {
    const z = Math.min(pl.done[b.id], e), a = Math.max(t0, z - b.min * 60e3), did = out.reduce((n, [s, x, y]) => n + ((!b.s || s === b.s) && y > a && x < z ? Math.min(y, z) - Math.max(x, a) : 0), 0);
    if (did < (z - a) * 0.15 && z > t0) { out.push([b.s, a, z]); e = a; }
  }
  return out.map(([s, a, b]) => ({ s, a: (a - t0) / 60e3, b: (b - t0) / 60e3 })).sort((x, y) => x.a - y.a);
}
export function todayModel() {
  const pl = mine(), L = (today()?.blocks || []).map((b) => item(pl, b)), n = new Date(), o = look(), quick = {}, nx = nextBlock();
  if (!L.some((b) => b.id === sel)) sel = nx?.id || '';
  for (const r of me().rec) if (dayKey(new Date(r[0])) === dayKey()) quick[r[2]] = (quick[r[2]] || 0) + 1;
  const sum = (f) => L.reduce((a, b) => a + (f(b) ? b.min : 0), 0), done = L.filter((b) => b.done).length, p = prof();
  return { left: P.csat(state().grade).left, date: { m: n.getMonth() + 1, d: n.getDate(), wd: (n.getDay() + 6) % 7 }, blocks: L, sel, by: o?.by || {}, odds: any() && o?.all?.cut ? o.all : null, name: p.univ ? `${p.univ} ${p.major}`.trim() : '목표 등급 평균', min: sum(() => 1), doneMin: sum((b) => b.done), study: study(), quick,
    week: pl ? blocks(pl).filter((b) => pl.done[b.id]).map((b) => b.s) : [], memo: !L.length ? '오늘은 가볍게 다섯 문항!' : done === L.length ? '오늘 칸을 다 채웠다!' : done ? `${done}개 끝. 다음은 ${nx.s ? sh(nx.s) : '복습'}!` : '첫 칸부터 색칠하러 가자.', top: dline(), todo: todo(sel) };
}
function weekModel() {
  const pl = mine(), t = dayKey(); if (!pl) return null;
  return { sel: day, days: pl.days.map((d) => { const n = d.blocks.length, o = d.blocks.filter((b) => pl.done[b.id]).length; return { d: d.d, wd: d.wd, num: Number(d.d.slice(8)), today: d.d === t, past: d.d < t, min: d.blocks.reduce((a, b) => a + b.min, 0), set: prof().week[d.wd], say: `${md(d.d)} ${WD[d.wd]}요일${d.d === t ? ', 오늘' : ''}, ${n ? `할 일 ${n}개 중 ${o}개 끝냄` : '쉬는 날'}`, blocks: d.blocks.map((b) => item(pl, b)) }; }) };
}
/** 리포트의 큰 그림에 세울 단원 여섯 개: 약한 단원을 먼저 넣고, 나머지는 많이 푼 순서 */
function unitArt(s, r) {
  if (!r.enough) return `<p>${jo(nm(s), '은', '는')} 아직 ${r.n}문항을 풀었습니다. 10문항부터 단원마다 견줄 수 있습니다.</p><button class="btn w" data-a="diag" data-s="${s}">${nm(s)} ${10 - r.n}문항 진단하기</button>`;
  const W = r.weak.slice(0, 3), U = [...W, ...r.units.filter((u) => !W.includes(u)).sort((a, b) => b.n - a.n).slice(0, 6 - W.length)].sort((a, b) => a.k.localeCompare(b.k, 'ko')), lv = Object.fromEntries(U.map((u) => [u.k, [0, 0, 0, 0, 0].map(() => [0, 0])]));
  for (const x of me().rec) if (x[2] === s && lv[x[7]]) { lv[x[7]][x[3] - 1][0] += x[4]; lv[x[7]][x[3] - 1][1]++; }
  if (!U.some((u) => u.k === selU)) selU = (W[0] || U[0]).k;
  return `${skins.report({ s, sel: selU, U: U.map((u) => ({ k: u.k, n: u.n, ok: u.ok, rate: u.ok / u.n, weak: r.weak.includes(u), seq: me().rec.filter((x) => x[2] === s && x[7] === u.k).slice(-24).map((x) => x[4]), lv: lv[u.k] })) })}<div class="ud" aria-live="polite">${unitBox(s, U.find((u) => u.k === selU))}</div>`;
}
const unitBox = (s, u) => `<div><strong>${esc(u.k)}</strong><small>${u.n}문항 중 ${u.ok}문항 맞힘. ${lag(u)} ${why(P.cause(u))}</small></div><button class="btn sm" data-a="unit" data-s="${s}" data-u="${esc(u.k)}">5문항</button>`;
/** 할 일을 다른 날로 옮긴다 */
export function moveBlock(id, to) {
  const pl = mine(), [b, at] = find(id), d = pl?.days.find((x) => x.d === to); if (!b || !d || d === at) return;
  at.blocks = at.blocks.filter((x) => x !== b); d.blocks.push(b); put('plan'); const y = scrollY; V.repaint(); scrollTo(0, y); toast(`${md(to)}로 옮겼어요.`);
}
/** 오늘 한 과목에 쓸 분을 바꾼다(급식판). 끝낸 일은 두고 남은 일을 늘리거나 줄인다. 바뀐 오늘 자료를 돌려준다 */
function serve(s, min) {
  const pl = mine(), d = today(); if (!pl || !d) return todayModel();
  const L = d.blocks.filter((b) => b.s === s && !pl.done[b.id]), had = L.reduce((a, b) => a + b.min, 0);
  if (min !== had) {
    const lv = () => { const r = V.rep()[s], c = r.enough ? Math.min(5, Math.max(2, Math.round(r.pos))) : 3; return [c - 1, c]; };
    let b = L[0], more = min - had;
    if (!b && min) { let i = d.blocks.length; while (d.blocks.some((x) => x.id === `${d.d}-${i}`)) i++; b = { id: `${d.d}-${i}`, s, min: 0, k: 'firm', u: [], lv: lv() }; d.blocks.push(b); }
    for (const x of [...L].reverse()) { if (more >= 0 || x === b) break; const cut = x.min + more < 10 ? x.min : -more; more += cut; x.min -= cut; if (x.min) x.n = P.countFor(s, x.min); else d.blocks = d.blocks.filter((y) => y !== x); }
    if (b) { b.min += more; if (b.min > 0) { if (b.k === 'mock') Object.assign(b, { k: 'firm', u: [], lv: lv() }); if (b.k !== 'irt') b.n = P.countFor(s, b.min); } else d.blocks = d.blocks.filter((y) => y !== b); }
    put('plan');
  }
  const now = d.blocks.find((x) => x.s === s && !pl.done[x.id]); if (now) sel = now.id;
  const m = todayModel(); if ($('.th .todo')) $('.th .todo').outerHTML = m.todo; return m;
}
skins.link({ turn: (v) => { extra = v; return look({ extra: v }).all; }, setDay: (wd, v) => { prof().week[wd] = v; put('week'); }, move: moveBlock, pick: (id) => actions.tk({ id }), done: toggle, start: (id) => V.start(id), serve, model: todayModel });

export const actions = {
  tk: (d) => { sel = d.id; $$('[data-a=tk]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === sel)); $('.th .todo').outerHTML = todo(sel); skins.picked(todayModel()); },
  uh: (d) => { selU = d.u; const u = V.rep()[V.recS()].units.find((x) => x.k === selU); $$('[data-a=uh]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.u === selU)); $('.ud').innerHTML = unitBox(V.recS(), u); const n = $('[data-un]'); if (n) n.textContent = selU; },
  'jn-open': () => openJoin(1),
  'jn-edit': (d) => openJoin(Number(d.x), true),
  'jn-back': () => { if (J.one || J.step === 1) { J.step = 0; J.one = false; J.ex = null; } else J.step--; V.repaint(); scrollTo(0, 0); },
  'jn-skip': () => { const out = J.step === 1 || (J.step === LAST - 1 && !any()); J.ex = null; J.step = out ? 0 : J.step + 1; V.repaint(); scrollTo(0, 0); if (out) toast('나중에 ‘기록’의 ‘목표’에서 넣을 수 있어요.'); },
  'jn-next': () => { if (!clean()) return; if (J.step === 2 && !putExam()) { if (J.one) return toast('성적을 하나 이상 적어 주세요.'); } if (J.one) return finish(); J.step++; if (J.step === 3) J.ex = null; V.repaint(); scrollTo(0, 0); $('#view').focus({ preventScroll: true }); },
  'jn-done': () => finish(),
  'jn-sys': (d) => { const p = prof(), n = Number(d.x); if ((p.gpaSys || 5) !== n) { p.gpaSys = n; for (const k of ['gpa', 'gpaWant']) if (p[k] > n) p[k] = null; put('gpaSys', 'gpa', 'gpaWant'); } V.repaint(); },
  'jn-all': (d) => { const p = prof(), g = Number(d.x); p.want = Object.fromEntries(KEYS.map((s) => [s, g])); put('want'); $$('.w5 select').forEach((s) => (s.value = g)); $$('[data-a=jn-all]').forEach((x) => x.setAttribute('aria-checked', x.dataset.x === d.x)); },
  'ex-add': () => openJoin(2, true),
  'ex-edit': async (d) => { const p = prof(), x = p.exams.find((e) => e.id === d.id); if (!x) return; const { v } = await ask(`${x.t.slice(0, 4)}년 ${x.name}`, `<ul class="bars">${KEYS.filter((s) => x.s[s]).map((s) => `<li style="grid-template-columns:1fr auto auto"><span>${dot(s)}${nm(s)}</span><span>${x.s[s].gr ? `${x.s[s].gr}등급` : ''}</span><span>${x.s[s].v != null ? `${unitOf(s)} ${x.s[s].v}` : ''}</span></li>`).join('')}</ul>`, [['go', '고치기'], ['del', '이 성적 지우기', 's'], ['', '닫기', 's']]); if (v === 'go') openJoin(2, true, x); if (v === 'del') { p.exams = p.exams.filter((e) => e.id !== x.id); p.gone = [...(p.gone || []), x.id]; put(); V.repaint(); toast('성적을 지웠어요.'); } },
  'gl-more': () => { const p = prof(); p.week = p.week.map((m) => Math.min(600, m + extra)); const v = extra; put('week'); if (mine()) make(true); else V.repaint(); toast(`하루 ${hm(v)}을 더해 다시 셈했어요.`); },
  'gl-wipe': async () => { const { v } = await ask('목표 정보를 지울까요?', '<p>학교, 내신, 모의고사 성적, 지망 대학, 목표 등급, 공부계획이 사라지고 되돌릴 수 없습니다. 푼 기록은 그대로 둡니다.</p>', [['go', '목표 정보 지우기', 'r'], ['', '그대로 두기', 's']]); if (v !== 'go') return; const S = state(), old = S.prof; S.prof = { ...blankProf(), gone: [...(old.gone || []), ...old.exams.map((x) => x.id)] }; put(...PROF_KEYS); V.repaint(); toast('목표 정보를 지웠어요.'); },
  'rp-s': (d) => { V.subject(d.x); $('#rp-one')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); },
  'pl-make': async () => { const pl = mine(); if (pl && !P.kept(pl).over && blocks(pl).some((b) => !pl.done[b.id]) && !joining()) { const { v } = await ask('오늘부터 다시 짤까요?', '<p>지금 계획 대신 오늘부터 7일을 새로 짭니다. 옮기거나 뺀 것은 처음으로 돌아가고, 오늘 끝낸 것은 그대로 둡니다.</p>', [['go', '다시 짜기'], ['', '그대로 두기', 's']]); if (v !== 'go') return; } make(); },
  'pl-day': (d) => { day = d.x; const y = scrollY; V.repaint(); scrollTo(0, y); },
  'pl-done': (d, b) => toggle(d.id, b),
  'pl-edit': async (d) => {
    const pl = mine(), [b, at] = find(d.id); if (!b) return;
    const { v } = await ask(title(b), `<p>${desc(b)}</p><p class="note">다른 날로 옮기기</p><div class="mv">${pl.days.map((x) => `<button class="btn s sm" value="${x.d}" ${x.d === at.d || x.d < dayKey() ? 'disabled' : ''}>${WD[x.wd]} ${Number(x.d.slice(8))}</button>`).join('')}</div>`, [['go', '지금 시작'], ['del', '계획에서 빼기', 's'], ['', '닫기', 's']]);
    if (v === 'go') return V.start(b.id);
    if (v === 'del') { at.blocks = at.blocks.filter((x) => x !== b); delete pl.done[b.id]; toast('계획에서 뺐어요.'); }
    else if (/^\d{4}-/.test(v)) return moveBlock(b.id, v);
    else return;
    put('plan'); const y = scrollY; V.repaint(); scrollTo(0, y);
  },
};
