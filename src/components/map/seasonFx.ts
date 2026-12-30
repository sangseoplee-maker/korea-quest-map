/**
 * 계절 효과: 흩날리는 것(벚꽃잎·반딧불이·낙엽), 모형의 나무·잔디 색, 지붕과 땅에 쌓인 눈.
 * 지도·걸어보기·디오라마 창이 같이 씀. 눈송이는 지도 effects.ts, 거리 street/fall.ts 것을 그대로 씀.
 */
import * as THREE from "three";
import type { Season } from "./environment";

export type DriftKind = "none" | "petal" | "firefly" | "leaf" | "snow";
/** 이 계절에 흩날리는 것 (지도·거리의 눈은 따로, snow는 디오라마 창에서만) */
export const driftOf = (s: Season): DriftKind => (s === "spring" ? "petal" : s === "summer" ? "firefly" : s === "autumn" ? "leaf" : "none");
const calm = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 보는 곳 둘레 상자 안을 떠다니는 조각. 자리는 모두 셰이더가 셈 (그리기 한 번) */
export class SeasonDrift {
  readonly points: THREE.Points;
  private kind: DriftKind = "none";
  private u = {
    uAt: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(30, 14, 30) }, uTime: { value: 0 }, uKind: { value: 0 },
    uPx: { value: 0 }, uH: { value: 800 }, uLit: { value: 1 },
  };
  /** big: 지도처럼 멀리서 보는 곳 (크기를 화면 화소로) */
  constructor(private big: boolean) {
    const N = 1500, p = new Float32Array(N * 3).map(() => Math.random());
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    this.points = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: this.u,
        vertexShader: `
uniform vec3 uAt, uBox; uniform float uTime, uKind, uPx, uH; varying float vA, vS; varying vec2 vR;
void main(){
  float s = fract(position.x * 91.7 + position.z * 37.3), k = uBox.y / 14.0;
  bool fly = uKind > 1.5 && uKind < 2.5;
  vec3 v = fly ? vec3(0.0) : vec3(0.55 + 0.3 * s, -(0.55 + 0.5 * position.y) * (uKind > 2.5 ? 1.25 : 1.0), 0.3) * k;
  vec3 c = uAt + vec3(0.0, uBox.y * (fly ? 0.0 : 0.2), 0.0);
  vec3 w = c + (fract((position * uBox + v * uTime - c) / uBox) - 0.5) * uBox;
  float a = uTime * (0.9 + s) + s * 60.0;
  w += vec3(sin(a), 0.35 * sin(a * 1.7), cos(a * 0.8)) * (fly ? 0.9 : 0.35) * k;
  if (fly) w.y = uAt.y + (w.y - c.y) * 0.22;
  vec4 m = viewMatrix * vec4(w, 1.0);
  gl_Position = projectionMatrix * m;
  float d = -m.z;
  vec2 e = abs(w.xz - c.xz) / uBox.xz * 2.0;
  vA = (1.0 - smoothstep(0.75, 1.0, max(e.x, e.y))) * (uPx > 0.0 ? 1.0 : smoothstep(0.5, 1.5, d));
  if (fly) vA *= pow(0.5 + 0.5 * sin(uTime * 1.5 + s * 70.0), 3.0);
  vS = s; vR = vec2(a * 0.7 + s * 6.0, a * 1.3);
  gl_PointSize = uPx > 0.0 ? uPx * (0.7 + 0.6 * s) : clamp((uKind < 1.5 ? 0.044 : fly ? 0.10 : 0.075) * (0.75 + 0.5 * s) * uH / max(d, 0.4), 1.5, 60.0);
}`,
        fragmentShader: `
varying float vA, vS; varying vec2 vR; uniform float uKind, uLit;
void main(){
  vec2 q = (gl_PointCoord - 0.5) * 2.0;
  vec3 c; float a;
  if (uKind > 1.5 && uKind < 2.5) { float r = length(q); a = smoothstep(1.0, 0.0, r); a = a * a * 0.7 + smoothstep(0.3, 0.12, r); c = mix(vec3(0.75, 1.0, 0.22), vec3(1.0, 0.95, 0.5), smoothstep(0.35, 0.0, r)) * 1.5; }
  else {
    float s = sin(vR.x), o = cos(vR.x); q = mat2(o, -s, s, o) * q; q.y /= 0.34 + 0.66 * abs(cos(vR.y)); // 돌며 뒤집힘
    float aa = fwidth(q.x) * 1.2 + 0.02;
    if (uKind > 3.5) { a = smoothstep(1.0, 0.45, length((gl_PointCoord - 0.5) * 2.0)); c = vec3(0.93, 0.95, 1.0); }
    else if (uKind < 1.5) { // 꽃잎: 끝이 살짝 갈라진 둥근 잎
      float r = length(vec2(q.x * (1.25 + 0.5 * q.y), q.y)) + 0.35 * smoothstep(0.28, 0.0, abs(q.x)) * smoothstep(0.45, 0.95, -q.y);
      a = 1.0 - smoothstep(0.86 - aa, 0.86 + aa, r);
      c = mix(vec3(0.93, 0.50, 0.62), vec3(1.0, 0.86, 0.90), clamp(0.45 - q.y * 0.6 + vS * 0.3, 0.0, 1.0));
    } else { // 낙엽: 뾰족한 잎과 잎맥
      float wd = 0.52 * (1.0 - q.y * q.y) * (1.0 + 0.25 * q.y);
      a = 1.0 - smoothstep(wd - aa, wd + aa, abs(q.x));
      c = vS < 0.3 ? vec3(0.86, 0.50, 0.06) : vS < 0.55 ? vec3(0.72, 0.16, 0.04) : vS < 0.8 ? vec3(0.80, 0.29, 0.05) : vec3(0.38, 0.19, 0.08);
      c *= 1.0 - 0.3 * (1.0 - smoothstep(0.03, 0.03 + aa, abs(q.x)));
    }
    c *= uLit;
  }
  if (a * vA < 0.02) discard;
  gl_FragColor = vec4(c, min(a, 1.0) * vA);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
      }),
    );
    this.points.frustumCulled = false;
    this.points.renderOrder = 21;
    this.points.visible = false;
  }
  get on() {
    return this.points.visible;
  }
  /** lit: 밝기 0~1. 반딧불이는 어두울 때만 */
  set(kind: DriftKind, lit: number, dark: boolean) {
    this.kind = kind;
    this.points.visible = kind !== "none" && (kind !== "firefly" || dark) && !calm();
    this.u.uKind.value = kind === "petal" ? 1 : kind === "firefly" ? 2 : kind === "leaf" ? 3 : 4;
    this.u.uLit.value = 0.3 + 0.7 * lit;
    const n = kind === "snow" ? 1300 : kind === "petal" ? (this.big ? 520 : 1100) : kind === "leaf" ? (this.big ? 300 : 420) : this.big ? 220 : 170;
    this.points.geometry.setDrawRange(0, n);
  }
  /** at: 보는 자리, span: 둘레 너비(m), h: 그림 높이(화소) */
  update(dt: number, at: THREE.Vector3, span: number, h: number, dpr = 1) {
    if (!this.on) return;
    this.u.uTime.value = (this.u.uTime.value + dt) % 3600;
    this.u.uAt.value.copy(at);
    const w = this.big ? 2 ** (Math.round(Math.log2(Math.max(40, span)) * 2) / 2) : span; // 확대하는 동안 조각이 미끄러지지 않게 몇 단계로만
    this.u.uBox.value.set(w, w * (this.big ? 0.4 : 0.47), w);
    this.u.uH.value = h * 1.6;
    this.u.uPx.value = this.big ? (this.kind === "petal" ? 6 : this.kind === "leaf" ? 8 : this.kind === "snow" ? 5 : 11) * dpr : 0;
  }
  dispose() {
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
  }
}

// ───────── 쌓인 눈
/** 모형 지붕·산에 쌓인 눈의 세기 (0 없음) */
export const SNOW = { value: 0 };
/** 나무에 핀 눈꽃의 세기 (눈이 올 때만, `rimeOn`) */
export const RIME = { value: 0 };
const done = new WeakSet<THREE.Material>();
const PLAIN = THREE.Material.prototype.customProgramCacheKey;
function snowy(m: THREE.Material) {
  const q = m as THREE.MeshStandardMaterial & { isMeshToonMaterial?: boolean };
  if (done.has(m) || !(q.isMeshStandardMaterial || q.isMeshToonMaterial) || q.transparent) return;
  const f = m.onBeforeCompile, k = m.customProgramCacheKey, key = k === PLAIN ? f.toString() : k.call(m);
  if (/^kqm-street|water|fall|foam/i.test(key + m.name)) return; // 거리 재질은 제 눈이 따로 있고, 물에는 안 쌓임
  done.add(m);
  m.onBeforeCompile = (s, r) => {
    f.call(m, s, r);
    s.uniforms.uLying = SNOW;
    s.fragmentShader =
      "uniform float uLying;\n" +
      s.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.87, 0.92), uLying * smoothstep(0.42, 0.74, normalize((vec4(normal, 0.0) * viewMatrix).xyz + vec3(0.0, 1e-6, 0.0)).y));");
  };
  m.customProgramCacheKey = () => key + "+lying";
  m.needsUpdate = true;
}

/** 지도 나무의 잎덩이에 핀 눈꽃: 활엽수는 하얀 덩이 사이로 가지가 비치고 성긴 틈이 남, 솔은 층층이 윗면에 소복이 */
export function snowCrown(m: THREE.MeshStandardMaterial, pine: boolean) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uLying = RIME;
    s.vertexShader = "varying vec3 vCr; varying float vSd;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vCr = position; vSd = 0.0;\n#ifdef USE_INSTANCING\n  vSd = fract(instanceMatrix[3].x * 0.137 + instanceMatrix[3].z * 0.071) * 9.0;\n#endif");
    s.fragmentShader =
      `uniform float uLying; varying vec3 vCr; varying float vSd;
float cH(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float cN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(cH(i), cH(i + vec3(1,0,0)), f.x), mix(cH(i + vec3(0,1,0)), cH(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(cH(i + vec3(0,0,1)), cH(i + vec3(1,0,1)), f.x), mix(cH(i + vec3(0,1,1)), cH(i + vec3(1,1,1)), f.x), f.y), f.z); }
` +
      s.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
  if (uLying > 0.0) {
    vec3 q = vCr * 9.0 + vSd;
    float near = 1.0 - smoothstep(0.02, 0.09, length(fwidth(vCr))), up = normalize((vec4(normal, 0.0) * viewMatrix).xyz + vec3(0.0, 1e-6, 0.0)).y;
    float a = cN(q), b = cN(q * 2.3 + 5.0);
    ${pine ? `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.89, 0.94), uLying * smoothstep(0.28, 0.62, 0.36 + 0.42 * up + (a - 0.5) * 0.7 * near));`
      : `if (near > 0.5 && a * 0.6 + b * 0.4 < 0.33) discard;
    float tw = smoothstep(0.10, 0.03, abs(cN(q * vec3(1.6, 0.7, 1.6) + 3.0) - 0.5)) * near; // 눈 사이로 비치는 가지
    diffuseColor.rgb = mix(mix(vec3(0.76, 0.80, 0.88), vec3(0.95, 0.965, 0.99), smoothstep(-0.5, 0.6, up + (b - 0.5) * 0.8)), diffuseColor.rgb * 0.75, tw * 0.75);`}
  }`);
  };
  m.customProgramCacheKey = () => "kqm-rime" + (pine ? 1 : 0);
}

