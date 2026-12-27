// node cap.js <장면> <gl|ko|en> [장수] [시작]  — gl = 3D 화면만, ko/en = 앱 글·핀만 (바탕 비움)
const { open } = require('./film'); const fs = require('fs');
const [,, name, pass, N, FROM] = process.argv, ui = pass !== 'gl', lang = ui ? pass : 'ko';
const AV = { kf4: [0, 'sweep', 1, 'knit', 8], km4: [1, 'side', 0, 'cardigan', 9], wf3: [0, 'mid', 3, 'shirt', 11], bm3: [3, 'fade', 0, 'sweat', 13], bf3: [3, 'coils', 0, 'rib', 12], wm3: [1, 'swept', 2, 'overshirt', 10], kf5: [0, 'bangs', 1, 'cardigan', 15], kf7: [0, 'tail', 0, 'overshirt', 14] };
const look = (f, acc = 'none') => ({ name: '', face: f, skin: AV[f][0], hair: AV[f][1], hairColor: AV[f][2], eyes: 'sparkle', outfit: AV[f][3], outfitColor: AV[f][4], hat: 'none', acc, pet: 'none' });
const WIDE = [480, 504, 2.6666667], PH = [405, 504, 2.6666667];
const FV = [540, 960, 2], FH = [960, 540, 2], APP = [400, 565, 2.4], FMT = process.env.FMT || 'v';
const F = (o) => ({ n: 42, size: FMT === 'h' ? FH : FV, pr: 2, ...o });
const S = {
  top: { area: 'jongno', n: 130, size: APP, pr: 2.4, ui: 'top', labelSize: 1.6, at: [37.5702, 126.9822], cam: { vh: [1120, 960], az: [0.25, 0.0], el: [54, 48], up: [0, 0] } },
  draw: { area: 'gyeongbok', n: 110, size: APP, pr: 2.4, ui: 'draw', at: [37.5765, 126.9800], cam: { vh: [1900, 1500], az: [0.3, 0.05], el: [54, 46], up: [0, 0] } },
  pick: { area: 'haeundae', n: 210, size: APP, pr: 2.4, ui: 'pick', q: '&demo=drops', walk: [35.1590, 129.1655, 1.2], me: look('kf5') },
  ddp: F({ area: 'dongdaemun', time: 'night', at: [37.5667, 127.0095], cam: { vh: [430, 360], az: [0.9, 0.35], el: [30, 24], up: [10, 20] } }),
  tower: F({ area: 'myeongdong', time: 'sunset', at: [37.5512, 126.9882], cam: { vh: [460, 330], az: [-0.7, -0.15], el: [16, 12], up: [90, 130] } }),
  sungnye: F({ area: 'myeongdong', at: [37.5600, 126.9753], cam: { vh: [260, 170], az: [0.7, 0.2], el: [26, 18], up: [10, 14] } }),
  lotte: F({ area: 'jamsil', at: [37.5126, 127.1026], cam: { vh: [900, 700], az: [-0.8, -0.35], el: [14, 9], up: [210, 260] } }),
  banpo: F({ area: 'banpo', time: 'night', at: [37.5150, 126.9965], cam: { vh: [600, 430], az: [1.0, 0.7], el: [25, 19], up: [4, 8] } }),
  gwangan: F({ area: 'gwangalli', time: 'night', at: [35.1465, 129.1290], cam: { vh: [1000, 640], az: [-0.62, -0.3], el: [24, 18], up: [40, 50] } }),
  lct: F({ area: 'haeundae', at: [35.1600, 129.1680], cam: { vh: [950, 760], az: [0.5, 0.1], el: [15, 10], up: [150, 190] } }),
  gamcheon: F({ area: 'gamcheon', at: [35.0975, 129.0106], cam: { vh: [520, 380], az: [0.4, 0.0], el: [30, 24], up: [20, 30] } }),
  yonggung: F({ area: 'osiria', at: [35.1884, 129.2233], cam: { vh: [320, 220], az: [2.2, 1.7], el: [28, 20], up: [10, 14] } }),
  seongsan: F({ area: 'seongsan', at: [33.4586, 126.9405], cam: { vh: [1500, 1150], az: [-1.1, -0.6], el: [24, 17], up: [70, 90] } }),
  iho: F({ area: 'iho', time: 'sunset', at: [33.5005, 126.4530], cam: { vh: [300, 190], az: [0.6, 0.15], el: [16, 10], up: [8, 10] } }),
  saeyeon: F({ area: 'seogwipo', at: [33.2385, 126.5590], cam: { vh: [420, 300], az: [0.8, 0.3], el: [18, 12], up: [20, 26] } }),
  jusang: F({ area: 'jungmun', at: [33.2375, 126.4250], cam: { vh: [420, 300], az: [0.5, 0.1], el: [22, 15], up: [10, 14] } }),
};
const s = S[name], n = +(process.env.TOTAL || s.n), STEP = +(process.env.STEP || 1), dir = `${process.env.OUT || "f"}/${name}${S[name].size===FH?'-h':S[name].size===FV?'-v':''}/${pass}`; fs.mkdirSync(dir, { recursive: true });
const click = (p, re) => p.evaluate((re) => { const r = new RegExp(re); const b = [...document.querySelectorAll('button')].find((b) => b.offsetWidth && r.test((b.textContent + '|' + (b.getAttribute('aria-label') ?? '')).trim())); b?.click(); return b ? b.textContent.trim().slice(0, 30) : 'NONE ' + re; }, re);
(async () => {
  const [w, h, dsf] = s.size, t0 = Date.now();
  const set = { time: s.time ?? 'day', quality: true, dust: 0, ...(s.labelSize ? { labelSize: s.labelSize } : {}) };
  const { chromium } = require('playwright'); void chromium;
  const { b, p } = await open({ area: s.area, lang, w, h, dsf, seg: '', set, me: s.me, q: s.q ?? '', seed: 7 });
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
