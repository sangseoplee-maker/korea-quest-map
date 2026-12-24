/** 실제 지도 조각(dioramaSlice) 위에 얹는 물건: 바위섬·등대·배·파라솔·글자 간판·아치 문 */
import * as THREE from "three";
import { beam, type Batch, type Kit } from "./dioramaKit";
import { rockMaterial } from "./dioramaLook";
import type { SliceCtx } from "./dioramaSlice";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
};
export const fbm = (x: number, y: number) => noise(x, y) * 0.55 + noise(x * 2.1 + 5, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 9) * 0.17;

export const lit = (kit: Kit, night: boolean, c: string, k = 0.8, o: THREE.MeshStandardMaterialParameters = {}) => kit.M(c, undefined, { ...o, ...(night ? { emissive: new THREE.Color(c), emissiveIntensity: k } : {}) });

/**
 * 바위섬: 물가 윤곽(실제 좌표)에서 봉우리까지. flat > 0 이면 꼭대기가 그만큼 평평, tilt 는 골짜기로 갈라지는 정도
 * @returns 그 자리 바위 윗면 높이
 */
export function isle(c: SliceCtx, ring: [number, number][], H: number, o: { peak?: [number, number]; flat?: number; crag?: number; color?: string; moss?: number; steep?: number; unit?: number; layer?: number; base?: number } = {}) {
  const base = o.base ?? c.sea - 1.5, n = ring.length;
  let px = 0, pz = 0;
  for (const [x, z] of ring) {
    px += x / n;
    pz += z / n;
  }
  if (o.peak) [px, pz] = o.peak;
  const inR = (x: number, z: number) => {
    let q = false;
    for (let i = 0, j = n - 1; i < n; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) q = !q;
    return q;
  };
  /** 가운데에서 물가까지 비율 (0 가운데 ~ 1 물가) */
  const frac = (x: number, z: number) => {
    const dx = x - px, dz = z - pz;
    let t = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ax = ring[j][0] - px, az = ring[j][1] - pz, ex = ring[i][0] - ring[j][0], ez = ring[i][1] - ring[j][1], det = dx * ez - dz * ex;
      if (Math.abs(det) < 1e-9) continue;
      const u = (ax * ez - az * ex) / det, v = (ax * dz - az * dx) / det;
      if (u > 0 && v >= 0 && v <= 1) t = Math.max(t, 1 / u);
    }
    return t;
  };
  const flat = o.flat ?? 0.06, k = o.steep ?? 0.62, cr = o.crag ?? 1;
  const top = (x: number, z: number) => {
    const f = Math.min(1.25, frac(x, z));
    const e = Math.max(0, (1 - f) / (1 - flat)), h = Math.pow(Math.min(1, e), k);
    const s = Math.min(26, H * 0.55), g = Math.abs(fbm(x / s + 3, z / s) * 2 - 1), v = fbm(x / 7, z / 7 + 4);
    return base + (H + 1.5) * h * (1 - 0.42 * cr * (1 - Math.min(1, g * 3.4)) * (1 - h * 0.35)) + (v - 0.5) * Math.min(5, H * 0.16) * cr * Math.min(1, e * 6) - (f > 1 ? (f - 1) * 30 : 0);
  };
  const b = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };
  for (const [x, z] of ring) {
    b.x0 = Math.min(b.x0, x);
    b.x1 = Math.max(b.x1, x);
    b.z0 = Math.min(b.z0, z);
    b.z1 = Math.max(b.z1, z);
  }
  // 방사 격자: 물가 → 봉우리
  const A = Math.min(140, Math.max(40, Math.round((b.x1 - b.x0 + b.z1 - b.z0) / 1.6))), K = Math.max(10, Math.round(A / 4.5));
  const pos: number[] = [], idx: number[] = [];
  const edge = (a: number) => {
    const dx = Math.cos(a), dz = Math.sin(a), f = frac(px + dx, pz + dz);
    return f > 0 ? 1 / f : 1;
  };
  const E = Array.from({ length: A }, (_, i) => edge((i / A) * Math.PI * 2));
  for (let j = 0; j <= K; j++)
    for (let i = 0; i < A; i++) {
      const a = (i / A) * Math.PI * 2, f = 1.06 * (1 - Math.pow(j / K, 1.15)), x = px + Math.cos(a) * E[i] * f, z = pz + Math.sin(a) * E[i] * f;
      const j1 = (hash(i, j) - 0.5) * 0.9 * cr, j2 = (hash(j, i + 40) - 0.5) * 0.9 * cr;
      pos.push(x + j1, top(x + j1, z + j2), z + j2);
      if (j < K) {
        const p = j * A + i, q = j * A + ((i + 1) % A);
        idx.push(p, p + A, q, q, p + A, q + A);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const q = g.toNonIndexed();
  q.computeVertexNormals();
  // 부드러운 법선과 각진 법선을 섞어 깨진 바위 면이 보이게
  g.computeVertexNormals();
  const s = g.toNonIndexed().getAttribute("normal"), fl = q.getAttribute("normal") as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < fl.count; i++) fl.setXYZ(i, ...v.set(fl.getX(i) * 0.6 + s.getX(i) * 0.4, fl.getY(i) * 0.6 + s.getY(i) * 0.4, fl.getZ(i) * 0.6 + s.getZ(i) * 0.4).normalize().toArray());
  const m = new THREE.Mesh(q, rockMaterial(o.color ?? "#9d948a", { unit: o.unit ?? 2, moss: o.moss ?? 0.35, layer: o.layer ?? 0.35, wet: c.sea + 1.4 }));
  m.castShadow = m.receiveShadow = true;
  c.g.add(m);
  return { top, inside: inR, peak: [px, pz] as [number, number] };
}

