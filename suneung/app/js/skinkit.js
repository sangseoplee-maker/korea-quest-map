// 인터페이스들이 함께 쓰는 도구: 과목 색과 이름, 움직임(run·spring), 손짓(grab)
import { SUBJECTS, SUBJECT_KEYS as KEYS } from './core.js';
import { esc, hm } from './render.js';

export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const sh = (s) => (s ? SUBJECTS[s].name.replace('통합', '') : '복습');
export const cc = (s) => `--c:var(--c-${s || 'rev'});--ci:var(--i-${s || 'rev'})`;
export const WD = ['월', '화', '수', '목', '금', '토', '일'];
export const pressed = (m, b) => `data-a="tk" data-id="${b.id}" aria-pressed="${b.id === m.sel}"`;
export const sayB = (b) => `${sh(b.s)} ${b.t}, ${b.min}분${b.done ? ', 끝냄' : ''}`;
export const quickKeys = (m, f) => KEYS.map((s, i) => f(s, i, m.quick?.[s] || 0));
export const unitB = (r, u) => `data-a="uh" data-u="${esc(u.k)}" aria-pressed="${u.k === r.sel}" aria-label="${esc(u.k)}, ${u.n}문항 중 ${u.ok}문항 맞힘${u.weak ? ', 약한 단원' : ''}"`;
export const dayB = (w, d) => `role="radio" aria-checked="${d.d === w.sel}" data-a="pl-day" data-x="${d.d}" aria-label="${d.say}${d.min ? `, ${hm(d.min)}` : ''}"`;
/** 요일마다 세로로 쌓은 막대. 막대 조각의 모양은 인터페이스마다 css에서 정한다 */
export function week0(w) {
  const top = Math.max(60, ...w.days.map((d) => d.min));
  return `<div class="wk" role="radiogroup" aria-label="요일">${w.days.map((d) => `<button role="radio" aria-checked="${d.d === w.sel}" data-a="pl-day" data-x="${d.d}" class="${d.today ? 'td' : ''}" aria-label="${d.say}"><span class="st" style="height:${((d.min / top) * 150).toFixed(0)}px">${d.blocks.map((b) => `<i data-seg="${b.id}" class="${b.done ? 'on' : ''}" style="flex-grow:${b.min};${cc(b.s)}"></i>`).join('')}</span><b>${WD[d.wd]}</b><small>${d.num}</small></button>`).join('')}</div>`;
}

// ── 움직임 ─────────────────────────
export const OUT = 'cubic-bezier(.23,1,.32,1)', MOVE = 'cubic-bezier(.77,0,.175,1)', DRAWER = 'cubic-bezier(.32,.72,0,1)';
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/** 한 번 움직이고 끝나는 연출. 동작 줄이기를 켜면 자리 이동 없이 흐려짐만 남긴다 */
export const run = (el, kf, ms, o = {}) => (el?.animate ? el.animate(calm() ? kf.map((k) => ({ opacity: k.opacity ?? 1 })) : kf, { duration: calm() ? Math.min(ms, 160) : ms, easing: OUT, ...o }) : null);
/** 끝을 넘으면 고무줄처럼 덜 따라온다 */
export const rubber = (v, a, b, k = 0.2) => (v < a ? a + (v - a) * k : v > b ? b + (v - b) * k : v);
/** 손을 뗄 때의 속도(1ms에 움직인 만큼)를 이어받는 스프링. 언제든 stop()으로 다시 잡는다. f: 초, b: 튀는 정도 */
export function spring(from, to, v0, apply, { f = 0.4, b = 0.16, eps = 0.002 } = {}, done = () => {}) {
  const w = (2 * Math.PI) / (f * 1000), z = 1 - b, h = { x: from, v: v0 || 0, on: true, stop() { h.on = false; cancelAnimationFrame(id); return h.x; } };
  let id = 0, last = 0;
  if (calm()) { h.x = to; h.on = false; apply(to); done(); return h; }
  const tick = (t) => {
    if (!h.on) return;
    const dt = last ? Math.min(34, t - last) : 16; last = t;
    for (let n = 0; n < 6; n++) { h.v += (-w * w * (h.x - to) - 2 * z * w * h.v) * (dt / 6); h.x += h.v * (dt / 6); }
    if (Math.abs(h.x - to) < eps && Math.abs(h.v) < eps / 12) { h.x = to; h.on = false; apply(to); done(); return; }
    apply(h.x); id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick); return h;
}

// ── 손짓 ─────────────────────────
/**
 * 끌기. 6px 넘게 움직인 뒤에만 잡아서 누르기와 화면 넘기기를 막지 않는다. 둘째 손가락은 무시한다.
 * o: { axis: 'x'|'y'|'both', start(), move(dx, dy, e), end(dx, dy, vx, vy, e) }. 속도는 px/ms
 */
export function grab(el, e, o) {
  if (el.__drag) return;
  const id = e.pointerId, x0 = e.clientX, y0 = e.clientY, tr = [[e.timeStamp, x0, y0]]; let on = false; el.__drag = 1;
  const off = () => { el.__drag = 0; el.style.userSelect = ''; el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
  const mv = (m) => {
    if (m.pointerId !== id) return;
    const dx = m.clientX - x0, dy = m.clientY - y0;
    if (!on) { const a = Math.abs(dx), b = Math.abs(dy); if (Math.max(a, b) < 6) return; if ((o.axis === 'x' && b > a) || (o.axis === 'y' && a > b)) return off(); on = true; try { el.setPointerCapture(id); } catch { /* 이미 손을 뗀 뒤 */ } el.style.userSelect = 'none'; getSelection()?.removeAllRanges(); o.start?.(); }
    tr.push([m.timeStamp, m.clientX, m.clientY]); if (tr.length > 6) tr.shift();
    o.move(dx, dy, m);
  };
  const up = (m) => {
    if (m.pointerId !== id) return;
    off(); if (!on) return;
    const stop = (c) => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', stop, true); setTimeout(() => removeEventListener('click', stop, true), 60); // 놓을 때 생기는 누름은 무시한다
    if (m.type === 'pointercancel') return o.end(0, 0, 0, 0, m); // 전화가 오는 등 끊기면 하던 손짓을 되돌린다
    const a = tr[0], z = tr[tr.length - 1], dt = Math.max(1, m.timeStamp - a[0]);
    o.end(m.clientX - x0, m.clientY - y0, (z[1] - a[1]) / dt, (z[2] - a[2]) / dt, m);
  };
  el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
