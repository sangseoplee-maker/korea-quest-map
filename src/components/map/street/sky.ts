/** 걸어보기 하늘: 해·구름을 한 번 그려 둔 반구 그림 + 둘레 반사(환경 맵) */
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import type { EnvLook } from "../environment";
import { NOISE } from "./lit";

const SKY_FRAG = `
precision highp float;
varying vec2 vUv;
uniform vec3 uTop, uHor, uSun; uniform vec3 uDir; uniform float uCloud, uDay, uSeed;
${NOISE}
float dens(vec2 p, float cov){
  vec2 w = vec2(fbm(p * 0.7 + uSeed), fbm(p * 0.7 + uSeed + 5.2));
  float d = fbm(p + w * 1.3) * 0.62 + fbm(p * 2.9 + w * 2.0) * 0.26 + fbm(p * 7.3) * 0.12;
  return smoothstep(cov, cov + 0.23, d);
}
void main(){
  float az = (vUv.x - 0.5) * 6.2831853, el = vUv.y * vUv.y * 1.5707963;
  vec3 d = vec3(sin(az) * cos(el), sin(el), cos(az) * cos(el));
  float h = max(d.y, 0.0);
  vec3 c = mix(uHor, uTop, 1.0 - exp(-h * 3.6));
  c = mix(c, uTop * 0.72, smoothstep(0.45, 1.0, h));
  float sd = max(dot(d, uDir), 0.0);
  c += uSun * (0.10 * pow(sd, 6.0) + 0.22 * pow(sd, 48.0)) * (1.0 - 0.6 * uCloud);
  c = mix(c, uHor * 1.05, 0.55 * exp(-h * 14.0));
  c += vec3(0.060, 0.044, 0.032) * (1.0 - uDay) * exp(-h * 5.0) * (1.0 + 1.2 * uCloud); // 밤 도시 불빛에 물든 하늘
  // 뭉게구름 + 높은 새털구름
  vec2 p = d.xz / (h + 0.16);
  float cov = mix(0.60, 0.30, uCloud);
  float a = dens(p * 0.95, cov) * smoothstep(0.015, 0.13, h);
  vec2 toS = normalize(uDir.xz + 1e-4) * 0.16;
  float shade = dens(p * 0.95 + toS, cov - 0.03) * 0.6 + dens(p * 0.95 + toS * 2.2, cov) * 0.4;
  vec3 lit = uSun * (0.62 + 0.5 * pow(sd, 3.0)) * (0.35 + 0.65 * uDay) + uTop * 0.26;
  vec3 dark = mix(uTop, uHor, 0.55) * 0.72 + uSun * 0.10;
  vec3 cl = mix(lit, dark, clamp(shade * 0.95, 0.0, 1.0) * mix(0.75, 1.0, uCloud));
  cl += uSun * 0.35 * pow(sd, 10.0) * (1.0 - a);
  c = mix(c, cl, a * 0.93);
  float ci = smoothstep(0.52, 0.86, fbm(vec2(p.x * 0.55 + p.y * 0.2, p.y * 2.6 - p.x * 0.7) + 11.0)) * smoothstep(0.1, 0.4, h);
  c = mix(c, uSun * 0.5 + uHor * 0.4, ci * 0.33 * (1.0 - a));
  // 별
  vec2 sg = vec2(az, el) * 300.0;
  float st = step(0.9982, h21(floor(sg))) * smoothstep(0.5, 0.0, length(fract(sg) - 0.5)) * (1.0 - smoothstep(0.0, 0.3, uDay)) * (1.0 - a) * (1.0 - uCloud) * smoothstep(0.1, 0.4, h);
  c += st * 0.5;
  gl_FragColor = vec4(max(c, 0.0), 1.0);
}`;

export class StreetSky {
  readonly dome: THREE.Mesh;
  private rt: THREE.WebGLRenderTarget;
  private quad: FullScreenQuad;
  private paintMat: THREE.ShaderMaterial;
  private mat: THREE.ShaderMaterial;
  private sig = "";
  private pm: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private cube: THREE.CubeCamera;
  private cubeRT: THREE.WebGLCubeRenderTarget;

