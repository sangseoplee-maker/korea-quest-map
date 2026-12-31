/** 행인: 참고 사진 여섯 사람(여 셋·남 셋)의 머리·윗옷·바지를 섞어 입힌 것 (folk.pack + folk-c.webp, scripts/street/folk.py).
 *  모형 묶음(kit)의 사람 종류 이름(KINDS)은 그대로 두고 모형만 갈아 끼움 → 거리·시장·지도 위·디오라마가 같이 씀.
 *  한 덩어리에 머리·윗옷·바지가 세 벌씩 들어 있고, 고르지 않은 것은 셰이더가 한 점으로 접음 (가까운 모형은 벌마다 따로 그림) */
import * as THREE from "three";
import { url, type Lod } from "./assets";

type C3 = [number, number, number];
const lin = (h: string): C3 => {
  const c = new THREE.Color(h);
  return [c.r, c.g, c.b];
};
/** 사진 한 사람 칸 (scripts/street/folkbody.py AW·AH) */
const W = 1024, H = 1152, N = 6;

export type FolkSex = "f" | "m" | "hf" | "hm";
/** 거리 사람 종류 → 어느 모형을 쓰나 */
const WEAR: Record<string, FolkSex> = { p_puffer_m: "m", p_coat_f: "f", p_suit_m: "m", p_puffer_f: "f", p_hoodie_m: "m", p_hanbok_f: "hf", p_robe_m: "hm", p_dress_f: "f", p_tourist_m: "m" };

/** 옷 빛깔: 사진 그대로(null) 아니면 이 가운데 하나로 물들임 */
const TOPS: Record<"f" | "m", C3[][]> = {
  f: [
    ["#e6ddcd", "#8f959c", "#2f3a52", "#cf9f9a", "#6b5a48", "#9fae97", "#33353a"].map(lin), // 골지 카디건
    ["#2b2f3a", "#b9a588", "#6f5f50", "#8d9299", "#3b2f2c", "#d2cabb"].map(lin), // 재킷
    ["#e2ded5", "#9aa0a6", "#2a2c31", "#8fa58f", "#c08a8e", "#4a5f52", "#5d7fae"].map(lin), // 지퍼 윗옷
  ],
  m: [
    ["#23304a", "#8c9095", "#3f4f40", "#6b2f35", "#cfc7b6", "#4a3a30", "#1f2125"].map(lin), // 니트
    ["#5b5f45", "#2b3448", "#8a7a5f", "#26282c", "#7b8288", "#6a4a38"].map(lin), // 겉셔츠
    ["#aab6c6", "#c4c7cb", "#2a2d33", "#e0dbce", "#7f8f7d", "#3a4a66", "#b0a08a"].map(lin), // 맨투맨
  ],
};
const PANTS: Record<"f" | "m", C3[][]> = {
  f: [["#cfc3ae", "#2a2c31", "#6a5c4c", "#8a8f96", "#3a465c"].map(lin), ["#25272d", "#4a4d55", "#7b6a58", "#2c3850"].map(lin), ["#7d97b5", "#3c5272", "#23272f", "#bfc4ca"].map(lin)],
  m: [["#34363b", "#5c5348", "#8b7f6a", "#262c3a"].map(lin), ["#2a2b2e", "#3d4a60", "#6d6250", "#55585c"].map(lin), ["#2f4a6a", "#25303f", "#8296ab", "#1f2125"].map(lin)],
};
const AS_IS: C3 = [-1, 0, 0];
const h = (s: number, k: number) => {
  const v = s * k;
  return v - Math.floor(v);
};
/** 나올 수 있는 머리·윗옷·소품 번호를 좁힘 (시장 상인: 덧옷이 그 윗옷에 맞춰 지어져 있음) */
export interface Only {
  heads?: number[];
  tops?: number[];
  acc?: number[];
}
/** 소품 번호 (folk.pack 넷째 부위, scripts/street/folkwear.py) */
export const ACC = { cap: 0, beanie: 1, bucket: 2, round: 3, horn: 4, sun: 5, mask: 6, /** 막대를 감아쥔 오른손 (griphand.py) */ grip: 7 } as const;
/** 벌 번호: 쥔 손 */
export const GRIP_RUN = 9 + ACC.grip;
/** 오른손에 우산·팻말을 든 걸음인가 (walkers.ts WALK.umb·umbF) */
export const holdsRod = (walk: number) => walk === 6 || walk === 11;
/** 윗옷마다 어울리는 무늬: 0 민무늬 · 1 가는 줄 · 2 넓은 줄 · 3 체크 · 4 가슴 띠 · 5 어깨 배색 · 6 물방울 */
const DESIGN: Record<"f" | "m", number[][]> = { f: [[0, 0, 1, 2, 5], [0, 0, 3, 6], [0, 0, 4, 5, 1]], m: [[0, 0, 1, 2, 4], [0, 3, 3, 6], [0, 0, 5, 4, 1]] };

