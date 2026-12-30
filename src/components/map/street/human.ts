/** 내 아바타: 진짜 사람 비례의 얼굴(살결·눈·속눈썹)·손·머리카락·옷을 뼈대(gait.ts)로 움직임.
 *  모형·그림은 scripts/street/human.py (바탕 얼굴은 CC0, 특정 인물 아님). 걷기를 시작할 때 한 사람 치만 받음 */
import * as THREE from "three";
import type { AvatarLook } from "@/lib/avatar";
import { OUTFIT_COLORS, REAL_HAIR, faceById, faceOf, hairFor } from "@/lib/avatar";
import { url } from "./assets";
import { fly, type Air } from "./air";
import { BONE, Gait, type GaitIn, HABIT } from "./gait";
import { streetMaterial } from "./lit";

type Sex = "m" | "f";
interface Head {
  n: number;
  k: number;
  o: number[];
  s: number;
  [a: string]: number | number[];
}
interface Body {
  geo: Map<string, THREE.BufferGeometry>;
  rest: THREE.Vector3[];
  hats: Record<string, number[]>;
  hair: THREE.Texture;
  /** 막대를 쥔 손: 손목에서 쥔 자리, 손·아래팔 방향 (왼손 기준, griphand.py) */
  grip?: Meta["grip"];
}
/** 고른 사람의 얼굴: 머리·눈·속눈썹 모형과 피부 그림 */
interface Face {
  geo: Map<string, THREE.BufferGeometry>;
  skin: number[];
  neck?: number[];
  iris: number[];
  skinC: THREE.Texture;
  skinD: THREE.Texture;
}

/** 사진 속 머리 그대로: 앞은 사진에서 떠낸 판, 옆·뒤는 타래 (scripts/street/photohair.py) */
interface Own {
  /** 가닥 그림 (사진 머리끼리 같이 씀) */
  strand: THREE.Texture;
  cards: THREE.BufferGeometry;
  relief: THREE.BufferGeometry;
  tex: THREE.Texture;
  top: number[];
  tip: number[];
  span: number[];
  /** 옆·뒤 겉면으로 얼마나 일찍 넘어가나 */
  turn: number;
}

async function image(f: string, srgb: boolean, aniso: number) {
  const r = await fetch(url(f));
  if (!r.ok) throw new Error(`${f} ${r.status}`);
  const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const t = new THREE.Texture(b as unknown as HTMLImageElement);
  t.flipY = false;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

type Meta = { grip?: { c: number[]; q: number[]; arm: number[] }; turn?: number; bones: [string, number, number, number][]; skin: number[]; neck?: number[]; iris: number[]; hats: Record<string, number[]>; top: number[]; tip: number[]; span: number[] };
/** 조각 묶음 하나 (몸·머리 모양·옷·소품이 따로) */
async function pack(name: string) {
  const r = await fetch(url(`me/${name}.pack`));
  if (!r.ok) throw new Error(`${name} ${r.status}`);
  const z = await r.blob(), m = new Uint8Array(await z.slice(0, 2).arrayBuffer());
  const buf = await new Response(m[0] === 0x1f && m[1] === 0x8b ? z.stream().pipeThrough(new DecompressionStream("gzip")) : z).arrayBuffer();
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x4b51484d) throw new Error("me magic");
  const hl = dv.getUint32(4, true), o = 8 + hl;
  const J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))) as { m: Record<string, Head> } & Meta;
  const geo = new Map<string, THREE.BufferGeometry>();
  for (const [nm, h] of Object.entries(J.m)) {
    const g = new THREE.BufferGeometry(), n = h.n;
    const p = new Uint16Array(buf, o + (h.pos as number), n * 3), P = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) P[i * 3 + a] = h.o[a] + p[i * 3 + a] * h.s;
    g.setAttribute("position", new THREE.BufferAttribute(P, 3));
    const i8 = (k: string, to: string, d = 3) => h[k] !== undefined && g.setAttribute(to, new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(buf, o + (h[k] as number), n * 4), 4), d, 0, true));
    const u8 = (k: string, to: string, norm: boolean) => h[k] !== undefined && g.setAttribute(to, new THREE.BufferAttribute(new Uint8Array(buf, o + (h[k] as number), n * 4), 4, norm));
    i8("nor", "normal");
    i8("tan", "aTan");
    i8("blk", "aBlk");
    u8("col", "aCol", true);
    u8("aux", "aAux", true);
    u8("ji", "skinIndex", false);
    u8("jw", "skinWeight", true);
    if (h.uv !== undefined) g.setAttribute("aUv", new THREE.BufferAttribute(new Uint16Array(buf, o + (h.uv as number), n * 2), 2, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, o + (h.idx as number), h.k), 1));
    geo.set(nm, g);
  }
  return { geo, meta: J as Meta };
}

/** 오른팔·오른손은 왼쪽을 거울로 */
function mirror(src: THREE.BufferGeometry) {
  const g = src.clone();
  for (const k of ["position", "normal"]) {
    const a = g.getAttribute(k);
    for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i));
  }
  const ji = g.getAttribute("skinIndex"), I = g.getIndex()!;
  for (let i = 0; i < ji.count; i++) for (let k = 0; k < 4; k++) if (ji.getComponent(i, k) >= 13) ji.setComponent(i, k, ji.getComponent(i, k) + 3);
  for (let i = 0; i < I.count; i += 3) {
    const t = I.getX(i);
    I.setX(i, I.getX(i + 1));
    I.setX(i + 1, t);
  }
  return g;
}

const bodies = new Map<Sex, Promise<Body>>();
const faces = new Map<string, Promise<Face>>();
const parts = new Map<string, Promise<Map<string, THREE.BufferGeometry>>>();
const owns = new Map<string, Promise<Own>>();
function once<K, V>(m: Map<K, Promise<V>>, k: K, f: () => Promise<V>) {
  let c = m.get(k);
  if (!c) {
    c = f();
    m.set(k, c);
    c.catch(() => m.delete(k));
  }
  return c;
}
const loadBody = (sex: Sex, aniso: number) =>
  once(bodies, sex, async () => {
    const [{ geo, meta }, hair] = await Promise.all([pack(`${sex}-body`), image("me/hair.webp", false, aniso)]);
    for (const nm of ["arm", "hand", "grip"]) if (geo.has(nm)) geo.set(nm + "R", mirror(geo.get(nm)!));
    return { geo, rest: meta.bones.map((b) => new THREE.Vector3(b[1], b[2], b[3])), hats: meta.hats, hair, grip: meta.grip };
  });
const loadFace = (id: string, aniso: number) =>
  once(faces, id, async () => {
    const [{ geo, meta }, skinC, skinD] = await Promise.all([pack(`face-${id}`), image(`me/face-${id}-c.webp`, true, aniso), image(`me/face-${id}-d.webp`, false, aniso)]);
    return { geo, skin: meta.skin, neck: meta.neck, iris: meta.iris, skinC, skinD };
  });
