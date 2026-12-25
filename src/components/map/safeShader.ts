/**
 * 화면이 통째로 까맣게·하얗게 되는 것 막기.
 * 넓이 0인 면(점이 겹친 건물 윤곽 등)은 법선 길이가 0이라 normalize가 '숫자가 아닌 값'(NaN)을 내는데, 점 하나라도 그러면
 * 빛 번짐이 그 점을 화면 전체로 퍼뜨림. three.js 셰이더 조각을 한 곳에서 고쳐 지도·걸어보기·디오라마 창이 모두 같이 막힘.
 * 3D를 그리는 파일에서 import "./safeShader" (한 번만 고침)
 */
import * as THREE from "three";
import type { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

const C = THREE.ShaderChunk as unknown as Record<string, string>;
const swap = (k: string, a: string, b: string) => {
  if (C[k].includes(a) && !C[k].includes(b)) C[k] = C[k].replaceAll(a, b);
};
// max(0, NaN)은 0 (GLSL: x < y일 때만 y), max(NaN, 0)은 NaN — 차례를 바꾸지 말 것
const SAFE = (v: string) => `min( vec3( 2000.0 ), max( vec3( 0.0 ), ${v} ) )`;
swap("normal_vertex", "normalize( transformedNormal )", "normalize( transformedNormal + vec3( 0.0, 1e-9, 0.0 ) )");
swap("normal_fragment_begin", "normalize( vNormal )", "normalize( vNormal + vec3( 0.0, 0.0, 1e-9 ) )");
if (!C.opaque_fragment.includes("2000.0")) C.opaque_fragment += `\ngl_FragColor.rgb = ${SAFE("gl_FragColor.rgb")};\n`;

/** 빛 번짐이 밝은 곳을 뽑을 때 깨진 값을 버리게 */
export function safeBloom(p: UnrealBloomPass) {
  const m = p.materialHighPassFilter, a = "vec4 texel = texture2D( tDiffuse, vUv );";
  m.fragmentShader = m.fragmentShader.replace(a, `${a}\n\t\t\ttexel = vec4( ${SAFE("texel.rgb")}, 1.0 );`);
  return p;
}
