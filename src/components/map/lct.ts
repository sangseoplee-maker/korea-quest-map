/**
 * 부산 엘시티(LCT) 실물 크기 모형 (단위 m, 원점 = 랜드마크타워 가운데, 북쪽 = -z)
 *
 * 바닥 윤곽·높이는 OSM 건물 조각(way 780727742 랜드마크타워 411.6m·101층, 789212890 A동 339.1m, 842313393 B동 331m, 842313394 저층부).
 * 모양은 한국관광공사 사진 대조: 세 갈래(Y자) 평면에 바깥쪽으로 휘어 들어간 푸른 유리 면, 랜드마크타워 북서쪽 날개는 약 298m에서 한 단 낮고,
 *  세 동 모두 꼭대기는 옅은 민트빛 유리 왕관(날개 끝이 솟고 골짜기가 낮음), 날개 끝은 흰 세로 핀과 짙은 발코니 칸,
 *  랜드마크타워 밑동 35~88m는 밝은 가로 루버, 저층부는 흰 층 띠와 유리가 겹친 곡선 테라스.
 * 부산엑스더스카이 전망대는 98~100층(약 384~404m).
 */
import * as THREE from "three";
import { canvasTex, nightSky, skyTex } from "./glbModel";

type P = [number, number];
/** 랜드마크타워 가운데의 위도·경도 */
export const LCT_AT: [number, number] = [35.159903, 129.169736];
export const LCT_H = 411.6;

