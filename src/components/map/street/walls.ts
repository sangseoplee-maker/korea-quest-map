/** 궁궐 담장(사괴석 + 기와 얹은 담)과 전봇대 전선 */
import * as THREE from "three";
import { W, type Assets } from "./assets";
import type { StreetField } from "./field";
import { streetMaterial } from "./lit";

export function palaceWallMaterial(a: Assets) {
  return streetMaterial({
    key: "pwall",
    uniforms: { tWC: { value: a.wallC }, tWN: { value: a.wallN } },
    vertHead: "attribute vec4 aU; varying vec4 vU; varying vec3 vT3;", // 길이 방향 m, 높이/비탈 m, 종류(0 돌 1 기와 2 회벽 띠), 하늘
    vertEnd: "vU = aU; vT3 = normal;",
    fragHead: "uniform sampler2DArray tWC; uniform sampler2DArray tWN; varying vec4 vU; varying vec3 vT3;",
    frag: `
  float px = max(length(vec2(dFdx(vU.x), dFdy(vU.x))), length(vec2(dFdx(vU.y), dFdy(vU.y))));
  vec3 nw = normalize(vT3);
  vec3 T = normalize(vec3(-nw.z, 0.0, nw.x) + vec3(1e-5));
  float n1 = fbm(vU.xy * vec2(0.35, 0.6));
  if (vU.z < 0.5) {
    vec2 uv = vU.xy / 2.4;
    vec3 c = texture(tWC, vec3(uv, ${W.palace}.0)).rgb, nr = texture(tWN, vec3(uv, ${W.palace}.0)).rgb;
    vec3 c2 = texture(tWC, vec3(uv * vec2(-1.0, 1.0) + vec2(0.37, 0.5), ${W.palace}.0)).rgb;
    c = mix(c, c2, smoothstep(0.48, 0.52, vn(floor(vU.xy / vec2(2.4, 1.2)) * 3.7)) * 0.0) * (0.82 + 0.32 * n1);
    c *= 0.72 + 0.28 * smoothstep(-0.2, 0.9, vU.y);
    c *= 1.0 - 0.3 * smoothstep(0.45, 0.75, vn(vec2(vU.x * 1.8, vU.y * 0.16))) * smoothstep(1.0, 3.2, vU.y);
    c = mix(c, vec3(0.10, 0.13, 0.06), 0.35 * smoothstep(0.55, 0.8, fbm(vU.xy * 0.9 + 3.0)) * smoothstep(1.2, 0.0, vU.y));
    diffuseColor.rgb = c; sRough = nr.b;
    vec2 nn = (nr.xy * 2.0 - 1.0) * 1.25 * (1.0 - smoothstep(0.015, 0.09, px));
    normal = normalize((viewMatrix * vec4(normalize(nw + T * nn.x + vec3(0.0, nn.y, 0.0)), 0.0)).xyz);
    sAO = vU.w * mix(0.62, 1.0, smoothstep(0.0, 1.2, vU.y)) * mix(0.5, 1.0, smoothstep(3.75, 3.2, vU.y));
  } else if (vU.z < 1.5) {
    // 기와골: 수키와가 28cm마다 볼록, 비탈 따라 겹침 줄
    float a = fract(vU.x / 0.28), rib = abs(a - 0.5) * 2.0;
    float round_ = sqrt(max(0.0, 1.0 - rib * rib * 2.6));
    float lap = fract(vU.y / 0.26);
    float far = smoothstep(0.03, 0.14, px);
    vec3 c = mix(vec3(0.042, 0.044, 0.048), vec3(0.085, 0.088, 0.094), round_) * (0.75 + 0.5 * vn(vec2(floor(vU.x / 0.28) * 3.1, floor(vU.y / 0.26) * 7.7)));
    c *= 1.0 - 0.45 * smoothstep(0.12, 0.0, lap) * (1.0 - far);
    c = mix(c, vec3(0.058), far * 0.8) * (0.85 + 0.35 * n1);
    diffuseColor.rgb = c; sRough = 0.62; sSpec = 0.045;
    float sl = (a < 0.5 ? -1.0 : 1.0) * smoothstep(0.62, 0.2, rib) * rib * 1.5 * (1.0 - far);
    normal = normalize((viewMatrix * vec4(normalize(nw + T * sl), 0.0)).xyz);
    sAO = vU.w * (0.55 + 0.45 * round_);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.83, 0.88), uSnow * 0.9);
  } else {
    // 처마 끝 막새·회
    float a = fract(vU.x / 0.28);
    float disc = 1.0 - smoothstep(0.32, 0.36, length(vec2((a - 0.5) * 0.28, vU.y - 0.07) / 0.2));
    diffuseColor.rgb = mix(vec3(0.42, 0.40, 0.36), vec3(0.075), disc) * (0.8 + 0.3 * n1); sRough = 0.8; sAO = vU.w * 0.8;
  }`,
  });
}

