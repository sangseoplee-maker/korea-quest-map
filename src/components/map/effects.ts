import * as THREE from "three";

/** 건물 셰이더가 함께 쓰는 값 (밤 정도·눈 쌓임·창문 진하기) */
export const FACADE = {
  uNight: { value: 0 },
  uSnow: { value: 0 },
  uGlass: { value: new THREE.Color("#2a3644") },
  uWin: { value: 0.6 },
};

/**
 * 벽면에 층·창문 격자를 그리고, 밤에는 일부 창문에 불을 켜고, 눈이 오면 지붕을 하얗게.
 * 텍스처 없이 월드 좌표로 계산하므로 건물 수천 채도 그리기 호출 하나로 처리된다.
 */
export function patchFacade(mat: THREE.MeshStandardMaterial, windows: boolean, instanced = false) {
  const M = instanced ? "modelMatrix * instanceMatrix" : "modelMatrix";
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, FACADE);
    sh.vertexShader =
      "varying vec3 vWPos;\nvarying vec3 vWN;\n" +
      sh.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>\n  vWPos = (${M} * vec4(transformed, 1.0)).xyz;\n  vWN = normalize(mat3(${M}) * objectNormal);`,
      );
    const win = windows
      ? `if (abs(vWN.y) < 0.35 && vWPos.y > 2.6) {
          vec2 tg = normalize(vec2(-vWN.z, vWN.x));
          float u = dot(vWPos.xz, tg);
          float cu = fract(u / 3.1);
          float cv = fract(vWPos.y / 3.4);
          float w = step(0.22, cu) * step(cu, 0.78) * step(0.3, cv) * step(cv, 0.8);
          // 창이 몇 픽셀 안 되게 멀면 창 무늬·밤 불빛을 평균으로 (점처럼 찍힌 불빛이 지도를 움직일 때마다 깜빡이지 않게)
          float aaL = smoothstep(0.15, 0.55, max(fwidth(u), fwidth(vWPos.y)));
          diffuseColor.rgb = mix(diffuseColor.rgb, uGlass, mix(w, 0.28, aaL) * uWin);
          vec2 cell = vec2(floor(u / 3.1), floor(vWPos.y / 3.4)) + floor(vWPos.xz / 41.0) * 7.0;
          kLit = mix(w * step(0.7, kHash(cell)) * (0.55 + 0.45 * kHash(cell + 3.1)), 0.065, aaL);
        }`
      : "";
    sh.fragmentShader =
      "varying vec3 vWPos;\nvarying vec3 vWN;\nuniform float uNight;\nuniform float uSnow;\nuniform vec3 uGlass;\nuniform float uWin;\n" +
      "float kHash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }\n" +
      sh.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
        float kLit = 0.0;
        ${win}
        if (vWN.y > 0.6) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.94, 0.97), uSnow);`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\n  totalEmissiveRadiance += kLit * uNight * vec3(1.0, 0.76, 0.45) * 1.25;",
        );
  };
  mat.customProgramCacheKey = () => (windows ? "kqm-facade-w" : "kqm-facade") + (instanced ? "-i" : "");
}

// ───────────────────────── 나무

function pointInPoly(x: number, z: number, p: number[]) {
  let inside = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function polyArea(p: number[]) {
  let s = 0;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) s += (p[j] + p[i]) * (p[j + 1] - p[i + 1]);
  return Math.abs(s / 2);
}

export interface TreeSpot {
  x: number;
  y: number;
  z: number;
  s: number; // 크기
  pine: boolean;
}

