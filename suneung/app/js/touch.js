// 문제 화면에서 인터페이스마다 다른 손짓과 표시. 채점과 기록은 quiz.js가 맡고 여기서는 그쪽 함수를 부르기만 한다.
// 손짓마다 누르기로 하는 방법이 따로 있다: 줄 긋기는 가위표, 지우개와 위로 밀기는 채점하기, 카드 넘기기는 다음 문제
import { $, $$ } from './ui.js';
import { skin } from './skins.js';
import { clamp, run, rubber, spring, grab, calm, MOVE } from './skinkit.js';

let A = {}; // quiz.js가 넘겨주는 것: pick(번호), cut(번호), grade(), next(), ready(): 채점할 답이 있는가
export const link = (o) => { A = o; };
const root = () => $('#quiz');

/** 급식판에서는 해설을 조리법처럼 부른다 */
const TRAY = { '어디서 시작할까': '재료 살피기', '차근차근 풀기': '조리 순서', '자주 나오는 오답': '자주 태우는 곳' };
export const word = (t) => (skin() === 'tray' && TRAY[t]) || t;
/** 형광펜: 선택지마다 붙는 가위표(줄 긋기 대신 누르는 곳) */
export const cutter = (i, on) => (skin() === 'marker' ? `<button class="xo" data-a="q-cut" data-i="${i}" aria-pressed="${on}" aria-label="${i + 1}번 줄 그어 지우기"><i></i></button>` : '');
/** 마킹: 아래쪽 큰 타원 다섯 개 */
export const markRow = (my) => (skin() === 'omr' ? `<div class="mrow" role="radiogroup" aria-label="답 칠하기">${[0, 1, 2, 3, 4].map((i) => `<button role="radio" aria-checked="${my === i}" data-a="q-pick" data-i="${i}" aria-label="${i + 1}번"><i></i><b>${i + 1}</b></button>`).join('')}</div>` : '');

// ── 지문의 근거에 형광펜 ─────────────────────────
const strip = (s) => String(s ?? '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '');
/** 해설이 따옴표로 옮긴 말과 ‘(나)의 2문단’ 같은 자리를 지문에서 찾아 칠한다. 찾은 곳이 있으면 true */
export function evidence(q, a) {
  const pas = $('.pas', root()); if (!pas) return false;
  const T = strip([a.sol, a.why?.[a.ans], ...(a.st || []).map(([, b]) => b)].join(' ')), all = pas.textContent, seen = new Set(); let hit = 0;
  for (const [, w] of T.matchAll(/[‘“]([^‘’“”]{4,}?)[.,]?[’”]/g)) if (!seen.has(w) && seen.size < 6 && all.includes(w)) { seen.add(w); hit += paintText(pas, w); }
  const at = T.match(/근거는 ?(?:\(([가-다])\)의 )?(\d)문단/);
  if (at) {
    const P = $$('p', pas); let from = 0;
    if (at[1]) from = Math.max(0, P.findIndex((p) => p.textContent.trim().startsWith(`(${at[1]})`)));
    const p = P[from + Number(at[2]) - 1]; if (p) { p.classList.add('ev'); hit++; }
  }
  return hit > 0;
}
/** 글 한 토막을 찾아 <mark>로 감싼다. 밑줄 같은 태그에 걸친 말은 토막마다 감싼다 */
function paintText(box, w) {
  const tw = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), N = []; let n, s = '';
  while ((n = tw.nextNode())) if (!n.parentElement.closest('.katex')) { N.push([n, s.length]); s += n.data; }
  const a = s.indexOf(w), b = a + w.length; if (a < 0) return 0;
  for (const [t, at] of N) {
    const x = Math.max(0, a - at), y = Math.min(t.length, b - at); if (x >= y) continue;
    const mid = x ? t.splitText(x) : t; if (y - x < mid.length) mid.splitText(y - x);
    const m = document.createElement('mark'); mid.replaceWith(m); m.append(mid);
  }
  return 1;
}

// ── 채점한 뒤, 다음 문제로 ─────────────────────────
/** 교실: 풀이가 화면에 들어올 때 한 번씩 분필로 써지듯 왼쪽부터 나타난다 */
export function graded() {
  if (skin() !== 'room' || calm()) return;
  const io = new IntersectionObserver((L) => { for (const x of L) if (x.isIntersecting) { io.unobserve(x.target); run(x.target, [{ clipPath: 'inset(-4px 100% -4px 0)' }, { clipPath: 'inset(-4px 0% -4px 0)' }], 420, { easing: 'linear' }); } }, { root: $('.qbody', root()), threshold: 0.6 });
  $$('.stp h4 span', root()).forEach((h) => io.observe(h));
}
const TURN = 96, pivot = (c) => { c.style.transformOrigin = `40px ${$('.qbody', root()).scrollTop + 8}px`; }; // 내려 읽던 중이어도 보이는 화면의 왼쪽 위를 축으로 돈다
/** 고리 카드: 지금 카드를 고리 둘레로 넘긴다. from: 손으로 이미 돌린 각도 */
export async function turn(from = 0) {
  const c = $('.qin', root()); if (skin() !== 'ring' || !c) return;
  pivot(c); const a = run(c, [{ transform: `rotate(${from}deg)`, opacity: 1 }, { opacity: 1, offset: 0.6 }, { transform: `rotate(${TURN}deg)`, opacity: 0 }], 240, { easing: from ? 'cubic-bezier(.23,1,.32,1)' : MOVE, fill: 'forwards' });
  if (a) await a.finished.catch(() => {});
}

