// PDF 만들기. 화면에 짜 놓은 쪽(DOM)을 글자·선·도형 그대로 PDF로 옮긴다. 그림으로 찍지 않아 확대해도 또렷하고 글자를 찾을 수 있다.
// 바깥 라이브러리 없이 쓰며, 글꼴은 쓴 글자의 모양만 남겨 심는다.

// ── 글꼴(트루타입) ─────────────────────────
export class Font {
  constructor(name, buf) {
    this.name = name; this.buf = buf; this.v = new DataView(buf); this.used = new Map(); this.t = {};
    const v = this.v, n = v.getUint16(4);
    for (let i = 0; i < n; i++) { const p = 12 + i * 16; this.t[String.fromCharCode(...new Uint8Array(buf, p, 4))] = [v.getUint32(p + 8), v.getUint32(p + 12)]; }
    this.upm = v.getUint16(this.t.head[0] + 18); this.long = v.getInt16(this.t.head[0] + 50);
    this.bbox = [36, 38, 40, 42].map((o) => v.getInt16(this.t.head[0] + o));
    this.asc = v.getInt16(this.t.hhea[0] + 4); this.desc = v.getInt16(this.t.hhea[0] + 6); this.nh = v.getUint16(this.t.hhea[0] + 34);
    this.n = v.getUint16(this.t.maxp[0] + 4);
    this.map = this.cmap();
  }
  cmap() {
    const v = this.v, b = this.t.cmap[0], m = new Map(), n = v.getUint16(b + 2);
    for (let i = 0; i < n; i++) {
      const o = b + v.getUint32(b + 4 + i * 8 + 4), f = v.getUint16(o);
      if (f === 4) {
        const s = v.getUint16(o + 6) / 2, E = o + 14, S = E + s * 2 + 2, D = S + s * 2, R = D + s * 2;
        for (let k = 0; k < s; k++) {
          const a = v.getUint16(S + k * 2), z = v.getUint16(E + k * 2), d = v.getUint16(D + k * 2), r = v.getUint16(R + k * 2);
          for (let c = a; c <= z && c < 0xffff; c++) { let g = r ? v.getUint16(R + k * 2 + r + (c - a) * 2) : c; if (g || !r) g = (g + d) & 0xffff; if (g) m.set(c, g); }
        }
      } else if (f === 12) for (let k = 0, q = v.getUint32(o + 12); k < q; k++) { const p = o + 16 + k * 12, a = v.getUint32(p), z = v.getUint32(p + 4), g = v.getUint32(p + 8); for (let c = a; c <= z; c++) m.set(c, g + c - a); }
    }
    return m;
  }
  has(c) { return this.map.has(c); }
  gid(c) { const g = this.map.get(c) || 0; if (!this.used.has(g)) this.used.set(g, c); return g; }
  /** 글자 너비(글자 크기 1에 대해) */
  adv(g) { return this.v.getUint16(this.t.hmtx[0] + Math.min(g, this.nh - 1) * 4) / this.upm; }
  loca(g) { const o = this.t.loca[0]; return this.long ? this.v.getUint32(o + g * 4) : this.v.getUint16(o + g * 2) * 2; }
  /** 쓴 글자만 남긴 글꼴 파일. 번호(gid)는 그대로 둔다 */
  subset() {
    const G = this.t.glyf[0], keep = new Set([0, ...this.used.keys()]);
    for (const g of keep) { // 다른 글자를 겹쳐 만든 글자는 그 조각도 남긴다
      const a = this.loca(g), z = this.loca(g + 1);
      if (z <= a || this.v.getInt16(G + a) >= 0) continue;
      for (let p = G + a + 10, f = 32; f & 32;) { f = this.v.getUint16(p); keep.add(this.v.getUint16(p + 2)); p += 4 + (f & 1 ? 4 : 2) + (f & 8 ? 2 : f & 64 ? 4 : f & 128 ? 8 : 0); }
    }
    const loca = new DataView(new ArrayBuffer((this.n + 1) * 4)), parts = []; let at = 0;
    for (let g = 0; g < this.n; g++) { loca.setUint32(g * 4, at); if (keep.has(g)) { const a = this.loca(g), z = this.loca(g + 1); if (z > a) { parts.push([at, new Uint8Array(this.buf, G + a, z - a)]); at += (z - a + 3) & ~3; } } }
    loca.setUint32(this.n * 4, at);
    const glyf = new Uint8Array(at || 4); for (const [o, b] of parts) glyf.set(b, o);
    const get = (k) => new Uint8Array(this.buf.slice(this.t[k][0], this.t[k][0] + this.t[k][1])), head = get('head');
    new DataView(head.buffer).setInt16(50, 1); new DataView(head.buffer).setUint32(8, 0);
    const T = [['glyf', glyf], ['head', head], ['hhea', get('hhea')], ['hmtx', get('hmtx')], ['loca', new Uint8Array(loca.buffer)], ['maxp', get('maxp')]];
    const size = 12 + T.length * 16 + T.reduce((a, [, b]) => a + ((b.length + 3) & ~3), 0), out = new Uint8Array(size), w = new DataView(out.buffer);
    w.setUint32(0, 0x10000); w.setUint16(4, T.length); w.setUint16(6, 64); w.setUint16(8, 2); w.setUint16(10, T.length * 16 - 64);
    let p = 12 + T.length * 16;
    T.forEach(([k, b], i) => {
      const e = 12 + i * 16, len = (b.length + 3) & ~3; let sum = 0;
      for (let j = 0; j < 4; j++) out[e + j] = k.charCodeAt(j);
      out.set(b, p); for (let j = p; j < p + len; j += 4) sum = (sum + w.getUint32(j)) >>> 0;
      w.setUint32(e + 4, sum); w.setUint32(e + 8, p); w.setUint32(e + 12, b.length); p += len;
    });
    return out;
  }
}

