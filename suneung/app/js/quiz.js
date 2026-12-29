// 풀이 화면: 연습·모의고사·복습·대결을 한 틀로 다룬다.
import { SUBJECTS, LEVELS, dayKey, weekKey, xpFor, nextReview, recLevel, responses, mockGrade, lecture, lines, cutEn, judged, shortWhy, isFill, sentences, plain, rivalPlay, RIVALS, rng, iga, dropItem, irtNext, irtItem, irtResult, scopeOk } from './core.js';
import { meta, question, answer, cards } from './data.js';
import { state, me, save } from './store.js';
import { esc, rich, passage, box, mmss, dur, icon, CIRC, num } from './render.js';
import { $, $$, ask, toast, dot, tags, lvDots, pathChart } from './ui.js';
import { Player, stopAll, available } from './voice.js';
import * as touch from './touch.js';
import { rateText } from './calib.js';

let Q = null, cur = null, tick = 0, player = null, done = () => {};
export const onClose = (f) => { done = f; };
/** 공부계획에서 연 세트가 끝나면 부른다. 결과 화면에 보일 글을 돌려받는다. */
let planned = () => '';
export const onPlanned = (f) => { planned = f; };
const root = () => $('#quiz');
export const live = () => Q;
/** 문항의 학년 기록. 다른 학년 문제를 뽑아 풀면 풀이·복습은 그 학년에, 경험치와 풀던 세트는 지금 학년에 남긴다. */
const own = () => state().per[Q.g] || me();
/** 다 풀고 한꺼번에 채점하는 세트(모의고사, 종이로 푼 시험지, '다 풀고 채점'을 고른 미니테스트) */
const late = (q = Q) => q.k === 'm' || !!q.paper || !!q.hold;
/** 점수와 등급을 내는 세트: 모의고사(종이로 푼 것도) */
const exam = (q = Q) => q.k === 'm' || !!(q.paper && q.pts);
/** 실력 맞춤 테스트는 문항이 하나씩 늘어나므로 목표 수(goal)로 센다 */
const total = (q = Q) => q.goal || q.items.length;
/** 다른 기기의 기록이 합쳐져 상태가 새로 만들어졌을 때, 풀고 있던 세트를 새 상태에 다시 잇는다. */
export function rebind() { if (Q) { me().cur[Q.k] = Q; state().open = Q.k; } }

/** 새 세트를 만들고 연다. items: [[과목, 문항 번호(고유)]] */
export function start(set) {
  const P = me();
  set = { cur: 0, ans: {}, sec: {}, conf: {}, res: {}, t: 0, g: state().grade, made: Date.now(), ...set };
  P.cur[set.k] = set;
  open(set);
}
export function resume(k) { const s = me().cur[k]; if (s) open(s); }
function open(set) {
  Q = set; state().open = set.k; save();
  root().hidden = false; $('#shell').inert = true; document.documentElement.style.overflow = 'hidden';
  clearInterval(tick);
  tick = setInterval(() => {
    if (!Q || document.hidden || Q.end || $('#dlg').open) return;
    Q.t++;
    if (!Q.res[Q.cur]) Q.sec[Q.cur] = (Q.sec[Q.cur] || 0) + 1;
    const el = $('#clock'); if (el) el.textContent = clock();
    if (Q.t % 10 === 0) save();
    if (Q.limit && Q.t >= Q.limit) finish(true);
  }, 1000);
  if (Q.end) result(); else if (Q.paper) { root().innerHTML = `${top()}<div class="qbody" tabindex="-1"></div>`; finish(false); } else show(Q.cur); // 종이로 푼 시험지는 옮겨 적은 답으로 바로 채점한다
}
const clock = () => (Q.limit ? mmss(Math.max(0, Q.limit - Q.t)) : mmss(Q.sec[Q.cur] || 0));
function shut() {
  clearInterval(tick); stopAll(); player = null; cur = null;
  state().open = ''; if (Q && (Q.end || !Q.items.length)) delete me().cur[Q.k];
  Q = null; save();
  root().hidden = true; root().innerHTML = ''; $('#shell').inert = false; document.documentElement.style.overflow = '';
  done();
}
export async function leave() {
  stopAll();
  if (!Q || Q.end) return shut();
  const left = total() - Object.keys(late() ? Q.ans : Q.res).length;
  if (Q.k === 'd') { const { v } = await ask('대결을 그만둘까요?', '<p>지금 나가면 이 대결은 진 것으로 기록합니다.</p>', [['go', '그만두기', 'r'], ['', '계속 풀기', 's']]); if (v !== 'go') return; me().duel.l++; Q.end = 1; return shut(); }
  if (!late() && !left) delete me().cur[Q.k];
  else if (Object.keys(Q.ans).length || Q.k === 'm') toast(left ? `${left}문항을 남기고 세트를 보관했어요. 이어서 풀 수 있어요.` : '아직 제출하지 않은 세트를 보관했어요.');
  else delete me().cur[Q.k];
  shut();
}

const instant = () => !late();
const lecInfo = (q) => ({ unit: q.unit, type: q.type, lv: q.lv, sec: q.sec });
async function load(n) {
  const [s, id] = Q.items[n], m = await meta(s, Q.g), i = m.at.get(id);
  if (i == null) return null;
  const q = await question(s, Q.g, i);
  if (Q?.pts) q.pt = Q.pts[n];
  return q;
}
async function show(n) {
  stopAll(); player = null;
  Q.cur = n;
  const set = Q;
  root().innerHTML = top() + '<div class="qbody" tabindex="-1"><p class="boot">문제를 꺼내는 중입니다.</p></div><div class="qfoot"></div>';
  let q, a = null;
  try { q = await load(n); if (q && instant() && Q?.res[n]) a = await answer(q.s, q.g, q.i); } catch {
    if (Q !== set) return;
    $('.qbody').innerHTML = '<div class="qin"><p>문제 파일을 받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.</p><button class="btn" data-a="q-go" data-n="' + n + '">다시 받기</button></div>'; return;
  }
  if (Q !== set || Q.cur !== n) return;
  if (!q) { delete own().rev[Q.items[n].join('.')]; dropItem(Q, n); toast('문항이 새로 바뀌어 건너뛰었어요.'); if (!Q.items.length) return shut(); return show(Math.min(n, Q.items.length - 1)); }
  cur = { q, a };
  (own().seen[q.s] ||= {})[q.fam] ||= Date.now(); // 문제를 연 순간 이 문항군은 본 것으로 적는다
  save(); paint();
  if (n + 1 < Q.items.length) load(n + 1).catch(() => {});
}
const top = () => `<header class="qtop"><button data-a="q-leave" aria-label="풀이 나가기">${icon('back')}</button><div class="ttl"><span>${esc(Q.title)}</span><small>${Q.cur + 1} / ${total()}</small></div><time id="clock" aria-label="${Q.limit ? '남은 시간' : '이 문제에 쓴 시간'}">${clock()}</time><button data-a="q-sheet" aria-label="답안지">${icon('sheet')}</button><div class="prog"><i style="width:${(Object.keys(instant() ? Q.res : Q.ans).length / total()) * 100}%"></i></div></header>`;