/** 둥근 등대: 몸 + 돌출 난간 + 유리 등롱 + 모자 */
export function lighthouse(c: { b: Batch; kit: Kit; night: boolean }, x: number, y: number, z: number, h: number, r: number, o: { body?: string; cap?: string; sides?: number } = {}) {
  const { b, kit, night } = c, w = kit.M(o.body ?? "#f3f4f2", undefined, { roughness: 0.6 }), n = o.sides ?? 24, cap = kit.M(o.cap ?? o.body ?? "#f3f4f2", undefined, { roughness: 0.5 });
  b.add(new THREE.CylinderGeometry(r * 0.72, r, h, n).translate(x, y + h / 2, z), w);
  b.add(new THREE.CylinderGeometry(r * 1.12, r * 0.8, r * 0.35, n).translate(x, y + h + r * 0.1, z), w);
  b.add(new THREE.TorusGeometry(r * 1.08, 0.05, 6, 28).rotateX(Math.PI / 2).translate(x, y + h + r * 0.28 + 1, z), w);
  for (let i = 0; i < 14; i++) b.add(new THREE.BoxGeometry(0.06, 1, 0.06).translate(x + Math.cos((i / 14) * 6.283) * r * 1.08, y + h + r * 0.28 + 0.5, z + Math.sin((i / 14) * 6.283) * r * 1.08), w);
  b.add(new THREE.CylinderGeometry(r * 0.6, r * 0.6, r * 1.1, 14).translate(x, y + h + r * 0.8, z), kit.M(night ? "#fff0b8" : "#6f8a94", undefined, night ? { emissive: new THREE.Color("#ffdf8a"), emissiveIntensity: 2 } : { roughness: 0.15, metalness: 0.3 }));
  b.add(new THREE.ConeGeometry(r * 0.78, r * 0.62, n).translate(x, y + h + r * 1.64, z), cap);
  b.add(new THREE.SphereGeometry(r * 0.12, 8, 6).translate(x, y + h + r * 1.98, z), cap);
}

