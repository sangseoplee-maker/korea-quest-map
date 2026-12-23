/** 거리에 내리는 비·눈: 카메라 둘레 상자 안에서 셰이더가 떨어뜨림 (지도 비는 높은 하늘에서 보는 크기라 거리에선 안 씀) */
import * as THREE from "three";
import { U } from "./lit";

const HEAD = `
attribute vec3 position; attribute float aE; uniform mat4 modelViewMatrix, projectionMatrix; uniform vec3 uEye; uniform float uTime, uH; varying float vA;
vec3 wrap(vec3 s, vec3 v, vec3 box){ vec3 o = uEye + vec3(0.0, box.y * 0.18, 0.0); return o + (fract((s * box + v * uTime - o) / box) - 0.5) * box; }`;

export class StreetFall {
  readonly group = new THREE.Group();
  private rain: THREE.LineSegments;
  private snow: THREE.Points;
  private uH = { value: 600 };
  constructor() {
    const uni = { uEye: U.uEye, uTime: U.uTime, uH: this.uH, uNight: U.uNight };
    const N = 3400;
    const p = new Float32Array(N * 6), e = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const s = [Math.random(), Math.random(), Math.random()];
      p.set([...s, ...s], i * 6);
      e[i * 2 + 1] = 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("aE", new THREE.BufferAttribute(e, 1));
    this.rain = new THREE.LineSegments(
      g,
      new THREE.RawShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: uni,
        vertexShader: `precision highp float;${HEAD}
void main(){
  vec3 v = vec3(0.9, -9.5 - position.x * 2.0, 0.4);
  vec3 w = wrap(position, v, vec3(26.0, 15.0, 26.0)) - v * aE * 0.021;
  vec4 m = modelViewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * m;
  float d = -m.z; vA = smoothstep(0.6, 2.2, d) * smoothstep(13.0, 5.0, d) * (1.0 - 0.6 * aE);
}`,
        fragmentShader: "precision mediump float; varying float vA; uniform float uNight; void main(){ gl_FragColor = vec4(mix(vec3(0.62, 0.66, 0.70), vec3(0.34, 0.33, 0.32), uNight), vA * 0.30); }",
      }),
    );
    const M = 5200;
    const q = new Float32Array(M * 3).map(() => Math.random());
    const h = new THREE.BufferGeometry();
    h.setAttribute("position", new THREE.BufferAttribute(q, 3));
    h.setAttribute("aE", new THREE.BufferAttribute(new Float32Array(M), 1));
    this.snow = new THREE.Points(
      h,
      new THREE.RawShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: uni,
        vertexShader: `precision highp float;${HEAD}
void main(){
  vec3 w = wrap(position, vec3(0.35, -1.05 - position.y * 0.5, 0.2), vec3(34.0, 17.0, 34.0));
  w.x += sin(uTime * 1.3 + position.z * 40.0) * 0.18; w.z += cos(uTime * 1.1 + position.x * 40.0) * 0.18;
  vec4 m = modelViewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * m;
  float d = -m.z; vA = smoothstep(0.4, 1.4, d) * smoothstep(17.0, 9.0, d);
  gl_PointSize = clamp((0.010 + 0.012 * position.x) * uH / max(d, 0.4), 1.4, 16.0);
}`,
        fragmentShader: "precision mediump float; varying float vA; uniform float uNight; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(mix(vec3(0.95), vec3(0.42, 0.41, 0.40), uNight), vA * smoothstep(1.0, 0.35, r) * 0.85); }",
      }),
    );
    this.rain.frustumCulled = this.snow.frustumCulled = false;
    this.rain.renderOrder = this.snow.renderOrder = 20;
    this.group.add(this.rain, this.snow);
    this.set("none", 600);
  }
  set(kind: "none" | "rain" | "snow", h: number) {
    this.rain.visible = kind === "rain";
    this.snow.visible = kind === "snow";
    this.uH.value = h * 1.6;
  }
  dispose() {
    for (const o of [this.rain, this.snow]) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  }
}
