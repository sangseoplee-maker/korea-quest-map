// 화면 흐름 시험(390×844, 밝은·어두운 모드). 사용: node test/flow.cjs <light|dark> <A|B|C|D|E|F|G|H> — app/을 http://localhost:8770 에 띄운 뒤
const { chromium } = require('playwright');
const [, , scheme = 'light', part = 'A', shots = ''] = process.argv, BASE = 'http://localhost:8770/', done = [], bad = [];
const SKIN = { light: { A: 'ring', B: 'track', C: 'planner', D: 'tray', E: 'shelf', F: 'omr', G: 'marker', H: 'room' }, dark: { A: 'dial', B: 'marker', C: 'room', D: 'shelf', E: 'planner', F: 'tray', G: 'ring', H: 'omr' } }[scheme][part]; // 부분마다 다른 인터페이스로 돌린다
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
      for (const e of root.querySelectorAll('button,select,input:not([type=radio]):not([type=checkbox]):not([type=range]),summary')) if (vis(e) && !e.closest('[inert]')) { const r = e.getBoundingClientRect(); if (r.height < 43.5 || r.width < 40) small.push(`${e.className || e.tagName}:${e.textContent.trim().slice(0, 12)} ${Math.round(r.width)}×${Math.round(r.height)}`); }
      const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgb = (s) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
      const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
      // 글자 뒤에 깔린 색 판(형광펜 자국, 칠한 타원, 불 켜진 창)이 있으면 그 색과 견준다
      const under = (q) => { const L = [[q, '::before'], [q, '::after']]; for (const i of q.children) if (i.tagName === 'I' && !i.textContent && getComputedStyle(i).position === 'absolute' && getComputedStyle(i).opacity > .9) L.push([i, null], [i, '::after']); for (const [e, w] of L) { const g = getComputedStyle(e, w); if (w && (g.content === 'none' || g.position !== 'absolute')) continue; if (w && e === q && g.zIndex !== '-1') continue; if (/circle\(0%|100% -4px 0/.test(g.clipPath)) continue; const c = rgb(g.backgroundColor); if (c[3] > 200) return c; } return null; };
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
      while ((n = tw.nextNode())) { const e = n.parentElement; if (!n.data.trim() || !vis(e) || e.closest('svg,.katex,.sr,.skip,:disabled,.boot,[inert],script,style')) continue; let q = e, bg = [255, 255, 255, 0]; while (q) { const c = rgb(getComputedStyle(q).backgroundColor), u = under(q); if (u) { bg = u; break; } if (c[3] > 200) { bg = c; break; } if (q.matches('#tabs [aria-current]')) { const t = rgb(getComputedStyle(q.parentElement, '::before').backgroundColor); if (t[3] > 200) { bg = t; break; } } q = q.parentElement; } const a = lum(rgb(getComputedStyle(e).color)), d = lum(bg), k = (Math.max(a, d) + .05) / (Math.min(a, d) + .05); if (k < 4.5) low.push(`${n.data.trim().slice(0, 14)} ${k.toFixed(1)}`); }
      return { small: [...new Set(small)].slice(0, 6), low: [...new Set(low)].slice(0, 6) };
    });
    ok(!r.small.length, `${t} 누를 곳 44px ${r.small.join(' | ')}`); ok(!r.low.length, `${t} 명암비 4.5 ${r.low.join(' | ')}`);
  };
  const solve = async (right) => { // 지금 문제를 맞히거나 틀린다
    const a = await p.evaluate(async () => { const q = (await import('/js/quiz.js')).live(), D = await import('/js/data.js'), [s, id] = q.items[q.cur], m = await D.meta(s, q.g); return { a: (await D.answer(s, q.g, m.at.get(id))).ans, sa: !!m.c_m[m.at.get(id)] }; });
    if (a.sa) await p.fill('#sa', String(right ? a.a : (a.a + 1) % 999)); else { const c = `.ch[data-i="${right ? a.a : (a.a + 1) % 5}"]`; if ((await p.getAttribute(c, 'aria-checked')) !== 'true') await p.click(c); } // 이미 고른 것을 다시 누르면 취소된다
  };
  const gradeIt = async () => { await p.click('[data-a=q-grade]'); await p.waitForSelector('#exp h3'); };
  // 손가락을 대신해 끈다. o.fx·fy: 시작점(0~1), hold: 멈췄다가 놓기
  const drag = async (sel, dx, dy, o = {}) => { const e = await p.waitForSelector(sel); if (!o.stay) await e.scrollIntoViewIfNeeded(); const r = await e.boundingBox(), x = r.x + r.width * (o.fx ?? .5), y = r.y + (o.y ?? r.height * (o.fy ?? .5)); await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(x + dx * i / 10, y + dy * i / 10); await p.waitForTimeout(12); } if (o.hold) await p.waitForTimeout(140); await p.mouse.up(); await p.waitForTimeout(o.wait || 450); };
  const ready = () => p.waitForFunction(() => { const g = document.querySelector('.go'); return g && !g.disabled; });

  await p.goto(BASE); await p.waitForSelector('.first'); await over('첫 화면'); await audit('첫 화면');
  await p.click('.first [data-g="1"]'); await p.waitForSelector('.skins'); await over('인터페이스 고르기'); await audit('인터페이스 고르기'); await p.click(`[data-a=sk][data-x=${SKIN}]`); await audit(`고르기(${SKIN})`); await p.click('[data-a=sk-ok]'); ok((await st()).opt.skin === SKIN && (await p.evaluate(() => document.documentElement.dataset.skin)) === SKIN, `${SKIN} 고름`); if (part !== 'D') await p.click('[data-a=jn-skip]'); if (part !== 'D') await ready(); if (part !== 'D') await over('오늘'); if (part !== 'D') await audit('오늘'); await snap('today', 1);
  if (part === 'D') {
    // 가입 정보 → 가능성 → 계획 → 풀기 → 리포트 → 고치기·지우기
    const P = () => st().then((s) => s.prof), text = (q) => p.textContent(q);
    await p.waitForSelector('.join'); ok(!(await p.isVisible('#tabs')), '가입 중에는 탭을 숨김'); await over('가입 1'); await audit('가입 1');
    await p.fill('[data-p=gpa]', '9'); await p.click('[data-a=jn-next]'); ok(await p.isVisible('.join .err') && (await p.$('.join[data-step="1"]')), '범위를 벗어난 내신은 막고 알림'); await audit('가입 오류');
    await p.fill('[data-p=gpa]', '2.4'); await p.fill('[data-p=school]', '한빛고 <b>'); await p.click('[data-a=jn-next]'); await p.waitForSelector('.join[data-step="2"]'); await over('가입 2'); await audit('가입 2');
    const V = { kor: 82, math: 71, eng: 84, soc: 80, sci: 68 }; for (const s in V) await p.fill(`[data-p="ex.${s}.v"]`, String(V[s])); await p.press('[data-p="ex.sci.v"]', 'Tab');
    ok((await p.$$eval('.sc select', (L) => L.map((e) => e.value).join(''))) === '34234', '백분위를 적으면 등급을 채움'); await p.click('[data-a=jn-next]'); await p.waitForSelector('.join[data-step="3"]'); await over('가입 3'); await audit('가입 3');
    await p.click('[data-a=jn-back]'); ok((await p.inputValue('[data-p="ex.kor.v"]')) === '82', '뒤로 가도 적은 성적이 남음'); await p.click('[data-a=jn-next]'); ok((await P()).exams.length === 1, '같은 시험은 한 번만 저장');
    await p.fill('[data-p=univ]', '한양대학교'); await p.fill('[data-p=major]', '기계공학부'); await p.click('[data-a=jn-all][data-x="2"]'); await p.selectOption('[data-p="want.eng"]', '1'); ok(!(await p.$('[data-a=jn-all][aria-checked=true]')), '한 과목만 바꾸면 모두 표시가 풀림'); await p.fill('[data-p=gpaWant]', '1.9'); await p.click('[data-a=jn-next]');
    const slide = (k, v) => p.evaluate(([k, v]) => { const e = document.querySelector(`[data-gi=${k}]`); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, [k, v]);
    await p.waitForSelector('.join[data-step="4"]'); await over('가입 4'); await audit('가입 4'); await slide('wd', 60); ok((await P()).week.join() === '60,60,60,60,60,150,150', '평일 시간'); await p.click('[data-a=jn-next]');
    await p.waitForSelector('.road'); await p.waitForTimeout(700); await over('가능성'); await audit('가능성'); await snap('chance', 1); ok(/\d+~\d+%|\d+% 안팎/.test(await text('#g-p')) && /참고용/.test(await text('.join')), `가능성을 범위와 참고용으로 표시(${await text('#g-p')})`);
    await p.click('[data-a=pl-make]'); await p.waitForSelector('.pb'); ok(await p.isVisible('#tabs'), '계획 화면으로 이동'); await over('계획'); await audit('계획'); await snap('plan', 1);
    let pr = await P(); ok(pr.plan.days.length === 7 && pr.plan.g === 1 && pr.plan.days.every((d) => Math.abs(d.blocks.reduce((a, x) => a + x.min, 0) - d.min) <= 12), '7일을 정한 시간만큼');
    await p.click('.ckb >> nth=0'); ok(Object.values((await P()).plan.done).filter(Boolean).length === 1 && /끝냈습니다/.test(await text('#pl-sum')), '직접 끝냄 표시'); await p.click('.ckb >> nth=0'); ok(!Object.values((await P()).plan.done).filter(Boolean).length, '끝냄 풀기');
    // 다른 날로 옮기기, 빼기
    const n0 = pr.plan.days.map((d) => d.blocks.length); await p.click('.bt >> nth=0'); await over('할 일 고치기'); await audit('할 일 고치기'); await p.click('.mv button:not([disabled]) >> nth=0'); await p.waitForTimeout(150); pr = await P(); ok(pr.plan.days[0].blocks.length === n0[0] - 1 && pr.plan.days[1].blocks.length === n0[1] + 1, '내일로 옮김');
    await p.click('[data-a=pl-day] >> nth=1'); await p.click('.bt >> nth=0'); await p.click('#dlg [value=del]'); await p.waitForTimeout(150); ok((await P()).plan.days[1].blocks.length === n0[1], '계획에서 뺌');
    // 오늘 탭에서 할 일을 열어 끝까지 푼다
    await p.click('#tabs [data-x=today]'); await over('오늘(계획)'); await audit('오늘(계획)'); await snap('todo'); ok(/수능까지 \d/.test(await text('.dline')) && /목표 가능성/.test(await text('.dline')), '남은 날과 가능성');
    await p.evaluate(async () => { const S = await import('/js/store.js'), [d, d1] = S.state().prof.plan.days; if (d.blocks.length < 2) d.blocks.push(d1.blocks.pop()); /* 요일에 따라 오늘 할 일이 하나만 남기도 한다: ‘다음 할 일’을 보려면 둘은 있어야 한다 */ const b = d.blocks.find((x) => !['irt', 'mock', 'rev'].includes(x.k)) || d.blocks[0]; Object.assign(b, { k: b.u?.length ? 'next' : 'firm', u: b.u || [], lv: b.lv || [2, 3], n: 3 }); d.blocks = [b, ...d.blocks.filter((x) => x !== b)]; });
    await p.click('#tabs [data-x=today]'); await p.click('.todo [data-a=pl-go]'); await p.waitForSelector('.qmeta'); await p.click('[data-a=q-leave]'); await p.click('.todo [data-a=pl-go]'); await p.waitForSelector('.qmeta'); ok(!(await p.$('#dlg[open]')), '풀던 할 일은 묻지 않고 이어 풂');
    for (let k = 0; k < 3; k++) { await p.waitForSelector(`.ttl small:text-is("${k + 1} / 3")`); await p.waitForSelector('.ch:not([disabled]),#sa:not([disabled])'); await solve(k > 0); await gradeIt(); await p.click('[data-a=q-next]'); }
    await p.waitForSelector('.score'); ok(/공부계획에 끝냄으로/.test(await text('#quiz')), '결과에 계획 표시'); await over('계획 결과'); await audit('계획 결과'); ok(Object.values((await P()).plan.done).filter(Boolean).length === 1, '풀면 저절로 끝냄'); await p.click('.qfoot [data-a=pl-next]'); await p.waitForSelector('#quiz:not([hidden]) .qmeta, #dlg[open]'); ok(true, '다음 할 일로 이어짐'); if (await p.$('#dlg[open]')) await p.click('#dlg [value=""]'); if (await p.isVisible('[data-a=q-leave]')) await p.click('[data-a=q-leave]');
    // 리포트: 처음에는 진단, 기록이 쌓이면 약한 단원
    await p.click('#tabs [data-x=record]'); await p.click('[data-a=rec-mode][data-x=deep]'); await over('리포트(처음)'); await audit('리포트(처음)'); await p.click('[data-a=diag]'); await p.waitForSelector('.qmeta,#dlg[open]'); if (await p.$('#dlg[open]')) await p.click('#dlg [value=new]'); await p.waitForSelector('.qmeta'); ok(/진단/.test(await text('.ttl')), '진단 테스트'); await p.click('[data-a=q-leave]');
    const bad = await p.evaluate(async () => { const S = await import('/js/store.js'), D = await import('/js/data.js'), C = await import('/js/core.js'), r = C.rng(5), now = Date.now(); let name = ''; for (const s of C.SUBJECT_KEYS.slice(0, 4)) { const m = await D.meta(s, 1), w = m.c_u[m.n >> 1], B = [...Array(m.n).keys()].filter((q) => m.c_u[q] === w); if (s === 'math') name = m.unit[w]; for (let k = 0; k < 60; k++) { const j = k % 5 || s !== 'math' ? Math.floor(r() * m.n) : B[(k / 5) % B.length], z = m.c_u[j] === w && s === 'math', good = r() < (z ? .05 : [0, .95, .85, .6, .35, .2][m.c_l[j]]) ? 1 : 0; S.me().rec.push([now - (60 - k) * 12 * 36e5, m.c_i[j], s, m.c_l[j], good, Math.round(m.c_s[j] * (.4 + r())), good ? '' : z ? '조건 누락' : '계산 실수', m.unit[m.c_u[j]]]); } } S.save(); return name; });
    await p.click('[data-a=rec-mode][data-x=deep]'); ok((await text('.pri')).includes(bad), `약한 단원을 앞에 세움(${bad})`); await p.click('[data-a=rp-s][data-x=math]'); await p.waitForTimeout(400); ok((await p.getAttribute('#rp-one [data-x=math]', 'aria-checked')) === 'true', '과목 뜯어보기'); await over('리포트'); await audit('리포트'); await snap('deep', 1); ok((await text('#view')).includes('실력이 움직인 모양') && (await p.$('.path .ln')), '여섯 주 흐름');
    await p.click('[data-a=pl-make]'); await p.waitForSelector('#dlg[open]'); await p.click('#dlg [value=go]'); await p.waitForSelector('.pb'); pr = await P(); ok(pr.plan.days.some((d) => d.blocks.some((x) => x.k === 'weak' && x.u[0] === bad)) && Object.values(pr.plan.done).filter(Boolean).length === 1, '약한 단원이 계획에 들어가고 끝낸 것은 남음');
    // 목표: 시간 바꿔 보기, 성적 더하기, 지우기
    await p.click('[data-a=rec-mode][data-x=goal]'); await over('목표'); await audit('목표'); await snap('goal', 1); const g0 = await text('#g-p'); await slide('more', 120); ok((await text('#g-p')) !== g0 && (await p.isVisible('[data-a=gl-more]')), `하루 2시간 더 ${g0} → ${await text('#g-p')}`); await p.click('[data-a=gl-more]'); await p.waitForSelector('.pb'); ok((await P()).week[0] === 180, '늘린 시간으로 계획을 바꿈');
    ok(!(await p.$('#view b:text-is("한빛고")')), '적은 글은 글자 그대로'); await p.click('[data-a=rec-mode][data-x=goal]'); await p.click('[data-a=ex-add]'); ok(!/10월/.test(await p.$eval('[data-p=exam]', (e) => e.selectedOptions[0].textContent)), '아직 안 넣은 시험을 먼저'); await p.fill('[data-p="ex.math.v"]', '66'); await p.click('[data-a=jn-next]'); await p.waitForSelector('#dlg[open]'); await audit('다시 짜기'); await p.click('#dlg [value=""]'); ok((await P()).exams.length === 2 && (await P()).exams[1].s.kor, '시험 순서대로 정리');
    await p.click('[data-a=ex-edit] >> nth=1'); await p.click('#dlg [value=del]'); await p.waitForTimeout(150); pr = await P(); ok(pr.exams.length === 1 && pr.gone.length === 1, '성적 지우기'); await p.reload(); await p.click('#tabs [data-x=record]'); await p.click('[data-a=rec-mode][data-x=goal]'); await p.click('[data-a=gl-wipe]'); await p.click('#dlg [value=go]'); await p.waitForTimeout(150); pr = await P(); ok(!pr.school && !pr.exams.length && !pr.plan && (await st()).per[1].rec.length > 200, '목표 정보 지우기(푼 기록은 남음)'); await over('목표(빈)'); await audit('목표(빈)');
    await p.click('#tabs [data-x=today]'); ok(/목표 넣고 계획 받기/.test(await text('.dline')), '오늘 탭에서 다시 넣을 수 있음'); await p.click('.dline'); await p.click('[data-a=jn-skip]'); ok(await p.isVisible('.machine'), '나중에를 누르면 바로 자판기');
  } else if ('EGH'.includes(part)) {
    // 인터페이스 바꾸기: 그만두기, 바꾸기, 아홉 가지마다 모든 화면과 그 인터페이스만의 손짓(E 네 가지, G 세 가지, H 두 가지)
    const skin = () => p.evaluate(() => document.documentElement.dataset.skin), text = (q) => p.textContent(q), P = () => st().then((s) => s.prof), first = await skin();
    if (part === 'E') { await p.click('[data-a=sk-open]'); await p.waitForSelector('.skins'); ok((await p.$$('.skg [data-a=sk]')).length === 9, '고르는 화면에 아홉 가지'); ok(!(await p.isVisible('#tabs')), '고르는 동안 탭을 숨김'); await p.click('[data-a=sk][data-x=dial]'); ok((await skin()) === 'dial' && (await st()).opt.skin === first, '눌러 보기만 하면 저장하지 않음');
    for (const v of ['report', 'plan', 'goal', 'solve', 'today']) { await p.click(`[data-a=sk-v][data-x=${v}]`); ok(await p.evaluate((v) => document.querySelector(`.skx .on`).dataset.v === v && document.querySelector('.pv.big').shadowRoot.querySelector('.pvw').textContent.length > 40, v), `미리보기 ${v}`); }
    await p.click('[data-a=sk-no]'); ok((await skin()) === first && (await p.isVisible('.machine')), '그만두면 그대로'); }
    await p.evaluate(async () => {
      const S = await import('/js/store.js'), D = await import('/js/data.js'), C = await import('/js/core.js'), L = await import('/js/plan.js'), r = C.rng(5), now = Date.now(), s0 = S.state();
      for (const s of C.SUBJECT_KEYS) { const m = await D.meta(s, 1), w = m.c_u[m.n >> 1], B = [...Array(m.n).keys()].filter((q) => m.c_u[q] === w); for (let k = 0; k < 60; k++) { const j = k % 5 ? Math.floor(r() * m.n) : B[(k / 5) % B.length], ok = k % 5 && r() < .7 ? 1 : 0; s0.per[1].rec.push([now - (60 - k) * 5 * 36e5, m.c_i[j], s, m.c_l[j], ok, 60, ok ? '' : '조건 누락', m.unit[m.c_u[j]]]); } }
      S.save(true);
    });
    await p.reload(); await p.click('#tabs [data-x=record]'); await p.click('[data-a=rec-mode][data-x=goal]'); await p.click('[data-a=gl-open], [data-a=jn-open]'); await p.waitForSelector('.join'); await p.fill('[data-p=school]', '가람고등학교'); await p.click('[data-a=jn-next]'); for (const s of ['kor', 'math', 'eng', 'soc', 'sci']) await p.fill(`[data-p="ex.${s}.v"]`, '72'); await p.press('[data-p="ex.sci.v"]', 'Tab'); await p.click('[data-a=jn-next]'); await p.fill('[data-p=univ]', '아무대학교'); await p.fill('[data-p=major]', '아무학과'); await p.click('[data-a=jn-all][data-x="2"]'); await p.click('[data-a=jn-next]'); await p.click('[data-a=jn-next]'); await p.click('[data-a=pl-make]'); await p.waitForSelector('.pb');
    const now = () => P().then((x) => x.plan.days[0].blocks.map((b) => ({ ...b, done: !!x.plan.done[b.id] }))), on = (sel, a) => p.getAttribute(sel, a).then((v) => v === 'true');
    for (const k of { E: ['shelf', 'track', 'planner', 'dial'], G: ['ring', 'marker', 'room'], H: ['tray', 'omr'] }[part]) {
      await p.click('#tabs [data-x=today]'); await p.click('[data-a=sk-open]'); await p.click(`[data-a=sk][data-x=${k}]`); await p.click('[data-a=sk-ok]'); ok((await skin()) === k && (await st()).opt.skin === k && (await P()).plan, `${k}로 바꿔도 기록이 남음`);
      await p.waitForTimeout(500); await over(`${k} 오늘`); await audit(`${k} 오늘`); await snap(`${k}-today`, 1);
      const two = await p.getAttribute('[data-a=tk] >> nth=1', 'data-id'), gone = () => p.getAttribute('.todo [data-a=pl-go]', 'data-id');
      if (k === 'ring') { // 카드가 겹쳐 있어 실제로 눌리는 점을 찾아 누른다
        const at = (i) => p.evaluate((i) => { const c = document.querySelectorAll('.th .rc')[i]; for (let y = 120; y < 460; y += 12) for (let x = 385; x > 0; x -= 7) if (document.elementFromPoint(x, y)?.closest('.rc') === c) return [x, y]; }, i), front = () => p.$$eval('.th .rc', (L) => L.findIndex((x) => x.classList.contains('on')));
        await p.mouse.click(...(await at(1))); await p.waitForTimeout(550); ok((await front()) === 1 && (await gone()) === two && !(await p.$('.qmeta')), 'ring 뒤쪽 카드를 누르면 앞으로 오고 고름');
        await drag('.th .fan', -150, 4); const f = await front(); ok(f > 1 && (await on(`.th .rc >> nth=${f}`, 'aria-pressed')), '끌어서 돌리면 맨 앞 카드를 고름'); await drag('.th .fan', 700, 0); ok((await front()) === 0, '끝에서는 더 돌지 않음'); await p.mouse.click(195, 250); await p.waitForSelector('.qmeta'); ok(true, '맨 앞 카드를 누르면 시작'); await p.click('[data-a=q-leave]'); await p.waitForSelector('.th .fan');
      } else await p.click('[data-a=tk] >> nth=1');
      if (k !== 'ring') ok((await gone()) === two, `${k} 할 일 고르기`);
      if (k === 'marker') { await drag('.th .mkb >> nth=2', 150, 3, { fx: .02 }); ok(await on('.th .mkb >> nth=2', 'aria-pressed'), '그으면 골라짐'); await drag('.th .mkb >> nth=3', 18, 0, { fx: .02, hold: 1 }); ok(await on('.th .mkb >> nth=2', 'aria-pressed'), '조금만 그으면 그대로'); }
      if (k === 'room') { await p.click('#tabs [data-x=record]'); await p.click('[data-a=rec-mode][data-x=plan]'); await p.click('[data-a=pl-day] >> nth=0'); await p.click('.ckb >> nth=1'); await p.click('#tabs [data-x=today]'); ok((await p.$$('.th .cls.end')).length === 1 && (await p.$$('.th .cls.new')).length === 1, '새로 끝낸 교실만 깜빡이며 켜짐'); await p.click('#tabs [data-x=test]'); await p.click('#tabs [data-x=today]'); ok((await p.$$('.th .cls.end')).length === 1 && !(await p.$('.th .cls.new')), '다시 와도 또 깜빡이지 않음'); await p.waitForTimeout(300); await audit('불 켜진 뒤'); }
      if (k === 'tray') {
        const sum = async (s) => (await now()).filter((x) => x.s === s && !x.done).reduce((a, x) => a + x.min, 0), a = await sum('kor'); await drag('.th [data-dish=kor]', 0, -44, { hold: 1 }); ok((await sum('kor')) > a, `칸을 위로 끌면 시간이 늘어남 ${a}→${await sum('kor')}`);
        await drag('.th [data-dish=math]', 0, 170, { hold: 1 }); ok((await sum('math')) === 0 && (await p.textContent('[data-dish=math] em')) === '비었음', '끝까지 내리면 비움'); await audit('빈 칸'); await p.click('.srv [data-x="5"]'); await p.click('.srv [data-x="5"]'); const L = await now(), m = L.find((x) => x.s === 'math'); ok(m?.min === 10 && m.n > 0 && new Set(L.map((x) => x.id)).size === L.length, '빈 칸에 단추로 10분 담기'); ok(/10분/.test(await p.getAttribute('[data-dish=math]', 'aria-label')), '읽어 주는 말도 바뀜');
      }
      if (k === 'omr') { const o = '.th button.omb >> nth='; await drag(o + 0, 110, 0, { fx: .02 }); ok((await on(o + 0, 'aria-pressed')) && (await now())[0].done, '타원을 쓸어 칠하면 끝냄'); await p.click(o + 0); ok(!(await now())[0].done, '다시 누르면 취소'); }
      if (k === 'dial') { const a = await text('[data-odds]'); await p.focus('.knob'); for (let i = 0; i < 8; i++) await p.keyboard.press('ArrowUp'); ok((await text('.kn output')) === '2시간 더' && (await text('[data-odds]')) !== a, '손잡이로 가능성 다시 셈'); const b = await p.locator('.knob').boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + 8); await p.mouse.down(); await p.mouse.up(); ok(/1시간 30분/.test(await text('.kn output')), '손잡이를 눌러 맞추기'); }
      if (k === 'planner') { await p.click('.pts .ckb >> nth=0'); ok(!/^0분/.test(await text('.ten p')), '확인하면 시간표가 칠해짐'); await p.click('.pts .ckb >> nth=0'); }
      if (k === 'track') { await p.click('.lane[data-s=math]'); ok((await p.getAttribute('.rh [data-x=math]', 'aria-checked')) === 'true', '레인에서 수학 리포트로'); }
      await p.click('#tabs [data-x=record]');
      for (const v of ['deep', 'goal', 'plan', 'subj']) {
        await p.click(`[data-a=rec-mode][data-x=${v}]`); await p.waitForTimeout(350); await over(`${k} 기록 ${v}`); await audit(`${k} 기록 ${v}`); await snap(`${k}-${v}`, 1);
        if (v === 'deep') { const u = await p.getAttribute('[data-a=uh] >> nth=2', 'data-u'); await p.click('[data-a=uh] >> nth=2'); ok((await text('.ud strong')) === u, `${k} 단원 누르기`); }
        if (v === 'plan') {
          await p.click('[data-a=pl-day] >> nth=1'); ok(/내일|27|\d/.test(await text('.day h2')), `${k} 요일 고르기`);
          if (k === 'planner') { const n = (await P()).plan.days.map((d) => d.blocks.length), a = await p.locator('[data-col] >> nth=1').locator('[data-blk]').first().boundingBox(), c = await p.locator('[data-col] >> nth=3').boundingBox(); await p.mouse.move(a.x + a.width / 2, a.y + 12); await p.mouse.down(); await p.mouse.move(a.x + 60, a.y + 14, { steps: 4 }); await p.mouse.move(c.x + c.width / 2, a.y + 14, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(200); const m = (await P()).plan.days.map((d) => d.blocks.length); ok(m[1] === n[1] - 1 && m[3] === n[3] + 1 && !(await p.$('#dlg[open]')), '끌어서 다른 날로 옮김'); }
          if (k === 'dial') { const f = await p.locator('.fad >> nth=2').boundingBox(); await p.mouse.move(f.x + 22, f.y + f.height - 40); await p.mouse.down(); await p.mouse.move(f.x + 22, f.y + 14, { steps: 5 }); await p.mouse.up(); const wd = Number(await p.getAttribute('.fad >> nth=2', 'data-wd')); ok((await P()).week[wd] === 480 && (await p.isVisible('[data-fsave]')), '조절기로 하루 시간 바꾸기'); }
        }
      }
      for (const v of ['test', 'review', 'rank']) { await p.click(`#tabs [data-x=${v}]`); await p.waitForTimeout(150); await over(`${k} ${v}`); await audit(`${k} ${v}`); }
      await p.click('#tabs [data-x=today]'); await p.click(`.slot[data-s=${part === 'E' ? 'math' : 'kor'}]`); await ready(); await p.click('.go'); await p.waitForSelector('.qmeta, #dlg[open] [value=new]'); if (await p.$('#dlg[open]')) await p.click('#dlg [value=new]'); await p.waitForSelector('.qmeta'); await p.waitForSelector('.ch,#sa'); await audit(`${k} 문제`); 
      const cut = (i) => p.$eval(`.ch[data-i="${i}"]`, (e) => e.classList.contains('cut')), cur = () => p.$$eval('.ch', (L) => L.findIndex((x) => x.getAttribute('aria-checked') === 'true')), page = () => p.textContent('.qtop small');
      if (k === 'marker') { await drag('.ch[data-i="1"]', 190, 2, { fx: .1 }); await p.click('.xo[data-i="3"]'); ok((await cut(1)) && (await cut(3)), '선택지를 긋거나 가위표를 누르면 지워짐'); await audit('지운 뒤'); await drag('.ch[data-i="1"]', 190, 2, { fx: .1 }); await p.click('.ch[data-i="3"]'); ok(!(await cut(1)) && !(await cut(3)) && (await cur()) === 3, '다시 그으면 되살아나고, 지운 것을 누르면 되살리며 고름'); await p.click('.xo[data-i="3"]'); ok((await cur()) === -1 && (await p.isDisabled('[data-a=q-grade]')), '고른 답을 지우면 고르기 취소'); }
      if (k === 'omr') { await drag('.mrow button >> nth=0', 140, 0); const n = await cur(); ok(n > 0 && (await on(`.mrow button >> nth=${n}`, 'aria-checked')), `미끄러뜨려 ${n + 1}번에 칠함`); await p.click('.ch[data-i="0"]'); ok(await on('.mrow button >> nth=0', 'aria-checked'), '선택지를 누르면 아래 타원도 바뀜'); }
      await solve(true); await p.waitForTimeout(220); await audit(`${k} 고른 뒤`);
      if (k === 'room') { await drag('[data-a=q-grade]', 40, 0, { fx: .1, hold: 1 }); ok(!(await p.$('#exp h3')), '지우개를 조금 밀면 채점하지 않음'); await drag('[data-a=q-grade]', 220, 0, { fx: .1 }); await p.waitForSelector('#exp h3'); ok(true, '지우개를 밀면 채점'); }
      else if (k === 'omr') { await drag('.mrow button >> nth=2', 0, -60); await p.waitForSelector('#exp h3'); const a = await p.$$eval('.ch', (L) => L.map((x, i) => (x.classList.contains('bad') ? `내 답 ${i + 1}` : x.classList.contains('good') ? `정답 ${i + 1}` : '')).filter(Boolean)); ok(a.length === 1, `위로 밀어도 고른 답은 그대로 채점(${a})`); }
      else await gradeIt(); await over(`${k} 해설`); await audit(`${k} 해설`); await snap(`${k}-exp`);
      if (part !== 'E') { const n = await page(); if (k === 'ring') { await drag('#quiz .qbody', -50, 0, { fx: .85, y: 60, stay: 1, hold: 1 }); ok((await page()) === n, '카드를 조금 밀면 그대로'); await drag('#quiz .qbody', -200, 6, { fx: .85, y: 60, stay: 1, wait: 700 }); } else { await p.click('[data-a=q-next]'); await p.waitForTimeout(350); } ok((await page()) !== n && !(await p.$eval('.qin', (e) => e.style.transform)), `다음 문제로 ${n} → ${await page()}`); }
      await p.click('[data-a=q-leave]');
    }
    const q = await b.newContext({ viewport: { width: 1180, height: 860 }, colorScheme: scheme }); await q.close();
  } else if (part === 'F') {
    // 킬러 문제: 오늘 탭 → 킬러만 뽑기 → 단계별 해설 → 다섯 과목 해설 → 문제은행에서 거르기
    const text = (q) => p.textContent(q);
    const kill = () => p.evaluate(async () => { const q = (await import('/js/quiz.js')).live(), D = await import('/js/data.js'); return Promise.all(q.items.map(async ([s, id]) => { const m = await D.meta(s, q.g); return m.at.get(id) >= m.n; })); });
    await p.click('.slot[data-s=math]'); await ready(); await over('오늘(킬러)'); await audit('오늘(킬러)'); await p.click('[data-a=kill-open]'); await p.waitForSelector('[data-a=mini-go]');
    ok((await p.getAttribute('[data-a=pk-kl][data-x="1"]', 'aria-checked')) === 'true' && /이 조건의 킬러 문제는 53문항/.test(await text('#tbody')) && !(await p.$('[data-a=pk-lv]')), '킬러 53문항, 난도 고르기는 숨김'); await over('킬러 뽑기'); await audit('킬러 뽑기'); await snap('kill', 1);
    await p.click('[data-a=pk-u][data-s=math]'); await p.waitForSelector('.ck label'); ok((await p.$$eval('.ck small', (L) => L.reduce((a, e) => a + Number(e.textContent), 0))) === 53, '단원 고르기도 킬러만 셈'); await p.click('#dlg [value=""]');
    await p.click('[data-a=pk-n][data-x="3"]'); await p.click('[data-a=mini-go]'); await p.waitForSelector('.qmeta .kl'); ok((await kill()).join() === 'true,true,true', '킬러만 나옴'); await over('킬러 풀이'); await audit('킬러 풀이'); await tag('킬러 풀이', '.qmeta');
    await solve(false); await gradeIt(); ok((await p.$$('.stp>li')).length >= 3 && /이 문제가 어려운 까닭/.test(await text('#exp')) && !(await p.$('#lec')), '어려운 까닭과 단계별 풀이, 음성 없음'); await over('킬러 해설'); await audit('킬러 해설');
    await p.waitForSelector('[data-card]:not([hidden])'); await p.click('[data-card] summary'); ok((await p.$$('[data-card] li')).length > 0, '단원 개념'); await p.click('[data-a=q-leave]');
    // 해설에 수식 부호나 빈 값이 그대로 드러나지 않는지: 수식과 그림을 뺀 글만 모아 본다
    const seen = () => p.evaluate(() => {
      const raw = [];
      for (const root of document.querySelectorAll('#exp, .stem, .pas, .bogi')) { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (!n.parentElement.closest('.katex,svg')) raw.push(n.data); }
      const n = (q) => document.querySelectorAll(q).length, t = raw.join(' ').replace(/\$\d[\d,.]*/g, '');
      return { st: n('.stp>li'), sen: n('.sen li'), voc: n('.voc dt'), par: n('.par dt'), bad: (t.match(/.{0,12}(\$|\\[a-z]|undefined|null|NaN|<[a-z/]).{0,12}/) || [''])[0] };
    });
    for (const g of [1, 3]) for (const s of ['kor', 'eng', 'soc', 'sci', 'math']) for (const k of [0, 7, 21, 40]) {
      await p.evaluate(async ([s, g, k]) => { const Q = await import('/js/quiz.js'), D = await import('/js/data.js'), S = await import('/js/store.js'); S.state().grade = g; const m = await D.meta(s, g); Q.start({ k: 'b', title: '킬러', items: [[s, m.c_i[m.n + k]]] }); }, [s, g, k]);
      await p.waitForSelector('.ch:not([disabled]),#sa:not([disabled])'); await solve(k % 2); await gradeIt(); const r = await seen();
      ok(r.st >= 3 && !r.bad && (s !== 'eng' || (r.sen > 4 && r.voc > 3)), `고${g} ${s} ${k}번 해설 ${JSON.stringify(r)}`); await over(`고${g} ${s} ${k}번`); if (k === 0) await audit(`고${g} ${s} 해설`); if (s === 'eng' && k === 7) { const n = () => p.evaluate(() => [...document.querySelectorAll('.syn')].filter((e) => e.offsetHeight).length), x = await n(); await p.click('[data-a=q-syn]'); const y = await n(), z = (await st()).opt.nosyn; await p.click('[data-a=q-syn]'); ok(x > 2 && y === 0 && z && (await n()) === x, `고${g} 구문 풀이 접고 펴기 ${x}→${y}`); } await p.click('[data-a=q-leave]');
    }
    await p.evaluate(async () => { const S = await import('/js/store.js'); S.state().grade = 1; S.save(true); }); await p.reload(); await p.click('#tabs [data-x=test]'); await p.waitForSelector('[data-a=pk-kl]'); ok((await p.getAttribute('[data-a=pk-kl][data-x="1"]', 'aria-checked')) === 'true', '고른 종류를 기억함'); await p.click('[data-a=pk-kl][data-x=""]'); ok(!!(await p.$('[data-a=pk-lv]')), '일반 문제로 돌아감');
    await p.click('[data-a=mode][data-x=bank]'); await p.waitForSelector('[data-c="bank.kl"]'); const all = await text('#tbody'); await p.selectOption('[data-c="bank.kl"]', '킬러 문제'); ok(/1,667문항/.test(all) && /79문항/.test(await text('#tbody')) && (await p.$$('.bank .kl')).length === 20, '문제은행에서 킬러만'); await over('문제은행(킬러)'); await audit('문제은행(킬러)'); await snap('killbank');
    await p.selectOption('[data-c="bank.kl"]', '일반 문제'); ok(/1,588문항/.test(await text('#tbody')) && !(await p.$('.bank .kl')), '일반 문제만');
  } else if (part === 'C') {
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
    await p.click('[data-a=mode][data-x=irt]'); ok(/지난 수학 결과/.test(await p.textContent('#tbody')), '지난 결과 목록'); await p.click('#tabs [data-x=record]'); await p.click('[data-a=rec-mode][data-x=subj]'); await p.click('#view [data-x=math]'); ok(/실력 맞춤 테스트/.test(await p.textContent('#view')), '기록 탭에도 표시'); await over('기록(실력 맞춤)'); await audit('기록(실력 맞춤)');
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
    await p.click('#tabs [data-x=record]'); await p.click('[data-a=rec-mode][data-x=subj]'); await p.click('#view [data-x=soc]'); await over('기록'); await audit('기록'); await snap('record', 1);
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
    await p.evaluate(async () => { const S = (await import('/js/store.js')).me(), m = await (await import('/js/data.js')).meta('math', 1); [...new Set(m.c_f.slice(0, m.n))].sort((a, b) => a - b).slice(0, -14).map((f) => m.fam[f]).forEach((f) => { (S.seen.math ||= {})[f] = 1; }); });
    await p.click('[data-a=mock][data-s=math]'); await p.waitForSelector('#dlg[open]'); ok(/새 문제로는 \d+문항/.test(await p.textContent('#dlg')), '새 문항 부족 안내'); await snap('short'); await p.click('#dlg [value=few]'); await p.waitForFunction(() => /축소 연습/.test(document.querySelector('#dlg')?.textContent)); ok(true, '축소 연습 안내'); await p.click('#dlg [value=""]');
    await p.click('[data-x=bank]'); await p.waitForTimeout(700); await over('문제은행'); await audit('문제은행'); await tag('문제은행', '.bank button'); await snap('bank'); await p.click('#view [data-x=math]'); await p.click('[data-k=lv][data-x="5"]'); await p.selectOption('[data-c="bank.area"]', { index: 1 }); const n = await p.textContent('#tbody p b'); ok(/\d+문항/.test(n), `문제은행 거르기 ${n}`);
    await p.click('#view [data-x=soc]'); await p.click('[data-a=cross]'); const n1 = await p.textContent('#tbody p b'), T = await p.$$eval('.bank .tags', (L) => L.map((e) => e.textContent)); ok(parseInt(n1) > 20 && T.length === 20 && T.every((x) => x.includes('영역 융합')), `융합 문항 모음 ${n1}`); await snap('cross');
    await p.click('#view [data-x=kor]'); await p.click('[data-k=lv][data-x="0"]'); await p.click('.bank button >> nth=0'); await p.waitForSelector('.ch'); await over('국어 지문'); await audit('국어 지문'); await tag('국어 지문', '.qmeta'); await p.click('[data-a=q-leave]');
  }
  await b.close();
  console.log(`[${scheme} ${part}] 통과 ${done.length}, 실패 ${bad.length}, 화면 오류 ${err.length}`); [...bad, ...err].forEach((x) => console.log('   ✕', x)); process.exit(bad.length + err.length ? 1 : 0);
})().catch((e) => { console.log(`[${scheme} ${part}] 중단`, e.message.split('\n').slice(0, 4).join(' / '), '마지막 통과:', done.at(-1), bad); process.exit(1); });