const stem = (q, res) => `<div class="stem"><span class="no">${Q.cur + 1}${res ? markSvg(res.ok) : ''}</span><div>${rich(q.q)} <span class="pt">[${q.pt}점]</span></div></div>`;
const markSvg = (ok) => `<svg class="mark" viewBox="0 0 50 50" preserveAspectRatio="none" aria-hidden="true"><path d="${ok ? 'M31 5C15 1 4 13 5 27c1 13 13 20 25 17 12-3 18-15 14-27C41 9 33 4 22 6' : 'M44 3C34 17 20 34 6 47'}"/></svg>`;
function figure(q) { return q.fig ? `<div class="fig-w">${rich(q.fig)}</div>` : ''; }
function boxOf(q) {
  if (!q.box) return '';
  const bogi = q.s === 'kor' ? '보기' : (q.s === 'soc' || q.s === 'sci') && Array.isArray(q.box) ? '보기' : '';
  return box(q.box).replace('class="bogi', `${bogi ? 'data-l="〈보기〉" ' : ''}class="bogi`);
}
function paint() {
  const { q, a } = cur, n = Q.cur, res = instant() ? Q.res[n] : null, ko = q.s === 'kor';
  const pas = q.pas ? `<div class="pas">${passage(q.pas, q.s)}</div>${q.cr ? `<p class="src">${esc(q.cr)}</p>` : ''}` : '', st = stem(q, res), bx = boxOf(q), fg = figure(q), sum = /class="ab"/.test(String(q.box));
  const listen = q.scr ? `<div id="lis"></div>` : '';
  let left = '', right = '';
  if (ko && pas) { left = pas; right = st + bx; }
  else if (q.s === 'eng' && pas && q.grp) { left = pas; right = st + fg + bx; }
  else right = st + listen + (q.s === 'eng' ? (sum ? fg + pas + bx : bx + fg + pas) : pas + fg + bx);
  const metaRow = `<div class="qmeta">${tags(q.lv, q.type, q.unit, q.kl)}<span class="more">${dot(q.s)}${esc(q.area)}${q.s === 'eng' && q.topic ? `, ${esc(q.topic)}` : ''}${q.cross && q.type !== '영역 융합' ? ', 영역 융합' : ''}, ${rateText(q)}, 자체 출제</span></div>`;
  const body = $('.qbody');
  body.className = `qbody ${q.s}`;
  body.innerHTML = `<div class="qin ${left ? 'split' : ''}">${metaRow}${left ? `<div class="l">${left}</div>` : ''}<div class="r">${right}${choices(q, a, res)}<div id="exp"></div></div></div>`;
  $('.qtop').outerHTML = top(); root().dataset.s = q.s;
  foot();
  if (q.scr) listening(q, !!res);
  if (res) { explain(q, a, res); touch.evidence(q, a); touch.graded(); }
  if (!res && Q.cur) body.scrollTop = 0;
  body.focus({ preventScroll: true });
}
function choices(q, a, res) {
  const my = Q.ans[Q.cur];
  if (q.sa) return `<div class="sa"><label class="sr" for="sa">답을 0부터 999까지의 수로 적기</label><input id="sa" type="text" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="000" value="${my ?? ''}" ${res ? 'disabled' : ''}><span>${res ? (res.ok ? '정답입니다.' : `정답은 ${a.ans}입니다.`) : '단답형입니다. 0부터 999까지의 수로 적으세요.'}</span></div>`;
  const only = q.ch.every((c, i) => c.trim() === CIRC[i]); // 지문 속 번호를 고르는 문항은 한 줄로 모은다
  return `<div class="chs ${only ? 'row5' : ''}" role="radiogroup" aria-label="선택지">${q.ch.map((c, i) => { const cut = !res && Q.out?.[Q.cur]?.includes(i); c = c.startsWith(CIRC[i]) ? c.slice(1).trim() : c; const g = res && i === a.ans, b = res && i === my && !g; const h = `<button class="ch ${g ? 'good' : ''} ${b ? 'bad' : ''} ${cut ? 'cut' : ''}" role="radio" ${only ? `aria-label="${i + 1}번"` : ''} aria-checked="${my === i}" data-a="q-pick" data-i="${i}" ${res ? 'disabled' : ''}><span class="bub">${i + 1}</span><span class="tt">${rich(c)}</span>${g ? '<span class="tag">정답</span>' : b ? '<span class="tag">내 답</span>' : ''}</button>`, x = res || only ? '' : touch.cutter(i, !!cut); return x ? `<div class="cw" role="presentation">${h}${x}</div>` : h; }).join('')}</div>`;
}
function foot() {
  const n = Q.cur, last = n === Q.items.length - 1, res = Q.res[n], has = Q.ans[n] != null && Q.ans[n] !== '';
  $('.qfoot').innerHTML = (res || cur.q.sa ? '' : touch.markRow(Q.ans[n])) + (instant()
    ? res
      ? `<button class="btn s sm conf" data-a="q-report">${icon('flag')}신고</button><button class="btn r" data-a="q-next">${Object.keys(Q.res).length >= total() ? '결과 보기' : '다음 문제'}</button>`
      : `<button class="btn s sm conf" data-a="q-conf" aria-pressed="${!!Q.conf[n]}">헷갈려요</button><button class="btn" data-a="q-grade" ${has ? '' : 'disabled'}>채점하기</button>`
    : `<button class="btn s sm conf" data-a="q-conf" aria-pressed="${!!Q.conf[n]}">헷갈려요</button><button class="btn s" data-a="q-go" data-n="${n - 1}" ${n ? '' : 'disabled'}>이전</button>${last ? '<button class="btn r" data-a="q-submit">제출하기</button>' : `<button class="btn" data-a="q-go" data-n="${n + 1}">다음</button>`}`);
}

