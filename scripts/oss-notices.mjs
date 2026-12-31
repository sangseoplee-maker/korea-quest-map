#!/usr/bin/env node
/**
 * 앱에 들어가는 오픈소스 라이브러리의 저작권·라이선스 글을 모아 public/oss-licenses.txt로 만듦 (/licenses/ 화면에서 링크).
 * 라이브러리를 더하거나 올리면 npm ci 뒤에 다시 돌릴 것: node scripts/oss-notices.mjs
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const lock = JSON.parse(readFileSync("package-lock.json", "utf8")).packages;
// 빌드할 때만 쓰고 화면·앱에는 안 들어가는 것
const SKIP = /^(@next\/env|@emnapi\/|@img\/|sharp|detect-libc|@types\/|caniuse-lite|baseline-browser-mapping|postcss|nanoid|picocolors|source-map-js)/;
const seen = new Set(), out = [], none = [];
for (const [path, v] of Object.entries(lock)) {
  const name = path.replace(/.*node_modules\//, "");
  if (!path || v.dev || SKIP.test(name) || /^@next\/swc|^@img/.test(name) || seen.has(`${name}@${v.version}`)) continue;
  seen.add(`${name}@${v.version}`);
  const file = readdirSync(path).find((f) => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(f));
  if (!file) none.push(name);
  const text = file ? readFileSync(`${path}/${file}`, "utf8").trim() : "(라이선스 파일이 묶음에 없음 · no license file in the package)";
  out.push(`${name} ${v.version} — ${v.license}\n${"-".repeat(60)}\n${text}`);
}
writeFileSync("public/oss-licenses.txt", `마이투어맵 · Live Tourist Map\n이 앱에 들어 있는 오픈소스 소프트웨어와 라이선스 / Open-source software in this app\n\n${out.join(`\n\n${"=".repeat(60)}\n\n`)}\n`);
console.log(`라이브러리 ${out.length}개${none.length ? `, 라이선스 파일 없음: ${none.join(", ")}` : ""}`);
