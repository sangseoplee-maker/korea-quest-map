/**
 * 돌벽 생성기 (직접 만든 도구): 사진·그림 파일 없이, 돌 하나하나를 화소마다 계산해 쌓는 셰이더
 *
 *  - 돌마다 너비·색·모난 정도가 다르고 몇 km를 가도 되풀이되지 않음 (무늬 그림을 이어 붙이면 멀리서 줄무늬가 보임)
 *  - 세월: 갓돌 아래 빗물 자국, 물 가까운 아래쪽 이끼·젖은 띠
 *  - 멀어져 줄눈이 화소보다 가늘어지면 평균색으로 서서히 바꿔 어른거리지 않게 함
 *
 * 쓰는 법: uv = (벽을 따라 잰 m, 높이 m). stoneWall({ row: 0.5, len: 1.2, … })
 */
import * as THREE from "three";

export interface StoneWallOpt {
  /** 한 단 높이 · 돌 평균 길이 · 줄눈 반너비 (m) */
  row: number;
  len: number;
  joint: number;
  color: THREE.ColorRepresentation;
  jointColor: THREE.ColorRepresentation;
  /** 돌끼리 밝기 차이 0~1 */
  vary: number;
  /** 0 = 곱게 다듬은 돌, 1 = 혹두기(가운데가 불룩한 거친 돌) */
  rough: number;
  /** 누런 돌이 섞이는 비율 */
  warm?: number;
  /** 이끼·젖은 자국: [시작 높이, 끝 높이](m, 아래로 갈수록 짙음)와 세기 */
  damp?: { from: number; to: number; k: number };
  /** 밤에 아래에서 비추는 불빛: [바닥 높이, 빛이 닿는 높이](m) — 세기는 wash(재질, 값) */
  wash?: [number, number];
  /** 빗물 자국이 시작하는 윗선 높이(m)와 세기 */
  streak?: { top: number; k: number };
}

let grain: THREE.DataTexture | null = null;
/** 작은 잡음 한 장 (64×64, 네 겹을 채널마다) — 모든 돌벽이 같이 씀 */
function grainTex() {
  if (grain) return grain;
  const S = 64, d = new Uint8Array(S * S * 4);
  let a = 1234567;
  const r = () => ((a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let c = 0; c < 4; c++) {
    const n = [64, 32, 16, 8][c], g = Array.from({ length: n * n }, r), s = (t: number) => t * t * (3 - 2 * t);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const u = (x / S) * n, v = (y / S) * n, i = Math.floor(u), j = Math.floor(v), fu = s(u - i), fv = s(v - j);
        const G = (p: number, q: number) => g[(q % n) * n + (p % n)];
        d[(y * S + x) * 4 + c] = 255 * ((G(i, j) * (1 - fu) + G(i + 1, j) * fu) * (1 - fv) + (G(i, j + 1) * (1 - fu) + G(i + 1, j + 1) * fu) * fv);
      }
  }
  grain = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.magFilter = THREE.LinearFilter;
  grain.minFilter = THREE.LinearMipmapLinearFilter;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  return grain;
}

