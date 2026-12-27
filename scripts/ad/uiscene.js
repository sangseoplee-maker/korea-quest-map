// 앱 화면 장면: 남길 조각만 보이게 하고 실제 단추를 누름
const KEEP = (p, sel, pins = true) => p.evaluate(([sel, pins]) => {
  const root = window.__kqmCtrl.renderer.domElement.parentElement.parentElement; root.dataset.root = '1';
  if (!document.getElementById('adcss')) { const st = document.createElement('style'); st.id = 'adcss'; st.textContent = `[data-root]>*:not([class*="canvasHost"]):not([data-pins]){visibility:hidden!important} [data-root] [data-gone]{visibility:hidden!important} [data-root][data-root] [data-keep][data-keep][data-keep],[data-root][data-root] [data-keep][data-keep][data-keep] *{visibility:visible!important} section[data-keep],div[data-keep]:not(.addot){background:var(--adbg,#fff)!important;opacity:1!important;animation:none!important;transition:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important} [data-low]{position:fixed!important;left:10px!important;right:10px!important;top:auto!important;bottom:12px!important;width:auto!important;max-width:none!important;transform:none!important} .addot{position:fixed;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #fff;box-shadow:0 2px 14px rgba(0,0,0,.45);z-index:9999;visibility:visible!important}`; document.head.append(st); }
  const pn = root.querySelector('[class*="_pins"]'); if (pn) { if (pins) pn.dataset.pins = '1'; else pn.style.display = 'none'; }
  document.querySelectorAll('[data-keep]').forEach((e) => delete e.dataset.keep);
  for (const s of sel) { const b = [...root.querySelectorAll('button')].find((b) => new RegExp(s).test(b.textContent)); const e = b?.closest('section,[class*="card"],[class*="routeBox"],[class*="course"]'); if (e) { e.dataset.keep = '1'; if (/calendar|캘린더/i.test(e.textContent)) e.dataset.low = '1'; } }
  for (const b of root.querySelectorAll('[class*="_pins"] button')) if (/ ›$|›$/.test(b.textContent.trim()) || /★|Bib|🎖/.test(b.textContent)) b.dataset.gone = '1';
}, [sel, pins]);
const tap = (p, re, k) => p.evaluate(([re, k]) => { // 손가락 점: k 0~1 다가가 누름
  let d = document.querySelector('.addot'); const b = [...document.querySelectorAll('button')].find((b) => b.offsetWidth && new RegExp(re).test(b.textContent)); if (k == null || !b) return d?.remove();
  const r = b.getBoundingClientRect(); if (d) d.dataset.keep = '1'; if (!d) { d = document.createElement('div'); d.className = 'addot'; (document.querySelector('[data-root]') ?? document.body).append(d); d.dataset.keep = '1'; }
  const e = 1 - Math.pow(1 - Math.min(1, k / 0.6), 3), q = Math.max(0, (k - 0.6) / 0.4); d.style.left = r.x + r.width * 0.55 + (1 - e) * 120 + 'px'; d.style.top = r.y + r.height * 0.55 + (1 - e) * 90 + 'px'; d.style.opacity = Math.min(1, k * 5); d.style.transform = `scale(${1 - 0.28 * Math.sin(Math.PI * q)})`;
}, [re, k]);
const DRAW = '지도에 그리기|Draw on map', CAL = '캘린더|calendar|Calendar';
const badPins = (p) => p.evaluate(() => { for (const b of document.querySelectorAll('[class*="_pins"] button')) if (/★|Bib|🎖/.test(b.textContent)) b.dataset.gone = '1'; });
module.exports = {
  // 맛집 TOP 10: 먹거리 → 지역 TOP 10 → 1위 카드
  top: {
    async start({ p, click }) {
      await p.evaluate(() => [...document.querySelectorAll('section button')].find((b) => /닫기|Close/.test(b.getAttribute('aria-label') ?? ''))?.click()); await p.waitForTimeout(300);
      console.log('food', await click(p, '^🍜 ?(먹거리|Food|Eat)')); await p.waitForTimeout(700); console.log('top', await click(p, '지역 TOP 10|Area top 10|TOP 10')); await p.waitForTimeout(900); await this.keep(p);
    },
    async keep(p) {
      await KEEP(p, []);
      await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((b) => /TOP 10/.test(b.textContent) && b.offsetWidth); const r = b?.parentElement; if (r) { r.dataset.chips = '1'; if (!document.getElementById('chcss')) { const s = document.createElement('style'); s.id = 'chcss'; s.textContent = '[data-root][data-root] [data-chips][data-chips] button:not([data-gone]){visibility:visible!important}'; document.head.append(s); } r.scrollLeft = 0; for (const c of r.querySelectorAll('button')) if (c !== b) c.dataset.gone = '1'; } for (const b of document.querySelectorAll('[class*="_pins"] button')) { if (!/👑/.test(b.textContent)) { b.dataset.gone = '1'; continue; } delete b.dataset.gone; for (const e of b.querySelectorAll('*')) if (!e.children.length && /^(Bib|★+|🎖️?)$/.test(e.textContent.trim())) e.style.display = 'none'; } });
    },
    async at({ p, click, ui, i }) {
      if (i === 78) { const r = await p.evaluate(() => { const L = [...document.querySelectorAll('[class*="_pins"] button')].filter((b) => b.offsetWidth).map((b) => [b, b.textContent.trim().slice(0, 24), b.className.slice(0, 60)]); const b = L.find((l) => new RegExp('👑' + (document.documentElement.lang === 'en' ? 4 : 3) + '(?!\\d)').test(l[1])) ?? null; const q = b?.[0].getBoundingClientRect(); window.__pp = q && [(q.x + q.width / 2) / innerWidth, (q.y + q.height / 2) / innerHeight]; b?.[0].click(); return [b?.[1], window.__pp, L.slice(0, 14).map((l) => l[1])]; }); console.log('pin', JSON.stringify(r)); await p.waitForTimeout(3500); }
      if (ui) { if (i % 6 === 0 || i === 79) await this.keep(p); if (i >= 78) await p.evaluate(() => { const e = [...document.querySelectorAll('[class*="_detail"]')].find((e) => e.offsetWidth > 100); if (e) e.dataset.keep = '1'; }); }
    },
  },
  // 코스를 지도에 그리기
  draw: {
    async start({ p, click }) { console.log('draw', await click(p, DRAW)); await p.waitForTimeout(1200); await KEEP(p, []); },
    async at({ p, ui, i }) { if (i === 0) await p.evaluate(() => { const c = window.__kqmCtrl; window.__goal = c.targetGoal.clone(); }); if (ui && i % 8 === 0) await KEEP(p, []); },
  },
  // 쿠폰 줍기: 상자 앞으로 걸어가 줍고 가방에 넣음
  pick: {
    async start({ p, ev }) {
      const r = await ev(() => { const c = window.__kqmCtrl, st = c.street, w = c.walk; const f = w.face, D = 8.2, x = w.pos.x + Math.sin(f) * D, z = w.pos.z + Math.cos(f) * D;
        const id = [...st.coupons.items.values()].sort((a, b) => Math.hypot(a.x - w.pos.x, a.z - w.pos.z) - Math.hypot(b.x - w.pos.x, b.z - w.pos.z)).find((i) => i.coupon === 9002)?.id; if (!id) return 'no coupon'; st.coupons.bring(id, x, z); const it = st.coupons.items.get(id); it.fall = 7;
        for (let i = 0; i < 26; i++) { c.walkIn.y = 1; window.__film.step(1000 / 30); } return [id, st.blocked(x, z), it.fall, w.pos.x - x, w.pos.z - z]; });
      console.log('pick', JSON.stringify(r));
    },
    async at({ p, ev, i, ui }) {
      const r = await ev(([i]) => { const c = window.__kqmCtrl, w = c.walk, near = c.nearStreetDrop(); if (!c.pickingDrop && !window.__done) { c.walkIn.y = near ? 0 : 1; } return [near, c.pickingDrop, +w.pos.x.toFixed(2), +w.pos.z.toFixed(2)]; }, [i]);
      if (ui) { if (i % 10 === 0) await KEEP(p, [], false); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((b) => /줍기|Pick/.test(b.textContent) && b.offsetWidth); if (b) { b.dataset.keep = '1'; const k = b.querySelector('kbd'); if (k) k.style.display = 'none'; const q = b.getBoundingClientRect(); window.__pb = [(q.x + q.width * .8) / innerWidth, (q.y + q.height / 2) / innerHeight]; } }); }
      if (i % 30 === 0) console.log(i, JSON.stringify(r));
      if (r[0] && !this.t) this.t = i; if (this.t && i === this.t + 20) { console.log('grab', i, await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((b) => /줍기|Pick/.test(b.textContent) && b.offsetWidth); b?.click(); window.__done = 1; return [b?.textContent, window.__pb]; })); await p.waitForTimeout(60); }
    },
  },
  plan: {
    async start({ p }) { await KEEP(p, [DRAW]); },
    async at({ p, click, ui, i }) {
      if (ui && i < 62) await KEEP(p, [DRAW]);
      if (ui && i >= 40 && i < 62) await tap(p, DRAW, (i - 40) / 22);
      if (i === 62) { if (ui) await tap(p, DRAW, null); console.log('draw', await click(p, DRAW)); await p.waitForTimeout(900); }
      if (ui && i >= 62) { await KEEP(p, [CAL]); }
      if (i === 63) await p.evaluate(() => { const c = window.__kqmCtrl; c.targetGoal.copy(window.__tg); });
    },
  },
  pins: {
    async start({ p, click }) {
      await p.evaluate(() => [...document.querySelectorAll('section button')].find((b) => /닫기|Close/.test(b.getAttribute('aria-label') ?? ''))?.click());
      console.log('food', await click(p, '^🍜 ?(먹거리|Food|Eat)')); await p.waitForTimeout(900); await KEEP(p, []); await badPins(p);
    },
    async at({ p, click, ui, i }) { if (i === 84) { console.log('shop', await click(p, '^🛍️? ?(쇼핑|Shop)')); await p.waitForTimeout(900); } if (ui) { if (i % 12 === 0 || i === 85) { await KEEP(p, []); await badPins(p); } } },
  },
  talk: {
    async start({ p, click, ui }) {
      // 가까운 행인 앞 3m로 옮겨 마주 봄
      const ok = await p.evaluate(() => {
        const c = window.__kqmCtrl, w = c.walk, L = c.street.life.peds.filter((q) => q.kind !== undefined && !q.job && q.mate < 0 && Math.abs(q.y - w.pos.y) < 1).map((q) => ({ q, d: Math.hypot(q.x - w.pos.x, q.z - w.pos.z) })).sort((a, b) => a.d - b.d);
        for (const { q, d } of L.slice(0, 30)) for (let k = 0; k < 12; k++) { const a = 0.23 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5, x = q.x - Math.sin(a) * 2.6, z = q.z - Math.cos(a) * 2.6; if (c.street.blocked(x, z) || c.street.blocked(x - Math.sin(a) * 3, z - Math.cos(a) * 3)) continue; w.pos.set(x, w.pos.y, z); w.face = w.camYaw = a; w.vx = w.vz = 0; for (let i = 0; i < 3; i++) window.__film.step(33); const n = c.nearTalk(); if (n && !n.gift) return [d, a, n.kind]; }
        return null;
      });
      console.log('near', ok); await p.waitForTimeout(700); console.log('talk', await click(p, '말 걸기|Talk')); await p.waitForTimeout(600);
      for (let i = 0; i < 26; i++) await p.evaluate(() => window.__film.step(33)); if (ui) { await p.evaluate(() => document.documentElement.style.setProperty('--adbg', '#1b2136')); await KEEP(p, ['고마워요|Thank you'], false); }
    },
    async at({ p, click, ui, i }) {
      const Q = '꼭 가 볼 곳은요|Must-see places';
      if (ui) await KEEP(p, ['고마워요|Thank you'], false);
      if (ui && i >= 34 && i < 56) await tap(p, Q, (i - 34) / 22);
      if (i === 56) { if (ui) await tap(p, Q, null); console.log('ask', await click(p, Q)); await p.waitForTimeout(300); }
    },
  },
};
