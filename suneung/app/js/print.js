// 시험지 인쇄: 문항을 수능 문제지 모양(두 단)으로 짜고 OMR 답안지·정답표·해설을 붙여 PDF로 만든다.
// 문제는 단에서 쪼개지 않고, 지문은 줄 사이에서 잘라 다음 단으로 잇는다. 남는 자리는 문제 사이에 고르게 나눈다.
import { SUBJECTS, LEVELS, lines as rows } from './core.js';
import { meta, question, answer } from './data.js';
import { rich, passage, esc, CIRC } from './render.js';
import { Font, Pdf, draw } from './pdf.js';
import { omr, OMR, PERIOD } from './print-omr.js';

const W = 1486, H = 2102, Lx = 76.8, Rx = 774.2, END = 1966; // 종이 안 단의 자리(1px = 반 pt)
/** 종이 크기: [이름, 가로, 세로](pt) */
export const PAPERS = { a4: ['A4', 595.28, 841.89], b4: ['B4', 728.5, 1031.81], a3: ['A3', 841.89, 1190.55] };
const tick = () => new Promise((r) => setTimeout(r));

// ── 글꼴 ───────────────────────────────────
const TTF = ['pm', 'pb', 'pg', 'ph', 'pt', 'pd', 'px', 'pr', 'prb', 'pri'];
const KX = { KaTeX_Main: ['main', 'main-bold', 'main-italic'], KaTeX_Math: ['', '', 'math-italic'], KaTeX_Size1: ['size1'], KaTeX_Size2: ['size2'], KaTeX_Size3: ['size3'], KaTeX_Size4: ['size4'], KaTeX_AMS: ['ams'] };
let fonts = null;
function loadFonts() {
  return (fonts ||= (async () => {
    const F = new Map(), get = async (n) => { const r = await fetch(`vendor/print/${n}.ttf`); if (!r.ok) throw new Error(`글꼴 ${n} ${r.status}`); return r.arrayBuffer(); };
    await Promise.all([...TTF.map(async (n) => { const b = await get(n); F.set(n, new Font(n, b)); document.fonts.add(await new FontFace(n, b).load()); }),
      ...Object.entries(KX).flatMap(([fam, L]) => L.map(async (n, i) => { if (!n) return; F.set(`${fam}${i}`, new Font(n, await get(`k-${n}`))); await document.fonts.load(`${i === 2 ? 'italic ' : ''}${i === 1 ? '700 ' : ''}20px ${fam}`, 'x'); }))]);
    return F;
  })().catch((e) => { fonts = null; throw e; }));
}

// ── 문항 하나를 종이 모양으로 ──────────────────────────
const el = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };
/** 줄 머리(ㄱ., (가), 갑:, 학생 A:) 너비만큼 다음 줄을 들인다 */
function hang(t) {
  const m = /^\s*((?:[ㄱ-ㅎ]|[A-E]|\d)\.|\((?:[가-하]|[A-E])\)|[·•]|[가-힣]{1,2}(?: [A-E])?\s?:|\[[^\]]{1,6}\])\s/.exec(t.replace(/<[^>]+>/g, ''));
  if (!m) return '';
  const w = [...m[1]].reduce((a, c) => a + (/[ㄱ-ㅎ가-힣]/.test(c) ? 20.8 : /[A-Z]/.test(c) ? 15 : /\s/.test(c) ? 9 : 8), 0) + 9;
  return ` style="padding-left:${Math.round(w)}px;text-indent:-${Math.round(w)}px"`;
}
/** 수능 문제지는 〈보기〉를 홑화살괄호로 적는다 */
const say8 = (h) => h.replace(/〈보기〉/g, '&lt;보기&gt;');
const clean = (s) => String(s).replace(/\u2060/g, '');
const paras = (html) => rich(html).replace(/<p>([\s\S]*?)<\/p>/g, (_, t) => `<p${hang(t)}>${t}</p>`);
const svgSize = (h) => h.replace(/<svg class="fig([^"]*)" viewBox="([\d. -]+)"/g, (m, c, v) => { const [, , w, t] = v.split(' ').map(Number), k = Math.min(1.72, 580 / w); return `<svg class="fig${c}" viewBox="${v}" style="width:${(w * k).toFixed(1)}px;height:${(t * k).toFixed(1)}px"`; });
const figure = (q) => (q.fig ? `<div class="fg">${svgSize(rich(q.fig))}</div>` : '');
/** 배점: 과목마다 수능이 적는 방식대로(기본 점수는 안 적는다) */
const point = (q) => (q.s === 'math' || q.pt !== 2 ? ` [${q.pt}점]` : '');