export function stoneWall(o: StoneWallOpt, extra: THREE.MeshStandardMaterialParameters = {}) {
  const uniforms = {
    swB: { value: new THREE.Vector4(o.len, o.row, o.joint, o.rough) },
    swC: { value: new THREE.Color(o.color) },
    swJ: { value: new THREE.Color(o.jointColor) },
    swV: { value: new THREE.Vector2(o.vary, o.warm ?? 0) },
    swD: { value: new THREE.Vector3(o.damp?.from ?? 0, o.damp?.to ?? 1, o.damp?.k ?? 0) },
    swS: { value: new THREE.Vector2(o.streak?.top ?? 0, o.streak?.k ?? 0) },
    swG: { value: grainTex() },
    swL: { value: new THREE.Vector3(o.wash?.[0] ?? 0, o.wash?.[1] ?? 1, 0) },
  };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.94, vertexColors: true, ...extra });
  m.defines = { ...m.defines, USE_UV: "" };
  m.customProgramCacheKey = () => "stoneWall3";
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform vec4 swB; uniform vec3 swC, swJ, swD; uniform vec2 swV, swS; uniform sampler2D swG; uniform vec3 swL; vec3 swLit;
vec2 swSlope;
float swH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{
  vec2 q = vUv, px = fwidth(q);
  float aa = max(px.x, px.y), row = q.y / swB.y, j = floor(row), fy = row - j;
  float cx = q.x / swB.x + swH(vec2(j, 7.0)) * 9.0, i = floor(cx);
  // 돌 사이 줄눈 자리를 돌마다 조금씩 밀어 너비가 들쭉날쭉하게
  float a = i + 0.5 * (swH(vec2(i, j)) - 0.5), b = i + 1.0 + 0.5 * (swH(vec2(i + 1.0, j)) - 0.5);
  if (cx < a) { i -= 1.0; b = a; a = i + 0.5 * (swH(vec2(i, j)) - 0.5); }
  else if (cx > b) { i += 1.0; a = b; b = i + 1.0 + 0.5 * (swH(vec2(i + 1.0, j)) - 0.5); }
  float l = cx - a, r = b - cx;
  vec2 e = vec2(min(l, r) * swB.x, min(fy, 1.0 - fy) * swB.y); // 줄눈까지 거리 (m)
  float near = min(e.x, e.y), fade = clamp(1.35 - aa / (swB.y * 0.42), 0.0, 1.0);
  float body = smoothstep(swB.z, swB.z + max(aa, 0.012), near);
  float t = swH(vec2(i + 3.1, j * 1.7)), h2 = swH(vec2(i * 2.3, j + 11.0));
  vec4 g = texture2D(swG, q * 0.55 + t * 3.0), g2 = texture2D(swG, q * 0.09);
  float tone = 1.0 + (t - 0.5) * swV.x * mix(0.35, 1.0, fade) + (g.r - 0.5) * 0.16 + (g.b - 0.5) * 0.12 + (g2.a - 0.5) * 0.14;
  vec3 c = swC * tone;
  c = mix(c, c * vec3(1.05, 0.98, 0.88), step(1.0 - swV.y, h2));
  c = mix(c, mix(swJ, c, body), 0.18 + 0.82 * fade);
  // 빗물 자국: 윗선에서 아래로 길게
  float run = texture2D(swG, vec2(q.x * 0.31, q.y * 0.012)).g;
  c *= 1.0 - swS.y * smoothstep(0.52, 0.78, run) * smoothstep(3.2, 0.0, swS.x - q.y);
  // 물 가까운 쪽 이끼와 젖은 색
  float wet = smoothstep(swD.x, swD.y, q.y + (g2.b - 0.5) * 0.9) * swD.z;
  c = mix(c, c * vec3(0.62, 0.68, 0.52), wet * (0.55 + 0.45 * g.b));
  diffuseColor.rgb *= c;
  // 벽 아래 등에서 위로 퍼지는 빛 (4m마다 밝은 자리)
  float up = clamp((q.y - swL.x) / (swL.y - swL.x), 0.0, 1.0), sp = abs(fract(q.x * 0.25) - 0.5) * 2.0;
  swLit = c * vec3(1.0, 0.78, 0.5) * swL.z * pow(1.0 - up, 1.6) * (0.45 + 0.8 * exp(-sp * sp * mix(9.0, 1.5, up)));
  // 모서리가 둥글게 죽은 돌 + 혹두기 불룩함 → 기울기
  float w = mix(0.035, 0.12, swB.w);
  vec2 sg = vec2(l < r ? -1.0 : 1.0, fy < 0.5 ? -1.0 : 1.0);
  vec2 sl = sg * (1.0 - smoothstep(swB.z, swB.z + w, e)) * mix(0.55, 0.95, swB.w);
  sl += (vec2(g.g, g.b) - 0.5) * mix(0.18, 1.5, swB.w) * body;
  swSlope = sl * fade;
}`,
      )
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += swLit;")
      .replace(
        "#include <normal_fragment_maps>",
        `{
  vec3 dp1 = dFdx(-vViewPosition), dp2 = dFdy(-vViewPosition);
  vec2 du1 = dFdx(vUv), du2 = dFdy(vUv);
  vec3 p1 = cross(dp2, normal), p2 = cross(normal, dp1);
  vec3 T = p1 * du1.x + p2 * du2.x, B = p1 * du1.y + p2 * du2.y;
  float k = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
  normal = normalize(normal + (T * swSlope.x + B * swSlope.y) * k);
}`,
      );
  };
  m.userData.wash = uniforms.swL.value;
  return m;
}

/** 밤 불빛 세기 (0 = 끔) */
export function wash(m: THREE.Material, k: number) {
  const v = m.userData.wash as THREE.Vector3 | undefined;
  if (v) v.z = k;
}