/** 요트: 흰 선체 + 돛대·접은 돛 (cat = 쌍동선) */
export function yacht(c: { b: Batch; kit: Kit }, x: number, y: number, z: number, len: number, ry: number, o: { cat?: boolean; color?: string; mast?: boolean } = {}) {
  const { b, kit } = c, w = kit.M("#f4f6f7", undefined, { roughness: 0.35 }), hullC = o.color ? kit.M(o.color, undefined, { roughness: 0.4 }) : w, gl = kit.M("#1d2a33", undefined, { roughness: 0.15, metalness: 0.4 }), al = kit.M("#c9ced2", undefined, { metalness: 0.6, roughness: 0.35 });
  const put = (g: THREE.BufferGeometry, m: THREE.Material) => b.add(g.rotateY(ry).translate(x, y, z), m);
  const hull = (wd: number, off: number) => {
    const s = new THREE.Shape();
    s.moveTo(-wd / 2, -len / 2);
    s.lineTo(wd / 2, -len / 2);
    s.quadraticCurveTo(wd * 0.62, len * 0.15, 0, len / 2);
    s.quadraticCurveTo(-wd * 0.62, len * 0.15, -wd / 2, -len / 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: len * 0.1, bevelEnabled: false, curveSegments: 8 }).rotateX(Math.PI / 2).scale(1, 1, -1).translate(off, len * 0.085, 0);
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setX(i, off + (p.getX(i) - off) * 0.6);
    // 뒤집은 축 때문에 삼각형 감김이 거꾸로라 되돌림
    const q = g.index ? g.toNonIndexed() : g, a = q.getAttribute("position").array as Float32Array;
    for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) [a[i + 3 + k], a[i + 6 + k]] = [a[i + 6 + k], a[i + 3 + k]];
    q.computeVertexNormals();
    return q;
  };
  if (o.cat) {
    put(hull(len * 0.13, -len * 0.2), hullC);
    put(hull(len * 0.13, len * 0.2), hullC);
    put(new THREE.BoxGeometry(len * 0.5, len * 0.05, len * 0.6).translate(0, len * 0.1, -len * 0.1), w);
    put(new THREE.BoxGeometry(len * 0.36, len * 0.11, len * 0.3).translate(0, len * 0.18, -len * 0.08), w);
    put(new THREE.BoxGeometry(len * 0.37, len * 0.05, len * 0.24).translate(0, len * 0.19, -len * 0.05), gl);
  } else {
    put(hull(len * 0.27, 0), hullC);
    put(new THREE.BoxGeometry(len * 0.17, len * 0.07, len * 0.34).translate(0, len * 0.12, -len * 0.04), w);
    put(new THREE.BoxGeometry(len * 0.172, len * 0.03, len * 0.26).translate(0, len * 0.125, -len * 0.02), gl);
  }
  if (o.mast !== false) {
    put(new THREE.CylinderGeometry(len * 0.006, len * 0.009, len * 1.25, 6).translate(0, len * 0.72, len * 0.06), al);
    put(new THREE.CylinderGeometry(len * 0.02, len * 0.02, len * 0.46, 6).rotateX(Math.PI / 2).translate(0, len * 0.24, -len * 0.18), kit.M("#2d4b7a"));
    const q = (p: THREE.Vector3) => p.applyAxisAngle(V(0, 1, 0), ry).add(V(x, y, z));
    for (const [u, v] of [[0, len * 0.48], [0, -len * 0.48], [-len * 0.12, 0], [len * 0.12, 0]]) b.add(beam(q(V(0, len * 1.32, len * 0.06)), q(V(u, len * 0.1, v + 0.001)), 0.035, 0.035), al);
  }
}

