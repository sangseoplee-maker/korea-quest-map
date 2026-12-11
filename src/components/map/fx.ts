import * as THREE from "three";

/**
 * 지도 화면 효과 모음 (설정 › 화면 효과에서 각각 켜고 끔)
 * - sharp: 또렷하게 + 맑은 색감 (화면 후처리, 흐림 없음)
 * - ao: 건물 틈 그늘 (GTAO, 무거움 → 고품질에서만)
 * - clouds: 흘러가는 구름 그림자 (땅 위 반투명 판)
 * - rays: 햇살 빛줄기 (아침·노을에 강하게)
 * - sparkle: 반짝이는 물결 (물 위 반짝임 판)
 * - tilt: 미니어처(틸트시프트) — 가운데는 그대로, 위아래 끝만 흐림
 * - cel: 만화 셀 그림자 (명암 2단, 만화풍 화풍에서)
 * - grade: 색감 필터
 */
export interface FxOpts {
  sharp: boolean;
  ao: boolean;
  clouds: boolean;
  rays: boolean;
  sparkle: boolean;
  tilt: boolean;
  cel: boolean;
  grade: "none" | "film" | "morning" | "golden";
}
export const FX_DEFAULT: FxOpts = { sharp: false, ao: false, clouds: false, rays: false, sparkle: false, tilt: false, cel: false, grade: "none" };
export const FX_KEYS = ["sharp", "ao", "clouds", "rays", "sparkle", "tilt", "cel"] as const;

/** 반복되는 부드러운 잡음 타일 (R: 고운, G: 굵은, B·A: 다른 씨앗) — 한 번만 만듦 */
let tile: THREE.DataTexture | null = null;
export function noiseTile() {
  if (tile) return tile;
  const N = 256;
  const rnd = (x: number, y: number, s: number) => {
    const v = Math.sin((x * 127.1 + y * 311.7 + s * 74.7) % 6283) * 43758.5453;
    return v - Math.floor(v);
  };
  const vn = (u: number, v: number, f: number, s: number) => {
    const X = u * f, Y = v * f;
    const x0 = Math.floor(X), y0 = Math.floor(Y);
    const fx = X - x0, fy = Y - y0;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const g = (i: number, j: number) => rnd((((x0 + i) % f) + f) % f, (((y0 + j) % f) + f) % f, s);
    return (g(0, 0) * (1 - ux) + g(1, 0) * ux) * (1 - uy) + (g(0, 1) * (1 - ux) + g(1, 1) * ux) * uy;
  };
  const fbm = (u: number, v: number, f: number, s: number) => 0.5 * vn(u, v, f, s) + 0.25 * vn(u, v, f * 2, s + 1) + 0.15 * vn(u, v, f * 4, s + 2) + 0.1 * vn(u, v, f * 8, s + 3);
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, i = (y * N + x) * 4;
      d[i] = fbm(u, v, 16, 1) * 255;
      d[i + 1] = fbm(u, v, 4, 7) * 255;
      d[i + 2] = fbm(u, v, 8, 13) * 255;
      d[i + 3] = fbm(u, v, 3, 29) * 255;
    }
  tile = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  tile.magFilter = tile.minFilter = THREE.LinearFilter;
  tile.needsUpdate = true;
  return tile;
}

