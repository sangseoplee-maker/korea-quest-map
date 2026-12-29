// OMR 답안지. 자리와 크기는 공개된 답안지 견본(A4 가로)을 재어 맞췄다. 기관 이름과 표시는 쓰지 않는다.
// 단위: 1pt의 절반(가로 1684 × 세로 1191)
export const OMR = { w: 1684, h: 1191 };
const INK = { kor: ['#1fb28a', '#e8f5ee'], math: ['#e6008c', '#fbe6f1'], eng: ['#009fe3', '#def1fc'], soc: ['#0b4a92', '#dbdff0'], sci: ['#0b4a92', '#dbdff0'] };
const PEN = '#e5007f', PITCH = 46.66;
/** 교시와 영역 이름 */
export const PERIOD = { kor: [1, '국어영역'], math: [2, '수학영역'], eng: [3, '영어영역'], soc: [4, '탐구영역', '통합사회'], sci: [4, '탐구영역', '통합과학'] };
/** 필적 확인란에 옮겨 적는 글(직접 지은 것) */
export const PHRASE = '오늘 푼 한 문제가 내일의 나를 만든다';

const t = (x, y, z, s, o = {}) => `<text x="${x}" y="${y}" style="font:${z}px ${o.f || 'pg'},pm;fill:${o.c};text-anchor:${o.a || 'start'}${o.ls ? `;letter-spacing:${o.ls}px` : ''}"${o.w ? ` textLength="${o.w}"` : ''}>${s}</text>`;
const ln = (a, b, c, d, col, w = 1.2, da = '') => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" style="stroke:${col};stroke-width:${w}${da ? `;stroke-dasharray:${da}` : ''}"/>`;
const rc = (x, y, w, h, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r || 0}" style="fill:${o.fill || 'none'};stroke:${o.c || 'none'};stroke-width:${o.w || 2.2}"/>`;
/** 위쪽 두 모서리만 둥근 칠 */
const cap = (x, y, w, h, r, fill) => `<path d="M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z" style="fill:${fill};stroke:none"/>`;
const left = (x, y, w, h, r, fill) => `<path d="M${x + w} ${y}V${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z" style="fill:${fill};stroke:none"/>`;
/** 칠하는 동그라미 */
const bub = (x, y, n = '') => `<rect x="${x - 6}" y="${y - 9.5}" width="12" height="19" rx="6" style="fill:none;stroke:${PEN};stroke-width:1.1"/>${n === '' ? '' : t(x, y + 4.6, 13, n, { c: PEN, a: 'middle' })}`;

