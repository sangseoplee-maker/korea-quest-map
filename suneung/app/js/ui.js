// 화면 공통: 요소 찾기, 대화 상자, 알림, 자판기 캔 그림
import { SUBJECTS, LEVELS } from './core.js';
import { esc } from './render.js';
export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];
let tt = 0;
export function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2600); }
/** 버튼 목록 [[값, 글, 모양]]을 보여 주고 고른 값을 돌려준다 */
export function ask(title, html, btns = [['ok', '확인']], cls = '') {
  const d = $('#dlg');
  if (d.open) d.close('');
  d.className = cls; d.returnValue = '';
  d.innerHTML = `<form method="dialog"><h2 id="dlg-t">${esc(title)}</h2><div class="dlg-b">${html}</div><div class="row-btns">${btns.map(([v, t, c = '']) => `<button class="btn ${c}" value="${v}">${esc(t)}</button>`).join('')}</div></form>`;
  return new Promise((res) => { d.addEventListener('close', () => res({ v: d.returnValue, el: d }), { once: true }); d.showModal(); (d.querySelector('.cur') || d.querySelector('.btn'))?.focus(); });
}
const CAN = { kor: ['국어', '#f26b21'], math: ['수학', '#2f6bdc'], eng: ['영어', '#f5b700'], soc: ['사회', '#8450cf'], sci: ['과학', '#0f9a8a'], mix: ['골고루', '#c9b7bd'] };
export function can(s) {
  const [t, c] = CAN[s];
  return `<svg viewBox="0 0 70 112" aria-hidden="true"><path d="M13 9h44l6 9v78l-6 9H13l-6-9V18z" fill="${c}"/><path d="M13 9h44l2.5 4h-49z" fill="#e8dfe2"/><path d="M10.500 101h49l-2.500 4H13z" fill="#0003"/><ellipse cx="35" cy="8.500" rx="22" ry="4" fill="#f7f1f3" stroke="#a5969b"/><path d="M30 8h10" stroke="#8a7a80" stroke-width="2.500" stroke-linecap="round"/><rect x="7" y="36" width="56" height="37" fill="#fff"/><text x="35" y="61" text-anchor="middle" font-family="Do Hyeon, IBM Plex Sans KR, sans-serif" font-size="${t.length > 2 ? 18.5 : 24}" fill="#17131a">${t}</text>${[0, 1, 2, 3, 4].map((i) => `<rect x="${15 + i * 8.6}" y="80" width="5.600" height="10" rx="2.800" fill="${i === 2 ? '#17131a' : 'none'}" stroke="#fff" stroke-width="1.300"/>`).join('')}<path d="M14 20v72" stroke="#fff" stroke-opacity=".38" stroke-width="5" stroke-linecap="round"/></svg>`;
}
export const lvDots = (n) => `<span class="lv" aria-hidden="true">${[1, 2, 3, 4, 5].map((i) => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
export const lvText = (n) => `난도 ${n} ${LEVELS[n].name}`;
export const dot = (s) => `<i class="dot" style="background:${SUBJECTS[s].color}"></i>`;
/** 모든 문항에 붙는 표시: 난도·유형·단원. 문제 화면, 문제은행, 복습 목록이 함께 쓴다. */
export const tags = (lv, type, unit) => `<span class="tags"><span><i>난도</i> ${lvDots(lv)} <b>${lv} ${LEVELS[lv].name}</b></span> <span><i>유형</i> <b>${esc(type)}</b></span> <span><i>단원</i> <b>${esc(unit)}</b></span></span>`;
/** 실력 맞춤 테스트의 난도 이동 그래프. rs: [[난도, 맞음], …], r: irtResult(있으면 실력 범위를 띠로 그린다) */
export function pathChart(rs, r) {
  const n = rs.length, W = 340, H = 168, L = 60, R = 10, x = (i) => (n > 1 ? L + 10 + (i * (W - L - R - 20)) / (n - 1) : (W + L) / 2), y = (l) => 14 + (5 - l) * 32, q = n > 20 ? 4 : 6;
  const grid = [1, 2, 3, 4, 5].map((l) => `<line x1="${L}" x2="${W - R}" y1="${y(l)}" y2="${y(l)}" class="g"/><text x="${L - 8}" y="${y(l) + 4}" text-anchor="end">${LEVELS[l].name}</text>`).join('');
  const band = r ? `<rect class="rng" x="${L}" width="${W - L - R}" y="${y(r.hi)}" height="${Math.max(3, y(r.lo) - y(r.hi))}"/><line class="pos" x1="${L}" x2="${W - R}" y1="${y(r.pos)}" y2="${y(r.pos)}"/>` : '';
  return `<figure class="path"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${rs.map(([l, ok], i) => `${i + 1}번 ${l}단계 ${ok ? '맞음' : '틀림'}`).join(', ')}">${band}${grid}<polyline class="ln" points="${rs.map(([l], i) => `${x(i).toFixed(1)},${y(l)}`).join(' ')}"/>${rs.map(([l, ok], i) => (ok ? `<circle class="ok" cx="${x(i).toFixed(1)}" cy="${y(l)}" r="${q}"/>` : `<circle class="no" cx="${x(i).toFixed(1)}" cy="${y(l)}" r="${q}"/>`)).join('')}</svg><figcaption><span><i class="ok"></i>맞음</span><span><i class="no"></i>틀림</span>${r ? '<span><i class="rng"></i>내 실력 범위</span>' : ''}</figcaption></figure>`;
}