const segHit = (ax: number, az: number, bx: number, bz: number, cx: number, cz: number, dx: number, dz: number) => {
  const r1 = bx - ax, r2 = bz - az, s1 = dx - cx, s2 = dz - cz;
  const den = r1 * s2 - r2 * s1;
  if (Math.abs(den) < 1e-6) return -1;
  const t = ((cx - ax) * s2 - (cz - az) * s1) / den, u = ((cx - ax) * r2 - (cz - az) * r1) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
};

/** 큰 궁궐 경내 둘레에 담 세우기. 길이 지나가는 곳과 문(명소 모형) 자리는 비움 */
export function buildPalaceWalls(f: StreetField, heightAt: (x: number, z: number) => number, y0: number, mat: THREE.Material, skip: (x: number, z: number) => boolean, courts: number[][] = []): THREE.Group {
  const g = new THREE.Group();
  const seen = new Set<string>();
  const Hs = 3.35, T = 0.45, OV = 0.42, R = 0.62; // 돌 높이, 반두께, 처마 내밈, 지붕 높이
  for (const p of [...(f.data.h ?? []), ...courts]) {
    let a = 0, x0 = 1e9, z0 = 1e9;
    for (let i = 0, j = p.length - 2; i + 1 < p.length; j = i, i += 2) {
      a += p[j] * p[i + 1] - p[i] * p[j + 1];
      x0 = Math.min(x0, p[i]);
      z0 = Math.min(z0, p[i + 1]);
    }
    const sig = Math.round(Math.abs(a)) + ":" + Math.round(x0) + ":" + Math.round(z0);
    if ((Math.abs(a) / 2 < 60000 && !courts.includes(p)) || seen.has(sig)) continue;
    seen.add(sig);
    const pos: number[] = [], nor: number[] = [], U: number[] = [], idx: number[] = [];
    const wall = (ax: number, az: number, bx: number, bz: number, u0: number) => {
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.6) return;
      const ux = (bx - ax) / L, uz = (bz - az) / L, nx = uz, nz = -ux;
      const ya = y0 + heightAt(ax, az), yb = y0 + heightAt(bx, bz);
      f.addWall(ax + nx * T, az + nz * T, bx + nx * T, bz + nz * T);
      f.addWall(ax - nx * T, az - nz * T, bx - nx * T, bz - nz * T);
      this_walls.push([ax, az, bx, bz]);
      const quad = (o0: number, h0: number, o1: number, h1: number, kind: number, v0: number, v1: number, N: [number, number, number], flip: boolean, sky: number) => {
        const b = pos.length / 3;
        pos.push(ax + nx * o0, ya + h0, az + nz * o0, bx + nx * o0, yb + h0, bz + nz * o0, bx + nx * o1, yb + h1, bz + nz * o1, ax + nx * o1, ya + h1, az + nz * o1);
        for (let i = 0; i < 4; i++) nor.push(...N);
        U.push(u0, v0, kind, sky, u0 + L, v0, kind, sky, u0 + L, v1, kind, sky, u0, v1, kind, sky);
        idx.push(...(flip ? [b, b + 2, b + 1, b, b + 3, b + 2] : [b, b + 1, b + 2, b, b + 2, b + 3]));
      };
      for (const s of [1, -1]) {
        const mx = (ax + bx) / 2 + nx * s * 2, mz = (az + bz) / 2 + nz * s * 2;
        const sky = 0.35 + 0.65 * f.sky(mx, mz, 1);
        const N: [number, number, number] = [nx * s, 0, nz * s];
        quad(T * s, -0.5, T * s, Hs, 0, -0.5, Hs, N, s > 0, sky);
        quad((T + OV) * s, Hs - 0.02, (T + OV) * s, Hs + 0.13, 2, 0, 0.15, N, s > 0, sky);
        quad(T * s, Hs, (T + OV) * s, Hs - 0.02, 2, 0.4, 0.8, [0, -1, 0], s > 0, sky * 0.5);
        const l = Math.hypot(T + OV, R);
        quad((T + OV) * s, Hs + 0.13, 0.11 * s, Hs + R, 1, 0, l, [(nx * s * R) / l, (T + OV) / l, (nz * s * R) / l], s > 0, 1);
        quad(0.11 * s, Hs + R - 0.02, 0.11 * s, Hs + R + 0.17, 2, 0.4, 0.6, N, s > 0, 1);
      }
      quad(0.11, Hs + R + 0.17, -0.11, Hs + R + 0.17, 1, 0, 0.1, [0, 1, 0], true, 1);
      // 끝막음
      for (const e of [0, 1]) {
        const X = e ? bx : ax, Z = e ? bz : az, Y = e ? yb : ya, sg = e ? 1 : -1;
        const b = pos.length / 3;
        pos.push(X + nx * T, Y - 0.5, Z + nz * T, X - nx * T, Y - 0.5, Z - nz * T, X - nx * T, Y + Hs, Z - nz * T, X + nx * T, Y + Hs, Z + nz * T);
        for (let i = 0; i < 4; i++) nor.push(ux * sg, 0, uz * sg);
        U.push(0, -0.5, 0, 0.8, T * 2, -0.5, 0, 0.8, T * 2, Hs, 0, 0.8, 0, Hs, 0, 0.8);
        idx.push(...(e ? [b, b + 1, b + 2, b, b + 2, b + 3] : [b, b + 2, b + 1, b, b + 3, b + 2]));
      }
    };
    /** 꺾인 모서리에서 바깥쪽이 벌어지지 않게 늘일 길이 (세 꼭짓점 번호) */
    const turn = (i: number, j: number, k: number) => {
      const N = p.length, at = (q: number) => [p[(q + N) % N], p[((q + N) % N) + 1]];
      const [a, b, c] = [at(i), at(j), at(k)], d = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
      return Math.min(0.5, T * Math.abs(Math.tan(Math.atan2(Math.sin(d), Math.cos(d)) / 2)));
    };
    let u = 0;
    for (let i = 0; i + 1 < p.length; i += 2) {
      const j = i + 2 < p.length ? i + 2 : 0;
      const ax = p[i], az = p[i + 1], bx = p[j], bz = p[j + 1];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.5) continue;
      const edge = (v: number, m: number) => Math.abs(v) > m - 4;
      if ((edge(ax, f.hw) && edge(bx, f.hw)) || (edge(az, f.hd) && edge(bz, f.hd))) continue; // 지도 끝에서 잘린 변
      // 길이 담을 가로지르는 곳 = 문
      const cut: [number, number][] = [];
      for (const l of f.lines)
        for (let k = 0; k + 3 < l.pts.length; k += 2) {
          const t = segHit(ax, az, bx, bz, l.pts[k], l.pts[k + 1], l.pts[k + 2], l.pts[k + 3]);
          if (t >= 0) cut.push([t * L - Math.max(1.8, l.w * 0.6), t * L + Math.max(1.8, l.w * 0.6)]);
        }
      const step = 1;
      const hit = (t: number) => {
        const x = ax + ((bx - ax) * t) / L, z = az + ((bz - az) * t) / L;
        for (const o of [0, 0.9, -0.9]) {
          const i = f.building(x + ((bz - az) / L) * o, z - ((bx - ax) / L) * o, true);
          if (i >= 0 && (!o || f.passes.has(i))) return i;
        }
        return -1;
      };
      /** 담이 건물과 만나는 자리: 윤곽을 찾아 옆벽이 물러난 만큼 더 들어감 (q0 건물 안, q1 밖) */
      const meet = (q0: number, q1: number) => {
        const d = Math.sign(q0 - q1), b = f.passes.get(hit(q0))?.find((p) => p)?.B;
        for (let n = 0; n < 6; n++) {
          const m = (q0 + q1) / 2;
          if (hit(m) >= 0) q0 = m;
          else q1 = m;
        }
        return q1 + d * (b ? 0.12 * b + 0.12 : 0.9);
      };
      let s0 = -1, was = false;
      const n = Math.max(1, Math.ceil(L / step));
      for (let k = 0; k <= n; k++) {
        const s = Math.min(L, k * step), sm = Math.min(L, s + step / 2);
        const x = ax + ((bx - ax) * sm) / L, z = az + ((bz - az) * sm) / L;
        // 담에 걸쳐 선 문루: 담은 그 옆벽까지만 (0.9m 물려서). 담 선이 문 앞면과 겹치면 옆으로 조금 비켜서도 봄
        const inB = hit(sm) >= 0;
        const open = k === n || inB || cut.some(([q, w]) => sm > q && sm < w) || skip(x, z) || f.carriage(x, z) < 0.4;
        if (!open && s0 < 0) s0 = was ? Math.max(0, meet(sm - step, sm)) : s;
        if (open && s0 >= 0) {
          const e = inB ? Math.min(L, meet(sm, sm - step)) : s;
          const q0 = s0 < 0.01 ? -turn(i - 2, i, j) : s0, q1 = e > L - 0.01 ? L + turn(i, j, j + 2) : e;
          wall(ax + ((bx - ax) * q0) / L, az + ((bz - az) * q0) / L, ax + ((bx - ax) * q1) / L, az + ((bz - az) * q1) / L, u + q0);
          s0 = -1;
        }
        was = inB;
      }
      u += L;
    }
    if (!idx.length) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("aU", new THREE.Float32BufferAttribute(U, 4));
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    g.add(m);
  }
  return g;
}
/** 담 가운데 선들 (부딪힘) */
export const this_walls: [number, number, number, number][] = [];