  constructor(private renderer: THREE.WebGLRenderer) {
    this.rt = new THREE.WebGLRenderTarget(2048, 640, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, generateMipmaps: false });
    const uni = {
      uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uDir: { value: new THREE.Vector3(0, 1, 0) },
      uCloud: { value: 0 }, uDay: { value: 1 }, uSeed: { value: 3.7 },
    };
    this.paintMat = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: SKY_FRAG, depthTest: false, depthWrite: false });
    this.quad = new FullScreenQuad(this.paintMat);
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { tSky: { value: this.rt.texture }, uDir: uni.uDir, uSun: uni.uSun, uHor: uni.uHor, uCloud: uni.uCloud, uGround: { value: new THREE.Color(0.2, 0.19, 0.17) }, uDisc: { value: 1 }, uGray: { value: 0 } },
      vertexShader: "varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }",
      fragmentShader: `
varying vec3 vD; uniform sampler2D tSky; uniform vec3 uDir, uSun, uHor, uGround; uniform float uCloud, uDisc, uGray;
void main(){
  vec3 d = normalize(vD);
  float el = asin(clamp(d.y, 0.0, 1.0));
  vec2 uv = vec2(atan(d.x, d.z) / 6.2831853 + 0.5, sqrt(el / 1.5707963));
  vec3 c = textureGrad(tSky, uv, vec2(0.0), vec2(0.0)).rgb;
  float sd = dot(d, uDir);
  c += uSun * uDisc * (1.0 - uCloud) * (smoothstep(0.99985, 0.99995, sd) * 24.0 + pow(max(sd, 0.0), 900.0) * 2.0);
  c = mix(c, mix(uHor, uGround, 0.65), smoothstep(0.0, -0.06, d.y));
  c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(1.03, 1.0, 0.97), uGray); // 주변광은 눈이 색을 맞추듯 덜 파랗게
  gl_FragColor = vec4(c, 1.0);
}`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), this.mat);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = 10; // 불투명한 것 다 그린 뒤 빈 곳에만 (깊이 1)
    this.pm = new THREE.PMREMGenerator(renderer);
    this.cubeRT = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.cube = new THREE.CubeCamera(0.3, 900, this.cubeRT);
  }

  /** 빛이 바뀌었으면 하늘을 다시 그림. 바뀌었는지 돌려줌 */
  set(L: EnvLook, dir: THREE.Vector3, sun: THREE.Color, cloud: number): boolean {
    const sig = [L.skyTop.getHex(), L.horizon.getHex(), dir.x.toFixed(2), dir.y.toFixed(2), cloud.toFixed(2)].join();
    if (sig === this.sig) return false;
    this.sig = sig;
    const u = this.paintMat.uniforms;
    // 화면색으로 정한 하늘색을 빛 세기로 (낮 하늘은 땅보다 밝음)
    const k = 0.55 + 0.85 * L.dayF;
    u.uTop.value.copy(L.skyTop).multiplyScalar(k);
    u.uHor.value.copy(L.horizon).multiplyScalar(k * 0.98);
    u.uSun.value.copy(sun).multiplyScalar(0.25 + 1.35 * L.dayF);
    u.uDir.value.copy(dir);
    u.uCloud.value = cloud;
    u.uDay.value = L.dayF;
    this.mat.uniforms.uDisc.value = L.moon ? 0.05 : 1;
    const old = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.rt);
    this.quad.render(this.renderer);
    this.renderer.setRenderTarget(old);
    return true;
  }

  get horizon(): THREE.Color {
    return this.paintMat.uniforms.uHor.value;
  }

  /** 서 있는 자리에서 둘레를 찍어 반사·주변광으로 (유리·차에 실제 거리가 비침) */
  capture(scene: THREE.Scene, at: THREE.Vector3): THREE.Texture {
    this.cube.position.copy(at);
    const disc = this.mat.uniforms.uDisc.value;
    this.mat.uniforms.uGray.value = 0.5;
    this.mat.uniforms.uDisc.value = 0; // 해 원반은 직사광이 따로 냄
    this.cube.update(this.renderer, scene);
    this.mat.uniforms.uDisc.value = disc;
    this.mat.uniforms.uGray.value = 0;
    const next = this.pm.fromCubemap(this.cubeRT.texture);
    this.envRT?.dispose();
    this.envRT = next;
    return next.texture;
  }

  dispose() {
    this.rt.dispose();
    this.cubeRT.dispose();
    this.envRT?.dispose();
    this.pm.dispose();
    this.quad.dispose();
    this.paintMat.dispose();
    this.mat.dispose();
    this.dome.geometry.dispose();
  }
}
