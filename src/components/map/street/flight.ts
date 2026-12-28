/**
 * 걸어보기 비행: 땅을 박차고 떠올라 도시 상공을 날고, 고른 자리에 내려앉음.
 *
 * - 방향은 조이스틱(카메라 기준), 높이는 위·아래 단추. 놓으면 그 자리에 떠 있음. 높이 날수록 빨라짐.
 * - 부딪힘은 위에서 내려다본 높이(Sky.top)로만 셈: 낮은 것은 미리 떠올라 타고 넘고, 비스듬히 닿는 벽은 비켜 가고, 높은 벽은 벽을 타고 위로.
 *   위쪽은 언제나 트여 있으므로 어디서도 끼지 않음.
 * - 내려앉기: 내려서도 되는 자리(Sky.site — 땅이나 판판한 지붕)를 먼저 정한 뒤 그 위로 옮겨 수직으로 내려섬. 물 위·비탈지붕이면 가장 가까운 빈자리로.
 */
import * as THREE from "three";
import type { Air } from "./air";

/** 빠르기 (m/초): 낮게 날 때 ~ 높이 날 때, 빠르게를 켰을 때 */
export const CRUISE = [11, 25] as const, FAST = [20, 55] as const;
/** 오르내리는 빠르기: 보통, 빠르게 */
export const CLIMB = [13, 26] as const;
/** 땅에서 날아오를 수 있는 높이 (m). 이보다 높은 건물이 있는 지역은 그 꼭대기 위까지 */
export const CEIL = 350;
const PRE = 0.2; // 무릎을 굽혀 힘을 모으는 때 (초)
const RISE = 1.15; // 떠오르는 때
const OVER = 1.1; // 지붕·땅 위로 두는 틈 (m)

/** 내려설 자리 */
export interface Site {
  x: number;
  y: number;
  z: number;
  /** 땅이 아니라 지붕 위 */
  roof: boolean;
  /** 아직 내려설 자리가 아니라, 먼저 날아가 볼 가까운 땅 (바다 위에서 착륙을 눌렀을 때) */
  far?: boolean;
}
export interface Sky {
  /** 그 자리에서 가장 높은 겉 (건물·모형·땅·물) */
  top(x: number, z: number): number;
  /** 날 수 있는 가장 높은 곳 (세계 높이) */
  ceil: number;
  /** 날 수 있는 네모의 반너비 */
  hw: number;
  hd: number;
  /** (x, z)에서 가장 가까운 내려설 자리. 없으면 null, 둘레 모양을 아직 담는 중이면 undefined */
  site(x: number, z: number, y: number): Site | null | undefined;
}
/** 조작: (x, z) = 가려는 쪽(세계) × 세기 0~1, up = 위 1 ~ 아래 -1 */
export interface Stick {
  x: number;
  z: number;
  up: number;
  fast: boolean;
}

const sm = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const damp = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const TURN = [0.3, -0.3, 0.6, -0.6];
const SLIDE = [0.5, -0.5, 1, -1, 1.4, -1.4];

export class Flight {
  readonly v = new THREE.Vector3();
  readonly air: Air;
  /** rise 떠오름, fly 나는 중, land 내려가는 중, down 내려섬(마무리 몸짓), 그 뒤 done */
  mode: "rise" | "fly" | "land" | "down" = "rise";
  done = false;
  /** 발밑 겉에서 잰 높이 */
  agl = 0;
  /** 발밑 겉의 높이 */
  ground = 0;
  /** 내려설 자리 (내려가는 중) */
  site: Site | null = null;
  private goal: Site | null = null;
  private tries = 0;
  /** 알려 줄 말: 1 내릴 곳이 없음, 2 머리 위가 막혀 못 날아오름 */
  note: 0 | 1 | 2 = 0;
  /** 지도 끝에 닿아 더 못 나아가는 중 */
  wall = false;
  /** 발로 디뎠는가 (자리와 지붕 여부는 site) */
  landed = false;
  private t = 0;
  private roll = 0;
  private tilt = 0;
  private pose = 0;
  private spin = 0;
  private seek = 0;
  private hit = 0;
  private lid = false;
  private since = 0;
  private deny = 0;

