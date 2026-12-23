/**
 * 거리에서 보는 한옥: 지도 바닥 모양을 채(직사각형)로 나눠 벽·기와지붕·처마를 한 메시로 지음.
 * 지붕은 가운데가 처지고 추녀가 들리는 곡면, 기와골·서까래·사괴석·창살은 셰이더가 그림.
 * (지도 화면의 hanokKit은 멀리서 보는 용이라 조각이 많고 벽 무늬가 성겨서, 걷기에선 이걸 씀)
 */
import * as THREE from "three";
import { hanokUnits } from "../hanokKit";
import { W, type Assets } from "./assets";
import { hash, type StreetField } from "./field";
import { streetMaterial } from "./lit";

/** 기와골: p.x 처마 방향 m, p.y 비탈 방향 m → c 색, r 볼록함, sl 옆 기울기 */
export const TILE = `
void giwa(vec2 p, float px, float n1, out vec3 c, out float round_, out float sl){
  float a = fract(p.x / 0.28), rib = abs(a - 0.5) * 2.0;
  round_ = sqrt(max(0.0, 1.0 - rib * rib * 2.6));
  float lap = fract(p.y / 0.26);
  float far = smoothstep(0.03, 0.14, px);
  c = mix(vec3(0.042, 0.044, 0.048), vec3(0.088, 0.091, 0.097), round_) * (0.75 + 0.5 * vn(vec2(floor(p.x / 0.28) * 3.1, floor(p.y / 0.26) * 7.7)));
  c *= 1.0 - 0.45 * smoothstep(0.12, 0.0, lap) * (1.0 - far);
  c = mix(c, vec3(0.060, 0.062, 0.066), far * 0.8) * (0.85 + 0.35 * n1);
  sl = (a < 0.5 ? -1.0 : 1.0) * smoothstep(0.62, 0.2, rib) * rib * 1.5 * (1.0 - far);
  round_ = mix(round_, 0.7, far);
}`;

