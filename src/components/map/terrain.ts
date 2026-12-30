/**
 * 실제 지형 (산·바위가 있는 지역, 지역 데이터의 e 높이 격자 — scripts/lib/dem.mjs, AWS Terrain Tiles)
 *
 * - 격자 높이로 땅 메시를 만들고, 그 위에 녹지·모래사장·시가지·물을 한 장 그림(텍스처)으로 칠함
 *   (납작한 바닥 무늬는 산에 묻히므로 이 지역에선 그림으로 대신)
 * - 가파른 곳은 화강암 바위색(설악산 울산바위·권금성 같은 절벽), 골짜기는 살짝 어둡게, 땅 전체에 잔무늬
 * - 지도 가장자리는 디오라마처럼 흙 단면 벽으로 막음
 */
import * as THREE from "three";
import { season } from "@/lib/season";
import type { AreaData } from "./areaData";

export interface Dem {
  cols: number;
  rows: number;
  hw: number;
  hd: number;
  y: Float32Array; // 메시 높이(미터): 바다 0.2, 땅 = 고도 + 0.55
  fine?: Fine[]; // 촘촘히 다시 깎은 자리
}
/** 큰 격자 칸 [i0, j0]–[i1, j1] 을 n 등분해 다시 깎은 땅 (산비탈에 터를 닦은 건물 등) */
export interface Fine {
  i0: number;
  j0: number;
  i1: number;
  j1: number;
  n: number;
  y: Float32Array;
}

const SEA_Y = 0.2;
export const yOfHeight = (h: number) => (h <= 0 ? SEA_Y : h + 0.55);

export function makeDem(e: number[] | undefined, hw: number, hd: number): Dem | undefined {
  if (!e || e.length < 6) return;
  const [cols, rows] = e;
  if (e.length !== 2 + cols * rows) return;
  const y = new Float32Array(cols * rows);
  for (let k = 0; k < cols * rows; k++) y[k] = yOfHeight(e[2 + k]);
  return { cols, rows, hw, hd, y };
}

const lerp4 = (y: Float32Array, cols: number, fx: number, fz: number) => {
  const i = Math.floor(fx), j = Math.floor(fz), dx = fx - i, dz = fz - j, k = j * cols + i;
  return (y[k] * (1 - dx) + y[k + 1] * dx) * (1 - dz) + (y[k + cols] * (1 - dx) + y[k + cols + 1] * dx) * dz;
};
/** 격자 bilinear 높이 */
export function demHeight(d: Dem, x: number, z: number) {
  const fx = Math.min(d.cols - 1.0001, Math.max(0, ((x + d.hw) / (2 * d.hw)) * (d.cols - 1)));
  const fz = Math.min(d.rows - 1.0001, Math.max(0, ((z + d.hd) / (2 * d.hd)) * (d.rows - 1)));
  for (const f of d.fine ?? []) if (fx > f.i0 && fx < f.i1 && fz > f.j0 && fz < f.j1) return lerp4(f.y, (f.i1 - f.i0) * f.n + 1, (fx - f.i0) * f.n, (fz - f.j0) * f.n);
  return lerp4(d.y, d.cols, fx, fz);
}

/** 네모 자리(x0, z0)–(x1, z1)를 약 m 미터 간격으로 다시 깎음. at(x, z, 원래 메시 높이) → 새 메시 높이. 네모 가장자리는 원래 땅에 이어짐 */
export function refineDem(d: Dem, x0: number, z0: number, x1: number, z1: number, m: number, at: (x: number, z: number, y: number) => number) {
  const cx = (2 * d.hw) / (d.cols - 1), cz = (2 * d.hd) / (d.rows - 1);
  const i0 = Math.max(0, Math.floor((x0 + d.hw) / cx)), i1 = Math.min(d.cols - 1, Math.ceil((x1 + d.hw) / cx)), j0 = Math.max(0, Math.floor((z0 + d.hd) / cz)), j1 = Math.min(d.rows - 1, Math.ceil((z1 + d.hd) / cz));
  if (i1 - i0 < 2 || j1 - j0 < 2) return;
  const n = Math.max(1, Math.round(Math.max(cx, cz) / m)), C = (i1 - i0) * n + 1, R = (j1 - j0) * n + 1, y = new Float32Array(C * R);
  for (let j = 0; j < R; j++)
    for (let i = 0; i < C; i++) {
      const x = -d.hw + (i0 + i / n) * cx, z = -d.hd + (j0 + j / n) * cz, h = lerp4(d.y, d.cols, Math.min(d.cols - 1.0001, i0 + i / n), Math.min(d.rows - 1.0001, j0 + j / n));
      y[j * C + i] = i && j && i < C - 1 && j < R - 1 ? at(x, z, h) : h;
    }
  (d.fine ??= []).push({ i0, j0, i1, j1, n, y });
}