/** 녹지 다각형과 언덕에 나무 자리 뽑기 (결정적 난수) */
export function treeSpots(
  green: number[][],
  hills: { x: number; z: number; r: number; h: number }[],
  heightAt: (x: number, z: number) => number,
  max = 7000,
): TreeSpot[] {
  let seed = 12345;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out: TreeSpot[] = [];
  const add = (x: number, z: number) => {
    out.push({ x, y: heightAt(x, z), z, s: 0.75 + rnd() * 0.6, pine: rnd() < 0.38 });
  };
  for (const p of green) {
    if (out.length >= max) break;
    const n = Math.min(500, Math.floor(polyArea(p) / 160));
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < p.length; i += 2) {
      minX = Math.min(minX, p[i]); maxX = Math.max(maxX, p[i]);
      minZ = Math.min(minZ, p[i + 1]); maxZ = Math.max(maxZ, p[i + 1]);
    }
    for (let k = 0, tries = 0; k < n && tries < n * 4; tries++) {
      const x = minX + rnd() * (maxX - minX), z = minZ + rnd() * (maxZ - minZ);
      if (pointInPoly(x, z, p)) {
        add(x, z);
        k++;
      }
    }
  }
  for (const h of hills) {
    const n = Math.min(2500, Math.floor((Math.PI * h.r * h.r) / 260));
    for (let k = 0; k < n && out.length < max + 2500; k++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * h.r * 0.92;
      add(h.x + Math.cos(a) * d, h.z + Math.sin(a) * d);
    }
  }
  return out;
}

// ───────────────────────── 비·눈 입자

export class Precipitation {
  readonly group = new THREE.Group();
  private rain: THREE.LineSegments;
  private snow: THREE.Points;
  private rainPos: Float32Array;
  private snowPos: Float32Array;
  private kind: "none" | "rain" | "snow" = "none";
  /** 비·눈이 내리는 중 */
  get falling() {
    return this.kind !== "none";
  }
  private size = 1000;
  private readonly N_RAIN = 5000;
  private readonly N_SNOW = 4000;

  constructor() {
    this.rainPos = new Float32Array(this.N_RAIN * 6);
    const rg = new THREE.BufferGeometry();
    rg.setAttribute("position", new THREE.BufferAttribute(this.rainPos, 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: "#b8c7d9", transparent: true, opacity: 0.5, fog: false }));
    this.snowPos = new Float32Array(this.N_SNOW * 3);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(this.snowPos, 3));
    this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: "#ffffff", size: 2.6, sizeAttenuation: false, transparent: true, opacity: 0.9, fog: false }));
    this.rain.frustumCulled = this.snow.frustumCulled = false;
    this.group.add(this.rain, this.snow);
    this.set("none", 1000);
  }

  set(kind: "none" | "rain" | "snow", size: number) {
    const changed = kind !== this.kind || Math.abs(size - this.size) > this.size * 0.4;
    this.kind = kind;
    this.rain.visible = kind === "rain";
    this.snow.visible = kind === "snow";
    if (!changed) return;
    this.size = size;
    const R = size, H = size * 0.7;
    for (let i = 0; i < this.N_RAIN; i++) {
      const x = (Math.random() * 2 - 1) * R, y = Math.random() * H, z = (Math.random() * 2 - 1) * R;
      this.rainPos.set([x, y, z, x + 1.2, y + 14, z + 0.6], i * 6);
    }
    for (let i = 0; i < this.N_SNOW; i++) this.snowPos.set([(Math.random() * 2 - 1) * R, Math.random() * H, (Math.random() * 2 - 1) * R], i * 3);
    this.rain.geometry.attributes.position.needsUpdate = true;
    this.snow.geometry.attributes.position.needsUpdate = true;
  }

  update(dt: number, center: THREE.Vector3) {
    if (this.kind === "none") return;
    this.group.position.set(center.x, 0, center.z);
    const H = this.size * 0.7;
    if (this.kind === "rain") {
      const p = this.rainPos, v = 520 * dt;
      for (let i = 0; i < p.length; i += 6) {
        p[i + 1] -= v;
        p[i + 4] -= v;
        if (p[i + 1] < 0) {
          p[i + 1] += H;
          p[i + 4] += H;
        }
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    } else {
      const p = this.snowPos, t = performance.now() / 1000;
      for (let i = 0; i < p.length; i += 3) {
        p[i + 1] -= 38 * dt;
        p[i] += Math.sin(t + i) * 6 * dt;
        if (p[i + 1] < 0) p[i + 1] += H;
      }
      this.snow.geometry.attributes.position.needsUpdate = true;
    }
  }

  dispose() {
    this.rain.geometry.dispose();
    this.snow.geometry.dispose();
    (this.rain.material as THREE.Material).dispose();
    (this.snow.material as THREE.Material).dispose();
  }
}

/** 세로 그라데이션 하늘 (화면 고정 배경) */
export class SkyBackground {
  readonly texture: THREE.CanvasTexture;
  private ctx: CanvasRenderingContext2D;
  private key = "";