  /** launched = 이미 떠 있음(점프하다가, 이웃 지역에서 이어 날기): 웅크리지 않고 바로 */
  constructor(p: { x: number; y: number; z: number }, vx: number, vy: number, vz: number, side: 1 | -1, launched = false) {
    this.v.set(vx, vy, vz);
    this.ground = p.y;
    if (launched) {
      this.mode = "fly";
      this.t = PRE;
    }
    this.air = { kind: "flight", s: 0, w: launched ? 0.4 : 0, side, hand: null, grip: 0, dip: 0, root: { pitch: 0, roll: 0 }, wind: new THREE.Vector3() };
  }
  /** 내려앉기 시작 / 그만두기 */
  land(on = true) {
    if (on && (this.mode === "fly" || this.mode === "rise")) {
      this.mode = "land";
      this.site = this.goal = null;
      this.seek = this.tries = 0;
    } else if (!on && this.mode === "land") {
      this.mode = "fly";
      this.site = this.goal = null;
    }
  }
  /** 떠 있는가 (내려선 뒤 마무리 몸짓 때는 아님) */
  get up() {
    return this.mode !== "down";
  }
  /** 속도 (m/초) */
  get speed() {
    return this.v.length();
  }
  /** 화면을 넓히고 물러날 정도 0~1 */
  get rush() {
    return sm(8, FAST[1], this.v.length());
  }