export function hanokMaterial(a: Assets) {
  return streetMaterial({
    key: "hanok",
    uniforms: { tWC: { value: a.wallC }, tWN: { value: a.wallN }, tIC: { value: a.winC }, tIM: { value: a.winM } },
    vertHead: "attribute vec4 aU; attribute vec4 aT; varying vec4 vU; flat varying vec4 vT; varying vec3 vT3;",
    vertEnd: "vU = aU; vT = aT; vT3 = normal;",
    fragHead: `uniform sampler2DArray tWC; uniform sampler2DArray tWN; uniform sampler2DArray tIC; uniform sampler2DArray tIM;
varying vec4 vU; flat varying vec4 vT; varying vec3 vT3;${TILE}`,
    frag: `
  float u = vU.x, v = vU.y, kind = vU.z, seed = vT.x, L = vT.y, H = vT.z, pal = vT.w;
  vec2 dU = vec2(dFdx(u), dFdy(u)), dV = vec2(dFdx(v), dFdy(v));
  float px = max(length(dU), length(dV));
  vec2 gx = vec2(dU.x, dV.x), gy = vec2(dU.y, dV.y);
  vec3 nw = normalize(vT3), T = normalize(vec3(nw.z, 0.0, -nw.x) + vec3(1e-5));
  float n1 = fbm(vec2(u, v) * vec2(0.35, 0.6) + seed * 20.0);
  sAO = vU.w;
  vec2 nn = vec2(0.0);
  float nk = 1.0 - smoothstep(0.012, 0.08, px);
  if (kind < 0.5) {
    // 벽
    float n = max(1.0, floor(L / (pal > 0.5 ? 3.1 : 2.5) + 0.5)), bw = L / n;
    float cu = u / bw, id = floor(cu), fx = (fract(cu) - 0.5) * bw; // 칸 가운데에서 거리
    float rnd = h21(vec2(id, seed * 77.0)), rw = fract(seed * 13.7);
    float base = 0.3, mid = pal > 0.5 ? 0.3 : 1.12, top = H - 0.26;
    float post = smoothstep(bw * 0.5 - 0.10, bw * 0.5 - 0.085, abs(fx));
    float beam = max(smoothstep(top, top + 0.01, v), pal > 0.5 ? 0.0 : smoothstep(0.075, 0.065, abs(v - mid)));
    float lay = v < base ? ${W.palace}.0 : (rw < 0.42 ? ${W.palace}.0 : rw < 0.74 ? ${W.hanok}.0 : -1.0);
    vec3 c = vec3(0.70, 0.67, 0.60) * (0.86 + 0.24 * n1); // 회벽
    float r = 0.9;
    c *= 1.0 - 0.26 * smoothstep(0.35, 0.75, vn(vec2(u * 2.3, v * 0.35) + seed * 9.0));
    c = mix(c, vec3(0.42, 0.37, 0.30), 0.35 * smoothstep(0.5, 0.8, fbm(vec2(u, v) * 0.9 + seed * 30.0)));
    if (v < mid && lay > 0.0) {
      float S = lay < ${W.palace}.5 ? 1.9 : 2.0;
      vec2 uv = vec2(u + seed * 11.0, v) / S;
      c = textureGrad(tWC, vec3(uv, lay), gx / S, gy / S).rgb * (0.84 + 0.3 * n1);
      vec3 nr = textureGrad(tWN, vec3(uv, lay), gx / S, gy / S).rgb;
      nn = (nr.xy * 2.0 - 1.0) * nk; r = nr.b;
      if (v < base) { c = mix(vec3(dot(c, vec3(0.33))), c, 0.35) * 0.9; }
    }
    float hz = step(0.5, beam); // 가로 부재는 나뭇결도 가로로
    vec2 wq = hz > 0.5 ? vec2(v * 0.5 + 0.03, u) : vec2(u * 0.5, v);
    vec2 wx = hz > 0.5 ? vec2(gx.y * 0.5, gx.x) : vec2(gx.x * 0.5, gx.y), wy = hz > 0.5 ? vec2(gy.y * 0.5, gy.x) : vec2(gy.x * 0.5, gy.y);
    vec3 wood = textureGrad(tWC, vec3(wq / 1.8, ${W.wood}.0), wx / 1.8, wy / 1.8).rgb * vec3(0.52, 0.44, 0.39);
    if (pal > 0.5) {
      // 궁궐: 석간주 기둥, 뇌록 창살, 단청 띠
      wood = vec3(0.23, 0.045, 0.028) * (0.85 + 0.3 * n1);
      if (v > base) {
        vec2 q = vec2(fract(cu * 2.0), clamp((v - base) / (top - base), 0.0, 1.0));
        vec2 g = abs(fract(vec2(q.x * bw * 0.5, v) / 0.13) - 0.5);
        float fr = max(step(0.44, abs(q.x - 0.5)), step(0.9, q.y) + step(q.y, 0.28) * step(0.2, abs(fract(q.y * 7.0) - 0.5)));
        float bar = max(smoothstep(0.36, 0.42, g.x), smoothstep(0.36, 0.42, g.y)) * step(0.28, q.y);
        vec3 green = vec3(0.045, 0.16, 0.115);
        c = mix(mix(vec3(0.55, 0.50, 0.40), green, clamp(bar + step(q.y, 0.28), 0.0, 1.0)), green * 0.8, clamp(fr, 0.0, 1.0));
        c = mix(c, vec3(0.20, 0.24, 0.17), smoothstep(0.03, 0.12, px));
        r = 0.7;
        sEmis = vec3(1.0, 0.62, 0.3) * 0.5 * (1.0 - clamp(bar + fr, 0.0, 1.0)) * step(0.28, q.y) * uNight * step(0.4, rnd);
      }
      if (v > top - 0.12) {
        float z = fract(u / 0.62);
        vec3 d = z < 0.42 ? vec3(0.03, 0.17, 0.12) : z < 0.5 ? vec3(0.75, 0.72, 0.62) : z < 0.62 ? vec3(0.42, 0.06, 0.03) : z < 0.7 ? vec3(0.62, 0.32, 0.06) : z < 0.88 ? vec3(0.03, 0.09, 0.26) : vec3(0.75, 0.72, 0.62);
        c = mix(d, vec3(0.10, 0.15, 0.11), smoothstep(0.03, 0.14, px)); r = 0.75; beam = 0.0; post = 0.0;
      }
    } else if (v > mid && v < top) {
      vec2 cuv = vec2(fract(cu), (v - mid) / (top - mid));
      if (rnd < 0.62 && bw > 1.5) {
        vec2 sx = vec2(gx.x / bw, gx.y / (top - mid)), sy = vec2(gy.x / bw, gy.y / (top - mid));
        vec4 im = textureGrad(tIM, vec3(cuv, 10.0), sx, sy);
        vec3 ic = textureGrad(tIC, vec3(cuv, 10.0), sx, sy).rgb;
        float m = smoothstep(0.25, 0.75, im.r);
        c = mix(c, ic, m); r = mix(r, 0.8, m);
        sEmis = ic * vec3(1.0, 0.72, 0.42) * 1.7 * m * im.b * uNight * step(rnd, 0.45);
      }
    }
    // 대문: 널문 두 짝
    if (pal < 0.5 && rnd > 0.86 && bw > 1.8 && v < 2.2 && abs(fx) < 1.0) {
      c = textureGrad(tWC, vec3(vec2(u, v) / 1.8, ${W.wood}.0), gx / 1.8, gy / 1.8).rgb * vec3(0.55, 0.42, 0.34);
      c *= 1.0 - 0.75 * smoothstep(0.02, 0.008, abs(fx));
      float ring = abs(length(vec2(abs(fx) - 0.16, v - 1.15)) - 0.05);
      c = mix(c, vec3(0.10, 0.09, 0.07), smoothstep(0.016, 0.008, ring));
      c = mix(c, wood, max(smoothstep(0.9, 0.91, abs(fx)), smoothstep(2.08, 2.09, v))); r = 0.8; nn = vec2(0.0);
      beam = 0.0;
    }
    float wd = max(post * step(base, v), beam);
    c = mix(c, wood, wd); r = mix(r, 0.75, wd); nn *= 1.0 - wd;
    // 기둥·중방 옆 그늘, 처마 밑 그늘, 아래쪽 흙때
    c *= 1.0 - 0.3 * (1.0 - wd) * smoothstep(bw * 0.5 - 0.22, bw * 0.5 - 0.1, abs(fx));
    c *= 0.78 + 0.22 * smoothstep(0.0, 0.8, v);
    sAO *= mix(0.42, 1.0, smoothstep(H, H - 1.5, v)) * mix(0.7, 1.0, smoothstep(0.0, 0.7, v));
    diffuseColor.rgb = c; sRough = r;
  } else if (kind < 1.5) {
    vec3 c; float rd, sl;
    giwa(vec2(u, v), px, n1, c, rd, sl);
    diffuseColor.rgb = c * 0.85; sRough = 0.7; sSpec = 0.035; sRefl = 0.55; sAO *= 0.55 + 0.45 * rd;
    vec3 Tr = normalize(cross(vec3(0.0, 1.0, 0.0), nw) + vec3(1e-5));
    normal = normalize((viewMatrix * vec4(normalize(nw + Tr * sl), 0.0)).xyz);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.83, 0.88), uSnow * 0.9);
  } else if (kind < 2.5) {
    // 처마 끝 막새
    float a = fract(u / 0.28);
    float disc = 1.0 - smoothstep(0.30, 0.34, length(vec2((a - 0.5) * 0.28, v - 0.08) / 0.2));
    float rim = disc * smoothstep(0.17, 0.25, length(vec2((a - 0.5) * 0.28, v - 0.08) / 0.2));
    vec3 c = mix(vec3(0.058, 0.060, 0.064) * (0.6 + 0.6 * smoothstep(0.02, 0.10, v)), vec3(0.082, 0.085, 0.090) + 0.06 * rim, disc);
    diffuseColor.rgb = mix(c, vec3(0.066), smoothstep(0.03, 0.12, px)) * (0.8 + 0.3 * n1); sRough = 0.8;
  } else if (kind < 3.5) {
    // 용마루·내림마루: 기와 켜 + 회 줄
    float s = abs(fract(v / 0.062) - 0.5);
    vec3 c = mix(vec3(0.062, 0.064, 0.069), vec3(0.40, 0.385, 0.35), smoothstep(0.34, 0.42, s) * (1.0 - smoothstep(0.01, 0.05, px)));
    c = mix(c, vec3(0.11, 0.11, 0.112), smoothstep(0.01, 0.05, px));
    diffuseColor.rgb = c * (0.8 + 0.4 * n1); sRough = 0.8;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.83, 0.88), uSnow * 0.9 * smoothstep(0.5, 0.9, nw.y));
  } else if (kind < 4.5) {
    // 처마 밑: 서까래와 앙토
    float a = abs(fract(u / 0.3) - 0.5) * 2.0;
    float raf = smoothstep(0.52, 0.42, a);
    vec3 wd = pal > 0.5 ? vec3(0.05, 0.13, 0.10) : vec3(0.17, 0.10, 0.06);
    vec3 c = mix(pal > 0.5 ? vec3(0.22, 0.05, 0.03) : vec3(0.40, 0.36, 0.30), wd * (0.65 + 0.5 * sqrt(max(0.0, 1.0 - a * a * 3.6))), raf);
    diffuseColor.rgb = mix(c, mix(wd, vec3(0.3, 0.27, 0.22), 0.4), smoothstep(0.05, 0.16, px)) * (0.85 + 0.2 * n1);
    sRough = 0.9; sAO *= mix(0.34, 0.75, smoothstep(0.0, 0.9, v)); sBounce = 1.6;
  } else {
    // 합각(세모 벽)과 박공널
    vec2 uv = vec2(u, v) / 2.0;
    vec3 c = textureGrad(tWC, vec3(uv, ${W.hanok}.0), gx * 0.5, gy * 0.5).rgb;
    diffuseColor.rgb = c * (0.85 + 0.25 * n1); sRough = 0.9; sAO *= 0.7;
  }
  if (kind < 0.5) {
    vec3 w = normalize(nw + T * nn.x + vec3(0.0, nn.y, 0.0));
    normal = normalize((viewMatrix * vec4(w, 0.0)).xyz);
  }`,
  });
}

