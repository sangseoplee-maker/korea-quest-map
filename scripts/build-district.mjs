#!/usr/bin/env node
/**
 * 구역 디오라마 데이터 생성기 (남산 사이트처럼 동네 전체를 한 판으로 보여 주는 큰 디오라마)
 *
 * 이미 만들어 둔 지역 지도 데이터(public/areas/<area>.json, OpenStreetMap)에서 구역 네모만 잘라 내고,
 * 실제 지형 높이(AWS Terrain Tiles)를 8m 간격으로 붙여 public/districts/<id>.json 으로 저장한다.
 *
 *   node scripts/build-district.mjs            # 모든 구역
 *   node scripts/build-district.mjs gyeongbok  # 한 구역만
 *
 * 지도 데이터 © OpenStreetMap 기여자(ODbL), 지형 높이 AWS Terrain Tiles(출처 표시). 화면에 출처를 표시한다.
 * 네이버·카카오·구글 지도나 위성사진은 약관상 쓰지 않는다.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodePng } from "./lib/dem.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));

/** 구역 정의: 원본 지역, 네모(남·서·북·동), 주인공 모형 자리(위도·경도), 높이 제한 구역 */
const DISTRICTS = [
  {
    id: "gyeongbok",
    area: "gyeongbok",
    name: { ko: "경복궁·광화문", en: "Gyeongbokgung · Gwanghwamun" },
    bbox: [37.5700, 126.97, 37.5875, 126.985],
    // 주인공: 지도 데이터의 해당 건물 자리에 정밀 모형을 놓고, 그 둘레의 지도 건물은 뺀다
    heroes: [
      { id: "gwanghwamun", lat: 37.57594, lon: 126.97688, keep: [32, 8, 56] },
      { id: "geunjeongjeon", lat: 37.57857, lon: 126.97697, keep: [46, 50, 50], dz: -10 },
      { id: "gyeonghoeru", lat: 37.57975, lon: 126.9759, keep: [62, 56, 56] },
      { id: "hyangwonjeong", lat: 37.5826, lon: 126.97713, keep: [36, 32, 32] },
      { id: "cheongwadae", lat: 37.5866, lon: 126.9748, keep: [40, 40, 40] },
      { id: "sejong", lat: 37.5726, lon: 126.9769, keep: [0, 0, 0], fixed: true },
      { id: "yisunsin", lat: 37.5710, lon: 126.97695, keep: [0, 0, 0], fixed: true },
    ],
    // 높이 제한(경복궁 둘레 저층 주거지: 서촌·북촌·삼청동) — [서, 남, 동, 북] 위도·경도, 최고 높이
    lowrise: [
      { box: [37.5755, 126.97, 37.5875, 126.9738], h: 11 }, // 서촌
      { box: [37.5760, 126.9800, 37.5875, 126.985], h: 11 }, // 북촌·삼청동
      { box: [37.5820, 126.9738, 37.5875, 126.9800], h: 9 }, // 청와대 앞·궁 뒤
    ],
    // 한옥이 모인 동네 (작은 집은 기와지붕으로)
    hanok: [
      { box: [37.5760, 126.97, 37.5850, 126.9738] },
      { box: [37.5775, 126.9805, 37.5875, 126.985] },
    ],
  },
];

const r1 = (v) => Math.round(v * 2) / 2;

