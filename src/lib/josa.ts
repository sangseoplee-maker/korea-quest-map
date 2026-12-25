/** 한국어 조사 붙이기: 앞말의 받침에 맞춰 (이/가, 을/를, 은/는, 과/와, 으로/로, 이에요/예요 …) */
const DIGIT = "013678"; // 숫자를 읽을 때 받침이 있는 것: 영·일·삼·육·칠·팔
const LETTER = "lmnr"; // 알파벳 이름에 받침이 있는 것: 엘·엠·엔·알

/** 0 받침 없음 · 1 받침 있음 · 2 ㄹ 받침 */
export function batchim(word: string): 0 | 1 | 2 {
  const w = word.replace(/\s*\([^)]*\)\s*$/, "").replace(/[\s"'’”」』》)\]!?.,~]+$/, "");
  const c = w.slice(-1);
  if (!c) return 0;
  const n = c.charCodeAt(0);
  if (n >= 0xac00 && n <= 0xd7a3) {
    const k = (n - 0xac00) % 28;
    return k === 0 ? 0 : k === 8 ? 2 : 1;
  }
  if (/\d/.test(c)) return c === "1" || c === "7" || c === "8" ? 2 : DIGIT.includes(c) ? 1 : 0;
  // 영어 낱말은 끝소리로 어림 (한 글자씩 읽는 말은 대문자)
  const l = c.toLowerCase();
  if (/^[A-Z]+$/.test(w.slice(-2))) return l === "l" || l === "r" ? 2 : LETTER.includes(l) ? 1 : 0;
  if (l === "l") return 2;
  return "mnbkptg".includes(l) ? 1 : 0;
}
/** josa("경복궁", "을", "를") → "경복궁을" */
export const josa = (w: string, a: string, b: string) => w + (batchim(w) ? a : b);
/** (으)로: ㄹ 받침 뒤엔 '로' */
export const josaRo = (w: string) => w + (batchim(w) === 1 ? "으로" : "로");