/** 한 사람의 모습 번호: [머리, 눈매, 코입, 모자, 안경, 마스크, 윗옷, 윗옷 빛깔, 무늬, 바지, 바지 빛깔, 좌우 바꿈, 머리 빛깔] (없음 = -1) */
type Cast = number[];
const cast = (sex: FolkSex, seed: number, only: Only | undefined, o: Cast): Cast => {
  const s = seed + 0.0137, one = (l: number[] | undefined, v: number) => (l ? l[Math.floor(v * l.length)] : Math.floor(v * 3)), can = (k: number) => !only?.acc || only.acc.includes(k), fem = sex === "f" || sex === "hf", robe = sex === "hf" || sex === "hm";
  o[0] = one(only?.heads, h(s, 571.3));
  o[1] = Math.floor(h(s, 1733.9) * 3);
  o[2] = Math.floor(h(s, 2411.7) * 3);
  o[11] = Math.floor(h(s, 3203.1) * 4);
  o[3] = o[4] = o[5] = -1;
  const g0 = h(seed, 87.13); // 셰이더가 머리 빛깔을 고르는 값
  o[12] = g0 < 0.72 ? 0 : g0 < 0.9 ? 1 : 2;
  if (robe) {
    o[6] = 0;
    o[7] = Math.floor(h(s, 677.9) * 8);
    o[8] = 0;
    o[9] = 9;
    o[10] = 0;
    return o;
  }
  const hat = h(s, 2897.3), gl = h(s, 3511.9), k = hat < 0.24 ? (fem ? (o[0] === 2 ? 0 : hat < 0.08 ? 0 : hat < 0.16 ? 1 : 2) : hat < 0.12 ? 0 : hat < 0.2 ? 1 : 2) : -1, g = gl < 0.05 ? 5 : gl < (fem ? 0.15 : 0.2) ? 3 : gl < (fem ? 0.23 : 0.34) ? 4 : -1;
  if (k >= 0 && can(k)) o[3] = k;
  if (g >= 0 && can(g)) o[4] = g;
  if (g !== 5 && h(s, 4099.7) < 0.11 && can(6)) o[5] = 6;
  const S = sex as "f" | "m", t = one(only?.tops, h(s, 911.7)), b = Math.floor(h(s, 1373.1) * 3), T = TOPS[S][t].length, B = PANTS[S][b].length;
  o[6] = t;
  o[7] = h(s, 419.3) < 0.22 ? -1 : Math.floor(h(s, 677.9) * T);
  o[8] = only?.tops ? 0 : DESIGN[S][t][Math.floor(h(s, 5003.3) * DESIGN[S][t].length)];
  o[9] = b;
  o[10] = h(s, 1019.1) < 0.35 ? -1 : Math.floor(h(s, 1583.3) * B);
  return o;
};
const NOW: Cast = [], PICK: C3 = [0, 0, 0], FACE = [0, 0, 0, 0];
/** 씨앗 → 머리·윗옷·바지와 옷 빛깔(iH·iT·iB), 얼굴 섞기·머리 길이·무늬·소품(iF) */
export function lookOf(sex: FolkSex, seed: number, a: Record<string, ArrayLike<number>>, only?: Only) {
  const c = cast(sex, seed, only, NOW), r = h(seed + 0.0137, 4507.1);
  PICK[0] = c[0];
  PICK[1] = c[6];
  PICK[2] = c[9];
  FACE[0] = c[1] + 3 * c[2] + 9 * c[11];
  FACE[1] = c[0] === 0 ? 0.36 + 0.74 * r : 0.62 + 0.5 * r; // 긴 머리·묶은 머리 길이
  FACE[2] = c[8];
  FACE[3] = c[3] + 1 + 8 * Math.max(0, c[4] - 2) + (c[5] > 0 ? 64 : 0);
  if (sex === "hf" || sex === "hm") return { ...a, iH: PICK, iF: FACE };
  return { ...a, iH: PICK, iF: FACE, iT: c[7] < 0 ? AS_IS : TOPS[sex][c[6]][c[7]], iB: c[10] < 0 ? AS_IS : PANTS[sex][c[9]][c[10]] };
}