function box(q, sum) {
  if (!q.box) return '';
  if (Array.isArray(q.box)) {
    const L = `<ul>${q.box.map((x) => `<li${hang(x)}>${rich(x)}</li>`).join('')}</ul>`;
    return q.s === 'math' ? `<div class="cond">${L}</div>` : `<div class="bg"><div class="t"><span>&lt;보 기&gt;</span></div>${L}</div>`;
  }
  if (q.s === 'eng') return `<div class="boxed txt">${sum ? rich(q.box).replace(/<b class="ab">(\([A-Z]\))<\/b>/g, '<span class="gap">$1</span>') : `<p>${rich(q.box)}</p>`}</div>`;
  return `<div class="bg"><div class="t"><span>&lt;보 기&gt;</span></div><p>${rich(q.box).split(/(?:<br\s*\/?>)+/).map((x) => `<span style="display:block"${''}>${x}</span>`).join('')}</p></div>`;
}
/** 선택지. 지문이나 그림에 번호가 있는 문항은 수능처럼 선택지를 따로 적지 않는다 */
function choices(q) {
  if (q.sa || !q.ch?.length) return '';
  const bare = q.ch.every((c, i) => c.trim() === CIRC[i]), named = q.ch.every((c, i) => c.trim().startsWith(CIRC[i]));
  if ((bare && String(q.pas || q.box || q.q).includes('①')) || (named && q.fig)) return '';
  const pair = q.s === 'eng' && q.ch.every((c) => c.includes(' …… '));
  if (pair) return `<div class="ch pair" style="grid-template-columns:1fr 1fr">${'<span class="ab"><span>(A)</span><span>(B)</span></span>'.repeat(2)}${q.ch.map((c, i) => { const [a, b] = c.split(' …… '); return `<span><span class="n">${CIRC[i]}</span><span class="x">${rich(a)}</span><span class="d">……</span><span>${rich(b)}</span></span>`; }).join('')}</div>`;
  return `<div class="ch fit${q.s === 'eng' && q.ch.some((c) => /[가-힣]/.test(c)) ? ' ko' : ''}">${q.ch.map((c, i) => `<span><i class="n">${CIRC[i]}</i>${rich(named ? c.trim().slice(1).trim() : c)}</span>`).join('')}</div>`;
}
function pasHtml(q) {
  if (/class="flyer"/.test(q.pas)) return `<div class="boxed fl">${rich(q.pas.replace(/<div class="flyer">([^\n]*)\n([\s\S]*)<\/div>/, '<b class="h">$1</b>$2'))}</div>`;
  const two = q.s === 'kor' && /^\(나\) ?/m.test(q.pas), src = two ? q.pas.replace(/^(\((?:가|나|다|라)\)) +(?=\S)/gm, '$1\n') : q.pas;
  let h = passage(src, q.s).replace(/<p( class="en")?>([\s\S]*?)<\/p>/g, (m, c, t) => { const p = clean(t).trim(); return /^\((가|나|다|라)\)$|^\[[^\]]{1,8}\]$/.test(p) ? `<p class="lab"><b>${t}</b></p>` : /^―/.test(p) ? `<p class="src">${t}</p>` : `<p${q.s === 'eng' ? hang(t) : ''}>${t}</p>`; });
  if (h.startsWith('<div class="verse">')) h = h.replace(/\n(―[^\n]*)<\/div>$/, '</div><p class="src">$1</p>').replace(/^(\((?:가|나|다|라)\)|\[[^\]\n]{1,8}\])$/gm, '<b>$1</b>');
  return h;
}
/** 문제의 몸(지문을 뺀). 사회·과학은 자료 설명이 앞에, 물음이 뒤에 오는 실제 문제지 순서를 따른다 */
function body(q, n, tag, inGroup) {
  const sum = q.s === 'eng' && /class="ab"/.test(String(q.box)), no = `<b class="no">${n}.</b>`, T = tag ? `<p class="tag">난도 ${q.lv} ${LEVELS[q.lv].name}${q.kl ? '(킬러)' : ''} | 유형 ${esc(q.type)} | 단원 ${esc(q.unit)}</p>` : '';
  const ask = `${say8(rich(q.q))}${point(q)}`, st = `<div class="st ko">${no}${ask}</div>`, bx = say8(box(q, sum)), fg = figure(q), ch = choices(q);
  if (inGroup || !q.pas) return `${T}${st}${q.s === 'eng' ? fg + bx : fg + bx}${ch}`;
  if (q.s === 'soc' || q.s === 'sci') {
    const P = q.pas.match(/<p[\s\S]*?<\/p>|<table[\s\S]*?<\/table>|<svg[\s\S]*?<\/svg>/g) || [q.pas], first = P[0].replace(/<[^>]+>/g, ''), self = /^(표|그림|글|다음)/.test(q.q);
    const talk = /^다음은.*(이다|것이다)\.$/.test(first) && P.length > 1, lead = !self && (fg || talk || (P.length === 1 && /것이다\.$|이다\.$/.test(first) && /^이에/.test(q.q)));
    const plain = (L) => L.map((x) => (/^<p[ >]/.test(x) ? x : `<div class="fg">${svgSize(x)}</div>`)).join('');
    if (lead) {
      const A = talk ? P.slice(0, 1) : P, B = talk ? P.slice(1) : [];
      return `${T}<div class="st">${no}${rich(A[0].replace(/^<p[^>]*>|<\/p>$/g, ''))}</div>${A.length > 1 ? `<div class="lead">${paras(plain(A.slice(1)))}</div>` : ''}${B.length ? `<div class="boxed">${paras(plain(B))}</div>` : ''}${fg}<div class="ask">${ask}</div>${bx}${ch}`;
    }
    return `${T}${st}<div class="boxed">${paras(plain(P))}</div>${fg}${bx}${ch}`;
  }
  if (q.s === 'math') return `${T}${st}<div class="fg">${svgSize(rich(q.pas))}</div>${fg}${bx}${ch}`;
  const pas = /class="flyer"/.test(q.pas) ? pasHtml(q) : `<div class="${sum ? 'boxed ' : ''}txt">${pasHtml(q)}</div>`;
  return `${T}${st}${sum ? `${fg}${pas}<div class="arw"><svg viewBox="0 0 20 22"><path d="M6 0H14V11H20L10 22L0 11H6Z" style="fill:#000;stroke:none"/></svg></div>${bx}` : bx + fg + pas}${ch}`;
}
/** 선택지를 한 줄에 다섯, 셋, 둘, 하나 가운데 들어가는 만큼 놓는다 */
function fitChoices(root) {
  for (const c of root.querySelectorAll('.ch.fit')) {
    const w = c.clientWidth, L = [...c.children]; c.style.display = 'block'; L.forEach((x) => (x.style.display = 'inline-block'));
    const m = Math.max(...L.map((x) => x.getBoundingClientRect().width)) + 8, tall = L.some((x) => x.getBoundingClientRect().height > 44), k = [5, 3, 2, 1].find((n) => m * n + (n - 1) * 6 <= w + 8) || 1;
    c.style.display = ''; L.forEach((x) => (x.style.display = '')); c.style.gridTemplateColumns = `repeat(${k},minmax(0,1fr))`; if (k === 1) c.classList.remove('fit'); if (tall) c.classList.add('mid');
  }
}