/** 여객선·유람선: 층층 객실 */
export function ferry(c: { b: Batch; kit: Kit; night: boolean }, x: number, y: number, z: number, len: number, ry: number, o: { hull?: string; band?: string; decks?: number } = {}) {
  const { b, kit, night } = c, w = kit.M("#f2f4f5", undefined, { roughness: 0.4 }), h = kit.M(o.hull ?? "#f2f4f5", undefined, { roughness: 0.45 }), gl = kit.M(night ? "#ffe3a6" : "#26343f", undefined, night ? { emissive: new THREE.Color("#ffd27a"), emissiveIntensity: 0.9 } : { roughness: 0.15, metalness: 0.4 });
  const put = (g: THREE.BufferGeometry, m: THREE.Material) => b.add(g.rotateY(ry).translate(x, y, z), m);
  const wd = len * 0.24, D = Math.max(2.6, len * 0.075);
  const s = new THREE.Shape();
  s.moveTo(-wd / 2, -len / 2);
  s.lineTo(-wd / 2, len * 0.24);
  s.quadraticCurveTo(-wd * 0.42, len * 0.4, 0, len / 2);
  s.quadraticCurveTo(wd * 0.42, len * 0.4, wd / 2, len * 0.24);
  s.lineTo(wd / 2, -len / 2);
  const deck = (dep: number, y0: number, k: number, zz: number, m: THREE.Material, kz = k) => put(new THREE.ExtrudeGeometry(s, { depth: dep, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2).rotateY(Math.PI).scale(k, 1, kz).translate(0, y0, zz), m);
  deck(D * 0.9, -D * 0.3, 1, 0, h);
  if (o.band) deck(D * 0.12, D * 0.42, 1.012, 0, kit.M(o.band));
  const n = o.decks ?? 2;
  for (let i = 0; i < n; i++) {
    const k = 0.9 - i * 0.1, y0 = D * 0.6 + i * 2.7;
    deck(2.5, y0, k, -len * 0.05, w, k * 0.86);
    deck(1.1, y0 + 0.9, k * 1.006, -len * 0.05, gl, k * 0.864);
    deck(0.14, y0 + 2.5, k * 1.05, -len * 0.05, w, k * 0.92);
  }
  put(new THREE.BoxGeometry(wd * 0.5, 2.1, len * 0.1).translate(0, D * 0.6 + n * 2.7 + 1, len * 0.1), w);
  put(new THREE.BoxGeometry(wd * 0.51, 0.8, len * 0.101).translate(0, D * 0.6 + n * 2.7 + 1.3, len * 0.1), gl);
  put(new THREE.CylinderGeometry(0.1, 0.14, 5, 6).translate(0, D * 0.6 + n * 2.7 + 4, len * 0.06), w);
}

/** 해변 파라솔 줄: 물가에서 near~far m 사이, 구역마다 색이 다름 */
export function parasols(c: SliceCtx, o: { ry: number; near: number; far: number; gap?: number; colors: [string, string][]; block?: number; ok?: (x: number, z: number) => boolean; beds?: boolean }) {
  const { r, d, sand, H, g } = c, gap = o.gap ?? 3.6, ca = Math.cos(o.ry), sa = Math.sin(o.ry), L: [number, number, number][] = [];
  for (let u = -r * 1.4; u < r * 1.4; u += gap)
    for (let v = -r * 1.4; v < r * 1.4; v += gap * 1.25) {
      const x = u * ca - v * sa, z = u * sa + v * ca;
      if (Math.abs(x) > r - 3 || Math.abs(z) > r - 3) continue;
      const q = d(x, z), k = Math.floor((u + 2e3) / (o.block ?? 62));
      if (q < o.near || q > o.far || sand(x, z) < 0.5 || ((u + 2e3) % (o.block ?? 62)) < 9 || (o.ok && !o.ok(x, z))) continue;
      L.push([x, z, k % o.colors.length]);
    }
  // 여덟 쪽 우산: 두 색 번갈아
  const seg = 8, pos: number[] = [], col: number[] = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * 6.2832, b = ((i + 1) / seg) * 6.2832;
    pos.push(0, 2.45, 0, Math.sin(a) * 1.25, 1.95, Math.cos(a) * 1.25, Math.sin(b) * 1.25, 1.95, Math.cos(b) * 1.25);
    for (let k = 0; k < 3; k++) col.push(i % 2, i % 2, i % 2);
  }
  const pole = new THREE.CylinderGeometry(0.03, 0.03, 2, 4).toNonIndexed().translate(0, 1, 0).getAttribute("position").array;
  const cano = (which: number) => {
    const p: number[] = [];
    for (let i = 0; i < pos.length; i += 9) if (col[i / 3 * 3] === which) p.push(...pos.slice(i, i + 9));
    return p;
  };
  const mk = (p: number[], m: THREE.Material, colors?: string[], pts = L) => {
    const q = new THREE.BufferGeometry();
    q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    q.computeVertexNormals();
    const im = new THREE.InstancedMesh(q, m, Math.max(1, pts.length)), mt = new THREE.Matrix4(), cc = new THREE.Color();
    im.count = pts.length;
    pts.forEach(([x, z, k], i) => {
      im.setMatrixAt(i, mt.makeRotationY(o.ry + (colors ? hash(x, z) * 0.6 : 0)).setPosition(x, H(x, z), z));
      if (colors) im.setColorAt(i, cc.set(colors[k]));
    });
    im.castShadow = true;
    g.add(im);
  };
  const cloth = () => new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide });
  mk(cano(0), cloth(), o.colors.map((q) => q[0]));
  mk(cano(1), cloth(), o.colors.map((q) => q[1]));
  mk([...pole], new THREE.MeshStandardMaterial({ color: "#dddddd" }));
  if (o.beds !== false) mk([...new THREE.BoxGeometry(0.75, 0.28, 1.9).toNonIndexed().translate(0.75, 0.2, 0.3).getAttribute("position").array], new THREE.MeshStandardMaterial({ roughness: 0.8 }), o.colors.map(() => "#eef1ee"));
  return L.length;
}

