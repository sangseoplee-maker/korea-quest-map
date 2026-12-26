/**
 * 노면 표시: 황색 중앙선, 흰 차선(점선·교차로 앞 실선), 정지선, 횡단보도, 골목 어귀 횡단보도.
 * 교차로 = 방향이 다른 연석 길의 차도에 가까워지는 곳 (지도 자료에 신호·횡단보도 점이 없어 거리로 판단).
 */
import * as THREE from "three";
import { at, hash, type Line, type StreetField } from "./field";
import { streetMaterial } from "./lit";

export interface Stop {
  x: number;
  z: number;
  dx: number; // 교차로 쪽으로 가는 방향
  dz: number;
  hw: number;
  line: number;
  s: number;
  ns: boolean; // 남북 방향 길인지 (신호 순서)
}

export function marksMaterial() {
  return streetMaterial(
    {
      key: "marks",
      vertHead: "attribute vec3 aK; varying vec3 vK;", // 가로 좌표(0..1), 세로(m), 종류(0 흰 1 노랑)
      vertEnd: "vK = aK;",
      fragHead: "varying vec3 vK;",
      frag: `
  float px = max(length(dFdx(vW.xz)), length(dFdy(vW.xz)));
  float wear = fbm(vW.xz * 3.1) * 0.6 + vn(vW.xz * 14.0) * 0.4;
  float big = fbm(vW.xz * 0.23 + 3.0);
  float a = smoothstep(0.17 + 0.2 * smoothstep(0.45, 0.7, big), 0.33 + 0.2 * smoothstep(0.45, 0.7, big), wear + 0.12 + min(px * 3.0, 0.25));
  vec3 w = mix(vec3(0.70, 0.70, 0.68), vec3(0.74, 0.50, 0.10), step(0.5, vK.z));
  diffuseColor.rgb = w * (0.72 + 0.35 * big) * (1.0 - 0.3 * uWet);
  diffuseColor.a = a * 0.93 * (1.0 - uSnow * 0.75);
  sRough = mix(0.62, 0.16, uWet);
  sAO = 0.9;
  if (vK.z > 1.5) {
    // 맨홀 뚜껑(2)·빗물받이 쇠살대(3)
    vec2 q = vec2(vK.x - 0.5, 0.0); float al = 1.0; vec3 c = vec3(0.085, 0.082, 0.078) * (0.8 + 0.5 * wear);
    if (vK.z < 2.5) {
      q = vec2(vK.x - 0.5, vK.y / 0.72 - 0.5) * 2.0; float rr = length(q);
      al = 1.0 - smoothstep(0.96, 0.99, rr);
      float pat = max(step(0.55, fract(q.x * 5.0)) * step(0.5, fract(q.y * 5.0 + 0.5 * floor(q.x * 5.0))), step(0.80, rr));
      c *= mix(0.62, 1.25, pat); c *= 1.0 - 0.7 * smoothstep(0.86, 0.90, rr) * smoothstep(0.95, 0.92, rr);
      sRough = 0.5; sMetal = 0.35;
    } else {
      float bar = step(0.42, fract(vK.y / 0.052)) ; float rim = step(0.42, abs(q.x)) + step(vK.y, 0.05) + step(0.85, vK.y);
      c = mix(vec3(0.006), c * 1.2, max(bar, min(rim, 1.0)));
      sRough = 0.6; sMetal = 0.3;
    }
    diffuseColor.rgb = c; diffuseColor.a = al * (1.0 - uSnow * 0.6);
  }`,
    },
    { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 },
  );
}

