/**
 * 화강암 바위 (실제 지형 지역): 울산바위 봉우리 줄 + 가파른 산비탈의 바위 무더기
 *
 * - 울산바위: 설악산 북쪽, 동서로 약 1.2km 늘어선 둥근 화강암 봉우리들(정상 873m).
 *   높이 격자(약 20m 간격)로는 깎아지른 벽이 뭉개지므로, 능선 위에 둥근 머리·수직 절벽·세로 절리가 있는 바위 덩어리를 세움.
 *   위치·높이는 지형 격자의 능선(38.194~38.199°N, 128.461~128.476°E)과 맞춤
 * - 바위 무더기: 해발 350m 넘고 가파른 곳(권금성·천불동·오색 계곡 등)에 화강암 덩어리를 흩뿌림
 */
import * as THREE from "three";
import { demHeight, demSlope, type Dem } from "./terrain";

/** [위도, 경도, 정상 해발(m), 동서 반지름, 남북 반지름] — 서쪽부터 */
const ULSAN: [number, number, number, number, number][] = [
  [38.19905, 128.4612, 805, 105, 120],
  [38.19925, 128.4637, 842, 135, 150],
  [38.1991, 128.4664, 873, 140, 165],
  [38.1981, 128.4689, 858, 130, 160],
  [38.1968, 128.4709, 846, 125, 150],
  [38.1955, 128.4729, 828, 120, 140],
  [38.1944, 128.4749, 806, 110, 125],
  [38.1937, 128.4769, 768, 85, 100],
];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** 화강암 결: 밝은 회백색 + 잔 점무늬 + 세로 물때 줄·절리 틈 */
function graniteTexture(streaks: boolean) {
  const W = 256, H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#dcd7cc";
  g.fillRect(0, 0, W, H);
  const r = rng(7);
  for (let i = 0; i < 9000; i++) {
    const v = r();
    g.fillStyle = v < 0.45 ? `rgba(90,84,76,${streaks ? 0.35 : 0.18})` : v < 0.8 ? "rgba(245,241,232,0.5)" : "rgba(170,140,110,0.3)";
    g.fillRect(r() * W, r() * H, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  if (streaks) {
    // 세로 절리·물때: 위에서 아래로 흘러내린 어두운 줄
    for (let i = 0; i < 38; i++) {
      const x = r() * W, w = 1 + r() * 5, y0 = r() * H * 0.5, len = H * (0.25 + r() * 0.75);
      const grd = g.createLinearGradient(0, y0, 0, y0 + len);
      const a = 0.08 + r() * 0.22;
      grd.addColorStop(0, `rgba(70,64,58,${a})`);
      grd.addColorStop(1, "rgba(70,64,58,0)");
      g.fillStyle = grd;
      g.fillRect(x, y0, w, len);
      if (x + w > W) g.fillRect(x - W, y0, w, len);
    }
    // 깊은 절리 틈
    g.strokeStyle = "rgba(60,55,50,0.4)";
    for (let i = 0; i < 10; i++) {
      g.lineWidth = 1 + r() * 1.5;
      let x = r() * W, y = 0;
      g.beginPath();
      g.moveTo(x, y);
      while (y < H) {
        y += 20 + r() * 30;
        x += (r() - 0.5) * 6;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

interface Knob {
  x: number;
  z: number;
  top: number;
  rx: number;
  rz: number;
  rep: number; // 둘레 텍스처 반복 수
  p: number; // 옆모습 지수 (클수록 벽이 곧고 머리가 납작)
  waves: { f: number; a: number; p: number }[];
}

/** 봉우리 하나의 둘레 굴곡(세로 골·절리 기둥): 주파수·세기가 제각각인 물결을 겹침 */
function flute(k: Knob, a: number) {
  let f = 0;
  for (const w of k.waves) f += w.a * Math.sin(a * w.f + w.p);
  return f;
}

/**
 * 울산바위 덩어리: 봉우리마다 초타원 옆모습(아래는 거의 수직 벽, 위는 둥근 머리)을 높이로 만들고
 * 겹치는 곳은 더 높은 쪽(봉우리 사이 골)으로 합쳐 지형과 이어지는 한 장의 바위 면으로 만듦
 */
function ulsanMassif(d: Dem, toXZ: (lat: number, lon: number) => [number, number]) {
  const r = rng(23);
  const knobs: Knob[] = [];
  const add = (x: number, z: number, top: number, rx: number, rz: number) => {
    if (Math.abs(x) > d.hw - 60 || Math.abs(z) > d.hd - 60) return;
    const g = demHeight(d, x, z);
    knobs.push({
      x, z, rx, rz,
      top: Math.max(top + 0.55, g + 30),
      rep: Math.max(3, Math.round((2 * Math.PI * Math.max(rx, rz)) / 60)),
      p: 2.1 + r() * 1.6,
      waves: Array.from({ length: 8 }, (_, k) => ({ f: k < 2 ? 2 + Math.floor(r() * 4) : 5 + Math.floor(r() * 30), a: k < 2 ? 0.05 + r() * 0.06 : 0.012 + r() * 0.03, p: r() * 6.28 })),
    });
  };
  // 큰 봉우리마다 본 덩어리 + 둘레의 작은 암봉 몇 개, 봉우리 사이에도 낮은 암봉 → 들쭉날쭉한 왕관 모양
  const pts = ULSAN.map(([la, lo, topH, rx, rz]) => [...toXZ(la, lo), topH, rx, rz] as [number, number, number, number, number]);
  pts.forEach(([x, z, top, rx, rz], i) => {
    add(x, z, top, rx * 0.8, rz * 0.8);
    for (let k = 0; k < 3; k++) {
      const a = r() * Math.PI * 2, dist = 0.35 + r() * 0.35;
      add(x + Math.cos(a) * rx * dist, z + Math.sin(a) * rz * dist, top - 15 - r() * 55, rx * (0.35 + r() * 0.25), rz * (0.35 + r() * 0.25));
    }
    const n = pts[i + 1];
    if (n) add((x + n[0]) / 2 + (r() - 0.5) * 30, (z + n[1]) / 2 + (r() - 0.5) * 30, Math.min(top, n[2]) - 25 - r() * 30, (rx + n[3]) * 0.3, (rz + n[4]) * 0.35);
  });
  if (!knobs.length) return null;
  /** 한 점의 바위 높이·가장 높은 봉우리·둘레 각도·봉우리 안 정도(0 가장자리 ~ 1 꼭대기)·두 번째로 높은 값 */
  const sample = (x: number, z: number) => {
    const g = demHeight(d, x, z);
    let best = -Infinity, second = -Infinity, bi = -1, ba = 0, bs = 0, bf = 0;
    knobs.forEach((k, i) => {
      const nx = (x - k.x) / k.rx, nz = (z - k.z) / k.rz;
      const a = Math.atan2(nz, nx);
      const fl = flute(k, a);
      const dd = Math.hypot(nx, nz) / (1 + fl);
      if (dd >= 1) return;
      const sv = Math.pow(1 - Math.pow(dd, k.p), 1 / k.p);
      const base = g - 20;
      const h = base + (k.top - base) * sv;
      if (h > best) {
        second = best;
        best = h; bi = i; ba = a; bs = sv; bf = fl;
      } else if (h > second) second = h;
    });
    return { g, h: best, i: bi, a: ba, s: bs, fl: bf, second };
  };
  const minX = Math.min(...knobs.map((k) => k.x - k.rx * 1.25)), maxX = Math.max(...knobs.map((k) => k.x + k.rx * 1.25));
  const minZ = Math.min(...knobs.map((k) => k.z - k.rz * 1.25)), maxZ = Math.max(...knobs.map((k) => k.z + k.rz * 1.25));
  const STEP = 4;
  const nx = Math.ceil((maxX - minX) / STEP) + 1, nz = Math.ceil((maxZ - minZ) / STEP) + 1;
  const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), col = new Float32Array(nx * nz * 3);
  const rock = new Uint8Array(nx * nz);
  const n1 = rng(77);
  const bump = Array.from({ length: 64 }, () => n1());
  const noise = (x: number, z: number) => {
    // 싼 잔물결: 사인 몇 개 (표면 울퉁불퉁)
    return Math.sin(x * 0.11 + bump[0] * 6) * Math.sin(z * 0.13 + bump[1] * 6) * 0.6 + Math.sin(x * 0.37 + z * 0.29 + bump[2] * 6) * 0.4;
  };
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = minX + i * STEP, z = minZ + j * STEP, v = j * nx + i;
      const sm = sample(x, z);
      const isRock = sm.i >= 0 && sm.h > sm.g + 0.8;
      let y = sm.g + 0.9;
      let c = 1;
      let tint = [1, 1, 1];
      if (isRock) {
        rock[v] = 1;
        // 머리 위 잔 암봉·갈라진 틈
        const crag = Math.abs(Math.sin(x * 0.09 + z * 0.05) * Math.sin(z * 0.08 - x * 0.03)) * 9 * sm.s * sm.s * sm.s;
        y = sm.h + noise(x, z) * 2.5 * sm.s + crag;
        const k = knobs[sm.i];
        uv[v * 2] = ((sm.a + Math.PI) / (2 * Math.PI)) * k.rep;
        uv[v * 2 + 1] = y / 90;
        // 봉우리 사이 골·세로 골은 어둡게, 꼭대기는 밝게, 밑동은 이끼·풀빛
        const crease = sm.second > -Infinity ? 1 - Math.min(1, (sm.h - sm.second) / 25) : 0;
        c = 1.02 + 0.1 * sm.s - 0.18 * crease - Math.max(0, -sm.fl) * 0.9;
        const moss = Math.max(0, 1 - (y - sm.g) / 14) * 0.5; // 땅에서 솟는 밑동만 이끼·풀빛
        tint = [1 - moss * 0.45, 1 - moss * 0.2, 1 - moss * 0.55];
      } else {
        uv[v * 2] = x / 70;
        uv[v * 2 + 1] = z / 70;
      }
      pos[v * 3] = x;
      pos[v * 3 + 1] = y;
      pos[v * 3 + 2] = z;
      col[v * 3] = c * tint[0];
      col[v * 3 + 1] = c * tint[1];
      col[v * 3 + 2] = c * tint[2];
    }
  const idx: number[] = [];
  for (let j = 0; j + 1 < nz; j++)
    for (let i = 0; i + 1 < nx; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, e = c + 1;
      if (!(rock[a] | rock[b] | rock[c] | rock[e])) continue;
      // 둘레 텍스처 이음매(각도 ±π)를 가로지르는 칸은 건너뛰지 않고 그대로 (작은 줄무늬 어긋남만 생김)
      idx.push(a, c, b, b, c, e);
    }
  // 가파른 벽(세로 물때 줄무늬, 둘레 각도 UV)과 완만한 머리(잔 점무늬, 평면 UV)를 나눠 칠함 — 머리에서 줄무늬가 한 점으로 모이지 않게
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const nrm = geo.getAttribute("normal") as THREE.BufferAttribute;
  const wallIdx: number[] = [], topIdx: number[] = [];
  for (let t = 0; t < idx.length; t += 3) {
    const ny = (nrm.getY(idx[t]) + nrm.getY(idx[t + 1]) + nrm.getY(idx[t + 2])) / 3;
    (ny < 0.6 ? wallIdx : topIdx).push(idx[t], idx[t + 1], idx[t + 2]);
  }
  const planar = new Float32Array(nx * nz * 2);
  for (let v = 0; v < nx * nz; v++) {
    planar[v * 2] = pos[v * 3] / 55;
    planar[v * 2 + 1] = pos[v * 3 + 2] / 55;
  }
  const part = (ids: number[], uvs: Float32Array, streaks: boolean) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", geo.getAttribute("position"));
    g.setAttribute("normal", nrm);
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    g.setIndex(ids);
    const mm = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: graniteTexture(streaks), vertexColors: true, roughness: 0.88 }));
    mm.castShadow = mm.receiveShadow = true;
    return mm;
  };
  const m = new THREE.Group();
  m.add(part(wallIdx, uv, true), part(topIdx, planar, false));
  const covers = (x: number, z: number, m = 1.15) => knobs.some((k) => Math.hypot((x - k.x) / k.rx, (z - k.z) / k.rz) < m);
  return { mesh: m, covers };
}

