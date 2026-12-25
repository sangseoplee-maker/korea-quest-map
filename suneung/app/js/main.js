import { boot, state, onChange } from './store.js';
import { $, toast } from './ui.js';
import { icon } from './render.js';
import * as views from './views.js';
import * as quiz from './quiz.js';

const names = views.TABS.map(([k]) => k);
let tab = 'today';
function route() {
  const h = location.hash.slice(1), [a, b] = h.split('-');
  if (names.includes(a)) { tab = a; if (a === 'test' && ['mini', 'irt', 'mock', 'bank'].includes(b)) views.setMode(b); }
}
function paint() {
  const first = !state().grade;
  $('#tabs').hidden = first;
  if (first) return views.first();
  $('#tabs').innerHTML = views.TABS.map(([k, t]) => `<button data-a="tab" data-x="${k}" ${k === tab ? 'aria-current="page"' : ''}>${icon(k)}<span>${t}</span></button>`).join('');
  const f = document.activeElement?.closest?.('#view [data-a]')?.dataset, key = f && `[data-a="${f.a}"]${f.v ? `[data-v="${f.v}"]` : ''}${f.k ? `[data-k="${f.k}"]` : ''}${f.x ? `[data-x="${f.x}"]` : ''}${f.s ? `[data-s="${f.s}"]` : ''}${f.g ? `[data-g="${f.g}"]` : ''}`;
  views[tab]();
  if (key) $(`#view ${key}`)?.focus({ preventScroll: true });
}
views.onRepaint(paint);
quiz.onClose(paint);
const actions = { ...views.actions, ...quiz.actions, tab: (d) => { tab = d.x; history.replaceState(null, '', `#${tab}`); paint(); scrollTo(0, 0); $('#view').focus({ preventScroll: true }); } };
addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = actions[b.dataset.a]; if (f) { e.preventDefault(); Promise.resolve(f(b.dataset, b)).catch((x) => { console.error(x); toast('문제가 생겼어요. 다시 눌러 주세요.'); }); } });
addEventListener('change', (e) => { const el = e.target; if (el.dataset?.c) views.change(el); if (el.dataset?.aIn) quiz.inputs[el.dataset.aIn]?.(el); });
addEventListener('input', (e) => { if (e.target.id === 'cq') views.setCardQuery(e.target.value); quiz.typing(e.target); });
addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'sa') { e.preventDefault(); if (quiz.live()?.k !== 'm' && !quiz.live()?.hold) quiz.grade(); }
  if (/^Arrow/.test(e.key) && e.target.getAttribute?.('role') === 'radio') { const g = [...e.target.closest('[role=radiogroup]').querySelectorAll('[role=radio]')], i = g.indexOf(e.target) + (/Right|Down/.test(e.key) ? 1 : -1); e.preventDefault(); g[(i + g.length) % g.length].focus(); }
  if (e.key === 'Escape' && quiz.live() && !$('#dlg').open) quiz.leave();
});
addEventListener('hashchange', () => { route(); paint(); });
$('#dlg').addEventListener('click', (e) => { if (e.target.id === 'dlg') e.target.close(''); });

boot();
views.applyOpt();
views.recall();
route();
const load = () => views.loadMetas().then(() => { if (state().open && !quiz.live()) quiz.resume(state().open); else if (!quiz.live()) paint(); }).catch(() => toast('문항 목록을 받지 못했어요. 연결을 확인하고 새로 고쳐 주세요.'));
// 계정에 있던 기록이 뒤늦게 도착했을 때(새 기기라면 이때 학년을 처음 안다)
onChange(() => { if (quiz.live()) return quiz.rebind(); paint(); if (state().grade) load(); });
paint();
if (state().grade) load();
