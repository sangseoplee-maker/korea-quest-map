/**
 * 한글 → 로마자 (국어의 로마자 표기법을 단순하게: 받침이 'ㅇ' 초성 앞이면 뒤로 넘김)
 * 번역기 키가 없을 때 가게 이름을 외국어 화면에 보여 주려고 씀. 한글이 아닌 글자는 그대로.
 */
const CHO = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
const JUNG = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
const JONG = ["", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l", "p", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t"];
// 다음 글자가 'ㅇ' 초성일 때 넘어가는 받침 소리
const LINK = ["", "g", "kk", "ks", "n", "nj", "nh", "d", "r", "lg", "lm", "lb", "ls", "lt", "lp", "lh", "m", "b", "ps", "s", "ss", "ng", "j", "ch", "k", "t", "p", "h"];

export function romanize(text) {
  const s = String(text || "");
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i) - 0xac00;
    if (c < 0 || c > 11171) {
      out += s[i];
      continue;
    }
    const cho = Math.floor(c / 588), jung = Math.floor((c % 588) / 28), jong = c % 28;
    const nx = s.charCodeAt(i + 1) - 0xac00;
    const nextVowelStart = nx >= 0 && nx <= 11171 && Math.floor(nx / 588) === 11;
    let head = CHO[cho];
    if (cho === 5 && /l$/.test(out)) head = "l"; // ㄹㄹ → ll (달다구리 x, 말론 → mallon)
    out += head + JUNG[jung] + (jong ? (nextVowelStart && jong !== 21 ? LINK[jong] : JONG[jong]) : "");
  }
  // 단어 첫 글자는 대문자 (이미 라틴 글자로 된 단어는 그대로)
  return out.replace(/(^|[\s(·,/&-])([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/\s{2,}/g, " ").trim();
}