/** 두 사람이 얼마나 같은 사람으로 보이나 (0 전혀 ~ 3.6 똑같음) */
const alike = (a: Cast, b: Cast) => {
  const hid = a[5] >= 0 || b[5] >= 0, hat = a[3] !== b[3];
  const face = (a[0] === b[0] ? (hat ? 0.35 : a[12] !== b[12] ? 0.6 : 0.9) : 0) + (a[1] === b[1] ? (a[4] !== b[4] ? 0.35 : 0.7) : 0) + (a[2] === b[2] && !hid ? 0.6 : 0) + (a[5] >= 0 && b[5] >= 0 ? 0.4 : 0) + (a[3] >= 0 && !hat ? 0.4 : 0) + (a[4] >= 0 && a[4] === b[4] ? 0.3 : 0);
  const wear = (a[6] === b[6] ? (a[7] === b[7] ? 1 : 0.35) + (a[8] === b[8] ? 0.15 : 0) : 0) + (a[9] === b[9] && a[10] === b[10] ? 0.25 : 0);
  return face + wear;
};
const ONE: Cast = [], TWO: Cast = [];
export interface Seen {
  sex: FolkSex | undefined;
  seed: number;
  /** 떨어진 거리(m) */
  d: number;
  only?: Only;
}
/** 둘레 사람들과 겹치지 않는 씨앗: 여럿 뽑아 가장 다른 사람을 고름. 가까울수록 크게 침. tune = 씨앗 다듬기(상인의 흰머리) */
export function apart(sex: FolkSex | undefined, seed: number, near: Seen[], only?: Only, tune = (s: number) => s, tries = 14) {
  if (!sex || !near.length) return tune(seed);
  let best = seed, low = 1e9;
  for (let k = 0, s0 = seed, s = tune(s0); k < tries; k++, s0 = h(s0 + 0.1731 + k * 0.0371, 1), s = tune(s0)) {
    const a = cast(sex, s, only, ONE);
    let c = 0;
    for (const q of near) if (q.sex && (q.sex === "f" || q.sex === "hf") === (sex === "f" || sex === "hf")) c += alike(a, cast(q.sex, q.seed, q.only, TWO)) ** 2 / (1 + q.d * q.d * 0.02);
    if (c < low) {
      low = c;
      best = s;
    }
  }
  return best;
}
/** 같은 사람으로 보일 만큼 닮았나 */
export const twins = (sex: FolkSex | undefined, a: number, b: number) => !!sex && alike(cast(sex, a, undefined, ONE), cast(sex, b, undefined, TWO)) > 2.05;
/** 거리 사람 종류 이름 → 모형 */
export const sexOf = (k: string): FolkSex | undefined => WEAR[k];

