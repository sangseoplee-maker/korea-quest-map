/** 지도에서 멀리 보이는 차·사람의 가벼운 모형과 재질 (가까이는 걸어보기 모형을 씀) */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** aB: 0 그대로, 1 iT(차체·윗옷), 2 iB(바지), 3 iH(머리) · aM: 등 불빛(차) / 팔다리 번호·축 높이(사람) */
function paintGeo(g0: THREE.BufferGeometry, c: number[], b: number, m: number[] = [0, 0, 0]) {
  const g = g0.index ? g0.toNonIndexed() : g0;
  g.deleteAttribute("uv");
  const n = g.getAttribute("position").count, fill = (v: number[]) => new THREE.Float32BufferAttribute(Array.from({ length: n * v.length }, (_, i) => v[i % v.length]), v.length);
  g.setAttribute("color", fill(c));
  g.setAttribute("aB", fill([b]));
  g.setAttribute("aM", fill(m));
  return g;
}

export type Kind = "sedan" | "suv" | "van" | "truck" | "bus";
export const KIND_L: Record<Kind, number> = { sedan: 4.7, suv: 4.7, van: 4.9, truck: 5.6, bus: 10.8 };

/** 앞이 +z, 바퀴 밑이 0 */
export function carGeometry(kind: Kind) {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, c: number[], b = 0, glow = [0, 0, 0]) => parts.push(paintGeo(g, c, b, glow));
  const W = kind === "bus" ? 2.4 : kind === "truck" ? 1.9 : kind === "sedan" ? 1.78 : 1.84;
  /** 옆모습 [z, y]를 너비로 뽑고 위로 갈수록 좁힘 */
  const side = (p: number[][], w: number, taper = 0) => {
    const s = new THREE.Shape(p.map(([z, y]) => new THREE.Vector2(-z, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2);
    if (taper) {
      const a = g.getAttribute("position") as THREE.BufferAttribute;
      const y0 = Math.min(...p.map((q) => q[1])), y1 = Math.max(...p.map((q) => q[1]));
      for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) * (1 - (taper * (a.getY(i) - y0)) / (y1 - y0)));
      g.computeVertexNormals();
    }
    return g;
  };
  const box = (w: number, h: number, l: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, l).translate(x, y, z);
  const body = [1, 1, 1], glass = [0.05, 0.065, 0.08], dark = [0.035, 0.035, 0.04];
  const wheels = (zs: number[], r: number) => {
    for (const z of zs) for (const x of [-1, 1]) add(new THREE.CylinderGeometry(r, r, 0.24, 8).rotateZ(Math.PI / 2).translate(x * (W / 2 - 0.11), r, z), dark);
  };
  const lamps = (zf: number, zr: number, yf: number, yr: number) => {
    for (const x of [-1, 1]) {
      add(box(0.42, 0.15, 0.05, x * (W / 2 - 0.3), yf, zf), [0.95, 0.95, 0.9], 0, [3.2, 2.8, 2.1]);
      add(box(0.4, 0.15, 0.05, x * (W / 2 - 0.27), yr, zr), [0.5, 0.03, 0.03], 0, [2, 0.06, 0.04]);
    }
  };
  if (kind === "bus") {
    add(side([[5.4, 0.35], [5.4, 1.2], [5.28, 3.05], [-5.35, 3.05], [-5.4, 0.35]], W), body, 1);
    add(box(W + 0.03, 1.02, 9.6, 0, 1.95, -0.2), glass);
    add(box(W - 0.3, 1.3, 0.06, 0, 1.85, 5.36), glass);
    add(box(W - 0.5, 0.24, 0.06, 0, 2.78, 5.32), dark, 0, [0.9, 0.55, 0.15]);
    for (const z of [2.6, 0.2, -2.2]) add(box(W + 0.05, 1.02, 0.12, 0, 1.95, z), body, 1);
    add(box(W * 0.7, 0.2, 2.6, 0, 3.12, -2), [0.8, 0.8, 0.8]);
    wheels([3.1, -2.9], 0.48);
    lamps(5.42, -5.42, 0.75, 0.9);
  } else if (kind === "truck") {
    add(side([[2.75, 0.4], [2.75, 1.05], [2.45, 1.95], [1.25, 2.0], [1.2, 0.4]], W, 0.1), body, 1);
    add(side([[2.72, 1.12], [2.46, 1.86], [1.6, 1.88], [1.55, 1.12]], W + 0.02, 0.1), glass);
    add(box(W, 0.16, 3.9, 0, 0.72, -0.8), [0.3, 0.32, 0.34]);
    add(box(W + 0.04, 1.35, 3.8, 0, 1.45, -0.85), [0.72, 0.74, 0.76]);
    wheels([1.95, -1.7], 0.36);
    lamps(2.77, -2.77, 0.72, 0.72);
  } else {
    const suv = kind !== "sedan", van = kind === "van", y = suv ? 1.08 : 0.96, top = van ? 1.86 : suv ? 1.68 : 1.46;
    add(side(van ? [[2.4, 0.3], [2.42, 0.75], [2.2, 1.0], [1.5, y + 0.04], [-2.35, y + 0.06], [-2.42, 0.32]] : [[2.24, 0.3], [2.3, 0.62], [2.12, 0.84], [1.0, y], [-1.8, y + 0.02], [-2.25, suv ? y : 0.92], [-2.3, 0.32]], W), body, 1);
    const roof = van ? [1.5, 0.75, -2.2, -2.32] : suv ? [1.02, 0.3, -1.95, -2.22] : [1.0, 0.24, -1.05, -1.82];
    add(side([[roof[0], y - 0.02], [roof[1], top - 0.05], [roof[2], top - 0.05], [roof[3], y - 0.02]], W - 0.08, 0.17), glass);
    add(side([[roof[1] + 0.04, top - 0.06], [roof[1] - 0.12, top], [roof[2] + 0.1, top], [roof[2] - 0.05, top - 0.06]], (W - 0.08) * 0.85), body, 1);
    wheels(van ? [1.6, -1.55] : [1.42, -1.38], suv ? 0.36 : 0.33);
    lamps(van ? 2.4 : 2.26, van ? -2.42 : -2.3, 0.7, 0.8);
  }
  return mergeGeometries(parts)!;
}