// ── PDF 파일 ──────────────────────────────
const enc = new TextEncoder(), hex4 = (n) => n.toString(16).padStart(4, '0');
const N = (x) => { const s = x.toFixed(2); return s.includes('.') ? s.replace(/\.?0+$/, '') || '0' : s; };
const utf16 = (s) => 'FEFF' + [...Array(s.length).keys()].map((i) => hex4(s.charCodeAt(i))).join('');
async function zip(b) { if (!self.CompressionStream) return null; return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); }

export class Pdf {
  constructor(title) { this.title = title; this.pages = []; this.fonts = new Map(); this.miss = new Set(); }
  /** 쪽 하나를 더한다. w·h는 종이 크기(pt), k는 화면 1px이 몇 pt인지, dx·dy는 종이 위에서 그림이 시작하는 자리(pt) */
  page(w, h, k, dx = 0, dy = 0) { const p = { w, h, k, op: [`${k.toFixed(5)} 0 0 ${(-k).toFixed(5)} ${N(dx)} ${N(h - dy)} cm`], fs: new Set() }; this.pages.push(p); return p; }
  ref(f) { if (!this.fonts.has(f)) this.fonts.set(f, `F${this.fonts.size + 1}`); return this.fonts.get(f); }
  async bytes() {
    const chunks = [], at = []; let len = 0;
    const put = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; chunks.push(b); len += b.length; };
    const obj = (n, body) => { at[n] = len; put(`${n} 0 obj\n${body}\nendobj\n`); };
    const stream = async (n, data, extra = '') => { const raw = typeof data === 'string' ? enc.encode(data) : data, z = await zip(raw), b = z || raw; at[n] = len; put(`${n} 0 obj\n<<${extra}${z ? '/Filter/FlateDecode' : ''}/Length ${b.length}>>\nstream\n`); put(b); put('\nendstream\nendobj\n'); };
    put('%PDF-1.7\n%\u00e2\u00e3\u00cf\u00d3\n');
    const P = this.pages, F = [...this.fonts], p0 = 4, f0 = p0 + P.length * 2, end = f0 + F.length * 5;
    obj(1, '<</Type/Catalog/Pages 2 0 R/Lang(ko-KR)/ViewerPreferences<</DisplayDocTitle true/PrintScaling/None>>>>');
    obj(2, `<</Type/Pages/Count ${P.length}/Kids[${P.map((_, i) => `${p0 + i * 2} 0 R`).join(' ')}]>>`);
    obj(3, `<</Title<${utf16(this.title)}>/Creator<${utf16('수능자판기')}>>>`);
    for (let i = 0; i < P.length; i++) {
      const p = P[i], n = p0 + i * 2;
      obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${N(p.w)} ${N(p.h)}]/Resources<</Font<<${F.map(([f, r], j) => (p.fs.has(f) ? `/${r} ${f0 + j * 5} 0 R` : '')).join('')}>>>>/Contents ${n + 1} 0 R>>`);
      await stream(n + 1, p.op.join('\n'));
    }
    for (let j = 0; j < F.length; j++) {
      const f = F[j][0], n = f0 + j * 5, e = (x) => Math.round((x * 1000) / f.upm), nm = `KQSUBS+${f.name}`, U = [...f.used].filter(([g]) => g).sort((a, b) => a[0] - b[0]);
      obj(n, `<</Type/Font/Subtype/Type0/BaseFont/${nm}/Encoding/Identity-H/DescendantFonts[${n + 1} 0 R]/ToUnicode ${n + 4} 0 R>>`);
      obj(n + 1, `<</Type/Font/Subtype/CIDFontType2/BaseFont/${nm}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${n + 2} 0 R/CIDToGIDMap/Identity/DW 1000/W[${U.map(([g]) => `${g}[${N(f.adv(g) * 1000)}]`).join('')}]>>`);
      obj(n + 2, `<</Type/FontDescriptor/FontName/${nm}/Flags 4/FontBBox[${f.bbox.map(e).join(' ')}]/ItalicAngle 0/Ascent ${e(f.asc)}/Descent ${e(f.desc)}/CapHeight 700/StemV 80/FontFile2 ${n + 3} 0 R>>`);
      const sub = f.subset(); await stream(n + 3, sub, `/Length1 ${sub.length}`);
      let cm = '/CIDInit/ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo<</Registry(Adobe)/Ordering(UCS)/Supplement 0>>def\n/CMapName/Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000><ffff>\nendcodespacerange\n';
      for (let i = 0; i < U.length; i += 100) { const L = U.slice(i, i + 100); cm += `${L.length} beginbfchar\n${L.map(([g, c]) => `<${hex4(g)}><${hex4(c)}>`).join('\n')}\nendbfchar\n`; }
      await stream(n + 4, cm + 'endcmap\nCMapName currentdict/CMap defineresource pop\nend\nend');
    }
    const x = len;
    put(`xref\n0 ${end}\n0000000000 65535 f \n${Array.from({ length: end - 1 }, (_, i) => `${String(at[i + 1]).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${end}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF\n`);
    const out = new Uint8Array(len); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
    return out;
  }
}