/** 답을 고를 때는 채점하기 버튼만 켜고 끈다. 아래쪽을 다시 그리면 칠하는 움직임이 끊긴다 */
function foot1() { const g = $('.qfoot [data-a=q-grade]'); if (g) g.disabled = Q.ans[Q.cur] == null || Q.ans[Q.cur] === ''; }
/** 형광펜: 답이 아닌 선택지를 그어 지우거나 되살린다. 고른 답을 그으면 고르기를 취소한다 */
function cut(i) {
  const n = Q.cur, L = (Q.out ||= {})[n] || [], on = !L.includes(i);
  Q.out[n] = on ? [...L, i] : L.filter((x) => x !== i); if (on && Q.ans[n] === i) { delete Q.ans[n]; $(`.ch[data-i="${i}"]`, root()).setAttribute('aria-checked', false); }
  showCut(i, on); foot1(); save();
}
function uncut(i) { const L = Q.out?.[Q.cur]; if (L?.includes(i)) { Q.out[Q.cur] = L.filter((x) => x !== i); showCut(i, false); } }
function showCut(i, on) { $(`.ch[data-i="${i}"]`, root())?.classList.toggle('cut', on); $(`.xo[data-i="${i}"]`, root())?.setAttribute('aria-pressed', on); }

// ── 채점 ─────────────────────────────
function record(n, q, a) {
  const P = own(), W = me(), my = Q.ans[n], blank = my == null || my === '', ok = !blank && Number(my) === a.ans ? 1 : 0, conf = !!Q.conf[n], sec = Q.paper ? 0 : Math.max(1, Q.sec[n] || 0), // 종이로 푼 문항은 걸린 시간을 모른다
     key = `${q.s}.${q.id}`;
  const trap = ok || blank ? '' : q.sa ? '계산 과정' : a.trap[my] || '';
  const r = (Q.res[n] = { ok, my: blank ? null : my, sec, ans: a.ans, lv: q.lv, u: q.unit });
  P.rec.push([Date.now() + n, q.id, q.s, q.lv, ok, Math.min(sec, 3600), trap, q.unit]);
  W.xp[weekKey()] = (W.xp[weekKey()] || 0) + (r.xp = xpFor(q.lv, ok));
  if (P.rev[key]) { const nx = nextReview(P.rev[key], ok && !conf); if (nx) P.rev[key] = nx; else { delete P.rev[key]; P.grad++; r.grad = 1; } r.due = nx?.due; }
  else if (!ok || conf) { P.rev[key] = { st: 0, due: dayKey(), w: ok ? '헷갈림' : '오답', n: 1, u: q.unit, y: q.type, lv: q.lv }; r.due = dayKey(); }
  return r;
}
/** 실력 맞춤 테스트: 지금까지의 답을 보고 다음 문제를 하나 정해 붙인다. 낼 문제가 없으면 거기서 끝낸다. */
async function extend() {
  if (Q.k !== 'i' || Q.items.length >= Q.goal || Object.keys(Q.res).length < Q.items.length) return;
  const set = Q, s = Q.items[0][0], m = await meta(s, Q.g);
  if (Q !== set) return;
  const lv = irtNext(steps(), Q.from), G = own(), i = irtItem(m, lv, { seen: G.seen[s] || {}, used: new Set(G.rec.filter((r) => r[2] === s).map((r) => r[1])), ok: scopeOk(m, Q.sc), done: Q.items.map(([, id]) => m.at.get(id)).filter((x) => x != null) });
  if (i == null) Q.goal = Q.items.length; else { Q.res[Q.items.length - 1].nx = m.c_l[i]; Q.items.push([s, m.c_i[i]]); }
}
const steps = () => Object.values(Q.res).map((r) => [r.lv, r.ok]);
export async function grade() {
  const n = Q.cur, q = cur.q, btn = $('[data-a=q-grade]');
  if (Q.res[n] || Q.ans[n] == null || Q.ans[n] === '') return;
  btn.disabled = true;
  let a;
  try { a = await answer(q.s, q.g, q.i); } catch { btn.disabled = false; return toast('해설 파일을 받지 못했어요. 연결을 확인하고 다시 눌러 주세요.'); }
  if (!Q || Q.cur !== n) return;
  cur.a = a; record(n, q, a);
  if (Q.k === 'd') { const rv = RIVALS.find((x) => x.id === Q.rival); (Q.riv ||= {})[n] = rivalPlay(rv, q.lv, q.sec, rng(Q.made + n * 77)); }
  await extend();
  if (!Q || Q.cur !== n) return;
  save();
  const y = $('.qbody').scrollTop;
  paint();
  $('.qbody').scrollTop = y;
  $('#exp').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
/** 단계별 풀이. st: [[제목, 글, 그림?], …] */
const stepsHtml = (st) => `<ol class="stp">${st.map(([t, b, g]) => `<li><h4><span>${rich(t)}</span></h4><div class="btx">${rich(b)}</div>${g ? `<div class="fig-w">${rich(g)}</div>` : ''}</li>`).join('')}</ol>`;
/** [구분, 글, 소제목] 줄들. 구분이 모두 짧으면(1문단, (가), 갑) 왼쪽에 붙인다 */
/** 개념 → 자료 → 판정 차례로 푸는 문항(사회·과학·국어 문법) */
const stepped = (q) => ['soc', 'sci'].includes(q.s) || q.area === '언어';
const SYN_T = ['구문 풀이 접기', '구문 풀이 펴기'];
const synHtml = (m) => rich(m).replace(/_([^_]+)_/g, '<u>$1</u>').replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/ \/ /g, ' <i>/</i> ');
const parHtml = (R, sh = R.every(([t, b]) => b == null || t.length < 6)) => `<dl class="par ${sh ? 'pn' : ''}${sh && R.some(([t]) => /[가-힣]{4}/.test(t)) ? ' pw' : ''}">${R.map(([t, b, h]) => (b == null ? `<div class="ttl"><dt>${rich(t)}</dt></div>` : `<div><dt>${rich(t)}</dt><dd>${h ? `<b>${rich(h)}</b>` : ''}${rich(b)}</dd></div>`)).join('')}</dl>`;
/** 지문 풀이. 영어는 문장마다 번호를 붙여 해석을 단다(풀이의 'n번 문장'이 이 번호다). 국어 줄은 [구분, 글, 소제목], 한 칸짜리는 (가)·(나)의 제목 */
function readHtml(q, a) {
  if (!a.rd || stepped(q)) return ''; // 사회·과학·국어 문법의 자료 풀이는 풀이 단계 안에 있다
  if (q.scr) { // 듣기: 담화는 문장마다, 대화는 말한 차례마다 해석을 단다. rd는 대본의 줄마다 [문장별 우리말]
    const row = q.scr.length > 1 ? q.scr.map(([w, t], i) => [t, a.rd[i].join(' '), w]) : cutEn(q.scr[0][1]).map((t, i) => [t, a.rd[0][i]]);
    return `<details class="rd" open><summary>${q.scr.length > 1 ? '대본과 해석' : '문장별 해석'}</summary><ol class="sen ${q.scr.length > 1 ? 'dlg' : ''}">${row.map(([e, k, w]) => `<li ${w ? `data-w="${w}"` : ''}><span class="en" lang="en">${rich(e)}</span><span>${rich(k)}</span></li>`).join('')}</ol></details>`;
  }
  if (q.s === 'eng') {
    const syn = a.rd.some((r) => r[2]); // 구문 풀이가 있는 지문: 주어는 밑줄, 동사는 굵은 글씨, 빗금은 끊어 읽는 곳
    const off = syn && !!state().opt.nosyn;
    return `<details class="rd${off ? ' nosyn' : ''}" open><summary>${syn ? '문장별 해석과 구문' : '문장별 해석'}</summary>${syn ? `<p class="syn-k"><u>밑줄</u>은 주어, <b>굵은 글씨</b>는 동사, <i>/</i> 는 끊어 읽는 곳입니다.</p><button class="btn s sm syn-t" data-a="q-syn">${SYN_T[+off]}</button>` : ''}<ol class="sen">${a.rd.map(([e, k, m, ...P]) => `<li><span class="en" lang="en">${m ? synHtml(m) : rich(e)}</span><span>${rich(k)}</span>${P.length ? `<dl class="syn">${P.map((t) => { const i = t.indexOf('|'); return `<div><dt>${rich(t.slice(0, i))}</dt><dd>${rich(t.slice(i + 1))}</dd></div>`; }).join('')}</dl>` : ''}</li>`).join('')}</ol></details>`;
  }
  const pn = a.rd.some(([t]) => /^\d+문단/.test(t)), tk = ['화법', '작문'].includes(q.area), sh = a.rd.every(([t, b]) => b == null || t.length < 6);
  return `<details class="rd" open><summary>${pn ? '문단별 핵심' : tk ? '글 한눈에 보기' : '작품 이해'}</summary>${parHtml(a.rd, sh)}</details>`;
}
/** 영어 선택지의 우리말 뜻 */
const mean = (a, i) => (a.ck ? `<p class="ck">뜻: ${rich(a.ck[i])}</p>` : '');
const wordHtml = (vo) => (vo ? `<details class="rd" open><summary>낱말</summary><dl class="voc">${vo.map(([w, m]) => `<div><dt lang="en">${rich(w)}</dt><dd>${rich(m)}</dd></div>`).join('')}</dl></details>` : '');
const paras = (s) => lines(s).map((x) => `<p>${rich(x)}</p>`).join('');
/** 〈보기〉의 진술마다 옳고 그름과 까닭 */
const judgeHtml = (q, J) => `<ul class="jd">${J.map((x) => { const st = (Array.isArray(q.box) ? q.box : []).find((b) => b.startsWith(`${x.k}. `)); return `<li><p><b class="${x.ok ? 'y' : 'n'}">${x.k} ${x.ok ? '옳다' : '옳지 않다'}</b>${st ? ` <span>${rich(st.slice(3))}</span>` : ''}</p>${paras(x.t)}</li>`; }).join('')}</ul>`;
/** 해설. 내가 고른 오답의 까닭 → 정답 → 한 단계씩 풀이 → 다른 선택지 → 지문 풀이 → 정리 차례로 보여 준다 */
function expHtml(q, a, res) {
  const my = res.my, mine = !res.ok && my != null, J = q.sa ? null : judged(a.sol), told = a.st?.some(([t]) => /판정/.test(t)), head = /^[①-⑤]\s*/;
  let h = '';
  if (mine && !q.sa) h += `<div class="mine"><h3>내가 고른 ${CIRC[my]}${iga(my + 1)} 답이 아닌 까닭</h3>${a.trap[my] ? `<span class="trap">함정: ${esc(a.trap[my])}</span>` : ''}${mean(a, my)}<p>${rich(J ? a.why[my] : shortWhy(a.why[my], my, a.sol))}</p></div>`;
  if (mine && q.sa) { const w = a.wr.find(([v]) => v === Number(my)); h += `<div class="mine"><h3>내가 적은 ${esc(my)}${iga(my)} 답이 아닌 까닭</h3><p>${w && !isFill(w[1]) ? rich(w[1]) : '자주 나오는 오답은 아닙니다. 아래 풀이와 한 줄씩 견주어 처음 달라지는 곳을 찾아보세요.'}</p></div>`; }
  const ans = `<h3>정답은 ${q.sa ? a.ans : `${CIRC[a.ans]}${J ? ` ${esc(q.ch[a.ans].replace(head, ''))}` : ''}`}</h3>${q.sa ? '' : mean(a, a.ans)}`, sol = String(a.sol).replace(/^[①-⑤]\s+/, '').replace(/^([①-⑤])[은는](?= )/, (_, c) => c + ('①③'.includes(c) ? '은' : '는')); // ‘⑤는 …’처럼 번호가 주어이면 남긴다
  if (a.st) h += `<div>${ans}${J && told ? '' : `<p>${rich(sol)}</p>`}</div>${a.hd ? `<div class="why-h"><h3>이 문제가 어려운 까닭</h3><p>${rich(a.hd)}</p></div>` : ''}<div><h3>${touch.word('차근차근 풀기')}</h3>${stepsHtml(a.st)}</div>`;
  else {
    const ex = stepped(q), judge = [J ? (q.box ? '〈보기〉 하나씩 판정하기' : '하나씩 판정하기') : '풀이', J ? judgeHtml(q, J) : paras(sol)]; // 사회·과학은 개념 → 자료 → 판정 차례로 푼다
    h += `<div>${ans}<ol class="stp">${[[touch.word('어디서 시작할까'), `<p>${rich(a.app)}</p>`], ...(a.gd ? [[ex ? '개념부터 이해하기' : '왜 이렇게 풀까', String(a.gd).split('\n').map(paras).join('')]] : []), ...(ex && a.rd ? [[q.area === '언어' ? '하나씩 뜯어보기' : q.pas || q.fig ? '자료에서 단서 찾기' : '문제 읽는 법', parHtml(a.rd)]] : []), judge, ['기억할 것', (ex ? String(a.key).split(' / ') : [a.key]).map(paras).join('')], ...(ex && a.hd ? [['헷갈리기 쉬운 곳', paras(a.hd)]] : [])].map(([t, b]) => `<li><h4>${t}</h4><div class="btx">${b}</div></li>`).join('')}</ol></div>`;
  }
  if (q.sa) { const W = a.wr.filter(([, w]) => !isFill(w)); if (W.length) h += `<div><h3>${touch.word('자주 나오는 오답')}</h3><ul class="whys num">${W.map(([v, w]) => `<li><b>${v}</b><div>${rich(w)}</div></li>`).join('')}</ul></div>`; }
  else {
    const rest = a.why.map((w, i) => [i, w]).filter(([i]) => i !== a.ans && !(mine && i === my)), F = rest.filter(([, w]) => isFill(w));
    h += `<div><h3>${mine ? '나머지 선택지' : '다른 선택지가 답이 아닌 까닭'}</h3><ul class="whys">${rest.filter((x) => !F.includes(x)).map(([i, w]) => `<li><span>${CIRC[i]}</span><div>${a.trap[i] ? `<small>${esc(a.trap[i])}</small>` : ''}${mean(a, i)}${rich(shortWhy(w, i, a.sol))}</div></li>`).join('')}</ul>${F.length ? `<p class="note">${F.map(([i]) => CIRC[i]).join(', ')}: 흔한 실수에서 나오는 값은 아닙니다. 이 값이 나왔다면 위 풀이와 한 줄씩 견주어 처음 달라지는 곳을 찾아보세요.</p>` : ''}</div>`;
  }
  h += readHtml(q, a) + wordHtml(a.vo);
  if (q.s !== 'eng') h += `<details class="rd" data-card="${q.s}|${esc(q.unit)}" hidden><summary>‘${esc(q.unit)}’ 개념 다시 보기</summary><div></div></details>`;
  h += `<dl class="tips">${a.st ? `<div><dt>핵심 포인트</dt><dd>${rich(a.key)}</dd></div><div><dt>접근법</dt><dd>${rich(a.app)}</dd></div>` : ''}<div><dt>시험장 팁</dt><dd>${rich(a.tip)}</dd></div></dl>`;
  return h;
}
/** 해설 아래에 그 단원의 개념 카드를 붙인다. 카드가 없는 단원이면 숨겨 둔다. */
async function concept(el) {
  if (!el) return;
  const [s, u] = el.dataset.card.split('|'), c = (await cards()).find((x) => x.s === s && x.u === u);
  if (!c || !el.isConnected) return;
  $('div', el).innerHTML = `<ul class="cs">${c.p.map(([t, b]) => `<li>${t ? `<b>${rich(t)}</b>: ` : ''}${rich(b)}</li>`).join('')}</ul>`; el.hidden = false;
}
const boxAt = () => (Q.g === state().grade ? '복습 상자' : `고${Q.g} 복습 상자`);
const revNote = (res) => (res.grad ? '<p class="note">1일, 3일, 7일 복습을 모두 맞혀 복습 상자에서 뺐어요.</p>' : res.due ? `<p class="note">${res.due === dayKey() ? `${boxAt()}에 넣었어요. 오늘 복습에서 다시 풀 수 있어요.` : `다음 복습은 ${Number(res.due.slice(5, 7))}월 ${Number(res.due.slice(8))}일이에요.`}</p>` : '');
/** 실력 맞춤 테스트에서 다음 난도가 어떻게 되는지 알린다 */
const stepNote = (res) => (Q.k === 'i' && res.nx ? `<p class="step">${lvDots(res.nx)} ${res.ok ? '맞혔습니다' : '틀렸습니다'}. 다음 문제는 ${res.nx > res.lv ? `난도를 올려 <b>${lvName(res.nx)}</b>` : res.nx < res.lv ? `난도를 낮춰 <b>${lvName(res.nx)}</b>` : `같은 난도 <b>${lvName(res.nx)}</b>`}입니다.</p>` : '');
const lvName = (l) => `${l}단계 ${LEVELS[l].name}`;
function explain(q, a, res) {
  const rv = Q.riv?.[Q.cur];
  $('#exp').className = 'exp';
  $('#exp').innerHTML = `${rv ? `<p><b>${RIVALS.find((x) => x.id === Q.rival).name}</b>도 풀었습니다. ${rv.ok ? '맞혔고' : '틀렸고'} ${dur(rv.sec)} 걸렸습니다. (가상 상대)</p>` : ''}${stepNote(res)}${expHtml(q, a, res)}<div id="lec"></div><p class="note">${res.sec ? `이 문제에 ${dur(res.sec)} 썼습니다. 권장 시간은 ${dur(q.sec)}입니다. ` : ''}자체 출제 문항이며 기출문제가 아닙니다. 자동 검사를 통과했고 교과 교사 검수는 받기 전입니다.</p>${revNote(res)}`;
  if (a.st) $('#lec').remove(); else lecturer(q, a, res.my); // 음성 강의는 보류: 킬러 문항에는 붙이지 않는다
  concept($('[data-card]', $('#exp'))).catch(() => {});
}

