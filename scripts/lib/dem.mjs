/**
 * 실제 지형 높이 격자 (산·바위가 있는 지역용, areas.json의 "dem": true)
 *
 * 높이 자료: AWS 공개 데이터 'Terrain Tiles'(Mapzen terrarium 형식, SRTM 등 공개 고도 자료를 모은 타일, 출처 표기 조건으로 자유 이용)
 *   https://registry.opendata.aws/terrain-tiles/  — 앱 화면에 출처를 표시한다.
 * 지역 네모를 약 20m 간격 격자로 나눠 각 점의 높이(미터, 해수면 기준)를 bilinear로 읽음.
 * 바다·호수 다각형 안의 낮은 점(8m 미만)은 0으로 (해안 근처 고도 오차로 물 위로 땅이 솟지 않게).
 */
import { inflateSync } from "node:zlib";

const TILE = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
const Z = 14;

/** 8비트 RGB/RGBA PNG 풀기 (지형 타일만 다루는 작은 해석기) */
export function decodePng(buf) {
  let p = 8, w = 0, h = 0, ct = 0, bd = 0;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString("ascii", p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") {
      w = d.readUInt32BE(0);
      h = d.readUInt32BE(4);
      bd = d[8];
      ct = d[9];
      if (d[12]) throw new Error("interlaced png");
    } else if (type === "IDAT") idat.push(d);
    else if (type === "IEND") break;
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0;
  if (!bpp || bd !== 8) throw new Error(`png type ${ct}/${bd}`);
  const raw = inflateSync(Buffer.concat(idat)), out = Buffer.alloc(w * h * bpp), st = w * bpp;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)], src = y * (st + 1) + 1, o = y * st;
    for (let x = 0; x < st; x++) {
      const a = x >= bpp ? out[o + x - bpp] : 0, b = y ? out[o - st + x] : 0, c = x >= bpp && y ? out[o - st + x - bpp] : 0, r = raw[src + x];
      let v;
      if (f === 0) v = r;
      else if (f === 1) v = r + a;
      else if (f === 2) v = r + b;
      else if (f === 3) v = r + ((a + b) >> 1);
      else {
        const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c);
        v = r + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      }
      out[o + x] = v & 255;
    }
  }
  return { w, h, bpp, data: out };
}

/**
 * 원본의 빈 줄 메우기: 고도 자료 두 장이 만나는 자리(예: 동경 127도, 북한산)에 0으로 빈 가는 줄이 있어
 * 산 한가운데가 골짜기처럼 꺼졌음 → 양옆이 모두 25m 넘게 높은 6칸 이하의 0 이하 구간만 양옆 높이로 이음.
 */
export function fillHoles(hgt, w, h) {
  const run = (n, at) => {
    for (let i = 0; i < n; i++) {
      if (hgt[at(i)] > 0.5) continue;
      let j = i;
      while (j < n && hgt[at(j)] <= 0.5) j++;
      if (i > 0 && j < n && j - i <= 6) {
        const a = hgt[at(i - 1)], b = hgt[at(j)];
        if (a > 25 && b > 25) for (let k = i; k < j; k++) hgt[at(k)] = a + ((b - a) * (k - i + 1)) / (j - i + 1);
      }
      i = j;
    }
  };
  for (let y = 0; y < h; y++) run(w, (i) => y * w + i);
  for (let x = 0; x < w; x++) run(h, (i) => i * w + x);
}

const tiles = new Map();
async function tile(x, y) {
  const k = `${x}/${y}`;
  if (!tiles.has(k))
    tiles.set(
      k,
      (async () => {
        for (let i = 0; i < 4; i++) {
          try {
            const res = await fetch(TILE(Z, x, y), { signal: AbortSignal.timeout(60000) });
            if (!res.ok) throw new Error(`${res.status}`);
            const t = decodePng(Buffer.from(await res.arrayBuffer()));
            const hgt = new Float32Array(t.w * t.h);
            for (let j = 0; j < t.w * t.h; j++) hgt[j] = t.data[j * t.bpp] * 256 + t.data[j * t.bpp + 1] + t.data[j * t.bpp + 2] / 256 - 32768;
            fillHoles(hgt, t.w, t.h);
            return { w: t.w, h: t.h, hgt };
          } catch (e) {
            if (i === 3) throw e;
            await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
          }
        }
      })(),
    );
  return tiles.get(k);
}

/** 위도·경도 → 높이 (미터) */
export async function heightAt(lat, lon) {
  const n = 2 ** Z;
  const fx = ((lon + 180) / 360) * n;
  const lr = (lat * Math.PI) / 180;
  const fy = ((1 - Math.log(Math.tan(lr) + 1 / Math.cos(lr)) / Math.PI) / 2) * n;
  const tx = Math.floor(fx), ty = Math.floor(fy);
  const t = await tile(tx, ty);
  const px = Math.min(t.w - 1.001, Math.max(0, (fx - tx) * t.w - 0.5)), py = Math.min(t.h - 1.001, Math.max(0, (fy - ty) * t.h - 0.5));
  const x0 = Math.floor(px), y0 = Math.floor(py), dx = px - x0, dy = py - y0;
  const g = (x, y) => t.hgt[y * t.w + x];
  return (g(x0, y0) * (1 - dx) + g(x0 + 1, y0) * dx) * (1 - dy) + (g(x0, y0 + 1) * (1 - dx) + g(x0 + 1, y0 + 1) * dx) * dy;
}

function inPoly(x, z, flat) {
  let c = false;
  for (let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) {
    const xi = flat[i], zi = flat[i + 1], xj = flat[j], zj = flat[j + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/**
 * 지역 높이 격자: [열 수, 행 수, 높이…] (미터, 정수). 열 = 서→동, 행 = 북→남 (앱 좌표 x·z와 같은 방향).
 * @param area areas.json 항목, @param water 바다·호수 다각형 (지역 미터 좌표 [x0,z0,x1,z1,…])
 */
export async function demGrid(area, water = []) {
  const [s, w, n, e] = area.bbox;
  const lat0 = (s + n) / 2;
  const W = (e - w) * 111320 * Math.cos((lat0 * Math.PI) / 180), D = (n - s) * 110540;
  const step = Math.max(18, Math.max(W, D) / 180);
  const cols = Math.round(W / step) + 1, rows = Math.round(D / step) + 1;
  const out = [cols, rows];
  const boxes = water.map((p) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) {
      x0 = Math.min(x0, p[i]);
      x1 = Math.max(x1, p[i]);
      z0 = Math.min(z0, p[i + 1]);
      z1 = Math.max(z1, p[i + 1]);
    }
    return { p, x0, x1, z0, z1 };
  });
  for (let j = 0; j < rows; j++) {
    const lat = n - ((n - s) * j) / (rows - 1);
    const z = -D / 2 + (D * j) / (rows - 1);
    for (let i = 0; i < cols; i++) {
      const lon = w + ((e - w) * i) / (cols - 1);
      const x = -W / 2 + (W * i) / (cols - 1);
      let h = await heightAt(lat, lon);
      if (h < 8 && boxes.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && inPoly(x, z, b.p))) h = 0;
      out.push(Math.max(0, Math.round(h)));
    }
  }
  return out;
}
