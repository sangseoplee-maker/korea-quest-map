/**
 * 단단한 모형 (직접 만든 부딪힘 계산): 어떤 three.js 모형이든 넣으면 벽·기둥에서 막히고 계단·마루는 딛고 올라감.
 *
 * - 모형의 삼각형을 1.6m 칸에 나눠 담아 두고(가까운 모형부터 조금씩), 사람을 "반지름 26cm 기둥"으로 보고 셈
 * - 무릎 아래(46cm)는 턱·계단으로 보고 딛고 올라가며, 그 위로 걸리는 면은 벽으로 보고 면을 따라 밀어냄
 * - 물·풀숲처럼 디딜 수 없는 면은 따로 표시 (kind)
 * three.js 말고는 기대는 것이 없어 다른 장면에도 떼어 쓸 수 있음.
 */
import * as THREE from "three";

/** 면의 성질: 0 벽·바닥, 1 디딜 수 없음(물·풀숲), 2 막히지만 카메라는 지나 봄(난간·유리), 3 바짝 붙어 지나감(다리 밑), -1 없는 셈(잎·빛) */
export type SolidKind = 0 | 1 | 2 | 3 | -1;

const C = 1.6;
export const BODY = 0.26, STEP = 0.46, HEAD = 1.62, DROP = 0.8;
const key = (gx: number, gz: number) => (gx + 8192) * 16384 + gz + 8192;
const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const M = new THREE.Matrix4(), S = new THREE.Sphere();

export class Solid {
  private P = new Float32Array(9 * 32768);
  private K = new Uint8Array(32768);
  n = 0;
  private grid = new Map<number, number[]>();
  private queue: { m: THREE.Mesh; d: number }[] = [];
  private cur: Generator<void> | null = null;
  /** 다 담았는가 */
  ready = false;

  /**
   * (x, z) 둘레 R 안의 면만 담음. 멀리 가면 새로 하나 지어 바꿔 끼움 (담는 동안은 먼저 것을 그대로 씀)
   * kind: 메시마다 성질을 정함. ground: 그 자리 땅 높이(이보다 up m 넘게 높은 지붕은 담지 않음)
   */
  constructor(
    roots: Iterable<THREE.Object3D>,
    readonly x: number,
    readonly z: number,
    private R: number,
    private kind: (m: THREE.Mesh) => SolidKind,
    private ground: (x: number, z: number) => number,
    private up = 8,
  ) {
    const go = (o: THREE.Object3D) => {
      const m = o as THREE.Mesh, im = o as THREE.InstancedMesh;
      if (m.isMesh && (!im.isInstancedMesh || im.count)) {
        if (im.isInstancedMesh ? !im.boundingSphere : !m.geometry.boundingSphere) (im.isInstancedMesh ? im : m.geometry).computeBoundingSphere();
        const s = im.isInstancedMesh ? im.boundingSphere : m.geometry.boundingSphere;
        if (s) {
          S.copy(s).applyMatrix4(m.matrixWorld);
          const d = Math.hypot(S.center.x - x, S.center.z - z) - S.radius;
          if (d < R) this.queue.push({ m, d });
        }
      }
      for (const c of o.children) go(c);
    };
    for (const r of roots) go(r);
    this.queue.sort((a, b) => b.d - a.d);
  }
  /** 정한 시간(ms)만큼 담기. 다 담았으면 true */
  work(ms: number) {
    const t = performance.now();
    while (!this.ready && performance.now() - t < ms) {
      if (!this.cur) {
        const q = this.queue.pop();
        if (!q) {
          this.ready = true;
          break;
        }
        this.cur = this.put(q.m);
      }
      if (this.cur.next().done) this.cur = null;
    }
    return this.ready;
  }