/** 모래사장·얕은 물의 사람들 */
export function beachgoers(c: SliceCtx, n: number, tubes = true) {
  const { r, rnd, d, sand, H, spots, g } = c, T: [number, number, number][] = [];
  for (let i = 0, k = 0; i < n * 60 && k < n; i++) {
    const x = (rnd() * 2 - 1) * (r - 3), z = (rnd() * 2 - 1) * (r - 3), q = d(x, z);
    if (sand(x, z) < 0.35 || q > 34 || q < -11) continue;
    k++;
    if (q < -4) T.push([x, z, rnd()]);
    else spots.folks.push([x, H(x, z), z, rnd() * 6.28]);
  }
  if (tubes && T.length) {
    const im = new THREE.InstancedMesh(new THREE.TorusGeometry(0.55, 0.19, 6, 14).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.4 }), T.length), m = new THREE.Matrix4(), q = new THREE.Color();
    T.forEach(([x, z, v], i) => {
      im.setMatrixAt(i, m.makeTranslation(x, c.sea + 0.12, z));
      im.setColorAt(i, q.set(["#f5c928", "#e8506a", "#36a3d9", "#ffffff", "#f28c28"][Math.floor(v * 5)]));
    });
    g.add(im);
  }
}

/** 글자만 뜨는 간판 (배경 없음) */
export function letters(c: { g: THREE.Group; night: boolean }, text: string, w: number, x: number, y: number, z: number, ry: number, o: { color?: string; glow?: string; font?: string; bg?: string; ratio?: number } = {}) {
  const cv = document.createElement("canvas"), k = cv.getContext("2d")!, F = o.font ?? "900 180px 'Noto Sans KR', 'Noto Sans CJK KR', sans-serif";
  k.font = F;
  const tw = k.measureText(text).width + 60;
  cv.width = Math.min(2048, Math.ceil(tw));
  cv.height = 256;
  if (o.bg) {
    k.fillStyle = o.bg;
    k.fillRect(0, 0, cv.width, 256);
  }
  k.font = F;
  k.fillStyle = c.night && o.glow ? o.glow : (o.color ?? "#ffffff");
  k.textAlign = "center";
  k.textBaseline = "middle";
  k.fillText(text, cv.width / 2, 136, cv.width - 40);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, (w * 256) / cv.width), new THREE.MeshStandardMaterial({ map: t, alphaTest: o.bg ? 0 : 0.35, side: THREE.DoubleSide, roughness: 0.6, ...(c.night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: t, emissiveIntensity: 0.8 } : {}) }));
  m.position.set(x, y, z);
  m.rotation.y = ry;
  c.g.add(m);
  return m;
}