// ── 소리 ─────────────────────────────
function lecturer(q, a, my) {
  const steps = lecture(q, a, q.sa ? null : my, lecInfo(q)), lines = steps.flatMap((s, i) => sentences(s.text).map((text) => ({ text, step: i })));
  const P = new Player(lines, 'ko', state().opt.rate || 1), el = $('#lec');
  P.cb = () => drawPlayer(el, P, '음성 강의', steps);
  P.changed();
}
function listening(q, open) {
  const lines = q.scr.flatMap(([w, t]) => (q.scr.length < 3 ? sentences(t.replace(/\\\$/g, '$')) : [t.replace(/\\\$/g, '$')]).map((text) => ({ text, who: w })));
  const P = new Player(lines, 'en', 1), el = $('#lis');
  P.script = open ? 'open' : 'hide';
  P.cb = () => drawPlayer(el, P, '영어 듣기');
  P.changed();
}
function drawPlayer(el, P, name, steps) {
  if (!el?.isConnected) return;
  P.el = el; el.P = P;
  const ln = P.lines[P.idx], noVoice = !available() || P.error;
  const wasOpen = $('details', el)?.open;
  const scr = steps ? steps.map((s, i) => `<p><b>${s.name}</b><br>${P.lines.map((l, k) => (l.step === i ? `<span class="${k === P.idx && (P.on || P.pos) ? 'now' : ''}">${esc(l.text)}</span> ` : '')).join('')}</p>`).join('') : P.lines.map((l, k) => `<p>${k && P.lines[k - 1].who === l.who ? '' : `<b>${l.who}:</b> `}<span class="${k === P.idx && P.on ? 'now' : ''}">${esc(l.text)}</span></p>`).join('');
  el.innerHTML = `<div class="player"><div class="top"><button class="pp" data-a="v-toggle" aria-label="${P.on ? '멈추기' : '재생'}">${icon(P.on ? 'pause' : 'play')}</button><strong>${name}</strong><time>${mmss(P.pos)} / ${mmss(P.total)}</time></div>
  <input type="range" min="0" max="${Math.ceil(P.total)}" step="1" value="${Math.round(P.pos)}" aria-label="재생 위치" data-a-in="v-seek">
  ${steps ? `<ol class="steps">${steps.map((s, i) => `<li class="${ln?.step === i ? 'on' : ''}" ${ln?.step === i ? 'aria-current="step"' : ''}>${s.name}</li>`).join('')}</ol>` : ''}
  <div class="ctl"><button class="t" data-a="v-skip" data-d="-10">10초 뒤로</button><button class="t" data-a="v-skip" data-d="10">10초 앞으로</button>${steps ? `<span role="radiogroup" aria-label="속도" class="ctl">${[0.8, 1, 1.2, 1.5].map((r) => `<button class="t" role="radio" aria-checked="${P.rate === r}" data-a="v-rate" data-r="${r}">${r}배</button>`).join('')}</span>` : ''}</div>
  ${noVoice ? `<p>${P.error === 'fail' ? '음성을 재생하지 못했어요.' : '이 기기에는 쓸 수 있는 음성이 없어요.'} ${steps ? '아래 대본으로 읽어 보세요.' : '대본을 열어 읽고 푸세요.'}</p>` : ''}
  ${steps || P.script === 'open' || noVoice ? `<details ${wasOpen ? 'open' : ''}><summary>대본 보기</summary><div class="script">${scr}</div></details>` : '<p class="note" style="color:inherit">대본은 채점한 뒤에 볼 수 있어요.</p>'}</div>`;
  player = P;
  clearInterval(P.ui);
  if (P.on) P.ui = setInterval(() => { if (!el.isConnected || !P.on) return clearInterval(P.ui); const t = $('time', el), r = $('input[type=range]', el); if (t) t.textContent = `${mmss(P.pos)} / ${mmss(P.total)}`; if (r && document.activeElement !== r) r.value = P.pos; }, 500);
}

