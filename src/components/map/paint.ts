import * as THREE from "three";

/**
 * 수채화 느낌 후처리 (한 번의 화면 패스).
 * - 살짝 일렁이는 가장자리(붓 번짐) · 부드럽게 퍼진 물감(가벼운 흐림 섞기)
 * - 색 경계에 물감이 고이는 진한 테두리 · 어두운 곳의 안료 알갱이
 * - 종이 결(고정 무늬라 움직여도 흔들리지 않음) · 종이 흰빛이 살짝 비침
 */
/** 종이·번짐 무늬 타일 (한 번만 만들어 반복해서 씀 — 화면마다 잡음 계산을 안 해서 휴대폰에서도 가벼움) */
let tile: THREE.DataTexture | null = null;
export function paperTile() {
  if (tile) return tile;
  const N = 256;
  const rnd = (x: number, y: number, s: number) => {
    const v = Math.sin((x * 127.1 + y * 311.7 + s * 74.7) % 6283) * 43758.5453;
    return v - Math.floor(v);
  };
  // 반복되는(타일 경계가 이어지는) 값 잡음
  const vnoise = (x: number, y: number, f: number, s: number) => {
    const X = x * f, Y = y * f;
    const x0 = Math.floor(X), y0 = Math.floor(Y);
    const fx = X - x0, fy = Y - y0;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const g = (i: number, j: number) => rnd(((x0 + i) % f + f) % f, ((y0 + j) % f + f) % f, s);
    return (g(0, 0) * (1 - ux) + g(1, 0) * ux) * (1 - uy) + (g(0, 1) * (1 - ux) + g(1, 1) * ux) * uy;
  };
  const fbm = (x: number, y: number, f: number, s: number) =>
    0.5 * vnoise(x, y, f, s) + 0.25 * vnoise(x, y, f * 2, s + 1) + 0.125 * vnoise(x, y, f * 4, s + 2) + 0.125 * vnoise(x, y, f * 8, s + 3);
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N;
      const i = (y * N + x) * 4;
      d[i] = fbm(u, v, 16, 1) * 255; // 고운 종이 결
      d[i + 1] = fbm(u, v, 4, 7) * 255; // 굵은 얼룩
      d[i + 2] = fbm(u, v, 3, 13) * 255; // 번짐 x
      d[i + 3] = fbm(u, v, 3, 29) * 255; // 번짐 y
    }
  tile = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  tile.magFilter = tile.minFilter = THREE.LinearFilter;
  tile.needsUpdate = true;
  return tile;
}

export const PaintShader = {
  name: "PaintShader",
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uRes: { value: new THREE.Vector2(1, 1) },
    uAmount: { value: 1 },
    tPaper: { value: null as THREE.Texture | null },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform float uAmount;
    varying vec2 vUv;

    uniform sampler2D tPaper;
    float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

    void main() {
      vec2 px = 1.0 / uRes;
      vec2 sp = vUv * uRes; // 화면 픽셀 좌표 (종이 무늬는 화면에 고정)
      // 붓 번짐: 낮은 주파수 잡음으로 표본 위치를 1~2픽셀 일렁이게
      vec2 wob = (texture2D(tPaper, sp / 420.0).ba - 0.5) * 2.4 * px * uAmount;
      vec2 uv = vUv + wob;
      vec3 c = texture2D(tDiffuse, uv).rgb;
      // 물감 퍼짐: 주변 평균을 조금 섞기
      vec3 a = texture2D(tDiffuse, uv + vec2(2.0, 0.0) * px).rgb;
      vec3 b = texture2D(tDiffuse, uv - vec2(2.0, 0.0) * px).rgb;
      vec3 d = texture2D(tDiffuse, uv + vec2(0.0, 2.0) * px).rgb;
      vec3 e = texture2D(tDiffuse, uv - vec2(0.0, 2.0) * px).rgb;
      vec3 blur = (a + b + d + e) * 0.25;
      vec3 col = mix(c, blur, 0.13 * uAmount);
      // 물감이 고이는 테두리: 밝기 변화가 큰 곳을 살짝 진하게
      float g = length(vec2(lum(a) - lum(b), lum(d) - lum(e)));
      float edge = smoothstep(0.03, 0.28, g);
      col *= 1.0 - edge * 0.16 * uAmount;
      // 종이 흰빛이 비치는 맑은 색
      float L = lum(col);
      // 물을 머금은 맑은 색: 채도는 살리고 살짝 밝게, 종이색으로 따뜻하게
      col = mix(vec3(L), col, 1.0 + 0.12 * uAmount); // 맑은 물감색 (채도 조금 올림)
      col = vec3(1.0) - (vec3(1.0) - col) * (1.0 - 0.04 * uAmount);
      col *= mix(vec3(1.0), vec3(1.015, 1.0, 0.975), uAmount); // 따뜻한 종이색
      // 어두운 곳의 안료 알갱이
      float grain = texture2D(tPaper, sp / 70.0).r;
      col *= 1.0 - (1.0 - smoothstep(0.0, 0.7, L)) * (grain - 0.5) * 0.08 * uAmount;
      // 종이 결
      float paper = texture2D(tPaper, sp / 160.0).r * 0.6 + texture2D(tPaper, sp / 700.0).g * 0.4;
      col *= mix(1.0, 0.955 + 0.07 * paper, uAmount);
      // 가장자리 따뜻하게 어둡게
      float r = distance(vUv, vec2(0.5));
      col *= mix(1.0, 1.0 - smoothstep(0.5, 0.9, r) * 0.08, uAmount);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};