export interface FolkKit {
  tex: THREE.DataArrayTexture;
  lods: Record<FolkSex, Lod[]>;
}

async function photos(tally: { n: number }, aniso: number, to: number, keep: boolean) {
  const r = await fetch(url("folk-c.webp"));
  if (!r.ok) throw new Error(`folk-c.webp ${r.status}`);
  const blob = await r.blob();
  tally.n += blob.size;
  const bmp = await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const w = to, q = Math.round((H * to) / W), cv = document.createElement("canvas");
  cv.width = w;
  cv.height = q;
  const x = cv.getContext("2d", { willReadFrequently: true })!, data = new Uint8Array(w * q * 4 * N);
  for (let i = 0; i < N; i++) {
    x.clearRect(0, 0, w, q);
    x.drawImage(bmp, 0, i * H, W, H, 0, 0, w, q);
    data.set(x.getImageData(0, 0, w, q).data, i * w * q * 4);
  }
  bmp.close();
  const t = new THREE.DataArrayTexture(data, w, q, N);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  if (!keep)
    t.onUpdate = () => {
      (t.image as { data: Uint8Array | null }).data = null as unknown as Uint8Array;
      t.onUpdate = null;
    };
  return t;
}

/** 정점 24바이트 → 속성. aCol = [벌 번호(부위×3 + 사람, 9부터 소품), 그늘, 재질, 그림 칸] */
function geometry(raw: Uint8Array, idx: Uint16Array, sc: number) {
  const n = raw.length / 24, i16 = new Int16Array(raw.buffer, raw.byteOffset, n * 12), u16 = new Uint16Array(raw.buffer, raw.byteOffset, n * 12), i8 = new Int8Array(raw.buffer, raw.byteOffset, n * 24);
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), lim = new Uint8Array(n * 4), uv = new Uint16Array(n * 2), col = new Uint8Array(n * 4);
  for (let k = 0; k < n; k++) {
    const o = k * 24;
    for (let a = 0; a < 3; a++) {
      pos[k * 3 + a] = i16[k * 12 + a] * sc;
      nor[k * 4 + a] = i8[o + 8 + a];
    }
    for (let a = 0; a < 4; a++) lim[k * 4 + a] = raw[o + 12 + a];
    uv[k * 2] = u16[k * 12 + 8];
    uv[k * 2 + 1] = u16[k * 12 + 9];
    col[k * 4] = raw[o + 11] * 3 + raw[o + 20];
    col[k * 4 + 1] = raw[o + 7];
    col[k * 4 + 2] = raw[o + 21];
    col[k * 4 + 3] = raw[o + 6];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true));
  g.setAttribute("aLimb", new THREE.BufferAttribute(lim, 4));
  g.setAttribute("aUv", new THREE.BufferAttribute(uv, 2, true));
  g.setAttribute("aCol", new THREE.BufferAttribute(col, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

type Row = [number, number, [number, number, number, number][]];
async function shapes(tally: { n: number }): Promise<Record<FolkSex, Lod[]>> {
  const r = await fetch(url("folk.pack"));
  if (!r.ok) throw new Error(`folk.pack ${r.status}`);
  const z = await r.blob();
  tally.n += z.size;
  const m = new Uint8Array(await z.slice(0, 2).arrayBuffer());
  const buf = await new Response(m[0] === 0x1f && m[1] === 0x8b ? z.stream().pipeThrough(new DecompressionStream("gzip")) : z).arrayBuffer();
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x4b4c4f46) throw new Error("folk magic");
  const hl = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))) as { s: number; v: number; g: Record<FolkSex, Row[]> };
  const v0 = 8 + hl, i0 = v0 + head.v * 24, bytes = (a: number, n: number) => new Uint8Array(buf, v0 + a * 24, n * 24), ids = (a: number, n: number) => new Uint16Array(buf, i0 + a * 2, n);
  const make = (raw: Uint8Array, runs: { id: number; ix: Uint16Array }[], split: boolean): Lod => {
    const all = new Uint16Array(runs.reduce((s, q) => s + q.ix.length, 0));
    let o = 0;
    for (const q of runs) {
      all.set(q.ix, o);
      o += q.ix.length;
    }
    const g = geometry(raw, all, head.s);
    let at = 0;
    g.userData.runs = runs.map((q) => ({ id: q.id, a: (at += q.ix.length) - q.ix.length, n: q.ix.length })); // 벌마다 번호 자리
    if (split)
      g.userData.parts = runs.map((q) => {
        const p = new THREE.BufferGeometry();
        for (const [k, v] of Object.entries(g.attributes)) p.setAttribute(k, v);
        p.setIndex(new THREE.BufferAttribute(q.ix, 1));
        p.userData.id = q.id;
        return p;
      });
    return { geo: g, tris: all.length / 9, bark: 0 };
  };
  const out = {} as Record<FolkSex, Lod[]>;
  for (const sex of ["f", "m"] as const)
    out[sex] = head.g[sex].map(([a, n, runs], lod) => make(bytes(a, n).slice(), runs.map(([p, j, s, c]) => ({ id: p * 3 + j, ix: ids(s, c).slice() })), lod < 2));
  for (const sex of ["hf", "hm"] as const)
    out[sex] = head.g[sex].map(([a, n, runs], lod) => {
      // 한복: 몸 + 그 성별의 머리 셋 (머리 정점은 앞쪽에 모여 있음)
      const [ha, hn, hr] = head.g[sex === "hf" ? "f" : "m"][lod], heads = hr.filter((q) => q[0] === 0);
      let top = 0;
      for (const [, , s, c] of heads) for (const v of ids(s, c)) if (v > top) top = v;
      top = Math.min(hn, top + 1);
      const raw = new Uint8Array((top + n) * 24);
      raw.set(bytes(ha, top));
      raw.set(bytes(a, n), top * 24);
      return make(raw, [...heads.map(([p, j, s, c]) => ({ id: p * 3 + j, ix: ids(s, c).slice() })), ...runs.map(([p, j, s, c]) => ({ id: p * 3 + j, ix: ids(s, c).map((v) => v + top) }))], lod < 2);
    });
  for (const [k, l] of Object.entries(out)) for (const q of l) for (const g of [q.geo, ...((q.geo.userData.parts as THREE.BufferGeometry[]) ?? [])]) g.userData.folk = k;
  return out;
}

