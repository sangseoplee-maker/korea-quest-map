// 계정 저장(db)과 음성(tts)을 흉내 내어 시험한다. 사용: node test/sync.cjs — app/을 http://localhost:8770 에 띄운 뒤
const { chromium } = require('playwright');
const done = [], bad = [], ok = (c, t) => (c ? done : bad).push(t);
(async () => {
  const b = await chromium.launch(), box = new Map(), writes = [], wrong = [];   // box: 두 기기가 같이 쓰는 가짜 저장소
  const device = async (opt = {}) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(), err = []; p.setDefaultTimeout(9000);
    p.on('pageerror', (e) => err.push(e.message));
    await c.exposeFunction('__get', () => { if (opt.fail) throw new Error('offline'); if (opt.slow) return new Promise((r) => setTimeout(() => r([...box]), opt.slow)); return [...box]; });
    await c.exposeFunction('__set', (k, v) => { writes.push(k); if (opt.fail) wrong.push(k); box.set(k, v); });
    await p.addInitScript(() => {
      window.__on = 0; window.__max = 0; window.__said = [];
      let line = () => {}, kill = null;
      const tts = {
        onLine: (f) => { line = f; return () => { line = () => {}; }; }, stop() { kill?.(); },
        speak(L, o) { kill?.(); window.__said.push([o.language, L.length]); window.__max = Math.max(window.__max, ++window.__on); let i = 0, t; return new Promise((res, rej) => { const end = () => { clearInterval(t); window.__on--; kill = null; }; kill = () => { end(); rej({ code: 'viewer_stopped' }); }; line({ line: 0 }); t = setInterval(() => { if (++i >= L.length) { end(); res(); } else line({ line: i }); }, 150); }); },
      };
      const snap = (k, v) => ({ id: k.split('/').pop(), exists: true, data: () => Object.freeze(v) });
      const db = { collection: (path) => ({ get: async () => ({ metadata: { fromCache: false }, docs: (await window.__get()).filter(([k]) => k.startsWith(path + '/')).map(([k, v]) => snap(k, v)) }) }), doc: (path) => { if (path.split('/').length % 2) throw new Error('문서 경로 아님 ' + path); return { set: (v) => window.__set(path, JSON.parse(JSON.stringify(v))) }; } };
      window.claude = { use: async (n) => { await new Promise((r) => setTimeout(r, 200)); return { db, tts, user: { id: async () => 'u1' } }[n] ?? null; } };
    });
    const st = () => p.evaluate(async () => JSON.parse(JSON.stringify((await import('/js/store.js')).state())));
    const flush = async () => { await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); }); await p.waitForTimeout(400); };
    return { p, c, err, st, flush };
  };
  const ready = (p) => p.waitForFunction(() => { const g = document.querySelector('.go'); return g && !g.disabled; });
  const one = async (p, slot) => { await p.click(`.slot[data-s=${slot}]`); await p.click('[data-k=n][data-x="3"]'); await p.click('.go'); await p.waitForSelector('.ch, #dlg[open] [value=new]'); const asked = !!(await p.$('#dlg[open] [value=new]')); if (asked) { await p.click('#dlg [value=new]'); await p.waitForSelector('.ch'); } return asked; };

  const A = await device(); await A.p.goto('http://localhost:8770/'); await A.p.click('.first [data-g="1"]'); await A.p.click('[data-a=sk][data-x=planner]'); await A.p.click('[data-a=sk-ok]'); await A.p.fill('[data-p=school]', '가람고'); await A.p.press('[data-p=school]', 'Tab'); await A.p.click('[data-a=jn-skip]'); await ready(A.p); await A.p.waitForTimeout(500);
  await one(A.p, 'soc'); await A.p.click('.ch >> nth=1'); await A.p.click('[data-a=q-grade]'); await A.p.waitForSelector('#exp h3');
  await A.p.click('#lec [data-a=v-toggle]'); await A.p.waitForTimeout(400); ok((await A.p.evaluate(() => window.__said[0]))?.[0] === 'ko', '강의를 한국어 음성으로 읽음');
  ok(await A.p.$('#lec .steps .on'), '읽는 줄에 맞춰 단계 표시'); await A.p.click('[data-a=q-leave]'); await A.p.waitForTimeout(200); ok(await A.p.evaluate(() => window.__on) === 0, '나가면 음성이 멈춤');
  await A.flush(); ok(box.has('data/users/u1/main') && box.has('data/users/u1/rec-1-000'), `내 문서에만 저장(${[...box.keys()].join(', ')})`); ok([...box.keys()].every((k) => k.startsWith('data/users/u1/')), '다른 곳에는 쓰지 않음');
  const n = writes.length; await A.flush(); ok(writes.length === n, '바뀐 것이 없으면 다시 쓰지 않음');

  const B = await device(); await B.p.goto('http://localhost:8770/'); await B.p.waitForTimeout(900); let s = await B.st(); ok(s.grade === 1 && s.per[1].rec.length === 1, `새 기기에서 기록을 받음(${s.grade}, ${s.per[1].rec.length})`);
  ok(s.prof.school === '가람고' && !(await B.p.$('.join')), '새 기기에서 학교 정보를 받고 다시 묻지 않음'); if (await B.p.$('.first [data-g="1"]')) await B.p.click('.first [data-g="1"]'); if (await B.p.$('[data-a=sk-ok]')) await B.p.click('[data-a=sk-ok]'); ok((await B.st()).opt.skin === 'planner' && !(await B.p.$('.skins')), '고른 인터페이스가 새 기기에도'); await ready(B.p);
  ok(await one(B.p, 'sci'), '다른 기기에서 풀던 세트를 이어 풀지 물음'); await B.p.click('.ch >> nth=1'); await B.p.click('[data-a=q-grade]'); await B.p.waitForSelector('#exp h3'); await B.p.click('[data-a=q-leave]'); await B.flush();
  await A.p.reload(); await A.p.waitForTimeout(900); s = await A.st(); ok(s.per[1].rec.length === 2, `두 기기 기록이 합쳐짐(${s.per[1].rec.length})`);
  // 한 기기에서 지운 기록이 다른 기기에서 되살아나지 않는지
  await A.p.evaluate(async () => { (await import('/js/store.js')).reset(1); }); await A.p.waitForTimeout(500); await B.p.reload(); await B.p.waitForTimeout(900); s = await B.st(); ok(s.per[1].rec.length === 0 && !Object.keys(s.per[1].rev).length, `지운 기록이 되살아나지 않음(${s.per[1].rec.length})`);

  // 영어 듣기와 강의는 함께 재생되지 않는다
  await A.p.reload(); await ready(A.p); await A.p.evaluate(async () => { const v = await import('/js/voice.js'); const L = (t) => Array.from({ length: 9 }, () => ({ text: t })); window.__a = new v.Player(L('안녕하세요'), 'ko'); window.__b = new v.Player(L('Hello there'), 'en'); await new Promise((r) => setTimeout(r, 400)); window.__a.play(); await new Promise((r) => setTimeout(r, 200)); window.__b.play(); await new Promise((r) => setTimeout(r, 200)); });
  const x = await A.p.evaluate(() => ({ a: window.__a.on, b: window.__b.on, max: window.__max, on: window.__on })); ok(!x.a && x.b && x.max === 1 && x.on === 1, `한 번에 하나만 재생(${JSON.stringify(x)})`);

  // 문제를 푸는 도중 계정 기록이 도착해도 칠한 답이 남는다
  await ready(B.p); await one(B.p, 'soc'); await B.p.click('.ch >> nth=2'); await B.p.waitForTimeout(400); await B.flush();
  const D = await device({ slow: 1500 }); await D.p.goto('http://localhost:8770/'); await D.p.click('.first [data-g="1"]'); await D.p.click('[data-a=sk-ok]'); await D.p.click('[data-a=jn-skip]'); await ready(D.p); await one(D.p, 'sci'); await D.p.waitForTimeout(1800); await D.p.click('.ch >> nth=3'); await D.p.waitForTimeout(400);
  s = await D.st(); const kept = Object.values(s.per[1].cur).filter((q) => !q.end); ok(kept.length === 1 && Object.values(kept[0].ans).includes(3) && kept[0].items[0][0] === 'sci', `도중에 합쳐져도 풀던 답이 남음(${kept.map((q) => q.k + JSON.stringify(q.ans))})`);
  await D.p.reload(); await D.p.waitForSelector('.ch[aria-checked=true]'); ok(true, '새로 고쳐도 답이 남음');

  const C = await device({ fail: true }); await C.p.goto('http://localhost:8770/'); await C.p.click('.first [data-g="2"]'); await C.p.click('[data-a=sk-ok]'); await C.p.click('[data-a=jn-skip]'); await ready(C.p); await C.p.waitForTimeout(500); await C.flush(); ok(!wrong.length && (await C.st()).grade === 2, '저장소를 못 읽으면 덮어쓰지 않고 이 기기에만 저장');
  const err = [...A.err, ...B.err, ...C.err, ...D.err]; ok(!err.length, `화면 오류 없음 ${err.join(' | ')}`);
  console.log(`통과 ${done.length}, 실패 ${bad.length}`); bad.forEach((t) => console.log('  실패:', t)); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.log('멈춤', e.message.split('\n')[0], bad); process.exit(1); });
