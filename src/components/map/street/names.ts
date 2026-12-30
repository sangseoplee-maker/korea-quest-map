/**
 * 실제 가게 이름 간판: OpenStreetMap과 우리 지도에 있는 가게(public/signs/<지역>.json, build-signs)를
 * 그 가게가 든 건물의 가장 가까운 가게 자리에 걺. 생김새(글꼴·색·꼴·작은 그림)는 signStyle.ts.
 *
 * - 한국어 화면은 한글 이름만, 다른 말 화면은 그 말 이름을 크게 + 실제 간판의 한글 이름을 작게.
 * - 건물마다 가게를 나눠 두므로(bindNames) 칸을 나눠 지어도 같은 가게가 두 번 걸리지 않음.
 * - 그림은 칸(짓는 단위)마다 두 채널(글자·강조)짜리 한 장 — 바탕·글자색은 간판마다 값으로 넣음.
 */
import * as THREE from "three";
import { dataFetch, dataUrl } from "@/lib/offline";
import { toLocal } from "@/lib/areas";
import { hash, type StreetField } from "./field";
import { streetMaterial } from "./lit";
import type { ShopSpot } from "./facade";
import { drawIcon, family, GROW, loadFont, LOGO_FILE, LOGO_SIZE, roundIcon, styleOf, type SignStyle } from "./signStyle";

export type SignLang = "ko" | "en" | "zh" | "ja";
/** t = 화면 말 이름, ko = 밑에 작게 적을 실제 이름(같으면 ""), k = 종류 */
export interface SignName {
  t: string;
  ko: string;
  k: string;
  x: number;
  z: number;
}
type Row = [string, string, string, string, string, number, number];
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";

export const signLang = (): SignLang => {
  const l = document.documentElement.lang.slice(0, 2);
  return l === "en" || l === "zh" || l === "ja" ? l : "ko";
};

