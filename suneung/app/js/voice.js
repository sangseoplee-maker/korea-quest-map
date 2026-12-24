// 소리: 강의(한국어)와 영어 듣기를 한 재생기로 다룬다. 한 번에 하나만 재생된다.
// Claude 음성이 있으면 그것을, 없으면 기기의 음성 합성을 쓰고, 둘 다 없으면 대본만 보여 준다.
let tts = null, active = null;
window.claude?.use?.('tts')?.then?.((t) => { tts = t; active?.changed(); }).catch(() => {});
const synth = () => window.speechSynthesis;
let voices = [];
try { voices = synth()?.getVoices() || []; synth()?.addEventListener?.('voiceschanged', () => { voices = synth().getVoices(); }); } catch { /* 음성 합성이 없는 브라우저 */ }
export const available = () => !!tts || (typeof SpeechSynthesisUtterance !== 'undefined' && !!synth());

const MALE = /david|mark|guy|daniel|alex|fred|tom|aaron|arthur|james|male(?!.*female)/i, FEMALE = /zira|samantha|jenny|aria|karen|victoria|susan|allison|ava|female|google us english/i;
function pickVoice(lang, who) {
  const l = voices.filter((v) => v.lang?.replace('_', '-').toLowerCase().startsWith(lang));
  if (lang === 'ko') return [l[0], 1];
  const us = l.filter((v) => /us/i.test(v.lang)), a = us.length ? us : l, m = a.find((v) => MALE.test(v.name) && !FEMALE.test(v.name)), f = a.find((v) => FEMALE.test(v.name));
  return who === 'M' ? [m || a[0], m ? 1 : 0.72] : [f || a[0], f ? 1 : 1.18];
}

export class Player {
  /** lines: [{text, who?, step?}], lang: 'ko' | 'en' */
  constructor(lines, lang, rate = 1) { Object.assign(this, { lines, lang, rate, idx: 0, on: false, error: '', at: 0, run: 0, cb: () => {} }); this.len = lines.map((l) => 0.35 + l.text.length / (lang === 'ko' ? 6.4 : 14.5)); }
  get total() { return this.len.reduce((a, b) => a + b, 0) / this.rate; }
  get pos() { const b = this.len.slice(0, this.idx).reduce((a, x) => a + x, 0) / this.rate, e = this.on && this.at ? Math.min((performance.now() - this.at) / 1000, this.len[this.idx] / this.rate) : 0; return Math.min(b + e, this.total); }
  changed() { this.cb(this); }
  play(i = this.idx) {
    if (active && active !== this) active.pause();
    active = this;
    this.halt();
    this.idx = i >= this.lines.length ? 0 : Math.max(0, i);
    this.on = true; this.error = ''; this.at = performance.now();
    const run = ++this.run;
    if (tts) this.viaClaude(run); else if (available()) this.viaDevice(run); else { this.on = false; this.error = 'none'; }
    this.changed();
  }
  async viaClaude(run) {
    const from = this.idx, V = { M: 'rounded', W: 'airy' };
    this.off?.();
    this.off = tts.onLine(({ line }) => { if (run !== this.run) return; this.idx = from + line; this.at = performance.now(); this.changed(); });
    try {
      await tts.speak(this.lines.slice(from).map((l) => ({ text: l.text.slice(0, 1990), ...(l.who ? { voice: V[l.who] } : {}) })), { language: this.lang, rate: Math.max(0.7, Math.min(1.5, this.rate)) });
      if (run === this.run) this.finish();
    } catch (e) { if (run !== this.run) return; if (e?.code === 'viewer_stopped') { this.on = false; this.changed(); } else { tts = null; this.play(this.idx); } }
  }
  viaDevice(run) {
    const say = () => {
      if (run !== this.run || !this.on) return;
      const l = this.lines[this.idx], u = new SpeechSynthesisUtterance(l.text), [v, pitch] = pickVoice(this.lang, l.who);
      u.lang = this.lang === 'ko' ? 'ko-KR' : 'en-US'; u.rate = this.rate; u.pitch = pitch; if (v) u.voice = v;
      this.at = performance.now(); this.changed();
      let done = false;
      const next = () => { if (done || run !== this.run) return; done = true; clearTimeout(this.guard); if (++this.idx >= this.lines.length) this.finish(); else say(); };
      u.onend = next;
      u.onerror = (e) => { if (run !== this.run) return; if (e.error === 'interrupted' || e.error === 'canceled') return; clearTimeout(this.guard); this.on = false; this.error = 'fail'; this.changed(); };
      this.guard = setTimeout(next, (this.len[this.idx] / this.rate) * 2500 + 5000);
      this.keep = u; synth().speak(u);
    };
    say();
  }
  halt() { this.run++; clearTimeout(this.guard); try { tts?.stop?.(); } catch { /* 이미 멈춤 */ } try { synth()?.cancel(); } catch { /* 없음 */ } }
  pause() { this.halt(); this.on = false; this.at = 0; this.changed(); }
  finish() { this.on = false; this.idx = 0; this.at = 0; this.plays = (this.plays || 0) + 1; this.changed(); }
  toggle() { if (this.on) this.pause(); else this.play(); }
  /** 초 단위로 옮긴다. 문장 처음으로 맞춘다. */
  seek(sec) {
    let t = Math.max(0, Math.min(sec, this.total - 0.1)) * this.rate, i = 0;
    while (i < this.len.length - 1 && t >= this.len[i]) t -= this.len[i++];
    if (this.on) this.play(i); else { this.idx = i; this.changed(); }
  }
  skip(d) { const i = this.idx; this.seek(this.pos + d); if (this.idx === i && d < 0 && i > 0 && !this.on) { this.idx = i - 1; this.changed(); } else if (this.idx === i && d < 0 && i > 0) this.play(i - 1); }
  setRate(r) { this.rate = r; if (this.on) this.play(this.idx); else this.changed(); }
}
export const stopAll = () => { active?.pause(); active = null; };
