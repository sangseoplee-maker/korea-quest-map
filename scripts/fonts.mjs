// 깔끔 디자인의 글꼴 Pretendard(SIL OFL 1.1)를 public/fonts/pretendard/에 넣고 clean.css를 만듦. 글꼴 파일은 고치지 않음.
//   npm i --prefix /tmp/f pretendard@1.3.9 && node scripts/fonts.mjs /tmp/f/node_modules/pretendard
// - "KQM Sans": 한국어·영어 화면. 굵기를 400~500으로만 알려 주어, 700·900을 달라는 옛 규칙도 500(중간 굵기)까지만 그려짐
// - "KQM Latin": 중국어·일본어 화면의 로마자·숫자만 (한자·가나는 Noto Sans SC·JP가 맡음)
import fs from "node:fs";
import path from "node:path";
const pkg = process.argv[2], from = path.join(pkg, "dist/web/variable"), to = "public/fonts/pretendard";
const LATIN = [[0x20, 0x7e], [0xa1, 0xa3], [0xa5, 0xa5], [0xa9, 0xa9], [0xb0, 0xb0], [0xc0, 0x17f], [0x2013, 0x2013], [0x20a9, 0x20a9], [0x20ac, 0x20ac]];
const hex = (n) => n.toString(16), R = (l) => l.map(([a, b]) => `U+${hex(a)}${a === b ? "" : `-${hex(b)}`}`).join(",");
fs.rmSync(to, { recursive: true, force: true });
fs.mkdirSync(to, { recursive: true });
const css = fs.readFileSync(path.join(from, "pretendardvariable-dynamic-subset.css"), "utf8"), sans = [], latin = [];
const face = (name, file, range) => `@font-face{font-family:"${name}";font-weight:400 500;font-display:swap;src:url(${file}) format("woff2");unicode-range:${range}}`;
for (const [, file, range] of css.matchAll(/url\(\.\/woff2-dynamic-subset\/([^)]+)\)[^;]*;\s*unicode-range:\s*([^;]+);/g)) {
  const list = range.split(",").map((x) => x.trim().slice(2).split("-").map((n) => parseInt(n, 16))).map(([a, b = a]) => [a, b]);
  fs.copyFileSync(path.join(from, "woff2-dynamic-subset", file), path.join(to, file));
  sans.push(face("KQM Sans", file, R(list)));
  const cut = list.flatMap(([a, b]) => LATIN.map(([c, d]) => [Math.max(a, c), Math.min(b, d)]).filter(([c, d]) => c <= d));
  if (cut.length) latin.push(face("KQM Latin", file, R(cut)));
}
fs.copyFileSync(path.join(pkg, "dist/LICENSE.txt"), path.join(to, "LICENSE.txt"));
fs.writeFileSync(path.join(to, "clean.css"), `/* Pretendard 1.3.9 (c) 2021 Kil Hyung-jin, SIL Open Font License 1.1: LICENSE.txt. scripts/fonts.mjs가 만듦 */\n${sans.join("\n")}\n`);
fs.writeFileSync(path.join(to, "clean-latin.css"), `/* Pretendard 1.3.9 (c) 2021 Kil Hyung-jin, SIL Open Font License 1.1: LICENSE.txt. scripts/fonts.mjs가 만듦 */\n${latin.join("\n")}\n`);
console.log(sans.length, latin.length);