const strands = new Map<string, Promise<THREE.Texture>>();
const loadOwn = (id: string, aniso: number) =>
  once(owns, id, async () => {
    const [{ geo, meta }, tex, strand] = await Promise.all([pack(`own-${id}`), image(`me/own-${id}.webp`, true, aniso), once(strands, "strand", () => image("me/strand.webp", false, aniso))]);
    return { strand, cards: geo.get("cards")!, relief: geo.get("relief")!, tex, top: meta.top, tip: meta.tip, span: meta.span, turn: meta.turn ?? 0 };
  });
const freeOwn = (c: Promise<Own>) =>
  c.then((o) => {
    o.cards.dispose();
    o.relief.dispose();
    o.tex.dispose();
  }).catch(() => 0);
const loadPart = (name: string) => once(parts, name, () => pack(name).then((p) => p.geo));
/** 여러 얼굴을 둘러볼 때 지금 얼굴만 남김 */
export function keepFace(id: string) {
  for (const [k, c] of faces)
    if (k !== id) {
      faces.delete(k);
      c.then((f) => {
        f.geo.forEach((g) => g.dispose());
        f.skinC.dispose();
        f.skinD.dispose();
      }).catch(() => 0);
    }
  for (const [k, c] of owns)
    if (k !== id) {
      owns.delete(k);
      freeOwn(c);
    }
}
/** 그래픽 메모리 비우기 (걸어보기가 끝나고 한참 뒤) */
export function freeHuman() {
  for (const c of bodies.values())
    c.then((b) => {
      b.geo.forEach((g) => g.dispose());
      b.hair.dispose();
    }).catch(() => 0);
  for (const c of faces.values())
    c.then((f) => {
      f.geo.forEach((g) => g.dispose());
      f.skinC.dispose();
      f.skinD.dispose();
    }).catch(() => 0);
  for (const c of parts.values()) c.then((m) => m.forEach((g) => g.dispose())).catch(() => 0);
  for (const c of owns.values()) freeOwn(c);
  owns.clear();
  bodies.clear();
  faces.clear();
  parts.clear();
}

const lin = (h: string) => new THREE.Color(h);
// 꾸미기의 살색·머리색을 실제 사람 빛깔로 (선형 rgb)
const TONES = [[0.7, 0.45, 0.35], [0.61, 0.375, 0.272], [0.47, 0.268, 0.178], [0.29, 0.15, 0.092], [0.145, 0.073, 0.044]];

const HEADV = `
attribute vec4 aAux;
#ifdef BLINK
attribute vec3 aBlk; uniform float uBlink;
#endif
varying vec3 vL; varying vec4 vX;
`;
const BUMP = `
vec3 bumpN(vec3 N, vec3 P, float h){
  vec3 sx = dFdx(P), sy = dFdy(P); vec3 r1 = cross(sy, N), r2 = cross(N, sx); float d = dot(sx, r1);
  vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(d) * N - g + N * 1e-9);
}
`;
// 옷감 자리(m) → (높이 0~1, 골의 어두움)
const KNIT = `
vec2 cable(vec2 p){
  float x = (fract(p.x / 0.058 + 0.5) - 0.5) * 0.058, f = 6.2832 * p.y / 0.066, s = 0.0092 * sin(f), c = cos(f);
  float a = 1.0 - pow((x - s) / 0.0098, 2.0), b = 1.0 - pow((x + s) / 0.0098, 2.0);
  float h = max(sqrt(max(a, 0.0)) * (0.80 + 0.20 * c), sqrt(max(b, 0.0)) * (0.80 - 0.20 * c));
  float e = smoothstep(0.0185, 0.0205, abs(x)), r = 0.42 * abs(sin(3.1416 * (abs(x) - 0.0205) / 0.0042));
  h = mix(h, r, e);
  float st = abs(sin(p.y * 640.0 + abs(fract(p.x * 210.0) - 0.5) * 5.0));
  return vec2(h + 0.10 * st, mix(0.62, 1.06, smoothstep(0.0, 0.75, h)) * (0.90 + 0.12 * st));
}
vec2 plainKnit(vec2 p){ // 메리야스 뜨기: 작은 V가 줄지어
  float u = fract(p.x / 0.0062) - 0.5, v = fract(p.y / 0.0050 + abs(u) * 1.1);
  float h = sqrt(max(1.0 - pow(abs(abs(u) - 0.25) * 4.0, 2.0), 0.0)) * (0.45 + 0.55 * sin(3.1416 * v));
  return vec2(h, mix(0.76, 1.06, smoothstep(0.05, 0.8, h)));
}
vec2 ribs(float x){ float h = abs(sin(3.1416 * x / 0.0056)); return vec2(sqrt(h), mix(0.70, 1.05, smoothstep(0.0, 0.7, h))); }
`;
const PAR = "const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight";
const ARG = "directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight";

const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1), SIDE = new THREE.Vector3(1, 0, 0), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), Q1 = new THREE.Quaternion();
const PIVOT = 0.98; // 몸을 눕힐 때 축이 되는 엉덩이 높이
interface Uni {
  [k: string]: THREE.IUniform;
}

/** 밤에 내 아바타만 살짝 밝히는 빛(보는 쪽 은은하게 + 푸른 윤곽) — 조명을 더하지 않고 발광으로 */
const NIGHT = `
  { float nf = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
    sEmis += uNight * sAO * (pow(diffuseColor.rgb, vec3(0.86)) * vec3(0.082, 0.080, 0.085) * (0.35 + 0.65 * nf) + vec3(0.010, 0.013, 0.020) * pow(1.0 - nf, 3.0)); }
`;