/** 받아서 모형 묶음의 사람 종류 이름에 끼움 */
export async function folkInto(kit: Promise<Map<string, Lod[]>>, tally: { n: number }, aniso: number, keep = false) {
  const small = typeof screen !== "undefined" && Math.min(screen.width, screen.height) < 700;
  const [tex, lods, k] = await Promise.all([photos(tally, aniso, small ? 768 : W, keep), shapes(tally), kit]);
  for (const [name, sex] of Object.entries(WEAR)) k.set(name, lods[sex]);
  return tex;
}

/** 정점 셰이더: 고르지 않은 벌은 한 점으로 + 사람마다 다른 얼굴형·머리 길이 (선 자세의 자리에서) */
export const folkGLSL = `
attribute vec3 iH; attribute vec4 iF; attribute vec2 aUv;
bool mine() {
  bool rod = abs(iG.x - 6.0) < 0.5 || abs(iG.x - 11.0) < 0.5; // 우산·팻말을 들면 펴진 오른손 대신 감아쥔 손
  if (abs(aCol.x - 16.0) < 0.5) return rod;
  if (rod && aCol.z > 0.5 && aCol.z < 1.5 && aLimb.x > 2.5 && aLimb.x < 3.5) return false;
  float p = floor(aCol.x / 3.0 + 0.01), j = aCol.x - p * 3.0;
  if (p > 2.5) {
    float hat = mod(iF.w, 8.0) - 1.0, gl = mod(floor(iF.w / 8.0), 8.0) + 2.0; j = aCol.x - 9.0;
    return abs(j - hat) < 0.5 || (gl > 2.5 && abs(j - gl) < 0.5) || (iF.w > 63.5 && j > 5.5);
  }
  return abs((p < 0.5 ? iH.x : p < 1.5 ? iH.y : iH.z) - j) < 0.5;
}
float gs(float v, float w) { v /= w; return exp(-v * v); }
void warp(inout vec3 p) {
  if (p.y < 1.36 || iG.x < -0.5) return;
  if (aCol.z > 3.5 && aCol.z < 4.5 && p.y < 1.60) { // 늘어뜨린 머리: 단발 ~ 긴 머리
    float d = 1.60 - p.y; vec2 a = p.xz + vec2(0.0, 0.02);
    p.y = 1.60 - d * iF.y;
    if (iH.x < 1.5) p.xz = a * mix(1.0, min(1.0, 0.126 / max(length(a), 0.01) * 0.62 + 0.38), clamp(1.15 - iF.y, 0.0, 1.0) * smoothstep(0.0, 0.10, d)) - vec2(0.0, 0.02);
  }
  bool cap = mod(iF.w, 8.0) > 0.5;
  if (cap && aCol.x < 2.5 && p.y > 1.63) { // 모자 속으로 머리털 눌러 넣기 (folkwear.py CROWN)
    vec3 o = vec3(0.0, 1.672, 0.002), e = (p - o) / vec3(0.088, 0.100, 0.104); e.y = max(e.y, 0.0);
    float k = length(e); if (k > 1.0) { k = mix(1.0, 1.0 / k, smoothstep(1.63, 1.66, p.y)); p.xz = o.xz + (p.xz - o.xz) * k; if (p.y > o.y) p.y = o.y + (p.y - o.y) * k; }
  }
  float w = smoothstep(1.485, 1.545, p.y);
  if (w <= 0.0) return;
  vec4 r = fract(iA.z * vec4(61.3, 97.1, 143.9, 211.7) + 0.13) * 2.0 - 1.0, q = fract(iA.z * vec4(271.3, 317.9, 389.3, 433.1) + 0.37) * 2.0 - 1.0;
  float f = smoothstep(0.02, 0.07, p.z), y = p.y;
  p.x *= 1.0 + w * (0.042 * r.x + f * 0.10 * r.y * gs(y - 1.532, 0.040) + f * 0.035 * q.x * gs(y - 1.585, 0.022)); // 얼굴 너비·턱·광대
  p.y += (y - 1.602) * 0.105 * r.z * smoothstep(1.472, 1.520, y) * smoothstep(1.602, 1.590, y) * f; // 아래 얼굴 길이
  if (!cap) p.y += (y - 1.70) * smoothstep(1.70, 1.73, y) * (q.w * 0.17 + 0.03); // 머리숱 높이
  float n = gs(p.x, 0.017) * gs(y - 1.594, 0.021) * smoothstep(0.085, 0.10, p.z);
  if (aCol.x < 2.5 && iF.w > 63.5) { p.z -= 0.011 * f * smoothstep(1.614, 1.602, y); p.x *= 1.0 - 0.03 * f * smoothstep(1.614, 1.602, y); } // 마스크 속
  else if (aCol.x < 2.5) { p.z += n * 0.0045 * r.w; p.x *= 1.0 + 0.20 * q.y * n; p.x += sign(p.x) * 0.0024 * q.z * gs(abs(p.x) - 0.029, 0.016) * gs(y - 1.632, 0.016) * f; } // 코·눈 사이
}
`;