/** 화면 색 보정 한 번에: 또렷하게 · 색감 필터 · 햇살 빛줄기 (톤 매핑 뒤 화면 색에 입힘) */
export const GradeShader = {
  name: "GradeShader",
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uRes: { value: new THREE.Vector2(1, 1) },
    uSharp: { value: 0 },
    uGrade: { value: 0 },
    uRays: { value: 0 },
    uSun: { value: new THREE.Vector2(0.8, 1.2) },
    uTime: { value: 0 },
    tNoise: { value: null as THREE.Texture | null },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform sampler2D tNoise;
    uniform vec2 uRes;
    uniform float uSharp;
    uniform int uGrade;
    uniform float uRays;
    uniform vec2 uSun;
    uniform float uTime;
    varying vec2 vUv;
    float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
    void main() {
      vec2 px = 1.0 / uRes;
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      if (uSharp > 0.0) {
        // 언샤프 마스크: 주변 평균과의 차이를 더해 윤곽을 또렷하게 (흐림 없음)
        vec3 n = texture2D(tDiffuse, vUv + vec2(px.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(px.x, 0.0)).rgb
               + texture2D(tDiffuse, vUv + vec2(0.0, px.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, px.y)).rgb;
        c = c + (c - n * 0.25) * 0.55 * uSharp;
        // 맑은 색감: 채도가 낮은 색부터 살짝 올림 + 약한 대비
        float L = lum(c);
        float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
        c = mix(vec3(L), c, 1.0 + 0.22 * uSharp * (1.0 - sat));
        c = (c - 0.5) * (1.0 + 0.06 * uSharp) + 0.5;
      }
      if (uGrade == 1) { // 필름: 따뜻한 그늘·살짝 바랜 밝은 곳
        float L = lum(c);
        c = mix(c, c * vec3(1.06, 1.0, 0.9), 0.8);
        c = mix(vec3(0.06, 0.045, 0.03) + c * 0.93, c, smoothstep(0.0, 0.5, L));
        c = mix(c, vec3(L), 0.08);
      } else if (uGrade == 2) { // 아침: 맑고 시원한 빛
        float L = lum(c);
        c *= mix(vec3(0.94, 1.0, 1.08), vec3(1.0, 1.0, 1.02), smoothstep(0.2, 0.9, L));
        c = c * 1.03 + 0.01;
      } else if (uGrade == 3) { // 금빛: 노을처럼 밝은 곳이 금색
        float L = lum(c);
        c = mix(c, c * vec3(1.12, 1.0, 0.78), smoothstep(0.35, 1.0, L) * 0.8);
        c *= vec3(1.02, 0.99, 0.95);
      }
      if (uRays > 0.0) {
        // 햇살 빛줄기: 해 쪽(화면 밖일 수 있음)에서 퍼지는 줄무늬, 천천히 일렁임
        vec2 d = vUv - uSun;
        d.x *= uRes.x / uRes.y;
        float ang = atan(d.y, d.x);
        float r = length(d);
        float band = texture2D(tNoise, vec2(ang * 1.6, uTime * 0.01)).r;
        band = smoothstep(0.45, 0.85, band) * (0.6 + 0.4 * texture2D(tNoise, vec2(ang * 0.5 + 0.3, uTime * 0.004)).g);
        float fall = exp(-r * 1.15);
        c += vec3(1.0, 0.86, 0.6) * band * fall * 0.32 * uRays;
      }
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }
  `,
};

/** 물 위 반짝임: 물 모양 그대로 살짝 위에 깔고, 햇빛이 튀는 점들이 반짝였다 사라짐 */
export function sparkleMaterial(time: { value: number }, strength: { value: number }) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: time, uK: strength, tNoise: { value: noiseTile() } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: /* glsl */ `
      varying vec2 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uK;
      uniform sampler2D tNoise;
      varying vec2 vW;
      void main() {
        // 두 겹의 잔물결이 엇갈려 흐르며 겹치는 곳만 반짝
        float a = texture2D(tNoise, vW / 46.0 + vec2(uTime * 0.012, uTime * 0.007)).r;
        float b = texture2D(tNoise, vW / 31.0 - vec2(uTime * 0.009, -uTime * 0.011)).b;
        float s = smoothstep(0.80, 0.93, a * b * 1.55);
        float big = texture2D(tNoise, vW / 300.0 + uTime * 0.002).g; // 넓은 구역별로 세기 다르게
        gl_FragColor = vec4(vec3(1.0, 0.98, 0.9) * s * uK * (0.5 + big), 1.0);
      }
    `,
  });
}

/** 흘러가는 구름 그림자: 땅 위 큰 판에 잡음 그림자가 바람 방향으로 천천히 이동 */
export function cloudShadowMaterial(time: { value: number }, strength: { value: number }) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: time, uK: strength, tNoise: { value: noiseTile() } },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    vertexShader: /* glsl */ `
      varying vec2 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uK;
      uniform sampler2D tNoise;
      varying vec2 vW;
      void main() {
        vec2 p = vW / 900.0 + vec2(uTime * 0.0035, uTime * 0.0012);
        float n = texture2D(tNoise, p).g * 0.7 + texture2D(tNoise, p * 2.7 + 0.37).r * 0.3;
        float sh = smoothstep(0.5, 0.66, n);
        gl_FragColor = vec4(0.08, 0.1, 0.16, sh * 0.26 * uK);
      }
    `,
  });
}
