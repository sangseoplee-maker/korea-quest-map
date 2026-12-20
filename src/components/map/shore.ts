/**
 * 해수욕장 물가: 모래사장(u 종류 6) 가장자리 중 바다·물에 닿은 곳을 찾아
 *  - 물 쪽: 하얀 파도 거품 띠가 바다에서 모래 쪽으로 밀려와 부서짐 (시간에 따라 움직임)
 *  - 모래 쪽: 젖은 모래 띠 (실제 지형 지역은 땅 그림에 이미 칠해서 빼도 됨)
 */
import * as THREE from "three";
import type { AreaData } from "./areaData";

function inPoly(x: number, z: number, p: number[]) {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

function bbox(p: number[]) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    x0 = Math.min(x0, p[i]);
    x1 = Math.max(x1, p[i]);
    z0 = Math.min(z0, p[i + 1]);
    z1 = Math.max(z1, p[i + 1]);
  }
  return { p, x0, x1, z0, z1 };
}

/** 물에 닿은 모래사장 가장자리: [x1,z1,x2,z2, 물 쪽 법선 nx,nz] */
function shoreEdges(data: AreaData) {
  // 바다·큰 호수만 (궁궐 연못 같은 작은 물가엔 파도 거품을 그리지 않음 — 경회루 연못 둘레 모래길이 해변으로 잡혀 줄무늬가 생기던 것)
  const water = (data.w ?? []).map(bbox).filter((b) => (b.x1 - b.x0) * (b.z1 - b.z0) > 60000);
  const wet = (x: number, z: number) => water.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && inPoly(x, z, b.p));
  const out: number[][] = [];
  for (const u of data.u ?? []) {
    if (u[0] !== 6) continue;
    const p = u.slice(1);
    const n = p.length / 2;
    for (let i = 0; i < n; i++) {
      const x1 = p[i * 2], z1 = p[i * 2 + 1], x2 = p[((i + 1) % n) * 2], z2 = p[((i + 1) % n) * 2 + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 1) continue;
      // 긴 변은 8m 마디로 나눠 마디마다 물에 닿았는지 봄
      const k = Math.max(1, Math.round(len / 8));
      const nx = -(z2 - z1) / len, nz = (x2 - x1) / len;
      for (let s = 0; s < k; s++) {
        const ax = x1 + ((x2 - x1) * s) / k, az = z1 + ((z2 - z1) * s) / k, bx = x1 + ((x2 - x1) * (s + 1)) / k, bz = z1 + ((z2 - z1) * (s + 1)) / k;
        const mx = (ax + bx) / 2, mz = (az + bz) / 2;
        const a = wet(mx + nx * 6, mz + nz * 6), b = wet(mx - nx * 6, mz - nz * 6);
        if (a === b) continue;
        const sg = a ? 1 : -1;
        out.push([ax, az, bx, bz, nx * sg, nz * sg]);
      }
    }
  }
  return out;
}

function foamMaterial(time: { value: number }) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: time },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    vertexShader: /* glsl */ `
      attribute vec2 aShore; // x: 물가를 따라 간 거리(m), y: 물가에서 바다 쪽 거리 0~1
      varying vec2 vS;
      void main() {
        vS = aShore;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vS;
      float h(float n) { return fract(sin(n) * 43758.5453); }
      float n1(float x) { float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.0), f * f * (3.0 - 2.0 * f)); }
      void main() {
        float d = vS.y;           // 0 물가 ~ 1 바다 쪽
        float along = vS.x;
        // 파도 줄: 바다 쪽에서 물가로 밀려옴, 물가를 따라 들쭉날쭉
        float wob = (n1(along * 0.06 + uTime * 0.15) - 0.5) * 0.18 + (n1(along * 0.23 - uTime * 0.4) - 0.5) * 0.06;
        float ph = fract(d * 3.0 + uTime * 0.11 + wob);
        float band = smoothstep(0.0, 0.05, ph) * (1.0 - smoothstep(0.08, 0.42, ph));
        float lace = n1(along * 0.9 + d * 7.0 - uTime * 0.6);
        float a = band * (0.55 + 0.45 * lace) * (1.0 - smoothstep(0.6, 1.0, d)) * 0.9;
        // 물가에 늘 붙어 있는 얇은 거품
        float edge = (1.0 - smoothstep(0.03, 0.14 + 0.06 * n1(along * 0.3 + uTime * 0.3), d)) * (0.7 + 0.3 * lace);
        a = max(a, edge);
        gl_FragColor = vec4(vec3(1.0), min(1.0, a));
      }
    `,
  });
}

/** 물가 거품 띠 (+ 원하면 젖은 모래 띠) — 그룹을 돌려줌, 없으면 null */
export function buildShore(data: AreaData, time: { value: number }, opts: { wetSand: boolean; y: number }) {
  const edges = shoreEdges(data);
  if (!edges.length) return null;
  const group = new THREE.Group();
  const W = 34; // 거품이 닿는 바다 쪽 너비(m)
  const pos: number[] = [], sh: number[] = [];
  const wpos: number[] = [];
  let along = 0;
  for (const [x1, z1, x2, z2, nx, nz] of edges) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const y = opts.y;
    // 물 쪽 거품 (조금 모래 쪽으로 겹쳐 틈이 안 보이게)
    const ax = x1 - nx * 1.5, az = z1 - nz * 1.5, bx = x2 - nx * 1.5, bz = z2 - nz * 1.5;
    const cx = x2 + nx * W, cz = z2 + nz * W, dx = x1 + nx * W, dz = z1 + nz * W;
    pos.push(ax, y, az, bx, y, bz, cx, y, cz, ax, y, az, cx, y, cz, dx, y, dz);
    sh.push(along, 0, along + len, 0, along + len, 1, along, 0, along + len, 1, along, 1);
    if (opts.wetSand) {
      const ex = x1 - nx * 9, ez = z1 - nz * 9, fx = x2 - nx * 9, fz = z2 - nz * 9;
      const yy = y - 0.12;
      wpos.push(x1, yy, z1, fx, yy, fz, x2, yy, z2, x1, yy, z1, ex, yy, ez, fx, yy, fz);
    }
    along += len;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aShore", new THREE.Float32BufferAttribute(sh, 2));
  const foam = new THREE.Mesh(g, foamMaterial(time));
  foam.renderOrder = 3;
  group.add(foam);
  if (wpos.length) {
    const wg = new THREE.BufferGeometry();
    wg.setAttribute("position", new THREE.Float32BufferAttribute(wpos, 3));
    wg.computeVertexNormals();
    const wm = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: "#bfa26e", roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
    wm.receiveShadow = true;
    group.add(wm);
  }
  return group;
}