/** 왼쪽: 제목, 결시자 확인, 필적 확인란, 성명, 수험번호, 문형, 감독관 확인 */
function side(s, name) {
  const [c, bg] = INK[s], [no, area, sub] = PERIOD[s], T = (x, y, z, w, o) => t(x, y, z, w, { c, ...o }), B = { f: 'ph' }, D = { f: 'pd' }, L = (...a) => ln(...a, c);
  let h = T(154, 94, 25.5, `2028학년도 수능자판기 ${name} 답안지`, { ...D, w: 395 });
  h += `<circle cx="183" cy="143.500" r="27" style="fill:none;stroke:${c};stroke-width:2.6"/>${T(183, 160, 47, no, { f: 'ph', a: 'middle' })}${T(222, 161, 26, '교시', D)}${T(278, 165, 44, area, { f: 'ph', ls: 12 })}`;
  if (sub) h += T(500, 161, 21, sub, D);
  // 결시자 확인
  h += cap(155, 194, 366, 32, 8, bg) + rc(155, 194, 366, 83.5, { c, r: 8 }) + L(155, 226, 521, 226) + L(435, 226, 435, 277.5) + T(168, 218, 24, '결시자 확인', { f: 'ph', w: 142 }) + T(328, 217, 16.5, '(수험생은 표기하지 말 것.)', { ...D, w: 180 }) + T(167, 246, 19.5, '검은색 컴퓨터용 사인펜을 사용하여', { ...D, w: 257 }) + T(168, 269, 19.5, '수험번호란과 옆란을 표기', { ...D, w: 203 }) + bub(478, 250);
  // 필적 확인란
  h += T(158, 295, 16.5, '※ 아래 ‘필적 확인란’에 다음 글을 정자로 옮겨 적으시오.', { ...D, w: 360 }) + T(173, 312.5, 16, `“${PHRASE}”`, { ...B, w: 262 });
  h += left(155, 319.5, 70.5, 79, 8, bg) + rc(155, 319.5, 366, 79, { c, r: 8 }) + L(225.5, 319.5, 225.5, 398.5) + ln(226, 358.5, 521, 358.5, c, 1.1, '6 3') + T(160, 351, 23, '필', B) + T(200, 351, 23, '적', B) + T(159, 382, 22.5, '확인란', B);
  // 성명, 수험번호
  h += cap(155, 406.5, 70.5, 48, 8, bg) + rc(155, 454.500, 254, 30, { fill: bg }) + rc(155, 406.5, 254, 587, { c, r: 8 }) + L(225.5, 406.5, 225.5, 454.5) + L(155, 454.5, 409, 454.5) + L(155, 484.5, 409, 484.5) + T(163, 439, 24, '성 명', B) + T(200, 477, 21.5, '수 험 번 호', { f: 'ph', ls: 9 });
  const X = (k) => 155 + 28.2 * k, OK = ['123456789', '0123456789', '01234567', '0123456789', '', '0123456789', '0123456789', '012', '0123456789'];
  h += L(155, 535.5, 409, 535.5);
  for (let k = 1; k < 9; k++) { const solid = k === 4 || k === 5 || k === 2 || k === 7; h += ln(X(k), 489, X(k), 531, c, 1, solid ? '' : '5 3') + ln(X(k), 536, X(k), 993, c, 1, solid ? '' : '5 3'); }
  h += rc(155, 489, 254, 42, { c: PEN, w: 1.8 }) + L(274, 510, 290, 510) + L(274, 762, 290, 762);
  OK.forEach((d, k) => { for (const n of d) h += bub(X(k) + 14.1, 553.5 + PITCH * n, n); });
  // 문형
  if (s === 'soc' || s === 'sci') h += rc(435, 482.5, 86, 118, { c, r: 8, fill: bg }) + ['※ 탐구', '영역은', '문형 구분', '없음'].map((x, i) => T(i ? 446 : 442, 511 + i * 24.5, 17, x)).join('');
  else h += cap(435, 482.5, 86, 53, 8, bg) + rc(435, 482.5, 86, 206, { c, r: 8 }) + L(435, 535.5, 521, 535.5) + T(451, 518, 24, '문 형', B) + T(444, 583, 17.5, '홀수형', B) + bub(506, 577) + T(444, 653, 17.5, '짝수형', B) + bub(506, 647) + rc(435, 718, 86, 118, { c, r: 8, fill: bg }) + ['※ 문제지', '문형을', '확인 후', '표기'].map((x, i) => T(i ? 459 : 441, 743 + i * 25, 17.5, x)).join('');
  // 감독관 확인
  h += left(155, 1006, 70.5, 109, 8, bg) + rc(155, 1006, 366, 109, { c, r: 8 }) + L(225.5, 1006, 225.5, 1115) + L(309.5, 1006, 309.5, 1115) + T(161, 1035, 21.5, '감독관', B) + T(161, 1066, 21.5, '확', B) + T(198, 1066, 21.5, '인', B) + T(190.5, 1089, 11.5, '(수험생은 표기', { ...D, a: 'middle' }) + T(190.5, 1104, 11.5, '하지 말 것.)', { ...D, a: 'middle' });
  h += [['서 명', 1047], ['또는', 1066], ['날 인', 1086]].map(([x, y]) => T(267.5, y, 16.5, x, { a: 'middle' })).join('') + `<path d="M240 1044Q233 1062 240 1080M295 1044Q302 1062 295 1080" style="fill:none;stroke:${c};stroke-width:1.1"/>`;
  h += ['본인 여부, 수험번호 및', '문형의 표기가 정확한지', '확인, 옆란에 서명 또는', '날인'].map((x, i) => T(319, 1030 + i * 24, 19.5, x, { ...D, w: i < 3 ? 191 : 0 })).join('');
  return h;
}