// ── 화면을 PDF로 옮기기 ───────────────────────
/** 색 글을 [r,g,b]로. 투명도는 흰 종이 위에서 섞는다. 아주 투명하면 null */
function rgb(s, o = 1) { const m = /^rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const v = m[1].split(/[ ,/]+/).map(Number), a = (v[3] ?? 1) * o; return a < .01 ? null : v.slice(0, 3).map((x) => 1 - (1 - x / 255) * a); }
const col = (c, op) => `${c.map((x) => N(x)).join(' ')} ${op}`;
const K = .5523;
/** 둥근 네모 길 */
function rrect(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); if (r < .1) return `${N(x)} ${N(y)} ${N(w)} ${N(h)} re`;
  const c = r * (1 - K), P = (...a) => a.map(N).join(' ');
  return [`${P(x + r, y)} m`, `${P(x + w - r, y)} l`, `${P(x + w - c, y, x + w, y + c, x + w, y + r)} c`, `${P(x + w, y + h - r)} l`, `${P(x + w, y + h - c, x + w - c, y + h, x + w - r, y + h)} c`, `${P(x + r, y + h)} l`, `${P(x + c, y + h, x, y + h - c, x, y + h - r)} c`, `${P(x, y + r)} l`, `${P(x, y + c, x + c, y, x + r, y)} c h`].join(' ');
}
/** SVG 길 글을 [명령, 점…]의 절대 좌표 목록으로(M L C Z만 남긴다) */
export function pathOf(d) {
  const T = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [], out = [];
  let i = 0, c = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, prev = '';
  // 호의 두 깃발은 붙여 쓰기도 하므로(예: 0 01) 한 글자씩 읽는다
  const num = () => Number(T[i++]), flag = () => { const t = T[i]; if (t.length > 1) { T[i] = t.slice(1); return Number(t[0]); } i++; return Number(t); };
  while (i < T.length) {
    if (/[a-z]/i.test(T[i])) c = T[i++]; else if (c === 'M') c = 'L'; else if (c === 'm') c = 'l';
    const r = c === c.toLowerCase(), C = c.toUpperCase(), X = () => num() + (r ? x : 0), Y = () => num() + (r ? y : 0);
    if (C === 'Z') { out.push(['Z']); x = sx; y = sy; }
    else if (C === 'M' || C === 'L') { const a = X(), b = Y(); x = a; y = b; if (C === 'M') { sx = x; sy = y; } out.push([C, x, y]); }
    else if (C === 'H') { x = X(); out.push(['L', x, y]); } else if (C === 'V') { y = Y(); out.push(['L', x, y]); }
    else if (C === 'C' || C === 'S') { let a, b; if (C === 'C') { a = X(); b = Y(); } else { a = /[CS]/.test(prev) ? 2 * x - px : x; b = /[CS]/.test(prev) ? 2 * y - py : y; } const e = X(), f = Y(), g = X(), h = Y(); out.push(['C', a, b, e, f, g, h]); px = e; py = f; x = g; y = h; }
    else if (C === 'Q' || C === 'T') { let a, b; if (C === 'Q') { a = X(); b = Y(); } else { a = /[QT]/.test(prev) ? 2 * x - px : x; b = /[QT]/.test(prev) ? 2 * y - py : y; } const g = X(), h = Y(); out.push(['C', x + (2 / 3) * (a - x), y + (2 / 3) * (b - y), g + (2 / 3) * (a - g), h + (2 / 3) * (b - h), g, h]); px = a; py = b; x = g; y = h; }
    else if (C === 'A') { const rx = num(), ry = num(), t = num(), la = flag(), sw = flag(), g = X(), h = Y(); out.push(...arc(x, y, rx, ry, t, la, sw, g, h)); x = g; y = h; }
    else break;
    prev = C;
  }
  return out;
}
function arc(x1, y1, rx, ry, deg, la, sw, x2, y2) {
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return [['L', x2, y2]];
  const f = (deg * Math.PI) / 180, co = Math.cos(f), si = Math.sin(f), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, u = co * dx + si * dy, v = -si * dx + co * dy;
  const L = (u * u) / (rx * rx) + (v * v) / (ry * ry); if (L > 1) { rx *= Math.sqrt(L); ry *= Math.sqrt(L); }
  const q = Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * v * v - ry * ry * u * u) / (rx * rx * v * v + ry * ry * u * u))) * (la === sw ? -1 : 1), cx = (q * rx * v) / ry, cy = (-q * ry * u) / rx;
  const X = co * cx - si * cy + (x1 + x2) / 2, Y = si * cx + co * cy + (y1 + y2) / 2, a = Math.atan2((v - cy) / ry, (u - cx) / rx);
  let d = Math.atan2((-v - cy) / ry, (-u - cx) / rx) - a; if (sw && d < 0) d += 2 * Math.PI; if (!sw && d > 0) d -= 2 * Math.PI;
  const n = Math.ceil(Math.abs(d) / (Math.PI / 2) - 1e-6), s = d / n, k = (4 / 3) * Math.tan(s / 4), out = [], at = (p, q) => [X + co * rx * p - si * ry * q, Y + si * rx * p + co * ry * q];
  for (let i = 0; i < n; i++) { const t = a + i * s, w = t + s, c0 = Math.cos(t), s0 = Math.sin(t), c1 = Math.cos(w), s1 = Math.sin(w); out.push(['C', ...at(c0 - k * s0, s0 + k * c0), ...at(c1 + k * s1, s1 - k * c1), ...at(c1, s1)]); }
  return out;
}
const elli = (cx, cy, rx, ry) => { const a = rx * K, b = ry * K; return [['M', cx + rx, cy], ['C', cx + rx, cy + b, cx + a, cy + ry, cx, cy + ry], ['C', cx - a, cy + ry, cx - rx, cy + b, cx - rx, cy], ['C', cx - rx, cy - b, cx - a, cy - ry, cx, cy - ry], ['C', cx + a, cy - ry, cx + rx, cy - b, cx + rx, cy], ['Z']]; };
const box4 = (x, y, w, h) => [['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']];