function skinMaterial(b: Face, u: Uni) {
  return streetMaterial(
    {
      key: "me-skin",
      uniforms: { tC: { value: b.skinC }, tD: { value: b.skinD }, ...u },
      vertHead: "#define BLINK\n" + HEADV + "attribute vec2 aUv; varying vec2 vU;",
      vert: "transformed += aBlk * uBlink * 0.015875; vL = position; vX = aAux; vU = aUv;",
      fragHead: "uniform sampler2D tC, tD; uniform vec3 uTone, uHair, uMean; varying vec3 vL; varying vec4 vX; varying vec2 vU; vec3 gN;" + BUMP,
      light: `
void RE_Direct_Skin(${PAR}) {
  RE_Direct_Physical(${ARG});
  // 살 속으로 번지는 빛: 붉은빛일수록 그늘 쪽으로 더 멀리
  float nl = dot(gN, directLight.direction);
  vec3 w = vec3(0.34, 0.13, 0.07);
  vec3 s = clamp((nl + w) / (1.0 + w), 0.0, 1.0); s = s * s * (1.5 - 0.5 * s);
  reflectedLight.directDiffuse += directLight.color * BRDF_Lambert(material.diffuseColor) * max(vec3(0.0), s - max(nl, 0.0)) * vec3(1.0, 0.72, 0.6) * smoothstep(0.0, 0.8, material.diffuseColor.g * 2.4); // 짙은 피부는 덜 번짐
}
#undef RE_Direct
#define RE_Direct RE_Direct_Skin`,
      frag: `
  float plain = step(0.999, vU.x);
  vec3 d = mix(texture2D(tD, vU).rgb, vec3(0.5, 0.0, 0.34), plain);
  vec3 c = mix(texture2D(tC, vU).rgb, uMean * (0.92 + 0.10 * vn(vL.xy * 60.0 + vL.z * 47.0) + 0.06 * vn(vL.yz * 210.0)), plain);
  c *= uTone;
  diffuseColor.rgb = mix(c, uHair * 0.55, d.g);
  sRough = mix(0.66, 0.36, d.b); sSpec = 0.028; sAO = 0.25 + 0.75 * vX.x; sBounce = 0.8;
  sRough = mix(sRough, 0.85, d.g); sSpec *= 1.0 - 0.7 * d.g; // 머리 밑·눈썹은 번들거리지 않게
  sRefl = (0.35 + 0.65 * vX.x) * (1.0 - 0.8 * d.g);
  gN = normal;
  float far = length(vViewPosition);
  if (far < 5.0) normal = bumpN(normal, -vViewPosition, (d.r - 0.5) * 0.0011 * (1.0 - smoothstep(2.0, 5.0, far)));` + NIGHT,
    },
  );
}

function eyeMaterial(u: Uni) {
  return streetMaterial({
    key: "me-eye",
    uniforms: u,
    vertHead: "attribute vec3 aTan; varying vec3 vD; varying vec3 vE;",
    vert: "vD = normal; vE = aTan;",
    fragHead: "uniform vec2 uGaze; uniform vec3 uIris; varying vec3 vD; varying vec3 vE;",
    frag: `
  vec3 e = normalize(vD), g = normalize(vec3(sin(uGaze.x), sin(uGaze.y), 1.0));
  float a = acos(clamp(dot(e, g), -1.0, 1.0)) / 0.50; // 1 = 홍채 가장자리
  vec3 u1 = normalize(cross(vec3(0.0, 1.0, 0.0), g)), u2 = cross(g, u1);
  vec2 q = vec2(dot(e, u1), dot(e, u2));
  float th = atan(q.y, q.x);
  float fw = fwidth(a) + 0.02;
  // 흰자: 구석으로 갈수록 불그레하고 실핏줄
  float cx = abs(vE.x);
  vec3 sc = mix(vec3(0.58, 0.51, 0.455), vec3(0.50, 0.30, 0.25), smoothstep(0.45, 0.85, cx) * 0.8);
  sc *= 1.0 - 0.10 * smoothstep(0.62, 0.72, vn(vec2(th * 7.0, a * 1.7) + 3.0)) * smoothstep(1.2, 2.0, a) * vec3(0.2, 1.0, 1.0);
  // 홍채: 짙은 밤색, 바깥 테, 동공 둘레 밝은 결
  float fib = vn(vec2(th * 14.0, a * 3.0)) * 0.6 + vn(vec2(th * 34.0, a * 6.0)) * 0.4;
  vec3 ir = uIris * (0.45 + 1.1 * fib) * (0.7 + 0.8 * smoothstep(0.95, 0.45, a));
  ir *= 1.0 - 0.80 * smoothstep(0.70, 1.0, a);
  ir += uIris * 0.9 * smoothstep(0.1, -0.6, q.y / 0.3) * smoothstep(1.0, 0.5, a); // 각막에 모인 빛이 아래쪽 홍채를 밝힘
  ir = mix(vec3(0.0015), ir, smoothstep(0.34 - fw, 0.34 + fw, a));
  vec3 c = mix(ir, sc, smoothstep(1.0 - fw * 1.3, 1.0 + fw * 1.3, a));
  // 위 눈꺼풀·속눈썹 그늘
  c *= mix(vec3(1.0), vec3(0.80, 0.56, 0.45), smoothstep(0.08, 0.28, -e.y) * smoothstep(0.98, 1.06, a)); // 아래 눈꺼풀 가까이는 살빛이 돎
  float sh = smoothstep(0.02, 0.30, e.y) * 0.72 + smoothstep(0.12, 0.34, -e.y) * 0.3 + smoothstep(0.55, 0.9, cx) * 0.35;
  c *= 1.0 - clamp(sh, 0.0, 0.85);
  diffuseColor.rgb = c;
  sRough = 0.07; sSpec = 0.035; sAO = 0.9 - 0.6 * clamp(sh, 0.0, 1.0); sRefl = 0.75 * (1.0 - 0.8 * clamp(sh, 0.0, 1.0)) * mix(1.0, 0.25, smoothstep(0.98, 1.04, a)); sF90 = mix(0.5, 0.12, smoothstep(0.98, 1.04, a)); // 흰자에는 하늘빛이 덜 비치게` + NIGHT,
  });
}

/** 사진 얼굴의 눈알: 피부 그림 구석에 담긴 눈 사진 조각을 그대로 (홍채·흰자·속눈썹·눈물 자국까지) */
function photoEyeMaterial(b: Face, u: Uni) {
  return streetMaterial({
    key: "me-eye-photo",
    uniforms: { tC: { value: b.skinC }, ...u },
    vertHead: "attribute vec2 aUv; varying vec2 vU;",
    vert: "vU = aUv;",
    fragHead: "uniform sampler2D tC; uniform vec2 uGaze; varying vec2 vU;",
    frag: `
  vec3 c = texture2D(tC, vU - uGaze * vec2(0.012, -0.006)).rgb;
  diffuseColor.rgb = c;
  sRough = 0.42; sSpec = 0.012; sAO = 0.92; sRefl = 0.05; sF90 = 0.10; // 반짝임은 사진에 이미 있음` + NIGHT,
  });
}