// ── 제출과 결과 ──────────────────────────
async function submit() {
  const left = Q.items.length - Object.values(Q.ans).filter((v) => v !== '' && v != null).length;
  const { v } = await ask('답안지를 제출할까요?', `<p>${left ? `아직 ${left}문항을 칠하지 않았어요. ` : '모든 문항을 칠했어요. '}제출하면 답을 고칠 수 없고 바로 채점합니다.</p>`, [['go', '제출하기', 'r'], ['', '계속 풀기', 's']]);
  if (v === 'go') finish(false);
}
async function finish(timeUp) {
  if (Q.busy) return;
  Q.busy = 1; stopAll();
  $('.qbody').innerHTML = '<p class="boot">채점하는 중입니다.</p>';
  try {
    const got = await Promise.all(Q.items.map(async (_, n) => { const q = await load(n); return q && [q, await answer(q.s, q.g, q.i)]; }));
    let score = 0;
    const list = [];
    got.forEach((x, n) => { if (!x) return; const r = record(n, x[0], x[1]); (own().seen[x[0].s] ||= {})[x[0].fam] ||= Date.now(); r.pt = x[0].pt; if (r.ok) score += x[0].pt; list.push([x[0].lv, r.ok]); });
    if (exam()) {
      const s = Q.items[0][0];
      Q.sum = { score, full: Q.pts.reduce((a, b) => a + b, 0), grade: Q.short ? 0 : mockGrade(s, score, list), late: timeUp };
      me().mocks.push({ t: Date.now(), s, score, full: Q.sum.full, n: Q.items.length, ok: list.filter((x) => x[1]).length, sec: Q.t, grade: Q.sum.grade, short: !!Q.short, ...(Q.paper ? { paper: 1 } : {}) });
    }
    const pp = Q.paper && me().papers.find((x) => x.id === Q.paper);
    if (pp) { pp.done = { t: Date.now(), n: Q.items.length, ok: list.filter((x) => x[1]).length, score: Q.sum?.score, grade: Q.sum?.grade }; pp.at = Date.now(); }
    Q.end = 1; delete Q.busy; save();
    if (timeUp) toast('시간이 다 되어 자동으로 제출했어요.');
    result();
  } catch {
    delete Q.busy; toast('해설 파일을 받지 못했어요. 답은 그대로 있으니 다시 제출해 주세요.');
    if (Q.paper) { Q.items = []; return shut(); }
    show(Q.cur);
  }
}
function sheet(end) {
  return `<div class="card-omr">${Q.items.map((_, n) => { const r = Q.res[n], my = Q.ans[n], sa = typeof my === 'string', a = r?.ans; return `<button data-a="${end ? 'q-see' : 'q-go'}" data-n="${n}" class="${n === Q.cur && !end ? 'cur' : ''}" aria-label="${n + 1}번 ${r ? (r.ok ? '맞음' : '틀림') : my != null && my !== '' ? '칠함' : '빈칸'}"><span>${n + 1}</span>${sa || a > 4 ? `<span>${esc(my ?? '')}</span>` : `<span class="o">${[0, 1, 2, 3, 4].map((i) => `<i class="${my === i ? 'on' : ''} ${r && a === i ? 'a' : ''}"></i>`).join('')}</span>`}<em>${r ? (r.ok ? '○' : '／') : Q.conf[n] ? '?' : ''}</em></button>`; }).join('')}</div>`;
}
function result() {
  stopAll(); Q.end = 1;
  const R = Object.values(Q.res), ok = R.filter((r) => r.ok).length, sec = R.reduce((a, r) => a + r.sec, 0), xp = R.reduce((a, r) => a + (r.xp || 0), 0), n = Q.items.length;
  let head = '';
  if (exam()) {
    const s = Q.items[0][0];
    head = `<p class="score">${Q.sum.score}<small>/ ${Q.sum.full}점</small></p>${Q.sum.grade ? `<h2>예상 ${Q.sum.grade}등급</h2><p class="note">${s === 'eng' ? '영어는 90점부터 1등급인 절대평가 기준입니다.' : '맞힌 문항의 난도로 어림한 시뮬레이션이며 실제 등급컷이 아닙니다.'}</p>` : '<p class="note">문항을 줄인 축소 연습이라 예상 등급은 내지 않습니다.</p>'}`;
  } else if (Q.k === 'd') {
    const rv = RIVALS.find((x) => x.id === Q.rival), V = Object.values(Q.riv || {}), ro = V.filter((r) => r.ok).length, rs = V.reduce((a, r) => a + r.sec, 0), win = ok !== ro ? ok > ro : sec < rs;
    if (!Q.sum) { Q.sum = { win }; me().duel[win ? 'w' : 'l']++; }
    head = `<h2 style="font-size:40px">${win ? '이겼습니다' : '졌습니다'}</h2><p>나 ${ok}문항, ${dur(sec)}<br>${rv.name} ${ro}문항, ${dur(rs)}</p><p class="note">맞힌 수가 같으면 빨리 푼 쪽이 이깁니다. 상대는 가상입니다.</p>`;
  } else if (Q.k === 'i') {
    const x = irtResult(steps()), f = (v) => v.toFixed(1), same = f(x.lo) === f(x.hi);
    if (!Q.sum) { const past = own().irt.filter((y) => y.s === Q.items[0][0]).pop(); Q.sum = { past: past?.pos }; own().irt.push({ t: Date.now(), s: Q.items[0][0], pos: x.pos, lo: x.lo, hi: x.hi, next: x.next, ok: x.ok, n: x.n, sc: Q.name || '' }); }
    const d = Q.sum.past == null ? 0 : x.pos - Q.sum.past;
    head = `<div class="irt"><h2>지금 실력은 난도 ${f(x.pos)}단계</h2><p>난도 ${f(x.pos)}단계쯤의 문제를 절반 정도 맞히는 실력입니다. ${same ? '' : `문항 수를 생각하면 ${f(x.lo)}~${f(x.hi)}단계 사이로 봅니다. `}${n}문항 중 ${ok}문항을 맞혔습니다.${Q.sum.past == null ? '' : Math.abs(d) < 0.05 ? ' 지난번과 같습니다.' : ` 지난번 ${f(Q.sum.past)}단계보다 ${f(Math.abs(d))}단계 ${d > 0 ? '올랐습니다' : '내려갔습니다'}.`}</p>${pathChart(steps(), x)}
      <div class="tip"><p>다음에는 셋 중 둘쯤 맞힐 수 있는 <b>${lvName(x.next)}</b> 문제로 연습하면 좋습니다.</p><button class="btn r" data-a="irt-more" data-lv="${x.next}">${x.next}단계 10문항 뽑기</button></div><p class="note">난도가 잠정이라 결과도 참고용입니다. 실제 등급이나 표준점수와는 다릅니다.</p></div>`;
  } else head = `<p class="score">${ok}<small>/ ${n}문항</small></p><h2>${ok === n ? '모두 맞혔습니다' : ok / n >= 0.6 ? '틀린 문제만 다시 보면 됩니다' : '해설을 읽고 한 번 더 풀어 보세요'}</h2>`;
  if (Q.plan) { Q.said ??= planned(Q.plan); if (Q.said) head += `<p class="step" style="margin-top:14px">${Q.said}</p>`; }
  delete me().cur[Q.k]; save();
  root().innerHTML = `<header class="qtop"><button data-a="q-leave" aria-label="닫기">${icon('close')}</button><div class="ttl"><span>${esc(Q.title)} 결과</span></div></header><div class="qbody" tabindex="-1"><div class="qin"><div>${head}</div><dl class="stats">${Q.paper ? `<div><dt>맞힌 문항</dt><dd>${ok}</dd></div><div><dt>틀린 문항</dt><dd>${n - ok}</dd></div>` : `<div><dt>걸린 시간</dt><dd>${dur(late() ? Q.t : sec)}</dd></div><div><dt>문항당</dt><dd>${dur((late() ? Q.t : sec) / n)}</dd></div>`}<div><dt>경험치</dt><dd>+${num(xp)}</dd></div></dl><div><h3 style="margin-bottom:8px">답안지</h3><p class="note" style="margin-bottom:8px">번호를 누르면 문제와 해설을 봅니다. 파란 테두리가 정답입니다.</p>${sheet(true)}</div>${split()}</div></div><div class="qfoot">${Q.plan ? '<button class="btn s" data-a="pl-next">다음 할 일</button>' : Q.mini || Q.k === 'i' ? `<button class="btn s" data-a="${Q.k === 'i' ? 'irt-go' : 'mini-go'}" data-again="1">한 번 더</button>` : ''}<button class="btn" data-a="q-leave">닫기</button></div>`;
  $('.qbody').focus();
}
/** 미니테스트 결과를 과목별(한 과목이면 단원별)로 나누어 보여 준다 */
function split() {
  if (Q.k !== 'p' && !(Q.paper && !Q.pts)) return '';
  const many = new Set(Q.items.map((x) => x[0])).size > 1, G = new Map();
  Object.entries(Q.res).forEach(([n, r]) => { const k = many ? Q.items[n][0] : r.u; if (!k) return; const v = G.get(k) || [0, 0]; v[0] += r.ok; v[1]++; G.set(k, v); });
  if (G.size < 2) return '';
  return `<div><h3 style="margin-bottom:8px">${many ? '과목별' : '단원별'} 정답</h3><ul class="bars">${[...G].map(([k, [o, t]]) => `<li><span>${many ? `${dot(k)}${SUBJECTS[k].name}` : esc(k)}</span><span class="tr"><i style="width:${(o / t) * 100}%"></i></span><span>${o} / ${t}</span></li>`).join('')}</ul></div>`;
}
async function see(n) {
  Q.cur = n;
  const q = await load(n), a = await answer(q.s, q.g, q.i);
  cur = { q, a };
  const k = Q.k, h = Q.hold; const pp = Q.paper; Q.k = Q.k === 'm' ? 'p' : Q.k; Q.hold = false; Q.paper = 0; // 해설 화면은 연습 모양을 쓴다
  root().innerHTML = top() + '<div class="qbody" tabindex="-1"></div><div class="qfoot"></div>';
  paint();
  Q.k = k; Q.hold = h; Q.paper = pp;
  $('.qfoot').innerHTML = `<button class="btn s sm conf" data-a="q-report">${icon('flag')}신고</button><button class="btn" data-a="q-result">답안지로</button>`;
  $('.qbody').scrollTop = 0;
}