/** 경사 (높이 변화 / 거리, tan) */
export function demSlope(d: Dem, x: number, z: number) {
  const s = Math.max((2 * d.hw) / (d.cols - 1), (2 * d.hd) / (d.rows - 1));
  const gx = (demHeight(d, x + s, z) - demHeight(d, x - s, z)) / (2 * s);
  const gz = (demHeight(d, x, z + s) - demHeight(d, x, z - s)) / (2 * s);
  return Math.hypot(gx, gz);
}

type Pal = { ground: string; green: string; hill: string; water: string; road: string; side: string };

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 값 잡음 (격자 무작위 + bilinear) — 땅 잔무늬용 */
function noiseField(W: number, H: number, cell: number, seed: number) {
  const gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2;
  const g = new Float32Array(gw * gh);
  let s = seed >>> 0;
  for (let i = 0; i < g.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    g[i] = s / 4294967296;
  }
  return (x: number, y: number) => {
    const fx = x / cell, fy = y / cell, i = Math.floor(fx), j = Math.floor(fy), dx = fx - i, dy = fy - j;
    const sx = dx * dx * (3 - 2 * dx), sy = dy * dy * (3 - 2 * dy);
    const ii = ((i % (gw - 1)) + (gw - 1)) % (gw - 1), jj = ((j % (gh - 1)) + (gh - 1)) % (gh - 1); // 격자 밖은 되풀이
    const k = jj * gw + ii;
    return (g[k] * (1 - sx) + g[k + 1] * sx) * (1 - sy) + (g[k + gw] * (1 - sx) + g[k + gw + 1] * sx) * sy;
  };
}

const ZONE: Record<number, string> = { 1: "#d9cdb6", 2: "#d8c4bd", 3: "#c3c7cc", 4: "#e3d69a", 5: "#cbb48d", 6: "#e8d7a8" };