/** paint: 가닥마다 사진에서 읽은 빛깔(aCol)을 씀 */
function hairMaterial(tex: THREE.Texture, u: Uni, paint = false) {
  return streetMaterial(
    {
      key: paint ? "me-hair-photo" : "me-hair",
      uniforms: { tH: { value: tex }, ...u },
      vertHead: "#define BLINK\n" + HEADV + "attribute vec2 aUv; attribute vec3 aTan; uniform vec3 uSway, uSunL; varying vec2 vU; varying vec3 vT;" + (paint ? "attribute vec4 aCol; varying vec3 vP;" : ""),
      vert: "transformed += aBlk * uBlink * 0.015875; vL = position; vX = aAux; vU = aUv;" + (paint ? " vP = pow(aCol.rgb, vec3(2.2));" : ""),
      vertN: "vec3 hT = aTan;",
      vertSkin: `
  #ifdef USE_SKINNING
    hT = (bindMatrixInverse * skinMatrix * bindMatrix * vec4(hT, 0.0)).xyz;
  #endif
  transformed += uSway * aAux.x * aAux.x * (0.75 + 0.5 * aAux.z) * step(aAux.w, 0.002 + step(0.006, aAux.w)); vT = (modelViewMatrix * vec4(hT + vec3(0.0, -1e-4, 0.0), 0.0)).xyz;`,
      vertEnd: "transformed += uSunL * 0.05; // 타래끼리는 그늘지지 않게 (그림자만 해 쪽으로 당겨 봄)",
      fragHead: "uniform sampler2D tH; uniform vec3 uHair, uTip; uniform vec2 uSpan; uniform vec3 uHat; varying vec3 vL; varying vec4 vX; varying vec2 vU; varying vec3 vT; vec3 gT; float gS; float gA;" + (paint ? "varying vec3 vP; uniform vec4 uDye;" : ""),
      light: `
uniform vec3 uShine;
void RE_Direct_Hair(${PAR}) {
  vec3 L = directLight.direction, V = geometryViewDir, H = normalize(L + V + geometryNormal * 1e-3);
  float nl = dot(geometryNormal, L), tl = dot(gT, L);
  float df = mix(clamp(nl * 0.75 + 0.25, 0.0, 1.0), sqrt(max(0.0, 1.0 - tl * tl)), 0.3) * smoothstep(-0.35, 0.25, nl);
  reflectedLight.directDiffuse += directLight.color * BRDF_Lambert(material.diffuseColor) * df * gA;
  // 결 따라 도는 윤기 두 줄: 겉(흰빛)·속(머리빛)
  vec3 t1 = normalize(gT + geometryNormal * (-0.10 + gS * 0.14)), t2 = normalize(gT + geometryNormal * (0.10 + gS * 0.20));
  float a1 = dot(t1, H), a2 = dot(t2, H);
  float s1 = pow(max(0.0, 1.0 - a1 * a1), 75.0), s2 = pow(max(0.0, 1.0 - a2 * a2), 14.0);
  reflectedLight.directSpecular += directLight.color * smoothstep(-0.1, 0.35, nl) * gA * (vec3(0.050) * s1 + uShine * 0.13 * s2);
}
#undef RE_Direct
#define RE_Direct RE_Direct_Hair`,
      frag: `
  float shell = step(0.0045, vX.w), lash = step(0.002, vX.w) * (1.0 - shell);
  if (uHat.z > 0.5 && lash < 0.5 && (vX.x < 0.03 || vL.z > -0.128 || uHat.z > 1.5) && vL.y - 1.632 - uHat.x - uHat.y * vL.z > -0.003) discard;
  float a = 1.0, tone = 0.5;
  if (shell < 0.5) {
    vec4 t = texture2D(tH, vU);
    float px = length(fwidth(vU) * vec2(1024.0, 512.0));
    float fr = smoothstep(1.0, 5.0, px);
    a = mix(clamp((t.r - 0.42) / max(fwidth(t.r), 0.05) + 0.5, 0.0, 1.0), clamp(t.r * 1.7, 0.0, 1.0), fr);
    if (lash > 0.5) a = clamp(t.r * 1.3, 0.0, 1.0) * mix(1.0, 0.62, smoothstep(0.2, 1.0, vU.y)) * vX.y * step(vU.y, 0.99);
    else a *= smoothstep(0.0, 0.24, vU.y + (t.g - 0.5) * 0.22); // 뿌리는 올올이 돋아남 (겹친 타래의 시작이 비늘처럼 안 보이게)
    if (a < 0.08) discard;
    tone = t.g;
  } else {
    vec3 cr = cross(normalize(vT + vec3(0.0, 1e-5, 0.0)), normal);
    float s = dot(-vViewPosition, cr) * 900.0;
    tone = 0.12 + 0.55 * vn(vec2(s, vL.y * 14.0)) + 0.25 * (vn(vec2(s * 0.23, vL.y * 5.0)) - 0.5);
  }
  diffuseColor.a = a;
  gT = normalize(vT + vec3(0.0, 1e-5, 0.0));
  gS = tone - 0.5 + (vX.z - 0.5) * 0.2;
  gA = mix(0.25, 1.0, vX.y) * (1.0 - 0.25 * shell);
  float root = lash > 0.5 ? 0.35 : mix(0.82, 1.0, smoothstep(0.0, 0.4, vU.y + shell));
  ${paint ? "diffuseColor.rgb = mix(vP, uDye.rgb * dot(vP, vec3(0.2126, 0.7152, 0.0722)), uDye.w) * (0.62 + 0.76 * tone) * vX.y;" : "diffuseColor.rgb = mix(uTip, uHair, smoothstep(uSpan.x, uSpan.y, vL.y)) * (0.55 + 0.8 * tone) * (0.9 + 0.2 * vX.z) * root * mix(0.45, 1.0, vX.y);"}
  if (lash > 0.5) { diffuseColor.rgb = vec3(0.006, 0.004, 0.003); gA = 0.2; }
  sRough = 0.52; sSpec = 0.03; sF90 = 0.25; sAO = 0.2 + 0.8 * vX.y; sRefl = 0.55 * vX.y; sBounce = 0.6;` + NIGHT,
    },
    { side: THREE.DoubleSide, alphaToCoverage: true },
  );
}