export function carMaterial(uNight: THREE.IUniform<number>) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.15, vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNightT = uNight;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 iT; attribute float aB; attribute vec3 aM; varying vec3 vGl;")
      .replace("#include <color_vertex>", "#include <color_vertex>\nvColor.rgb *= mix(vec3(1.0), iT, aB); vGl = aM;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vGl; uniform float uNightT;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vGl * uNightT;");
  };
  m.customProgramCacheKey = () => "kqm-traffic-car";
  return m;
}

/** 멀리 보이는 사람: 몸통·머리·팔다리. 앞이 +z, 키 1.7 */
export function manGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, c: number[], b: number, m = [0, 0, 0]) => parts.push(paintGeo(g, c, b, m));
  const tube = (r1: number, r0: number, h: number, y: number, n: number, flat = 1) => new THREE.CylinderGeometry(r1, r0, h, n, 1).scale(1, 1, flat).translate(0, y, 0);
  add(tube(0.2, 0.17, 0.56, 1.17, 6, 0.62), [1, 1, 1], 1);
  add(tube(0.08, 0.2, 0.07, 1.48, 6, 0.62), [1, 1, 1], 1);
  add(new THREE.SphereGeometry(0.105, 6, 5).scale(1, 1.22, 1.08).translate(0, 1.63, 0.01), [0.72, 0.5, 0.38], 0);
  add(new THREE.SphereGeometry(0.118, 6, 4, 0, Math.PI * 2, 0, Math.PI * 0.6).scale(1, 1.15, 1.1).translate(0, 1.645, -0.022), [1, 1, 1], 3);
  for (const s of [-1, 1]) {
    // aM = [흔드는 쪽(±1 다리, ±2 팔), 축 높이, 0]
    add(tube(0.088, 0.06, 0.86, 0.47, 5).translate(s * 0.09, 0, 0), [1, 1, 1], 2, [s, 0.9, 0]);
    add(new THREE.BoxGeometry(0.1, 0.09, 0.25).translate(s * 0.09, 0.045, 0.04), [0.13, 0.12, 0.12], 0, [s, 0.9, 0]);
    add(tube(0.05, 0.036, 0.56, 1.14, 4).rotateZ(s * 0.09).translate(s * 0.145, 0, 0), [1, 1, 1], 1, [-s * 2, 1.4, 0]);
  }
  return mergeGeometries(parts)!;
}
export function manMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 iT; attribute vec3 iB; attribute vec3 iH; attribute vec2 iS; attribute float aB; attribute vec3 aM;")
      .replace("#include <color_vertex>", "#include <color_vertex>\nvColor.rgb *= aB > 2.5 ? iH : aB > 1.5 ? iB : aB > 0.5 ? iT : vec3(1.0);")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
  if (abs(aM.x) > 0.5) { // 팔다리: 어깨·엉덩이 축으로 앞뒤로 (무릎은 뒤로 갈 때 조금 굽음)
    float a = sin(iS.x) * sign(aM.x) * iS.y * (abs(aM.x) > 1.5 ? 0.42 : 0.5), y = transformed.y - aM.y;
    if (abs(aM.x) < 1.5) a += smoothstep(-0.42, -0.62, y) * max(0.0, cos(iS.x) * -sign(aM.x)) * -0.5 * iS.y;
    transformed.z -= sin(a) * y; transformed.y = aM.y + cos(a) * y + sin(a) * transformed.z * 0.0;
  }
  transformed.y += abs(cos(iS.x)) * 0.035 * iS.y;`,
      );
  };
  m.customProgramCacheKey = () => "kqm-traffic-man";
  return m;
}

/** 밤: 차 앞길에 옅게 비치는 전조등 빛 */
export function beamGeometry() {
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  return g;
}
export function beamMaterial(uNight: THREE.IUniform<number>) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uNightT: uNight },
    vertexShader: "varying vec2 vU; void main(){ vU = vec2(position.x * 2.0, position.z); gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 vU; uniform float uNightT; void main(){ float w = mix(0.35, 1.0, vU.y); float a = smoothstep(1.0, 0.0, abs(vU.x) / w) * smoothstep(0.0, 0.12, vU.y) * pow(1.0 - vU.y, 1.6); gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * a * 0.34 * uNightT, 1.0); }",
  });
}