const cache = new Map<string, Promise<Row[]>>();
/** 못 받으면 빈 목록 (업종 낱말 간판만 걸림) */
export function fetchNames(area: string): Promise<Row[]> {
  let p = cache.get(area);
  if (!p) {
    p = dataFetch(`/signs/${area}.json?v=${VER}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { s?: Row[] } | null) => j?.s ?? [])
      .catch(() => {
        cache.delete(area);
        return [];
      });
    cache.set(area, p);
  }
  return p;
}

/** 가게마다 들어 있는 건물을 찾아 field.named에 적어 둠 (좌표가 길 쪽으로 나와 있으면 가까운 건물) */
export function bindNames(f: StreetField, rows: Row[], lang: SignLang, skip: (x: number, z: number) => boolean) {
  for (const [ko, en, zh, ja, k, lat, lon] of rows) {
    const [x, z] = toLocal(lat, lon, f.origin);
    if (Math.abs(x) > f.hw || Math.abs(z) > f.hd || skip(x, z)) continue;
    let b = f.building(x, z, true);
    for (let r = 1.5; b < 0 && r < 15; r *= 1.45) for (let i = 0; b < 0 && i < 16; i++) b = f.building(x + Math.cos(i * 0.3927) * r, z + Math.sin(i * 0.3927) * r, true);
    if (b < 0) continue;
    const e = en || ko, t = lang === "ko" ? ko : lang === "en" ? e : (lang === "zh" ? zh : ja) || e;
    const l = f.named.get(b) ?? f.named.set(b, []).get(b)!;
    l.push({ t, ko: t === ko ? "" : ko, k, x, z });
  }
}

/** 이 건물의 가게 자리(spots)에 이름을 나눠 줌: 가까운 짝부터 하나씩, 남는 이름은 옆으로 내건 세로 간판(위층 가게)으로 */
export function giveNames(spots: ShopSpot[], names: SignName[]) {
  if (!spots.length) return;
  const pairs = names.flatMap((n) => spots.map((s) => ({ n, s, d: Math.hypot(n.x - s.x, n.z - s.z) }))).sort((a, b) => a.d - b.d);
  const done = new Set<SignName>();
  for (const { n, s } of pairs)
    if (!s.name && !done.has(n)) {
      s.name = n;
      done.add(n);
    }
  for (const { n, s } of pairs)
    if (!done.has(n) && s.tall && (s.up?.length ?? 0) < Math.min(3, Math.floor((s.H - 5) / 2))) {
      (s.up ??= []).push(n);
      done.add(n);
    }
}

const COLS = 4, RATIO = 16 / 3; // 간판 한 칸의 가로:세로

/** 상표 그림이 놓일 자리: 간판에서 [가운데 x, 가운데 y(위에서), 반너비, 반높이], 간판 크기에 대한 비율 */
type Spot = [number, number, number, number];
type Job = { p?: Spot; n: SignName; up: boolean; st: SignStyle; s: ShopSpot; at: number };
/** 간판들을 두 채널 그림 한 장에 (빨강 = 글자, 초록 = 강조색). 세로 간판은 옆으로 눕혀 담음 */
function draw(jobs: Job[], W: number, aniso: number) {
  const H = W / RATIO, c = document.createElement("canvas"), nc = Math.min(COLS, jobs.length);
  c.width = nc * W;
  c.height = Math.ceil(jobs.length / COLS) * H;
  const x = c.getContext("2d", { alpha: false })!;
  x.fillStyle = "#000";
  x.fillRect(0, 0, c.width, c.height);
  x.textAlign = "center";
  x.textBaseline = "alphabetic";
  const u = H / 96, INK = "#f00", ACC = "#0f0"; // u: 96px 높이 간판을 기준으로 잰 크기
  /** 글자 한 줄을 가운데 cx, 세로 가운데 cy에 (너비 w, 높이 h를 넘지 않게 — 글꼴마다 다른 높이를 실제 글자 모양으로 맞춤) */
  const line = (s: string, cx: number, cy: number, fs: number, w: number, h: number, font: string) => {
    let f = fs * (GROW[font] ?? 1);
    x.font = `${f}px ${family(font)}`;
    let m = x.measureText(s);
    const k = Math.min(1, w / m.width, h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 1));
    if (k < 1) {
      f *= k;
      x.font = `${f}px ${family(font)}`;
      m = x.measureText(s);
    }
    x.fillText(s, cx, cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    return m.width;
  };
  /** 상표 그림을 w×h(간판 단위) 안에 맞춤 */
  const fit = (st: SignStyle, cx: number, cy: number, w: number, h: number, sw: number, sh: number): Spot => {
    const [, , a, b] = st.logo!.r, k = Math.min(w / a, h / b) / 2;
    return [cx / sw, cy / sh, (a * k) / sw, (b * k) / sh];
  };
  jobs.forEach((job, i) => {
    const { n, up, st } = job;
    const X = (i % COLS) * W, Y = Math.floor(i / COLS) * H;
    x.save();
    x.beginPath();
    x.rect(X, Y, W, H);
    x.clip();
    if (st.form === 4 && st.logo) job.p = fit(st, 48, 48, st.logo.k === "w" ? 80 : 64, 62, 96, 96);
    else if (st.form === 4) {
      // 둥근 돌출 간판: 칸의 왼쪽 네모만 씀
      x.setTransform(u, 0, 0, u, X, Y);
      const ic = roundIcon(n, st), s = st.main.replace(/\s/g, ""), short = [...s].length <= (/[A-Za-z]{2}/.test(s) ? 9 : 6);
      x.fillStyle = ACC;
      if (ic) drawIcon(x, ic, 48, short ? 37 : 48, short ? 42 : 58);
      x.fillStyle = INK;
      if (short || !ic) line(s, 48, ic ? 70 : 48, ic ? 20 : 34, ic ? 62 : 76, ic ? 18 : 40, st.font);
    } else if (!up) {
      x.setTransform(u, 0, 0, u, X, Y);
      const g = st.logo, word = g?.k === "w", ic = st.icon ? 74 : g?.k === "m" ? 88 : 0, w = 480 - ic, low = st.bar ? 5 : 0;
      x.fillStyle = INK;
      // 그림 + 글자를 함께 가운데로
      const big = st.sub ? 46 : 66, cy = (st.sub ? 34 : 48) - low;
      x.font = `${big * (GROW[st.font] ?? 1)}px ${family(st.font)}`;
      const tw = Math.min(w - 8, x.measureText(st.main).width), cx = 256 + ic / 2;
      if (word) job.p = fit(st, 256, cy, 440, st.sub ? 50 : 70, 512, 96);
      else line(st.main, cx, cy, big, w - 8, st.sub ? 43 : 62, st.font);
      if (st.sub) line(st.sub, cx, 74 - low, 27, w - 30, 27, st.subFont);
      x.fillStyle = ACC;
      const ix = Math.max(42, cx - tw / 2 - 40);
      if (st.icon) drawIcon(x, st.icon, ix, 48 - low, 62);
      else if (g?.k === "m") job.p = fit(st, Math.max(44, cx - tw / 2 - 48), 48, 74, 76, 512, 96);
      if (st.bar) x.fillRect(0, 85, 512, 11);
    } else {
      // 간판 좌표 (sx 0~96, sy 0~512)를 칸에 눕힘
      x.setTransform(0, -u, u, 0, X, Y + H);
      const cjk = !/[A-Za-z]{2}/.test(st.main), s = cjk ? st.main.replace(/\s/g, "") : st.main, g = st.logo, top = st.icon || g ? 92 : 14, mid = (top + 498) / 2, len = 498 - top;
      x.fillStyle = ACC;
      if (st.icon) drawIcon(x, st.icon, 48, 50, 64);
      else if (g) job.p = fit(st, 48, 50, 84, 70, 96, 512);
      if (st.bar) x.fillRect(0, 502, 96, 10);
      x.fillStyle = INK;
      const L = [...s];
      if (cjk && L.length <= 10) {
        const g = GROW[st.font] ?? 1, fs = Math.min(74, len / L.length / 1.06);
        x.font = `${fs * g}px ${family(st.font)}`;
        L.forEach((ch, k) => {
          const c1 = ch === "ー" ? "|" : ch, m = x.measureText(c1);
          x.fillText(c1, 48, mid + (k - (L.length - 1) / 2) * fs * 1.06 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
        });
      } else {
        x.translate(48, mid);
        x.rotate(Math.PI / 2);
        line(s, 0, 0, 62, len, 66, st.font);
      }
    }
    x.restore();
  });
  const t = new THREE.CanvasTexture(c), w = c.width, h = c.height;
  t.format = THREE.RGFormat;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = aniso;
  t.onUpdate = () => {
    // 그래픽 메모리로 옮긴 뒤엔 그림판을 비움
    t.onUpdate = null;
    c.width = c.height = 1;
  };
  return { t, w, h, W, H };
}

/** 상표 그림 판: 상표가 있는 간판을 처음 걸 때 한 번 받아 계속 씀 */
let book: THREE.Texture | null = null;
function logoBook() {
  if (!book) {
    book = new THREE.TextureLoader().load(dataUrl(LOGO_FILE));
    book.colorSpace = THREE.SRGBColorSpace;
    book.premultiplyAlpha = true;
    book.anisotropy = 8;
  }
  return book;
}
let blank: THREE.Texture | null = null;

function nameMaterial(tex: THREE.Texture, logos: boolean) {
  const V = "varying vec2 vQ; flat varying vec4 vR; flat varying vec4 vC4; flat varying vec4 vF4; flat varying vec3 vA; flat varying vec4 vP; flat varying vec4 vG; varying vec3 vL;";
  return streetMaterial({
    key: "signname",
    uniforms: { tSg: { value: tex }, tLg: { value: logos ? logoBook() : (blank ??= new THREE.DataTexture(new Uint8Array(4), 1, 1)) } },
    vertHead: "attribute vec4 iR; attribute vec4 iC; attribute vec4 iF; attribute vec3 iA; attribute vec4 iP; attribute vec4 iG; " + V,
    vertEnd: "vQ = uv; vR = iR; vC4 = iC; vF4 = iF; vA = iA; vP = iP; vG = iG; vL = normal;",
    fragHead: "uniform sampler2D tSg; uniform sampler2D tLg; " + V,
    // iC.w: 0 벽에 붙음 1 세로 돌출 2 둥근 돌출, iF.w: 꼴 (signStyle SignForm)
    frag: `
  bool side = vC4.w > 0.5, disc = vC4.w > 1.5, face = side ? abs(vL.x) > 0.5 : vL.z > 0.5;
  vec2 q = side && !disc ? vec2(1.0 - vQ.y, vQ.x) : vQ;
  float form = vF4.w, rim = 0.0;
  if (disc) {
    float rr = length(vQ - 0.5);
    if (face ? rr > 0.5 : true) discard;
    rim = smoothstep(0.445, 0.455, rr);
  }
  vec2 at = vec2(mix(vR.x, vR.z, q.x), mix(vR.y, vR.w, q.y));
  vec2 ink = texture2D(tSg, at).rg;
  vec3 bg = vC4.rgb, fg = vF4.rgb, c = bg * 0.7, gl = vec3(0.0);
  if (face) {
    vec2 e = min(q, 1.0 - q) * vec2(5.333, 1.0);
    float ed = min(e.x, e.y), w = fwidth(ed) + 1e-4;
    if (form > 0.5 && form < 1.5) bg = mix(bg, vA, (smoothstep(0.045 - w, 0.045, ed) - smoothstep(0.07, 0.07 + w, ed)) * 0.9 / (1.0 + 14.0 * w)); // 테두리
    bg *= 1.06 - 0.16 * (1.0 - vQ.y);
    if (form > 1.5 && form < 3.5) {
      // 도드라진 글자·네온: 글자 둘레로 번지는 빛 (흐린 단계의 그림을 읽음), 판에 떨어진 그림자
      float halo = texture2D(tSg, at, 3.2).r + texture2D(tSg, at, 4.4).g, sh = texture2D(tSg, at + vec2(-0.0006, 0.0) + (side ? vec2(0.0) : vec2(0.0, 0.004)), 1.0).r;
      bg *= 0.86 + 0.14 * step(0.06, abs(fract(q.x * (side ? 4.0 : 26.0)) - 0.5)); // 세로 골
      bg *= 1.0 - 0.35 * sh;
      gl = mix(vec3(1.0, 0.78, 0.5), fg, form > 2.5 ? 1.0 : 0.35) * halo * (form > 2.5 ? 0.75 : 0.4);
    }
    c = mix(mix(bg, vA, ink.g), fg, ink.r);
    c = mix(c, vA, rim);
    if (vG.z > 0.0) {
      // 상표 그림 (알파를 곱해 둔 그림)
      vec2 lu = (vec2(vQ.x, 1.0 - vQ.y) - vP.xy) / vP.zw * 0.5 + 0.5;
      vec4 lg = texture2D(tLg, mix(vG.xy, vG.zw, clamp(lu, 0.0, 1.0)));
      if (lu.x > 0.0 && lu.x < 1.0 && lu.y > 0.0 && lu.y < 1.0) c = lg.rgb + c * (1.0 - lg.a);
    }
  }
  float dirt = fbm(vW.xz * 1.3 + vW.y * 2.1);
  diffuseColor.rgb = c * (0.82 + 0.26 * dirt);
  float lit = form > 1.5 && form < 3.5 ? max(ink.r, ink.g) : 1.0; // 도드라진 글자는 글자만 켜짐
  // 흰 판이 밤에 번져 글자가 묻히지 않게, 밝은 판일수록 덜 켜고 글자는 어둡게 둠
  float pale = dot(vC4.rgb, vec3(0.3, 0.59, 0.11)), glow = mix(1.15, 0.52, smoothstep(0.3, 0.9, pale)) * (1.0 - 0.45 * pale * ink.r);
  sEmis = face ? (c * (0.18 + 0.97 * lit) + gl) * uNight * glow + (form > 2.5 && form < 3.5 ? c * lit * 0.5 + gl * 0.25 : vec3(0.0)) * (1.0 - uNight) : vec3(0.0);
  sRough = 0.42; sSpec = 0.045; sAO = 0.9;`,
  });
}

/** 이름이 붙은 자리의 간판 (쓰는 글꼴을 다 받은 뒤 그림). 다 쓰면 mesh.userData.free() */
export async function buildNames(shops: ShopSpot[], lang: SignLang, o: { small: boolean; aniso: number }): Promise<THREE.InstancedMesh | null> {
  const jobs: Job[] = [];
  for (const s of shops) {
    if (!s.name) continue;
    const st = styleOf(s.name, lang, s.craft);
    jobs.push({ n: s.name, up: false, st, s, at: 0 });
    (s.up ?? []).forEach((n, at) => jobs.push({ n, up: true, st: styleOf(n, lang, s.craft), s, at }));
    // 위층 가게가 없는 자리는 제 이름을 옆으로도 내걺 (카페·술집·공방은 둥근 간판이 많음)
    const r = hash(Math.floor(s.seed * 1e6) + 303);
    if (!s.up && !s.big && !s.low && r < 0.34 && s.H > 4.5) {
      const round = (!!st.logo && r < 0.24) || r < (s.craft || s.name.k === "cafe" || s.name.k === "bar" || s.name.k === "art" ? 0.24 : 0.07) && !!(st.logo || roundIcon(s.name, st));
      if (round || (s.tall && !st.logo)) jobs.push({ n: s.name, up: true, st: round ? { ...st, form: 4 } : st, s, at: 0 });
    }
  }
  if (!jobs.length) return null;
  const W = o.small ? 384 : 512;
  jobs.length = Math.min(jobs.length, COLS * Math.floor(4096 / (W / RATIO)));
  await Promise.all([...new Set(jobs.flatMap((j) => (j.st.sub ? [j.st.font, j.st.subFont] : [j.st.font])))].map(loadFont));
  const A = draw(jobs, W, o.aniso), n = jobs.length;
  const g = new THREE.BoxGeometry(1, 1, 1), mat = nameMaterial(A.t, jobs.some((j) => j.st.logo));
  const at = (k: string, d = 4) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * d), d);
    g.setAttribute(k, a);
    return a;
  };
  const R = at("iR"), C = at("iC"), F = at("iF"), Q = at("iA", 3), P = at("iP"), G = at("iG");
  const m = new THREE.InstancedMesh(g, mat, n);
  const q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), p = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  jobs.forEach(({ st, up, s, at }, i) => {
    const round = st.form === 4, side = st.main.length % 2 ? 1 : -1, off = side * s.w * 0.47;
    q.setFromAxisAngle(Y, Math.atan2(s.nx, s.nz));
    if (!up) {
      const ch = s.low ? 0.42 : s.big ? 0.8 : s.craft ? 0.56 : 0.66, w = Math.min(s.w * 0.95, ch * RATIO);
      M.compose(p.set(s.x + s.nx * 0.12, s.y + 0.31, s.z + s.nz * 0.12), q, sc.set(w, w / RATIO < ch * 0.8 ? w / RATIO + 0.04 : ch, 0.16));
    } else if (round) {
      M.compose(p.set(s.x + s.nz * off + s.nx * 0.58, s.y + 1.05, s.z - s.nx * off + s.nz * 0.58), q, sc.set(0.09, 0.86, 0.86));
    } else {
      const ht = Math.min(2.2, (s.H - 4.4) / Math.max(1, s.up?.length ?? 1) - 0.12);
      M.compose(p.set(s.x + s.nz * off + s.nx * 0.47, s.y + 0.95 + ht / 2 + at * (ht + 0.12), s.z - s.nx * off + s.nz * 0.47), q, sc.set(0.16, ht, ht / RATIO + 0.1));
    }
    m.setMatrixAt(i, M);
    const X = (i % COLS) * A.W, Z = Math.floor(i / COLS) * A.H;
    R.setXYZW(i, (X + 1) / A.w, 1 - (Z + A.H - 1) / A.h, (X + (round ? A.H : A.W) - 1) / A.w, 1 - (Z + 1) / A.h);
    col.set(st.bg);
    C.setXYZW(i, col.r, col.g, col.b, round ? 2 : up ? 1 : 0);
    col.set(st.fg);
    F.setXYZW(i, col.r, col.g, col.b, st.form);
    col.set(st.ac);
    Q.setXYZ(i, col.r, col.g, col.b);
    if (st.logo && jobs[i].p) {
      const [x, y, w, h] = st.logo.r, [LW, LH] = LOGO_SIZE;
      P.setXYZW(i, ...jobs[i].p!);
      G.setXYZW(i, x / LW, 1 - y / LH, (x + w) / LW, 1 - (y + h) / LH);
    }
  });
  m.castShadow = m.receiveShadow = true;
  m.computeBoundingSphere();
  m.userData.free = () => {
    mat.dispose();
    A.t.dispose();
    g.dispose();
    m.dispose();
  };
  return m;
}