/** 땅 그림: 녹지·모래·시가지·물 + 바위·골짜기 음영·잔무늬 */
function paint(d: Dem, data: AreaData, P: Pal, real: boolean): THREE.CanvasTexture {
  const { hw, hd } = d;
  const k = Math.min(1, 2048 / Math.max(2 * hw, 2 * hd));
  const W = Math.max(64, Math.round(2 * hw * k)), H = Math.max(64, Math.round(2 * hd * k));
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d")!;
  const px = (x: number) => (x + hw) * k, pz = (z: number) => (z + hd) * k;
  const C = (c: string) => new THREE.Color(c);
  const wild = C(P.ground).lerp(C(P.hill), 0.7); // 숲 밖 맨땅·풀
  const forest = C(P.hill).lerp(C("#2f4a2c"), real ? 0.45 : 0.25);
  ctx.fillStyle = `#${wild.getHexString()}`;
  ctx.fillRect(0, 0, W, H);
  const fill = (polys: number[][] | undefined, color: string, start = 0) => {
    if (!polys?.length) return;
    ctx.fillStyle = color;
    for (const p of polys) {
      if (p.length - start < 6) continue;
      ctx.beginPath();
      ctx.moveTo(px(p[start]), pz(p[start + 1]));
      for (let i = start + 2; i + 1 < p.length; i += 2) ctx.lineTo(px(p[i]), pz(p[i + 1]));
      ctx.closePath();
      ctx.fill();
    }
  };
  for (const u of data.u ?? []) if (ZONE[u[0]] && u[0] !== 6) fill([u], `#${C(P.ground).lerp(C(ZONE[u[0]]), 0.6).getHexString()}`, 1);
  fill(data.g, `#${forest.getHexString()}`);
  fill(data.p, "#b7b5ae");
  fill(data.q, "#d8d2c4");
  fill((data.u ?? []).filter((u) => u[0] === 6), ZONE[6], 1);
  // 모래사장 물가 쪽 젖은 모래: 모래사장 안으로만 잘라서 물 가장자리를 짙은 모래색으로 굵게 그은 뒤 물을 덮음
  const beaches = (data.u ?? []).filter((u) => u[0] === 6);
  if (beaches.length && data.w?.length) {
    const path = (p: number[], start: number) => {
      const q = new Path2D();
      q.moveTo(px(p[start]), pz(p[start + 1]));
      for (let i = start + 2; i + 1 < p.length; i += 2) q.lineTo(px(p[i]), pz(p[i + 1]));
      q.closePath();
      return q;
    };
    const clip = new Path2D();
    for (const b of beaches) clip.addPath(path(b, 1));
    ctx.save();
    ctx.clip(clip);
    ctx.lineJoin = "round";
    for (const [lw, col] of [[26, "#cfb47e"], [12, "#b39868"]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(2, lw * k);
      for (const p of data.w) ctx.stroke(path(p, 0));
    }
    ctx.restore();
  }
  fill(data.w, P.water);
  // 화소별: 바위·골짜기 음영·잔무늬
  const img = ctx.getImageData(0, 0, W, H);
  const a = img.data;
  const n1 = noiseField(W, H, 48 * k + 6, 7), n2 = noiseField(W, H, 10 * k + 2, 11), n3 = noiseField(W, H, 3, 13);
  // 높은 산 바위(설악산 울산바위·권금성 같은 화강암)는 밝은 회백색, 바닷가 절벽은 갈색빛
  // 캔버스 화소는 sRGB라 색도 sRGB 값으로 섞음 (THREE.Color 기본값은 선형이라 어둡고 탁해짐)
  const S = (c: string | THREE.Color) => {
    const o = { r: 0, g: 0, b: 0 };
    (typeof c === "string" ? C(c) : c).getRGB(o, THREE.SRGBColorSpace);
    return new THREE.Color(o.r, o.g, o.b);
  };
  const granite = S(real ? "#d6d2c9" : "#e4dfd5"), coastRock = S(real ? "#a3937d" : "#b9a98f"), rockDark = S("#7f7a71");
  // 숲 밖 맨땅도 산 위로 올라가면 숲빛 (설악산·동해안 산은 거의 숲)
  const wildS = S(wild), forestS = S(forest), wild255 = [wildS.r * 255, wildS.g * 255, wildS.b * 255];
  const rock = new THREE.Color();
  // 가을 산: 붉은 단풍·주황·솔숲이 무더기로 섞임
  const fall = season() === "autumn" ? [S("#a8482a"), S("#d08a34"), S("#5f6d3c")] : null;
  const sx = (2 * hw) / W, sz = (2 * hd) / H;
  const wr = S(P.water);
  const isWater = (i: number) => Math.abs(a[i] - wr.r * 255) < 3 && Math.abs(a[i + 1] - wr.g * 255) < 3 && Math.abs(a[i + 2] - wr.b * 255) < 3;
  const step = Math.max((2 * hw) / (d.cols - 1), (2 * hd) / (d.rows - 1));
  for (let y = 0; y < H; y++) {
    const z = -hd + (y + 0.5) * sz;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (isWater(i)) continue;
      const wx = -hw + (x + 0.5) * sx;
      const h = demHeight(d, wx, z);
      if (h <= SEA_Y + 0.01) continue;
      const gx = (demHeight(d, wx + step, z) - demHeight(d, wx - step, z)) / (2 * step);
      const gz = (demHeight(d, wx, z + step) - demHeight(d, wx, z - step)) / (2 * step);
      const slope = Math.hypot(gx, gz);
      // 골짜기(오목)·능선(볼록): 둘레 평균과의 차
      const ring = (demHeight(d, wx + 2 * step, z) + demHeight(d, wx - 2 * step, z) + demHeight(d, wx, z + 2 * step) + demHeight(d, wx, z - 2 * step)) / 4;
      const curv = Math.max(-1, Math.min(1, (ring - h) / 12)); // + 골짜기
      const v = n1(x, y) * 0.55 + n2(x, y) * 0.3 + n3(x, y) * 0.15;
      let r = a[i] / 255, g = a[i + 1] / 255, b = a[i + 2] / 255;
      if (h > 40 && Math.abs(a[i] - wild255[0]) < 2 && Math.abs(a[i + 1] - wild255[1]) < 2 && Math.abs(a[i + 2] - wild255[2]) < 2) {
        const f = smooth(40, 160, h + (v - 0.5) * 60) * 0.92;
        r += (forestS.r - r) * f;
        g += (forestS.g - g) * f;
        b += (forestS.b - b) * f;
      }
      if (fall) {
        const w = 1 - smooth(0.05, 0.2, Math.abs(r - forestS.r) + Math.abs(g - forestS.g) + Math.abs(b - forestS.b));
        // 큰 무더기(n1)로 빛깔이 천천히 바뀌고, 그 위에 나무 한 그루만 한 잔알(n3)이 섞임
        const q = n1(x + 9, y + 40) * 0.5 + n2(x + 31, y) * 0.16 + n3(x + 5, y + 3) * 0.34, t = w * 0.62;
        const f = rock.copy(fall[2]).lerp(fall[1], smooth(0.34, 0.52, q)).lerp(fall[0], smooth(0.5, 0.7, q));
        r += (f.r - r) * t;
        g += (f.g - g) * t;
        b += (f.b - b) * t;
      }
      // 가파른 곳 → 화강암 (잔무늬로 경계를 들쭉날쭉하게)
      const rk = smooth(0.55, 0.95, slope + (v - 0.5) * 0.35);
      if (rk > 0) {
        rock.copy(coastRock).lerp(granite, smooth(60, 380, h));
        const t = 0.35 + 0.65 * n2(x * 1.7, y * 1.7);
        const rr = rock.r * (1 - t * 0.25) + rockDark.r * t * 0.25, rg = rock.g * (1 - t * 0.25) + rockDark.g * t * 0.25, rb = rock.b * (1 - t * 0.25) + rockDark.b * t * 0.25;
        r += (rr - r) * rk;
        g += (rg - g) * rk;
        b += (rb - b) * rk;
      }
      const shade = (1 - 0.16 * Math.max(0, curv) + 0.06 * Math.max(0, -curv)) * (0.9 + 0.2 * v);
      a[i] = Math.min(255, r * shade * 255);
      a[i + 1] = Math.min(255, g * shade * 255);
      a[i + 2] = Math.min(255, b * shade * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 지형 메시 + 가장자리 흙벽 */
export function buildTerrain(d: Dem, data: AreaData, P: Pal, real: boolean) {
  const { cols, rows, hw, hd } = d;
  const geo = new THREE.PlaneGeometry(2 * hw, 2 * hd, cols - 1, rows - 1);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const low = Float32Array.from(d.y);
  // 다시 깎은 자리: 큰 격자는 그 밑으로 가라앉힘
  for (const f of d.fine ?? []) {
    const m = Math.min(...f.y) - 4;
    for (let j = f.j0 + 1; j < f.j1; j++) for (let i = f.i0 + 1; i < f.i1; i++) low[j * cols + i] = m;
  }
  for (let k = 0; k < cols * rows; k++) pos.setY(k, d.y[k]);
  geo.computeVertexNormals();
  for (let k = 0; k < cols * rows; k++) pos.setY(k, low[k]);
  const tex = paint(d, data, P, real);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.96 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  const group = new THREE.Group();
  group.add(mesh);
  for (const f of d.fine ?? []) {
    const C = (f.i1 - f.i0) * f.n + 1, R = (f.j1 - f.j0) * f.n + 1, x0 = -hw + (2 * hw * f.i0) / (cols - 1), z0 = -hd + (2 * hd * f.j0) / (rows - 1), w = (2 * hw * (f.i1 - f.i0)) / (cols - 1), h = (2 * hd * (f.j1 - f.j0)) / (rows - 1);
    const g = new THREE.PlaneGeometry(w, h, C - 1, R - 1).rotateX(-Math.PI / 2).translate(x0 + w / 2, 0, z0 + h / 2);
    const p = g.getAttribute("position") as THREE.BufferAttribute, t = g.getAttribute("uv") as THREE.BufferAttribute;
    for (let k = 0; k < C * R; k++) {
      p.setY(k, f.y[k]);
      t.setXY(k, (p.getX(k) + hw) / (2 * hw), 1 - (p.getZ(k) + hd) / (2 * hd));
    }
    g.computeVertexNormals();
    const q = new THREE.Mesh(g, mat);
    q.receiveShadow = q.castShadow = true;
    group.add(q);
  }
  // 가장자리 단면 벽
  const wall: number[] = [];
  const edge = (pts: [number, number, number][]) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x1, z1, y1] = pts[i], [x2, z2, y2] = pts[i + 1];
      wall.push(x1, y1, z1, x1, 0, z1, x2, 0, z2, x1, y1, z1, x2, 0, z2, x2, y2, z2);
    }
  };
  const X = (i: number) => -hw + (2 * hw * i) / (cols - 1), Z = (j: number) => -hd + (2 * hd * j) / (rows - 1);
  const Y = (i: number, j: number) => d.y[j * cols + i];
  edge(Array.from({ length: cols }, (_, i) => [X(i), Z(0), Y(i, 0)] as [number, number, number]));
  edge(Array.from({ length: cols }, (_, i) => [X(cols - 1 - i), Z(rows - 1), Y(cols - 1 - i, rows - 1)] as [number, number, number]));
  edge(Array.from({ length: rows }, (_, j) => [X(0), Z(rows - 1 - j), Y(0, rows - 1 - j)] as [number, number, number]));
  edge(Array.from({ length: rows }, (_, j) => [X(cols - 1), Z(j), Y(cols - 1, j)] as [number, number, number]));
  const wg = new THREE.BufferGeometry();
  wg.setAttribute("position", new THREE.Float32BufferAttribute(wall, 3));
  wg.computeVertexNormals();
  const wm = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: P.side, roughness: 1, side: THREE.DoubleSide }));
  group.add(wm);
  return { group, mesh, material: mat };
}
