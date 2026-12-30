// 글·수식·표·그림을 화면 글로 바꾼다. 내용은 모두 이 앱의 출제 엔진이 만든 자체 파일이다.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dec = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
export function tex(t) {
  try { return window.katex.renderToString(dec(t), { throwOnError: false, strict: false }); } catch { return `<i>${esc(t)}</i>`; }
}
export function rich(s) {
  if (s == null) return '';
  const svg = [];
  s = String(s).replace(/<svg[\s\S]*?<\/svg>/g, (m) => `\u0002${svg.push(m) - 1}\u0002`).replace(/\\\$/g, '\u0001').replace(/([〉」’”)])(?=[가-힣])/g, '$1\u2060').replace(/(^|[\s‘])-(?=[가-힣])/g, '$1-\u2060').replace(/\( ([①-⑤]) \)/g, '(\u00a0$1\u00a0)');
  return s.split('$').map((p, i) => (i % 2 ? `<span class="tx">${tex(p)}</span>` : p)).join('').replace(/\u0001/g, '$').replace(/\u0002(\d+)\u0002/g, (_, i) => svg[i]);
}
/** 지문: 줄이 짧으면 시처럼, 길면 문단으로 */
export function passage(s, subject) {
  if (!s) return '';
  s = s.replace(/^\* .*$/gm, (l) => l.replace(/ \* /g, '\n* ')); // 낱말 풀이는 한 줄에 하나씩
  if (/<(p|div)[ >]/.test(s)) return rich(s);
  const L = s.split('\n').filter((x, i, a) => x.trim() || (a[i - 1] || '').trim()), full = L.filter((x) => x.trim()), avg = full.reduce((a, x) => a + x.length, 0) / full.length;
  if (avg < 34 && full.length > 3) return `<div class="verse">${rich(L.map((x) => x.trim()).join('\n'))}</div>`;
  return full.map((x) => `<p${subject === 'eng' ? ' class="en"' : ''}>${rich(x)}</p>`).join('');
}
export const box = (b) => (Array.isArray(b) ? `<ul class="bogi">${b.map((x) => `<li>${rich(x)}</li>`).join('')}</ul>` : `<div class="bogi txt">${rich(b)}</div>`);
export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const dur = (s) => (s >= 60 ? `${Math.floor(s / 60)}분${Math.round(s % 60) ? ` ${Math.round(s % 60)}초` : ''}` : `${Math.round(s)}초`);
export const num = (n) => Number(n).toLocaleString('ko-KR');
export const CIRC = ['①', '②', '③', '④', '⑤'];

const I = {
  today: '<rect x="3.5" y="4.5" width="17" height="16" rx="2.5"/><path d="M3.500 9.500h17M8 2.500v4M16 2.500v4M8.500 14.800l2.500 2.500 4.500-4.800"/>',
  test: '<path d="M5 3.5h14v17H5z"/><path d="M8.5 8.5h7M8.5 12.5h7M8.5 16.5h3.5"/>',
  review: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3v4.5h-4.5"/><path d="M12 8v4.5l3 1.8"/>',
  record: '<path d="M4 20.5h16"/><path d="M7 17v-5M12 17V5M17 17V9"/>',
  rank: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 5.5H4.5c0 3 1.2 4.6 3.7 5M16 5.5h3.5c0 3-1.2 4.6-3.7 5M12 14v3.5M8.5 20.5h7"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>',
  back: '<path d="M11 6 4.5 12 11 18M5 12h15"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  check: '<path d="m5 12.500 4.800 4.800L19.500 7"/>', go: '<path d="m9 5.5 6.5 6.5L9 18.5"/>', lock: '<path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>', sheet: '<path d="M4 4h16v16H4zM4 9h16M9 9v11"/>', flag: '<path d="M6 21V4h11l-2 4 2 4H6"/>', sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
};
/** 분을 '1시간 20분'처럼 */
export const hm = (m) => { const h = Math.floor(m / 60), r = Math.round(m % 60); return h ? `${h}시간${r ? ` ${r}분` : ''}` : `${r}분`; };
export const icon = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
/** 목록에 보여 줄 한 줄 미리보기: 태그를 떼고 수식은 그대로 둔다 */
export const plain1 = (s) => { const t = String(s).replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 110); return (t.match(/(?<!\\)\$/g) || []).length % 2 ? t.slice(0, t.lastIndexOf('$')) : t; };
