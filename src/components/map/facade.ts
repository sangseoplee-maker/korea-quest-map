/**
 * 실사 화풍 건물: 높이·바닥 모양으로 건물 종류를 나누고, 종류마다 벽면을 셰이더로 그림 (텍스처 없이 월드 좌표).
 *
 * 종류 (aBld.x)
 *  0 사무·상가 빌딩: 콘크리트·석재 벽 + 가로로 긴 창, 층 슬래브 줄, 1층 상가 유리·간판 띠
 *  1 유리 고층: 커튼월(멀리언 격자·층 사이 스팬드럴·하늘 반사)
 *  2 빌라(다세대): 붉은·베이지 벽돌(줄눈) + 흰 창틀 작은 창, 1층 필로티 주차장(기둥 사이 어둠)
 *  3 아파트: 흰 벽 + 층마다 발코니 난간 띠 + 미닫이 창(커튼 색), 세대 칸막이
 *  4 낮은 상가(1~2층): 1층 가게 유리·간판 띠 + 위층 창
 * 공통: 옥상 난간(파라펫)·두겁, 빗물 얼룩·아래쪽 때, 밤엔 창·가게·간판 불빛, 눈 오면 지붕 흰색.
 * aBld = (종류, 바닥 높이, 건물 높이). 멀리서는 잔무늬(벽돌·창살)를 흐리게(fwidth) 해 아른거림을 막음.
 */
import * as THREE from "three";
import { FACADE } from "./effects";

export type BuildingKind = 0 | 1 | 2 | 3 | 4;

const hash = (i: number) => {
  let x = (i + 1) * 2654435761;
  x ^= x >>> 15;
  return (x >>> 0) / 4294967295;
};

/** 건물 종류: 높이와 바닥 모양(넓이·가늘고 긴 정도)으로 */
export function buildingKind(h: number, area: number, perim: number, i: number): BuildingKind {
  const comp = perim > 0 ? (4 * Math.PI * area) / (perim * perim) : 1; // 1 = 원, 정사각형 0.79, 판상 아파트 ~0.5
  const slab = comp < 0.6 && area > 250;
  const r = hash(i * 7 + 1);
  if (h >= 45) return slab && h <= 100 ? 3 : 1;
  if (h >= 18) return slab ? 3 : r < 0.22 ? 1 : 0;
  if (h >= 8) return area < 520 ? (r < 0.68 ? 2 : 0) : r < 0.25 ? 3 : 0;
  return 4;
}

const PAL: Record<BuildingKind, string[]> = {
  0: ["#cfcac0", "#bdb8ae", "#d8d2c4", "#a9a49b", "#c7bba5", "#e0dcd3", "#b4ab9c", "#9fa3a6"],
  1: ["#5d7383", "#4f6878", "#6a7d86", "#3f5866", "#7d8f97", "#566b6f"],
  2: ["#9b5b45", "#a86d52", "#8a4d3c", "#b07c5f", "#7e4a3a", "#c4a385", "#a5806a", "#cdbba2"],
  3: ["#ece8df", "#e6e1d6", "#f1efe9", "#dcd8cf", "#e9e2d3"],
  4: ["#d9d4c8", "#c8beb0", "#e4dccd", "#b9b2a6", "#d6c6ae", "#c9cfd2", "#e8e0cc"],
};
const ROOF_GREEN = ["#6f8c6b", "#5f7f63", "#7a9473"].map((c) => new THREE.Color(c));
const ROOF_GRAY = ["#8f8b85", "#9a968f", "#7f7c77"].map((c) => new THREE.Color(c));
const PAL_C = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, v.map((c) => new THREE.Color(c))])) as unknown as Record<BuildingKind, THREE.Color[]>;

/** 벽·지붕 색 (한국 저층 옥상은 초록 방수 페인트가 많음) */
export function buildingColors(kind: BuildingKind, h: number, i: number) {
  const pal = PAL_C[kind];
  const wall = pal[Math.floor(hash(i * 3 + 5) * pal.length)];
  const green = kind !== 1 && h < 24 && hash(i * 5 + 2) < 0.62;
  const roof = green ? ROOF_GREEN[i % ROOF_GREEN.length] : ROOF_GRAY[i % ROOF_GRAY.length];
  return { wall, roof };
}

