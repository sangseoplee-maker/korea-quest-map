/**
 * 높은 곳의 단단한 면: 거리 건물의 벽·지붕·담과 명소 모형을 보이는 모양 그대로 딛고 부딪힘.
 *
 * 걸을 때의 막힘(StreetWorld.move)은 땅에서만 맞는 셈(집 = 들어갈 수 없는 자리)이라, 공중·지붕 위에서는 이것을 씀.
 * 높은 점프(high.ts)와 날기가 같이 쓰도록 움직임과는 따로 둠:
 *   keep(x, z, ms)  둘레 모양을 조금씩 담음 (멀어지면 새로). ready면 아래 셈을 쓸 수 있음
 *   floor(x, z, y)  y에 있는 사람 발밑의 가장 높은 면 (디딜 수 없으면 -Infinity)
 *   move(p, dx, dz) 벽을 따라 비켜 가며 옆으로 옮김 (높이는 그대로)
 *   free / shut     그 높이에 몸이 들어가는가 / 머리 위가 막혔는가
 *   spot(x, z, y)   땅에 내려설 가장 가까운 자리
 */
import * as THREE from "three";
import { BODY, HEAD, STEP, Solid, type SolidKind } from "./solid";

export interface AloftHost {
  /** 지금 서 있는 모형들 */
  roots(): THREE.Object3D[];
  kind(m: THREE.Mesh): SolidKind;
  /** 땅의 대강 높이 (물 위에서도 숫자) */
  land(x: number, z: number): number;
  /** 지도 땅(다리 상판 포함) 높이. 물 위처럼 디딜 수 없으면 -Infinity */
  ground(x: number, z: number, y: number): number;
  /** 모형이 덜 담은 집을 위한 지붕 높이 (집이 아니면 -Infinity) */
  roof(x: number, z: number): number;
  /** 땅에 붙은 낮은 것(울타리·물건·나무·차)에 h 높이(땅에서)로 지날 때 걸리는가 */
  low(x: number, z: number, h: number): boolean;
  /** 땅에 y 높이로 내려서서 바로 걸을 수 있는가 */
  stand(x: number, z: number, y: number): boolean;
  /** 양옆 집 처마가 맞닿은 좁은 골목인가 (머리 위가 막혀도 뛰어오르게 함) */
  alley(x: number, z: number): boolean;
  /** 갈 수 있는 넓이 안인가 */
  bound(x: number, z: number): boolean;
}
const R = 46, UP = 46, AWAY = 15;

export class Aloft {
  private s: Solid | null = null;
  private next: Solid | null = null;
  constructor(private h: AloftHost) {}
  /** 딛고 부딪히는 모형들 */
  get roots() {
    return this.h.roots();
  }
  private up = UP;

  /** 둘레를 ms만큼 담음. 다 담겨 있으면 true. y = 지금 발 높이 (높은 탑 위면 거기까지 담음) */
  keep(x: number, z: number, ms: number, y = -Infinity) {
    const s = this.s, up = Math.max(UP, Math.ceil((y - this.h.land(x, z)) / 25) * 25 + 12);
    if (!this.next && (!s || Math.hypot(s.x - x, s.z - z) > AWAY || up > this.up)) {
      this.next = new Solid(this.h.roots(), x, z, R, (m) => this.h.kind(m), (a, b) => this.h.land(a, b), up);
      this.up = up;
    }
    if (this.next?.work(ms)) {
      this.s = this.next;
      this.next = null;
    }
    return this.ready(x, z);
  }
  /** 이 자리에서 바로 쓸 수 있는가 */
  ready(x: number, z: number) {
    return !!this.s && Math.hypot(this.s.x - x, this.s.z - z) < R - 14;
  }
  drop() {
    this.up = UP;
    this.s = this.next = null;
  }