  constructor() {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 256;
    this.ctx = c.getContext("2d")!;
    this.texture = new THREE.CanvasTexture(c);
    this.texture.colorSpace = THREE.SRGBColorSpace;
  }

  paint(top: THREE.Color, horizon: THREE.Color) {
    const key = top.getHexString() + horizon.getHexString();
    if (key === this.key) return;
    this.key = key;
    const g = this.ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, `#${top.getHexString()}`);
    g.addColorStop(0.75, `#${horizon.getHexString()}`);
    g.addColorStop(1, `#${horizon.getHexString()}`);
    this.ctx.fillStyle = g;
    this.ctx.fillRect(0, 0, 4, 256);
    this.texture.needsUpdate = true;
  }
}

// ───────────────────────── 불꽃놀이 (여의도 한강)

export class Fireworks {
  readonly points: THREE.Points;
  private pos: Float32Array;
  private col: Float32Array;
  private vel: Float32Array;
  private life: Float32Array;
  private base: Float32Array; // 원래 색
  private next = 0;
  private cursor = 0;
  private readonly N = 2400;
  private readonly PER = 160;
  private palette = ["#ff4d6d", "#ffd166", "#4cc9f0", "#b5179e", "#80ffdb", "#ffffff", "#f77f00"].map((c) => new THREE.Color(c));

  constructor(private center: THREE.Vector3, private spread = 260) {
    this.pos = new Float32Array(this.N * 3);
    this.col = new Float32Array(this.N * 3);
    this.vel = new Float32Array(this.N * 3);
    this.life = new Float32Array(this.N);
    this.base = new Float32Array(this.N * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(this.col, 3));
    this.points = new THREE.Points(
      g,
      new THREE.PointsMaterial({ size: 4.5, sizeAttenuation: false, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
    );
    this.points.frustumCulled = false;
  }

  private burst() {
    const c = this.palette[Math.floor(Math.random() * this.palette.length)];
    const c2 = this.palette[Math.floor(Math.random() * this.palette.length)];
    const ox = this.center.x + (Math.random() * 2 - 1) * this.spread;
    const oz = this.center.z + (Math.random() * 2 - 1) * this.spread * 0.4;
    const oy = 170 + Math.random() * 110;
    const speed = 45 + Math.random() * 35;
    for (let k = 0; k < this.PER; k++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.N;
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
      const sp = speed * (0.85 + Math.random() * 0.3);
      this.pos.set([ox, oy, oz], i * 3);
      this.vel.set([r * Math.cos(a) * sp, u * sp, r * Math.sin(a) * sp], i * 3);
      const cc = k % 3 === 0 ? c2 : c;
      this.base.set([cc.r, cc.g, cc.b], i * 3);
      this.life[i] = 1;
    }
  }

  /** 불꽃이 하늘에 보이는 중 (지도가 매 프레임 그려야 함) */
  get showing() {
    return this.points.visible;
  }

  update(dt: number, active: boolean) {
    this.points.visible = active || this.life.some((l) => l > 0);
    if (!this.points.visible) return;
    this.next -= dt;
    if (active && this.next <= 0) {
      this.burst();
      if (Math.random() < 0.35) this.burst();
      this.next = 0.6 + Math.random() * 0.9;
    }
    const p = this.pos, v = this.vel, L = this.life;
    for (let i = 0; i < this.N; i++) {
      if (L[i] <= 0) continue;
      L[i] -= dt / 2.4;
      v[i * 3 + 1] -= 28 * dt; // 중력
      v[i * 3] *= 0.985;
      v[i * 3 + 2] *= 0.985;
      p[i * 3] += v[i * 3] * dt;
      p[i * 3 + 1] += v[i * 3 + 1] * dt;
      p[i * 3 + 2] += v[i * 3 + 2] * dt;
      const f = Math.max(0, L[i]) ** 1.5 * (0.7 + 0.3 * Math.random()); // 반짝이며 사라짐
      this.col[i * 3] = this.base[i * 3] * f;
      this.col[i * 3 + 1] = this.base[i * 3 + 1] * f;
      this.col[i * 3 + 2] = this.base[i * 3 + 2] * f;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}