/** 지오메트리의 모든 꼭짓점에 aBld = (종류, 바닥, 높이) */
export function tagBuilding(geo: THREE.BufferGeometry, kind: number, base: number, h: number) {
  const n = geo.getAttribute("position").count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    a[i * 3] = kind;
    a[i * 3 + 1] = base;
    a[i * 3 + 2] = h;
  }
  geo.setAttribute("aBld", new THREE.BufferAttribute(a, 3));
}

const FRAG_HEAD = `
varying vec3 vWPos;
varying vec3 vWN;
varying vec3 vBld;
uniform float uNight;
uniform float uSnow;
uniform vec3 uGlass;
uniform float uWin;
float kHash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float kNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(kHash(i), kHash(i + vec2(1.0, 0.0)), f.x), mix(kHash(i + vec2(0.0, 1.0)), kHash(i + vec2(1.0)), f.x), f.y); }
vec3 kSignPal(float h){
  if (h < 0.14) return vec3(0.85, 0.16, 0.16);
  if (h < 0.28) return vec3(0.12, 0.42, 0.78);
  if (h < 0.40) return vec3(0.16, 0.6, 0.3);
  if (h < 0.52) return vec3(0.96, 0.62, 0.1);
  if (h < 0.64) return vec3(0.96, 0.96, 0.94);
  if (h < 0.74) return vec3(0.15, 0.15, 0.17);
  if (h < 0.84) return vec3(0.62, 0.22, 0.66);
  if (h < 0.93) return vec3(0.98, 0.85, 0.2);
  return vec3(0.05, 0.55, 0.6);
}
`;