/**
 * el(쪽 하나)을 page에 그린다. fontOf(이름, 굵기, 기울임)이 Font를 준다.
 * 글자 자리는 브라우저가 잰 낱말 자리를 그대로 쓰므로 화면과 PDF의 줄바꿈이 똑같다.
 */
export function draw(pdf, page, el, fontOf, probe) {
  const O = el.getBoundingClientRect(), op = page.op, R = document.createRange();
  const text = (F, z, x, y, s, tc, color) => { // F: 글자마다 고른 글꼴 목록
    let run = null; const out = [];
    for (const [f, c] of F) { const g = f.gid(c), w = f.adv(g) * z + tc; if (!run || run.f !== f) out.push(run = { f, x, h: '' }); run.h += hex4(g); x += w; }
    for (const r of out) { page.fs.add(r.f); op.push(`BT ${col(color, 'rg')} /${pdf.ref(r.f)} ${N(z)} Tf ${tc ? `${tc.toFixed(3)} Tc ` : '0 Tc '}1 0 0 -1 ${N(r.x)} ${N(y)} Tm <${r.h}> Tj ET`); }
    return s;
  };
  const stacks = new Map();
  const stackOf = (cs) => { const k = `${cs.fontFamily}|${cs.fontWeight}|${cs.fontStyle}`; if (!stacks.has(k)) stacks.set(k, cs.fontFamily.split(',').map((x) => fontOf(x.trim().replace(/["']/g, ''), Number(cs.fontWeight) >= 600, cs.fontStyle !== 'normal')).filter(Boolean)); return stacks.get(k); };
  const pick = (st, ch) => { const c = ch.codePointAt(0), f = st.find((x) => x.has(c)); if (!f) pdf.miss.add(ch); return [f || st[0], c]; };
  const words = (node, cs, ul) => {
    const st = stackOf(cs), z = parseFloat(cs.fontSize), color = rgb(cs.color); if (!st.length || !color) return;
    const t = node.data, up = probe(cs), dec = (x0, x1, y, h) => ul && op.push(`${col(color, 'rg')} ${N(x0)} ${N(y + ul.off)} ${N(x1 - x0)} ${N(ul.th)} re f`) && h;
    const lines = new Map(); // 밑줄은 줄마다 처음부터 끝까지 한 번에 긋는다
    const put = (a, b, r) => {
      const F = [...t.slice(a, b)].filter((c) => !/[\u200b\u2060\ufeff]/.test(c)).map((c) => pick(st, c)); if (!F.length || r.width === 0 || !seen(r)) return;
      const w = F.reduce((s, [f, c]) => s + f.adv(f.gid(c)), 0) * z, x = r.left - O.left, y = r.top - O.top + up;
      text(F, z, x, y, 0, F.length > 0 ? (r.width - w) / F.length : 0, color);
    };
    for (const m of t.matchAll(/[^\s\u00a0]+/g)) {
      const a = m.index, b = a + m[0].length; R.setStart(node, a); R.setEnd(node, b);
      const rs = [...R.getClientRects()].filter((r) => r.width || r.height); if (!rs.some(seen)) continue;
      if (rs.length === 1) { put(a, b, rs[0]); continue; }
      let s = a, box = null; // 낱말이 줄에서 갈렸으면 글자마다 자리를 재어 줄별로 나눈다
      for (let i = a; i < b; i++) { R.setStart(node, i); R.setEnd(node, i + 1); const q = R.getClientRects(), r = q[q.length - 1]; if (!r || (!r.width && box)) continue; if (box && Math.abs(r.top - box.top) > z * .5) { put(s, i, box); s = i; box = null; } box = { left: box ? box.left : r.left, top: box ? box.top : r.top, bottom: r.bottom, width: r.right - (box ? box.left : r.left) }; }
      if (box) put(s, b, box);
    }
    if (ul) { R.selectNodeContents(node); for (const r of R.getClientRects()) { if (!r.width || !seen(r)) continue; const k = Math.round(r.top), L = lines.get(k); if (L) { L[0] = Math.min(L[0], r.left); L[1] = Math.max(L[1], r.right); } else lines.set(k, [r.left, r.right, r.top]); } for (const [a, b, y] of lines.values()) dec(a - O.left, b - O.left, y - O.top + up, 1); }
  };
  const shape = (P, M, cs) => {
    const q = (x, y) => `${N(M.a * x + M.c * y + M.e - O.left)} ${N(M.b * x + M.d * y + M.f - O.top)}`, o = Number(cs.opacity), f = cs.fill === 'none' ? null : rgb(cs.fill, o * Number(cs.fillOpacity)), s = cs.stroke === 'none' ? null : rgb(cs.stroke, o * Number(cs.strokeOpacity)), k = Math.sqrt(Math.abs(M.a * M.d - M.b * M.c)), w = parseFloat(cs.strokeWidth) * k;
    if (!f && !(s && w)) return;
    const L = P.map(([c, ...v]) => (c === 'Z' ? 'h' : `${v.reduce((a, _, i) => (i % 2 ? a : [...a, q(v[i], v[i + 1])]), []).join(' ')} ${c === 'M' ? 'm' : c === 'L' ? 'l' : 'c'}`)).join(' ');
    const da = cs.strokeDasharray === 'none' ? '' : cs.strokeDasharray.split(/[ ,]+/).map((x) => N(parseFloat(x) * k)).join(' '), cap = { round: 1, square: 2 }[cs.strokeLinecap] || 0;
    op.push(`${f ? col(f, 'rg') + ' ' : ''}${s && w ? `${col(s, 'RG')} ${N(w)} w ${cap} J ${cs.strokeLinejoin === 'round' ? 1 : 0} j [${da}] 0 d ` : ''}${L} ${f && s && w ? 'B' : f ? (cs.fillRule === 'evenodd' ? 'f*' : 'f') : 'S'}`);
  };
  const svg = (root) => {
    for (const e of root.querySelectorAll('path,line,rect,circle,ellipse,polyline,polygon,text')) {
      const cs = getComputedStyle(e), n = e.localName, g = (k) => Number(e.getAttribute(k) || 0), M = e.getScreenCTM(); if (!M || cs.display === 'none') continue;
      if (n === 'path') shape(pathOf(e.getAttribute('d') || ''), M, cs);
      else if (n === 'line') shape([['M', g('x1'), g('y1')], ['L', g('x2'), g('y2')]], M, cs);
      else if (n === 'rect') { const x = g('x'), y = g('y'), w = g('width'), h = g('height'), r = Math.min(g('rx') || g('ry'), w / 2, h / 2), c = r * (1 - K); shape(r ? [['M', x + r, y], ['L', x + w - r, y], ['C', x + w - c, y, x + w, y + c, x + w, y + r], ['L', x + w, y + h - r], ['C', x + w, y + h - c, x + w - c, y + h, x + w - r, y + h], ['L', x + r, y + h], ['C', x + c, y + h, x, y + h - c, x, y + h - r], ['L', x, y + r], ['C', x, y + c, x + c, y, x + r, y], ['Z']] : box4(x, y, w, h), M, cs); }
      else if (n === 'circle') shape(elli(g('cx'), g('cy'), g('r'), g('r')), M, cs);
      else if (n === 'ellipse') shape(elli(g('cx'), g('cy'), g('rx'), g('ry')), M, cs);
      else if (n !== 'text') { const v = (e.getAttribute('points') || '').match(/-?[\d.]+/g)?.map(Number) || []; shape(v.reduce((a, _, i) => (i % 2 ? a : [...a, [i ? 'L' : 'M', v[i], v[i + 1]]]), []).concat(n === 'polygon' ? [['Z']] : []), M, cs); }
      else {
        let i = 0; const W = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); // 글자마다 자리를 묻는다
        for (let t; (t = W.nextNode());) {
          const c = getComputedStyle(t.parentElement), st = stackOf(c), z = parseFloat(c.fontSize) * Math.sqrt(Math.abs(M.a * M.d - M.b * M.c)), color = rgb(c.fill, Number(c.opacity)), s = t.data.replace(/\s+/g, ' ');
          for (const ch of s) { if (i >= e.getNumberOfChars()) break; if (ch !== ' ' && color) { const p = e.getStartPositionOfChar(i); text([pick(st, ch)], z, M.a * p.x + M.c * p.y + M.e - O.left, M.b * p.x + M.d * p.y + M.f - O.top, 0, 0, color); } i += ch.length; }
        }
      }
    }
  };
  const side = (r, cs) => {
    const w = ['Top', 'Right', 'Bottom', 'Left'].map((k) => (cs[`border${k}Style`] === 'none' || cs[`border${k}Style`] === 'hidden' ? 0 : parseFloat(cs[`border${k}Width`]))), x = r.left - O.left, y = r.top - O.top, rad = parseFloat(cs.borderTopLeftRadius) || 0;
    const bg = rgb(cs.backgroundColor), all = w[0] && w.every((v) => v === w[0]) && cs.borderTopStyle === 'solid', cell = cs.borderCollapse === 'collapse' && /^table-c/.test(cs.display); // 붙은 표의 칸은 선의 한가운데가 칸의 끝이다
    if (bg && r.width && r.height) op.push(`${col(bg, 'rg')} ${rrect(x, y, r.width, r.height, rad)} f`);
    if (!w.some(Boolean)) return;
    if (all && !cell) { const c = rgb(cs.borderTopColor), h = w[0] / 2; if (c) op.push(`${col(c, 'RG')} ${N(w[0])} w 0 J 0 j [] 0 d ${rrect(x + h, y + h, r.width - w[0], r.height - w[0], Math.max(0, rad - h))} S`); return; }
    const h = w.map((v) => (cell ? 0 : v / 2)), L = [[x, y + h[0], x + r.width, y + h[0]], [x + r.width - h[1], y, x + r.width - h[1], y + r.height], [x, y + r.height - h[2], x + r.width, y + r.height - h[2]], [x + h[3], y, x + h[3], y + r.height]];
    ['Top', 'Right', 'Bottom', 'Left'].forEach((k, i) => { const c = w[i] && rgb(cs[`border${k}Color`]); if (c) op.push(`${col(c, 'RG')} ${N(w[i])} w 0 J [${cs[`border${k}Style`] === 'dashed' ? `${N(w[i] * 4 + 2)} ${N(w[i] * 2 + 2)}` : cs[`border${k}Style`] === 'dotted' ? `${N(w[i])} ${N(w[i] * 2)}` : ''}] 0 d ${N(L[i][0])} ${N(L[i][1])} m ${N(L[i][2])} ${N(L[i][3])} l S`); });
  };
  const walk = (e, ul) => {
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return;
    if (e.classList.contains('katex-mathml')) return;
    const r = e.getBoundingClientRect(), clip = cs.overflow === 'hidden' || cs.overflowY === 'hidden' || cs.overflowY === 'clip';
    if (e.localName === 'svg') { op.push(`q ${N(r.left - O.left)} ${N(r.top - O.top)} ${N(r.width)} ${N(r.height)} re W n`); svg(e); op.push('Q'); return; }
    side(r, cs);
    if (cs.textDecorationLine.includes('underline')) ul = { off: (parseFloat(cs.textUnderlineOffset) || 3), th: parseFloat(cs.textDecorationThickness) || 1 };
    if (clip) op.push(`q ${N(r.left - O.left)} ${N(r.top - O.top)} ${N(r.width)} ${N(r.height)} re W n`);
    for (const c of e.childNodes) {
      if (c.nodeType === 3) { if (c.data.trim()) { if (clip || e.closest('[data-cut]')) cutText(c, cs, ul); else words(c, cs, ul); } } else if (c.nodeType === 1) walk(c, ul);
    }
    if (clip) op.push('Q');
  };
  // 두 단에 나누어 실은 지문: 창(data-cut) 밖으로 나간 글은 싣지 않는다(PDF에서 글자를 찾거나 옮길 때 두 번 나오지 않게)
  const cutText = (c, cs, ul) => { const w = c.parentElement.closest('[data-cut]'); if (!w) return words(c, cs, ul); const b = w.getBoundingClientRect(); R.selectNodeContents(c); const L = [...R.getClientRects()]; if (L.every((r) => r.bottom <= b.top + 1 || r.top >= b.bottom - 1)) return; view = b; words(c, cs, ul); view = null; };
  let view = null;
  const seen = (r) => !view || ((r.top + r.bottom) / 2 > view.top && (r.top + r.bottom) / 2 < view.bottom);
  walk(el, null);
}
