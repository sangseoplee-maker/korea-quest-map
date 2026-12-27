// 앱을 '한 장씩' 찍는 도구: 시계를 멈추고 한 장마다 1/30초씩 흘려 보냄 (느린 기기에서도 매끄러운 영상)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const INIT = () => {
  const R = window.requestAnimationFrame.bind(window), C = window.cancelAnimationFrame.bind(window), P = performance.now.bind(performance);
  let film = false, vt = 0, id = 1e7; const q = new Map();
  window.requestAnimationFrame = (f) => { if (film) { q.set(++id, f); return id; } return R((t) => (film ? q.set(++id, f) : f(t))); };
  window.cancelAnimationFrame = (i) => { q.delete(i); C(i); };
  performance.now = () => (film ? vt : P());
  window.__film = {
    on() { vt = P(); film = true; }, off() { film = false; const L = [...q.values()]; q.clear(); L.forEach((f) => R(f)); },
    step(ms) { vt += ms; const L = [...q.values()]; q.clear(); for (const f of L) { try { f(vt); } catch (e) { console.error('step', e); } } return vt; },
    anim(ms) { for (const a of document.getAnimations()) { if (a.playState === 'running') { a.pause(); } const e = a.effect?.getComputedTiming(); if (a.currentTime == null) a.currentTime = 0; a.currentTime = Math.min(Number(a.currentTime) + ms, e && isFinite(e.endTime) ? e.endTime : 1e12); if (e && isFinite(e.endTime) && a.currentTime >= e.endTime) { try { a.finish(); } catch {} } } },
  };
};
async function open({ area, lang = 'ko', w = 540, h = 960, dsf = 2, set = {}, q = '', seg = 'app', me = null, seed = 0 }) {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dsf });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  // 한국 시각 오전 10시쯤으로 (인사말·추천이 낮에 맞게)
  await p.addInitScript(() => { const R = Date, h = (new R().getUTCHours() + 9) % 24, off = (10 - h) * 3600e3; class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } } window.Date = D; });
  await p.addInitScript(INIT);
  if (seed) await p.addInitScript((a) => { Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, seed);
  if (me) await p.addInitScript((m) => localStorage.setItem('kqm-avatar', JSON.stringify(m)), me);
  await p.addInitScript((set) => { localStorage.setItem('kqm-guide-v1', '1'); localStorage.setItem('kqm-intro-v2', '1'); localStorage.setItem('kqm-ticker', 'fold'); localStorage.setItem('kqm-settings', JSON.stringify({ view: 'dio', viewV: 1, style: 'real', styleV: 2, weather: 'clear', time: 'day', quality: 'high', ...set })); }, set);
  await p.goto(`http://localhost:8765/${lang}/${seg ? seg + '/' : ''}?area=${area}&debug3d${q}`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__kqmCtrl?.data && window.__kqmCtrl?.meta, null, { timeout: 90000 });
  return { b, p };
}
async function shoot(p, { dir, n, ms = 1000 / 30, from = 0, drive, page = false, q = 0.93 }) {
  fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  for (let i = from; i < n; i++) {
    const f = path.join(dir, String(i).padStart(4, '0') + '.jpg');
    if (!page) {
      const s = await p.evaluate(([i, n, ms, q]) => { window.__drive?.(i, n, i / Math.max(1, n - 1)); window.__film.step(ms); return window.__kqmCtrl.renderer.domElement.toDataURL('image/jpeg', q); }, [i, n, ms, q]);
      fs.writeFileSync(f, Buffer.from(s.split(',')[1], 'base64'));
    } else {
      await p.evaluate(([i, n, ms]) => { window.__drive?.(i, n, i / Math.max(1, n - 1)); window.__film.step(ms); window.__film.anim(ms); }, [i, n, ms]);
      await p.screenshot({ path: f, type: 'jpeg', quality: 94 });
    }
    if (i === from + 4) console.log(dir, 'per frame', Math.round((Date.now() - t0) / 5), 'ms');
  }
  console.log(dir, 'done', n, Math.round((Date.now() - t0) / 1000) + 's');
}
module.exports = { open, shoot };