async function report() {
  const { q } = cur, R = ['정답이 틀린 것 같아요', '문제나 지문에 틀린 곳이 있어요', '해설이 이상해요', '난도가 맞지 않아요', '음성이 이상해요'];
  const { v, el } = await ask('문항 신고', `<fieldset><legend>어떤 점이 이상한가요?</legend>${R.map((t, i) => `<label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="radio" name="why" value="${i}" ${i ? '' : 'checked'} style="width:22px;height:22px;accent-color:var(--pri)">${t}</label>`).join('')}</fieldset><label class="f">덧붙일 말<textarea name="memo" rows="3" maxlength="500"></textarea></label>`, [['send', '신고 저장', 'r'], ['', '취소', 's']]);
  if (v !== 'send') return;
  const f = $('form', el);
  state().reports.push({ t: Date.now(), g: q.g, s: q.s, id: q.id, u: q.unit, y: q.type, why: R[f.why.value], memo: f.memo.value.trim() });
  save(); toast('신고를 저장했어요. 기록 화면에서 모아 복사할 수 있어요.');
}

export const actions = {
  'q-leave': leave,
  'q-pick': (d) => { if (Q.res[Q.cur] && instant()) return; const i = Number(d.i); Q.ans[Q.cur] = Q.ans[Q.cur] === i ? null : i; for (const x of ['.ch', '.mrow button']) $$(x, root()).forEach((b, k) => b.setAttribute('aria-checked', Q.ans[Q.cur] === k)); if (Q.ans[Q.cur] == null) delete Q.ans[Q.cur]; if (Q.ans[Q.cur] === i) uncut(i); foot1(); save(); },
  'q-cut': (d) => cut(Number(d.i)),
  'q-conf': (d, b) => { const n = Q.cur; Q.conf[n] = !Q.conf[n]; b.setAttribute('aria-pressed', !!Q.conf[n]); if (Q.conf[n]) toast('맞혀도 복습 상자에 넣을게요.'); save(); },
  'q-grade': grade,
  'q-next': async (d) => { await extend(); await touch.turn(d?.from); const N = Q.items.length; if (Object.keys(Q.res).length >= N) return result(); for (let k = 1; k <= N; k++) { const n = (Q.cur + k) % N; if (!Q.res[n]) return show(n); } },
  'q-go': (d) => { if ($('#dlg').open) $('#dlg').close(''); show(Math.max(0, Math.min(Q.items.length - 1, Number(d.n)))); },
  'q-see': (d) => see(Number(d.n)),
  'q-result': () => result(),
  'q-submit': submit,
  'q-sheet': async () => { if (Q.end) return result(); const { v } = await ask('답안지', sheet(false), late() ? [['', '계속 풀기', 's'], ['sub', '제출하기', 'r']] : [['', '계속 풀기']], 'wide'); if (v === 'sub') submit(); },
  'q-report': report,
  'q-syn': (d, b) => { const o = state().opt; o.nosyn = !o.nosyn; save(); b.closest('.rd').classList.toggle('nosyn', o.nosyn); b.textContent = SYN_T[+o.nosyn]; },
  'v-toggle': (d, b) => b.closest('.player').parentNode.P.toggle(),
  'v-skip': (d, b) => b.closest('.player').parentNode.P.skip(Number(d.d)),
  'v-rate': (d, b) => { state().opt.rate = Number(d.r); save(); b.closest('.player').parentNode.P.setRate(Number(d.r)); },
};
touch.link({ pick: (i) => { if (Q.ans[Q.cur] !== i) actions['q-pick']({ i }); }, cut, grade: () => grade(), next: (from) => actions['q-next']({ from }), ready: () => instant() && Q.ans[Q.cur] != null && Q.ans[Q.cur] !== '' });
export const inputs = {
  'v-seek': (el) => el.closest('.player').parentNode.P.seek(Number(el.value)),
};
export function typing(el) {
  if (el.id !== 'sa') return;
  el.value = el.value.replace(/\D/g, '').slice(0, 3);
  if (el.value === '') delete Q.ans[Q.cur]; else Q.ans[Q.cur] = String(Number(el.value));
  foot(); save();
}
export { recLevel, responses, plain };