// ── 손짓 ─────────────────────────
addEventListener('pointerdown', (e) => {
  const t = e.target; if (e.button || !t.closest || !t.closest('#quiz')) return;
  const k = skin();
  if (k === 'marker') { const c = t.closest('.ch:not(:disabled)'); if (c) strike(c, e); }
  if (k === 'omr') { const r = t.closest('.mrow'); if (r) slide(r, e); }
  if (k === 'room') { const b = t.closest('[data-a=q-grade]:not(:disabled)'); if (b) wipe(b, e); }
  if (k === 'ring' && $('.qfoot [data-a=q-next]') && !t.closest('button,a,input,summary,.fig-w,.dt,.player')) { const c = t.closest('.qin'); if (c) flip(c, e); }
});
/** 형광펜: 선택지를 옆으로 그으면 줄을 긋는다. 이미 그은 것을 다시 그으면 되살린다 */
function strike(c, e) {
  const w = c.getBoundingClientRect(); let l = document.createElement('i'); l.className = 'pen1';
  grab(c, e, { axis: 'x', start() { c.append(l); }, move(dx, dy, m) { const a = clamp(e.clientX - w.left, 0, w.width), b = clamp(m.clientX - w.left, 0, w.width); l.style.clipPath = `inset(0 ${w.width - Math.max(a, b)}px 0 ${Math.min(a, b)}px)`; },
    end(dx, dy, vx) { l.remove(); if (Math.abs(dx) > w.width * 0.3 || Math.abs(vx) > 0.11) A.cut(Number(c.dataset.i)); } });
}
/** 마킹: 손가락을 따라 칠할 번호가 바뀌고, 위로 밀면 채점한다. 이미 고른 답이 있으면 곧장 위로 밀 때 답을 바꾸지 않는다 */
function slide(r, e) {
  const B = $$('button', r), X = B.map((b) => b.getBoundingClientRect()), was = B.findIndex((b) => b.getAttribute('aria-checked') === 'true'); let on = -1, up = 0, sp;
  const at = (x) => X.reduce((n, b, i) => (Math.abs(x - b.left - b.width / 2) < Math.abs(x - X[n].left - X[n].width / 2) ? i : n), 0), show = (i) => { if (i !== on) { on = i; B.forEach((b, j) => b.classList.toggle('over', j === i)); } };
  grab(r, e, { axis: 'both', start() { sp?.stop(); if (was < 0) show(at(e.clientX)); }, move(dx, dy, m) { up = Math.min(0, dy + 14); if (up < 0 && Math.abs(dy) > Math.abs(dx) * 0.6) { r.style.transform = `translateY(${rubber(up, -44, 0, 0.18)}px)`; } else { up = 0; r.style.transform = ''; if (was < 0 || on >= 0 || Math.abs(dx) > 10) show(at(m.clientX)); } },
    end(dx, dy, vx, vy) {
      B.forEach((b) => b.classList.remove('over')); const go = up < 0 && (up < -34 || vy < -0.11);
      if (on >= 0 && on !== was) A.pick(on);
      if (up) sp = spring(rubber(up, -44, 0, 0.18), 0, vy, (y) => { r.style.transform = y ? `translateY(${y}px)` : ''; }, { f: 0.3, b: 0.2, eps: 0.2 });
      if (go && A.ready()) A.grade();
    } });
}
/** 교실: 지우개를 오른쪽으로 밀면 채점한다 */
function wipe(b, e) {
  const w = b.clientWidth - 64; let x = 0; const lay = (v) => b.style.setProperty('--x', `${v}px`);
  grab(b, e, { axis: 'x', start() { b.classList.add('drag'); }, move(dx) { x = rubber(dx, 0, w, 0.15); lay(x); }, end(dx, dy, vx) {
    if (x > w * 0.45 || vx > 0.11) { spring(x, w, Math.max(0, vx), (v) => lay(Math.min(v, w)), { f: 0.2, b: 0, eps: 1 }); A.grade(); } else spring(x, 0, vx, lay, { f: 0.3, b: 0.15, eps: 0.3 }, () => b.classList.remove('drag'));
  } });
}
/** 고리 카드: 채점한 카드를 왼쪽으로 밀어 넘긴다 */
function flip(c, e) {
  let a = 0, x0, y0; const at = (x, y) => (Math.atan2(Math.max(150, y - y0), x - x0) * 180) / Math.PI, lay = (v) => { c.style.transform = v ? `rotate(${v}deg)` : ''; };
  grab(c, e, { axis: 'x', start() { pivot(c); x0 = c.getBoundingClientRect().left + 40; y0 = $('.qbody', root()).getBoundingClientRect().top + 8; }, move(dx, dy, m) { a = rubber(at(m.clientX, m.clientY) - at(e.clientX, e.clientY), 0, 70, 0.12); lay(a); }, end(dx, dy, vx) { if (dx < -110 || vx < -0.35) A.next(a); else spring(a, 0, -vx / 5, lay, { f: 0.34, b: 0.16, eps: 0.02 }); } });
}