const LM: P[] = [
  [-24.2, -33.6],
  [-25.5, -32.9],
  [-20.1, -24.6],
  [-17.6, -18.2],
  [-16.9, -11.9],
  [-17.2, -4.4],
  [-18.6, 1.4],
  [-20.5, 6.5],
  [-23.1, 11.4],
  [-29.9, 20.6],
  [-28.7, 21.7],
  [-29.6, 22.7],
  [-20.8, 30.8],
  [-19.7, 29.8],
  [-18.6, 30.9],
  [-16.4, 28.7],
  [-12.8, 30.4],
  [-13.1, 33.7],
  [-11.9, 33.8],
  [-11.9, 35.0],
  [-7.2, 35.3],
  [2.5, 35.9],
  [2.6, 34.1],
  [4.1, 34.3],
  [4.6, 22.9],
  [5.9, 17.1],
  [8.6, 11.4],
  [12.7, 5.3],
  [17.2, 1.1],
  [23.3, -2.1],
  [29.6, -4.5],
  [38.0, -6.3],
  [37.6, -7.6],
  [39.1, -8.0],
  [34.6, -24.6],
  [33.0, -24.1],
  [32.5, -25.5],
  [23.5, -23.4],
  [23.2, -25.9],
  [12.8, -22.5],
  [7.4, -16.3],
  [3.1, -17.7],
  [2.1, -25.8],
  [-1.4, -34.2],
  [-3.1, -33.2],
  [-9.2, -42.4],
  [-10.9, -41.6],
  [-11.7, -42.7],
  [-25.1, -34.9],
];
const TA: P[] = [
  [-127.2, -151.6],
  [-125.6, -151.7],
  [-126.5, -165.7],
  [-128.5, -165.6],
  [-128.6, -167.1],
  [-150.7, -166.0],
  [-159.2, -170.9],
  [-169.9, -189.7],
  [-171.0, -189.1],
  [-171.6, -190.1],
  [-184.0, -183.2],
  [-183.4, -182.1],
  [-184.4, -181.5],
  [-172.7, -161.0],
  [-187.1, -135.2],
  [-178.3, -130.4],
  [-177.2, -132.1],
  [-173.6, -130.0],
  [-174.4, -128.2],
  [-165.5, -123.3],
  [-165.1, -124.2],
  [-151.1, -149.1],
  [-127.1, -150.0],
];
const TB: P[] = [
  [-42.9, -94.5],
  [-41.3, -94.6],
  [-42.2, -108.6],
  [-44.2, -108.6],
  [-44.3, -110.0],
  [-45.6, -110.0],
  [-66.6, -109.1],
  [-74.9, -113.8],
  [-85.6, -132.6],
  [-86.7, -132.0],
  [-87.1, -133.2],
  [-99.7, -126.2],
  [-99.1, -124.9],
  [-100.1, -124.5],
  [-88.4, -103.9],
  [-102.8, -78.2],
  [-94.0, -73.4],
  [-92.9, -75.0],
  [-89.3, -73.0],
  [-90.1, -71.2],
  [-81.2, -66.3],
  [-66.8, -92.0],
  [-59.8, -92.3],
  [-42.8, -93.0],
];
const POD: P[] = [
  [-169.9, -189.7],
  [-162.5, -194.4],
  [-159.7, -195.1],
  [-116.9, -171.8],
  [-113.5, -167.3],
  [-112.9, -161.5],
  [-111.1, -155.6],
  [-107.6, -150.1],
  [-102.2, -144.8],
  [-96.7, -141.0],
  [-89.5, -138.7],
  [-76.3, -132.7],
  [-47.5, -116.1],
  [-47.1, -114.3],
  [-45.6, -113.7],
  [-45.6, -110.0],
  [-66.6, -109.1],
  [-74.9, -113.8],
  [-85.6, -132.6],
  [-86.7, -132.0],
  [-87.1, -133.2],
  [-99.7, -126.2],
  [-99.1, -124.9],
  [-100.1, -124.5],
  [-88.4, -103.9],
  [-102.8, -78.2],
  [-94.0, -73.4],
  [-92.9, -75.0],
  [-89.3, -73.0],
  [-90.1, -71.2],
  [-81.2, -66.3],
  [-66.8, -92.0],
  [-59.8, -92.3],
  [-64.1, -77.3],
  [-64.0, -75.1],
  [-62.6, -73.1],
  [-53.9, -63.2],
  [-42.2, -49.0],
  [-31.8, -31.0],
  [-25.1, -34.9],
  [-24.2, -33.6],
  [-25.5, -32.9],
  [-20.1, -24.6],
  [-17.6, -18.2],
  [-16.9, -11.9],
  [-17.2, -4.4],
  [-18.6, 1.4],
  [-20.5, 6.5],
  [-23.1, 11.4],
  [-29.9, 20.6],
  [-28.7, 21.7],
  [-29.6, 22.7],
  [-20.8, 30.8],
  [-19.7, 29.8],
  [-18.6, 30.9],
  [-16.4, 28.7],
  [-12.8, 30.4],
  [-13.1, 33.7],
  [-11.9, 33.8],
  [-11.9, 35.0],
  [2.5, 35.9],
  [2.6, 34.1],
  [4.1, 34.3],
  [4.6, 22.9],
  [5.9, 17.1],
  [8.6, 11.4],
  [12.7, 5.3],
  [17.2, 1.1],
  [23.3, -2.1],
  [29.6, -4.5],
  [38.0, -6.3],
  [37.6, -7.6],
  [39.1, -8.0],
  [48.6, -7.6],
  [53.8, 0.8],
  [29.6, 44.8],
  [11.7, 45.2],
  [7.9, 45.3],
  [5.2, 38.6],
  [-13.7, 36.8],
  [-23.2, 33.6],
  [-36.2, 28.5],
  [-46.5, 24.4],
  [-62.5, 18.7],
  [-72.3, 16.2],
  [-93.8, 13.3],
  [-111.9, 12.7],
  [-125.5, 8.0],
  [-136.8, 1.2],
  [-144.0, -8.8],
  [-148.0, -19.4],
  [-150.0, -31.1],
  [-149.6, -41.2],
  [-145.5, -57.1],
  [-144.6, -69.6],
  [-147.6, -69.3],
  [-149.3, -79.6],
  [-156.9, -92.8],
  [-158.9, -96.5],
  [-162.4, -103.4],
  [-163.8, -110.1],
  [-164.0, -116.4],
  [-163.1, -122.7],
  [-165.1, -124.2],
  [-151.1, -149.1],
  [-127.1, -150.0],
  [-127.2, -151.6],
  [-125.6, -151.7],
  [-126.5, -165.7],
  [-128.5, -165.6],
  [-128.6, -167.1],
  [-150.7, -166.0],
  [-159.2, -170.9],
];

