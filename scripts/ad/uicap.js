// 탭 화면(3D 없음) 찍기: node uicap.js <info|trip|comm> <ko|en> [N] — f/<장면>/<말>/NNNN.png + taps.json
const { chromium } = require('playwright'), fs = require('fs'); const src = fs.readFileSync('film.js', 'utf8'), INIT = src.slice(src.indexOf('const INIT = ') + 13, src.indexOf('async function open(')).trim().replace(/;$/, '');
const [,, name, lang, N] = process.argv;
const TAB = { ko: { comm: /커뮤니티/, info: /관광정보/, me: /내 정보/ }, en: { comm: /Community|Talk/, info: /Explore|Info|Guide/, me: /Me|My/ } };
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const S = {
  info: { tab: 2, n: 186, async run({ f, scroll, tap, p }) {
    if (f === 0) this.y = await p.evaluate(() => { const s = [...document.querySelectorAll('[data-scroll]')].filter((e) => e.offsetParent).pop(); const e = [...s.querySelectorAll('[data-im]')].find((e) => e.closest('[class*="places"]')); return e.getBoundingClientRect().top + s.scrollTop - 128; });
    if (f >= 16 && f <= 78) await scroll(this.y * io((f - 16) / 62));
    if (f === 100) await tap('[class*="places"] button, [class*="places"] a', 0);
    if (f >= 134 && f <= 172) await scroll(330 * io((f - 134) / 38), true);
  } },
  trip: { tab: 3, n: 126, async run({ f, scroll, tap, p }) {
    if (f === 0) { this.y = await p.evaluate(() => { const s = [...document.querySelectorAll('[data-scroll]')].filter((e) => e.offsetParent).pop(); const h = document.querySelector('[data-phase]').closest('section').querySelector('h2,h1'); return h.getBoundingClientRect().top + s.scrollTop - 22; }); await scroll(this.y); }
    if (f >= 18 && f <= 62) await scroll(this.y + 780 * io((f - 18) / 44));
    if (f >= 70 && f <= 96) await scroll(this.y + 780 * (1 - io((f - 70) / 26)));
    if (f === 118) await tap('[data-phase] [class*="days"] button[class*="text"]', 0, true);
  } },
  comm: { tab: 1, n: 186, async run({ f, tap, p, click }) {
    const k = { 22: 'trip', 42: 'food', 62: 'spot', 82: 'ask', 102: 'all' }[f]; if (k) await tap(`[data-ix="${k}"]`, 0);
    if (f === 124) await tap('[class*="decks"] button', 0);
    if (f === 146 || f === 166) await click('[class*="deck"] button[class*="mv"]:not([data-prev])');
  } },
};
(async () => {
  const s = S[name], b = await chromium.launch({ args: ['--disable-3d-apis'] }), dir = `f/${name}/${lang}`; fs.mkdirSync(dir, { recursive: true });
  const c = await b.newContext({ viewport: { width: 400, height: 565 }, deviceScaleFactor: 2.4, hasTouch: true }), p = await c.newPage(); p.on('pageerror', (e) => !/WebGL/.test(e.message) && console.log('ERR', e.message.slice(0, 200)));
  // 사진은 한 번 받아 두고 다시 씀
  fs.mkdirSync('pc', { recursive: true }); await p.route(/tong\.visitkorea|wikimedia/, async (r) => { const u = r.request().url(), f = 'pc/' + require('crypto').createHash('md5').update(u).digest('hex'); if (!fs.existsSync(f)) { try { require('child_process').execFileSync('curl', ['-s', '-f', '-m', '25', '--retry', '3', '--retry-all-errors', '-o', f + '.' + process.pid, u]); fs.renameSync(f + '.' + process.pid, f); } catch { return r.abort(); } } r.fulfill({ body: fs.readFileSync(f), contentType: 'image/jpeg' }); });
  await p.addInitScript(() => { const R = Date, h = (new R().getUTCHours() + 9) % 24, off = (10 - h) * 3600e3; class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } } window.Date = D; });
  await p.addInitScript(`(${INIT})()`);
  await p.addInitScript(() => { localStorage.setItem('kqm-intro-v2', '1'); localStorage.setItem('kqm-guide-v1', '1'); const d = (n) => { const t = new Date(Date.now() + n * 864e5 + 9 * 36e5); return t.toISOString().slice(0, 10); }; localStorage.setItem('kqm-trip', JSON.stringify({ cities: ['seoul', 'busan'], start: d(12), end: d(16), likes: ['culture', 'food'] })); });
  await p.goto(`http://localhost:8765/${lang}/app/?area=gyeongbok`, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('nav button', { timeout: 60000 }); await p.waitForTimeout(700);
  await p.locator('nav button').nth(s.tab).click(); await p.waitForTimeout(3500);
  // 그림을 미리 받아 둠: 끝까지 한 번 훑음
  await p.evaluate(async () => { const s = [...document.querySelectorAll('[data-scroll]')].filter((e) => e.offsetParent).pop(); for (let y = 0; y < Math.min(s.scrollHeight, 5200); y += 420) { s.scrollTop = y; await new Promise((r) => setTimeout(r, 260)); } s.scrollTop = 0; }); await p.waitForTimeout(1500);
  for (let k = 0; k < 40; k++) { const bad = await p.evaluate(() => [...document.images].filter((i) => i.offsetParent && !(i.complete && i.naturalWidth)).map((i) => { i.loading = 'eager'; return i.src; })); if (!bad.length) break; if (k % 10 === 9) console.log('기다림', bad.length, bad[0]); await p.waitForTimeout(500); }
  await p.evaluate(() => document.fonts.ready); await p.addStyleTag({ content: '::-webkit-scrollbar{display:none} *{scroll-behavior:auto!important;scroll-snap-type:none!important}' });
  const taps = [], n = N ? +N : s.n; await p.evaluate(() => window.__film.on());
  const scroll = (y, top) => p.evaluate(([y, top]) => { const L = [...document.querySelectorAll('[data-scroll], [class*="Detail"] , [role="dialog"], [role="dialog"] *')].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').filter((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY)); const e = top ? L.filter((e) => e.closest('[role="dialog"]')).pop() ?? L.pop() : L.filter((e) => e.matches('[data-scroll]')).pop(); if (e) e.scrollTop = y; return e?.className; }, [y, top]);
  let f = 0;
  const tap = async (sel, i, dry) => { const r = await p.evaluate(([sel, i, dry]) => { const e = [...document.querySelectorAll(sel)].filter((e) => e.offsetParent && e.getBoundingClientRect().width > 4)[i]; if (!e) return null; const b = e.getBoundingClientRect(); if (!dry) e.click(); return [b.x + b.width / 2, b.y + b.height / 2, e.textContent.slice(0, 20)]; }, [sel, i, dry]); console.log(name, lang, f, r); if (r) taps.push([f, r[0] / 400, Math.min(.96, r[1] / 565)]); };
  const click = (sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent)[0]?.click(), sel);
  for (; f < n; f++) {
    await s.run({ f, scroll, tap, p, click }); await p.waitForTimeout(6);
    await p.evaluate(() => { window.__film.step(1000 / 30); window.__film.anim(1000 / 30); });
    await p.screenshot({ path: `${dir}/${String(f).padStart(4, '0')}.png` });
  }
  fs.writeFileSync(`${dir}/taps.json`, JSON.stringify(taps)); console.log(name, lang, 'done'); await b.close();
})().catch((e) => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