/** 신호 있는 큰길의 횡단보도: 가운데 자리와 길 방향 */
export interface Zebra {
  x: number;
  z: number;
  dx: number;
  dz: number;
  line: number;
  s: number;
  ns: boolean;
}
/** 표시 만들기 → 200m 묶음 메시 + 정지선 자리(신호등·차 멈춤에 씀) + 횡단보도 */
export function buildMarks(f: StreetField, heightAt: (x: number, z: number) => number, y0: number, mat: THREE.Material) {
  const tiles = new Map<string, { p: number[]; k: number[] }>();
  const stops: Stop[] = [], zebras: Zebra[] = [];
  const quad = (x: number, z: number, dx: number, dz: number, len: number, wid: number, kind: number) => {
    // 가운데 (x, z), 길이 방향 (dx, dz)
    if ((f.over?.step(x, z) ?? 0) < -0.5) return; // 물길 위 허공
    const key = Math.floor(x / 200) + "," + Math.floor(z / 200);
    let t = tiles.get(key);
    if (!t) tiles.set(key, (t = { p: [], k: [] }));
    const hx = (dx * len) / 2, hz = (dz * len) / 2, wx = (dz * wid) / 2, wz = (-dx * wid) / 2;
    const y = y0 + heightAt(x, z) + 0.008;
    const c = [
      [x - hx + wx, z - hz + wz, 0, 0],
      [x + hx + wx, z + hz + wz, 0, len],
      [x + hx - wx, z + hz - wz, 1, len],
      [x - hx - wx, z - hz - wz, 1, 0],
    ];
    // 비탈길(실제 지형)에선 네 귀를 땅에 맞춤 (줄이 계단처럼 끊기지 않게)
    const ys = f.opt.dem ? c.map((q) => y0 + heightAt(q[0], q[1]) + 0.016) : [y, y, y, y];
    for (const i of [0, 2, 1, 0, 3, 2]) {
      t.p.push(c[i][0], ys[i], c[i][1]);
      t.k.push(c[i][2], c[i][3], kind);
    }
  };
  const r = new Float64Array(4);
  const bigs = f.lines.filter((o) => o.cls >= 2).map((o) => {
    const e = { o, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };
    for (let i = 0; i + 1 < o.pts.length; i += 2) {
      e.x0 = Math.min(e.x0, o.pts[i] - 80);
      e.x1 = Math.max(e.x1, o.pts[i] + 80);
      e.z0 = Math.min(e.z0, o.pts[i + 1] - 80);
      e.z1 = Math.max(e.z1, o.pts[i + 1] + 80);
    }
    return e;
  });
  /** 이 선과 방향이 다른 연석 길의 차도까지 거리 */
  const others = (l: Line, x: number, z: number, dx: number, dz: number) => {
    let d = 60;
    for (const { o, x0, x1, z0, z1 } of bigs) {
      if (o === l || x < x0 || x > x1 || z < z0 || z > z1) continue;
      for (let i = 0; i + 3 < o.pts.length; i += 2) {
        const ax = o.pts[i], az = o.pts[i + 1], ex = o.pts[i + 2] - ax, ez = o.pts[i + 3] - az;
        const L2 = ex * ex + ez * ez;
        if (L2 < 1) continue;
        if (Math.abs(ax - x) > 90 + Math.sqrt(L2) || Math.abs(az - z) > 90 + Math.sqrt(L2)) continue;
        if (Math.abs((ex * dx + ez * dz) / Math.sqrt(L2)) > 0.86) continue;
        const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
        const q = Math.hypot(ax + ex * t - x, az + ez * t - z) - o.hw;
        if (q < d) d = q;
      }
    }
    return d;
  };
  f.lines.forEach((l, li) => {
    if (l.cls < 2 || l.len < 12) return;
    const STEP = 2;
    const n = Math.floor(l.len / STEP);
    const dual = l.dual;
    // 차로: 중앙(왼쪽 끝)에서 오른쪽 연석까지
    const left = dual ? Math.min(Math.abs(dual) / 2, l.hw) : 0;
    const laneW = l.cls === 3 ? 3.2 : 3.4;
    let prev = 99;
    const dist: number[] = [];
    for (let i = 0; i <= n; i++) {
      const p = at(l, Math.min(l.len, i * STEP));
      dist.push(others(l, p.x, p.z, p.dx, p.dz));
    }
    for (let i = 0; i <= n; i++) {
      const s = i * STEP;
      const p = at(l, Math.min(l.len, s));
      const nx = p.dz, nz = -p.dx; // 왼쪽
      const o = dist[i];
      if (o > 9.5 && i < n) {
        const solid = o < 34;
        const c = f.carriage(p.x, p.z);
        if (c < -1) {
          // 중앙선 (양방향 길: 가운데 겹선, 나란한 길: 두 선 사이 — 한쪽 선만 그림)
          if (!dual || dual > 0) {
            const off = dual ? dual / 2 : 0;
            if (f.carriage(p.x + nx * off, p.z + nz * off) < -0.5)
              for (const e of [-0.13, 0.13]) if (l.cls === 3 || e < 0) quad(p.x + nx * (off + (l.cls === 3 ? e : 0)) + (p.dx * STEP) / 2, p.z + nz * (off + (l.cls === 3 ? e : 0)) + (p.dz * STEP) / 2, p.dx, p.dz, STEP + 0.02, 0.13, 1);
          }
          // 차선
          const sides = dual ? [dual > 0 ? -1 : 1] : [-1, 1];
          for (const sd of sides) {
            const base = dual ? -sd * left : 0;
            for (let k = 1; k < 7; k++) {
              const off = base + sd * k * laneW;
              const qx = p.x + nx * off, qz = p.z + nz * off;
              if (f.carriage(qx, qz) > -2.2) break;
              if (solid || i % 4 < 2) quad(qx + (p.dx * STEP) / 2, qz + (p.dz * STEP) / 2, p.dx, p.dz, STEP + 0.02, 0.13, 0);
            }
          }
        }
      }
      // 교차로로 들어가거나 나오는 자리 → 횡단보도·정지선
      if (i > 0 && o < 9 !== prev < 9 && l.len > 22) {
        const into = o < 9; // 진행 방향으로 교차로에 들어감
        const e = into ? 1 : -1;
        const cs = s + (into ? 1.6 : -3.6);
        if (cs > 1 && cs < l.len - 1) {
          const q = at(l, cs);
          const ax = q.dz, az = -q.dx;
          let any = 0;
          const lo = dual ? (dual > 0 ? -l.hw - 3 : -left) : -l.hw - 3, hi = dual ? (dual > 0 ? left : l.hw + 3) : l.hw + 3;
          for (let u = lo + 0.45; u < hi; u += 0.95) {
            const x = q.x + ax * u, z = q.z + az * u;
            if (f.carriage(x, z) > -0.35) continue;
            quad(x, z, q.dx, q.dz, 4.4, 0.5, 0);
            any++;
          }
          if (any > 3) {
            zebras.push({ x: q.x, z: q.z, dx: q.dx, dz: q.dz, line: li, s: cs, ns: Math.abs(q.dz) > Math.abs(q.dx) });
            const ss = cs - e * 4.4;
            if (ss > 0.5 && ss < l.len - 0.5) {
              const t = at(l, ss);
              const bx = t.dz, bz = -t.dx;
              // 정지선: 들어오는 쪽 차로만
              for (let u = lo + 0.5; u < hi; u += 1) {
                const x = t.x + bx * u, z = t.z + bz * u;
                if (f.carriage(x, z) > -0.4) continue;
                if (!dual && u * e > -0.3) continue; // 우측 통행: 진행 방향의 오른쪽(왼쪽이 +)
                if (dual && (dual > 0 ? 1 : -1) * e < 0) continue; // 나란한 길은 우측 통행이라 진행 방향이 정해짐
                quad(x, z, bx, bz, 1.02, 0.45, 0);
              }
              if (!dual || (dual > 0 ? 1 : -1) * e > 0) stops.push({ x: t.x, z: t.z, dx: t.dx * e, dz: t.dz * e, hw: l.hw, line: li, s: ss, ns: Math.abs(t.dz) > Math.abs(t.dx) });
            }
          }
        }
      }
      prev = o;
    }
  });
  // 골목 어귀 횡단보도 (큰길 보도를 따라)
  for (const l of f.lines) {
    if (l.cls !== 1 || l.len < 14) continue;
    for (const e of [0, 1]) {
      let hit = -1;
      for (let s = 0; s < Math.min(26, l.len); s += 0.5) {
        const p = at(l, e ? l.len - s : s);
        f.roads(p.x, p.z, r);
        if (s === 0 && r[0] > 4) break;
        if (r[0] > 2.4) {
          hit = s;
          break;
        }
      }
      if (hit < 0) continue;
      const p = at(l, e ? l.len - hit : hit);
      for (let u = -l.hw + 0.4; u < l.hw - 0.2; u += 0.95) quad(p.x + p.dz * u, p.z - p.dx * u, p.dx, p.dz, 3.2, 0.48, 0);
    }
  }
  // 맨홀·빗물받이
  f.lines.forEach((l, li) => {
    if (l.cls < 0 || l.len < 16) return;
    for (let s = 5 + hash(li * 71) * 20; s < l.len - 4; s += 21 + hash(li * 73 + Math.floor(s)) * 26) {
      const p = at(l, s), o = (hash(li * 79 + Math.floor(s)) - 0.5) * l.hw * 1.1;
      const x = p.x + p.dz * o, z = p.z - p.dx * o;
      if (f.building(x, z) >= 0 || f.wall(x, z) < 0.7 || Math.abs(f.carriage(x, z)) < 0.7) continue;
      if (f.rural && l.cls < 2 && (f.zone(x, z).look === "choga" || f.rural.town(x, z) < 0.25)) continue; // 시골길·초가 마을엔 맨홀 없음
      if (l.cls >= 2 ? f.carriage(x, z) > -0.7 : f.step(x, z) > 0.02) continue;
      quad(x, z, p.dx, p.dz, 0.72, 0.72, 2);
    }
    if (l.cls < 2) return;
    for (const sd of l.dual ? [l.dual > 0 ? -1 : 1] : [1, -1])
      for (let s = 9 + hash(li * 83 + sd) * 12; s < l.len - 6; s += 24) {
        const p = at(l, s);
        for (let o = l.hw + 1.5; o > l.hw - 3; o -= 0.12) {
          const x = p.x + p.dz * sd * o, z = p.z - p.dx * sd * o;
          const c = f.carriage(x, z);
          if (c > -0.24) continue;
          if (c > -0.5) quad(x, z, p.dx, p.dz, 0.9, 0.4, 3);
          break;
        }
      }
  });
  const group = new THREE.Group();
  for (const t of tiles.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(t.p, 3));
    g.setAttribute("aK", new THREE.Float32BufferAttribute(t.k, 3));
    const nn = new Int8Array(t.p.length);
    for (let i = 1; i < nn.length; i += 3) nn[i] = 127;
    g.setAttribute("normal", new THREE.BufferAttribute(nn, 3, true));
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    m.renderOrder = 1;
    m.matrixAutoUpdate = false;
    group.add(m);
  }
  return { group, stops, zebras };
}