  /** 발밑 높이. 발보다 STEP만큼 높은 턱까지 올라섬 */
  floor(x: number, z: number, y: number) {
    const s = this.s;
    if (!s) return -Infinity;
    const g = this.h.ground(x, z, y), f = s.floor(x, z, y, g);
    if (s.floorKind === 1) return -Infinity;
    // 지붕 모양이 빠진 집: 집 안으로 떨어지지 않게 지붕 높이를 바닥으로
    if (f < g + 1.6) {
      const r = this.h.roof(x, z);
      if (r > f) return r <= y + STEP ? r : -Infinity;
    }
    return f;
  }
  /** 땅인가 (지붕·담 위가 아니라) */
  grounded(x: number, z: number, y: number) {
    return Math.abs(y - this.h.ground(x, z, y)) < 0.35;
  }
  alley(x: number, z: number) {
    return this.h.alley(x, z);
  }
  /** 그 높이에 몸이 들어가는가 */
  free(x: number, z: number, y: number) {
    return !!this.s?.free(x, z, y);
  }
  /** (x, z)에서 y0부터 y1까지 곧장 오를 때 머리가 걸리는가 */
  shut(x: number, z: number, y0: number, y1: number) {
    return !!this.s && this.s.crest(x, z, y0 + 0.9, y1 + HEAD + 0.12, BODY) !== -Infinity;
  }
  /** 한 발(12cm 안쪽) 옮김. top = 더 오를 높이 (오르는 동안 처마 밑으로 들어가지 않게) */
  move(p: { x: number; y: number; z: number }, dx: number, dz: number, top = p.y) {
    const s = this.s, L2 = dx * dx + dz * dz;
    if (!s || L2 < 1e-10) return false;
    const inside = !s.free(p.x, p.z, p.y), over = top > p.y + 0.3 && !this.shut(p.x, p.z, p.y, top);
    const g0 = this.h.ground(p.x, p.z, p.y), hit = this.h.low(p.x, p.z, p.y - g0);
    for (const a of [0, 0.5, -0.5, 1.05, -1.05, 1.45, -1.45]) {
      const c = Math.cos(a), k = a ? c : 1, sn = Math.sin(a);
      let x = p.x + (dx * c - dz * sn) * k, z = p.z + (dx * sn + dz * c) * k;
      if (!inside) {
        const q = s.push(x, z, p.y);
        if (!q) continue;
        [x, z] = q;
      }
      if ((x - p.x) * dx + (z - p.z) * dz < L2 * (a ? 0.02 : 0.25) || !this.h.bound(x, z)) continue;
      const f = this.floor(x, z, p.y);
      if (f === -Infinity && this.floor(p.x, p.z, p.y) !== -Infinity) continue; // 물 위·집 속으로는 안 감
      if (!hit && this.h.low(x, z, p.y - this.h.ground(x, z, p.y))) continue;
      if (over && this.shut(x, z, p.y, top)) continue;
      p.x = x;
      p.z = z;
      return true;
    }
    return false;
  }
  /** 땅에 내려서서 걸어 나갈 수 있는 가장 가까운 자리 (reach m 안, 없으면 null). way면 벽을 지나지 않고 곧장 갈 수 있는 곳만 */
  spot(x: number, z: number, y: number, reach: number, way = false): [number, number, number] | null {
    const open = (px: number, pz: number) => {
      const n = Math.ceil(Math.hypot(px - x, pz - z) / 0.2);
      for (let i = 1; i < n; i++) if (!this.free(x + ((px - x) * i) / n, z + ((pz - z) * i) / n, y + 0.05)) return false;
      return true;
    };
    for (let r = 0; r <= reach; r += r < 1 ? 0.2 : 0.4)
      for (let k = 0; k < (r ? 12 : 1); k++) {
        const px = x + Math.cos(k * 0.5236 + r) * r, pz = z + Math.sin(k * 0.5236 + r) * r;
        if (!this.h.bound(px, pz)) continue;
        const g = this.h.ground(px, pz, y);
        if (g !== -Infinity && g < y + 1 && this.floor(px, pz, g + 0.05) - g < 0.3 && (!way || open(px, pz)) && this.h.stand(px, pz, g)) return [px, g, pz];
      }
    return null;
  }
  /** a에서 b로 볼 때 막히는 첫 자리 (0~1) */
  sight(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    return this.s ? this.s.sight(ax, ay, az, bx, by, bz) : 1;
  }
  /** 담긴 면 수 (살펴보기용) */
  get size() {
    return this.s?.n ?? 0;
  }
}
