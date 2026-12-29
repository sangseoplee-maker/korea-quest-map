import { boot, state, onChange } from './store.js';
import { $, toast } from './ui.js';
import { icon } from './render.js';
import * as views from './views.js';
import * as quiz from './quiz.js';
import * as goal from './goal.js';
import * as skins from './skins.js';
import * as pool from './pool.js';
import * as paper from './paper.js';

const names = views.TABS.map(([k]) => k);
let tab = 'today';
function route() {
  const h = location.hash.slice(1), [a, b] = h.split('-');
  if (a === 'skin') skins.reopen();
  if (names.includes(a)) { tab = a; if (a === 'test' && ['mini', 'irt', 'mock', 'bank'].includes(b)) views.setMode(b); if (a === 'record') views.setRec(b); }
}
function paint() {
  const first = !state().grade, pick = skins.picking();
  $('#tabs').hidden = first || pick || goal.joining();
  if (first) return views.first();
  if (pick) return skins.picker();
  if (goal.joining()) return goal.join();
  $('#tabs').style.setProperty('--i', names.indexOf(tab));
  $('#tabs').innerHTML = views.TABS.map(([k, t]) => `<button data-a="tab" data-x="${k}" ${k === tab ? 'aria-current="page"' : ''}>${icon(k)}<span>${t}</span></button>`).join('');
  const f = document.activeElement?.closest?.('#view [data-a]')?.dataset, key = f && `[data-a="${f.a}"]${f.v ? `[data-v="${f.v}"]` : ''}${f.k ? `[data-k="${f.k}"]` : ''}${f.x ? `[data-x="${f.x}"]` : ''}${f.s ? `[data-s="${f.s}"]` : ''}${f.g ? `[data-g="${f.g}"]` : ''}`;
  views[tab]();
  if (key) $(`#view ${key}`)?.focus({ preventScroll: true });
}
views.onRepaint(paint);
quiz.onClose(paint);
paper.onClose(paint);
quiz.onPlanned(goal.finishBlock);
views.onTab((x) => actions.tab({ x }));
const actions = { ...views.actions, ...goal.actions, ...quiz.actions, ...paper.actions, tab: (d) => { tab = d.x; history.replaceState(null, '', `#${tab}`); paint(); scrollTo(0, 0); $('#view').focus({ preventScroll: true }); } };
addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = actions[b.dataset.a]; if (f) { e.preventDefault(); Promise.resolve(f(b.dataset, b)).catch((x) => { console.error(x); toast('문제가 생겼어요. 다시 눌러 주세요.'); }); } });
addEventListener('change', (e) => { const el = e.target; if (el.dataset?.c) views.change(el); if (el.dataset?.p) goal.change(el); if (el.dataset?.aIn) (quiz.inputs[el.dataset.aIn] || paper.inputs[el.dataset.aIn])?.(el); });
addEventListener('input', (e) => { if (e.target.id === 'cq') views.setCardQuery(e.target.value); if (e.target.dataset?.gi) goal.input(e.target); if (e.target.dataset?.prt) paper.input(e.target); quiz.typing(e.target); });
addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'sa') { e.preventDefault(); if (quiz.live()?.k !== 'm' && !quiz.live()?.hold) quiz.grade(); }
  if (/^Arrow/.test(e.key) && e.target.getAttribute?.('role') === 'radio') { const g = [...e.target.closest('[role=radiogroup]').querySelectorAll('[role=radio]')], i = g.indexOf(e.target) + (/Right|Down/.test(e.key) ? 1 : -1); e.preventDefault(); g[(i + g.length) % g.length].focus(); }
  if (e.key === 'Escape' && !$('#dlg').open) { if (quiz.live()) quiz.leave(); else if (paper.live()) paper.close(); }
});
addEventListener('hashchange', () => { route(); paint(); });
$('#dlg').addEventListener('click', (e) => { if (e.target.id === 'dlg') e.target.close(''); });

pool.recall();
boot();
views.applyOpt();
views.recall();
route();
const load = () => views.loadMetas().then(() => { if (state().open && !quiz.live()) quiz.resume(state().open); else if (!quiz.live() && !goal.joining() && !skins.picking()) paint(); }).catch(() => toast('문항 목록을 받지 못했어요. 연결을 확인하고 새로 고쳐 주세요.'));
// 계정에 있던 기록이 뒤늦게 도착했을 때(새 기기라면 이때 학년을 처음 안다)
onChange(() => { views.applyOpt(); if (quiz.live()) return quiz.rebind(); if (goal.arrive()) paint(); if (state().grade) load(); });
// 실제 정답률이 도착했거나 새로 계산했을 때
pool.onNews(() => { if (!quiz.live() && !goal.joining() && !skins.picking() && state().grade && !$('#dlg').open) paint(); });
paint();
if (state().grade) load();
