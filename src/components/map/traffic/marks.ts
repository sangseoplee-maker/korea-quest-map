/** 큰길의 보도(밝은 띠)와 차선·횡단보도·정지선 — 멀리서도 가늘게 부서지지 않게 선 너비를 화면에 맞춰 넓히고 옅게 함 */
import * as THREE from "three";
import { along, lanesOf, type Edge, type Net } from "./graph";
import type { Paths } from "./paths";

const WALK_W = 3.4;
/** 길 띠(0.55·0.62)보다 조금 위 / 보도는 길 밑 */
const LINE_Y = 0.67, SIDE_Y = 0.5;

/** y = 땅 높이, top = 길 윗면 높이 (지형·언덕 지역만) */
export function buildMarks(net: Net, y: (x: number, z: number) => number, top: ((e: Edge, s: number, o: number) => number) | null, skip: (x: number, z: number) => boolean, uView: THREE.IUniform<number>, paths: Paths) {
  const P = new Float64Array(4), Q = new Float64Array(4);
  const root = new THREE.Group();
  // ── 보도
  const sp: number[] = [], sc: number[] = [];
  const paver = new THREE.Color("#bdb8ae"), curb = new THREE.Color("#dcdad4"), C = new THREE.Color();
  const strip = (pos: number[], e: Edge, s0: number, s1: number, o0: number, o1: number, h: number, push: (n: number) => void) => {
    const L = s1 - s0;
    if (L < 0.2) return;
    const n = Math.max(1, Math.ceil(L / (top ? 5 : 14)));
    // 굽은 길도 따라가게 꼭짓점 자리에서도 끊음
    const S = Array.from({ length: n + 1 }, (_, i) => s0 + (L * i) / n);
    for (const c of e.cum) if (c > s0 + 0.5 && c < s1 - 0.5) S.push(c);
    S.sort((a, b) => a - b);
    for (let i = 0; i + 1 < S.length; i++) {
      if (S[i + 1] - S[i] < 0.05) continue;
      const v: number[][] = [];
      for (const s of [S[i], S[i + 1]])
        for (const o of [o0, o1]) {
          along(e, 0, s, o, P);
          v.push([P[0], (top && Math.abs(o) < e.w / 2 + 0.4 ? top(e, s, o) : y(P[0], P[1])) + h, P[1]]);
        }
      const [a, b, c, d] = v; // a: s0 왼쪽, b: s0 오른쪽
      for (const q of [a, c, b, b, c, d]) pos.push(q[0], q[1], q[2]);
      push(6);
    }
  };
  // ── 선: 가운데 자리 + 옆으로 벌릴 방향
  const lp: number[] = [], ln: number[] = [], lc: number[] = [], li: number[] = [];
  const white = [0.86, 0.87, 0.88], yellow = [0.86, 0.6, 0.12];
  const line = (e: Edge, s0: number, s1: number, off: number, w: number, c: number[]) => {
    if (s1 - s0 < 0.3) return;
    const S = [s0];
    for (const k of e.cum) if (k > s0 + 0.5 && k < s1 - 0.5) S.push(k);
    S.push(s1);
    const M: number[] = [];
    for (let i = 0; i + 1 < S.length; i++) {
      const n = top ? Math.max(1, Math.ceil((S[i + 1] - S[i]) / 2.5)) : 1;
      for (let k = 0; k < n; k++) M.push(S[i] + ((S[i + 1] - S[i]) * k) / n);
    }
    M.push(s1);
    const base = lp.length / 3;
    M.forEach((s, i) => {
      along(e, 0, s, off, P);
      const h = top ? top(e, s, off) + LINE_Y + 0.07 : y(P[0], P[1]) + LINE_Y;
      for (const q of [-1, 1]) {
        lp.push(P[0], h, P[1]);
        ln.push(-P[3] * q * (w / 2), P[2] * q * (w / 2));
        lc.push(...c);
      }
      if (i) {
        const b = base + i * 2;
        li.push(b - 2, b, b - 1, b - 1, b, b + 1);
      }
    });
  };
  const dash = (e: Edge, s0: number, s1: number, off: number) => {
    for (let s = s0 + 1; s + 3 < s1; s += 8) line(e, s, s + 3, off, 0.16, white);
  };
  for (const e of net.edges) {
    if (!e.car || e.w < 8 || e.w >= 24) continue;
    along(e, 0, e.len / 2, 0, Q);
    if (skip(Q[0], Q[1])) continue;
    const half = e.w / 2, out = [1, -1].filter((k) => !e.dual || k !== (e.dual > 0 ? -1 : 1));
    if (e.w >= 11 && e.w < 20)
      for (const k of out) {
        strip(sp, e, 0, e.len, k > 0 ? half - 0.6 : -half - WALK_W, k > 0 ? half + WALK_W : -half + 0.6, SIDE_Y, (n) => {
          for (let i = 0; i < n; i++) sc.push(paver.r, paver.g, paver.b);
        });
        C.copy(curb);
        strip(sp, e, e.cut[0], e.len - e.cut[1], k > 0 ? half - 0.02 : -half - 0.28, k > 0 ? half + 0.28 : -half + 0.02, SIDE_Y + 0.12, (n) => {
          for (let i = 0; i < n; i++) sc.push(C.r, C.g, C.b);
        });
      }
    // 큰길끼리 만나는 곳에서만 선을 끊음 (골목이 붙는 자리는 그대로 이어짐)
    const mc = [0, 1].map((q) => {
      const K = net.knots[q ? e.b : e.a], major = K.out.filter((k) => net.edges[k >> 1].car && net.edges[k >> 1].w >= 11).length;
      return K.sig >= 0 || major >= 3 ? e.cut[q as 0 | 1] : 0;
    });
    let s0 = mc[0], s1 = e.len - mc[1];
    // 횡단보도 + 정지선
    for (const q of [0, 1] as const) {
      const K = net.knots[q ? e.b : e.a], far = net.knots[q ? e.a : e.b];
      if (K.sig < 0 || far.sig === K.sig || e.w < 11 || e.len < e.cut[q] + 14) continue;
      const c = e.cut[q], at = (d: number) => (q ? e.len - d : d);
      const lim = e.dual ? Math.min(half, Math.abs(e.dual) / 2) : half, L = e.dual ? (e.dual > 0 ? -lim : -half) : -half, R = e.dual ? (e.dual > 0 ? half : lim) : half;
      for (let o = L + 0.7; o < R - 0.5; o += 1.15) line(e, Math.min(at(c + 0.8), at(c + 4.6)), Math.max(at(c + 0.8), at(c + 4.6)), o, 0.55, white);
      const enter = e.dual ? e.dual > 0 === (q === 1) : true; // 이 갈림길로 들어오는 차로에만
      if (enter) {
        const r = q ? 1 : -1, a = e.dual ? L + 0.4 : r > 0 ? 0.2 : -half + 0.5, b = e.dual ? R - 0.4 : r > 0 ? half - 0.5 : -0.2;
        const m = at(c + 6.2);
        line(e, m - 0.22, m + 0.22, (a + b) / 2, b - a, white);
      }
      if (q) s1 = e.len - c - 6.4;
      else s0 = c + 6.4;
    }
    if (s1 - s0 < 2) continue;
    if (e.dual) {
      const lim = Math.min(half, Math.abs(e.dual) / 2), sg = e.dual > 0 ? 1 : -1, L = lanesOf(e);
      line(e, s0, s1, -sg * (lim - 0.35), 0.18, yellow);
      for (let i = 0; i + 1 < L.length; i++) dash(e, s0, s1, (sg * (L[i] + L[i + 1])) / 2);
      if (e.w < 20) line(e, s0, s1, sg * (half - 0.5), 0.15, white);
    } else {
      const L = lanesOf(e);
      if (e.w >= 11) {
        line(e, s0, s1, -0.17, 0.15, yellow);
        line(e, s0, s1, 0.17, 0.15, yellow);
        for (const k of [-1, 1]) line(e, s0, s1, k * (half - 0.5), 0.15, white);
      } else line(e, s0, s1, 0, 0.15, yellow);
      for (let i = 0; i + 1 < L.length; i++) for (const k of [-1, 1]) dash(e, s0, s1, (k * (L[i] + L[i + 1])) / 2);
    }
  }
  // ── 골목 어귀 횡단보도 (큰길 보도를 따라)
  for (const z of paths.zebras) {
    if (z.sig >= 0) continue;
    for (const { e: i, s0, s1 } of z.at) {
      const e = net.edges[i], h = e.w / 2;
      along(e, 0, (s0 + s1) / 2, 0, Q);
      if (skip(Q[0], Q[1])) continue;
      for (let o = -h + 0.6; o < h - 0.2; o += 1.05) line(e, s0, s1, o, 0.5, white);
    }
  }
  // ── 차 없는 거리: 찻길 색 대신 보도 돌을 깖
  for (const e of net.edges) {
    if (!e.foot || e.w < 5) continue;
    along(e, 0, e.len / 2, 0, Q);
    if (skip(Q[0], Q[1])) continue;
    const trim = [e.a, e.b].map((k) => {
      const F = net.knots[k].out.map((q) => net.edges[q >> 1]), car = F.filter((f) => !f.foot && f.w >= 5);
      return car.length ? Math.max(...car.map((f) => f.w / 2)) : 0;
    });
    if (e.len - trim[0] - trim[1] < 0.5) continue;
    strip(sp, e, trim[0], e.len - trim[1], -e.w / 2, e.w / 2, e.w >= 12 ? 0.66 : 0.6, (n) => {
      for (let i = 0; i < n; i++) sc.push(paver.r, paver.g, paver.b);
    });
  }
  if (sp.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(sc, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, side: THREE.DoubleSide }));
    m.receiveShadow = true;
    root.add(m);
  }
  if (lp.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(lp.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute("aN", new THREE.Float32BufferAttribute(ln, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(lc, 3));
    g.setIndex(li);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uView = uView; // 1m가 몇 화소인지의 역수 (화소 하나의 m)
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec2 aN; uniform float uView; varying float vA;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n{ float w = 2.0 * length(aN), t = clamp(uView * 1.15, w, max(w, 1.1)); transformed.xz += aN * t / max(w, 1e-4); vA = 0.88 * pow(w / t, 0.75); }");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vA;").replace("#include <opaque_fragment>", "diffuseColor.a = vA;\n#include <opaque_fragment>");
    };
    mat.customProgramCacheKey = () => "kqm-traffic-marks";
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    m.renderOrder = 1;
    root.add(m);
  }
  return root;
}
