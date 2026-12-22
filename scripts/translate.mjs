/**
 * 한국어 → 영어·중국어(간체)·일본어 자동 번역 (수집 스크립트에서 사용)
 *
 * - 번역 결과는 scripts/translations.json 에 쌓아 두고 같은 문장은 다시 번역하지 않음 (비용·한도 절약)
 * - 번역기: DEEPL_API_KEY(DeepL, 무료 키는 끝이 ':fx') → 없으면 GOOGLE_TRANSLATE_KEY(Google Cloud Translation)
 * - 키가 없으면 저장된 번역만 사용 (새 문장은 한국어로 남음)
 * - 한 번 실행에 언어마다 TRANSLATE_CHAR_BUDGET 글자까지만 (기본 60,000)
 * - scripts/translations-manual.json: 사람이 직접 옮긴 번역 (키 없이도 쓰임, 자동 번역 캐시가 없을 때 씀, 다시 번역하지 않음)
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const CACHE = join(dirname(fileURLToPath(import.meta.url)), "translations.json");
const MANUAL = join(dirname(fileURLToPath(import.meta.url)), "translations-manual.json");
const BUDGET = Number(process.env.TRANSLATE_CHAR_BUDGET || 60000);
const DEEPL = process.env.DEEPL_API_KEY || "";
const GOOGLE = process.env.GOOGLE_TRANSLATE_KEY || "";
const DEEPL_LANG = { en: "EN-US", zh: "ZH-HANS", ja: "JA" };
const GOOGLE_LANG = { en: "en", zh: "zh-CN", ja: "ja" };

const NAMED = { quot: '"', amp: "&", lt: "<", gt: ">", apos: "'", nbsp: " ", middot: "·", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—", hellip: "…" };
/** &quot; &#39; &middot; 같은 HTML 문자 참조를 글자로 (두 번 인코딩된 것도) */
export function decodeEntities(s) {
  let t = String(s ?? "");
  for (let i = 0; i < 2; i++) {
    t = t
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
      .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
      .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? (n.length === 5 && /^[aeiou](acute|grave)$/i.test(n) ? decodeAccent(n) : m));
  }
  return t.replace(/\s{2,}/g, " ").trim();
}
function decodeAccent(n) {
  const base = n[0];
  const map = { acute: { a: "á", e: "é", i: "í", o: "ó", u: "ú" }, grave: { a: "à", e: "è", i: "ì", o: "ò", u: "ù" } };
  const c = map[n.slice(1).toLowerCase()]?.[base.toLowerCase()] ?? base;
  return base === base.toUpperCase() ? c.toUpperCase() : c;
}

const hasHangul = (s) => /[가-힣]/.test(s);

let cache = null;
let manual = {};
export async function loadCache() {
  if (cache) return cache;
  try {
    cache = JSON.parse(await readFile(CACHE, "utf8"));
  } catch {
    cache = {};
  }
  try {
    manual = JSON.parse(await readFile(MANUAL, "utf8"));
  } catch {
    manual = {};
  }
  return cache;
}
export async function saveCache() {
  if (!cache) return;
  const sorted = Object.fromEntries(Object.entries(cache).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(CACHE, JSON.stringify(sorted, null, 0).replace(/\},"/g, '},\n"'));
}

/** 저장된 번역 찾기 (한글이 없는 글은 그대로) */
export function lookup(text, lang) {
  if (!text) return "";
  if (!hasHangul(text)) return text;
  return cache?.[text]?.[lang] || manual[text]?.[lang] || "";
}

async function deepl(texts, lang) {
  const host = DEEPL.endsWith(":fx") ? "api-free.deepl.com" : "api.deepl.com";
  const res = await fetch(`https://${host}/v2/translate`, {
    method: "POST",
    headers: { Authorization: `DeepL-Auth-Key ${DEEPL}`, "Content-Type": "application/json" },
    body: JSON.stringify({ text: texts, source_lang: "KO", target_lang: DEEPL_LANG[lang], preserve_formatting: true }),
    signal: AbortSignal.timeout(30000),
  });
  if (res.status === 456) throw new Error("DeepL 월 한도 초과");
  if (!res.ok) throw new Error(`DeepL HTTP ${res.status}`);
  const j = await res.json();
  return j.translations.map((t) => t.text);
}

async function google(texts, lang) {
  const res = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(GOOGLE)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ q: texts, source: "ko", target: GOOGLE_LANG[lang], format: "text" }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`Google HTTP ${res.status}`);
  const j = await res.json();
  return j.data.translations.map((t) => decodeEntities(t.translatedText));
}

export const translatorName = () => (DEEPL ? "DeepL" : GOOGLE ? "Google" : "");

/** 아직 번역 안 된 한국어 문장들을 번역해 저장 → { 언어: 새로 번역한 개수 } */
export async function translateMissing(texts, langs = ["en", "zh", "ja"]) {
  await loadCache();
  const out = {};
  const engine = DEEPL ? deepl : GOOGLE ? google : null;
  const uniq = [...new Set(texts.map((t) => decodeEntities(t)).filter((t) => t && hasHangul(t) && t.length <= 500))];
  for (const lang of langs) {
    const todo = uniq.filter((t) => !cache[t]?.[lang] && !manual[t]?.[lang]);
    out[lang] = { waiting: todo.length, done: 0 };
    if (!engine || !todo.length) continue;
    let used = 0;
    for (let i = 0; i < todo.length; i += 40) {
      const batch = [];
      for (const t of todo.slice(i, i + 40)) {
        if (used + t.length > BUDGET) break;
        used += t.length;
        batch.push(t);
      }
      if (!batch.length) break;
      try {
        const res = await engine(batch, lang);
        batch.forEach((t, k) => {
          const v = String(res[k] ?? "").trim();
          if (v) (cache[t] ??= {})[lang] = v;
        });
        out[lang].done += batch.length;
      } catch (e) {
        out[lang].error = String(e.message).slice(0, 120);
        break;
      }
      if (batch.length < 40) break;
    }
  }
  await saveCache();
  return out;
}
