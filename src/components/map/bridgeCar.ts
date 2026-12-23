/** 큰 다리(반포·잠수교·광안대교) 위를 달리는 차 한 대: 앞이 +x, 길이 4.5m, 가운데가 원점(바퀴 밑 -0.75). 몸 색은 instanceColor, 유리·바퀴·등은 꼭짓점 색 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function bridgeCarGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g0: THREE.BufferGeometry, c: number[], glow = [0, 0, 0]) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    g.deleteAttribute("uv");
    g.computeVertexNormals();
    const n = g.getAttribute("position").count;
    g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => c[i % 3]), 3));
    g.setAttribute("aGlow", new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => glow[i % 3]), 3));
    parts.push(g);
  };
  /** 옆모습(x, y)을 차 너비로 뽑음 */
  const side = (p: number[], w: number) => {
    const s = new THREE.Shape();
    s.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) s.lineTo(p[i], p[i + 1]);
    return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2);
  };
  const box = (l: number, h: number, w: number, x: number, y: number, z: number) => new THREE.BoxGeometry(l, h, w).translate(x, y, z);
  const body = [1, 1, 1], glass = [0.03, 0.04, 0.05], black = [0.03, 0.03, 0.03];
  add(side([-2.22, -0.42, 2.2, -0.42, 2.25, -0.12, 2.12, 0.08, 1.1, 0.18, -1.75, 0.2, -2.22, 0.14], 1.84), body);
  add(side([1.12, 0.17, 0.42, 0.66, -1.12, 0.68, -1.86, 0.2], 1.58), glass);
  add(side([0.42, 0.65, 0.3, 0.73, -1.06, 0.74, -1.16, 0.66], 1.6), body); // 지붕
  for (const x of [-0.42, -1.3]) add(box(0.1, 0.5, 1.6, x, 0.43, 0), body); // 문 기둥
  for (const x of [1.4, -1.35])
    for (const z of [-0.84, 0.84]) {
      add(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 10).rotateX(Math.PI / 2).translate(x, -0.42, z), black);
      add(new THREE.CylinderGeometry(0.19, 0.19, 0.26, 8).rotateX(Math.PI / 2).translate(x, -0.42, z), [0.55, 0.55, 0.58]);
    }
  for (const z of [-0.68, 0.68]) {
    add(box(0.08, 0.14, 0.4, 2.2, -0.02, z), [0.9, 0.9, 0.86], [3, 2.7, 2.1]);
    add(box(0.08, 0.14, 0.4, -2.2, 0.03, z), [0.5, 0.03, 0.02], [1.6, 0.08, 0.04]);
  }
  return mergeGeometries(parts)!;
}

export function bridgeCarMaterial(night: boolean) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.25, vertexColors: true, emissive: new THREE.Color("#ffffff"), emissiveIntensity: night ? 1 : 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aGlow;\nvarying vec3 vGlow;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = aGlow;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vGlow;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance *= vGlow;");
  };
  m.customProgramCacheKey = () => "bridgeCar";
  return m;
}
