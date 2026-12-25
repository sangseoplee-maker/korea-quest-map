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
const PICK: C3 = [0, 0, 0];
/** 씨앗 → 머리·윗옷·바지 고르기와 옷 빛깔. 다섯 중 하나쯤은 사진 속 그 사람 그대로 */
export function lookOf(sex: FolkSex, seed: number, a: Record<string, ArrayLike<number>>) {
  const s = seed + 0.0137, head = Math.floor(h(s, 571.3) * 3);
  PICK[0] = head;
  if (sex === "hf" || sex === "hm") {
    PICK[1] = 0;
    PICK[2] = 9;
    return { ...a, iH: PICK };
  }
  const same = h(s, 233.9) < 0.2, t = same ? head : Math.floor(h(s, 911.7) * 3), b = same ? head : Math.floor(h(s, 1373.1) * 3);
  PICK[1] = t;
  PICK[2] = b;
  const T = TOPS[sex][t], B = PANTS[sex][b];
  return { ...a, iH: PICK, iT: same || h(s, 419.3) < 0.36 ? AS_IS : T[Math.floor(h(s, 677.9) * T.length)], iB: same || h(s, 1019.1) < 0.45 ? AS_IS : B[Math.floor(h(s, 1583.3) * B.length)] };
}

/** 나란히 걷는 짝: 얼굴도 옷도 다른 사람이 되게 씨앗을 고름 */
export function unlike(sex: FolkSex | undefined, a: number, b: number) {
  if (!sex) return b;
  const [h0, t0] = lookOf(sex, a, {}).iH;
  for (let k = 0; k < 8; k++, b = h(b + 0.173, 1)) {
    const q = lookOf(sex, b, {}).iH;
    if (q[0] !== h0 && (q[1] !== t0 || sex[0] === "h")) break;
  }
  return b;
}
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

/** 정점 24바이트 → 속성. aCol = [벌 번호(부위×3 + 사람), 그늘, 재질, 그림 칸] */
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

/** 정점 셰이더: 고르지 않은 벌은 한 점으로 */
export const folkGLSL = `
attribute vec3 iH; attribute vec2 aUv;
bool mine() { float p = floor(aCol.x / 3.0 + 0.01), j = aCol.x - p * 3.0; return abs((p < 0.5 ? iH.x : p < 1.5 ? iH.y : iH.z) - j) < 0.5; }
`;