/** 촘촘히 나눈 선 [x, z, 처음부터의 비율][] */
export function along(p: [number, number][], step: number): [number, number, number][] {
  const cum = [0];
  for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = cum[cum.length - 1], n = Math.max(1, Math.round(L / step)), out: [number, number, number][] = [];
  for (let k = 0, i = 1; k <= n; k++) {
    const s = (L * k) / n;
    while (i < p.length - 1 && cum[i] < s) i++;
    const f = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    out.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f, k / n]);
  }
  return out;
}

/** 물·땅 위를 높이 지나는 다리: 상판·난간·교각·가로등·달리는 차. y(t) = 상판 높이 */
export function viaduct(c: SliceCtx, line: [number, number][], w: number, y: (t: number) => number, o: { pier?: number; color?: string; rail?: string; deep?: number; lamps?: boolean; cars?: number; skip?: (x: number, z: number) => boolean; road?: string; walk?: number; girder?: string } = {}) {
  const { b, kit, r, rnd } = c, con = kit.M(o.color ?? "#c3c0b8", undefined, { roughness: 0.9 }), gd = o.girder ? kit.M(o.girder, undefined, { roughness: 0.5 }) : con, asp = kit.M(o.road ?? "#55565a", undefined, { roughness: 0.95 }), rail = kit.M(o.rail ?? "#e3e5e4", undefined, { roughness: 0.5 }), wh = kit.M("#e9e9e2");
  const step = 4, P = along(line, step), dp = o.deep ?? 1.8, inB = (x: number, z: number) => Math.abs(x) < r + 6 && Math.abs(z) < r + 6;
  const path: number[] = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const [x0, z0, t0] = P[i], [x1, z1, t1] = P[i + 1];
    if (!inB(x0, z0) && !inB(x1, z1)) continue;
    const L = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), y0 = y(t0), y1 = y(t1), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, sl = Math.atan2(y1 - y0, L), my = (y0 + y1) / 2;
    const seg = (d: number, h: number, off: number, yo: number, m: THREE.Material, len = L * 1.02) => b.add(new THREE.BoxGeometry(len, h, d).translate(0, yo + h / 2, off).rotateZ(sl).rotateY(ry).translate(mx, my, mz), m);
    seg(w, 0.35, 0, -0.35, con);
    seg(w * 0.56, dp, 0, -0.35 - dp, gd);
    seg(w - 1 - (o.walk ?? 0) * 2, 0.04, 0, 0, asp);
    if (w > 7 && i % 3 === 0) seg(0.16, 0.05, 0, 0.02, wh, L * 0.9);
    for (const s of [-1, 1]) {
      seg(0.28, 0.5, (s * (w - 0.3)) / 2, 0, con);
      seg(0.08, 0.08, (s * (w - 0.3)) / 2, 1.1, rail);
      seg(0.06, 0.06, (s * (w - 0.3)) / 2, 0.8, rail);
      seg(0.08, 0.6, (s * (w - 0.3)) / 2, 0.5, rail, 0.08);
    }
    if (o.lamps !== false && i % 9 === 4)
      for (const s of [-1, 1]) {
        const nx = -Math.sin(-ry), nz = Math.cos(-ry), px = mx + nx * s * (w / 2 - 0.2), pz = mz + nz * s * (w / 2 - 0.2);
        b.add(new THREE.CylinderGeometry(0.07, 0.11, 7.5, 6).translate(px, my + 3.75, pz), rail);
        b.add(beam(V(px, my + 7.5, pz), V(px - nx * s * 1.8, my + 7.9, pz - nz * s * 1.8), 0.09, 0.09), rail);
        b.add(new THREE.BoxGeometry(0.7, 0.12, 0.3).rotateY(ry).translate(px - nx * s * 1.9, my + 7.85, pz - nz * s * 1.9), lit(kit, c.night, "#ffe9b8", 1.8));
      }
    const every = Math.max(1, Math.round((o.pier ?? 32) / step));
    if (i % every === Math.floor(every / 2) && !o.skip?.(x0, z0) && Math.abs(x0) < r && Math.abs(z0) < r) {
      const gy = c.d(x0, z0) < 0 ? c.sea - 3 : c.H(x0, z0) - 1, hh = y0 - 0.35 - dp - gy;
      if (hh > 1.5) {
        b.add(new THREE.BoxGeometry(1.6, 1.4, w * 0.62).translate(0, -0.7, 0).rotateY(ry).translate(x0, y0 - 0.35 - dp, z0), con);
        for (const s of w > 11 ? [-1, 1] : [0]) b.add(new THREE.CylinderGeometry(1.05, 1.15, hh - 1.2, 14).translate(x0 - Math.sin(-ry) * s * w * 0.2, gy + (hh - 1.2) / 2, z0 + Math.cos(-ry) * s * w * 0.2), con);
      }
    }
    if (Math.abs(mx) < r * 0.985 && Math.abs(mz) < r * 0.985) path.push(mx, my + 0.05, mz);
  }
  const n = path.length / 3;
  if (n > 4 && (o.cars ?? 1) > 0)
    for (const s of [1, -1])
      for (let ln = 0; ln < Math.max(1, Math.floor((w - 2) / 6.6)); ln++) {
        const q: number[] = [];
        for (let k = 0; k < n; k++) {
          const i = s > 0 ? k : n - 1 - k, a = Math.max(0, i - 1), e = Math.min(n - 1, i + 1), dx = (path[e * 3] - path[a * 3]) * s, dz = (path[e * 3 + 2] - path[a * 3 + 2]) * s, l = Math.hypot(dx, dz) || 1, off = 1.8 + ln * 3.3;
          q.push(path[i * 3] - (dz / l) * off, path[i * 3 + 1], path[i * 3 + 2] + (dx / l) * off);
        }
        const L = n * step, N = Math.round((L / 45) * (o.cars ?? 1));
        for (let k = 0; k < N; k++) c.spots.cars!.push({ p: q, sp: 13 + ln * 2, s: ((k + rnd() * 0.7) / N) * L, v: rnd() });
      }
}

