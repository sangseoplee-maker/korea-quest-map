import * as THREE from "three";

/**
 * 지도 영역 바깥 '안개 낀 땅' — 게임의 아직 가 보지 않은 땅처럼.
 * - 바깥으로 이어지는 옅은 회색 땅 + 아주 옅은 길 격자 (도시가 더 있다는 느낌만, 건물 데이터는 없음)
 * - 경계 바로 바깥은 지도 땅색에서 회색으로 서서히 바래고, 멀어지면 장면 안개(fog)에 묻힘
 * - 경계를 따라 낮은 안개 벽: 칼로 자른 듯한 가장자리(잘린 건물 단면)를 부드럽게 가림
 * - 경계 안쪽 땅도 가장자리 몇십 m는 살짝 회색으로 (바깥과 이어지게)
 */
export interface FogLand {
  group: THREE.Group;
  /** edge: 지도 땅색, far: 바깥 회색, lit: 밝기(밤이면 작게) */
  setColors(edge: THREE.Color, far: THREE.Color, lit: number): void;
  dispose(): void;
}

const VERT = /* glsl */ `
  varying vec2 vXZ;
  #include <fog_pars_vertex>
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vXZ = wp.xz;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

// 바깥 땅: 경계에서 거리 d로 땅색 → 회색, 길 격자는 경계 근처에서만 옅게
const OUTER_FRAG = /* glsl */ `
  uniform vec2 uHalf;
  uniform vec3 uEdge;
  uniform vec3 uFar;
  uniform vec3 uLine;
  uniform float uFade;
  varying vec2 vXZ;
  #include <fog_pars_fragment>
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec2 o = max(abs(vXZ) - uHalf, 0.0);
    float d = length(o);
    float t = smoothstep(0.0, uFade, d);
    vec3 col = mix(uEdge, uFar, t);
    // 블록마다 살짝 다른 밝기 (도시 구획 느낌)
    vec2 cell = floor(vXZ / 150.0);
    col *= 0.975 + 0.05 * hash(cell);
    // 길 격자: 블록 경계 = 길
    vec2 f = abs(fract(vXZ / 150.0) - 0.5) * 150.0;
    float road = 1.0 - smoothstep(66.0, 71.0, max(f.x, f.y));
    float near = 1.0 - smoothstep(600.0, 2600.0, d);
    col = mix(col, uLine, road * 0.4 * near);
    gl_FragColor = vec4(col, 1.0);
    #include <fog_fragment>
  }
`;

// 경계 안쪽 가장자리: 바깥 회색으로 살짝 바램 (투명)
const RIM_FRAG = /* glsl */ `
  uniform vec2 uHalf;
  uniform vec3 uFar;
  uniform float uIn;
  uniform float uK;
  varying vec2 vXZ;
  #include <fog_pars_fragment>
  void main() {
    vec2 e = uHalf - abs(vXZ);
    float d = min(e.x, e.y);
    float a = (1.0 - smoothstep(0.0, uIn, d)) * uK;
    if (a < 0.003) discard;
    gl_FragColor = vec4(uFar, a);
    #include <fog_fragment>
  }
`;

// 경계의 안개 벽: 아래는 짙고 위로 갈수록 사라짐, 양 끝도 살짝 흐리게
const WALL_VERT = /* glsl */ `
  varying vec2 vUv;
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
const WALL_FRAG = /* glsl */ `
  uniform vec3 uFar;
  uniform float uK;
  varying vec2 vUv;
  #include <fog_pars_fragment>
  void main() {
    float a = pow(1.0 - vUv.y, 1.8) * uK;
    a *= smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x);
    gl_FragColor = vec4(uFar, a);
    #include <fog_fragment>
  }
`;

export function buildFogLand(hw: number, hd: number): FogLand {
  const group = new THREE.Group();
  group.name = "fogLand";
  const fogU = THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
  const half = new THREE.Vector2(hw, hd);
  const far = new THREE.Color("#a7adb4");

  const outerMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: OUTER_FRAG,
    fog: true,
    uniforms: {
      ...fogU,
      uHalf: { value: half },
      uEdge: { value: new THREE.Color("#cfd3d6") },
      uFar: { value: far },
      uLine: { value: new THREE.Color("#c3c8ce") },
      uFade: { value: 260 },
    },
  });
  const size = Math.max(hw, hd) * 2 + 16000;
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(size, size), outerMat);
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = -0.35; // 지도 땅(윗면 y=0)보다 살짝 아래 → 지도 판 옆면이 그대로 이어짐
  outer.renderOrder = -1;
  group.add(outer);

  const rimMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: RIM_FRAG,
    fog: true,
    transparent: true,
    depthWrite: false,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uHalf: { value: half }, uFar: { value: far }, uIn: { value: 70 }, uK: { value: 0.45 } },
  });
  const rim = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, hd * 2), rimMat);
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 1.25; // 땅 무늬·길 위, 건물 아래쪽
  rim.renderOrder = 4;
  group.add(rim);

  const wallMat = new THREE.ShaderMaterial({
    vertexShader: WALL_VERT,
    fragmentShader: WALL_FRAG,
    fog: true,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uFar: { value: far }, uK: { value: 0.6 } },
  });
  const H = 70;
  const walls: [number, number, number, number][] = [
    // 길이, x, z, 회전
    [hw * 2 + 60, 0, -hd - 6, 0],
    [hw * 2 + 60, 0, hd + 6, Math.PI],
    [hd * 2 + 60, -hw - 6, 0, Math.PI / 2],
    [hd * 2 + 60, hw + 6, 0, -Math.PI / 2],
  ];
  for (const [len, x, z, ry] of walls) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(len, H), wallMat);
    w.position.set(x, H / 2 - 2, z);
    w.rotation.y = ry;
    w.renderOrder = 5;
    group.add(w);
  }

  return {
    group,
    setColors(edge, farC, lit) {
      outerMat.uniforms.uEdge.value.copy(edge);
      far.copy(farC);
      outerMat.uniforms.uLine.value.copy(farC).lerp(edge, 0.12).multiplyScalar(1.05);
      // 밤엔 안개를 옅게 (어두운 회색이 지도를 덮어 보이지 않게)
      rimMat.uniforms.uK.value = 0.25 + 0.2 * lit;
      wallMat.uniforms.uK.value = 0.35 + 0.3 * lit;
    },
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      outerMat.dispose();
      rimMat.dispose();
      wallMat.dispose();
    },
  };
}
