#!/usr/bin/env node
/**
 * 빌드한 폴더(out)의 3D 모형과 화면 스크립트에 권리 표시를 새김. `npm run build` 뒤에 저절로 돎(postbuild), 앱 빌드는 app-build.mjs가 부름.
 * 복제를 막지는 못하고, 그대로 가져간 파일이 우리 것임을 보이는 증거로 씀. 저장소의 원본 파일은 바꾸지 않음.
 *   node scripts/stamp.mjs out
 * - glb: glTF 표준 칸 asset.copyright (Blender 등에서 열면 보임)
 * - js: 맨 앞 주석 한 줄
 * OpenStreetMap·공공데이터로 만든 파일(areas·signs 등)에는 새기지 않음: 우리 것이라고 주장할 수 없는 자료
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2] ?? "out";
const TEXT = "(c) 2026 Live Tourist Map. All rights reserved.";
const files = (d, ext) => readdirSync(join(dir, d), { recursive: true }).filter((f) => f.endsWith(ext)).map((f) => join(dir, d, f));

/** glb = 머리 12바이트 + [길이, 종류, 내용] 조각들. 첫 조각이 JSON */
function stampGlb(b) {
  if (b.toString("latin1", 0, 4) !== "glTF" || b.toString("latin1", 16, 20) !== "JSON") throw new Error("glb가 아님");
  const n = b.readUInt32LE(12), j = JSON.parse(b.toString("utf8", 20, 20 + n));
  if (j.asset.copyright === TEXT) return null;
  j.asset.copyright = TEXT;
  let t = Buffer.from(JSON.stringify(j));
  t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 0x20)]);
  const head = Buffer.from(b.subarray(0, 20));
  head.writeUInt32LE(20 + t.length + b.length - 20 - n, 8);
  head.writeUInt32LE(t.length, 12);
  return Buffer.concat([head, t, b.subarray(20 + n)]);
}

let glb = 0, js = 0;
for (const f of files("models", ".glb")) {
  const b = stampGlb(readFileSync(f));
  if (!b) continue;
  writeFileSync(f, b);
  glb++;
}
const line = `/*! ${TEXT} */\n`;
for (const f of files("_next/static", ".js")) {
  const s = readFileSync(f, "utf8");
  if (s.startsWith(line)) continue;
  writeFileSync(f, line + s);
  js++;
}
console.log(`권리 표시: 3D 모형 ${glb}개, 스크립트 ${js}개`);