/** 아치 다리의 아치 두 줄 (위에서 모임)·행어·가로 버팀 */
export function archRibs(c: SliceCtx, a: [number, number], e: [number, number], y0: number, rise: number, w: number, color: string, o: { lean?: number; r?: number; hangers?: number } = {}) {
  const { b, kit } = c, m = kit.M(color, undefined, { roughness: 0.4, metalness: 0.15 }), st = kit.M("#dfe4e8", undefined, { metalness: 0.4, roughness: 0.4 });
  const dx = e[0] - a[0], dz = e[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, N = 26, lean = o.lean ?? 0.6;
  const pt = (t: number, s: number) => {
    const h = 4 * rise * t * (1 - t), off = s * (w / 2 + 0.6) * (1 - lean * (h / rise));
    return V(a[0] + dx * t + nx * off, y0 + h, a[1] + dz * t + nz * off);
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < N; i++) b.add(beam(pt(i / N, s), pt((i + 1) / N, s), o.r ?? 1.3, o.r ?? 1.5), m);
    const H = o.hangers ?? 14;
    for (let i = 1; i < H; i++) {
      const p = pt(i / H, s), t = i / H;
      if (p.y > y0 + 2) b.add(beam(p, V(a[0] + dx * t + nx * s * (w / 2 - 0.4), y0, a[1] + dz * t + nz * s * (w / 2 - 0.4) + 0.001), 0.14, 0.14), st);
    }
  }
  for (const t of [0.24, 0.36, 0.5, 0.64, 0.76]) b.add(beam(pt(t, -1), pt(t, 1), 0.7, 0.7), m);
}