const FRAG_COLOR = `
#include <color_fragment>
float kLit = 0.0;
float kGlass = 0.0;
vec3 kSign = vec3(0.0);
{
  vec3 col = diffuseColor.rgb;
  float yb = vWPos.y - vBld.y;
  float top = vBld.z;
  int kind = int(vBld.x + 0.5);
  float bid = kHash(vec2(vBld.y * 3.7, vBld.z * 1.3));
  if (abs(vWN.y) < 0.35) {
    vec2 tg = normalize(vec2(-vWN.z, vWN.x));
    float u = dot(vWPos.xz, tg);
    float px = max(fwidth(u), fwidth(yb)); // 화면 한 픽셀이 덮는 벽 크기(m)
    float aa = smoothstep(0.012, 0.05, px); // 10cm 안팎 잔무늬(창틀·창살)는 멀면 흐리게
    float aaW = smoothstep(0.12, 0.45, px); // 창 자체(1~3m)도 아주 멀면 평균색으로
    float fh = kind == 3 ? 2.8 : (kind == 1 ? 3.8 : 3.3);
    float bw = kind == 1 ? 1.5 : (kind == 3 ? 2.7 : (kind == 2 ? 2.4 : 3.2));
    float cu = fract(u / bw);
    float cv = fract(yb / fh);
    vec2 cell = vec2(floor(u / bw), floor(yb / fh)) + floor(vWPos.xz / 41.0) * 7.0 + bid * 13.0;
    // 빗물 얼룩·때 (아래쪽이 더 어둡고, 세로 줄무늬)
    float n1 = kNoise(vec2(u * 0.45, yb * 0.035 + bid * 9.0));
    float n2 = kNoise(vec2(u * 2.3, yb * 0.12));
    col *= 0.9 + 0.12 * n1 - 0.05 * n2 * (1.0 - aa) * (1.0 - aa);
    col *= mix(0.8, 1.0, smoothstep(0.0, 3.5, yb));
    bool parapet = yb > top - 0.9 && top > 6.0;
    float sb0 = min(2.85, top - 1.05); // 간판 띠 아래 끝 (단층 가게는 지붕 바로 아래)
    bool groundF = (kind == 2 ? (yb < 3.6 && top > 7.0) : yb < sb0 + 0.75);
    vec3 frameC = vec3(0.2, 0.21, 0.22);
    float w = 0.0;
    if (parapet) {
      if (yb > top - 0.16) col = mix(col, vec3(0.82, 0.81, 0.78), 0.65); // 두겁
      else if (yb < top - 0.8) col *= 0.82; // 난간 아래 그늘 줄
    } else if (groundF && kind != 1 && kind != 3) {
      if (kind == 2) {
        // 빌라 1층 필로티 주차장: 기둥 사이로 어두운 안쪽, 위 보
        float colm = step(cu, 0.13) + step(0.95, cu);
        col = mix(col * 0.22, col * 0.9, clamp(colm, 0.0, 1.0));
        if (yb > 2.9) col = vec3(0.78, 0.77, 0.74) * (0.9 + 0.1 * n1);
      } else {
        // 가게: 유리문·진열창 + 간판 띠
        if (yb > sb0 && yb < sb0 + 0.7) {
          float sh = kHash(floor(vec2(u / (bw * 2.0), 3.0)) + bid * 5.0);
          vec3 sc = kSignPal(sh);
          float letters = (1.0 - aa) * step(0.5, kNoise(vec2(u * 3.2, yb * 6.0))) * step(0.12, fract(u / (bw * 2.0))) * step(fract(u / (bw * 2.0)), 0.88) * step(sb0 + 0.17, yb) * step(yb, sb0 + 0.55);
          vec3 lc = dot(sc, vec3(0.33)) > 0.6 ? vec3(0.1) : vec3(0.97);
          col = mix(sc, lc, letters * (1.0 - aa) * 0.85);
          kSign = col;
        } else if (yb < sb0) {
          float pane = step(0.035, cu) * step(cu, 0.965) * step(0.18, yb) * step(yb, sb0 - 0.15);
          float door = step(abs(cu - 0.5), 0.012);
          vec3 inside = mix(vec3(0.16, 0.2, 0.24), vec3(0.72, 0.6, 0.45), 0.25 + 0.35 * kHash(cell + 4.0));
          inside = mix(inside, vec3(0.7, 0.78, 0.85), 0.22 * smoothstep(0.4, sb0, yb)); // 유리 반사
          col = mix(frameC, inside, pane * (1.0 - door * (1.0 - aa)));
          kGlass = pane * 0.8;
          kLit = pane * (0.55 + 0.45 * kHash(cell + 1.3));
        } else col *= 0.85;
      }
    } else if (kind == 1) {
      // 커튼월: 멀리언 격자 + 층 사이 불투명 스팬드럴 + 하늘 반사
      float panel = step(0.035, cu) * step(cu, 0.965) * step(0.05, cv) * step(cv, 0.975);
      panel = mix(panel, 1.0, aa * 0.85);
      float spandrel = step(cv, 0.16) * (1.0 - aa * 0.6);
      vec3 sky = mix(vec3(0.58, 0.68, 0.8), vec3(0.86, 0.9, 0.95), smoothstep(10.0, 140.0, vWPos.y));
      vec3 gl = mix(col * 0.6, sky, 0.3 + 0.28 * kHash(cell) + 0.12 * n1);
      col = mix(vec3(0.3, 0.32, 0.34), mix(gl, col * 0.45, spandrel), panel);
      w = panel * (1.0 - spandrel);
      kGlass = w;
    } else if (kind == 3) {
      // 아파트: 발코니 난간 띠 + 미닫이 창 + 세대 칸막이
      float wall = step(cu, 0.055) + step(0.945, cu);
      if (wall > 0.5) {
      } else if (cv < 0.3) {
        float bars = step(0.45, fract(u / 0.13));
        col = mix(vec3(0.92, 0.92, 0.9), vec3(0.8, 0.81, 0.8), bars * (1.0 - aa) * 0.6);
        if (cv < 0.05) col *= 0.72;
      } else {
        float fr = step(0.09, cu) * step(cu, 0.91) * step(0.36, cv) * step(cv, 0.95);
        float mid = step(abs(cu - 0.5), 0.01) * (1.0 - aa);
        vec3 cur = mix(vec3(0.86, 0.82, 0.72), vec3(0.62, 0.68, 0.74), kHash(cell + 5.0));
        vec3 gl = mix(uGlass * 1.4, cur, 0.45 * step(0.45, kHash(cell + 2.0)));
        gl *= 0.72 + 0.28 * smoothstep(0.95, 0.8, cv);
        col = mix(col * 0.68, gl, fr);
        col = mix(col, vec3(0.85), mid * fr);
        w = fr;
        kGlass = fr * 0.6;
      }
    } else {
      // 콘크리트(0)·벽돌 빌라(2)·저층 상가 위층(4): 뚫린 창 + 창틀 + 창턱
      if (kind == 2) {
        float cy = vWPos.y / 0.075;
        float course = floor(cy);
        float off = mod(course, 2.0) * 0.5;
        float bx = fract(u / 0.23 + off);
        float mortar = max(step(fract(cy), 0.16), step(bx, 0.07));
        float bh = kHash(vec2(floor(u / 0.23 + off), course));
        vec3 bc = col * (0.84 + 0.3 * bh);
        bc = mix(bc, vec3(0.74, 0.71, 0.66), mortar * 0.7);
        float farB = smoothstep(0.008, 0.025, px);
        col = mix(bc, col * (0.95 + 0.06 * bh), farB);
      } else if (cv < 0.06) col *= 0.9; // 층 슬래브 줄
      float ww = kind == 0 ? 0.07 : 0.27;
      float wl = kind == 0 ? 0.27 : 0.33, wt = kind == 0 ? 0.88 : 0.82;
      float inside = step(ww, cu) * step(cu, 1.0 - ww) * step(wl, cv) * step(cv, wt);
      float core = step(ww + 0.03, cu) * step(cu, 1.0 - ww - 0.03) * step(wl + 0.04, cv) * step(cv, wt - 0.04);
      float frameB = inside * (1.0 - core);
      float mull = inside * step(abs(cu - 0.5), 0.012);
      vec3 gl = uGlass * (0.85 + 0.35 * kHash(cell));
      gl = mix(gl, vec3(0.68, 0.74, 0.8), 0.2 * smoothstep(wl, wt, cv)); // 위쪽 하늘 반사
      gl *= 0.68 + 0.32 * smoothstep(wt, wt - 0.14, cv); // 위 인방 그늘
      float blind = step(0.72, kHash(cell + 8.0)) * step(cv, wt - 0.04) * step(mix(wl, wt, 0.45), cv);
      gl = mix(gl, vec3(0.86, 0.85, 0.8), blind * 0.8); // 반쯤 내린 블라인드
      vec3 fc = kind == 2 ? vec3(0.93, 0.93, 0.91) : (kind == 4 ? vec3(0.55) : frameC);
      float sill = step(wl - 0.06, cv) * step(cv, wl) * step(ww - 0.03, cu) * step(cu, 1.0 - ww + 0.03);
      col = mix(col, col * 1.15 + 0.06, sill * (1.0 - aa));
      col = mix(col, gl, inside * clamp(uWin * 1.5, 0.0, 1.0));
      col = mix(col, fc, max(frameB, mull) * (1.0 - aa));
      w = inside;
      kGlass = core * 0.7;
    }
    if (w > 0.0) kLit = max(kLit, w * step(0.68, kHash(cell)) * (0.55 + 0.45 * kHash(cell + 3.1)));
    // 아주 멀면 창 무늬 대신 벽·유리 평균색 (아른거림 막기)
    vec3 avg = kind == 1 ? diffuseColor.rgb * 0.75 + vec3(0.12, 0.15, 0.18) : mix(diffuseColor.rgb, uGlass, kind == 3 ? 0.35 : 0.25);
    col = mix(col, avg * (0.9 + 0.12 * n1), aaW * (parapet ? 0.0 : 1.0));
    // 밤 불빛도 창이 몇 픽셀 안 되면 평균 밝기로: 켜진 창 하나가 점 하나로 찍히면 지도를 조금만 움직여도
    // 어느 픽셀에 걸리느냐가 바뀌어 벽 전체가 반짝반짝 깜빡임 (밝은 점이라 밤 빛 번짐까지 따라 깜빡임)
    //   → 창 4×4칸을 한 묶음으로 '불 켜진 묶음(창 60%)·꺼진 묶음(15%)'을 정하고, 창 한 칸이 화면에서 12픽셀보다 작아지면
    //     창 하나하나 대신 묶음의 평균 밝기로 그림 (밉맵처럼 가까울 때와 평균이 같아 바뀌는 티가 안 남).
    //     묶음은 창보다 4배 커서 움직여도 깜빡이지 않고, 멀리서도 '불 켜진 도시' 느낌이 남음. 묶음도 작아지면 전체 평균
    if (groundF && kind == 2) {
      // 빌라 1층 필로티 주차장: 불빛 없음
    } else if (groundF && kind != 1 && kind != 3) {
      // 1층 가게 줄: 유리창·간판이 작아지면 평균 밝기로 (가게 줄 전체가 은은하게)
      float aaS = smoothstep(0.16, 0.56, px);
      kLit = mix(kLit, 0.5, aaS);
      kSign *= 1.0 - aaS;
    } else if (!parapet) {
      float wf = kind == 1 ? 0.85 : (kind == 3 ? 0.48 : (kind == 0 ? 0.52 : 0.23)); // 창이 벽에서 차지하는 넓이
      vec2 blk = floor(vec2(floor(u / bw), floor(yb / fh)) / 4.0) + floor(vWPos.xz / 41.0) * 7.0 + bid * 13.0;
      float tB = kHash(blk + 51.7) < 0.35 ? 0.6 : 0.15; // 묶음 안에서 켜진 창 비율 (전체 평균 약 32%)
      // 창 한 칸(창+벽)이 화면에서 몇 픽셀인지: lr 0 = 12픽셀, 1 = 6픽셀, 2 = 3픽셀 (창 자체는 칸보다 작음)
      float lr = log2(px * 12.0 / min(bw, fh));
      kLit = w * step(kHash(cell), tB) * (0.55 + 0.45 * kHash(cell + 3.1));
      // 평균은 조금 낮게(0.5~0.55배): 같은 밝기라도 고르게 퍼지면 점일 때보다 환해 보여 낮처럼 보이지 않게
      kLit = mix(kLit, tB * wf * 0.55, smoothstep(0.0, 1.0, lr));
      // 묶음도 6픽셀보다 작아지면 전체 평균. 다만 완전히 고르면 밋밋하니 창 5칸×3층 크기로 부드럽게 밝고 어두운 얼룩
      // (부드러운 잡음이라 점처럼 찍히지 않아 움직여도 깜빡이지 않음)
      float gv = 0.45 + 1.1 * kNoise(vec2(u / (bw * 5.0), yb / (fh * 3.0)) + bid * 17.0);
      kLit = mix(kLit, 0.32 * wf * 0.5 * gv, smoothstep(2.0, 3.0, lr));
    }
  } else if (vWN.y > 0.6) {
    // 지붕: 방수 페인트 얼룩·판 이음 (멀면 이음 줄 없앰)
    float rp = fwidth(vWPos.x) + fwidth(vWPos.z);
    col *= 0.9 + 0.14 * kNoise(vWPos.xz * 0.35) - 0.06 * step(0.94, fract(vWPos.x / 4.0)) * (1.0 - smoothstep(0.03, 0.1, rp));
  }
  diffuseColor.rgb = col;
  if (vWN.y > 0.6) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.94, 0.97), uSnow);
}
`;