/** 전봇대 사이 전선 */
export function buildWires(poles: { x: number; y: number; z: number; ry: number; line: number }[]): THREE.LineSegments | null {
  const p: number[] = [];
  const W3: [number, number][] = [[-0.75, 8.37], [-0.35, 8.37], [0.35, 8.37], [0.75, 8.37], [-0.75, 7.5], [0.35, 7.5], [0.75, 7.5], [0.1, 5.5], [-0.1, 5.35], [0.0, 5.2]];
  for (let i = 0; i + 1 < poles.length; i++) {
    const a = poles[i], b = poles[i + 1];
    const D = Math.hypot(a.x - b.x, a.z - b.z);
    if (a.line !== b.line || D > 52 || D < 6) continue;
    W3.forEach(([o, h], k) => {
      const A = [a.x + Math.cos(a.ry) * o, a.y + h, a.z - Math.sin(a.ry) * o + 0], B = [b.x + Math.cos(b.ry) * o, b.y + h, b.z - Math.sin(b.ry) * o];
      const sag = (h < 6 ? 0.6 : 0.4) * (D / 35) + (k % 3) * 0.05;
      let q = A;
      for (let s = 1; s <= 8; s++) {
        const t = s / 8;
        const r = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - sag * 4 * t * (1 - t), A[2] + (B[2] - A[2]) * t];
        p.push(...q, ...r);
        q = r;
      }
    });
  }
  if (!p.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  const m = new THREE.LineSegments(g, wireMaterial());
  m.renderOrder = 3;
  m.matrixAutoUpdate = false;
  return m;
}

/** 전선은 1.5cm라 화면 한 점보다 가늘어지면 그만큼 옅게 (멀리서 굵은 검은 줄로 보이지 않게) */
function wireMaterial() {
  const m = new THREE.LineBasicMaterial({ color: "#1b1c1e", transparent: true, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = "varying float vD;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n  vD = -mvPosition.z;");
    sh.fragmentShader = "varying float vD;\n" + sh.fragmentShader.replace("#include <color_fragment>", "diffuseColor.a = clamp(9.0 / max(vD, 1.0), 0.0, 0.9) * smoothstep(170.0, 60.0, vD);");
  };
  return m;
}