/** 사진에서 떠낸 앞머리: 결·빛깔이 사진 그대로. 머리색을 바꾸면 밝기는 두고 빛깔만 */
function reliefMaterial(o: Own, u: Uni, soft: boolean) {
  const m = streetMaterial(
    {
      key: soft ? "me-relief-soft" : "me-relief",
      uniforms: { tO: { value: o.tex }, uTurn: { value: o.turn }, ...u },
      vertHead: HEADV + "attribute vec2 aUv; uniform vec3 uSway; varying vec2 vU; varying float vF, vS;",
      vert: "vL = position; vX = aAux; vU = aUv;\n  vec3 cm = cameraPosition - modelMatrix[3].xyz - vec3(0.0, 1.65, 0.0); vF = dot(normalize(cm), normalize(modelMatrix[2].xyz)); vS = dot(cm, modelMatrix[0].xyz);",
      vertSkin: "transformed += uSway * aAux.x * aAux.x * 1.1;",
      fragHead: "varying float vF, vS; uniform float uTurn; uniform sampler2D tO; uniform vec4 uDye; uniform vec3 uHat; varying vec3 vL; varying vec4 vX; varying vec2 vU;",
      frag: `
  if (uHat.z > 0.5 && (vX.x < 0.03 || vL.z > -0.128 || uHat.z > 1.5) && vL.y - 1.632 - uHat.x - uHat.y * vL.z > -0.003) discard;
  bool far = vL.x * vS < 0.0 && vF < 0.62 && vF > 0.40; // 옆에서 볼 때 먼 쪽 어깨 앞으로 늘어진 머리
  if (!gl_FrontFacing && vX.z > 0.75 && !far) discard; // 앞 판은 뒤에서 안 보임 (옆·뒤 겉면이 이어받음)
  vec4 t = texture2D(tO, vU);
  if (!gl_FrontFacing) t.rgb *= vX.z > 0.75 ? 0.95 : 0.35; // 겉면 안쪽은 그늘
  float a;
  // 앞에서는 앞 사진 판, 옆·뒤로 돌아가면 옆·뒤 사진을 입힌 겉면으로 (둘이 겹치는 동안에는 둘 다)
  // 유리처럼 비치며 겹치지 않게, 가닥 모양으로 갈라지며 바뀜
  float q = 0.55 * vn(vec2((vL.x + vL.z * 0.6) * 620.0, vL.y * 26.0)) + 0.45 * vn(vec2((vL.x + vL.z * 0.6) * 190.0 + 7.0, vL.y * 11.0));
  a = t.a * smoothstep(q * 0.8, q * 0.8 + 0.12, vX.w);
  if (vX.z > 0.75) {
    float front = smoothstep(q - 0.06, q + 0.06, (vF - 0.53 - uTurn) / 0.05 * 1.12 - 0.06);
    a = mix(a, smoothstep(q * 0.6, q * 0.6 + 0.3, a), smoothstep(0.93, 0.85, vF)); // 비스듬히 보면 흐린 자리도 가닥으로
    a = max(a * front, far ? smoothstep(0.45, 0.62, a) * smoothstep(1.592, 1.580, vL.y) * step(0.40, vF) : 0.0);
  } else {
    float gone = smoothstep(0.26, 0.46, clamp((0.5 - vX.z) / 0.2, 0.0, 1.0) * smoothstep(0.60 + uTurn, 0.66 + uTurn, vF));
    a *= 1.0 - smoothstep(q - 0.05, q + 0.05, gone * 1.12 - 0.06);
  }
  ${soft ? "if (a < 0.03 || a >= 0.80) discard;" : "if (a < 0.80) discard;"}
  diffuseColor.a = a;
  float lu = dot(t.rgb, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = mix(t.rgb, uDye.rgb * lu, uDye.w);
  sRough = 0.62; sSpec = 0.02; sF90 = 0.2; sAO = 1.0; sRefl = 0.35; sBounce = 0.6;` + NIGHT,
    },
    { side: THREE.DoubleSide, transparent: soft, depthWrite: !soft },
  );
  // 가장자리 잔머리는 뒤에 반투명으로 (화면의 불투명도는 그대로 두고 빛깔만 섞음)
  if (soft) Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  return m;
}

/** 솔기 자리 (옷을 지은 자세): 소매를 단 줄, 옆선, 등 어깨판 */
const SEAM = `
float lineAt(float d){ return 1.0 - smoothstep(0.0008, 0.0024 + fwidth(d), abs(d)); }
float seamAt(vec3 p, float yoke){
  float x = abs(p.x), a = dot(vec2(x - 0.186, p.y - 1.425), vec2(0.88, -0.475));
  float s = lineAt(a) * step(1.17, p.y) * step(0.12, x);
  if (yoke > 0.5) s = max(s, max(lineAt(p.y - 1.392) * step(p.z, -0.02), lineAt(p.y - 1.386) * 0.6 * step(p.z, -0.02)) * step(a, 0.0));
  return s;
}
`;

