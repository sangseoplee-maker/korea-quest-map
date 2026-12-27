// node cap.js <장면> <gl|ko|en> [장수] [시작]  — gl = 3D 화면만, ko/en = 앱 글·핀만 (바탕 비움)
const { open } = require('./film'); const fs = require('fs');
const [,, name, pass, N, FROM] = process.argv, ui = pass !== 'gl', lang = ui ? pass : 'ko';
const AV = { kf4: [0, 'sweep', 1, 'knit', 8], km4: [1, 'side', 0, 'cardigan', 9], wf3: [0, 'mid', 3, 'shirt', 11], bm3: [3, 'fade', 0, 'sweat', 13], bf3: [3, 'coils', 0, 'rib', 12], wm3: [1, 'swept', 2, 'overshirt', 10], kf5: [0, 'bangs', 1, 'cardigan', 15], kf7: [0, 'tail', 0, 'overshirt', 14] };
const look = (f, acc = 'none') => ({ name: '', face: f, skin: AV[f][0], hair: AV[f][1], hairColor: AV[f][2], eyes: 'sparkle', outfit: AV[f][3], outfitColor: AV[f][4], hat: 'none', acc, pet: 'none' });
const WIDE = [480, 504, 2.6666667], PH = [405, 504, 2.6666667];
const S = {
  bukchon: { area: 'gyeongbok', n: 96, size: WIDE, me: look('kf4', 'backpack'), walk: [37.5829, 126.9836, -2.83], yaw: 0.05 },
  myeong: { area: 'myeongdong', n: 96, size: WIDE, time: 'night', me: look('wm3'), walk: [37.5628, 126.9838, 0.3], yaw: -0.05 },
  market: { area: 'dongdaemun', n: 96, size: WIDE, me: look('bf3', 'camera'), walk: [37.57012, 126.999799, null], market: true, yaw: 0.04 },
  haeundae: { area: 'haeundae', n: 96, size: WIDE, me: look('kf7'), walk: [35.1590, 129.1655, 1.2], run: true, yaw: 0.0 },
  gyeonghoe: { area: 'gyeongbok', n: 96, size: WIDE, me: look('kf4', 'backpack'), walk: [37.5790, 126.9757, 2.7], yaw: 0.04 },
  palace: { area: 'gyeongbok', n: 168, size: WIDE, at: [37.5788, 126.977], cam: { vh: [1500, 360], az: [-0.75, 0.0], el: [46, 21], up: [0, 12] } },
  jamsil: { area: 'jamsil', n: 120, size: WIDE, time: 'sunset', at: [37.51255, 127.10266], cam: { vh: [760, 620], az: [0.9, 0.4], el: [24, 17], up: [190, 220] } },
  plan: { area: 'gyeongbok', n: 168, size: PH, at: [37.5748, 126.9805], ui: 'plan', cam: { vh: [2150, 1750], az: [0.32, 0.12], el: [52, 50], up: [0, 0] } },
  pins: { area: 'gyeongbok', n: 168, size: PH, at: [37.5738, 126.9845], ui: 'pins', cam: { vh: [1500, 1150], az: [0.1, -0.1], el: [46, 42], up: [0, 0] } },
  talk: { area: 'myeongdong', n: 192, size: PH, me: look('kf5'), ui: 'talk', walk: [37.5636, 126.985, 0.23] },
};
const s = S[name], n = +(process.env.TOTAL || s.n), STEP = +(process.env.STEP || 1), dir = `${process.env.OUT || "f"}/${name}/${pass}`; fs.mkdirSync(dir, { recursive: true });
const click = (p, re) => p.evaluate((re) => { const r = new RegExp(re); const b = [...document.querySelectorAll('button')].find((b) => b.offsetWidth && r.test((b.textContent + '|' + (b.getAttribute('aria-label') ?? '')).trim())); b?.click(); return b ? b.textContent.trim().slice(0, 30) : 'NONE ' + re; }, re);
(async () => {
  const [w, h, dsf] = s.size, t0 = Date.now();
  const set = { time: s.time ?? 'day', quality: true, dust: 0 };
  const { chromium } = require('playwright'); void chromium;
  const { b, p } = await open({ area: s.area, lang, w, h, dsf, seg: '', set, me: s.me, seed: 7 });
  const ev = (f, a) => p.evaluate(f, a);
  if (s.walk) {
    await ev(([la, lo, f, m]) => window.__kqmCtrl.setWalk(true, { lat: la, lon: lo, ...(f == null ? {} : { face: f }), market: m }), [...s.walk, !!s.market]);
    await p.waitForFunction(() => window.__kqmCtrl.street && !window.__kqmCtrl.wait, null, { timeout: 200000 });
    await ev(([f, run]) => { const c = window.__kqmCtrl, w = c.walk; if (f != null) w.face = w.camYaw = f; window.__yaw0 = w.camYaw; c.street.constructor.fixed = 0; }, [s.walk[2], !!s.run]);
  } else await p.waitForTimeout(ui ? 6000 : 11000);
  if (s.ui === 'plan') await p.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => /지도에 그리기|Draw on map/.test(b.textContent)), null, { timeout: 60000 });
  await p.evaluate(() => document.fonts.ready);
  await ev(([s]) => {
    const c = window.__kqmCtrl;
    if (s.at) { c.focusAt(s.at[0], s.at[1]); window.__tg = c.targetGoal.clone(); }
    window.__film.on(); const E = (k) => k * k * (3 - 2 * k), L = (a, k) => a[0] + (a[1] - a[0]) * k;
    window.__cam = (k) => {
      if (s.cam) { const e = E(k); c.targetGoal.copy(window.__tg); c.targetGoal.y = L(s.cam.up, e); c.target.copy(c.targetGoal); c.viewH = c.viewHGoal = Math.exp(L(s.cam.vh.map(Math.log), e)); c.az = c.azGoal = L(s.cam.az, e); c.elev = c.tiltElev = L(s.cam.el, e); }
      else if (s.yaw != null && c.walk) { c.walkIn.y = 1; c.walkIn.run = !!s.run; }
    };
  }, [s]);
  if (!ui) await ev(([r]) => { const c = window.__kqmCtrl; c.renderer.setPixelRatio(r); c.renderer.setSize(c.w, c.h, false); c.composer.setPixelRatio(r); c.composer.setSize(c.w, c.h); }, [s.pr ?? 2.25]);
  await p.waitForTimeout(500);
  // 그리기 없이 몇 걸음 미리 (첫 장부터 걷는 중이게)
  await ev(([ui, warm]) => { const c = window.__kqmCtrl, none = () => {}; window.__mute = (on) => { if (on) { window.__k = [c.renderer.render, c.composer.render, c.street?.post.render]; c.renderer.render = c.composer.render = none; if (c.street) c.street.post.render = none; } else if (!ui) { c.renderer.render = window.__k[0]; c.composer.render = window.__k[1]; if (c.street) c.street.post.render = window.__k[2]; } }; window.__mute(true); for (let i = 0; i < warm; i++) { window.__cam(0); window.__film.step(1000 / 30); } }, [ui, s.yaw != null ? 40 : 4]);
  if (s.ui) await require('./uiscene')[s.ui].start({ p, ev, click, lang, ui });
  await ev(() => window.__mute(false));
  if (ui) await p.addStyleTag({ content: 'html,body,main,div:has(>canvas),div:has(canvas){background:transparent!important} canvas{visibility:hidden!important}' });
  for (let i = +(FROM || 0); i < n; i++) {
    if (N && i >= +N) break;
    if (s.ui) await require('./uiscene')[s.ui].at?.({ p, ev, click, lang, ui, i });
    const f = `${dir}/${String(i).padStart(4, '0')}`;
    if (i % STEP) { await ev(([k, ui]) => { const c = window.__kqmCtrl, r = [c.renderer.render, c.composer.render, c.street?.post.render]; if (!ui) { c.renderer.render = c.composer.render = () => {}; if (c.street) c.street.post.render = () => {}; } window.__cam(k); window.__film.step(1000 / 30); window.__film.anim(1000 / 30); if (!ui) { c.renderer.render = r[0]; c.composer.render = r[1]; if (c.street) c.street.post.render = r[2]; } }, [i / (n - 1), ui]); continue; }
    const u = await ev(([k, ui]) => { window.__cam(k); window.__film.step(1000 / 30); if (ui) { window.__film.anim(1000 / 30); return null; } return window.__kqmCtrl.renderer.domElement.toDataURL('image/jpeg', 0.95); }, [i / (n - 1), ui]);
    if (ui) await p.screenshot({ path: f + '.png', omitBackground: true }); else fs.writeFileSync(f + '.jpg', Buffer.from(u.split(',')[1], 'base64'));
    if (i % 24 === 0) console.log(name, pass, i, Math.round((Date.now() - t0) / 1000) + 's');
  }
  console.log(name, pass, 'done', Math.round((Date.now() - t0) / 1000) + 's'); await b.close();
})().catch((e) => { console.log('FAIL', e.message.slice(0, 400)); process.exit(1); });