/** 짧은 표 칸('국가', '학생')은 줄을 바꾸지 않는다 */
function fitCells(root) { for (const c of root.querySelectorAll('td,th')) if (c.textContent.trim().length <= 5) c.style.whiteSpace = 'nowrap'; }
/** 마지막 줄에 한두 글자만 남으면 자간을 조금 좁혀 윗줄로 올린다 */
function tighten(root) {
  const R = document.createRange();
  for (const e of root.querySelectorAll('.st,.ask,.ch:not(.fit)>span,.bg li,.cond li,.bg p>span,.boxed p,.pas p,.lead p,.kh,.ex p')) {
    R.selectNodeContents(e); const L = [...R.getClientRects()].filter((r) => r.width > 1); if (L.length < 2) continue;
    const b = Math.max(...L.map((r) => r.bottom)), z = L.filter((r) => r.bottom > b - 16), h = e.getBoundingClientRect().height;
    if (h < 60 || Math.max(...z.map((r) => r.right)) - e.getBoundingClientRect().left > 92) continue;
    if (!/[가-힣]/.test(e.textContent)) continue; // 영어 문장은 그대로 둔다
    for (const v of /[a-z]{4}/i.test(e.textContent) ? [-0.05, -0.065] : [-0.06, -0.075, -0.09]) { e.style.letterSpacing = `${v}em`; e.style.wordSpacing = '.08em'; if (e.getBoundingClientRect().height < h - 10) break; e.style.letterSpacing = e.style.wordSpacing = ''; }
  }
}

