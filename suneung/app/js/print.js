// 시험지 인쇄: 문항을 수능 문제지 모양(두 단)으로 짜고 OMR 답안지·정답표·해설을 붙여 PDF로 만든다.
// 문제는 단에서 쪼개지 않고, 지문은 줄 사이에서 잘라 다음 단으로 잇는다. 남는 자리는 문제 사이에 고르게 나눈다.
import { SUBJECTS, LEVELS, lines as rows } from './core.js';
import { meta, question, answer } from './data.js';
import { rich, passage, esc, CIRC } from './render.js';
import { Font, Pdf, draw } from './pdf.js';
import { omr, omrBack, OMR, PERIOD, PHRASE, TITLE } from './print-omr.js';

const W = 1486, H = 2102, Lx = 76.8, Rx = 774.2, END = 1966; // 종이 안 단의 자리(1px = 반 pt)
/** 종이 크기: [이름, 가로, 세로](pt) */
export const PAPERS = { a4: ['A4', 595.28, 841.89], b4: ['B4', 728.5, 1031.81], a3: ['A3', 841.89, 1190.55] };
const tick = () => new Promise((r) => setTimeout(r));

// ── 글꼴 ───────────────────────────────────
const TTF = ['pm', 'pb', 'pg', 'ph', 'pt', 'pd', 'po', 'px', 'pr', 'prb', 'pri'];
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
/** 수능 문제지는 〈보기〉를 얇은 꺾쇠로 적는다 */
const say8 = (h) => h.replace(/〈보기〉/g, '<span class="lt">&lt;</span>보기<span class="lt">&gt;</span>');
const BOGI = '<div class="t"><span><i class="lt">&lt;</i>보&nbsp; &nbsp;기<i class="lt">&gt;</i></span></div>';
/** 물음 끝의 부정하는 말에는 밑줄을 긋는다 */
const under = (t) => t.replace(/(않은|않는|아닌|틀린|없는|다른)(?= (?:것|문장|단어|이유|까닭|예|말)(?:은\?|는\?|을 고르시오|를 고르시오))/g, '<u>$1</u>');
/** 영어 낱말 뒤의 이/가: 읽을 때 받침으로 끝나는지 어림한다 */
export function iga(t) {
  const w = (t.toLowerCase().match(/[a-z']+(?=[^a-z]*$)/) || [''])[0], one = (w.match(/[aeiouy]+/g) || []).length === 1;
  return /(?:[mn]|ng|[mn]e|l|le)$/.test(w) || (one && /(?:^|[^aeiou])[aeiou](?:ck|[tpk])$|(?:oo)[kdt]$/.test(w)) ? '이' : '가';
}
const RUN = { '빈칸 추론': '다음 빈칸에 들어갈 말로 가장 적절한 것을 고르시오.', '글의 순서': '주어진 글 다음에 이어질 글의 순서로 가장 적절한 것을 고르시오.', '문장 삽입': '글의 흐름으로 보아, 주어진 문장이 들어가기에 가장 적절한 곳을 고르시오.' };
/** 앱 화면에 맞춘 글을 시험지의 적는 법으로 바꾼다(문항 자료는 그대로 둔다) */
export function prep(q0) {
  const q = { ...q0 };
  if (q.s === 'math') q.q = q.q.replace(/\$([^$]*)\$/g, (m, t) => {
    t = t.replace(/(?<!\^|\^\{)\\circ\s*/g, '\\mskip4mu{\\circ}\\mskip4mu '); // 합성함수 기호에서 줄이 갈리지 않게
    return t.includes('\\begin{cases}') ? `<span class="dsp">$${t.replace(/\\\\(?!\[)/g, t.includes('frac') ? '\\\\[.45em]' : '\\\\[.12em]')}$</span>` : `$${t}$`; // 구간별 식은 한 줄을 따로 쓴다
  });
  if (q.s === 'math' && q.sa) q.q = q.q.replace(/([은는])\?(?=[^?]*$)/, (m, c) => `${c === '은' ? '을' : '를'} 구하시오.`);
  if (q.s !== 'eng') return q;
  const f = (t) => (typeof t === 'string' ? t.replace(/(<[^>]*>)|([A-Za-z])'|'(?=[A-Za-z])/g, (m, tag, w) => tag || (w ? `${w}’` : '‘')) : t);
  for (const k of ['q', 'pas', 'box']) if (q[k]) q[k] = f(q[k]);
  if (q.ch) q.ch = q.ch.map((c) => f(c).replace(/\)-\(/g, ') – ('));
  const u = /친 부분이/.test(q.q) && /<u>(.*?)<\/u>/.exec(q.pas || '');
  if (u) { const t = u[1].replace(/\.$/, ''); q.q = q.q.replace('친 부분이', `친 <u>${t}</u>${iga(t)}`); }
  return q;
}
const clean = (s) => String(s).replace(/\u2060/g, '');
const paras = (html) => rich(html).replace(/<p>([\s\S]*?)<\/p>/g, (_, t) => `<p${hang(t)}>${t}</p>`);
const svgSize = (h, W0 = 580, K0 = 1.72) => h.replace(/<svg class="fig([^"]*)" viewBox="([\d. -]+)"/g, (m, c, v) => { const [, , w, t] = v.split(' ').map(Number), k = Math.min(K0, W0 / w); return `<svg class="fig${c}" viewBox="${v}" style="width:${(w * k).toFixed(1)}px;height:${(t * k).toFixed(1)}px"`; });
const figure = (q) => {
  if (!q.fig) return '';
  if (q.type === '도표 정보 파악' && q.s === 'eng') return `<div class="fg tb">${engTable(rich(q.fig))}</div>`;
  if (q.type === '그림 내용 일치') return `<div class="fg pic">${svgSize(rich(q.fig).replace(/(<rect class="rm"[^>]*?) rx="4"/, '$1'), 612, 2.05)}</div>`;
  return `<div class="fg${q.type === '도표 이해' ? ' fr' : ''}">${svgSize(rich(q.fig))}</div>`;
};
/** 배점: 과목마다 수능이 적는 방식대로(기본 점수는 안 적는다) */
const point = (q) => (q.s === 'math' ? ` <span class="pt">[${q.pt}점]</span>` : q.pt !== 2 ? ` [${q.pt}점]` : '');

function box(q, sum) {
  if (!q.box) return '';
  if (Array.isArray(q.box)) {
    const L = `<ul>${q.box.map((x) => `<li${hang(x)}>${rich(x)}</li>`).join('')}</ul>`;
    return q.s === 'math' ? `<div class="cond">${L}</div>` : `<div class="bg">${BOGI}${L}</div>`;
  }
  if (q.s === 'eng') return `<div class="boxed txt">${sum ? rich(q.box).replace(/<b class="ab">(\([A-Z]\))<\/b>/g, '<span class="gap">$1</span>') : `<p>${rich(q.box)}</p>`}</div>`;
  return `<div class="bg">${BOGI}<p>${rich(q.box).split(/(?:<br\s*\/?>|\n)+/).map((x) => `<span style="display:block"${''}>${x}</span>`).join('')}</p></div>`;
}
/** 선택지. 지문이나 그림에 번호가 있는 문항은 수능처럼 선택지를 따로 적지 않는다 */
function choices(q) {
  if (q.sa || !q.ch?.length) return '';
  if (q.s === 'eng' && q.fig && q.ch.every((c, i) => c === `Model ${'ABCDE'[i]}`)) return ''; // 표의 줄 앞에 번호가 있다
  const bare = q.ch.every((c, i) => c.trim() === CIRC[i]), named = q.ch.every((c, i) => c.trim().startsWith(CIRC[i]));
  if ((bare && String(q.pas || q.box || q.q).includes('①')) || (named && q.fig)) return '';
  const pair = q.s === 'eng' && q.ch.every((c) => c.includes(' …… '));
  if (pair) return `<div class="ch pair" style="grid-template-columns:1fr 1fr">${'<span class="ab"><span>(A)</span><span>(B)</span></span>'.repeat(2)}${q.ch.map((c, i) => { const [a, b] = c.split(' …… '); return `<span><span class="n">${CIRC[i]}</span><span class="x">${rich(a)}</span><span class="d">······</span><span>${rich(b)}</span></span>`; }).join('')}</div>`;
  return `<div class="ch fit${q.s === 'eng' && q.ch.some((c) => /[가-힣]/.test(c)) ? ' ko' : ''}${/^\([A-D]\) –/.test(q.ch[0]) ? ' two' : q.type === '이유 파악' ? ' one' : ''}">${q.ch.map((c, i) => `<span><i class="n">${CIRC[i]}</i>${rich(named ? c.trim().slice(1).trim() : c)}</span>`).join('')}</div>`;
}
/** 영어 듣기의 표: 줄 앞에 선택지 번호를 두고, 바깥 세로줄이 없다 */
function engTable(h) {
  let i = -1;
  return h.replace('class="dt"', 'class="et"').replace(/<tr>/g, () => `<tr><td class="n">${i++ < 0 ? '' : CIRC[i - 1]}</td>`).replace(/<td>O<\/td>/g, '<td>○</td>').replace(/<td>X<\/td>/g, '<td class="x">×</td>');
}
const WIN = '<svg viewBox="0 0 66 18"><path d="M1 1H19V17H1ZM24 1H42V17H24ZM47 1H65V17H47Z" style="fill:#eee;stroke:#555;stroke-width:1"/><path d="M5 13H13M28 5H38V13H28ZM52 5L60 13M60 5L52 13" style="fill:none;stroke:#333;stroke-width:1.6"/></svg>';
function pasHtml(q) {
  if (/class="flyer"/.test(q.pas)) {
    const [t, ...L] = q.pas.replace(/<\/?div[^>]*>/g, '').split('\n').filter(Boolean);
    return `<div class="boxed fl"><p class="h">${rich(t)}</p>${L.map((x) => { const m = /^• ([^:]{2,24}): ([\s\S]*)$/.exec(x); return m ? `<p class="k"><b>${m[1]}</b>: ${rich(m[2])}</p>` : /^• /.test(x) ? `<p class="d">${rich(x)}</p>` : `<p>${rich(x)}</p>`; }).join('')}</div>`;
  }
  if (q.type === '글의 목적') { const L = q.pas.split('\n').filter(Boolean); return `<div class="mail"><div class="bar">${WIN}</div><div class="let">${L.map((x, i) => `<p${i && i < L.length - 1 ? ' class="s"' : ''}>${rich(x)}</p>`).join('')}</div></div>`; }
  const two = q.s === 'kor' && /^\(나\) ?/m.test(q.pas), src = two ? q.pas.replace(/^(\((?:가|나|다|라)\)) +(?=\S)/gm, '$1\n') : q.pas;
  let h = passage(src, q.s).replace(/<p( class="en")?>([\s\S]*?)<\/p>/g, (m, c, t) => { const p = clean(t).trim(); return /^\((가|나|다|라)\)$|^\[[^\]]{1,8}\]$/.test(p) ? `<p class="lab"><b>${t}</b></p>` : /^―/.test(p) ? `<p class="src">${t}</p>` : `<p${q.s === 'eng' ? hang(t) : ''}>${t}</p>`; });
  if (h.startsWith('<div class="verse">')) h = h.replace(/\n(―[^\n]*)<\/div>$/, '</div><p class="src">$1</p>').replace(/^(\((?:가|나|다|라)\)|\[[^\]\n]{1,8}\])$/gm, '<b>$1</b>');
  return h;
}
/** 문제의 몸(지문을 뺀). 사회·과학은 자료 설명이 앞에, 물음이 뒤에 오는 실제 문제지 순서를 따른다 */
function body(q, n, tag, inGroup, run) {
  const sum = q.s === 'eng' && /class="ab"/.test(String(q.box)), no = `<b class="no">${n}.</b>`, T = tag ? `<p class="tag">난도 ${q.lv} ${LEVELS[q.lv].name}${q.kl ? '(킬러)' : ''} | 유형 ${esc(q.type)} | 단원 ${esc(q.unit)}</p>` : '';
  const heard = inGroup && q.scr, stem = heard ? q.q.replace(/^다음을 듣고, /, '').replace(/것을 고르시오\./, '것은?') : q.q;
  const ask = `${wv(say8(rich(q.s === 'math' ? stem : under(stem))))}${point(q)}`, st = `<div class="st ko">${no}${run ? '' : ask}</div>`, bx = say8(box(q, sum)), fg = figure(q), ch = choices(q);
  if (run) { // 묶음 지시문 아래에서는 번호 뒤에 바로 글이 온다
    const end = point(q), tail = (h) => (end ? h.replace(/<\/p>(?![\s\S]*<\/p>)/, `${end}</p>`) : h), t = tail(pasHtml(q));
    return q.box ? `${T}${st}${bx}<div class="txt">${t}</div>${ch}` : `${T}<div class="txt go">${t.replace(/<p[^>]*>/, `<p class="st">${no}`)}</div>${ch}`;
  }
  if (inGroup || !q.pas) return `${T}${st}${fg}${bx}${blank(q)}${ch}`;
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
/** 물결표는 넓은 모양으로 */
const wv = (h) => h.replace(/([\u24d0-\u24e9㉠-㉯)\]\w])~(?=[\u24d0-\u24e9㉠-㉯([\w])/g, '$1<span class="wv">∼</span>');
/** 듣기 응답 문항의 빈 줄(Man: ______) */
function blank(q) {
  const w = q.type === '긴 대화의 응답' ? (/남자의 응답/.test(q.q) ? 'Man' : 'Woman') : q.type === '상황에 적절한 말' ? (/듣고, ([A-Za-z]+)/.exec(q.q) || [])[1] : '';
  return w ? `<div class="say"><span>${w}:</span><i></i></div>` : '';
}
/** 선택지를 한 줄에 다섯, 셋, 둘, 하나 가운데 들어가는 만큼 놓는다 */
function fitChoices(root) {
  for (const c of root.querySelectorAll('.ch.fit')) {
    const w = c.clientWidth, L = [...c.children]; c.style.display = 'block'; L.forEach((x) => (x.style.display = 'inline-block'));
    const m = Math.max(...L.map((x) => x.getBoundingClientRect().width)) + 8, tall = L.some((x) => x.getBoundingClientRect().height > 44), k = (c.matches('.one') ? [1] : c.matches('.two') ? [2, 1] : [5, 3, 2, 1]).find((n) => m * n + (n - 1) * 6 <= w + 8) || 1;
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

const PARA = '.st,.ask,.ch:not(.fit)>span,.bg li,.cond li,.bg p>span,.boxed p,.pas p,.lead p,.ex p';
/** 낱말째 줄을 바꾸면 사이가 벌어지는 줄이 생긴다. 실제 시험지처럼 그런 줄은 다음 낱말의 앞부분을 끌어 올린다(고려|해야, 인정|하고) */
function even(root) {
  const R = document.createRange(), at = (n, i, j) => { R.setStart(n, i); R.setEnd(n, j); return R.getBoundingClientRect(); }; let hit = false;
  for (const e of root.querySelectorAll(PARA)) {
    if (e.getBoundingClientRect().height < 60 || !/[가-힣]{4}/.test(e.textContent)) continue;
    const c = getComputedStyle(e), z = parseFloat(c.fontSize), norm = z * .3 + (parseFloat(c.letterSpacing) || 0) + (parseFloat(c.wordSpacing) || 0);
    for (let from = 1, go = true; go;) {
      go = false; const W = [], w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode());) if (!n.parentElement.closest('.katex,svg,table')) for (const m of n.data.matchAll(/\S+/g)) W.push({ n, i: m.index, s: m[0] });
      const y = (x) => (x.y ??= at(x.n, x.i, x.i + 1).top);
      for (let i = from; i < W.length; i++) {
        const b = W[i]; if (!b.i || !/\s/.test(b.n.data[b.i - 1]) || !/^[가-힣]{2,}/.test(b.s) || y(b) < y(W[i - 1]) + 12) continue;
        let sum = 0, k = 0; for (let j = i - 1; j >= 0 && Math.abs(y(W[j]) - y(W[i - 1])) < 12; j--) { const x = W[j]; if (x.i && /\s/.test(x.n.data[x.i - 1])) { const g = at(x.n, x.i - 1, x.i).width; if (g > 1) { sum += g; k++; } } }
        if (k < 2 || sum / k < norm * 1.5) continue;
        const room = sum - norm * .85 * (k + 1), T = /^[가-힣]+/.exec(b.s)[0]; let best = 0, any = 0;
        for (let q = 2; q <= T.length - 2 && at(b.n, b.i, b.i + q).width <= room; q++) { any = q; if (/^(?:[하해한할했함되된될됐됨이인일습시으에를을은는]|부터|까지|처럼|보다|에게|라고|들)/.test(T.slice(q))) best = q; }
        const q = best || (sum / k > norm * 2 ? any : 0); if (!q) continue;
        b.n.splitText(b.i + q).before(document.createElement('wbr')); hit = go = true; from = i + 2; break;
      }
    }
  }
  return hit;
}
/** 수학 배점이 혼자 다음 줄로 넘어가면 오른쪽 끝에 붙인다 */
function alone(root) { for (const p of root.querySelectorAll('.pt')) if (p.getBoundingClientRect().left - p.parentElement.getBoundingClientRect().left < 26 && p.previousSibling) p.classList.add('r'); }

// ── 쪽 머리와 바닥 ───────────────────────────────
const tx = (x, y, z, f, s, a = 'start', ls = 0, ws = 0) => `<text x="${x}" y="${y}" style="font:${z}px ${f},pm;fill:#000;text-anchor:${a};letter-spacing:${ls}px;word-spacing:${ws}em">${esc(s)}</text>`;
const li = (a, b, c, d, w = 1.14) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" style="stroke:#000;stroke-width:${w}"/>`;
const bx4 = (x, y, w, h, r = 0, k = 0.8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" style="fill:none;stroke:#000;stroke-width:${k}"/>`;
const AREA = { kor: '국어 영역', math: '수학 영역', eng: '영어 영역', soc: '사회탐구 영역', sci: '과학탐구 영역', mix: '' }, SUB = { soc: '(통합사회)', sci: '(통합과학)' };
/** 첫 쪽 첫 줄이 시작하는 높이(px). 탐구는 성명·수험번호 줄이 있어 더 아래다 */
const topOf = (s, p, plain) => (p || plain ? 158.2 - 84 : s === 'soc' || s === 'sci' ? 257 - 84 : 228.4 - 84) * 2;
const area = (s, x, y, z, k, more = '') => `<text x="${x}" y="${y}" style="font:${z}px pt;fill:#000;text-anchor:middle;letter-spacing:-.4px">${AREA[s]}${SUB[s] ? `<tspan style="font:${k}px pm">${SUB[s]}</tspan>` : ''}${more ? `${AREA[s] && ' '}${more}` : ''}</text>`;
const OWN = '<text x="769" y="1114" style="font:9.2px pg;fill:#2f36d6;text-anchor:end;letter-spacing:.85px;word-spacing:.3em">이 문제지에 관한 저작권은 수능자판기에 있습니다.</text>';
/** 교시 알약, 홀수형 상자, 성명·수험 번호 칸. k는 크기 */
const at = (x, y, k, g) => `<g transform="translate(${x} ${y}) scale(${k})">${g}</g>`;
const pill = (s, x, y, k) => at(x, y, k, bx4(0, 0, 90.7, 31.2, 15.6) + tx(45, 22.2, 18, 'pb', `제 ${PERIOD[s][0]} 교시`, 'middle', -.5));
const odd = (x, y, k = 1) => at(x, y, k, bx4(0, 0, 80.7, 44, 4) + tx(40.3, 32, 27.5, 'px', '홀수형', 'middle', -.4));
function who(x, y, k = 1) {
  let g = bx4(0, 0, 194.5, 26.5, 0, .7) + li(40.5, 0, 40.5, 26.5, .7) + tx(20.5, 19, 17, 'pd', '성명', 'middle') + bx4(210, 0, 270, 26.5, 0, .7) + li(285.5, 0, 285.5, 26.5, .7) + tx(247.8, 19, 17, 'pd', '수험 번호', 'middle') + li(372, 13.3, 384, 13.3, .7);
  for (const v of [307, 328.5, 350, 415, 436.5, 458]) g += `<line x1="${v}" y1="0" x2="${v}" y2="26.5" style="stroke:#000;stroke-width:.5;stroke-dasharray:2.5 2"/>`;
  return at(x, y, k, g + li(367, 0, 367, 26.5, .7) + li(389, 0, 389, 26.5, .7));
}
/** 표지. 안내 글은 실제 문제지 표지처럼 과목의 배점과 문형에 맞춘다 */
function cover(S) {
  const s = S.s, sci = s === 'soc' || s === 'sci', pts = [...new Set(S.list.map((x) => x.q.pt))].sort((a, b) => a - b), or = pts.length > 1 ? `${pts.slice(0, -1).join('점, ')}점 또는 ${pts[pts.length - 1]}점` : `${pts[0]}점`;
  const L = ['문제지의 해당란에 성명과 수험 번호를 정확히 쓰시오.', `답안지의 필적 확인란에 다음의 문구를 정자로 기재하시오.<b class="ph">${PHRASE}</b>`,
    `답안지의 해당란에 성명과 수험 번호를 쓰고, 또 수험 번호${sci ? '와 답' : ', 문형(홀수/짝수), 답'}을 정확히 표시하시오.`,
    ...(s === 'math' && S.list.some((x) => x.q.sa) ? ['단답형 답의 숫자에 ‘0’이 포함되면 그 ‘0’도 답란에 반드시 표시하시오.'] : []),
    `문항에 따라 배점이 다릅니다. ${(s === 'kor' || s === 'eng') && pts.length === 2 ? `${pts[1]}점 문항에는 점수가 표시되어 있습니다. 점수 표시가 없는 문항은 모두 ${pts[0]}점입니다.` : `배점은 ${or}입니다.`}`,
    ...(s === 'math' ? ['계산은 문제지의 여백을 활용하시오.'] : [])];
  const g = tx(421, 178, 27, 'pd', `${TITLE} ${S.name} 문제지`, 'middle', .2, .16) + pill(s, 88.4, 226, 1.25) + (sci ? `<text x="421" y="${sci ? 330 : 280}" style="font:62px pt;fill:#000;text-anchor:middle;letter-spacing:-.6px">${AREA[s]}<tspan style="font:40px pd">${SUB[s]}</tspan></text>` : tx(421, 330, 70, 'pt', AREA[s], 'middle', -.6) + odd(653, 222, 1.25)) + li(87.9, 372, 754.1, 372, 1.4) + who(181 - 60, 398, 1.25) + li(87.9, 960, 754.1, 960, 1.4) + tx(421, 1000, 21, 'ph', '※ 시험이 시작되기 전까지 표지를 넘기지 마시오.', 'middle', 0, .1) + tx(421, 1066, 31, 'pt', '수능자판기', 'middle', .5) + OWN;
  return `<svg viewBox="0 0 ${W / 2} ${H / 2}"><g transform="translate(-49.500 -84)">${g}</g></svg><ul class="cv">${L.map((x) => `<li>◦ ${x}</li>`).join('')}</ul>`;
}
function frame(s, p, n, name, plain) {
  let g = ''; const right = p % 2 === 0, sci = s === 'soc' || s === 'sci';
  if (!p && !plain) {
    g += tx(421, 135, 21.5, 'pd', `${TITLE} ${name} 문제지`, 'middle', .2, .16) + tx(754, 138, 36, 'pb', p + 1, 'end') + pill(s, 88.4, 158.5, 1);
    if (sci) {
      g += `<text x="421" y="191" style="font:42px pt;fill:#000;text-anchor:middle;letter-spacing:-.4px">${AREA[s]}<tspan style="font:29px pd">${SUB[s]}</tspan></text>` + who(181, 211) + `<rect x="768" y="92" width="26" height="112" style="fill:#a9a9a9;stroke:none"/><rect x="768" y="92" width="26" height="6" style="fill:#dcdcdc;stroke:none"/>` + [...SUB[s].slice(1, -1)].map((c, i) => tx(781, 122 + i * 19, 16, 'ph', c, 'middle')).join('');
    } else g += tx(421, 189, 43, 'pt', AREA[s], 'middle', -.4) + odd(673.3, 165.5);
  } else {
    const y = 136, X = right ? 754 : 88;
    g += plain ? area(s, 421, y, 26, 21, plain) : tx(421, y, 30, 'pt', AREA[s], 'middle', -.4);
    g += tx(X, y, 36, 'pb', p + 1, right ? 'end' : 'start');
    if (sci && !plain) g += tx(right ? X - 12 - 13 * String(p + 1).length - 6 : X + 12 + 13 * String(p + 1).length + 6, y - 1.5, 20, 'pd', SUB[s], right ? 'end' : 'start');
    if (!plain && !sci) { const x = right ? 88.4 : 693.4; g += bx4(x, 108.6, 60.6, 31, 3) + tx(x + 30.3, 131.5, 20.5, 'px', '홀수형', 'middle', -.3); }
    if (plain) { const x = right ? 88 : 754; g += tx(x, 133, 12.5, 'pg', name, right ? 'start' : 'end'); }
  }
  const y = topOf(s, p, plain) / 2 + 84 - (p || plain ? 10.8 : 10.1);
  g += li(87.9, y, 754.1, y) + li(421, y, 421, 1067.3) + bx4(395.3, 1081, 51.4, 22.6, 0, .7) + li(395.3, 1103.6, 446.7, 1081, .5) + tx(400, 1092.500, 12, 'pb', p + 1) + tx(442, 1101.5, 12, 'pb', n, 'end');
  g += OWN;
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
  constructor(host, s, plain, tight = 0) { Object.assign(this, { host, s, plain, cls: `pg ${s}${tight ? ` t${tight}` : ''}`, pages: [], cols: [], y: 0 }); this.meas = el(this.cls); this.meas.style.height = 'auto'; this.box = el('meas'); this.meas.append(this.box); host.append(this.meas); this.next(); }
  measure(e, tidy = true) { this.box.append(e); if (tidy) { fitChoices(e); fitCells(e); if (this.s !== 'eng' || !e.matches('.pas')) { tighten(e); if (even(e)) tighten(e); } alone(e); } return e.getBoundingClientRect().height; }
  next() {
    const i = this.cols.length, p = i >> 1, top = topOf(this.s, p, this.plain);
    if (i % 2 === 0) { const pg = el(this.cls); this.pages.push(pg); this.host.append(pg); }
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
const span = (a, b) => (a === b ? `[${a}]` : `[${a}<span class="wv">∼</span>${b}]`);
const wait = async (i) => { if (i % 4 === 3) await tick(); };

/** 문제지 한 과목 */
/** 영어 45문항은 실제처럼 8쪽에 맞춘다. 넘치면 문제 사이와 줄 사이를 조금씩 줄여 다시 싣는다 */
async function questions(host, S, opt, say) {
  if (S.s !== 'eng' || S.list.length !== 45) return lay(host, S, opt, say, 0);
  let P; for (let k = 0; k < 4; k++) { P?.forEach((p) => p.remove()); P = await lay(host, S, opt, k ? null : say, k); if (P.length <= 8) return P; }
  P.forEach((p) => p.remove()); return lay(host, S, opt, null, 0);
}
async function lay(host, S, opt, say, tight) {
  const F = new Flow(host, S.s, '', tight), L = S.list, s = S.s, GAP = [46, 34, 28, 24][tight];
  const q1 = (x, group, run) => { const e = el('q', body(x.q, x.n, opt.tag, group, run)); return [e, F.measure(e)]; };
  if (s === 'math') {
    let kind = null;
    for (let i = 0; i < L.length;) {
      const x = L[i], [e, h] = q1(x); let y0 = 0;
      if (F.y) F.next();
      if (S.mock && kind !== x.q.sa) { kind = x.q.sa; const k = el('kind', kind ? '단답형' : '5지선다형'), kh = F.measure(k); F.put(k, kh, 0); y0 = kh + 34; }
      F.y = y0; F.col.e.append(e); F.col.it.push({ e, y: y0 }); F.y = y0 + h; i++;
      // 2·3점은 한 단에 두 문제, 4점은 풀이 자리를 넉넉히 두고 한 문제
      const z = L[i], mid = (F.col.h + y0) / 2;
      if (z && x.q.pt < 4 && z.q.pt < 4 && (!S.mock || z.q.sa === kind) && F.y < mid - 60) { const [b, bh] = q1(z); if (mid + bh <= F.col.h) { F.col.e.append(b); F.col.it.push({ e: b, y: mid }); F.y = mid + bh; i++; } else b.remove(); }
      await wait(i); say?.();
    }
  } else {
    const isL = (x) => s === 'eng' && x.q.scr, lis = L.filter(isL);
    if (lis.length) { // 두 문제에 답하는 듣기만 두 번 들려준다
      const two = lis.filter((x) => x.q.grp && lis.filter((y) => y.q.grp === x.q.grp).length > 1), one = lis.filter((x) => !two.includes(x)), r = (L) => (L.length > 1 ? `${L[0].n}번부터 ${L[L.length - 1].n}번까지는` : `${L[0].n}번은`);
      const e = el('intro', `<p>${r(lis)} 듣고 답하는 문제입니다. ${one.length && two.length ? `${r(one)} 한 번만 들려주고, ${r(two)} 두 번` : one.length ? '한 번만' : '두 번'} 들려줍니다. 방송을 잘 듣고 답을 하시기 바랍니다.</p>`); F.put(e, F.measure(e));
    }
    for (let i = 0; i < L.length;) {
      const x = L[i]; let j = i + 1;
      if (x.q.grp) while (j < L.length && L[j].q.grp === x.q.grp) j++;
      const run = s === 'eng' && !x.q.grp && RUN[x.q.type]; if (run) while (j < L.length && !L[j].q.grp && L[j].q.type === x.q.type) j++;
      const G = L.slice(i, j), group = x.q.grp && (G.length > 1 || s === 'kor') && (x.q.pas || x.q.scr), many = run && G.length > 1;
      if (group) {
        const e = el('kh', `${span(G[0].n, G[G.length - 1].n)} 다음${x.q.scr ? '을 듣고' : ' 글을 읽고'}${s === 'eng' ? ',' : ''} 물음에 답하시오.`), h = F.measure(e);
        if (F.y && F.room < GAP + h + 200) F.next();
        F.put(e, h, GAP, true);
        const T = s === 'eng' && /^\(A\) /.test(x.q.pas || '') ? x.q.pas.split(/\n(?=\([B-D]\) )/) : null; // 이야기는 (A)~(D)를 상자 하나씩에
        if (T) for (const t of T) { const a = el('abc', t.slice(0, 3)), ah = F.measure(a); if (F.y && F.room < ah + 170) F.next(); F.put(a, ah, t === T[0] ? 0 : 12); F.pour('pas', pasHtml({ ...x.q, pas: t.slice(4) }), 0, 26, false); }
        else if (x.q.pas) F.pour('pas', pasHtml(x.q), 0, 26, false);
      }
      for (const y of G) {
        const [e, h] = q1(y, group, many), g = (group && y === x) || (many && y === x) ? (many ? 4 : 24) : GAP;
        if (many && y === x) { const k = el('kh', `${span(x.n, G[G.length - 1].n)} ${run}`), kh = F.measure(k); if (F.y && F.room < GAP + kh + g + h) F.next(); F.put(k, kh, GAP, true); }
        if (F.y && F.room < g + h) F.next(); F.put(e, h, g, !(many && y === x));
      }
      i = j;
      if (lis.length && G.includes(lis[lis.length - 1]) && i < L.length) { const e = el('intro', `<p>이제 듣기 문제가 끝났습니다. ${L[i].n}번부터는 문제지의 지시에 따라 답을 하시기 바랍니다.</p>`), h = F.measure(e); if (F.room < GAP + h) F.next(); F.put(e, h, GAP, true); }
      await wait(i); say?.();
    }
  }
  if (S.last) { const e = el('done', '<p>* 확인 사항</p><p>○ 답안지의 해당란에 필요한 내용을 정확히 기입(표기)했는지 확인하시오.</p>'), h = F.measure(e); if (F.room > h + 80) { F.col.e.append(e); F.col.it.push({ e, y: F.col.h - h, pin: 1 }); F.y = F.col.h; } else e.remove(); }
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
  const list = (await Promise.all(set.items.map(async ([s, id], k) => { const m = await meta(s, set.g), i = m.at.get(id); if (i == null) return null; const [q, a] = await Promise.all([question(s, set.g, i), answer(s, set.g, i)]); if (set.pts) q.pt = set.pts[k]; return { q: prep(q), a, n: k + 1 }; }))).filter(Boolean);
  const box = el(''), host = document.createElement('div'), root = host.attachShadow({ mode: 'open' });
  box.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;contain:strict'; box.setAttribute('aria-hidden', 'true'); box.append(host); document.body.append(box);
  try {
    await Promise.all(['vendor/katex/katex.min.css', 'css/print.css'].map((u) => new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = u; l.onload = () => { try { const t = document.createElement('style'); t.textContent = [...l.sheet.cssRules].filter((r) => r.type !== 5).map((r) => r.cssText).join('\n'); l.replaceWith(t); } catch { /* 읽지 못하면 그대로 둔다 */ } ok(); }; l.onerror = () => no(new Error(u)); root.append(l); })));
    const wrap = el('wrap'); root.append(wrap);
    const secs = []; for (const x of list) { let S = secs.find((y) => y.s === x.q.s); if (!S) secs.push(S = { s: x.q.s, name: set.name, mock: set.k === 'm' && !set.short, list: [] }); S.list.push(x); }
    if (secs.length) secs[secs.length - 1].last = true;
    const total = list.length * 2 + 1; let done = 0; const step = (t) => () => { done++; say(0.15 + 0.35 * (done / total), t); };
    const parts = [{ id: 'cover', name: '표지', pages: [] }, { id: 'paper', name: '문제지', pages: [] }, { id: 'omr', name: 'OMR 답안지', pages: [] }, { id: 'key', name: '정답표', pages: [] }, { id: 'exp', name: secs.some((S) => S.list.some((x) => x.q.scr)) ? '해설과 듣기 대본' : '해설', pages: [] }];
    const [CV, PA, OM, KE, EX] = parts, mock = set.k === 'm', first = (L) => { if (L[0]) L[0].dataset.head = 1; return L; };
    for (const S of secs) {
      if (mock) { const p = el('pg cover', cover(S)); wrap.append(p); CV.pages.push(...first([p])); }
      PA.pages.push(...first(await questions(wrap, S, { tag }, step('문제지를 짜는 중입니다.'))));
      for (const g of omr(S.s, S.name, S.list.map((x) => [x.n, x.q.sa]), mock)) for (const [i, h] of [g, omrBack()].entries()) { const p = el('pg omr', h); wrap.append(p); if (!i) p.dataset.head = 1; OM.pages.push(p); }
    }
    KE.pages.push(...first(await key(wrap, secs))); EX.pages.push(...first(await explain(wrap, secs, step('해설을 짜는 중입니다.'))));
    // 화면에 짠 쪽을 PDF 명령으로 옮긴다
    const pdf = new Pdf(`수능자판기 ${set.title}`), probe = prober(wrap), all = parts.flatMap((p) => p.pages.map((e) => [p, e]));
    const fontOf = (n, b, i) => (n.startsWith('KaTeX') ? F.get(`${n}${i ? 2 : b ? 1 : 0}`) || F.get(`${n}0`) || F.get(`${n}2`) : F.get(n));
    for (let i = 0; i < all.length; i++) { const [p, e] = all[i], o = p.id === 'omr'; const pg = pdf.page(100, 100, 1); pg.part = p.id; pg.omr = o; pg.head = !!e.dataset.head; draw(pdf, pg, e, fontOf, probe); if (i % 2) { say(0.5 + 0.48 * (i / all.length), `PDF로 옮기는 중입니다. ${i + 1} / ${all.length}쪽`); await tick(); } }
    /** two: 양면으로 뽑을 때 표지·문제지·답안지가 저마다 앞면에서 시작하도록 빈 쪽을 끼운다 */
    const file = async (size = 'a4', use = ['cover', 'paper', 'omr', 'key'], two = false) => {
      const [, w, h] = PAPERS[size], P = pdf.pages, out = [];
      for (const p of P) { const k = p.omr ? 841.89 / OMR.w : Math.min(w / W, h / H); p.w = p.omr ? 841.89 : w; p.h = p.omr ? 595.28 : h; const dx = p.omr ? 0 : (w - W * k) / 2, dy = p.omr ? 0 : (h - H * k) / 2; p.op[0] = `${k.toFixed(6)} 0 0 ${(-k).toFixed(6)} ${dx.toFixed(2)} ${(p.h - dy).toFixed(2)} cm`; }
      for (const p of P) if (use.includes(p.part)) { if (two && p.head && out.length % 2) out.push({ w: out.at(-1).w, h: out.at(-1).h, op: ['q Q'], fs: new Set() }); out.push(p); }
      pdf.pages = out; const b = await pdf.bytes(); pdf.pages = P; return new Blob([b], { type: 'application/pdf' });
    };
    say(1, '다 되었습니다.');
    host.remove();
    return { host, parts, file, miss: [...pdf.miss], count: list.length, eng: list.some((x) => x.q.scr) };
  } finally { box.remove(); }
}
