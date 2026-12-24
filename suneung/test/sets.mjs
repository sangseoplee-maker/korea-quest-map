// 본 문항군을 빼면서 온전한 모의고사가 몇 세트 나오는지 센다. node test/sets.mjs
import { readFileSync } from 'node:fs';
import * as C from '../app/js/core.js';
for (const s of C.SUBJECT_KEYS) console.log(s, [1, 2, 3].map((g) => {
  const m = JSON.parse(readFileSync(new URL(`../app/data/m-${s}${g}.json`, import.meta.url))), seen = {}; let k = 0, last;
  for (;;) { last = C.composeMock(s, m, { seen, r: C.rng(k + 1) }); if (last.idx.length < last.need) break; for (const i of last.idx) seen[m.fam[m.c_f[i]]] = 1; k++; }
  const miss = s === 'eng' ? Array.from({ length: 45 }, (_, i) => i + 1).filter((n) => !last.idx.some((i) => m.c_n[i] === n)).join(',') : '';
  return `고${g} ${k}세트(문항군 ${m.fam.length}, 다음 ${last.idx.length}문항${miss ? ' 없는 번호 ' + miss : ''})`;
}).join(' | '));