/** 바깥에서 볼 때 왼쪽→오른쪽으로 도는 방향(벽 바깥 면이 앞)으로 맞춤 */
function ccw(p: P[]) {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x0, z0] = p[i],
      [x1, z1] = p[(i + 1) % p.length];
    a += x0 * z1 - x1 * z0;
  }
  return a > 0 ? p.slice().reverse() : p;
}
/** 반평면 n·(p-o) >= 0 쪽만 남김 */
function clip(p: P[], o: P, n: P): P[] {
  const out: P[] = [],
    d = (q: P) => (q[0] - o[0]) * n[0] + (q[1] - o[1]) * n[1];
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length],
      da = d(a),
      db = d(b);
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}
/** 둘레를 d만큼 바깥으로 (모서리는 두 면 법선의 평균) */
function grow(p: P[], d: number): P[] {
  const q = ccw(p),
    n = q.length;
  return q.map((c, i) => {
    const a = q[(i + n - 1) % n],
      b = q[(i + 1) % n];
    const e = (u: P, v: P): P => {
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
      return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; // ccw()는 z 아래 좌표에서 시계 → 바깥 법선
    };
    const m = e(a, c),
      k = e(c, b),
      s: P = [m[0] + k[0], m[1] + k[1]],
      l = Math.max(0.6, Math.hypot(...s));
    return [c[0] + (s[0] / l) * d, c[1] + (s[1] / l) * d];
  });
}

/** 벽: 둘레를 따라 u(m/su), 높이 v(m/sv). top은 자리마다 다를 수 있음. pick으로 면을 골라 냄 */
function wall(
  p0: P[],
  y0: number,
  top: (x: number, z: number) => number,
  su: number,
  sv: number,
  pick?: (x: number, z: number, nx: number, nz: number) => boolean,
  step = 5,
) {
  const p = ccw(p0),
    pos: number[] = [],
    uv: number[] = [],
    nor: number[] = [];
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.02) continue;
    const nx = -(b[1] - a[1]) / L,
      nz = (b[0] - a[0]) / L,
      k = Math.max(1, Math.ceil(L / step));
    for (let j = 0; j < k; j++) {
      const t0 = j / k,
        t1 = (j + 1) / k;
      const x0 = a[0] + (b[0] - a[0]) * t0,
        z0 = a[1] + (b[1] - a[1]) * t0,
        x1 = a[0] + (b[0] - a[0]) * t1,
        z1 = a[1] + (b[1] - a[1]) * t1;
      if (pick && !pick((x0 + x1) / 2, (z0 + z1) / 2, nx, nz)) continue;
      const h0 = top(x0, z0),
        h1 = top(x1, z1),
        u0 = (s + L * t0) / su,
        u1 = (s + L * t1) / su;
      pos.push(
        x0,
        y0,
        z0,
        x1,
        y0,
        z1,
        x1,
        h1,
        z1,
        x0,
        y0,
        z0,
        x1,
        h1,
        z1,
        x0,
        h0,
        z0,
      );
      uv.push(
        u0,
        y0 / sv,
        u1,
        y0 / sv,
        u1,
        h1 / sv,
        u0,
        y0 / sv,
        u1,
        h1 / sv,
        u0,
        h0 / sv,
      );
      for (let q = 0; q < 6; q++) nor.push(nx, 0, nz);
    }
    s += L;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
/** 평평한 뚜껑 */
function cap(p: P[], y: number, s = 1) {
  const sh = new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ShapeGeometry(sh);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * s, uv.getY(i) * s);
  return g;
}

// ───────── 무늬 (한 장 = 가로 24m·16칸 × 16개 층)
const FL = 16,
  CO = 16;
let T: Record<
  "glass" | "lit" | "balc" | "crown" | "louver" | "deck",
  THREE.CanvasTexture
