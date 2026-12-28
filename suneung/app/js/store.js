// 기록 저장: 이 브라우저(localStorage)에 바로, 로그인한 사람은 자기만 볼 수 있는 저장소(db)에도 사본을 둔다.
import { blankState, migrate, mergeState, PROF_KEYS } from './core.js';

const KEY = 'suneung-machine-v1', OLD = ['suneung-bank', 'suneung-records'];
let S = blankState(), saveT = 0, syncT = 0, remote = null, syncing = false;
const subs = new Set();
export const state = () => S;
export const me = () => S.per[S.grade || 1];
export const onChange = (f) => subs.add(f);
export let where = '이 기기';

function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }
function write() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 저장 공간이 없거나 막힌 화면: 이번 방문 동안만 기억한다 */ } }

export function boot() {
  const cur = read(KEY);
  S = migrate(cur);
  if (!cur) for (const k of OLD) { const o = read(k); if (o) S = mergeState(S, migrate(Array.isArray(o) ? { rec: o } : o)); }
  addEventListener('pagehide', write);
  addEventListener('visibilitychange', () => { if (document.hidden) { write(); push(); } });
  connect();
  return S;
}
export function save() {
  S.at = Date.now();
  clearTimeout(saveT); saveT = setTimeout(write, 250);
  clearTimeout(syncT); syncT = setTimeout(push, 20000);
}
export function reset(g) { const b = blankState(); if (g) S.per[g] = b.per[g]; else S = { ...b, grade: S.grade, prof: { ...b.prof, at: Date.now(), ts: Object.fromEntries(PROF_KEYS.map((k) => [k, Date.now()])), gone: [...(S.prof.gone || []), ...S.prof.exams.map((x) => x.id)] } }; S.wiped = { ...(S.wiped || {}), [g || 'all']: Date.now() }; save(); write(); push(true); }

/** 저장소 문서는 크기 제한이 있어 학년별로 나누고, 풀이 기록은 1,500개씩 자른다. */
async function connect() {
  const c = window.claude;
  if (!c?.use) return;
  try {
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
    if (!db || !user) return;
    const id = await user.id();
    if (!id) return;
    const col = db.collection(`data/users/${id}`), snap = await col.get();
    if (snap.metadata?.fromCache) return;
    remote = db.collection(`data/users/${id}`) && ((name) => db.doc(`data/users/${id}/${name}`));
    const docs = Object.fromEntries(snap.docs.map((d) => [d.id, JSON.parse(d.data().json)]));
    if (docs.main) {
      const far = migrate(docs.main), { grade, open } = S;
      for (const g of [1, 2, 3]) far.per[g].rec = Object.keys(docs).filter((k) => k.startsWith(`rec-${g}-`)).sort().flatMap((k) => docs[k]);
      S = mergeState(S, far);
      if (grade) S.grade = grade; // 이 기기에서 보고 있던 학년과 세트는 그대로 둔다
      S.open = open || '';
      write();
    }
    where = '이 기기와 내 계정';
    subs.forEach((f) => f());
    push();
    cloud = { db, id, user }; waits.splice(0).forEach((f) => Promise.resolve(f(cloud)).catch(() => {}));
  } catch { remote = null; }
}
/** 계정에 이어졌을 때 한 번 부른다: {db, id, user} */
let cloud = null; const waits = [];
export const onCloud = (f) => { if (cloud) f(cloud); else waits.push(f); };
let sent = {};
async function push(all) {
  if (!remote || syncing) return;
  syncing = true;
  try {
    const out = {}, main = JSON.parse(JSON.stringify(S));
    for (const g of [1, 2, 3]) { const R = S.per[g].rec; main.per[g].rec = []; for (let k = 0; k * 1500 < Math.max(R.length, all ? 1 : 0); k++) out[`rec-${g}-${String(k).padStart(3, '0')}`] = JSON.stringify(R.slice(k * 1500, (k + 1) * 1500)); }
    out.main = JSON.stringify(main);
    for (const k in out) if (sent[k] !== out[k]) { await remote(k).set({ json: out[k] }); sent[k] = out[k]; }
  } catch { /* 다음 저장 때 다시 보낸다 */ } finally { syncing = false; }
}
