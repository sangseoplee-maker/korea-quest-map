/** 걸어보기 물: 지도 물 다각형(바다·한강·호수) + 지도 밖으로 이어지는 바다. 물결·하늘 반사·해변에 밀려오는 거품 */
import * as THREE from "three";
import { streetMaterial } from "./lit";
import { Shore, WATER_Y } from "./shore";

export function buildWater(S: Shore, sea: boolean, tone?: [number, number, number]): THREE.Group {
  const g = new THREE.Group();
  const { t, rect } = S.texture();
  const mat = streetMaterial(
    {
      key: "water",
      uniforms: { tSh: { value: t }, uRect: { value: rect }, uSea: { value: sea ? 1 : 0 }, uTone: { value: new THREE.Vector3(...(tone ?? [0.055, 0.17, 0.17])) }, uClear: { value: tone && tone[1] > 0.22 ? 1 : 0 }, uExt: { value: new THREE.Vector2(S.hw, S.hd) } },
      vertHead: "attribute float aSea; varying float vSea;",
      vertEnd: "vSea = aSea;",
      fragHead: `
varying float vSea;
uniform sampler2D tSh; uniform vec4 uRect; uniform float uSea; uniform vec2 uExt; uniform vec3 uTone; uniform float uClear;
vec2 wv(vec2 p, float t){ // 물결 기울기: 흐르는 잔물결 네 겹
  float e = 0.35;
  vec2 a = p + vec2(t * 0.55, t * 0.22), b = p * 0.93 - vec2(t * 0.31, t * 0.5);
  return vec2(vn(a + vec2(e, 0.0)) - vn(a - vec2(e, 0.0)) + vn(b + vec2(e, 0.0)) - vn(b - vec2(e, 0.0)), vn(a + vec2(0.0, e)) - vn(a - vec2(0.0, e)) + vn(b + vec2(0.0, e)) - vn(b - vec2(0.0, e)));
}`,
      frag: `
  vec2 P = vW.xz;
  float uS = uSea * vSea;
  float px = max(length(dFdx(P)), length(dFdy(P)));
  vec2 st = (P - uRect.xy) / uRect.zw;
  float ins = step(max(abs(P.x) - uExt.x, abs(P.y) - uExt.y), 0.0);
  vec4 sh = texture2D(tSh, st);
  float d = mix(60.0, max(0.0, (sh.r * 255.0 - 128.0) / 2.1), ins), sand = sh.g * ins; // 물가에서 물 쪽으로 몇 m
  float T = uTime;
  vec2 n = wv(P * 1.7, T * 1.6) * 0.20 * (1.0 - smoothstep(0.05, 0.5, px));
  n += wv(P * 0.47 + 3.0, T * 0.9) * 0.24 * (1.0 - smoothstep(0.3, 2.4, px));
  n += wv(P * 0.11 + 7.0, T * 0.45) * (0.10 + 0.13 * uS) * (1.0 - smoothstep(1.5, 14.0, px));
  float big = fbm(P * 0.006 + T * 0.004);
  // 해변: 물가로 밀려와 부서지는 파도
  float wob = (vn(P * 0.045 + T * 0.03) - 0.5) * 9.0 + (vn(P * 0.21) - 0.5) * 2.2;
  float ph = (d + wob) / 11.0 + T * 0.115;
  float f = fract(ph), id = floor(ph);
  float near = 1.0 - smoothstep(20.0, 38.0, d + wob * 0.6);
  float swell = smoothstep(0.0, 0.16, f) * (1.0 - smoothstep(0.16, 0.62, f)) * near * sand;
  float lace = smoothstep(0.36, 0.72, fbm(P * vec2(1.3, 1.3) + vec2(id * 3.1, T * 0.12)));
  float foam = swell * mix(1.0, lace, smoothstep(0.10, 0.34, f)) * (0.5 + 0.5 * h21(vec2(id, 3.0)));
  float edge = d + sin(T * 0.72 + P.x * 0.05 + P.y * 0.04) * 1.1 + (vn(P * 0.5) - 0.5) * 1.6; // 모래 위를 오르내리는 얇은 물자락
  foam = max(foam, sand * (1.0 - smoothstep(0.15, 1.3, abs(edge - 1.3))) * (0.45 + 0.55 * lace));
  foam = max(foam, (1.0 - sand) * uS * (1.0 - smoothstep(0.2, 2.6, d + (vn(P * 0.6 + T * 0.3) - 0.5) * 3.2)) * lace * 0.8); // 갯바위·안벽에 부딪는 물거품
  float cap = uS * smoothstep(0.80, 0.90, vn(P * 0.21 + vec2(T * 0.35, T * 0.12))) * smoothstep(0.55, 0.75, big) * (1.0 - smoothstep(0.4, 3.0, px));
  vec3 deep = mix(vec3(0.030, 0.052, 0.046), vec3(0.010, 0.052, 0.080), uS);
  vec3 shal = mix(vec3(0.075, 0.095, 0.070), uTone, uS);
  vec3 c = mix(shal, deep, smoothstep(1.0, mix(14.0, mix(42.0, 62.0, uClear), uS), d)) * (0.8 + 0.4 * big);
  c = mix(c, c * vec3(0.45, 0.55, 0.6), uClear * uS * smoothstep(0.52, 0.62, fbm(P * 0.03 + 4.0)) * smoothstep(6.0, 26.0, d) * 0.7); // 맑은 물 밑 검은 여
  c = mix(c, vec3(0.30, 0.27, 0.20), sand * (1.0 - smoothstep(0.0, 6.0, d)) * 0.55);
  c = mix(c, vec3(0.80, 0.83, 0.84), clamp(foam + cap * 0.35, 0.0, 1.0) * 0.92);
  diffuseColor.rgb = c * mix(1.0, 0.5, uNight * 0.4);
  diffuseColor.a = mix(1.0, smoothstep(0.0, 1.0, d) * 0.55 + 0.45 * smoothstep(1.5, 8.0, d) + foam, sand);
  diffuseColor.a = clamp(diffuseColor.a, 0.0, 1.0);
  sRough = mix(0.07 + 0.22 * smoothstep(0.2, 6.0, px), 0.8, clamp(foam, 0.0, 1.0));
  sSpec = 0.022; sBounce = 0.3; sRefl = 1.0 - 0.7 * clamp(foam, 0.0, 1.0);
  normal = normalize((viewMatrix * vec4(normalize(vec3(n.x + swell * 0.12, 1.0, n.y)), 0.0)).xyz);`,
    },
    { transparent: true },
  );
  const add = (pos: number[], idx: number[], open = true) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const N = new Float32Array(pos.length);
    for (let i = 1; i < N.length; i += 3) N[i] = 1;
    geo.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    geo.setAttribute("aSea", new THREE.BufferAttribute(new Float32Array(pos.length / 3).fill(open ? 1 : 0), 1));
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.renderOrder = -1;
    g.add(m);
  };
  /** 비탈진 냇물: 4m 칸마다 물 높이를 따라 (물가는 땅 옆면이 가림) */
  const stream = (p: number[]) => {
    const C = 4, pos: number[] = [], idx: number[] = [], ids = new Map<string, number>();
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i + 1 < p.length; i += 2) {
      x0 = Math.min(x0, p[i]);
      x1 = Math.max(x1, p[i]);
      z0 = Math.min(z0, p[i + 1]);
      z1 = Math.max(z1, p[i + 1]);
    }
    const v = (i: number, j: number) => {
      const k = i + "," + j;
      let n = ids.get(k);
      if (n === undefined) {
        ids.set(k, (n = pos.length / 3));
        pos.push(i * C, S.level(i * C, j * C), j * C);
      }
      return n;
    };
    for (let i = Math.floor(Math.max(x0, -S.hw) / C); i * C < Math.min(x1, S.hw); i++)
      for (let j = Math.floor(Math.max(z0, -S.hd) / C); j * C < Math.min(z1, S.hd); j++) {
        if (S.d((i + 0.5) * C, (j + 0.5) * C) > C * 0.8) continue;
        const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1);
        idx.push(a, c, b, a, d, c);
      }
    if (idx.length) add(pos, idx, false);
  };
  S.polys.forEach((p, pi) => {
    const Y = S.flat[pi];
    if (Y === null) return stream(p);
    const V: THREE.Vector2[] = [];
    for (let i = 0; i + 1 < p.length; i += 2) V.push(new THREE.Vector2(p[i], p[i + 1]));
    if (V.length > 3 && V[0].distanceTo(V[V.length - 1]) < 0.01) V.pop();
    let tri: number[][];
    try {
      tri = THREE.ShapeUtils.triangulateShape(V, []);
    } catch {
      return;
    }
    const idx: number[] = [];
    for (const [a, b, c] of tri) {
      const w = (V[b].x - V[a].x) * (V[c].y - V[a].y) - (V[b].y - V[a].y) * (V[c].x - V[a].x);
      idx.push(a, w < 0 ? b : c, w < 0 ? c : b);
    }
    add(V.flatMap((v) => [v.x, Y, v.y]), idx, S.sea[pi]);
  });
  // 지도 밖으로 이어지는 물 (네모 테두리) — 땅이 있는 곳은 배경 땅(backdrop)이 덮음
  const { hw, hd } = S, F = 14000, pos: number[] = [], idx: number[] = [];
  for (const [a, b, c, d] of [[-F, -F, F, -hd], [-F, hd, F, F], [-F, -hd, -hw, hd], [hw, -hd, F, hd]]) {
    const o = pos.length / 3;
    pos.push(a, WATER_Y, b, c, WATER_Y, b, c, WATER_Y, d, a, WATER_Y, d);
    idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
  }
  add(pos, idx);
  g.userData.dispose = () => {
    t.dispose();
    mat.dispose();
  };
  return g;
}