> | null = null;
function tex() {
  if (T) return T;
  let s = 77;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const W = 1024,
    c = W / CO,
    f = W / FL;
  const glass = canvasTex(W, W, (x) => {
    for (let j = 0; j < FL; j++)
      for (let i = 0; i < CO; i++) {
        // 사진: 짙은 청색 바탕에 밝은 청록 창이 모자이크처럼 섞임
        const q = r(),
          k = 0.82 + r() * 0.3;
        const [R, G, B] =
          q < 0.16
            ? [172, 212, 218]
            : q < 0.46
              ? [124, 176, 198]
              : q < 0.84
                ? [88, 142, 176]
                : [66, 112, 148];
        const g = x.createLinearGradient(0, j * f, 0, (j + 1) * f);
        g.addColorStop(
          0,
          `rgb(${R * k * 1.08},${G * k * 1.08},${B * k * 1.08})`,
        );
        g.addColorStop(
          1,
          `rgb(${R * k * 0.78},${G * k * 0.78},${B * k * 0.8})`,
        );
        x.fillStyle = g;
        x.fillRect(i * c, j * f, c, f);
      }
    x.fillStyle = "rgba(196,216,224,0.75)"; // 층 띠
    for (let j = 0; j < FL; j++) x.fillRect(0, j * f, W, f * 0.17);
    x.fillStyle = "rgba(206,222,228,0.55)";
    for (let i = 0; i < CO; i++) x.fillRect(i * c, 0, i % 4 ? 2 : 5, W);
  });
  const lit = canvasTex(W, W, (x) => {
    x.fillStyle = "#1d3148"; // 불 꺼진 창도 도시 불빛이 비친 푸른 유리로
    x.fillRect(0, 0, W, W);
    x.fillStyle = "#4a6078"; // 층 띠
    for (let j = 0; j < FL; j++) x.fillRect(0, j * f, W, f * 0.17);
    for (let j = 0; j < FL; j++)
      for (let i = 0; i < CO; i++)
        if (r() < 0.36) {
          x.fillStyle = r() < 0.75 ? "#ffd9a0" : "#eaf2ff";
          x.globalAlpha = 0.35 + r() * 0.65;
          x.fillRect(i * c + 5, j * f + f * 0.22, c - 8, f * 0.68);
          x.globalAlpha = 1;
        }
  });
  // 날개 끝: 흰 층 슬래브 사이 짙은 발코니
  const balc = canvasTex(512, 1024, (x) => {
    x.fillStyle = "#b9c8ce";
    x.fillRect(0, 0, 512, 1024);
    for (let j = 0; j < FL; j++)
      for (let i = 0; i < 4; i++) {
        x.fillStyle = r() < 0.65 ? "#3b5468" : "#6c8ea4";
        x.fillRect(i * 128 + 9, j * 64 + 13, 110, 44);
        x.fillStyle = "rgba(190,215,225,0.55)"; // 유리 난간
        x.fillRect(i * 128 + 9, j * 64 + 39, 110, 18);
      }
  });
  const crown = canvasTex(512, 512, (x) => {
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const k = 0.94 + r() * 0.12;
        x.fillStyle = `rgb(${178 * k},${220 * k},${214 * k})`;
        x.fillRect(i * 64, j * 64, 64, 64);
      }
    x.fillStyle = "#e9f5f3";
    for (let i = 0; i < 8; i++) {
      x.fillRect(i * 64, 0, 4, 512);
      x.fillRect(0, i * 64, 512, 5);
    }
  });
  const louver = canvasTex(256, 512, (x) => {
    x.fillStyle = "#6f8b98";
    x.fillRect(0, 0, 256, 512);
    for (let j = 0; j < 32; j++) {
      x.fillStyle = j % 4 ? "#c4d2d6" : "#eef3f3";
      x.fillRect(0, j * 16, 256, j % 4 ? 6 : 9);
    }
    x.fillStyle = "rgba(240,246,246,0.7)";
    for (let i = 0; i < 4; i++) x.fillRect(i * 64, 0, 4, 512);
  });
  const deck = canvasTex(512, 512, (x) => {
    x.fillStyle = "#c9c2b4";
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      const v = 150 + r() * 80;
      x.fillStyle = `rgba(${v},${v * 0.97},${v * 0.9},0.35)`;
      x.fillRect(r() * 512, r() * 512, 14, 6);
    }
    x.strokeStyle = "rgba(120,112,100,0.35)";
    for (let i = 0; i <= 512; i += 32) {
      x.strokeRect(i, -1, 0.1, 514);
      x.strokeRect(-1, i, 514, 0.1);
    }
  });
  return (T = { glass, lit, balc, crown, louver, deck });
}