// ── 쪽 머리와 바닥 ───────────────────────────────
const tx = (x, y, z, f, s, a = 'start', ls = 0) => `<text x="${x}" y="${y}" style="font:${z}px ${f},pm;fill:#000;text-anchor:${a};letter-spacing:${ls}px">${esc(s)}</text>`;
const li = (a, b, c, d, w = 1.14) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" style="stroke:#000;stroke-width:${w}"/>`;
const bx4 = (x, y, w, h, r = 0, k = 0.8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" style="fill:none;stroke:#000;stroke-width:${k}"/>`;
const AREA = { kor: '국어 영역', math: '수학 영역', eng: '영어 영역', soc: '사회탐구 영역', sci: '과학탐구 영역', mix: '' }, SUB = { soc: '(통합사회)', sci: '(통합과학)' };
/** 첫 쪽 첫 줄이 시작하는 높이(px). 탐구는 성명·수험번호 줄이 있어 더 아래다 */
const topOf = (s, p, plain) => (p || plain ? 158.2 - 84 : s === 'soc' || s === 'sci' ? 267 - 84 : 228.4 - 84) * 2;
const area = (s, x, y, z, k, more = '') => `<text x="${x}" y="${y}" style="font:${z}px pt;fill:#000;text-anchor:middle;letter-spacing:-.4px">${AREA[s]}${SUB[s] ? `<tspan style="font:${k}px pm">${SUB[s]}</tspan>` : ''}${more ? `${AREA[s] && ' '}${more}` : ''}</text>`;
function frame(s, p, n, name, plain) {
  let g = ''; const right = p % 2 === 0, sci = s === 'soc' || s === 'sci';
  if (!p && !plain) {
    const T = sci ? 232 : 0;
    g += tx(421, 140, 21.5, 'pd', `2028학년도 수능자판기 ${name} 문제지`, 'middle', .3) + tx(754, 144, 35, 'pb', p + 1, 'end');
    g += bx4(88.4, 158.5, 90.7, 31.2, 15.6) + tx(133.8, 181.5, 21.5, 'pb', `제 ${PERIOD[s][0]} 교시`, 'middle', -.6);
    if (sci) {
      g += area(s, 421, 197, 42, 31);
      g += '<!--id-->' + bx4(142, T - 13, 194.5, 28.5, 0, .9) + li(182.500, T - 13, 182.500, T + 15.5, .8) + tx(162.5, T + 7, 18, 'pd', '성명', 'middle') + bx4(352, T - 13, 270, 28.5, 0, .9) + li(427.5, T - 13, 427.5, T + 15.5, .8) + tx(389.8, T + 7, 18, 'pd', '수험 번호', 'middle') + li(513, T + 1.5, 527, T + 1.5, .9);
      for (const x of [449, 470.5, 492, 535.5, 557, 578.5, 600]) if (x !== 535.5) g += `<line x1="${x}" y1="${T - 13}" x2="${x}" y2="${T + 15.500}" style="stroke:#000;stroke-width:.5;stroke-dasharray:2.500 2"/>`;
      g += li(509, T - 13, 509, T + 15.5, .8) + li(531, T - 13, 531, T + 15.5, .8);
      g = g.replace('<!--id-->', '<g transform="translate(39 0)">') + '</g>';
    } else g += tx(421, 197, 43, 'pt', AREA[s], 'middle', -.4) + bx4(673.3, 165.5, 80.7, 44, 4) + tx(713.6, 197.5, 27.5, 'px', '홀수형', 'middle', -.4);
  } else {
    const y = 136;
    g += area(s, 421, y, plain ? 26 : 30, plain ? 21 : 23, plain) + tx(right ? 754 : 88, y, 34, 'pb', p + 1, right ? 'end' : 'start');
    if (!plain) { const x = right ? 88.4 : 693.4; g += bx4(x, 108.6, 60.6, 31, 3) + tx(x + 30.3, 131.5, 20.5, 'px', '홀수형', 'middle', -.3); }
    else { const x = right ? 88 : 754; g += tx(x, 133, 12.5, 'pg', name, right ? 'start' : 'end'); }
  }
  const y = topOf(s, p, plain) / 2 + 84 - (p || plain ? 10.8 : 10.1);
  g += li(87.9, y, 754.1, y) + li(421, y, 421, 1067.3) + bx4(395.3, 1081, 51.4, 22.6, 0, .7) + li(395.3, 1103.6, 446.7, 1081, .5) + tx(400, 1092.500, 12, 'pb', p + 1) + tx(442, 1101.5, 12, 'pb', n, 'end');
  g += `<text x="772" y="1112" style="font:8.600px pm;fill:#2f36d6;text-anchor:end;letter-spacing:.35px">이 문제지는 수능자판기에서 만든 연습용 문제지입니다.</text>`;
  return `<svg viewBox="0 0 ${W / 2} ${H / 2}"><g transform="translate(-49.500 -84)">${g}</g></svg>`;
}

// ── 단에 싣기 ─────────────────────────────────
/** 줄이 끝나는 높이들. 자를 수 있는 자리만 돌려준다 */
function lines(e) {
  const o = e.getBoundingClientRect().top, R = document.createRange(), V = [], w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) { if (!n.data.trim()) continue; R.selectNodeContents(n); for (const r of R.getClientRects()) if (r.width) V.push([r.top - o, r.bottom - o]); }
  for (const b of e.querySelectorAll('table,svg,.katex')) { const r = b.getBoundingClientRect(); V.push([r.top - o, r.bottom - o]); }
  V.sort((a, b) => a[0] - b[0]);
  const L = []; for (const v of V) { const p = L[L.length - 1]; if (p && v[0] < p[1] - 1) p[1] = Math.max(p[1], v[1]); else L.push([...v]); }
  return L.map((v, i) => (i < L.length - 1 ? (v[1] + L[i + 1][0]) / 2 : Infinity));
}
class Flow {
  constructor(host, s, plain) { Object.assign(this, { host, s, plain, pages: [], cols: [], y: 0 }); this.meas = el(`pg ${s}`); this.meas.style.height = 'auto'; this.box = el('meas'); this.meas.append(this.box); host.append(this.meas); this.next(); }
  measure(e, tidy = true) { this.box.append(e); if (tidy) { fitChoices(e); fitCells(e); if (this.s !== 'eng' || !e.matches('.pas')) tighten(e); } return e.getBoundingClientRect().height; }
  next() {
    const i = this.cols.length, p = i >> 1, top = topOf(this.s, p, this.plain);
    if (i % 2 === 0) { const pg = el(`pg ${this.s}`); this.pages.push(pg); this.host.append(pg); }
    const c = el('col'); c.style.left = `${i % 2 ? Rx : Lx}px`; c.style.top = `${top}px`; c.style.height = `${END - top}px`;
    this.pages[p].append(c); this.col = { e: c, h: END - top, it: [] }; this.cols.push(this.col); this.y = 0;
  }
  get room() { return this.col.h - this.y; }
  /** gap: 앞과의 사이. move: 남는 자리를 나눠 받을 수 있는 틈인지 */
  put(e, h, gap = 0, move = false) { const g = this.y ? gap : 0; this.col.e.append(e); this.col.it.push({ e, y: this.y + g, move: move && this.y > 0 }); this.y += g + h; }
  /** 쪼갤 수 있는 글(지문·해설)을 단마다 잘라 싣는다 */
  pour(cls, html, gap, pad, move, min = 3) {
    // 자간을 좁힌 뒤의 글을 그대로 나누어 싣는다
    const m = el(cls + ' a z', `<div class="win"><div class="in">${html}</div></div>`), h = this.measure(m), g = this.y ? gap : 0;
    if (g + h <= this.room) return this.put(m, h, gap, move);
    html = m.querySelector('.in').innerHTML;
    const cut = lines(m.querySelector('.in')), n = cut.length, all = m.querySelector('.in').getBoundingClientRect().height; m.remove();
    let from = 0, i = 0, part = 0;
    while (i < n) {
      const G = this.y ? gap : 0, first = !part, room = this.room - G - (first ? pad : 0); let j = i;
      const need = (k) => (k === n - 1 ? all + pad : cut[k]) - from;
      while (j < n && need(j) <= room) j++;
      if (j < n && n - j < 2) j = Math.max(i, n - 2);
      if (j - i < min && j < n && this.y) { this.next(); continue; }
      if (j === i) j = i + 1;
      const last = j >= n, to = last ? all : cut[j - 1], e = el(`${cls}${first ? ' a' : ''}${last ? ' z' : ''}`, `<div class="win" data-cut style="height:${(to - from).toFixed(2)}px"><div class="in" style="margin-top:${(-from).toFixed(2)}px">${html}</div></div>`);
      const eh = this.measure(e, false); this.put(e, eh, G, first && move); from = to; i = j; part++;
      if (!last) this.next();
    }
  }
  /** 단마다 남는 자리를 문제 사이에 나눈다 */
  settle(max = 460) {
    this.cols.forEach((c, k) => {
      const mv = c.it.filter((x) => x.move).length, end = this.cols[k + 1]?.it.length, last = c.it[c.it.length - 1]; if (!last) return;
      const used = last.y + last.e.getBoundingClientRect().height, add = mv ? Math.min((c.h - used) / mv, end ? max : 70) : 0; let s = 0;
      for (const x of c.it) { if (x.move) s += Math.max(0, add); x.e.style.top = `${(x.y + s).toFixed(2)}px`; }
    });
    this.meas.remove();
    this.pages.forEach((p, i) => { if (![...p.querySelectorAll('.col')].some((c) => c.children.length)) { p.remove(); this.pages.length = i; } });
    return this.pages;
  }
}
const span = (a, b) => (a === b ? `[${a}]` : `[${a}～${b}]`);
const wait = async (i) => { if (i % 4 === 3) await tick(); };