function clipPoly(pts, b) {
  const E = [(p) => p[0] >= b.x0, (p) => p[0] <= b.x1, (p) => p[1] >= b.z0, (p) => p[1] <= b.z1];
  const C = [
    (a, c) => [b.x0, a[1] + ((c[1] - a[1]) * (b.x0 - a[0])) / (c[0] - a[0])],
    (a, c) => [b.x1, a[1] + ((c[1] - a[1]) * (b.x1 - a[0])) / (c[0] - a[0])],
    (a, c) => [a[0] + ((c[0] - a[0]) * (b.z0 - a[1])) / (c[1] - a[1]), b.z0],
    (a, c) => [a[0] + ((c[0] - a[0]) * (b.z1 - a[1])) / (c[1] - a[1]), b.z1],
  ];
  let out = pts;
  for (let k = 0; k < 4 && out.length; k++) {
    const inp = out;
    out = [];
    for (let i = 0; i < inp.length; i++) {
      const cur = inp[i], prev = inp[(i + inp.length - 1) % inp.length];
      if (E[k](cur)) {
        if (!E[k](prev)) out.push(C[k](prev, cur));
        out.push(cur);
      } else if (E[k](prev)) out.push(C[k](prev, cur));
    }
  }
  return out;
}

function clipLine(pts, b) {
  // 네모 밖으로 나가는 선을 조각으로 (끝점은 경계에서 자름)
  const ins = (p) => p[0] >= b.x0 && p[0] <= b.x1 && p[1] >= b.z0 && p[1] <= b.z1;
  const parts = [];
  let cur = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (ins(p)) {
      if (!cur.length && i > 0) cur.push(edgeCut(pts[i - 1], p, b));
      cur.push(p);
    } else if (cur.length) {
      cur.push(edgeCut(p, pts[i - 1], b));
      parts.push(cur);
      cur = [];
    }
  }
  if (cur.length > 1) parts.push(cur);
  return parts.filter((s) => s.length > 1);
}

function edgeCut(out, inn, b) {
  // inn(안) → out(밖) 사이 경계점
  let lo = 0, hi = 1;
  const at = (t) => [inn[0] + (out[0] - inn[0]) * t, inn[1] + (out[1] - inn[1]) * t];
  for (let k = 0; k < 24; k++) {
    const m = (lo + hi) / 2, p = at(m);
    if (p[0] >= b.x0 && p[0] <= b.x1 && p[1] >= b.z0 && p[1] <= b.z1) lo = m;
    else hi = m;
  }
  return at(lo);
}

const pairs = (a, from) => {
  const o = [];
  for (let i = from; i + 1 < a.length; i += 2) o.push([a[i], a[i + 1]]);
  return o;
};
const flat = (pts, dx, dz) => pts.flatMap(([x, z]) => [r1(x - dx), r1(z - dz)]);

function polyArea(p) {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], c = p[(i + 1) % p.length];
    s += a[0] * c[1] - c[0] * a[1];
  }
  return Math.abs(s / 2);
}

// ───────── 지형 높이 (terrarium z15, 약 4m 화소 / 원자료는 이보다 거침)