let sky: [THREE.CanvasTexture, THREE.CanvasTexture] | null = null;

export function buildLct(night: boolean): THREE.Group {
  const t = tex(),
    g = new THREE.Group();
  g.name = "lct";
  sky ??= [
    skyTex("#5f93cf", "#e6eef3", "#6d7a80"),
    nightSky(),
  ];
  const envMap = sky[night ? 1 : 0];
  const S = (o: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial(o);
  const M = {
    glass: S({
      map: t.glass,
      envMap,
      metalness: 0.34,
      roughness: 0.18,
      ...(night
        ? {
            emissive: new THREE.Color("#ffffff"),
            emissiveMap: t.lit,
            emissiveIntensity: 0.9,
          }
        : {}),
    }),
    balc: S({
      map: t.balc,
      envMap,
      metalness: 0.15,
      roughness: 0.45,
      ...(night ? { emissive: new THREE.Color("#ffe2b8"), emissiveMap: t.balc, emissiveIntensity: 0.22 } : {}),
    }),
    crown: S({
      map: t.crown,
      envMap,
      metalness: 0.3,
      roughness: 0.18,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.86,
      ...(night
        ? { emissive: new THREE.Color("#9fe6dc"), emissiveIntensity: 0.28 }
        : {}),
    }),
    louver: S({ map: t.louver, envMap, metalness: 0.25, roughness: 0.35 }),
    white: S({ color: "#eef2f2", roughness: 0.55 }),
    deckGlass: S({
      map: t.glass,
      color: "#b9c9cc",
      envMap,
      metalness: 0.35,
      roughness: 0.2,
      ...(night
        ? {
            emissive: new THREE.Color("#ffdca8"),
            emissiveMap: t.lit,
            emissiveIntensity: 0.95,
          }
        : {}),
    }),
    deck: S({ map: t.deck, roughness: 0.9 }),
    roof: S({ color: "#7d8a90", roughness: 0.85 }),
    dark: S({ color: "#39444c", roughness: 0.7 }),
    pool: S({ color: "#58c3d6", roughness: 0.1, envMap, metalness: 0.1 }),
    green: S({ color: "#5f8a4a", roughness: 1 }),
  };
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, cast = true) => {
    const q = new THREE.Mesh(geo, m);
    q.castShadow = cast;
    q.receiveShadow = true;
    q.userData.lmPart = true;
    g.add(q);
    return q;
  };

  /** 타워 한 동. c: 가운데, tips: 날개 끝 셋(끝쪽 발코니·솟은 왕관), H: 가장 높은 왕관 끝 */
  const tower = (
    out: P[],
    c: P,
    tips: P[],
    H: number,
    base: number,
    o: { fh: number; crown: number; rise: number },
  ) => {
    const sv = o.fh * FL,
      dir = tips.map(([x, z]): P => {
        const l = Math.hypot(x - c[0], z - c[1]);
        return [(x - c[0]) / l, (z - c[1]) / l];
      });
    const far = tips.map(([x, z]) => Math.hypot(x - c[0], z - c[1]));
    /** 날개를 따라 0(가운데) ~ 1(끝) */
    const along = (x: number, z: number) =>
      Math.max(
        ...dir.map(([a, b], i) => ((x - c[0]) * a + (z - c[1]) * b) / far[i]),
      );
    const yC = H - o.crown; // 유리 벽이 끝나고 왕관이 시작하는 높이
    // 날개 끝 면·끝 모서리 = 발코니 벽
    const tip = (x: number, z: number, nx: number, nz: number) =>
      dir.some(
        ([a, b], i) =>
          nx * a + nz * b > 0.55 &&
          ((x - c[0]) * a + (z - c[1]) * b) / far[i] > 0.86,
      );
    add(
      wall(
        out,
        base,
        () => yC,
        24,
        sv,
        (x, z, a, b) => !tip(x, z, a, b),
      ),
      M.glass,
    );
    add(
      wall(out, base, () => yC, 9, sv, tip),
      M.balc,
    );
    const lip = (x: number, z: number) =>
      H - o.rise * (1 - THREE.MathUtils.smoothstep(along(x, z), 0.3, 1));
    add(wall(out, yC, lip, 12, 12, undefined, 2.5), M.crown);
    add(cap(out, yC + 1.2), M.roof);
    // 왕관 안쪽: 기계실·곤돌라
    const core = out.map(
      ([x, z]): P => [c[0] + (x - c[0]) * 0.55, c[1] + (z - c[1]) * 0.55],
    );
    add(
      wall(core, yC, () => H - o.rise - 2.5, 6, 6),
      M.louver,
    );
    add(cap(core, H - o.rise - 2.5), M.roof);
    const crane = add(
      new THREE.BoxGeometry(9, 2.2, 2.4).translate(
        c[0],
        H - o.rise + 1.2,
        c[1],
      ),
      M.dark,
    );
    crane.geometry.computeBoundingSphere();
    // 층 띠(그늘이 지는 얇은 처마) — 12개 층마다
    for (let y = base + o.fh * 12; y < yC - 8; y += o.fh * 12)
      add(
        wall(grow(out, 0.35), y, () => y + 0.9, 6, 6),
        M.white,
        false,
      );
    add(
      wall(grow(out, 0.3), yC - 0.6, () => yC + 0.8, 6, 6),
      M.white,
      false,
    );
    // 날개 끝의 흰 세로 핀 둘
    dir.forEach(([a, b], i) => {
      for (const s of [-1, 1]) {
        let best: P | null = null,
          bd = -1e9;
        for (const [x, z] of out) {
          const u = (x - c[0]) * a + (z - c[1]) * b,
            v = (-(x - c[0]) * b + (z - c[1]) * a) * s;
          if (u > far[i] * 0.86 && v > bd) {
            bd = v;
            best = [x, z];
          }
        }
        if (best)
          add(
            new THREE.BoxGeometry(0.9, H + 1 - base, 0.9)
              .rotateY(Math.atan2(a, b))
              .translate(best[0], (H + 1 + base) / 2, best[1]),
            M.white,
          );
      }
    });
  };

  // 랜드마크타워: 북서쪽 날개 끝 13m는 298m에서 한 단 낮음
  const nw: P = [-13, -38.6],
    cc: P = [0, 0],
    l = Math.hypot(...nw),
    n: P = [-nw[0] / l, -nw[1] / l],
    cut: P = [nw[0] + n[0] * 13, nw[1] + n[1] * 13];
  const main = clip(LM, cut, n),
    low = clip(LM, cut, [-n[0], -n[1]]);
  const LV = 88;
  tower(main, cc, [cut, [37, -16], [-14.5, 31]], LCT_H, LV, {
    fh: 4.07,
    crown: 31,
    rise: 9,
  });
  add(
    wall(
      low,
      LV,
      () => 292,
      24,
      4.07 * FL,
      (x, z, a, b) => a * -n[0] + b * -n[1] < 0.55,
    ),
    M.glass,
  );
  add(
    wall(
      low,
      LV,
      () => 292,
      9,
      4.07 * FL,
      (x, z, a, b) => a * -n[0] + b * -n[1] >= 0.55,
    ),
    M.balc,
  );
  add(
    wall(low, 292, () => 298, 12, 12, undefined, 2.5),
    M.crown,
  );
  add(cap(low, 293), M.roof);
  // 밑동 35~88m: 밝은 가로 루버
  add(
    wall(LM, 18, () => LV, 12, 24),
    M.louver,
  );
  add(
    wall(grow(LM, 0.4), LV - 0.8, () => LV + 0.8, 6, 6),
    M.white,
    false,
  );
  // 전망대(98~100층) 띠: 조금 튀어나온 맑은 유리
  for (const y of [383, 404])
    add(
      wall(
        grow(main, 0.45),
        y > 400 ? 399 : 379.5,
        () => (y > 400 ? 399.7 : 380.4),
        6,
        6,
      ),
      M.white,
      false,
    );

  // 주거동 둘
  const res = (out: P[], H: number, a: P[], c: P) =>
    tower(out, c, a, H, 18, { fh: 3.93, crown: 21, rise: 10 });
  const A0: P = [-161.5, -158],
    B0: P = [A0[0] + 84.3, A0[1] + 56.9];
  const tips = (c: P): P[] => [
    [c[0] - 16.3, c[1] - 28.3],
    [c[0] + 34.5, c[1] - 0.6],
    [c[0] - 14.6, c[1] + 31.2],
  ];
  res(TA, 339.1, tips(A0), A0);
  res(TB, 331, tips(B0), B0);

  // 저층부: 유리 + 층마다 흰 띠가 튀어나온 곡선 테라스
  const pod = ccw(POD);
  for (let i = 0; i < 4; i++) {
    const y0 = i * 5.2;
    add(
      wall(pod, y0, () => y0 + 5.2, 24, 4.07 * FL * 1.25),
      M.deckGlass,
    );
    const e = grow(pod, 1.3);
    add(
      wall(e, y0 + 4.4, () => y0 + 5.5, 6, 6),
      M.white,
    );
    add(cap(e, y0 + 5.5, 1 / 16), i === 3 ? M.deck : M.white, false);
    const under = cap(e, y0 + 4.4);
    under.index!.array.reverse();
    under.computeVertexNormals();
    add(under, M.white, false);
  }
  const top = 21.3;
  // 랜드마크타워 앞(바다 쪽) 물러나는 테라스 두 단: 전망대 로비·워터파크
  const step = (r: number, y0: number, y1: number) => {
    const p: P[] = Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2;
      return [-4 + Math.cos(a) * r * 1.25, 8 + Math.sin(a) * r * 0.92];
    });
    add(
      wall(p, y0, () => y1 - 1, 24, 40),
      M.deckGlass,
    );
    add(
      wall(grow(p, 1.2), y1 - 1, () => y1, 6, 6),
      M.white,
    );
    add(cap(grow(p, 1.2), y1, 1 / 16), M.deck, false);
  };
  step(44, top, 27.5);
  step(37, 27.5, 34);
  // 옥상 정원과 물놀이터
  const blob = (
    x: number,
    z: number,
    a: number,
    b: number,
    y: number,
    m: THREE.Material,
    ro = 0,
  ) => {
    const q = new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2);
    q.scale(a, 1, b);
    q.rotateY(ro);
    q.translate(x, y, z);
    add(q, m, false);
  };
  for (const [x, z, a, b, ro] of [
    [-118, -88, 15, 9, 0.6],
    [-92, -58, 18, 10, -0.7],
    [-104, -20, 20, 9, 0.3],
    [-128, -30, 10, 16, 0],
    [-70, -6, 14, 7, -0.5],
  ] as const)
    blob(x, z, a, b, top + 0.15, M.green, ro);
  for (const [x, z, a, b, ro] of [
    [-112, -5, 12, 5, 0.2],
    [-84, 4, 13, 4.5, -0.1],
    [-55, 14, 9, 4, -0.3],
  ] as const) {
    blob(x, z, a + 1.6, b + 1.6, top + 0.2, M.white, ro);
    blob(x, z, a, b, top + 0.3, M.pool, ro);
  }
  return g;
}

/** 지도에서 지울 OSM 건물 자리 (저층부 덩어리 하나 — 꼭짓점 평균이 이 원 안) */
export const LCT_CLEARS: [number, number, number][] = [[-84, -81, 26]];
