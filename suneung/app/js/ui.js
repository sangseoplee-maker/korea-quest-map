// 화면 공통: 요소 찾기, 대화 상자, 알림, 과목 표시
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
/** 과목 표시. 모양은 인터페이스마다 다르다(css/skins.css의 .mk) */
export const mark = (s) => `<span class="mk" style="--c:var(--c-${s});--ci:var(--i-${s})" aria-hidden="true">${SUBJECTS[s].name.replace('통합', '')}</span>`;
export const lvDots = (n) => `<span class="lv" aria-hidden="true">${[1, 2, 3, 4, 5].map((i) => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
export const lvText = (n) => `난도 ${n} ${LEVELS[n].name}`;
export const dot = (s) => `<i class="dot d-${s}" style="background:${SUBJECTS[s].color}"></i>`;
/** 모든 문항에 붙는 표시: 난도·유형·단원. 문제 화면, 문제은행, 복습 목록이 함께 쓴다. */
export const tags = (lv, type, unit, kl) => `<span class="tags"><span><i>난도</i> ${lvDots(lv)} <b>${lv} ${LEVELS[lv].name}</b>${kl ? ' <b class="kl">킬러</b>' : ''}</span> <span><i>유형</i> <b>${esc(type)}</b></span> <span><i>단원</i> <b>${esc(unit)}</b></span></span>`;
/** 실력 맞춤 테스트의 난도 이동 그래프. rs: [[난도, 맞음], …], r: irtResult(있으면 실력 범위를 띠로 그린다) */
export function pathChart(rs, r) {
  const n = rs.length, W = 340, H = 168, L = 60, R = 10, x = (i) => (n > 1 ? L + 10 + (i * (W - L - R - 20)) / (n - 1) : (W + L) / 2), y = (l) => 14 + (5 - l) * 32, q = n > 20 ? 4 : 6;
  const grid = [1, 2, 3, 4, 5].map((l) => `<line x1="${L}" x2="${W - R}" y1="${y(l)}" y2="${y(l)}" class="g"/><text x="${L - 8}" y="${y(l) + 4}" text-anchor="end">${LEVELS[l].name}</text>`).join('');
  const band = r ? `<rect class="rng" x="${L}" width="${W - L - R}" y="${y(r.hi)}" height="${Math.max(3, y(r.lo) - y(r.hi))}"/><line class="pos" x1="${L}" x2="${W - R}" y1="${y(r.pos)}" y2="${y(r.pos)}"/>` : '';
  return `<figure class="path"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${rs.map(([l, ok], i) => `${i + 1}번 ${l}단계 ${ok ? '맞음' : '틀림'}`).join(', ')}">${band}${grid}<polyline class="ln" points="${rs.map(([l], i) => `${x(i).toFixed(1)},${y(l)}`).join(' ')}"/>${rs.map(([l, ok], i) => (ok ? `<circle class="ok" cx="${x(i).toFixed(1)}" cy="${y(l)}" r="${q}"/>` : `<circle class="no" cx="${x(i).toFixed(1)}" cy="${y(l)}" r="${q}"/>`)).join('')}</svg><figcaption><span><i class="ok"></i>맞음</span><span><i class="no"></i>틀림</span>${r ? '<span><i class="rng"></i>내 실력 범위</span>' : ''}</figcaption></figure>`;
}