function clothMaterial(u: Uni) {
  return streetMaterial(
    {
      key: "me-cloth",
      uniforms: u,
      vertHead: "attribute vec4 aAux, aCol; attribute vec2 aUv; varying vec2 vU; uniform vec3 uSway; uniform vec3 uLeg[6]; varying vec3 vL; varying vec4 vX; varying vec4 vC;",
      vert: "vL = position; vX = aAux; vC = aCol; vU = aUv * 2.0 - vec2(0.6, 0.2);",
      vertSkin: `
  if (aAux.x > 0.01 || aAux.y > 0.01) { // 치마·긴 옷자락: 다리에 밀리고 바람에 뒤처짐
    transformed += vec3(uSway.x, 0.0, uSway.z) * aAux.y * 1.1;
    // 그 높이에서 두 다리를 감싸는 둘레 밖으로 (다리가 천을 뚫지 않게)
    vec2 c0 = (uLeg[0].xz + uLeg[3].xz) * 0.5, dv = transformed.xz - c0;
    float ro = length(dv), su = 0.0; dv /= max(ro, 1e-3);
    for (int i = 0; i < 2; i++) {
      vec3 A = uLeg[i * 3], K = uLeg[i * 3 + 1], F = uLeg[i * 3 + 2];
      float y = transformed.y, th = clamp((A.y - y) / max(A.y - K.y, 0.05), 0.0, 1.0), sh = clamp((K.y - y) / max(K.y - F.y, 0.05), 0.0, 1.0);
      vec3 c = y > K.y ? mix(A, K, th) : mix(K, F, sh);
      float rr = y > K.y ? mix(0.105, 0.078, th) : mix(0.078, 0.062, sh);
      rr += 0.085 * exp(-pow((y - F.y + 0.01) / 0.10, 2.0)); // 신발
      su = max(su, dot(c.xz - c0, dv) + rr + 0.012);
    }
    float d = su - ro, push = d > 0.05 ? d : d > -0.05 ? (d + 0.05) * (d + 0.05) * 5.0 : 0.0;
    transformed.xz += dv * push * aAux.x;
  }`,
      fragHead: "uniform vec3 uTop, uBot, uAcc, uTone, uNeck; varying vec3 vL; varying vec4 vX; varying vec4 vC; varying vec2 vU;" + BUMP + KNIT + SEAM,
      frag: `
  float ti = floor(vC.a * 255.0 + 0.5), mt = floor(vX.w * 255.0 + 0.5);
  float ao = vX.z;
  vec3 t = ti < 0.5 ? vec3(1.0) : ti < 1.5 ? uTop : ti < 2.5 ? uBot : ti > 4.5 ? uAcc : uNeck * uTone;
  vec3 c = pow(vC.rgb, vec3(2.2)) * t;
  float d = length(vViewPosition), near = 1.0 - smoothstep(1.5, 6.0, d);
  float h = 0.0; sRough = 0.9; sSpec = 0.035;
  bool cloth = (mt < 1.5 || mt > 3.5) && !(ti > 3.5 && ti < 4.5);
  if (cloth) {
    // 올 결 + 큰 주름 + 팔꿈치·무릎·허리 잔주름
    vec3 q = vL;
    float w1 = vn(vec2(q.x * 7.0 + q.z * 5.0, q.y * 15.0) + 4.0) , w2 = vn(vec2(q.x * 21.0 - q.z * 17.0, q.y * 38.0));
    float j = exp(-pow((q.y - 1.13) / 0.075, 2.0)) * step(0.19, abs(q.x)) + exp(-pow((q.y - 0.52) / 0.07, 2.0)) + exp(-pow((q.y - 0.13) / 0.05, 2.0)) + 0.6 * exp(-pow((q.y - 0.95) / 0.06, 2.0));
    h = 0.0045 * w1 + (0.0016 + 0.0030 * j) * (1.0 - abs(2.0 * w2 - 1.0));
    float weave = mt > 0.5 ? vn(vec2((q.x + q.z) * 900.0, q.y * 260.0)) : vn(q.xy * 620.0 + q.z * 410.0);
    c *= 1.0 + (weave - 0.5) * (mt > 0.5 ? 0.42 : 0.26) * near + (vn(q.xy * 6.0 + q.z * 5.0) - 0.5) * 0.10;
    if (mt > 0.5 && ti > 1.5) c *= 0.86 + 0.42 * smoothstep(0.55, 0.9, vn(q.xy * vec2(9.0, 4.0) + q.z * 6.0)) * smoothstep(0.35, 0.8, q.y); // 물 빠진 바지
    if (mt > 3.5 && mt < 5.5) { // 꽈배기 니트(4: 앞판만 꽈배기, 옆·등·소매는 민무늬)·골지(5)
      float cb = smoothstep(0.02, 0.035, vL.z) * smoothstep(0.128, 0.120, abs(vL.x)) * step(1.0, vL.y - 0.02);
      vec2 k = mt < 4.5 ? mix(plainKnit(vU) * vec2(0.42, 1.0), cable(vU), cb) : ribs(vU.x);
      float fd = 1.0 - smoothstep(0.0012, 0.0045, fwidth(vU.x));
      h += (k.x * (mt < 4.5 ? 0.0052 : 0.0016)) * fd; c *= mix(1.0, k.y, mix(0.55, 1.0, fd));
    } else if (mt > 7.5) { // 맨투맨: 여러 빛깔 실이 섞인 회색
      float m1 = vn(vec2(vL.x * 700.0 + vL.z * 500.0, vL.y * 210.0)), m2 = vn(vec2(vL.x * 160.0 - vL.z * 130.0, vL.y * 60.0));
      c *= 1.0 + ((m1 - 0.5) * 0.34 + (m2 - 0.5) * 0.16) * near;
      float s2 = seamAt(vL, 0.0); c *= 1.0 - 0.32 * s2; h -= 0.0018 * s2;
    } else if (mt > 6.5) { // 물 빠진 면 능직: 솔기는 옅고 접힌 데는 짙게
      c *= 1.0 + (abs(sin((vL.x * 1.0 + vL.y * 1.4 + vL.z) * 2600.0)) - 0.6) * 0.14 * near;
      c *= 0.90 + 0.22 * vn(vec2(vL.x * 9.0 + vL.z * 7.0, vL.y * 5.0));
      float s2 = seamAt(vL, 1.0); c *= 1.0 - 0.38 * s2; h -= 0.0016 * s2;
    } else if (mt > 5.5) { // 리넨
      float l1 = vn(vec2(vU.x * 1500.0, vU.y * 90.0)), l2 = vn(vec2(vU.x * 90.0, vU.y * 1500.0));
      c *= 1.0 + (l1 + l2 - 1.0) * 0.26 * near; h += 0.0022 * (1.0 - abs(2.0 * vn(vec2(q.x * 13.0 + q.z * 9.0, q.y * 24.0) + 9.0) - 1.0));
    }
    sF90 = 0.6;
  } else if (mt > 1.5 && mt < 2.5) { sRough = 0.55; sSpec = 0.04; c *= 0.9 + 0.2 * vn(vL.xz * 90.0); c *= mix(0.45, 1.0, smoothstep(0.002, 0.02, vL.y)); }
  else if (mt > 2.5 && mt < 3.5) { sRough = 0.22; sSpec = 0.06; }
  else { sRough = 0.5; sSpec = 0.028; }
  if (cloth && near > 0.0) normal = bumpN(normal, -vViewPosition, h * near);
  sAO = 0.3 + 0.7 * ao; c *= mix(0.55, 1.0, ao); sBounce = 0.9;
  // 옷감 테두리에 살짝 도는 솜털 빛
  float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
  if (cloth) c *= 1.0 + (mt > 5.5 && mt < 7.5 ? 0.15 : 0.7) * fr;
  diffuseColor.rgb = c;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.62, uWet * 0.6 * step(0.5, float(cloth)));` + NIGHT,
    },
    { side: THREE.DoubleSide },
  );
}

/** 꾸미기 → 얼굴·남녀 몸·머리·옷 */
export function pickBody(l: AvatarLook | null): { sex: Sex; face: string; skin: number; hair: string; own: boolean; outfit: string } {
  const f = faceOf(l), male = f.sex === "m", o = l?.outfit ?? "hoodie";
  const outfit = o === "hanbok" ? (male ? "robe" : "hanbok") : male && o === "dress" ? "tee" : o;
  const hair = hairFor(f, l?.hair);
  return { sex: f.sex, face: f.id, skin: f.skin, hair, own: !!f.own && hair === f.hair, outfit };
}

export class Human {
  group = new THREE.Group();
  gait: Gait;
  private bones: THREE.Bone[];
  private legs = Array.from({ length: 6 }, () => new THREE.Vector3());
  private u: Uni;
  private mats: THREE.Material[] = [];
  private own: THREE.BufferGeometry[] = [];
  private skel: THREE.Skeleton;

  /** 파일만 미리 받아 둠 (받아 둔 것은 load가 다시 씀) */
  static warm(look: AvatarLook, aniso: number) {
    const p = pickBody(look);
    void Promise.all([loadBody(p.sex, aniso), loadFace(p.face, aniso), p.own ? loadOwn(p.face, aniso) : null, loadPart(`${p.sex}-o_${p.outfit}`)]).catch(() => 0);
  }
  static async load(look: AvatarLook | null, aniso: number, bag = false) {
    const p = pickBody(look), hat = look?.hat ?? "none", acc = look?.acc ?? "none";
    const names = [...(p.own ? [] : ["hair_" + p.hair]), "o_" + p.outfit];
    if (hat !== "none") names.push("x_" + hat);
    if (acc === "glasses" || acc === "camera" || acc === "backpack") names.push("x_" + acc);
    if (bag && acc !== "backpack") names.push("x_sling"); // 쿠폰을 담는 작은 가방
    const [b, f, o, ...g] = await Promise.all([loadBody(p.sex, aniso), loadFace(p.face, aniso), p.own ? loadOwn(p.face, aniso) : null, ...names.map((n) => loadPart(`${p.sex}-${n}`))]);
    const extra = names.map((n, i): [string, THREE.BufferGeometry] => [n, [...g[i].values()][0]]);
    // 배낭·사진기·작은 가방의 끈은 옷 묶음에 옷마다 맞춰 들어 있음
    const worn = g[names.indexOf("o_" + p.outfit)];
    for (const n of names) {
      const s = n.startsWith("x_") && worn.get("s_" + n.slice(2));
      if (s) extra.push(["s_" + n.slice(2), s]);
    }
    return new Human(b, f, o, look, p, extra);
  }