/** 문제지 한 과목 */
async function questions(host, S, opt, say) {
  const F = new Flow(host, S.s, ''), L = S.list, s = S.s, GAP = 46;
  const q1 = (x, group) => { const e = el('q', body(x.q, x.n, opt.tag, group)); return [e, F.measure(e)]; };
  if (s === 'math') {
    let kind = null;
    for (let i = 0; i < L.length;) {
      const x = L[i], [e, h] = q1(x); let y0 = 0;
      if (F.y) F.next();
      if (S.mock && kind !== x.q.sa) { kind = x.q.sa; const k = el('kind', kind ? '단답형' : '5지선다형'), kh = F.measure(k); F.put(k, kh); y0 = kh + 26; }
      F.y = y0; F.col.e.append(e); F.col.it.push({ e, y: y0 }); F.y = y0 + h; i++;
      // 2·3점은 한 단에 두 문제, 4점은 풀이 자리를 넉넉히 두고 한 문제
      const z = L[i], mid = (F.col.h + y0) / 2;
      if (z && x.q.pt < 4 && z.q.pt < 4 && (!S.mock || z.q.sa === kind) && F.y < mid - 60) { const [b, bh] = q1(z); if (mid + bh <= F.col.h) { F.col.e.append(b); F.col.it.push({ e: b, y: mid }); F.y = mid + bh; i++; } else b.remove(); }
      await wait(i); say?.();
    }
  } else {
    const isL = (x) => s === 'eng' && x.q.scr, lis = L.filter(isL);
    if (lis.length) { const e = el('intro', `${lis[0].n}번부터 ${lis[lis.length - 1].n}번까지는 듣고 답하는 문제입니다. 앱의 ‘모의고사’에 있는 ‘인쇄한 시험지’에서 듣기를 틀고, 방송을 잘 들으며 답을 하시기 바랍니다.`); F.put(e, F.measure(e)); }
    for (let i = 0; i < L.length;) {
      const x = L[i]; let j = i + 1;
      if (x.q.grp) while (j < L.length && L[j].q.grp === x.q.grp) j++;
      const G = L.slice(i, j), group = x.q.grp && (G.length > 1 || s === 'kor') && (x.q.pas || x.q.scr);
      if (group) {
        const e = el('kh', `${span(G[0].n, G[G.length - 1].n)} 다음${x.q.scr ? '을 듣고' : ' 글을 읽고'}${s === 'eng' ? ',' : ''} 물음에 답하시오.`), h = F.measure(e);
        if (F.y && F.room < GAP + h + 200) F.next();
        F.put(e, h, GAP, true);
        if (x.q.pas) F.pour('pas', pasHtml(x.q), 0, s === 'kor' ? 26 : 0, false);
      }
      for (const y of G) { const [e, h] = q1(y, group), g = group && y === x ? 24 : GAP; if (F.y && F.room < g + h) F.next(); F.put(e, h, g, true); }
      i = j;
      if (lis.length && G.includes(lis[lis.length - 1]) && i < L.length) { const e = el('intro', `듣기 문제가 끝났습니다. ${L[i].n}번부터는 읽고 답하는 문제입니다.`), h = F.measure(e); if (F.room < GAP + h) F.next(); F.put(e, h, GAP, true); }
      await wait(i); say?.();
    }
  }
  if (S.last) { const e = el('done', '<b>※ 확인 사항</b>답안지의 해당란에 필요한 내용을 정확히 표기했는지 확인하시오.'), h = F.measure(e); if (F.room > h + 80) { F.col.e.append(e); F.col.it.push({ e, y: F.col.h - h, pin: 1 }); F.y = F.col.h; } else e.remove(); }
  const P = F.settle(); P.forEach((p, i) => p.insertAdjacentHTML('afterbegin', frame(s, i, P.length, S.name))); return P;
}
const mark = (x) => (typeof x.a.ans === 'string' || x.q.sa ? String(x.a.ans) : CIRC[x.a.ans]);
/** 여러 과목이면 과목 이름을 적고 한 장에 이어서 싣는다 */
const page = (Z) => (Z.length > 1 ? 'mix' : Z[0].s), part = (S) => el('ks', esc(AREA[S.s] + (SUB[S.s] || '')));
/** 정답표: 문항마다 정답·배점과 함께 난도·유형·단원을 적는다 */
async function key(host, Z) {
  const F = new Flow(host, page(Z), '정답표'), all = Z.flatMap((S) => S.list), many = Z.length > 1, head = () => { const e = el('row hd', ['번호', '정답', '배점', '난도', '유형', '단원'].map((x) => `<span>${x}</span>`).join('')); F.put(e, F.measure(e)); };
  for (const S of Z) {
    const L = S.list; if (many) { const e = part(S), h = F.measure(e); if (F.y && F.room < h + 140) F.next(); F.put(e, h, 26); }
    head();
    L.forEach((x, i) => { const e = el(`row${x.n % 5 ? '' : ' five'}`, `<span class="n">${x.n}</span><span class="a">${mark(x)}</span><span>${x.q.pt}</span><span>${x.q.lv} ${LEVELS[x.q.lv].name}</span><span class="w">${esc(x.q.type)}</span><span class="w">${esc(x.q.unit)}</span>`), h = F.measure(e); if (F.room < h || (i === Math.ceil(L.length / 2) && L.length > 24 && F.cols.length === 1)) { F.next(); head(); } F.put(e, h); });
  }
  const cr = [...new Set(all.filter((x) => x.q.cr && x.q.cr !== '자체 창작').map((x) => `${x.q.topic && s0(x.q.cr) ? `${x.q.topic}: ` : ''}${x.q.cr}`))], full = all.reduce((a, x) => a + x.q.pt, 0);
  const e = el('note', `${all.length}문항, ${full}점 만점. 모든 문항은 자체 출제이며 기출문제가 아닙니다. 난도는 1(${LEVELS[1].name})부터 5(${LEVELS[5].name})까지이며 잠정입니다.${cr.length ? `<br>지문 출처: ${cr.map(esc).join(' / ')}` : ''}`), h = F.measure(e); if (F.room < h + 20) F.next(); F.put(e, h, 20);
  const P = F.settle(0); P.forEach((p, i) => p.insertAdjacentHTML('afterbegin', frame(page(Z), i, P.length, Z[0].name, '정답표'))); return P;
}
const s0 = (c) => /저작권/.test(c);
/** 해설: 푸는 열쇠와 정답 풀이. 영어 듣기는 대본도 싣는다 */
async function explain(host, Z, say) {
  const F = new Flow(host, page(Z), '해설');
  for (const S of Z) for (let i = 0; i < S.list.length; i++) {
    if (Z.length > 1 && !i) { const e = part(S), h = F.measure(e); if (F.y && F.room < h + 160) F.next(); F.put(e, h, 34); }
    const { q, a, n } = S.list[i], scr = q.scr ? q.scr.map(([w, t]) => `<p class="scr"><b>${esc(w)}:</b> ${rich(t)}</p>`).join('') : '';
    F.pour(`ex ${S.s}`, `<h3>${n}. ${mark(S.list[i])}<small>난도 ${q.lv} ${LEVELS[q.lv].name} | ${esc(q.type)} | ${esc(q.unit)}</small></h3>${scr}${a.key ? `<p class="key"><b>풀이 열쇠</b> ${rich(a.key)}</p>` : ''}${rows(a.sol).map((x) => `<p>${rich(x)}</p>`).join('')}`, 20, 0, false, 2);
    await wait(i); say?.();
  }
  const P = F.settle(0); P.forEach((p, i) => p.insertAdjacentHTML('afterbegin', frame(page(Z), i, P.length, Z[0].name, '해설'))); return P;
}