/** 실사 화풍 건물 재질 (병합된 메시용). u: 디오라마 창처럼 지도와 따로 낮·밤을 쓸 때 */
export function realFacadeMaterial(u: typeof FACADE = FACADE) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.02 }); // 면마다 법선이 있어 flatShading 없이 (멀리서 유리 반짝임 잡음 방지)
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader =
      "attribute vec3 aBld;\nvarying vec3 vWPos;\nvarying vec3 vWN;\nvarying vec3 vBld;\n" +
      sh.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n  vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n  vWN = normalize(mat3(modelMatrix) * objectNormal + vec3(0.0, 1e-9, 0.0));\n  vBld = aBld;",
      );
    sh.fragmentShader = (FRAG_HEAD + sh.fragmentShader)
      .replace("#include <color_fragment>", FRAG_COLOR)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.18, kGlass);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n  metalnessFactor = mix(metalnessFactor, 0.4, kGlass);")
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\n  totalEmissiveRadiance += kLit * uNight * vec3(1.0, 0.76, 0.45) * 1.25 + kSign * uNight * 1.1;",
      );
  };
  mat.customProgramCacheKey = () => "kqm-facade-real";
  return mat;
}

/** 옥상 위 계단실·물탱크·실외기 (인스턴싱) */
export class RoofProps {
  private items: { kind: "stair" | "tank" | "ac"; x: number; y: number; z: number; a: number; c: THREE.Color }[] = [];
  add(kind: BuildingKind, i: number, x: number, z: number, top: number, a: number, wall: THREE.Color, inside: (x: number, z: number) => boolean, area: number) {
    if (kind === 1 || area < 70) return;
    const r = (k: number) => hash(i * 31 + k);
    const ca = Math.cos(a), sa = Math.sin(a);
    const at = (dx: number, dz: number): [number, number] | null => {
      const px = x + dx * ca - dz * sa, pz = z + dx * sa + dz * ca;
      return inside(px, pz) ? [px, pz] : null;
    };
    const s = Math.min(6, Math.sqrt(area) * 0.22);
    const p0 = at((r(1) - 0.5) * s, (r(2) - 0.5) * s);
    if (p0 && r(3) < 0.85) this.items.push({ kind: "stair", x: p0[0], y: top, z: p0[1], a, c: wall });
    if (kind === 2 || kind === 4 || (kind === 0 && r(4) < 0.4)) {
      const p1 = at(s * 0.9, -s * 0.6);
      if (p1 && r(5) < 0.7) this.items.push({ kind: "tank", x: p1[0], y: top, z: p1[1], a, c: new THREE.Color(r(6) < 0.5 ? "#3d70b0" : r(6) < 0.8 ? "#c8cdd2" : "#e9e4d4") });
    }
    if (kind === 0 || kind === 4 || kind === 3) {
      const n = 1 + Math.floor(r(7) * 3);
      for (let k = 0; k < n; k++) {
        const p = at(-s * 0.8 + k * 1.3, s * 0.7);
        if (p) this.items.push({ kind: "ac", x: p[0], y: top, z: p[1], a, c: new THREE.Color("#d9d9d5") });
      }
    }
  }
  build(): THREE.Object3D[] {
    const out: THREE.Object3D[] = [];
    const geo = {
      stair: new THREE.BoxGeometry(2.8, 2.9, 3.4).translate(0, 1.45, 0),
      tank: new THREE.CylinderGeometry(0.95, 0.95, 1.6, 12).translate(0, 0.8 + 0.3, 0),
      ac: new THREE.BoxGeometry(0.9, 0.75, 0.5).translate(0, 0.38, 0),
    };
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    for (const kind of ["stair", "tank", "ac"] as const) {
      const list = this.items.filter((t) => t.kind === kind);
      if (!list.length) continue;
      const mat = new THREE.MeshStandardMaterial({ roughness: kind === "tank" ? 0.4 : 0.85, metalness: kind === "tank" ? 0.3 : 0.05, flatShading: true });
      const im = new THREE.InstancedMesh(geo[kind], mat, list.length);
      list.forEach((t, i) => {
        q.setFromAxisAngle(up, -t.a);
        m.compose(v.set(t.x, t.y, t.z), q, one);
        im.setMatrixAt(i, m);
        im.setColorAt(i, t.c);
      });
      im.castShadow = true;
      im.receiveShadow = true;
      out.push(im);
    }
    return out;
  }
}
