// 화면 흐름 시험(390×844, 밝은·어두운 모드). 사용: node test/flow.cjs <light|dark> <A|B|C> — app/을 http://localhost:8770 에 띄운 뒤
const { chromium } = require('playwright');
const [, , scheme = 'light', part = 'A', shots = ''] = process.argv, BASE = 'http://localhost:8770/', done = [], bad = [];
const ok = (c, t) => { (c ? done : bad).push(t); };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme, hasTouch: true }), p = await c.newPage(), err = []; p.setDefaultTimeout(9000);
  p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
  // 시험용 가짜 음성: 문장마다 60ms 뒤 끝난다
  await p.addInitScript(() => { window.__say = []; const s = { getVoices: () => [], cancel() { clearTimeout(this.t); }, speak(u) { window.__say.push(u.text); this.t = setTimeout(() => u.onend?.(), window.__slow || 60); }, addEventListener() {} }; Object.defineProperty(window, 'speechSynthesis', { value: s }); window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } }; });
  const got = []; p.on('request', (r) => got.push(r.url().split('/').pop()));
  const snap = async (n, full) => shots && p.screenshot({ path: `${shots}/${scheme}-${n}.png`, fullPage: !!full });
  const st = () => p.evaluate(async () => { const m = await import('/js/store.js'); return JSON.parse(JSON.stringify(m.state())); });
  const over = async (t) => { const w = await p.evaluate(() => { const e = document.querySelector('#quiz:not([hidden]) .qbody') || document.documentElement; return e.scrollWidth - e.clientWidth; }); ok(w <= 1, `${t} 가로 넘침 없음(${w})`); };
  // 난도·유형·단원 표시가 문항마다 모두 보이는지
  const tag = async (t, sel) => { const r = await p.evaluate((sel) => { const L = [...document.querySelectorAll(sel)]; return { n: L.length, bad: L.filter((e) => { const g = e.querySelector('.tags'), b = g ? [...g.querySelectorAll(':scope > span')] : []; return b.length !== 3 || ['난도', '유형', '단원'].some((w, i) => b[i].querySelector('i').textContent !== w || !b[i].querySelector('b').textContent.trim() || !b[i].getBoundingClientRect().height); }).length }; }, sel); ok(r.n && !r.bad, `${t} 난도·유형·단원 표시 ${r.n}곳 중 빠짐 ${r.bad}`); };
  // 44px보다 작은 누를 곳, 명암비 4.5 미만 글자 찾기
  const audit = async (t) => {
    const r = await p.evaluate(() => {
      const root = document.querySelector('#dlg[open]') || document.querySelector('#quiz:not([hidden])') || document.body, small = [], low = [];
      const vis = (e) => { const b = e.getBoundingClientRect(); return b.width && b.height && getComputedStyle(e).visibility !== 'hidden'; };
      for (const e of root.querySelectorAll('button,select,input:not([type=radio]):not([type=checkbox]):not([type=range]),summary')) if (vis(e)) { const r = e.getBoundingClientRect(); if (r.height < 43.5 || r.width < 40) small.push(`${e.className || e.tagName}:${e.textContent.trim().slice(0, 12)} ${Math.round(r.width)}×${Math.round(r.height)}`); }
      const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgb = (s) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
      const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
      while ((n = tw.nextNode())) { const e = n.parentElement; if (!n.data.trim() || !vis(e) || e.closest('svg,.katex,.sr,.skip,:disabled,.boot,[inert],script,style')) continue; let q = e, bg = [255, 255, 255, 0]; while (q) { const c = rgb(getComputedStyle(q).backgroundColor); if (c[3] > 200) { bg = c; break; } q = q.parentElement; } const a = lum(rgb(getComputedStyle(e).color)), d = lum(bg), k = (Math.max(a, d) + .05) / (Math.min(a, d) + .05); if (k < 4.5) low.push(`${n.data.trim().slice(0, 14)} ${k.toFixed(1)}`); }
      return { small: [...new Set(small)].slice(0, 6), low: [...new Set(low)].slice(0, 6) };
    });
    ok(!r.small.length, `${t} 누를 곳 44px ${r.small.join(' | ')}`); ok(!r.low.length, `${t} 명암비 4.5 ${r.low.join(' | ')}`);
  };
  const solve = async (right) => { // 지금 문제를 맞히거나 틀린다
    const a = await p.evaluate(async () => { const q = (await import('/js/quiz.js')).live(), D = await import('/js/data.js'), [s, id] = q.items[q.cur], m = await D.meta(s, q.g); return { a: (await D.answer(s, q.g, m.at.get(id))).ans, sa: !!m.c_m[m.at.get(id)] }; });
    if (a.sa) await p.fill('#sa', String(right ? a.a : (a.a + 1) % 999)); else await p.click(`.ch[data-i="${right ? a.a : (a.a + 1) % 5}"]`);
  };
  const gradeIt = async () => { await p.click('[data-a=q-grade]'); await p.waitForSelector('#exp h3'); };
  const ready = () => p.waitForFunction(() => { const g = document.querySelector('.go'); return g && !g.disabled; });

  await p.goto(BASE); await p.waitForSelector('.first'); await over('첫 화면'); await audit('첫 화면');
  await p.click('.first [data-g="1"]'); await ready(); await over('오늘'); await audit('오늘'); await snap('today', 1);
  if (part === 'C') {
    // 미니테스트: 다른 학년·두 과목·단원·난도·문항 수·한꺼번에 채점
    const live = () => p.evaluate(async () => { const q = (await import('/js/quiz.js')).live(), D = await import('/js/data.js'); return q && { ...JSON.parse(JSON.stringify(q)), info: await Promise.all(q.items.map(async ([s, id]) => { const m = await D.meta(s, q.g), i = m.at.get(id); return { s, lv: m.c_l[i], u: m.unit[m.c_u[i]], y: m.type[m.c_t[i]] }; })) }; });
    const pressed = (a) => p.$$eval(`[data-a=${a}][aria-pressed=true],[data-a=${a}][aria-checked=true]`, (L) => L.map((e) => e.dataset.x).join());
    await p.click('.grades [data-g="2"]'); await p.waitForFunction(() => document.querySelector('.grades [data-g="2"]').getAttribute('aria-checked') === 'true'); await p.waitForFunction(() => /새 문제/.test(document.querySelector('.glass')?.textContent)); await p.click('#tabs [data-x=test]'); await p.waitForSelector('[data-a=mini-go]'); await over('미니테스트'); await audit('미니테스트'); await snap('mini', 1);
    ok(/국어만 공부할 때는/.test(await p.textContent('.tip')), '한 과목이면 실력 맞춤 테스트 안내');
    await p.click('[data-a=pk-g][data-x="1"]'); await p.waitForFunction(() => /고1에 남습니다/.test(document.querySelector('#tbody').textContent)); await p.click('[data-a=pk-s][data-x=soc]'); ok(!(await p.$('.tip')), '두 과목이면 안내 없음');
    await p.click('[data-a=pk-u][data-s=soc]'); await p.waitForSelector('.ck label'); await over('단원 고르기'); await audit('단원 고르기'); await snap('units'); await p.click('.ck .all >> nth=2'); const chosen = await p.$$eval('.ck input:checked', (L) => L.map((e) => e.value)); await p.click('#dlg [value=ok]'); ok(chosen.length > 1, `단원 묶음 고르기 ${chosen.length}개`);
    await p.click('[data-a=pk-y][data-s=kor]'); await p.waitForSelector('.ck label'); await audit('유형 고르기'); await p.click('#dlg [value=""]');
    await p.click('[data-a=pk-lv][data-x="2"]'); await p.click('[data-a=pk-lv][data-x="3"]'); await p.fill('[data-c="pick.n"]', '6'); await p.press('[data-c="pick.n"]', 'Tab'); await p.click('[data-a=pk-way][data-x=all]'); await over('미니테스트 조건'); await audit('미니테스트 조건'); got.length = 0; await p.click('[data-a=mini-go]'); await p.waitForSelector('.qmeta');
    let q = await live(); ok(q.items.length === 6 && q.g === 1 && q.info.filter((x) => x.s === 'soc').length === 3, '6문항, 고1, 두 과목 반씩'); ok(q.info.every((x) => [2, 3].includes(x.lv) && (x.s !== 'soc' || chosen.includes(x.u))), '난도·단원 조건을 지킴'); await tag('미니테스트', '.qmeta');
    for (let k = 0; k < 3; k++) { await p.waitForSelector(`.ttl small:text-is("${k + 1} / 6")`); await p.waitForSelector('.ch'); await p.click('.ch >> nth=2'); await p.click('.qfoot [data-a=q-go]:last-child'); }
    ok(!got.some((x) => x.startsWith('a-')), '한꺼번에 채점: 제출 전에는 정답 파일을 받지 않음'); await p.click('[data-a=q-leave]'); ok(/6문항 중 3문항 풂/.test(await p.textContent('#tbody')), '나가면 보관'); await p.click('[data-a=resume]'); await p.waitForSelector('.ttl small:text-is("4 / 6")'); await p.waitForSelector('.ch');
    await p.click('[data-a=q-sheet]'); await p.click('#dlg [value=sub]'); await p.waitForTimeout(150); await p.click('#dlg [value=go]'); await p.waitForSelector('.score'); await over('미니테스트 결과'); await audit('미니테스트 결과'); await snap('minires'); ok(/과목별 정답/.test(await p.textContent('#quiz')), '과목별 정답');
    let s = await st(); ok(s.per[1].rec.length === 6 && !s.per[2].rec.length && Object.values(s.per[2].xp)[0] > 0 && !s.per[2].mocks.length, '풀이는 고1에, 경험치는 지금 학년에'); await p.click('.qfoot [data-a=mini-go]'); await p.waitForSelector('.qmeta'); ok((await live()).items.length === 6, '한 번 더'); await p.click('[data-a=q-leave]');
    // 조건 기억하기
    await p.reload(); await p.waitForSelector('[data-a=mini-go]'); ok((await pressed('pk-s')) === 'kor,soc' && (await pressed('pk-lv')) === '2,3' && (await pressed('pk-way')) === 'all' && (await pressed('pk-g')) === '2', '지난 조건을 기억함');
    // 한 과목 → 실력 맞춤 테스트
    await p.click('[data-a=pk-s][data-x=soc]'); await p.click('[data-a=pk-s][data-x=math]'); await p.click('[data-a=pk-s][data-x=kor]'); await p.click('[data-a=irt-open]'); await p.waitForSelector('[data-a=irt-go]'); ok((await pressed('pk-one')) === 'math', '같은 과목으로 이어짐'); await over('실력 맞춤'); await audit('실력 맞춤'); await snap('irt', 1);
    await p.click('[data-a=pk-n][data-x="10"]'); await p.click('[data-a=irt-go]'); const lv = [];
    for (let k = 0; k < 10; k++) {
      await p.waitForSelector(`.ttl small:text-is("${k + 1} / 10")`); await p.waitForSelector('.ch:not([disabled]),#sa:not([disabled])'); q = await live(); lv.push(q.info[k].lv); await solve(k < 5 || k % 2); await gradeIt();
      if (k === 2) { ok(/난도를 올려/.test(await p.textContent('.step')), '다음 난도를 알림'); await over('실력 맞춤 해설'); await audit('실력 맞춤 해설'); await snap('irtexp'); }
      if (k === 4) { await p.click('[data-a=q-leave]'); await p.reload(); await p.waitForSelector('[data-a=mini-go]'); await p.click('[data-a=resume][data-k=i]'); await p.waitForSelector('#exp h3'); }
      await p.click('[data-a=q-next]');
    }
    ok(lv.slice(0, 4).join() === '1,2,3,4' && lv.every((l, i) => !i || Math.abs(l - lv[i - 1]) <= 1), `난도가 차례로 오름 ${lv.join('')}`);
    await p.waitForSelector('.path'); await over('실력 결과'); await audit('실력 결과'); await snap('irtres'); ok(/내 실력 범위/.test(await p.textContent('.path')) && (await p.$eval('.path figcaption span:last-child', (e) => e.getBoundingClientRect().right)) < 390, '그래프와 범례'); s = await st(); ok(s.per[2].irt.length === 1 && s.per[2].irt[0].n === 10 && !s.per[2].cur.i, '결과 저장');
    await p.click('[data-a=irt-more]'); await p.waitForSelector('.qmeta'); q = await live(); ok(q.k === 'p' && q.info.every((x) => x.s === 'math' && x.lv === s.per[2].irt[0].next), '권하는 난도로 이어 뽑기'); await p.click('[data-a=q-leave]');
    await p.click('[data-a=mode][data-x=irt]'); ok(/지난 수학 결과/.test(await p.textContent('#tbody')), '지난 결과 목록'); await p.click('#tabs [data-x=record]'); await p.click('#view [data-x=math]'); ok(/실력 맞춤 테스트/.test(await p.textContent('#view')), '기록 탭에도 표시'); await over('기록(실력 맞춤)'); await audit('기록(실력 맞춤)');
    // 조건이 너무 좁을 때
    await p.click('#tabs [data-x=test]'); await p.click('[data-a=mode][data-x=mini]'); await p.click('[data-a=pk-y]'); await p.waitForSelector('#ckq'); await p.click('.ck label >> nth=0'); await p.click('#dlg [value=ok]'); await p.click('[data-a=pk-lv][data-x="0"]'); await p.click('[data-a=pk-n][data-x="30"]'); await p.click('[data-a=mini-go]'); await p.waitForSelector('#dlg[open]'); ok(/문제가 \d+문항입니다|새 문제가 없습니다/.test(await p.textContent('#dlg')), '문제가 모자라면 알림'); await audit('모자람 안내'); await snap('minifew');
    await p.click('#dlg [value=""]'); await p.click('[data-a=irt-open]'); ok(/문항에서 끝납니다/.test(await p.textContent('#tbody')), '실력 맞춤도 모자람 안내'); await p.click('#tabs [data-x=today]'); await over('오늘(안내)'); await audit('오늘(안내)'); await p.click('[data-a=irt-today]'); ok(!!(await p.$('[data-a=irt-go]')), '오늘 탭에서 바로 가기');
  } else if (part === 'A') {
    // 연습: 뽑기 → 오답 → 해설 순서 → 강의 → 새로고침 이어풀기 → 결과
    await p.click('.slot[data-s=soc]'); await p.click('[data-k=n][data-x="3"]'); await p.click('.go'); await p.waitForSelector('.ch'); await over('풀이'); await audit('풀이'); await tag('풀이', '.qmeta');
    ok(!got.some((x) => x.startsWith('a-')), '채점 전에는 정답 파일을 받지 않음');
    await solve(false); await gradeIt(); const h = await p.$$eval('#exp h3', (x) => x.map((e) => e.textContent));
    ok(/^내가 고른/.test(h[0]) && /정답/.test(h[1]), `내가 고른 오답 근거가 먼저(${h[0]})`); ok(got.some((x) => x.startsWith('a-')), '채점할 때 정답 파일을 받음');
    await over('해설'); await audit('해설'); await tag('해설', '.qmeta'); await snap('exp');
    await p.click('#lec [data-a=v-toggle]'); await p.waitForTimeout(400); ok((await p.evaluate(() => window.__say.length)) >= 3, '강의 재생'); await snap('lec');
    await p.evaluate(() => { window.__slow = 9e3; }); await p.click('#lec [data-r="1.5"]'); const t0 = await p.textContent('#lec time'); await p.click('#lec [data-d="10"]'); const t1 = await p.textContent('#lec time'); ok(t0 !== t1, `강의 10초 이동(${t0} → ${t1})`);
    await p.click('#lec summary'); ok((await p.textContent('#lec .script')).length > 380, '강의 대본'); ok(await p.$('#lec .steps .on'), '지금 단계 표시');
    await p.click('#lec [data-a=v-toggle]'); await p.click('[data-a=q-next]'); await p.waitForSelector('.ch:not([disabled])'); await solve(true); await p.click('[data-a=q-conf]'); await p.waitForTimeout(400);
    await p.reload(); await p.waitForSelector('.ch'); ok(/2 \/ 3/.test(await p.textContent('.ttl')) && (await p.$('.ch[aria-checked=true]')), '새로고침 뒤 같은 문제와 칠한 답이 남음');
    await gradeIt(); await p.click('[data-a=q-next]'); await p.waitForSelector('.ch:not([disabled])'); await solve(true); await gradeIt(); await p.click('[data-a=q-next]'); await p.waitForSelector('.score');
    ok((await p.textContent('.score')).startsWith('2'), '결과 2/3'); await over('결과'); await audit('결과'); await snap('result');
    await p.click('[data-a=q-see] >> nth=0'); await p.waitForSelector('#exp h3'); await p.click('[data-a=q-result]'); await p.click('.qfoot [data-a=q-leave]');
    let s = await st(); ok(s.per[1].rec.length === 3 && Object.keys(s.per[1].rev).length === 2, '기록 3개, 복습 상자 2개(오답·헷갈림)');
    // 학년 바꾸기: 풀던 세트 보관, 기록 분리
    await p.click('.go'); await p.waitForSelector('.ch'); await solve(true); await p.click('[data-a=q-leave]'); ok(await p.$('[data-a=resume]'), '나가면 이어 풀기가 생김');
    await p.click('.grades [data-g="3"]'); await ready(); await p.waitForTimeout(200); ok(!(await p.$('[data-a=resume]')), '고3에는 고1 세트가 없음'); await p.click('.grades [data-g="1"]'); await ready(); ok(await p.$('[data-a=resume]'), '고1로 돌아오면 세트가 남아 있음');
    await p.click('[data-a=resume]'); await p.waitForSelector('.ch'); ok(await p.$('.ch[aria-checked=true]'), '이어 풀기에 답이 남음'); await p.click('[data-a=q-leave]');
    // 복습
    await p.click('#tabs [data-x=review]'); await p.waitForSelector('.cc'); if (await p.$('.list li')) await tag('복습 상자', '#view section:first-child > .list > li'); await over('복습'); await audit('복습'); await snap('review', 1);
    await p.fill('#cq', '기회비용'); await p.waitForTimeout(150); ok((await p.$$('.cc')).length >= 1, '카드 검색'); await p.click('.cc summary >> nth=0'); await p.click('.cc [data-a=star] >> nth=0'); await p.click('[data-a=csaved]'); ok((await p.$$('.cc')).length === 1, '카드 저장');
    await p.click('[data-a=review-go]'); await p.waitForSelector('.ch'); await solve(true); await gradeIt(); ok(/다음 복습은/.test(await p.textContent('#exp')), '맞히면 다음 복습 날짜'); await p.click('[data-a=q-next]'); await p.waitForSelector('.ch:not([disabled])'); await solve(false); await gradeIt(); await p.click('[data-a=q-next]'); await p.waitForSelector('.score'); await p.click('.qfoot [data-a=q-leave]');
    s = await st(); ok(Object.values(s.per[1].rev).map((r) => r.st).sort().join() === '0,1', '복습 1일 뒤·다시 처음부터');
    // 문항을 다시 만들어 사라진 옛 문항은 복습 상자에서도 빠진다(다른 문항은 그대로)
    await p.evaluate(async () => { const S = await import('/js/store.js'), r = S.me().rev; for (const k in r) r[k].due0 = r[k].due, r[k].due = '2999-01-01'; r['math.zzzzzz'] = { st: 0, due: '2020-01-01', w: '오답', n: 1, u: '', y: '', lv: 3 }; S.save(); });
    await p.click('#tabs [data-x=today]'); await p.click('#tabs [data-x=review]'); await p.click('[data-a=review-go]'); await p.waitForFunction(() => document.querySelector('#quiz').hidden); s = await st(); ok(!s.per[1].rev['math.zzzzzz'] && Object.keys(s.per[1].rev).length === 2, '사라진 문항은 복습 상자에서 빠짐');
    await p.evaluate(async () => { const S = await import('/js/store.js'), r = S.me().rev; for (const k in r) r[k].due = r[k].due0, delete r[k].due0; S.save(); });
    // 기록·순위
    await p.click('#tabs [data-x=record]'); await p.click('#view [data-x=soc]'); await over('기록'); await audit('기록'); await snap('record', 1);
    await p.click('[data-a=wipe]'); await audit('초기화 확인'); await p.click('#dlg [value=""]'); ok((await st()).per[1].rec.length === 5, '초기화 취소');
    await p.click('#tabs [data-x=rank]'); await over('순위'); await audit('순위'); await snap('rank', 1);
    await p.click('[data-a=duel] >> nth=0'); for (let k = 0; k < 5; k++) { await p.waitForSelector('.ch:not([disabled]),#sa:not([disabled])'); await solve(true); await gradeIt(); await p.click('[data-a=q-next]'); } await p.waitForFunction(() => /이겼습니다|졌습니다/.test(document.querySelector('#quiz').textContent)); await snap('duel'); await p.click('.qfoot [data-a=q-leave]'); s = await st(); ok(s.per[1].duel.w + s.per[1].duel.l === 1, '대결 기록');
    await p.click('#tabs [data-x=record]'); await p.click('[data-a=wipe]'); await p.click('#dlg [value=go]'); s = await st(); ok(!s.per[1].rec.length && s.saved.length === 1, '기록 초기화(카드는 남음)');
  } else {
    // 영어 모의고사: 듣기 → 답안지 → 제출
    await p.click('#tabs [data-x=test]'); await over('연습 고르기'); await audit('연습 고르기'); await snap('drill', 1); await p.click('[data-x=mock]'); await over('모의고사 목록'); await audit('모의고사 목록'); await snap('mock', 1);
    await p.click('[data-a=mock][data-s=eng]'); await p.waitForSelector('#dlg[open]'); await audit('시험 안내'); await p.click('#dlg [value=go]'); await p.waitForSelector('.player'); got.length = 0; await over('듣기'); await audit('듣기'); await tag('모의고사', '.qmeta'); await snap('listen');
    ok(!(await p.$('#lis details')), '듣기 대본은 채점 전 숨김'); await p.click('#lis [data-a=v-toggle]'); await p.waitForTimeout(500); ok((await p.evaluate(() => window.__say.join(' '))).match(/[a-z]{4}/), '영어 듣기 재생');
    for (let k = 0; k < 20; k++) { await p.waitForSelector(`.ttl small:text-is("${k + 1} / 45")`); await p.waitForSelector('.ch'); if (k % 4) await p.click(`.ch[data-i="${k % 5}"]`); if (k === 17) await snap('read'); await p.click('.qfoot [data-a=q-go]:last-child'); }
    ok(!got.some((x) => x.startsWith('a-')), '제출 전에는 정답 파일을 받지 않음'); await p.waitForSelector('.ch');
    await p.click('[data-a=q-leave]'); await p.click('#tabs [data-x=test]'); await p.click('[data-a=resume]'); await p.waitForSelector('.ttl small:text-is("21 / 45")'); ok(true, '모의고사 이어 풀기');
    await p.click('[data-a=q-sheet]'); await over('답안지'); await audit('답안지'); await snap('sheet'); await p.click('#dlg [value=sub]'); await p.waitForTimeout(150); await p.click('#dlg [value=go]'); await p.waitForSelector('.score', { timeout: 20000 }); ok(/등급/.test(await p.textContent('#quiz')) && got.some((x) => x.startsWith('a-')), '제출 뒤 채점·예상 등급'); await over('모의고사 결과'); await audit('모의고사 결과'); await snap('mockres');
    await p.click('[data-a=q-see] >> nth=1'); await p.waitForSelector('#lis details'); ok(true, '채점 뒤 듣기 대본'); await p.click('[data-a=q-report]'); await p.click('#dlg [value=send]'); await p.click('[data-a=q-result]'); await p.click('.qfoot [data-a=q-leave]'); ok((await st()).reports.length === 1, '신고 저장');
    // 시간이 다 되면 자동 제출
    await p.click('[data-a=mock][data-s=soc]'); await p.click('#dlg [value=go]'); await p.waitForSelector('.ch'); await p.evaluate(async () => { const q = (await import('/js/quiz.js')).live(); q.t = q.limit - 2; }); await p.waitForSelector('.score', { timeout: 15000 }); ok(true, '시간이 끝나면 자동 제출'); await p.click('.qfoot [data-a=q-leave]');
    // 문항이 모자랄 때
    await p.evaluate(async () => { const S = (await import('/js/store.js')).me(), m = await (await import('/js/data.js')).meta('math', 1); m.fam.slice(0, -14).forEach((f) => { (S.seen.math ||= {})[f] = 1; }); });
    await p.click('[data-a=mock][data-s=math]'); await p.waitForSelector('#dlg[open]'); ok(/새 문제로는 \d+문항/.test(await p.textContent('#dlg')), '새 문항 부족 안내'); await snap('short'); await p.click('#dlg [value=few]'); await p.waitForFunction(() => /축소 연습/.test(document.querySelector('#dlg')?.textContent)); ok(true, '축소 연습 안내'); await p.click('#dlg [value=""]');
    await p.click('[data-x=bank]'); await p.waitForTimeout(700); await over('문제은행'); await audit('문제은행'); await tag('문제은행', '.bank button'); await snap('bank'); await p.click('#view [data-x=math]'); await p.click('[data-k=lv][data-x="5"]'); await p.selectOption('[data-c="bank.area"]', { index: 1 }); const n = await p.textContent('#tbody p b'); ok(/\d+문항/.test(n), `문제은행 거르기 ${n}`);
    await p.click('#view [data-x=soc]'); const n0 = await p.textContent('#tbody p b'); await p.click('[data-a=cross]'); const n1 = await p.textContent('#tbody p b'); ok(parseInt(n1) > 20 && n1 !== n0, `융합 문항 모음 ${n1}`); await snap('cross');
    await p.click('#view [data-x=kor]'); await p.click('[data-k=lv][data-x="0"]'); await p.click('.bank button >> nth=0'); await p.waitForSelector('.ch'); await over('국어 지문'); await audit('국어 지문'); await tag('국어 지문', '.qmeta'); await p.click('[data-a=q-leave]');
  }
  await b.close();
  console.log(`[${scheme} ${part}] 통과 ${done.length}, 실패 ${bad.length}, 화면 오류 ${err.length}`); [...bad, ...err].forEach((x) => console.log('   ✕', x)); process.exit(bad.length + err.length ? 1 : 0);
})().catch((e) => { console.log(`[${scheme} ${part}] 중단`, e.message.split('\n').slice(0, 4).join(' / '), '마지막 통과:', done.at(-1), bad); process.exit(1); });