// ── 한 벌 만들기 ───────────────────────────────
/** 글자의 밑줄(기준선)이 글자 상자 위에서 얼마나 내려와 있는지 잰다 */
function prober(host) {
  const box = el('pg'), M = new Map(); box.style.cssText = 'height:auto;letter-spacing:0;overflow:visible'; host.append(box);
  const f = (cs) => { const k = `${cs.fontFamily}|${cs.fontSize}|${cs.fontWeight}|${cs.fontStyle}`; if (!M.has(k)) { box.innerHTML = `<span style='position:absolute;white-space:nowrap;line-height:2;font-family:${cs.fontFamily};font-size:${cs.fontSize};font-weight:${cs.fontWeight};font-style:${cs.fontStyle}'>x<i style="display:inline-block;width:1px;height:0"></i></span>`; const s = box.firstChild, R = document.createRange(); R.selectNodeContents(s.firstChild); M.set(k, s.lastChild.getBoundingClientRect().bottom - R.getClientRects()[0].top); } return M.get(k); };
  return f;
}
/**
 * set: {title, name(모의고사·미니테스트), k, g, items:[[과목, 문항 아이디]…], pts}
 * 돌려주는 것: {host, parts:[{id, name, pages}], file(종이, 넣을 묶음) → Blob, miss}
 */
