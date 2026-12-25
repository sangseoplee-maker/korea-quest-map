/**
 * 걸어보기 화면 마무리: 밝기 여유가 있는 그림(HDR)에 그린 뒤 빛 번짐·구석 그늘(SSAO)·필름 색·선명하게를 한 번에.
 * 기기가 느리면 안쪽 그림 크기만 줄이고(scale) 마지막에 키워 그림 — 지도 화면 설정은 건드리지 않음.
 */
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { U } from "./lit";
import { wetMaterial } from "./wet";

const VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const mk = (frag: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });

export class StreetPost {
  private rt!: THREE.WebGLRenderTarget;
  private ao!: THREE.WebGLRenderTarget;
  private b: THREE.WebGLRenderTarget[] = [];
  private q = new FullScreenQuad();
  private mBright = mk(
    `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float th;
vec3 s(vec2 o){ vec3 c = min(vec3(24.0), max(vec3(0.0), texture2D(t, vUv + o * px).rgb)); // 깨진 값(NaN)은 0으로
  float l = max(c.r, max(c.g, c.b)); return c * smoothstep(th, th * 2.2, l) / (1.0 + l * 0.12); }
void main(){ gl_FragColor = vec4((s(vec2(-1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0)) + s(vec2(1.0))) * 0.25, 1.0); }`,
    { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 1.6 } },
  );
  private mBlur = mk(
    `varying vec2 vUv; uniform sampler2D t; uniform vec2 d;
void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227; 
  c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * 0.316;
  c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }`,
    { t: { value: null }, d: { value: new THREE.Vector2() } },
  );
  private mAO = mk(
    `varying vec2 vUv; uniform sampler2D tD; uniform vec2 uT; uniform vec4 uP; uniform vec2 uNF;
// 칸 번호(정수)로 읽음: 반 크기 그림의 칸 가운데는 원본 칸 경계라, 좌표로 읽으면 반올림이 흔들려 먼 땅에 세로줄이 생김
float z(ivec2 i){ float d = texelFetch(tD, i, 0).r; return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
vec3 pos(ivec2 i){ float k = z(i); return vec3(((vec2(i) + 0.5) * uT * 2.0 - 1.0) * uP.xy * k, -k); }
float bay(vec2 p){ vec2 q = floor(mod(p, 4.0)); return fract((q.x * 5.0 + q.y * 7.0 + q.x * q.y * 3.0) / 16.0 + q.y * 0.03125); }
void main(){
  ivec2 i0 = ivec2(gl_FragCoord.xy) * 2;
  vec2 c0 = (vec2(i0) + 0.5) * uT;
  vec3 p = pos(i0);
  if (-p.z > 42.0) { gl_FragColor = vec4(1.0); return; }
  // 면 방향은 4cm 폭으로 읽음: 한 칸 폭으로 읽으면 가까운 사람 옷에 모형 조각마다 세로 줄무늬가 생김
  int w = int(clamp(0.04 / (-p.z * 2.0 * uP.y * uT.y), 1.0, 10.0));
  vec3 r = pos(i0 + ivec2(w, 0)) - p, l = p - pos(i0 - ivec2(w, 0)), u = pos(i0 + ivec2(0, w)) - p, b = p - pos(i0 - ivec2(0, w));
  vec3 gx = abs(r.z - l.z) < 0.04 ? r + l : abs(r.z) < abs(l.z) ? r : l, gy = abs(u.z - b.z) < 0.04 ? u + b : abs(u.z) < abs(b.z) ? u : b;
  vec3 n = normalize(cross(gx, gy));
  float R = 0.85, a = bay(gl_FragCoord.xy) * 6.283, o = 0.0;
  float sr = min(R / (-p.z) / uP.y * 0.5, 0.16);
  for (int i = 0; i < 9; i++) {
    float f = (float(i) + 0.6) / 9.0;
    a += 2.399;
    vec2 su = c0 + vec2(cos(a) * uP.y / uP.x, sin(a)) * sr * f;
    if (su.x < 0.0 || su.x > 1.0 || su.y < 0.0 || su.y > 1.0) continue;
    ivec2 si = ivec2(su / uT);
    if (si == i0) continue;
    vec3 q = pos(si) - p;
    float d = length(q);
    o += max(0.0, dot(q / d, n) - 0.09) * smoothstep(R * 1.6, 0.0, d);
  }
  gl_FragColor = vec4(vec3(mix(clamp(1.0 - o * 0.3, 0.0, 1.0), 1.0, smoothstep(20.0, 42.0, -p.z))), 1.0);
}`,
    { tD: { value: null }, uT: { value: new THREE.Vector2() }, uP: { value: new THREE.Vector4() }, uNF: { value: new THREE.Vector2(0.1, 1000) } },
  );
  private mWet = wetMaterial();
  private wetRT!: THREE.WebGLRenderTarget;
  /** 젖은 길 반사를 쓸지 (비교해 볼 때 끔) */
  useWet = true;
  /** 가까운 물 표면 높이 둘 (없으면 -999): 맑은 날에도 여기만 반사 */
  readonly water = new THREE.Vector2(-999, -999);
  private mOut = mk(
    `varying vec2 vUv; uniform sampler2D t, tB1, tB2, tAO, tW; uniform vec2 px; uniform float uExp, uBloom, uWetOn, uNightP, uAOon, uSeed, uSharp; uniform vec3 uTint;
vec3 aces(vec3 v){ // RRT+ODT 맞춤 (Hill)
  v = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * v;
  vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * (a / b), 0.0, 1.0); }
vec3 s(vec2 o){ return min(vec3(30.0), max(vec3(0.0), texture2D(t, vUv + o * px).rgb)); }
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
void main(){
  vec3 c = s(vec2(0.0));
  // 선명하게 (작게 그려 키웠을 때 흐려진 것을 되살림)
  vec3 n = s(vec2(0.0, 1.0)), e = s(vec2(1.0, 0.0)), w = s(vec2(-1.0, 0.0)), so = s(vec2(0.0, -1.0));
  vec3 mn = min(c, min(min(n, so), min(e, w))), mx = max(c, max(max(n, so), max(e, w)));
  c = clamp(c + (c * 4.0 - n - so - e - w) * uSharp, mn, mx);
  if (uAOon > 0.5) {
    vec2 a = px * 2.0;
    float o = (texture2D(tAO, vUv + a).r + texture2D(tAO, vUv - a).r + texture2D(tAO, vUv + vec2(a.x, -a.y)).r + texture2D(tAO, vUv + vec2(-a.x, a.y)).r) * 0.25;
    c *= mix(1.0, o, 0.78);
  }
  if (uWetOn > 0.5) { vec4 r = vec4(0.0); for (int i = 0; i < 9; i++) { float k = float(i) - 4.0; r += texture2D(tW, vUv + px * vec2(mod(k, 2.0) * 3.0 - 1.0 + sign(k), k * 1.7)); } r /= 9.0; c = mix(c, r.rgb, r.a); }
  c += (texture2D(tB1, vUv).rgb * 0.55 + texture2D(tB2, vUv).rgb * 0.45) * uBloom;
  c *= uExp * uTint;
  c = aces(c);
  // 필름 느낌: 그늘은 살짝 차갑게, 밝은 곳은 따뜻하게, 대비 조금
  float l = lum(c);
  c = mix(vec3(l), c, 1.14);
  c += mix(vec3(-0.004, 0.002, 0.012), vec3(0.012, 0.004, -0.010), smoothstep(0.1, 0.75, l)) * (1.0 - uNightP * 0.5);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.24);
  vec2 v = vUv - 0.5; c *= 1.0 - dot(v, v) * 0.42;
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  float g = fract(sin(dot(gl_FragCoord.xy + uSeed, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  c += g * 0.016;
  gl_FragColor = vec4(c, 1.0);
}`,
    { t: { value: null }, tB1: { value: null }, tB2: { value: null }, tAO: { value: null }, tW: { value: null }, uWetOn: { value: 0 }, px: { value: new THREE.Vector2() }, uExp: { value: 1 }, uBloom: { value: 0.12 }, uNightP: { value: 0 }, uAOon: { value: 0 }, uSeed: { value: 0 }, uSharp: { value: 0.12 }, uTint: { value: new THREE.Color(1, 1, 1) } },
  );
  private W = 0;
  private H = 0;
  scale = 1;
  useAO = true;
  samples = 4;

  constructor(private r: THREE.WebGLRenderer) {}

  private size() {
    const v = this.r.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.max(2, Math.round(v.x * this.scale)), h = Math.max(2, Math.round(v.y * this.scale));
    if (w === this.W && h === this.H && this.rt.samples === this.samples) return;
    this.W = w;
    this.H = h;
    this.free();
    const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.samples, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    this.ao = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false });
    this.wetRT = new THREE.WebGLRenderTarget(w >> 1, h >> 1, o);
    this.b = [2, 2, 3, 3].map((k) => new THREE.WebGLRenderTarget(Math.max(2, w >> k), Math.max(2, h >> k), o));
  }
  private free() {
    this.rt?.depthTexture?.dispose();
    this.rt?.dispose();
    this.ao?.dispose();
    this.wetRT?.dispose();
    this.b.forEach((x) => x.dispose());
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.q.material = m;
    this.r.setRenderTarget(to);
    this.q.render(this.r);
  }

  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, exposure: number, night: number) {
    this.size();
    const r = this.r;
    const auto = r.autoClear;
    r.autoClear = true;
    r.setRenderTarget(this.rt);
    r.render(scene, cam);
    r.autoClear = false;
    const u = this.mOut.uniforms;
    if (this.useAO) {
      const a = this.mAO.uniforms;
      a.tD.value = this.rt.depthTexture;
      a.uT.value.set(1 / this.W, 1 / this.H);
      const t = Math.tan((cam.fov * Math.PI) / 360);
      a.uP.value.set(t * cam.aspect, t, 0, 0);
      a.uNF.value.set(cam.near, cam.far);
      this.pass(this.mAO, this.ao);
    }
    const wet = this.useWet && (U.uWet.value > 0.01 || Math.max(this.water.x, this.water.y) > -900);
    if (wet) {
      const a = this.mWet.uniforms, t = Math.tan((cam.fov * Math.PI) / 360);
      a.t.value = this.rt.texture;
      a.tD.value = this.rt.depthTexture;
      a.uT.value.set(1 / this.W, 1 / this.H);
      a.uP.value.set(t * cam.aspect, t, 0, 0);
      a.uNF.value.set(cam.near, cam.far);
      a.uCam.value.copy(cam.matrixWorld);
      a.uTime.value = U.uTime.value;
      a.uWet.value = U.uWet.value;
      a.uLev.value.copy(this.water);
      this.pass(this.mWet, this.wetRT);
    }
    u.uWetOn.value = wet ? 1 : 0;
    u.tW.value = this.wetRT.texture;
    this.mBright.uniforms.t.value = this.rt.texture;
    this.mBright.uniforms.px.value.set(1 / this.W, 1 / this.H);
    this.mBright.uniforms.th.value = night > 0.5 ? 0.9 : 1.7;
    this.pass(this.mBright, this.b[0]);
    const blur = (src: THREE.WebGLRenderTarget, a: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget) => {
      this.mBlur.uniforms.t.value = src.texture;
      this.mBlur.uniforms.d.value.set(1 / a.width, 0);
      this.pass(this.mBlur, a);
      this.mBlur.uniforms.t.value = a.texture;
      this.mBlur.uniforms.d.value.set(0, 1 / a.height);
      this.pass(this.mBlur, b);
    };
    blur(this.b[0], this.b[1], this.b[0]);
    blur(this.b[0], this.b[2], this.b[3]);
    u.t.value = this.rt.texture;
    u.tB1.value = this.b[0].texture;
    u.tB2.value = this.b[3].texture;
    u.tAO.value = this.ao.texture;
    u.px.value.set(1 / this.W, 1 / this.H);
    u.uExp.value = exposure;
    u.uNightP.value = night;
    u.uBloom.value = 0.1 + 0.32 * night;
    u.uAOon.value = this.useAO ? 1 : 0;
    u.uSharp.value = this.scale < 0.99 ? 0.17 : 0.09;
    u.uSeed.value = (u.uSeed.value + 7.3) % 97;
    this.pass(this.mOut, null);
    r.autoClear = auto;
  }
  dispose() {
    if (this.W) this.free();
    this.q.dispose();
    [this.mBright, this.mBlur, this.mAO, this.mWet, this.mOut].forEach((m) => m.dispose());
  }
}