  private constructor(b: Body, f: Face, o: Own | null, look: AvatarLook | null, { sex, outfit, skin: own, hair, face }: ReturnType<typeof pickBody>, extra: [string, THREE.BufferGeometry][]) {
    this.gait = new Gait(b.rest);
    // 한복 치마는 잔걸음으로 (보폭이 크면 치마가 기울고 신발이 비어져 나옴)
    if (b.grip && b.geo.has("gripR")) {
      const { c, q, arm: a } = b.grip; // 왼손 값을 거울로
      this.gait.rod = { c: new THREE.Vector3(-c[0], c[1], c[2]), hand: new THREE.Quaternion(q[0], -q[1], -q[2], q[3]), arm: new THREE.Quaternion(a[0], -a[1], -a[2], a[3]) };
    }
    this.gait.mod = sex === "f" && outfit === "hanbok" ? { ...HABIT.f, list: 0.6, cad: 1.16 } : HABIT[sex];
    this.pack = look?.acc === "backpack";
    this.lid = faceById(face)?.own ? 0 : 0.13; // 사진에서 옮긴 얼굴은 눈매가 이미 그대로
    this.bones = b.rest.map((r) => {
      const o = new THREE.Bone();
      o.position.copy(r);
      this.group.add(o);
      return o;
    });
    this.skel = new THREE.Skeleton(this.bones, b.rest.map((r) => new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z)));
    // 피부 그림은 그 얼굴의 원래 살빛으로 그려져 있음 → 살색을 바꿨을 때만 그 비율로
    const tone = TONES[look?.skin ?? own] ?? TONES[own], from = TONES[own];
    // 머리색: 사진 머리는 그 사람 원래 빛깔 그대로, 다른 색을 고르면 물들임
    const dye = !o || (look && look.hairColor !== faceById(face)!.hairColor), pickC = lin(REAL_HAIR[look?.hairColor ?? 0] ?? REAL_HAIR[0]);
    const hc = dye ? pickC : new THREE.Color(...(o!.top as [number, number, number])).multiplyScalar(1.15), tip = dye ? pickC.clone() : new THREE.Color(...(o!.tip as [number, number, number])).multiplyScalar(1.15);
    const lu = o ? (o.top[0] + o.tip[0]) * 0.1063 + (o.top[1] + o.tip[1]) * 0.3576 + (o.top[2] + o.tip[2]) * 0.0361 : 1;
    const cloth = (i: number, sat: number, light: number) => {
      if (i >= 8) return lin(OUTFIT_COLORS[i] ?? "#2f3542"); // 사진 옷 빛깔은 그대로
      const c = lin(OUTFIT_COLORS[i] ?? "#2f3542"), h = { h: 0, s: 0, l: 0 };
      c.getHSL(h);
      return c.setHSL(h.h, h.s * sat, Math.min(0.72, h.l * light));
    };
    const oc = look?.outfitColor ?? 7, top = outfit === "suit" && oc === 7 ? lin("#262b36") : cloth(oc, 0.6, 0.66);
    const bot = outfit === "suit" ? top.clone().multiplyScalar(0.92) : outfit === "hanbok" ? lin("#34406e") : outfit === "dress" ? top.clone() : lin((outfit === faceById(face)?.wear[0] && faceById(face)?.pants) || (PANTS[outfit] ?? "#35425a"));
    const hat = look?.hat ?? "none", hp = b.hats[hat];
    this.u = {
      uTone: { value: new THREE.Vector3(tone[0] / from[0], tone[1] / from[1], tone[2] / from[2]) },
      uMean: { value: new THREE.Vector3(...f.skin) },
      uNeck: { value: new THREE.Vector3(...(f.neck ?? f.skin)) },
      uHair: { value: hc },
      uTip: { value: tip },
      uSpan: { value: new THREE.Vector2(...(o?.span ?? [0, 1])) },
      uDye: { value: new THREE.Vector4(pickC.r / lu, pickC.g / lu, pickC.b / lu, dye ? 1 : 0) },
      uShine: { value: o && !dye ? hc.clone().multiplyScalar(2.2).lerp(new THREE.Color(0.2, 0.19, 0.18), 0.4) : hc.clone().lerp(new THREE.Color(0.35, 0.24, 0.17), 0.45) },
      uIris: { value: new THREE.Color(...(f.iris as [number, number, number])) },
      uHat: { value: hp ? new THREE.Vector3(hp[0], hp[1], hat === "gat" ? 2 : 1) : new THREE.Vector3() },
      uBlink: { value: 0 },
      uGaze: { value: this.gait.gaze },
      uSway: { value: this.gait.sway },
      uSunL: { value: new THREE.Vector3(0, 1, 0) },
      uLeg: { value: this.legs },
      uTop: { value: top },
      uBot: { value: bot },
      uAcc: { value: hat === "cap" || hat === "beanie" ? cloth((oc + 3) % 8, 0.35, 0.45) : lin("#2b3138") },
    };
    const skin = skinMaterial(f, this.u), eye = f.geo.get("eye")?.hasAttribute("aUv") ? photoEyeMaterial(f, this.u) : eyeMaterial(this.u), hm = hairMaterial(b.hair, this.u), cm = clothMaterial(this.u);
    this.mats = [skin, eye, hm, cm];
    const add = (n: string, m: THREE.Material, shadow = true) => {
      const g = (n === "own" ? o!.cards : n === "relief" ? o!.relief : f.geo.get(n) ?? b.geo.get(n)) ?? extra.find((e) => e[0] === n)![1];
      const s = new THREE.SkinnedMesh(g, m);
      s.bind(this.skel, new THREE.Matrix4());
      s.frustumCulled = false;
      s.castShadow = shadow;
      s.receiveShadow = true;
      s.name = n;
      this.group.add(s);
      return s;
    };
    add("head", skin);
    if (this.gait.rod) (this.fist = add("gripR", skin)).visible = false;
    for (const n of BARE.includes(outfit) ? ["hand", "arm"] : ["hand"]) {
      if (n === "arm" && outfit === "shirt")
        for (const r of ["arm", "armR"]) {
          const g = belowRoll(b.geo.get(r)!, b.rest);
          this.own.push(g);
          extra.push(["cut" + r, g]);
          add("cut" + r, skin);
        }
      else {
        add(n, skin);
        const r = add(n + "R", skin);
        if (n === "hand") this.palm = r;
      }
    }
    add("eye", eye, false);
    if (f.geo.has("lash")) add("lash", hm, false); // 사진 얼굴은 속눈썹도 사진에 있음
    if (f.geo.has("hoop")) add("hoop", cm); // 고리 귀걸이
    // 머리 위에 얹는 것(화관·머리띠·왕관)은 풍성한 머리일수록 밖으로 밀어 파묻히지 않게
    if (o) {
      const paint = o.cards.hasAttribute("aCol");
      const cards = paint ? hairMaterial(o.strand, this.u, true) : hm;
      if (paint) this.mats.push(cards);
      add("own", cards);
      for (const soft of [false, true]) {
        const rm = reliefMaterial(o, this.u, soft);
        this.mats.push(rm);
        add("relief", rm, !soft);
      }
    }
    const puff = PUFF["hair_" + hair] ?? 0;
    for (const e of extra) {
      if (e[0].startsWith("cut")) continue;
      if ((puff || e[0] === "x_crown") && ON_TOP.includes(e[0])) this.own.push((e[1] = pushOut(e[1], e[0] === "x_crown" ? 0 : puff, puff)));
      add(e[0], e[0].startsWith("hair_") ? hm : cm);
    }
    this.group.name = "me";
  }

  /** 오른손: 편 손과 막대를 감아쥔 손 가운데 하나만 보임 */
  private palm: THREE.Object3D | null = null;
  private fist: THREE.Object3D | null = null;
  /** 나는 동안 걸음 셈에 넘기는 제자리 */
  private still: GaitIn | null = null;
  /** sun: 해 쪽 (세계) */
  update(dt: number, p: GaitIn & { hide?: boolean; air?: Air | null }, ground: (x: number, z: number) => number, umbrella: boolean, sun: THREE.Vector3) {
    const g = this.gait, B = BONE, root = p.air?.root;
    g.dip = p.air?.dip ?? 0;
    if (root) {
      // 나는 동안: 걸음 셈은 제자리에 가만히 선 것으로 (빠르게 옮겨 가도 다리를 휘젓지 않게)
      const q = (this.still ??= { x: p.x, y: p.y, z: p.z, face: p.face });
      g.update(dt, q, () => q.y, umbrella);
      g.sway.add(p.air!.wind!).clampLength(0, 0.16);
    } else {
      this.still = null;
      g.update(dt, p, ground, umbrella);
    }
    if (p.air) fly(g, p.air, p, umbrella);
    if (this.fist && this.palm) this.palm.visible = !(this.fist.visible = umbrella);
    for (let i = 0; i < this.bones.length; i++) {
      this.bones[i].position.copy(g.pos[i]);
      this.bones[i].quaternion.copy(g.rot[i]);
    }
    [B.thighL, B.shinL, B.footL, B.thighR, B.shinR, B.footR].forEach((b, i) => this.legs[i].copy(g.pos[b]));
    this.u.uBlink.value = this.lid + (1 - this.lid) * g.blink; // 편하게 뜬 눈: 윗눈꺼풀이 눈동자 위를 살짝 덮음
    // 몸 전체 기울기: 엉덩이 높이를 축으로 (나는 동안)
    const q = this.group.quaternion.setFromAxisAngle(UP, p.face);
    this.group.position.set(p.x, p.y, p.z);
    if (root) {
      q.multiply(Q1.setFromAxisAngle(FWD, root.roll)).multiply(Q1.setFromAxisAngle(SIDE, root.pitch));
      this.group.position.y += PIVOT;
      this.group.position.sub(V1.set(0, PIVOT, 0).applyQuaternion(q));
    }
    (this.u.uSunL.value as THREE.Vector3).copy(sun).applyQuaternion(Q1.copy(q).invert());
    this.group.visible = !p.hide;
  }
  /** 등에 배낭을 멨는지 (쿠폰을 어깨 너머로 넣음) */
  readonly pack: boolean;
  private lid: number;
  /** 오른손이 우산대를 쥔 자리 (아바타 기준) */
  get hand() {
    const g = this.gait, w = g.pos[BONE.handR];
    return g.rod ? V2.copy(g.rod.c).applyQuaternion(g.rot[BONE.handR]).add(w) : w;
  }
  dispose() {
    this.group.removeFromParent();
    this.mats.forEach((m) => m.dispose());
    this.skel.dispose();
    this.own.forEach((g) => g.dispose());
  }
}
const PANTS: Record<string, string> = { hoodie: "#2c3444", knit: "#5c7391", cardigan: "#8d95a3", overshirt: "#3d4658", sweat: "#33363d", blazer: "#a3937b", turtle: "#26272b", shirt: "#33415a", sweater: "#353a43", rib: "#d9ceb9" };
/** 걷어 올린 소매 속 팔은 빼고 그 아래만 (팔꿈치가 소매를 뚫지 않게) */
function belowRoll(src: THREE.BufferGeometry, rest: THREE.Vector3[]) {
  const g = src.clone(), p = g.getAttribute("position"), I = g.getIndex()!, out: number[] = [], v = new THREE.Vector3();
  const e = rest[BONE.farmL], d = rest[BONE.handL].clone().sub(e), l = d.length();
  d.divideScalar(l);
  const ok = (i: number) => (v.fromBufferAttribute(p, i), (v.x = Math.abs(v.x)), v.sub(e).dot(d) > l * 0.24);
  for (let i = 0; i < I.count; i += 3) if (ok(I.getX(i)) && ok(I.getX(i + 1)) && ok(I.getX(i + 2))) out.push(I.getX(i), I.getX(i + 1), I.getX(i + 2));
  g.setIndex(out);
  return g;
}
const BARE = ["tee", "rib", "shirt", "dress"]; // 팔이 보이는 옷
const ON_TOP = ["x_flower", "x_bunny", "x_crown"];
/** 머리 모양의 부푼 정도 (m) */
const PUFF: Record<string, number> = { hair_part: 0.018, hair_short: 0.004, hair_spiky: 0.012, hair_curl: 0.013, hair_curly: 0.030, hair_long: 0.003, hair_wave: 0.004, hair_bob: 0.003, hair_side: 0.012, hair_swept: 0.022, hair_fade: 0.006, hair_sweep: 0.006, hair_mid: 0.008, hair_coils: 0.034, hair_bangs: 0.004, hair_lob: 0.004, hair_tail: 0.004, hair_curtain: 0.010, hair_parted: 0.010, hair_crop: 0.006 };
function pushOut(src: THREE.BufferGeometry, side: number, up: number) {
  const g = src.clone(), p = g.getAttribute("position") as THREE.BufferAttribute, v = new THREE.Vector3(), c = new THREE.Vector3(0, 1.66, -0.012);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).sub(c);
    const h = Math.hypot(v.x, v.z), k = side / Math.max(0.05, v.length());
    p.setXYZ(i, p.getX(i) + v.x * k * (h > 0.03 ? 1 : 0.4), p.getY(i) + (side ? Math.max(0, Math.min(1, v.y / 0.09)) * up : up * 0.8 - 0.014), p.getZ(i) + v.z * k);
  }
  return g;
}