export function buildGranite(d: Dem, toXZ: (lat: number, lon: number) => [number, number]) {
  const group = new THREE.Group();
  // ── 울산바위
  const ul = ulsanMassif(d, toXZ);
  if (ul) group.add(ul.mesh);
  const covers = (x: number, z: number) => !!ul?.covers(x, z);
  // ── 가파른 산비탈 바위 무더기
  const r = rng(91);
  const spots: [number, number, number, number][] = [];
  const step = Math.max(14, Math.max(d.hw, d.hd) / 110);
  for (let z = -d.hd + step; z < d.hd - step; z += step)
    for (let x = -d.hw + step; x < d.hw - step; x += step) {
      const jx = x + (r() - 0.5) * step, jz = z + (r() - 0.5) * step;
      const h = demHeight(d, jx, jz) - 0.55;
      if (h < 350 || ul?.covers(jx, jz, 1.7)) continue;
      const s = demSlope(d, jx, jz);
      if (s < 0.8 || r() > Math.min(0.55, (s - 0.7) * 0.8)) continue;
      spots.push([jx, jz, demHeight(d, jx, jz), s]);
      if (spots.length >= 700) break;
    }
  if (spots.length) {
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const p = geo.getAttribute("position") as THREE.BufferAttribute;
    const rr = rng(5);
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.8 + rr() * 0.4), p.getY(i) * (0.8 + rr() * 0.5), p.getZ(i) * (0.8 + rr() * 0.4));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ map: graniteTexture(false), roughness: 0.95, flatShading: true });
    const inst = new THREE.InstancedMesh(geo, mat, spots.length);
    const o = new THREE.Object3D();
    spots.forEach(([x, z, y, s], i) => {
      const k = 4 + r() * 8 + Math.min(6, (s - 0.8) * 8);
      o.position.set(x, y + k * 0.15, z);
      o.rotation.set(r() * 0.6, r() * 6.28, r() * 0.6);
      o.scale.set(k * (0.8 + r() * 0.5), k * (0.9 + r() * 0.9), k * (0.8 + r() * 0.5));
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
    });
    inst.castShadow = inst.receiveShadow = true;
    group.add(inst);
  }
  return group.children.length ? { group, covers } : null;
}