  private *put(m: THREE.Mesh): Generator<void> {
    const kd = this.kind(m);
    if (kd < 0) return;
    const im = m as THREE.InstancedMesh, count = im.isInstancedMesh ? im.count : 1;
    const g = m.geometry, p = g.getAttribute("position"), ix = g.index;
    const nt = (ix ? ix.count : p.count) / 3;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const up = (m.userData.climb as number | undefined) ?? this.up; // 바깥 계단으로 옥상까지 오르는 건물은 제 높이만큼
    let work = 0;
    for (let i = 0; i < count; i++) {
      if (im.isInstancedMesh) {
        im.getMatrixAt(i, M);
        M.premultiply(m.matrixWorld);
        S.copy(g.boundingSphere!).applyMatrix4(M);
        if (S.radius < 0.06 || Math.hypot(S.center.x - this.x, S.center.z - this.z) - S.radius > this.R || S.center.y - S.radius > this.ground(S.center.x, S.center.z) + up) continue;
      } else M.copy(m.matrixWorld);
      for (let t = 0; t < nt; t++) {
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, ix ? ix.getX(t * 3 + k) : t * 3 + k).applyMatrix4(M);
        this.tri(kd, up);
        if ((++work & 1023) === 0) yield;
      }
    }
  }
  private tri(kd: number, up: number) {
    const [a, b, c] = v;
    const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), z0 = Math.min(a.z, b.z, c.z), z1 = Math.max(a.z, b.z, c.z), y0 = Math.min(a.y, b.y, c.y), y1 = Math.max(a.y, b.y, c.y);
    if (x1 - x0 + z1 - z0 + y1 - y0 < 0.09) return;
    if (x1 < this.x - this.R || x0 > this.x + this.R || z1 < this.z - this.R || z0 > this.z + this.R) return;
    if (y0 > this.ground((x0 + x1) / 2, (z0 + z1) / 2) + up) return;
    if (this.n * 9 + 9 > this.P.length) {
      const P = new Float32Array(this.P.length * 2), K = new Uint8Array(this.K.length * 2);
      P.set(this.P);
      K.set(this.K);
      this.P = P;
      this.K = K;
    }
    const id = this.n++;
    a.toArray(this.P, id * 9);
    b.toArray(this.P, id * 9 + 3);
    c.toArray(this.P, id * 9 + 6);
    this.K[id] = kd;
    const { R } = this;
    const g0 = Math.floor(Math.max(x0, this.x - R) / C), g1 = Math.floor(Math.min(x1, this.x + R) / C), h0 = Math.floor(Math.max(z0, this.z - R) / C), h1 = Math.floor(Math.min(z1, this.z + R) / C);
    const many = (g1 - g0) * (h1 - h0) > 6;
    for (let gx = g0; gx <= g1; gx++)
      for (let gz = h0; gz <= h1; gz++) {
        if (many && !this.touches(id, (gx + 0.5) * C, (gz + 0.5) * C, C * 0.72)) continue; // 넓은 바닥판: 걸친 칸에만
        const k = key(gx, gz), l = this.grid.get(k);
        if (l) l.push(id);
        else this.grid.set(k, [id]);
      }
  }
  /** 위에서 본 삼각형이 (x, z) 둘레 r 안에 걸치는가 */
  private touches(id: number, x: number, z: number, r: number) {
    const P = this.P, o = id * 9;
    let s = 0;
    const area = (P[o + 3] - P[o]) * (P[o + 8] - P[o + 2]) - (P[o + 6] - P[o]) * (P[o + 5] - P[o + 2]);
    s = area < 0 ? -1 : 1;
    for (let i = 0; i < 3; i++) {
      const a = o + i * 3, b = o + ((i + 1) % 3) * 3;
      const ex = P[b] - P[a], ez = P[b + 2] - P[a + 2], L = Math.hypot(ex, ez);
      if (L < 1e-6) continue;
      if ((s * (ex * (z - P[a + 2]) - ez * (x - P[a]))) / L < -r) return false;
    }
    return true;
  }
  private at(x: number, z: number) {
    return this.grid.get(key(Math.floor(x / C), Math.floor(z / C)));
  }

  private hitK = 0;
  private hitH = 0;
  /**
   * (x, z)에서 y 아래로 가장 높은 디딜 면 (없으면 -Infinity). 높이·성질은 hitH·hitK.
   * 돌 옆으로 살짝 솟은 풀·바위에 막히지 않게, 못 디디는 면은 15cm 낮게 쳐서 고름
   */
  private down(x: number, z: number, y: number) {
    const l = this.at(x, z);
    let best = -Infinity;
    if (!l) return best;
    const P = this.P;
    for (const id of l) {
      const o = id * 9;
      const ax = P[o], ay = P[o + 1], az = P[o + 2], ux = P[o + 3] - ax, uy = P[o + 4] - ay, uz = P[o + 5] - az, wx = P[o + 6] - ax, wy = P[o + 7] - ay, wz = P[o + 8] - az;
      const d = ux * wz - uz * wx;
      if (Math.abs(d) < 1e-7) continue;
      const px = x - ax, pz = z - az, s = (px * wz - pz * wx) / d, t = (ux * pz - uz * px) / d;
      if (s < -1e-4 || t < -1e-4 || s + t > 1.0002) continue;
      const h = ay + s * uy + t * wy;
      const v = this.K[id] === 1 ? h - 0.15 : h;
      if (h > y || v <= best) continue;
      const nx = uy * wz - uz * wy, nz = ux * wy - uy * wx;
      if (d * d < 0.3 * (nx * nx + nz * nz + d * d)) continue; // 57도보다 가파르면 벽
      best = v;
      this.hitH = h;
      this.hitK = this.K[id];
    }
    return best;
  }
  floorKind = 0;
  /** 발밑 바닥: base(그 자리 땅, 없으면 -Infinity)와 모형 면 가운데 y+턱 아래로 가장 높은 것. 작은 틈(징검다리)은 발 너비(반지름 27cm)로 건넘 */
  floor(x: number, z: number, y: number, base: number) {
    let best = base <= y + STEP ? base : -Infinity, at = best;
    this.floorKind = 0;
    for (let i = -1; i < 6; i++) {
      const r = i < 0 ? 0 : 0.27;
      const h = this.down(x + Math.cos(i * 1.0472) * r, z + Math.sin(i * 1.0472) * r, y + STEP);
      if (h > best + 1e-4) {
        best = h;
        at = this.hitH;
        this.floorKind = this.hitK;
      }
    }
    return at;
  }

  private out = { x: 0, z: 0, d: 0, inside: false };
  /** 삼각형을 높이 [y0, y1]로 자른 조각에서 (x, z)에 가장 가까운 점 (위에서 봄) */
  private nearest(id: number, x: number, z: number, y0: number, y1: number, R: number) {
    const P = this.P, o = id * 9;
    if ((P[o + 1] < y0 && P[o + 4] < y0 && P[o + 7] < y0) || (P[o + 1] > y1 && P[o + 4] > y1 && P[o + 7] > y1)) return false;
    if ((P[o] < x - R && P[o + 3] < x - R && P[o + 6] < x - R) || (P[o] > x + R && P[o + 3] > x + R && P[o + 6] > x + R)) return false;
    if ((P[o + 2] < z - R && P[o + 5] < z - R && P[o + 8] < z - R) || (P[o + 2] > z + R && P[o + 5] > z + R && P[o + 8] > z + R)) return false;
    let poly: number[] = [P[o], P[o + 1], P[o + 2], P[o + 3], P[o + 4], P[o + 5], P[o + 6], P[o + 7], P[o + 8]];
    for (const [lim, s] of [[y0, 1], [y1, -1]] as const) {
      const r: number[] = [];
      for (let i = 0; i < poly.length; i += 3) {
        const j = (i + 3) % poly.length, da = s * (poly[i + 1] - lim), db = s * (poly[j + 1] - lim);
        if (da >= 0) r.push(poly[i], poly[i + 1], poly[i + 2]);
        if (da >= 0 !== db >= 0) {
          const t = da / (da - db);
          r.push(poly[i] + (poly[j] - poly[i]) * t, lim, poly[i + 2] + (poly[j + 2] - poly[i + 2]) * t);
        }
      }
      poly = r;
      if (!poly.length) return false;
    }
    const w = this.out;
    w.d = Infinity;
    let sg = 0, inside = poly.length > 6;
    for (let i = 0; i < poly.length; i += 3) {
      const j = (i + 3) % poly.length;
      const ex = poly[j] - poly[i], ez = poly[j + 2] - poly[i + 2], px = x - poly[i], pz = z - poly[i + 2];
      const L2 = ex * ex + ez * ez;
      const t = L2 > 1e-12 ? Math.max(0, Math.min(1, (px * ex + pz * ez) / L2)) : 0;
      const qx = poly[i] + ex * t, qz = poly[i + 2] + ez * t, d = Math.hypot(x - qx, z - qz);
      if (d < w.d) {
        w.d = d;
        w.x = qx;
        w.z = qz;
      }
      const cr = ex * pz - ez * px;
      if (Math.abs(cr) < 1e-9) inside = false;
      else if (sg === 0) sg = Math.sign(cr);
      else if (Math.sign(cr) !== sg) inside = false;
    }
    w.inside = inside;
    return true;
  }
  /** 가장 깊이 박힌 면에서 밀어낼 양. 안 걸리면 null */
  private worst(x: number, z: number, y: number, R: number) {
    let bd = 1e-3, bx = 0, bz = 0, br = 0, hit = false, deep = false;
    const g0 = Math.floor((x - R) / C), g1 = Math.floor((x + R) / C), h0 = Math.floor((z - R) / C), h1 = Math.floor((z + R) / C);
    for (let gx = g0; gx <= g1; gx++)
      for (let gz = h0; gz <= h1; gz++) {
        const l = this.grid.get(key(gx, gz));
        if (l)
          for (const id of l) {
            const k = this.K[id];
            if (k === 1) continue;
            if (!this.nearest(id, x, z, y + STEP, y + HEAD, R)) continue;
            const w = this.out;
            if (w.inside) deep = true;
            else if ((k === 3 ? R - 0.13 : R) - w.d > bd) {
              br = k === 3 ? R - 0.13 : R;
              bd = br - w.d;
              bx = w.x;
              bz = w.z;
              hit = true;
            }
          }
      }
    return deep ? "deep" : hit ? { d: br - bd, r: br, x: bx, z: bz } : null;
  }
  /** 이 자리에 사람이 설 수 있는가 (벽·기둥에 안 걸림) */
  free(x: number, z: number, y: number, R = BODY) {
    return !this.worst(x, z, y, R);
  }
  /** 둘레 R 안에서 [y0, y1] 높이에 걸친 면의 가장 높은 곳 (없으면 -Infinity). 물·풀은 뺌 — 점프로 넘을 높이 */
  crest(x: number, z: number, y0: number, y1: number, R: number) {
    let m = -Infinity;
    for (let gx = Math.floor((x - R) / C); gx <= Math.floor((x + R) / C); gx++)
      for (let gz = Math.floor((z - R) / C); gz <= Math.floor((z + R) / C); gz++)
        for (const id of this.grid.get(key(gx, gz)) ?? []) {
          const o = id * 9, t = Math.max(this.P[o + 1], this.P[o + 4], this.P[o + 7]);
          if (t <= m || this.K[id] === 1 || !this.nearest(id, x, z, y0, y1, R)) continue;
          if (this.out.inside || this.out.d < R) m = t;
        }
    return m;
  }
  /** 벽에 걸린 만큼 밀어낸 자리. 빠져나오지 못하면 null */
  push(x: number, z: number, y: number, R = BODY): [number, number] | null {
    for (let k = 0; k < 5; k++) {
      const w = this.worst(x, z, y, R);
      if (!w) return [x, z];
      if (w === "deep" || w.d < 1e-4) return null;
      const s = (w.r - w.d + 1e-3) / w.d;
      x += (x - w.x) * s;
      z += (z - w.z) * s;
    }
    return this.worst(x, z, y, R - 0.03) ? null : [x, z];
  }
  /** a에서 b로 볼 때 막히는 첫 자리 (0~1, 안 막히면 1). 난간·유리는 지나 봄 */
  sight(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dz), P = this.P;
    let best = 1, last = -1;
    const n = Math.max(1, Math.ceil(L / (C * 0.4)));
    for (let i = 0; i <= n; i++) {
      const t0 = i / n, k = key(Math.floor((ax + dx * t0) / C), Math.floor((az + dz * t0) / C));
      if (k === last) continue;
      last = k;
      const l = this.grid.get(k);
      if (l)
        for (const id of l) {
          if (this.K[id] === 1) continue;
          const o = id * 9;
          const e1x = P[o + 3] - P[o], e1y = P[o + 4] - P[o + 1], e1z = P[o + 5] - P[o + 2], e2x = P[o + 6] - P[o], e2y = P[o + 7] - P[o + 1], e2z = P[o + 8] - P[o + 2];
          const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, a = e1x * hx + e1y * hy + e1z * hz;
          if (Math.abs(a) < 1e-9) continue;
          const sx = ax - P[o], sy = ay - P[o + 1], sz = az - P[o + 2], u = (sx * hx + sy * hy + sz * hz) / a;
          if (u < 0 || u > 1) continue;
          const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = (dx * qx + dy * qy + dz * qz) / a;
          if (w < 0 || u + w > 1) continue;
          const t = (e2x * qx + e2y * qy + e2z * qz) / a;
          if (t > 0 && t < best) best = t;
        }
      if (best < t0) break;
    }
    return best;
  }
}
