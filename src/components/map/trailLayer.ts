/**
 * 지도 위 둘레길·등산로 선 (자료 lib/trails.ts)
 * - 흰 테두리 + 길 색. 멀리서는 화면 굵기를 지켜 늘 보이고, 가까이서는 실제 길 너비쯤으로 가늘어짐
 * - 산비탈에 묻히지 않게 화면 쪽으로 조금 당겨 그림. 고른 길은 나무·건물에 가려도 옅게 비침
 */
import * as THREE from "three";
import "./safeShader";

export interface TrailDraw {
  id: string;
  color: string;
  dash: boolean;
  /** 지역 좌표 [x, z, x, z …] 줄들 */
  lines: number[][];
}

const VERT = /* glsl */ `
attribute vec2 aSide; attribute float aLen;
uniform float uW, uPull;
varying float vS; varying float vL;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() {
  vec3 p = position; p.xz += aSide * uW;
  vS = sign(aLen); vL = abs(aLen) - 1.0;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  bool flat_ = projectionMatrix[3][3] > 0.5;
  mv.xyz += (flat_ ? vec3(0.0, 0.0, 1.0) : -normalize(mv.xyz)) * uPull;
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`;
const FRAG = /* glsl */ `
uniform vec3 uCol, uRim; uniform float uA, uW, uDash, uDay;
varying float vS; varying float vL;
#include <common>
#include <logdepthbuf_pars_fragment>
void main() {
  #include <logdepthbuf_fragment>
  float s = abs(vS), aa = max(fwidth(vS), 1e-4);
  float core = 1.0 - smoothstep(0.6 - aa, 0.6 + aa, s);
  if (uDash > 0.5) { float q = vL / (uW * 5.2), f = fract(q), w = fwidth(q); core *= smoothstep(0.0, w + 0.02, f) * (1.0 - smoothstep(0.66, 0.68 + w, f)); }
  float a = uA * (1.0 - smoothstep(1.0 - aa * 1.5, 1.0, s));
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(uRim, uCol, core) * uDay, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** 꺾인 줄 → 띠 (모서리는 이어 붙임) */
function ribbon(lines: number[][], heightAt: (x: number, z: number) => number, step: number) {
  const pos: number[] = [], side: number[] = [], along: number[] = [], idx: number[] = [];
  for (const l of lines) {
    const p: [number, number][] = [];
    for (let i = 0; i + 3 < l.length; i += 2) {
      const dx = l[i + 2] - l[i], dz = l[i + 3] - l[i + 1], n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / step));
      for (let k = 0; k < n; k++) p.push([l[i] + (dx * k) / n, l[i + 1] + (dz * k) / n]);
    }
    p.push([l[l.length - 2], l[l.length - 1]]);
    const q = p.filter((v, i) => !i || Math.hypot(v[0] - p[i - 1][0], v[1] - p[i - 1][1]) > 0.05);
    if (q.length < 2) continue;
    let d = 0;
    const base = pos.length / 3;
    q.forEach((v, i) => {
      const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)];
      const n1 = i ? [-(v[1] - a[1]), v[0] - a[0]] : null, n2 = i < q.length - 1 ? [-(b[1] - v[1]), b[0] - v[0]] : null;
      const u = (n: number[] | null) => (n ? [n[0] / Math.hypot(n[0], n[1]), n[1] / Math.hypot(n[0], n[1])] : null);
      const a1 = u(n1) ?? u(n2)!, a2 = u(n2) ?? a1;
      let mx = a1[0] + a2[0], mz = a1[1] + a2[1];
      const m = Math.hypot(mx, mz);
      if (m < 0.2) [mx, mz] = a1;
      else {
        const k = Math.min(2, 2 / m) / m; // 꺾인 모서리에서도 굵기가 그대로이게
        mx *= k;
        mz *= k;
      }
      if (i) d += Math.hypot(v[0] - a[0], v[1] - a[1]);
      const y = heightAt(v[0], v[1]) + 1.2;
      pos.push(v[0], y, v[1], v[0], y, v[1]);
      side.push(mx * 0.5, mz * 0.5, -mx * 0.5, -mz * 0.5);
      along.push(1 + d, -(1 + d));
      if (i) idx.push(base + i * 2 - 2, base + i * 2 - 1, base + i * 2, base + i * 2, base + i * 2 - 1, base + i * 2 + 1);
    });
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aSide", new THREE.Float32BufferAttribute(side, 2));
  g.setAttribute("aLen", new THREE.Float32BufferAttribute(along, 1));
  g.setIndex(idx);
  return g;
}

export class TrailLayer {
  readonly group = new THREE.Group();
  private items: { id: string; mat: THREE.ShaderMaterial; ghost: THREE.ShaderMaterial; gm: THREE.Mesh }[] = [];
  private pick: string | null = null;

  constructor(
    list: TrailDraw[],
    private o: { heightAt: (x: number, z: number) => number; relief: boolean },
  ) {
    list.forEach((t, i) => {
      const g = ribbon(t.lines, o.heightAt, o.relief ? 8 : 40);
      if (!g) return;
      const make = (ghost: boolean) =>
        new THREE.ShaderMaterial({
          vertexShader: VERT,
          fragmentShader: FRAG,
          uniforms: {
            uCol: { value: new THREE.Color(t.color) },
            uRim: { value: new THREE.Color("#ffffff") },
            uW: { value: 4 },
            uPull: { value: 4 },
            uA: { value: ghost ? 0.35 : 0.95 },
            uDash: { value: t.dash ? 1 : 0 },
            uDay: { value: 1 },
          },
          transparent: true,
          depthWrite: false,
          depthTest: !ghost,
          side: THREE.DoubleSide,
          toneMapped: false,
        });
      const mat = make(false), ghost = make(true);
      const m = new THREE.Mesh(g, mat), gm = new THREE.Mesh(g, ghost);
      m.renderOrder = 5 + (t.dash ? 0 : 1) + i * 0.001;
      gm.renderOrder = 4;
      gm.visible = false;
      m.frustumCulled = gm.frustumCulled = false; // 굵기만큼 셰이더에서 넓어짐
      this.group.add(gm, m);
      this.items.push({ id: t.id, mat, ghost, gm });
    });
  }

  /** 한 길만 또렷하게 (null = 모두) */
  select(id: string | null) {
    this.pick = id;
    for (const x of this.items) {
      x.gm.visible = x.id === id;
      x.mat.uniforms.uA.value = !id || x.id === id ? 0.95 : 0.28;
    }
  }

  /** mpp = 화면 한 점이 몇 m, day = 낮 1 · 밤 0 */
  update(mpp: number, day: number) {
    for (const x of this.items) {
      const on = x.id === this.pick, dash = x.mat.uniforms.uDash.value > 0.5;
      const w = Math.min(60, Math.max(on ? 3.4 : 2.6, mpp * (on ? 8 : dash ? 4.6 : 6)));
      for (const m of [x.mat, x.ghost]) {
        m.uniforms.uW.value = w;
        m.uniforms.uPull.value = this.o.relief ? 5 + w * 1.6 : 1 + w * 0.3;
        m.uniforms.uDay.value = 0.72 + 0.28 * day;
      }
    }
  }
}
