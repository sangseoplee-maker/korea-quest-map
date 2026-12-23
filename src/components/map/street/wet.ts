/**
 * 젖은 길 반사 (직접 만든 화면 공간 반사 효과, 다른 장면에도 떼어 쓸 수 있음)
 *
 * 쓰는 법: 색·깊이 그림(카메라가 그린 것)을 넣고 reflect()를 부르면 "반사색 + 세기(알파)" 반 크기 그림이 나옴.
 * - 깊이에서 면 방향을 되짚어 위를 보는 바닥만 고름 → 벽·차에는 안 생김
 * - 물웅덩이 무늬(fbm)와 빗방울 물결로 법선을 흔들고, 반사 광선을 화면에서 더듬어 찾음 (24걸음 + 되짚기 4번)
 * - 비가 그치면(uWet 0) 아예 돌리지 않아 맑은 날엔 부담 없음
 */
import * as THREE from "three";
import { NOISE } from "./lit";

export function wetMaterial() {
  return new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { t: { value: null }, tD: { value: null }, uT: { value: new THREE.Vector2() }, uP: { value: new THREE.Vector4() }, uNF: { value: new THREE.Vector2() }, uLev: { value: new THREE.Vector2(-999, -999) }, uCam: { value: new THREE.Matrix4() }, uTime: { value: 0 }, uWet: { value: 0 }, uRain: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
varying vec2 vUv; uniform sampler2D t, tD; uniform vec2 uT, uNF, uLev; uniform vec4 uP; uniform mat4 uCam; uniform float uTime, uWet, uRain;
${NOISE}
float z(vec2 u){ return uNF.x * uNF.y / (uNF.y - texture2D(tD, u).r * (uNF.y - uNF.x)); }
vec3 pos(vec2 u){ u = (floor(u / uT) + 0.5) * uT; float k = z(u); return vec3((u * 2.0 - 1.0) * uP.xy * k, -k); }
vec2 scr(vec3 p){ return p.xy / (-p.z) / uP.xy * 0.5 + 0.5; }
// 빗방울이 만든 동그란 물결
vec2 ripple(vec2 p){
  vec2 o = vec2(0.0);
  for (int k = 0; k < 2; k++) {
    vec2 q = p * (k == 0 ? 2.6 : 4.3) + float(k) * 7.7, c = floor(q), h = h22(c + float(k) * 31.0);
    float ph = fract(uTime * (0.9 + h.x * 0.6) + h.y * 9.0);
    vec2 d = fract(q) - 0.25 - h * 0.5; float r = length(d);
    o += d / max(r, 0.01) * sin((r - ph * 0.55) * 46.0) * smoothstep(0.09, 0.0, abs(r - ph * 0.5)) * (1.0 - ph);
  }
  return o;
}
void main(){
  vec2 c0 = (floor(vUv / uT - 0.25) + 0.5) * uT;
  vec3 p = pos(c0);
  gl_FragColor = vec4(0.0);
  if (-p.z > 160.0) return;
  vec3 r = pos(c0 + vec2(uT.x, 0.0)) - p, l = p - pos(c0 - vec2(uT.x, 0.0)), u = pos(c0 + vec2(0.0, uT.y)) - p, b = p - pos(c0 - vec2(0.0, uT.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(b.z) ? u : b));
  float up = (uCam * vec4(n, 0.0)).y;
  if (up < 0.93) return;
  vec3 w = (uCam * vec4(p, 1.0)).xyz;
  if (w.y > uCam[3].y - 0.7) return;
  float wat = max(step(abs(w.y - uLev.x), 0.09), step(abs(w.y - uLev.y), 0.09)); // 연못·물길
  if (uWet < 0.01 && wat < 0.5) return;
  float pud = smoothstep(0.52, 0.64, fbm(w.xz * 0.5 + 21.0)); // ground.ts의 물웅덩이와 같은 자리
  float near = smoothstep(26.0, 6.0, -p.z);
  vec2 wv = (vec2(vn(w.xz * 34.0), vn(w.zx * 34.0 + 9.0)) - 0.5) * 0.085 * (1.0 - pud) + ripple(w.xz) * 0.055 * uRain * near * (0.35 + 0.65 * pud);
  if (wat > 0.5) wv = (vec2(vn(w.xz * 1.1 + vec2(uTime * 0.31, uTime * 0.12)) - vn(w.xz * 2.3 - uTime * 0.2), vn(w.xz * 1.2 + vec2(-uTime * 0.18, uTime * 0.27) + 21.0) - vn(w.xz * 2.1 + uTime * 0.17 + 5.0))) * 0.035 + ripple(w.xz) * 0.05 * uRain;
  vec3 N = normalize((vec4(normalize(vec3(wv.x, 1.0, wv.y)), 0.0) * uCam).xyz);
  vec3 V = normalize(p), R = reflect(V, N);
  float f = 0.03 + 0.97 * pow(1.0 - max(0.0, dot(-V, N)), 5.0);
  // 화면에서 광선 더듬기 (걸음은 점점 넓게)
  float s = 0.25 + 0.2 * h21(gl_FragCoord.xy), st = s; vec3 q = p; vec2 su = vUv; float hit = 0.0, prev = 0.0;
  for (int i = 0; i < 24; i++) {
    q = p + R * st; su = scr(q);
    if (su.x < 0.0 || su.x > 1.0 || su.y > 1.0 || su.y < 0.0 || q.z > -0.1) break;
    float d = z(su) + q.z; // + 면 앞, - 면 뒤
    if (d < 0.0 && d > -(0.6 + st * 0.22)) { hit = 1.0; break; }
    prev = st; st += s; s *= 1.23;
  }
  if (hit > 0.5) {
    float a = prev, e = st;
    for (int i = 0; i < 4; i++) { float m = (a + e) * 0.5; vec2 k = scr(p + R * m); if (z(k) + (p + R * m).z < 0.0) e = m; else a = m; }
    su = scr(p + R * e);
  }
  vec2 ed = smoothstep(vec2(0.0), vec2(0.07), su) * smoothstep(vec2(1.0), vec2(0.93), su);
  float k = hit * ed.x * ed.y * smoothstep(160.0, 60.0, -p.z);
  vec3 c = min(texture2D(t, su).rgb, vec3(12.0));
  gl_FragColor = vec4(c, k * (wat > 0.5 ? clamp(f * 1.2 + 0.12, 0.0, 0.92) : clamp(f * mix(0.75, 1.15, pud) + 0.05 + 0.10 * pud, 0.0, 1.0) * uWet));
}`,
  });
}