const Z = 15;
const tileCache = new Map();
async function tile(x, y) {
  const k = `${x}/${y}`;
  if (!tileCache.has(k))
    tileCache.set(
      k,
      (async () => {
        const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`;
        for (let t = 0; t < 4; t++) {
          try {
            const r = await fetch(url);
            if (!r.ok) throw new Error(`${r.status}`);
            const buf = Buffer.from(await r.arrayBuffer());
            return decodePng(buf);
          } catch (e) {
            if (t === 3) throw new Error(`지형 타일 ${k}: ${e.message}`);
            await new Promise((s) => setTimeout(s, 800 * (t + 1)));
          }
        }
      })(),
    );
  return tileCache.get(k);
}

async function heightAt(lat, lon) {
  const n = 2 ** Z;
  const fx = ((lon + 180) / 360) * n * 256;
  const lr = (lat * Math.PI) / 180;
  const fy = ((1 - Math.log(Math.tan(lr) + 1 / Math.cos(lr)) / Math.PI) / 2) * n * 256;
  const px = Math.floor(fx - 0.5), py = Math.floor(fy - 0.5), dx = fx - 0.5 - px, dy = fy - 0.5 - py;
  const v = async (X, Y) => {
    const t = await tile(Math.floor(X / 256), Math.floor(Y / 256));
    const bpp = t.bpp;
    const o = ((Y % 256) * t.w + (X % 256)) * bpp;
    return t.data[o] * 256 + t.data[o + 1] + t.data[o + 2] / 256 - 32768;
  };
  const [a, b, c, d] = await Promise.all([v(px, py), v(px + 1, py), v(px, py + 1), v(px + 1, py + 1)]);
  return (a * (1 - dx) + b * dx) * (1 - dy) + (c * (1 - dx) + d * dx) * dy;
}

// ───────── 한 구역

async function build(D) {
  const area = AREAS.find((a) => a.id === D.area);
  const src = JSON.parse(await readFile(join(ROOT, "public", "areas", `${D.area}.json`), "utf8"));
  const [as, aw, an, ae] = area.bbox;
  const lat0 = (as + an) / 2, lon0 = (aw + ae) / 2;
  const kx = 111320 * Math.cos((lat0 * Math.PI) / 180), kz = 110540;
  const to = (lat, lon) => [(lon - lon0) * kx, -(lat - lat0) * kz];
  const [s, w, n, e] = D.bbox;
  const [cx, cz] = to((s + n) / 2, (w + e) / 2);
  const [x0] = to(s, w), [x1] = to(s, e), [, z0] = to(n, w), [, z1] = to(s, w);
  const box = { x0, x1, z0, z1 };
  const hw = (x1 - x0) / 2, hd = (z1 - z0) / 2;
  const inBox = (bb, x, z) => {
    const [a0, b0] = to(bb[2], bb[1]), [a1, b1] = to(bb[0], bb[3]);
    return x >= a0 && x <= a1 && z >= b0 && z <= b1;
  };

  // 주인공 자리 (지역 좌표)
  const heroes = D.heroes.map((h) => {
    const [x, z] = to(h.lat, h.lon);
    return { ...h, x, z };
  });
  // 주인공 건물의 방향: 그 자리를 덮는 지도 건물의 긴 변 방향
  for (const h of heroes) {
    if (h.fixed) {
      h.rot = heroes[0].rot ?? 0;
      continue;
    }
    let best = null;
    for (const b of src.b) {
      const p = pairs(b, 2);
      if (pip(p, h.x, h.z)) {
        const a = polyArea(p);
        if (!best || a > best.a) best = { a, p };
      }
    }
    h.rot = best ? axisAngle(best.p) : 0;
    if (best) {
      // 지도 건물의 가운데로 맞춤 (좌표를 손으로 적은 오차 보정)
      const c = centroid(best.p);
      h.x = c[0];
      h.z = c[1];
    }
  }

  const out = { v: 1, id: D.id, name: D.name, center: [(s + n) / 2, (w + e) / 2], hw: r1(hw), hd: r1(hd), b: [], r: [], w: [], g: [], q: [], u: [], k: [], hero: [] };
  for (const h of heroes) {
    // 주인공의 앞(+z)은 남쪽
    out.hero.push({ id: h.id, x: r1(h.x - cx), z: r1(h.z - cz + (h.dz ? -h.dz : 0)), rot: +h.rot.toFixed(4) });
  }
  const inHero = (x, z) =>
    heroes.some((h) => {
      const c = Math.cos(-h.rot), sn = Math.sin(-h.rot);
      const lx = (x - h.x) * c - (z - h.z) * sn, lz = (x - h.x) * sn + (z - h.z) * c;
      const [kw, kb, kf] = h.keep;
      const dz = h.dz ?? 0;
      return Math.abs(lx) < kw && lz > dz - kb && lz < dz + kf;
    });

  let dropped = 0;
  for (const b of src.b) {
    const p = pairs(b, 2);
    const c = centroid(p);
    if (c[0] < x0 || c[0] > x1 || c[1] < z0 || c[1] > z1) continue;
    if (inHero(c[0], c[1])) {
      dropped++;
      continue;
    }
    const cp = clipPoly(p, box);
    if (cp.length < 3) continue;
    const a = polyArea(cp);
    if (a < 6) continue;
    let h = b[0];
    let kind = b[1] ? 1 : 0;
    const low = D.lowrise.find((z) => inBox(z.box, c[0], c[1]));
    // 높이 자료 없는 작은 건물이 높게 나온 경우(추정치) 바로잡기
    if (a < 140 && h > 12) h = 5 + (h % 4);
    if (low && h > low.h) h = Math.min(low.h, 4 + (h % 7));
    const hanok = D.hanok.some((z) => inBox(z.box, c[0], c[1]));
    if (!kind && a < 260 && h <= 9) kind = hanok ? 3 : 2; // 3 = 한옥 기와집, 2 = 경사 지붕 주택
    out.b.push([Math.max(3, Math.round(h)), kind, ...flat(cp, cx, cz)]);
  }
  for (const r of src.r) for (const part of clipLine(pairs(r, 1), box)) out.r.push([r[0], ...flat(part, cx, cz)]);
  for (const k of src.k ?? []) for (const part of clipLine(pairs(k, 0), box)) out.k.push(flat(part, cx, cz));
  for (const key of ["w", "g", "q"])
    for (const poly of src[key] ?? []) {
      const cp = clipPoly(pairs(poly, 0), box);
      if (cp.length >= 3 && polyArea(cp) > 20) out[key].push(flat(cp, cx, cz));
    }
  for (const u of src.u ?? []) {
    const cp = clipPoly(pairs(u, 1), box);
    if (cp.length >= 3 && polyArea(cp) > 50) out.u.push([u[0], ...flat(cp, cx, cz)]);
  }

  // 지형 격자: 8m 간격
  const STEP = 8;
  const cols = Math.round((2 * hw) / STEP) + 1, rows = Math.round((2 * hd) / STEP) + 1;
  const hs = [];
  for (let j = 0; j < rows; j++) {
    const lat = n - ((n - s) * j) / (rows - 1);
    const row = await Promise.all(Array.from({ length: cols }, (_, i) => heightAt(lat, w + ((e - w) * i) / (cols - 1))));
    hs.push(...row);
  }
  out.e = [cols, rows, ...hs.map((v) => Math.round(v * 10) / 10)];
  console.log(`  ${D.id}: 건물 ${out.b.length} (주인공 자리 ${dropped} 뺌) · 길 ${out.r.length} · 녹지 ${out.g.length} · 물 ${out.w.length} · 지형 ${cols}×${rows} (${Math.min(...hs).toFixed(0)}~${Math.max(...hs).toFixed(0)}m)`);
  console.log(`  주인공: ${out.hero.map((h) => `${h.id} (${h.x}, ${h.z}) ${((h.rot * 180) / Math.PI).toFixed(1)}°`).join(" · ")}`);
  return out;
}

function pip(p, x, z) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function centroid(p) {
  let x = 0, z = 0;
  for (const q of p) {
    x += q[0];
    z += q[1];
  }
  return [x / p.length, z / p.length];
}
/** 다각형의 긴 변 방향을 남북축 기준 각도로 (−45°~45°) */
function axisAngle(p) {
  let best = 0, len = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], c = p[(i + 1) % p.length];
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (L > len) {
      len = L;
      best = Math.atan2(c[1] - a[1], c[0] - a[0]);
    }
  }
  let ang = best; // x축 기준
  while (ang > Math.PI / 4) ang -= Math.PI / 2;
  while (ang < -Math.PI / 4) ang += Math.PI / 2;
  return -ang;
}

const want = process.argv[2];
await mkdir(join(ROOT, "public", "districts"), { recursive: true });
for (const D of DISTRICTS) {
  if (want && D.id !== want) continue;
  const out = await build(D);
  const file = join(ROOT, "public", "districts", `${D.id}.json`);
  await writeFile(file, JSON.stringify(out));
  const kb = (JSON.stringify(out).length / 1024).toFixed(0);
  console.log(`  → public/districts/${D.id}.json (${kb} KB)`);
}
