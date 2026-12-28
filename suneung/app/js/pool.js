// 풀이 결과 나누기: 동의한 사람의 첫 풀이를 이름 없이 모으고(pool/<내 번호>), 앱 주인의 화면에서 계산한 정답률(calib/…)을 모두가 읽는다.
// 규칙(저장소 선언): pool은 본인과 앱 주인만 읽고, calib는 모두 읽고 주인만 쓴다.
import { state, onCloud } from './store.js';
import { pack, unpack, calibrate, publish, SEE } from './calib.js';
import { calib, meta, metaKeys } from './data.js';

const KEY = 'suneung-calib';
/** can: 나눌 수 있는 권한, owner: 앱 주인, sum: 주인에게 보이는 모은 결과 */
export const P = { can: false, owner: false, sum: null };
let db = null, id = '', last, busy = false, tell = () => {};
export const onNews = (f) => { tell = f; };

/** 지난번에 받은 정답률. 연결되기 전에도 쓴다 */
export function recall() { try { calib(JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* 없으면 예상 난도를 그대로 쓴다 */ } }

onCloud(async (c) => {
  ({ db, id } = c);
  const [can, owner] = await Promise.all([c.user.can?.('data.write'), c.user.isOwner?.()]);
  P.can = can !== false; P.owner = !!owner;
  await load(); await send(); if (P.owner) await gather();
  tell();
});

async function load() {
  try {
    const s = await db.collection('calib').get();
    if (s.metadata?.fromCache) return;
    const o = Object.fromEntries(s.docs.map((d) => [d.id, String(d.data().t || '')]).filter(([, t]) => t));
    calib(o); try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* 저장 공간이 없으면 이번에만 쓴다 */ }
  } catch { /* 지난번에 받은 것을 쓴다 */ }
}
/** 켠 사람은 묶음을 새로 쓰고, 끈 사람은 보낸 것을 지운다. 고르지 않았으면 아무것도 하지 않는다. */
export async function send() {
  const on = state().opt.share;
  if (!db || !P.can || busy || on == null) return false;
  busy = true;
  try {
    const ref = db.doc(`pool/${id}`);
    if (last == null) { const s = await ref.get(); if (s.metadata?.fromCache) return false; last = s.exists ? String(s.data().json) : ''; }
    const o = on ? pack(state().per) : {}, want = Object.keys(o).length ? JSON.stringify(o) : '';
    if (want !== last) { if (want) await ref.set({ v: 1, json: want }); else await ref.delete(); last = want; }
    return true;
  } catch { return false; } finally { busy = false; }
}
addEventListener('visibilitychange', () => { if (document.hidden) send(); });

/** 앱 주인: 모인 풀이로 정답률과 난도를 계산해 바뀐 것만 올린다 */
async function gather() {
  try {
    const s = await db.collection('pool').limit(1000).get();
    if (s.metadata?.fromCache) return;
    const people = s.docs.map((d) => unpack(d.data().json)).filter((x) => Object.keys(x).length), cnt = new Map();
    for (const x of people) for (const R of Object.values(x)) for (const [q] of R) cnt.set(q, (cnt.get(q) || 0) + 1);
    P.sum = { people: people.length, n: [...cnt.values()].reduce((a, b) => a + b, 0), max: Math.max(0, ...cnt.values()), list: [] };
    if (P.sum.max >= SEE) {
      const prior = new Map();
      for (const k of metaKeys) { const m = await meta(k.slice(0, -1), +k.slice(-1)); m.c_i.forEach((q, i) => prior.set(q, { s: m.s, g: m.g, lv: (m.c_l0 || m.c_l)[i], kl: i >= m.n })); }
      P.sum.list = calibrate(people, prior);
    }
    const now = calib(), next = publish(P.sum.list); let n = 0;
    for (const k of metaKeys) if ((now[k] || '') !== (next[k] || '')) { await db.doc(`calib/${k}`).set({ t: next[k] || '' }); n++; }
    if (n) { calib(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* 이번에만 쓴다 */ } }
  } catch { /* 다음에 열 때 다시 계산한다 */ }
}
/** 문항을 다시 만들 때 쓰도록 결과를 표로 적는다 */
export const table = () => ['문항\t과목\t학년\t푼 사람\t정답률\t실력을 걷어 낸 정답률\t변별도\t걸린 시간\t처음 난도\t새 난도\t살펴볼 까닭', ...(P.sum?.list || []).map((x) => [x.id, x.s, x.g, x.n, x.p.toFixed(3), x.q.toFixed(3), x.r == null ? '' : x.r.toFixed(2), x.sec, x.lv0, x.lv, x.bad].join('\t'))].join('\n');