  /** 한 프레임. p를 옮기고, 새 얼굴 쪽을 돌려줌 */
  step(dt: number, p: THREE.Vector3, face: number, k: Stick, sky: Sky): number {
    this.t += dt;
    if (this.mode === "down") {
      this.since += dt;
      this.show(dt, 0, 0);
      this.done = this.since > (Math.hypot(k.x, k.z) > 0.12 ? 0.34 : 0.55); // 걸으려 하면 바로
      return face;
    }
    const g = (this.ground = sky.top(p.x, p.z));
    this.agl = p.y - g;
    if (this.t < PRE) {
      // 무릎을 굽혀 힘을 모음
      this.v.multiplyScalar(Math.exp(-dt * 6));
      this.air.dip = 0.26 * sm(0, PRE, this.t);
      this.lid = true;
      return face;
    }
    if (this.lid) {
      // 막 발을 떼는 때: 머리 위(시장 지붕·다리 밑·처마)가 막혔으면 그만둠
      this.lid = false;
      let low = g;
      for (let i = 0; i < 8; i++) low = Math.min(low, sky.top(p.x + Math.cos(i * 0.7854) * 0.9, p.z + Math.sin(i * 0.7854) * 0.9));
      if (low > p.y + 2.2) {
        this.note = 2;
        this.done = true;
        return face;
      }
    }
    if (this.mode === "rise" && this.t > PRE + RISE) this.mode = "fly";
    this.wall = this.mode === "fly" && ((Math.abs(p.x) > sky.hw - 1.5 && k.x * p.x > 0.3 * sky.hw) || (Math.abs(p.z) > sky.hd - 1.5 && k.z * p.z > 0.3 * sky.hd));
    const v = this.v, far = this.agl > 0 ? this.agl : 0;
    let push = Math.min(1, Math.hypot(k.x, k.z));
    const hi = sm(5, 85, far);
    let tx: number, tz: number, ty: number;
    if (this.mode === "land") {
      if (k.up > 0) this.land(false);
      this.pick(dt, p, k, sky);
    }
    const S = this.mode === "land" ? this.site : null;
    if (this.mode === "land") {
      // 내려가는 동안에도 조이스틱으로 자리를 옮김. 다 내려오면 정한 자리로만
      const G = S ?? this.goal, d = G ? Math.hypot(G.x - p.x, G.z - p.z) : 0, steer = push > 0.12 && far > 3;
      const sp = Math.min(S ? 14 : 18, d * 2.6);
      tx = steer ? k.x * mix(6, 16, sm(5, 60, far)) : G && d > 0.01 ? ((G.x - p.x) / d) * sp : 0;
      tz = steer ? k.z * mix(6, 16, sm(5, 60, far)) : G && d > 0.01 ? ((G.z - p.z) / d) * sp : 0;
      const want = !S ? g + (G ? Math.max(8, Math.min(26, far)) : 7) : d > 0.45 ? Math.max(S.y + 1.2 + d * 0.8, g + OVER) : S.y;
      const off = want - p.y;
      ty = off > 0 ? Math.min(9, off * 2.5) : -Math.min(34, 2.2 - off * (d > 0.45 ? 1.1 : 1.35));
      if (Math.abs(off) < 0.3 && want !== S?.y) ty = off * 2.5;
    } else {
      const top = k.fast ? mix(FAST[0], FAST[1], hi) : mix(CRUISE[0], CRUISE[1], hi);
      tx = k.x * top;
      tz = k.z * top;
      ty = k.up * CLIMB[k.fast ? 1 : 0];
      if (k.up < 0) {
        ty *= mix(0.3, 1, sm(2, 16, far));
        if (far < 2.4 && this.mode === "fly" && push < 0.5 && this.t > this.deny) this.land(); // 땅에 닿을 만큼 내려왔으면 내려섬. 앞으로 미는 동안은 낮게 스쳐 날기
      }
      if (this.mode === "rise") ty = Math.max(ty, 11.5 * (1 - sm(0.45, 1, (this.t - PRE) / RISE)));
    }
    // 지도 끝과 가장 높은 곳에서는 부드럽게 섬
    ty = Math.min(ty, (sky.ceil - p.y) * 0.9);
    const now = Math.hypot(v.x, v.z), want = Math.hypot(tx, tz);
    let turn = 0;
    if (this.mode !== "land" && now > 1.5) {
      // 앞을 살핌: 1.6초 앞까지에서 넘어야 할 것
      const ux = v.x / now, uz = v.z / now, max = k.fast ? 34 : 19;
      const sink = k.up < 0 && far < 20 ? 0 : Math.min(0, v.y) * 0.5, need = this.need(p, ux, uz, now, sky, sink);
      if (need > 0) {
        if (need > max * 0.8 && far < 60) for (const a of TURN) {
          const c = Math.cos(a), s = Math.sin(a);
          if (this.need(p, ux * c - uz * s, ux * s + uz * c, now, sky, sink) > 0) continue;
          turn = a; // 조금만 틀면 비켜 갈 수 있는 벽
          break;
        }
        if (!turn) {
          ty = Math.max(ty, Math.min(max, need * 1.15 + 1.5));
          if (need > max) {
            // 솟아오를 틈이 모자라면 늦춤
            const q = Math.max(0.12, max / need);
            tx *= q;
            tz *= q;
          }
        }
      }
    }
    if (turn) {
      const c = Math.cos(turn), s = Math.sin(turn);
      [tx, tz] = [tx * c - tz * s, tx * s + tz * c];
    }
    const kh = damp(dt, turn ? 0.22 : want < now ? 0.5 : 0.62);
    v.x += (tx - v.x) * kh;
    v.z += (tz - v.z) * kh;
    v.y += (ty - v.y) * damp(dt, this.mode === "rise" ? 0.09 : ty > v.y + 6 ? 0.16 : 0.3);

    // ── 옮기기: 40cm씩 나눠 벽 겉을 따라
    const len = Math.hypot(v.x, v.z) * dt, n = Math.max(1, Math.ceil(len / 0.4));
    p.y += v.y * dt;
    const x0 = p.x, z0 = p.z;
    for (let i = 0; i < n && len > 1e-6; i++) {
      const dx = (v.x * dt) / n, dz = (v.z * dt) / n;
      if (this.go(p, dx, dz, sky)) continue;
      let ok = false;
      for (const a of SLIDE) {
        const c = Math.cos(a), s = Math.sin(a);
        if (!this.go(p, (dx * c - dz * s) * c, (dx * s + dz * c) * c, sky)) continue;
        ok = true;
        break;
      }
      if (ok) continue;
      v.y = Math.max(v.y, k.fast ? 14 : 9); // 막다른 벽: 벽을 타고 위로
      break;
    }
    // 실제로 간 만큼만 빠르기로 (벽에 닿으면 줄어듦)
    if (dt > 0) {
      const ex = (p.x - x0) / dt, ez = (p.z - z0) / dt, m = damp(dt, 0.12);
      v.x += (ex - v.x) * m;
      v.z += (ez - v.z) * m;
    }
    // 겉에서 너무 가까우면 떠오름
    const h = sky.top(p.x, p.z), min = this.mode === "land" ? (S ? Math.min(h, S.y) : h + 2) : h + (this.mode === "rise" ? 0 : OVER);
    if (p.y < min) {
      p.y = Math.min(min, p.y + Math.max(2, Math.min(24, (min - p.y) * 9)) * dt);
      v.y = Math.max(v.y, 0);
    }
    this.agl = p.y - h;
    this.ground = h;

    // ── 내려섬
    if (S && this.mode === "land" && Math.hypot(S.x - p.x, S.z - p.z) < 0.45) {
      const m = damp(dt, 0.08);
      p.x += (S.x - p.x) * m;
      p.z += (S.z - p.z) * m;
      if (p.y <= S.y + 0.03) {
        p.set(S.x, S.y, S.z);
        this.hit = sm(2, 14, -v.y);
        v.set(0, 0, 0);
        this.mode = "down";
        this.landed = true;
        this.since = 0;
      }
    }

    // ── 얼굴 쪽·기울기
    const sp = Math.hypot(v.x, v.z), f0 = face;
    push = want > 0.5 ? 1 : 0;
    if (sp > 1.2 && push) face += wrap(Math.atan2(v.x, v.z) - face) * damp(dt, mix(0.28, 0.16, sm(3, 14, sp)));
    const w = dt > 0 ? wrap(face - f0) / dt : 0;
    this.spin += (w - this.spin) * damp(dt, 0.18);
    this.show(dt, sp, f0);
    return face;
  }
  /** 그쪽으로 이대로 가면 1.6초 안에 넘어야 할 것이 있나: 필요한 오르는 빠르기 (없으면 0) */
  private need(p: THREE.Vector3, ux: number, uz: number, sp: number, sky: Sky, sink: number) {
    let m = 0;
    for (const s of [0.12, 0.28, 0.5, 0.8, 1.2, 1.6]) {
      const d = s * sp + 0.7, h = sky.top(p.x + ux * d, p.z + uz * d) + OVER + 0.5 - (p.y + sink * s);
      if (h > 0) m = Math.max(m, h / s);
    }
    return m;
  }
  /** 몸이 겉에 걸리지 않으면 옮김 */
  private go(p: THREE.Vector3, dx: number, dz: number, sky: Sky) {
    const x = p.x + dx, z = p.z + dz;
    if ((Math.abs(x) > sky.hw && Math.abs(x) >= Math.abs(p.x)) || (Math.abs(z) > sky.hd && Math.abs(z) >= Math.abs(p.z))) return false;
    // 몸 가운데는 절대 겉 안으로 들지 않고, 둘레는 이미 닿아 있던 것보다 더 깊거나 더 많이 닿지 않게 (벽에 붙어 떠올랐어도 벽을 뚫지 않음)
    const y = p.y + 0.1;
    if (sky.top(x, z) > Math.max(y, sky.top(p.x, p.z)) + 1e-3) return false;
    const [n, m] = this.in(x, z, y, sky);
    if (n) {
      const [n0, m0] = this.in(p.x, p.z, y, sky);
      if (n > n0 || m > m0 + 1e-3) return false;
    }
    p.x = x;
    p.z = z;
    return true;
  }
  /** 몸 둘레(반지름 45cm) 여덟 곳 가운데 y보다 높은 겉에 닿은 수와 가장 높은 겉 */
  private in(x: number, z: number, y: number, sky: Sky): [number, number] {
    let n = 0, m = -Infinity;
    for (let i = 0; i < 8; i++) {
      const h = sky.top(x + Math.cos(i * 0.7854) * 0.45, z + Math.sin(i * 0.7854) * 0.45);
      if (h > y) n++;
      if (h > m) m = h;
    }
    return [n, m];
  }
  /** 내려설 자리 고르기: 조이스틱으로 옮기는 동안은 계속 새로, 땅 가까이에서는 그대로 */
  private pick(dt: number, p: THREE.Vector3, k: Stick, sky: Sky) {
    this.seek -= dt;
    const S = this.site, G = this.goal, still = Math.hypot(k.x, k.z) < 0.12, lock = S && p.y - S.y < 3.2 && Math.hypot(S.x - p.x, S.z - p.z) < 1.2;
    if (lock || this.seek > 0) return;
    if (G && (!still || Math.hypot(G.x - p.x, G.z - p.z) < 6)) this.goal = null;
    else if (G) return; // 가까운 땅으로 날아가는 중
    // 자리를 정했고 옮길 뜻이 없으면 지붕 모양을 다 담은 뒤 한 번 더만 확인
    this.seek = S && still && this.agl < 40 ? 0.6 : 0.14;
    const q = sky.site(p.x + this.v.x * 0.35, p.z + this.v.z * 0.35, p.y);
    if (q === undefined) return;
    if (q?.far && (still ? ++this.tries < 4 : true)) {
      this.goal = still ? q : null;
      this.site = null;
      return;
    }
    this.site = q?.far ? null : q;
    if (!this.site) {
      this.note = 1;
      this.mode = "fly";
      this.goal = null;
      this.deny = this.t + 1.5; // 아래로를 누르고 있어도 바로 다시 찾지 않음
    }
  }