// ───────── 모형의 나무·잔디
const base = new WeakMap<THREE.Material, THREE.Color>(), hsl = { h: 0, s: 0, l: 0 };
const LEAF: Record<Season, [string, number]> = { spring: ["#9fd06a", 0.4], summer: ["#4c8a35", 0.35], autumn: ["#c9702f", 0.85], winter: ["#8a7c6c", 0.85] };
const LAWN: Record<Season, [string, number]> = { spring: ["#9cc96a", 0.35], summer: ["#69a548", 0.3], autumn: ["#b09c52", 0.7], winter: ["#b5a87f", 0.75] };
const GOLD = new THREE.Color("#dfa632");

/** 모형 묶음을 계절에 맞춤: 활엽수·잔디 빛깔(솔잎은 그대로), 눈이 올 때는 위를 보는 면에 눈 */
export function dressSeason(root: THREE.Object3D, s: Season) {
  root.traverse((o) => {
    const me = o as THREE.Mesh;
    if (!me.isMesh || !me.material) return;
    for (const m of Array.isArray(me.material) ? me.material : [me.material]) {
      if (SNOW.value > 0 && !/water|fall|foam/i.test(me.name)) snowy(m);
      const q = m as THREE.MeshStandardMaterial;
      if (!q.isMeshStandardMaterial || q.map || q.transparent || q.metalness > 0.3) continue;
      const b = base.get(m) ?? q.color.clone(), n = me.name + " " + m.name;
      if (/pine|roof|tile|bronze/i.test(n)) continue;
      const lawn = /GB_(lawn|grass)\b/.test(n);
      if (!lawn && !/GB_(leaf|hedge)\b/.test(n)) {
        // 이름 없는 예전 모형: 각진 초록 덩어리만 나뭇잎으로 봄
        b.getHSL(hsl);
        if (!q.flatShading || q.roughness < 0.8 || hsl.h < 0.19 || hsl.h > 0.36 || hsl.s < 0.18 || hsl.l < 0.12) continue;
      }
      if (!base.has(m)) base.set(m, b.clone());
      const [c, k] = (lawn ? LAWN : LEAF)[s];
      q.color.copy(b).lerp(s === "autumn" && !lawn && b.getHSL(hsl).l > 0.32 ? GOLD : new THREE.Color(c), k);
    }
  });
}