/** 5지 선다 답란 한 줄기. x·y는 왼쪽 위, first는 첫 문항의 가운데 높이 */
function column(s, x, y, head, nos, o = {}) {
  const [c, bg] = INK[s], w = 198, m = 44, first = y + head + 23.5, bot = first + PITCH * (nos.length - 1) + 23, h = bot - y, T = (a, b, z, v, p) => t(a, b, z, v, { c, ...p });
  let g = left(x, y, m, h, 8, bg) + cap(x, y, w, head, 8, bg) + (o.open ? '' : rc(x, y, w, h, { c, r: 8 })) + ln(x + m, y, x + m, bot, c) + ln(x, y + head, x + w, y + head, c) + T(x + m / 2, y + head / 2 + 7.5, 20, '문번', { f: 'ph', a: 'middle' }) + T(x + 88, y + head / 2 + 7.5, 20, '답', { f: 'ph', a: 'middle' }) + T(x + 156, y + head / 2 + 7.5, 20, '란', { f: 'ph', a: 'middle' });
  nos.forEach((n, i) => {
    const cy = first + PITCH * i, five = n % 5 === 0;
    g += T(x + m / 2, cy + (five ? 8 : 6.5), five ? 22 : 18.5, n, { f: five ? 'ph' : 'pg', a: 'middle' });
    for (let k = 0; k < 5; k++) g += bub(x + 64 + 28 * k, cy, k + 1);
    if (five && i < nos.length - 1) g += ln(x, cy + PITCH / 2, x + w, cy + PITCH / 2, c, 1.4);
  });
  return g;
}
/** 단답형 한 문항: 백·십·일 자리 */
function digits(s, x, y, no) {
  const [c, bg] = INK[s], T = (a, b, z, v, p) => t(a, b, z, v, { c, ...p }), y0 = y + 69;
  let g = cap(x, y, 86, 48, 8, bg) + rc(x, y, 86, 512, { c, r: 8 }) + ln(x, y + 26, x + 86, y + 26, c) + ln(x, y + 48, x + 86, y + 48, c) + T(x + 43, y + 20.5, 20, `${no}번`, { f: 'ph', a: 'middle' });
  ['백', '십', '일'].forEach((v, k) => { const cx = x + 15 + 28 * k; g += T(cx, y + 43, 16, v, { a: 'middle' }); for (let d = k ? 0 : 1; d < 10; d++) g += bub(cx, y0 + PITCH * d, d); });
  return g + ln(x + 29, y + 27, x + 29, y + 511, c, 1, '5 3') + ln(x + 57, y + 27, x + 57, y + 511, c, 1, '5 3');
}
function how(s, x, y) {
  const [c, bg] = INK[s], T = (a, b, z, v, p) => t(a, b, z, v, { c, ...p });
  const L = [['•', '십진법에 따라 반드시'], ['', '자리에 맞추어 표기'], 0, ['•', '정답이 한 자리이면'], ['', '일의 자리에만 표기하거나,'], ['', `십의 자리에 0을 표기하고`], ['', '일의 자리에 표기'], 0, ['※', '예시'], ['•', `정답 100 → 백 1, 십 0, 일 0`], ['•', `정답 98 → 십 9, 일 8`], ['•', `정답 5 → 일 5`], ['', `또는 십 0, 일 5`]];
  let at = y + 76, g = cap(x, y, 346, 48, 8, bg) + rc(x, y, 346, 512, { c, r: 8 }) + ln(x, y + 48, x + 346, y + 48, c) + T(x + 173, y + 33, 23, '※ 단답형 답란 표기방법', { f: 'ph', a: 'middle' });
  for (const v of L) { if (v) { g += T(x + 24, at, 19, v[0]) + T(x + 46, at, 19, v[1]); at += 33; } else at += 14; }
  return g;
}
const marks = (list) => list.map(([x, y]) => `<rect x="${x}" y="${y}" width="10.500" height="20" style="fill:#111;stroke:none"/>`).join('');

/**
 * 답안지를 쪽마다 하나씩 SVG로. rows: [[문항 번호, 단답형인지], …]
 */
export function omr(s, name, rows) {
  const mc = rows.filter((r) => !r[1]).map((r) => r[0]), sa = rows.filter((r) => r[1]).map((r) => r[0]), per = sa.length ? 30 : 60, n = Math.max(1, Math.ceil(mc.length / per), Math.ceil(sa.length / 9)), c = INK[s][0], out = [];
  for (let p = 0; p < n; p++) {
    const M = mc.slice(p * per, (p + 1) * per), S = sa.slice(p * 9, (p + 1) * 9), wide = sa.length > 0, X = wide ? 652 : 664;
    let g = side(s, name), tm = [136, 164, 192, 220, 248, 304, 332, 360, 388, 472, 500].map((x) => [x, 27]);
    g += t(X, 78, 19.5, '※ 답안지 작성(표기)은', { f: 'pd', c: '#111', w: 162 }) + t(X + 167, 78, 18.5, '반드시 검은색 컴퓨터용 사인펜만을 사용', { f: 'ph', c: '#111', w: 278 }) + ln(X + 167, 82.5, X + 445, 82.5, '#111', 1.4) + t(X + 446, 78, 19.5, '하고, 연필 또는 샤프 등의 필기구를 절대 사용하지 마십시오.', { f: 'pd', c: '#111', w: 417 });
    g += t(X, 101, 20, '※ 채점은 앱의 ‘모의고사’에 있는 ‘인쇄한 시험지’에서 합니다. 답을 옮겨 적으면 점수와 해설이 나옵니다.', { f: 'pd', c: '#111', w: 812 });
    if (wide) {
      for (let k = 0; k * 10 < M.length; k++) { g += column(s, 554 + 198 * k, 111, 46, M.slice(k * 10, k * 10 + 10)); tm.push(...[0, 1, 2, 3, 4].map((i) => [554 + 198 * k + 59 + 28 * i, 27])); }
      g += how(s, 1170, 111);
      S.forEach((no, k) => { const x = 554 + 109.4 * k; g += digits(s, x, 648, no); });
    } else for (let k = 0; k * 20 < M.length; k++) { const x = 651 + 309 * k; g += column(s, x, 131, 48, M.slice(k * 20, k * 20 + 20)); tm.push(...[0, 1, 2, 3, 4].map((i) => [x + 59 + 28 * i, 27])); }
    tm.push([1537, 27], [136, 1127], [1537, 1127], [1537, 1081]);
    g += marks(tm) + (wide ? '' : t(1472, 1146, 27, '수능자판기', { f: 'pt', c, a: 'end' })) + (n > 1 ? t(521, 1146, 17, `${p + 1} / ${n}장`, { c, a: 'end' }) : '');
    out.push(`<svg viewBox="0 0 ${OMR.w} ${OMR.h}" width="${OMR.w}" height="${OMR.h}">${g}</svg>`);
  }
  return out;
}