export async function build(set, { tag = false, say = () => {} } = {}) {
  say(0.02, '글꼴을 받는 중입니다.');
  const F = await loadFonts();
  say(0.12, '문제를 꺼내는 중입니다.');
  const list = (await Promise.all(set.items.map(async ([s, id], k) => { const m = await meta(s, set.g), i = m.at.get(id); if (i == null) return null; const [q, a] = await Promise.all([question(s, set.g, i), answer(s, set.g, i)]); if (set.pts) q.pt = set.pts[k]; return { q, a, n: k + 1 }; }))).filter(Boolean);
  const box = el(''), host = document.createElement('div'), root = host.attachShadow({ mode: 'open' });
  box.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;contain:strict'; box.setAttribute('aria-hidden', 'true'); box.append(host); document.body.append(box);
  try {
    await Promise.all(['vendor/katex/katex.min.css', 'css/print.css'].map((u) => new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = u; l.onload = ok; l.onerror = () => no(new Error(u)); root.append(l); })));
    const wrap = el('wrap'); root.append(wrap);
    const secs = []; for (const x of list) { let S = secs.find((y) => y.s === x.q.s); if (!S) secs.push(S = { s: x.q.s, name: set.name, mock: set.k === 'm' && !set.short, list: [] }); S.list.push(x); }
    if (secs.length) secs[secs.length - 1].last = true;
    const total = list.length * 2 + 1; let done = 0; const step = (t) => () => { done++; say(0.15 + 0.35 * (done / total), t); };
    const parts = [{ id: 'paper', name: '문제지', pages: [] }, { id: 'omr', name: 'OMR 답안지', pages: [] }, { id: 'key', name: '정답표', pages: [] }, { id: 'exp', name: secs.some((S) => S.list.some((x) => x.q.scr)) ? '해설과 듣기 대본' : '해설', pages: [] }];
    for (const S of secs) {
      parts[0].pages.push(...(await questions(wrap, S, { tag }, step('문제지를 짜는 중입니다.'))));
      for (const g of omr(S.s, S.name, S.list.map((x) => [x.n, x.q.sa]))) { const p = el('pg omr', g); wrap.append(p); parts[1].pages.push(p); }
    }
    parts[2].pages.push(...(await key(wrap, secs))); parts[3].pages.push(...(await explain(wrap, secs, step('해설을 짜는 중입니다.'))));
    // 화면에 짠 쪽을 PDF 명령으로 옮긴다
    const pdf = new Pdf(`수능자판기 ${set.title}`), probe = prober(wrap), all = parts.flatMap((p) => p.pages.map((e) => [p, e]));
    const fontOf = (n, b, i) => (n.startsWith('KaTeX') ? F.get(`${n}${i ? 2 : b ? 1 : 0}`) || F.get(`${n}0`) || F.get(`${n}2`) : F.get(n));
    for (let i = 0; i < all.length; i++) { const [p, e] = all[i], o = p.id === 'omr'; const pg = pdf.page(100, 100, 1); pg.part = p.id; pg.omr = o; draw(pdf, pg, e, fontOf, probe); if (i % 2) { say(0.5 + 0.48 * (i / all.length), `PDF로 옮기는 중입니다. ${i + 1} / ${all.length}쪽`); await tick(); } }
    const file = async (size = 'a4', use = ['paper', 'omr', 'key']) => {
      const [, w, h] = PAPERS[size], P = pdf.pages;
      for (const p of P) { const k = p.omr ? 841.89 / OMR.w : Math.min(w / W, h / H); p.w = p.omr ? 841.89 : w; p.h = p.omr ? 595.28 : h; const dx = p.omr ? 0 : (w - W * k) / 2, dy = p.omr ? 0 : (h - H * k) / 2; p.op[0] = `${k.toFixed(6)} 0 0 ${(-k).toFixed(6)} ${dx.toFixed(2)} ${(p.h - dy).toFixed(2)} cm`; }
      pdf.pages = P.filter((p) => use.includes(p.part)); const b = await pdf.bytes(); pdf.pages = P; return new Blob([b], { type: 'application/pdf' });
    };
    say(1, '다 되었습니다.');
    host.remove();
    return { host, parts, file, miss: [...pdf.miss], count: list.length, eng: list.some((x) => x.q.scr) };
  } finally { box.remove(); }
}