  /** 몸짓: 떠 있을 땐 선 채로, 빨라질수록 앞으로 뻗어 눕고, 도는 쪽으로 기울어짐 */
  private show(dt: number, sp: number, face: number) {
    const a = this.air, v = this.v, R = a.root!;
    if (this.mode === "down") {
      const t = this.since;
      a.w = 1 - sm(0, 0.16, t);
      a.dip = mix(0.12, 0.36, this.hit) * sm(0, 0.08, t) * (1 - sm(0.16, 0.52, t));
      R.pitch *= Math.exp(-dt * 16);
      R.roll *= Math.exp(-dt * 16);
      a.wind!.multiplyScalar(Math.exp(-dt * 6));
      return;
    }
    a.w = Math.min(1, a.w + dt / 0.16);
    a.dip = 0.26 * (1 - sm(PRE, PRE + 0.12, this.t));
    const land = this.mode === "land", all = Math.hypot(sp, Math.max(0, v.y)), go = sm(3, 12, land ? sp * 0.6 : all);
    // 몸이 향할 각: 0 = 위로 곧게, 90도 = 수평, 그보다 크면 아래로
    const down = v.y < 0 ? Math.min(0.55, Math.atan2(-v.y, Math.max(6, sp))) * sm(3, 14, sp) : 0;
    const to = (v.y >= 0 ? Math.atan2(sp, Math.max(0.001, v.y)) : Math.PI / 2 + down) * go * (land ? 0.55 : mix(0.8, 0.87, sm(30, 48, all)));
    this.tilt += (to - this.tilt) * damp(dt, 0.17);
    this.roll += (Math.max(-0.85, Math.min(0.85, -this.spin * Math.min(sp, 30) * 0.045)) - this.roll) * damp(dt, 0.16);
    const s = land ? go * 0.35 : go * mix(1, 1.35, sm(30, 48, all));
    this.pose += (s - this.pose) * damp(dt, 0.16);
    a.s = this.pose;
    const still = 1 - go;
    R.pitch = this.tilt + Math.sin(this.t * 1.3) * 0.02 * still;
    R.roll = this.roll + Math.sin(this.t * 0.9 + 1) * 0.025 * still;
    // 머리카락·치마에 부는 바람 (몸 기준)
    const c = Math.cos(face), n = Math.sin(face), W = a.wind!;
    W.set(-(v.x * c - v.z * n), -v.y, -(v.x * n + v.z * c)).multiplyScalar(0.012);
    W.applyAxisAngle(AX, -R.pitch);
  }
  /** 떠 있을 때 살짝 오르내림 (m) */
  get bob() {
    return this.mode === "fly" ? Math.sin(this.t * 1.7) * 0.07 * (1 - sm(2, 9, this.speed)) : 0;
  }
}
const AX = new THREE.Vector3(1, 0, 0);