/** 한옥 무리 → 메시 하나. 채로 나누지 못한 건물 번호는 rest로 돌려줌 */
export function buildHanok(f: StreetField, ids: number[], heightAt: (x: number, z: number) => number, gy: number, mat: THREE.Material) {
  const pos: number[] = [], nor: number[] = [], U: number[] = [], Tt: number[] = [], idx: number[] = [];
  const rest: number[] = [];
  for (const i of ids) {
    const b = f.data.b[i];
    const units = hanokUnits(b.slice(2)).filter((u) => u.A > 1.1 && u.B > 0.9);
    if (!units.length) {
      rest.push(i);
      continue;
    }
    units.forEach((un, k) => {
      const sd = hash(i * 17 + k * 5 + 1);
      const pal = f.inside("h", un.cx, un.cz) ? 1 : 0;
      const cs = Math.cos(un.ang), sn = Math.sin(un.ang);
      const inset = pal ? 0.12 * un.B : 0.12;
      const a = un.A - inset, c = un.B - inset; // 벽
      const ov = pal ? 1.15 : 0.62 + 0.12 * sd; // 처마 내밈
      const ae = a + ov, ce = c + ov;
      const g0 = gy + Math.min(heightAt(un.cx, un.cz), heightAt(un.cx + cs * a, un.cz + sn * a), heightAt(un.cx - cs * a, un.cz - sn * a));
      const H = pal ? Math.min(4.6, 2.7 + 0.22 * c) : 2.55 + 0.35 * sd;
      const rise = Math.min(pal ? 4.6 : 2.5, 0.5 * ce + 0.12);
      const gable = a / c > 2.1 || c < 1.6;
      const vg = gable ? 0 : 0.52;
      const yE = g0 + H - 0.16;
      const sky = (lx: number, lz: number) => 0.3 + 0.7 * f.sky(un.cx + lx * cs - lz * sn, un.cz + lx * sn + lz * cs, 1.5);
      const vtx = (lx: number, y: number, lz: number, n: [number, number, number], u: number, v: number, kd: number, ao: number, L = 0) => {
        pos.push(un.cx + lx * cs - lz * sn, y, un.cz + lx * sn + lz * cs);
        nor.push(n[0] * cs - n[2] * sn, n[1], n[0] * sn + n[2] * cs);
        U.push(u, v, kd, ao);
        Tt.push(sd, L, H, pal);
        return pos.length / 3 - 1;
      };
      /** 네모: 밖에서 볼 때 왼아래, 오른아래, 오른위, 왼위 */
      const q = (A: number, B: number, C: number, D: number) => idx.push(A, B, C, A, C, D);
      // 벽 네 면 (밖에서 볼 때 u가 오른쪽으로)
      const wall = (x0: number, z0: number, x1: number, z1: number, n: [number, number, number]) => {
        const L = Math.hypot(x1 - x0, z1 - z0), s = sky((x0 + x1) / 2 + n[0] * 1.4, (z0 + z1) / 2 + n[2] * 1.4);
        q(vtx(x0, g0 - 0.6, z0, n, 0, -0.6, 0, s, L), vtx(x1, g0 - 0.6, z1, n, L, -0.6, 0, s, L), vtx(x1, g0 + H, z1, n, L, H, 0, s, L), vtx(x0, g0 + H, z0, n, 0, H, 0, s, L));
      };
      wall(-a, c, a, c, [0, 0, 1]);
      wall(a, -c, -a, -c, [0, 0, -1]);
      wall(a, c, a, -c, [1, 0, 0]);
      wall(-a, -c, -a, c, [-1, 0, 0]);
      // 지붕 면
      const lift = pal ? 0.55 : 0.3;
      const hv = (v: number) => rise * (0.7 * v + 0.3 * v * v);
      const dh = (v: number) => rise * (0.7 + 0.6 * v);
      const Lx = (v: number) => (gable ? a + 0.5 : v <= vg ? ae - ce * v * 0.92 : ae - ce * vg * 0.92 + 0.28);
      const P = (t: number, v: number, sz: number): [number, number, number] => {
        const e = Math.pow(Math.abs(t), 3) * Math.pow(1 - v, 1.6);
        return [t * Lx(v), yE + hv(v) + lift * e, sz * (ce * (1 - v) + 0.14 * e)];
      };
      const nu = a > 5 ? 10 : 6, VS = gable ? [0, 0.3, 0.65, 1] : [0, 0.26, vg, vg + 0.001, 0.76, 1];
      const sl = Math.hypot(1, dh(0.5) / ce);
      for (const sz of [1, -1]) {
        const ids2: number[][] = [];
        for (const v of VS) {
          const n = new THREE.Vector3(0, ce, sz * dh(v)).normalize();
          const row: number[] = [];
          for (let j = 0; j <= nu; j++) {
            const p = P((j / nu) * 2 - 1, v, sz);
            row.push(vtx(p[0], p[1], p[2], [n.x, n.y, n.z], p[0] * sz, v * ce * sl, 1, 1));
          }
          ids2.push(row);
        }
        for (let r = 0; r + 1 < VS.length; r++) {
          if (VS[r + 1] - VS[r] < 0.01) continue;
          for (let j = 0; j < nu; j++) {
            const A = ids2[r][j], B = ids2[r][j + 1], C = ids2[r + 1][j + 1], D = ids2[r + 1][j];
            if (sz > 0) q(A, B, C, D);
            else q(B, A, D, C);
          }
        }
        // 처마 끝과 처마 밑
        for (let j = 0; j < nu; j++) {
          const p0 = P((j / nu) * 2 - 1, 0, sz), p1 = P(((j + 1) / nu) * 2 - 1, 0, sz);
          const n: [number, number, number] = [0, 0, sz];
          const A = vtx(p0[0], p0[1] - 0.17, p0[2], n, p0[0], 0, 2, 0.8), B = vtx(p1[0], p1[1] - 0.17, p1[2], n, p1[0], 0, 2, 0.8), C = vtx(p1[0], p1[1], p1[2], n, p1[0], 0.17, 2, 0.8), D = vtx(p0[0], p0[1], p0[2], n, p0[0], 0.17, 2, 0.8);
          if (sz > 0) q(A, B, C, D);
          else q(B, A, D, C);
          const w0 = Math.max(-a, Math.min(a, p0[0])), w1 = Math.max(-a, Math.min(a, p1[0]));
          const m: [number, number, number] = [0, -1, 0];
          const E = vtx(p0[0], p0[1] - 0.17, p0[2] - sz * 0.02, m, p0[0], ov, 4, 0.8), F = vtx(p1[0], p1[1] - 0.17, p1[2] - sz * 0.02, m, p1[0], ov, 4, 0.8), G_ = vtx(w1, g0 + H + 0.03, sz * c, m, p1[0], 0, 4, 0.8), H_ = vtx(w0, g0 + H + 0.03, sz * c, m, p0[0], 0, 4, 0.8);
          if (sz > 0) q(F, E, H_, G_);
          else q(E, F, G_, H_);
        }
      }
      // 옆면
      for (const sx of [1, -1]) {
        const n: [number, number, number] = [sx, 0, 0];
        if (gable) {
          // 맞배: 옆은 세모 벽 + 박공 테두리
          const y1 = g0 + H, top = yE + rise;
          const A = vtx(sx * a, y1, sx * c, n, -c, 0, 5, 0.8), B = vtx(sx * a, y1, -sx * c, n, c, 0, 5, 0.8), C = vtx(sx * a, top - 0.1, 0, n, 0, rise, 5, 0.8);
          idx.push(A, B, C);
          for (const sz of [1, -1])
            for (let r = 0; r + 1 < VS.length; r++) {
              const p = P(sx, VS[r], sz), s = P(sx, VS[r + 1], sz);
              const E = vtx(p[0], p[1] - 0.24, p[2], n, 0, 0, 3, 0.8), F = vtx(s[0], s[1] - 0.24, s[2], n, 1, 0, 3, 0.8), G_ = vtx(s[0], s[1] + 0.1, s[2], n, 1, 0.34, 3, 0.8), H_ = vtx(p[0], p[1] + 0.1, p[2], n, 0, 0.34, 3, 0.8);
              if (sx * sz > 0) q(E, F, G_, H_);
              else q(F, E, H_, G_);
              // 밑면
              const m: [number, number, number] = [0, -1, 0];
              const J = vtx(p[0], p[1] - 0.2, p[2], m, p[2], 0.5, 4, 0.7), K = vtx(s[0], s[1] - 0.2, s[2], m, s[2], 0.5, 4, 0.7), M = vtx(sx * a, s[1] - 0.2, s[2], m, s[2], 0, 4, 0.7), N = vtx(sx * a, p[1] - 0.2, p[2], m, p[2], 0, 4, 0.7);
              if (sx * sz > 0) q(K, J, N, M);
              else q(J, K, M, N);
            }
        } else {
          const nz = 6, V2 = [0, 0.26, vg];
          const S = (t: number, v: number): [number, number, number] => {
            const e = Math.pow(Math.abs(t), 3) * Math.pow(1 - v, 1.6);
            return [sx * (Lx(v) + 0.14 * e), yE + hv(v) + lift * e, t * ce * (1 - v)];
          };
          const rows = V2.map((v) => {
            const nn = new THREE.Vector3(sx * dh(v), ce, 0).normalize();
            return Array.from({ length: nz + 1 }, (_, j) => {
              const p = S((j / nz) * 2 - 1, v);
              return vtx(p[0], p[1], p[2], [nn.x, nn.y, 0], -p[2] * sx, v * ce * sl, 1, 1);
            });
          });
          for (let r = 0; r + 1 < V2.length; r++)
            for (let j = 0; j < nz; j++) {
              const A = rows[r][j], B = rows[r][j + 1], C = rows[r + 1][j + 1], D = rows[r + 1][j];
              if (sx > 0) q(B, A, D, C);
              else q(A, B, C, D);
            }
          for (let j = 0; j < nz; j++) {
            const p0 = S((j / nz) * 2 - 1, 0), p1 = S(((j + 1) / nz) * 2 - 1, 0);
            const A = vtx(p0[0], p0[1] - 0.17, p0[2], n, p0[2], 0, 2, 0.8), B = vtx(p1[0], p1[1] - 0.17, p1[2], n, p1[2], 0, 2, 0.8), C = vtx(p1[0], p1[1], p1[2], n, p1[2], 0.17, 2, 0.8), D = vtx(p0[0], p0[1], p0[2], n, p0[2], 0.17, 2, 0.8);
            if (sx > 0) q(B, A, D, C);
            else q(A, B, C, D);
            const w0 = Math.max(-c, Math.min(c, p0[2])), w1 = Math.max(-c, Math.min(c, p1[2]));
            const m: [number, number, number] = [0, -1, 0];
            const E = vtx(p0[0], p0[1] - 0.17, p0[2], m, p0[2], ov, 4, 0.8), F = vtx(p1[0], p1[1] - 0.17, p1[2], m, p1[2], ov, 4, 0.8), G_ = vtx(sx * a, g0 + H + 0.03, w1, m, p1[2], 0, 4, 0.8), H_ = vtx(sx * a, g0 + H + 0.03, w0, m, p0[2], 0, 4, 0.8);
            if (sx > 0) q(E, F, G_, H_);
            else q(F, E, H_, G_);
          }
          // 합각
          const xg = sx * (Lx(vg)), yb = yE + hv(vg) - 0.05, wz = ce * (1 - vg);
          const A = vtx(xg, yb, sx * wz, n, -wz, 0, 5, 0.9), B = vtx(xg, yb, -sx * wz, n, wz, 0, 5, 0.9), C = vtx(xg, yE + rise - 0.05, 0, n, 0, rise * 0.5, 5, 0.9);
          idx.push(A, B, C);
        }
      }
      // 마루: 용마루(가운데 처짐), 내림마루·추녀마루
      const bar = (pts: [number, number, number][], w: number, h: number) => {
        for (let j = 0; j + 1 < pts.length; j++) {
          const p = pts[j], s = pts[j + 1];
          const dx = s[0] - p[0], dz = s[2] - p[2], l = Math.hypot(dx, dz) || 1;
          const nx = -dz / l, nz = dx / l; // 진행 방향의 오른쪽(+x 진행이면 +z)
          const len = Math.hypot(l, s[1] - p[1]);
          for (const sd2 of [1, -1]) {
            const n: [number, number, number] = [nx * sd2, 0.1, nz * sd2], o = w * sd2;
            const A = vtx(p[0] + nx * o, p[1] - 0.12, p[2] + nz * o, n, 0, 0, 3, 0.95), B = vtx(s[0] + nx * o, s[1] - 0.12, s[2] + nz * o, n, len, 0, 3, 0.95), C = vtx(s[0] + nx * o, s[1] + h, s[2] + nz * o, n, len, h + 0.12, 3, 0.95), D = vtx(p[0] + nx * o, p[1] + h, p[2] + nz * o, n, 0, h + 0.12, 3, 0.95);
            if (sd2 > 0) q(A, B, C, D);
            else q(B, A, D, C);
          }
          const m: [number, number, number] = [0, 1, 0];
          q(vtx(p[0] + nx * w, p[1] + h, p[2] + nz * w, m, 0, 0.03, 3, 1), vtx(s[0] + nx * w, s[1] + h, s[2] + nz * w, m, len, 0.03, 3, 1), vtx(s[0] - nx * w, s[1] + h, s[2] - nz * w, m, len, 0.03, 3, 1), vtx(p[0] - nx * w, p[1] + h, p[2] - nz * w, m, 0, 0.03, 3, 1));
        }
        // 양 끝 막음
        for (const [p, s, e] of [[pts[0], pts[1], -1], [pts[pts.length - 1], pts[pts.length - 2], 1]] as const) {
          const dx = p[0] - s[0], dz = p[2] - s[2], l = Math.hypot(dx, dz) || 1;
          const n: [number, number, number] = [dx / l, 0, dz / l], rx = dz / l, rz = -dx / l; // 밖에서 볼 때 오른쪽
          void e;
          q(vtx(p[0] - rx * w, p[1] - 0.12, p[2] - rz * w, n, 0, 0, 3, 0.95), vtx(p[0] + rx * w, p[1] - 0.12, p[2] + rz * w, n, w * 2, 0, 3, 0.95), vtx(p[0] + rx * w, p[1] + h, p[2] + rz * w, n, w * 2, h + 0.12, 3, 0.95), vtx(p[0] - rx * w, p[1] + h, p[2] - rz * w, n, 0, h + 0.12, 3, 0.95));
        }
      };
      const xr = Lx(1), yr = yE + rise, rh = pal ? 0.5 : 0.3;
      bar([-1, -0.72, -0.36, 0, 0.36, 0.72, 1].map((t) => [t * xr, yr + 0.02 + (pal ? 0.3 : 0.16) * Math.abs(t) ** 2.6, 0]), 0.12, rh);
      for (const sx of [1, -1])
        for (const sz of [1, -1]) {
          const line: [number, number, number][] = (gable ? [1, 0.6, 0.25, 0.02] : [1, 0.8, vg + 0.02]).map((v) => {
            const p = P(sx * (gable ? 0.985 : 0.97), v, sz);
            return [p[0], p[1], p[2]];
          });
          bar(line, 0.09, pal ? 0.3 : 0.18);
          if (!gable) bar([vg, 0.3, 0.12, 0.01].map((v) => P(sx * 0.995, v, sz)), 0.1, pal ? 0.32 : 0.2);
        }
    });
  }
  if (!idx.length) return { mesh: null, rest };
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Int8BufferAttribute(new Int8Array(nor.map((v) => Math.round(v * 127))), 3, true));
  g.setAttribute("aU", new THREE.Float32BufferAttribute(U, 4));
  g.setAttribute("aT", new THREE.Float32BufferAttribute(Tt, 4));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  return { mesh: m, rest };
}
