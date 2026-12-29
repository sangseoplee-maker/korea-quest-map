/**
 * 높은 점프: 점프를 두 번 이어 누르면 10m, 길게 누르면 30m까지 뛰어오름. 지붕·담 위에 내려서면 거기서 걷고, 가장자리에서 다시 내려옴.
 *
 * - 길게: 누르는 동안 고른 빠르기로 오르고, 놓으면 거기서 조금 더 떠오른 뒤 내려옴 (누른 만큼 높이). 두 번: 한 번에 10m
 * - on인 동안은 자리를 여기서 옮김 (높은 곳의 막힘은 aloft.ts). 땅에 내려서서 바로 걸을 수 있을 때만 끝나고 평소 걷기로 돌아감
 * - 끼지 않게: 내려오는 동안 땅의 물건·담 위로 떨어질 것 같으면 가까운 빈자리 쪽으로 조금씩 옮겨 감
 */
import type { Air } from "./air";
import type { Aloft } from "./aloft";

/** 뛰어오르는 높이 (m): 두 번 이어 누름, 길게 누름 */
export const TOP = 10, LONG = 30;
const LIFT = 17; // 누르고 있는 동안 오르는 빠르기 (m/s). 끝에 가까워지면 저절로 줄어듦
const RISE = 13, FALL = 17, FAST = 21; // 오를 때·내릴 때 당기는 힘 (m/s²), 가장 빠르게 떨어지는 빠르기
const CUT = 4.6; // 손을 놓으면 남는 빠르기 (0.8m쯤 더 오름)
const HOP = 1.2; // 지붕 위에서 짧게 누르면: 옥상 난간(0.75m)을 넘을 만큼

const sm = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
type P = { x: number; y: number; z: number };

export class High {
  /** 공중이거나 높은 곳에 서 있는가 (평소 걷기 셈을 쉼) */
  on = false;
  /** 떠 있는가 */
  fly = false;
  readonly air: Air = { kind: "soar", s: 0, w: 0, side: 1, hand: null, grip: 0, dip: 0 };
  /** 오르내리는 빠르기, 발밑 면의 높이, 카메라가 따라갈 높이 */
  vy = 0;
  under = 0;
  cam = 0;
  private from = 0;
  private held = false;
  private top = 0;
  private t = 0;
  private down = 9; // 내려선 뒤 흐른 시간
  private hit = 0;
  private drift: [number, number] | null = null;
  private thru = false; // 처마가 맞닿은 골목: 처마 사이로 곧장 솟는 중 (옆으로는 안 감)
  private look = 0;
  private going = false;
  private y = 0;
  private y0 = 0; // 뛰기 시작한 높이

  constructor(private a: Aloft) {}

  /** 뛰어오르기. full = 한 번에 끝까지, 아니면 누르고 있는 동안만. h = 오를 높이 */
  jump(p: P, full: boolean, side: 1 | -1, h = full ? TOP : LONG) {
    const g = this.a.floor(p.x, p.z, p.y), y0 = g === -Infinity ? p.y : g;
    if (!this.on) this.cam = p.y;
    this.on = this.fly = true;
    this.from = this.under = y0;
    this.y = this.y0 = p.y;
    this.top = Math.max(p.y + 0.5, y0 + h);
    // 머리 위가 막혔으면(처마·천장) 옆으로 비켜 오를 자리를 찾고, 없으면 닿는 데까지만
    this.drift = null;
    this.thru = false;
    if (this.a.shut(p.x, p.z, p.y, this.top)) {
      this.drift = this.gap(p);
      this.thru = !this.drift && this.a.alley(p.x, p.z);
      if (!this.drift && !this.thru) while (this.top > p.y + 0.4 && this.a.shut(p.x, p.z, p.y, this.top)) this.top -= 0.4;
    }
    this.vy = Math.min(full ? Infinity : LIFT, Math.sqrt(2 * RISE * Math.max(0.1, this.top - p.y)));
    this.held = !full;
    this.t = 0;
    this.down = 9;
    this.air.side = side;
    this.air.kind = h > 3 ? "soar" : "jump";
    this.air.s = 0;
    this.look = 0;
  }
  /** 이번 점프나 여기서 다시 뛰면 닿을 가장 높은 곳 (둘레 모양을 거기까지 담아 두게) */
  crown(y: number) {
    return this.fly ? Math.max(y, this.top) : y + LONG;
  }
  /** 이미 높이 뛰어오른 뒤인가 (공중에서 또 못 뜀) */
  get high() {
    return this.fly && this.air.kind === "soar";
  }
  /** 지붕 위에서 짧게 누름 */
  hop(p: P, side: 1 | -1) {
    this.jump(p, true, side, HOP);
  }
  /** 누르던 손을 뗌 */
  release() {
    if (!this.held) return;
    this.held = false;
    if (this.vy > CUT) {
      this.vy = CUT;
      this.top = Math.min(this.top, this.y + (CUT * CUT) / (2 * RISE));
    }
  }
  /** 이미 지붕 위에 내려서 있음 (날아서 옴): 여기서부터 걷기 */
  perch(p: P) {
    this.stop();
    this.on = true;
    this.under = this.cam = this.y = p.y;
  }
  stop() {
    this.on = this.fly = this.held = false;
    this.air.w = this.air.dip = 0;
    this.down = 9;
  }
  /** 처마 밖으로 나가 곧장 오를 수 있는 가장 가까운 쪽 (2.2m 안) */
  private gap(p: P): [number, number] | null {
    for (let r = 0.3; r <= 2.2; r += 0.3)
      for (let k = 0; k < 16; k++) {
        const x = p.x + Math.cos(k * 0.3927) * r, z = p.z + Math.sin(k * 0.3927) * r;
        if (this.a.free(x, z, p.y) && this.a.floor(x, z, p.y) !== -Infinity && !this.a.shut(x, z, p.y, this.top)) return [x, z];
      }
    return null;
  }

  /** 한 프레임. (vx, vz) = 가려는 빠르기. 자리 p를 옮김. 땅에 내려서면 on이 꺼짐 */
  step(dt: number, p: P, vx: number, vz: number, going: boolean) {
    this.going = going;
    this.t += dt;
    const n = Math.max(1, Math.ceil(Math.max(Math.hypot(vx, vz) * dt / 0.12, Math.abs(this.vy) * dt / 0.3)));
    for (let i = 0; i < n && this.on; i++) this.part(dt / n, p, vx, vz);
    this.y = p.y;
    this.pose(dt, p);
  }
  private part(dt: number, p: P, vx: number, vz: number) {
    const a = this.a;
    if (!this.fly) {
      // 지붕 위 걷기
      if (vx || vz) a.move(p, vx * dt, vz * dt);
      const f = a.floor(p.x, p.z, p.y);
      this.under = f === -Infinity ? p.y : f;
      if (this.under < p.y - 0.62) {
        this.fly = true; // 가장자리에서 떨어짐
        this.vy = 0;
        this.from = p.y;
        this.top = p.y;
        this.t = 1;
        this.look = 0;
        this.air.kind = "soar";
        return;
      }
      p.y += (this.under - p.y) * Math.min(1, dt * 14);
      if ((this.look -= dt) <= 0 && a.grounded(p.x, p.z, p.y)) this.ground(p);
      return;
    }
    // 오르내리기
    const up = this.vy > 0;
    if (!(up && this.held && this.top - p.y > (this.vy * this.vy) / (2 * RISE))) this.vy = Math.max(-FAST, this.vy - (up ? RISE : FALL) * dt);
    let y = p.y + this.vy * dt;
    if (this.thru && (!up || (p.y > this.from + 2.4 && a.free(p.x, p.z, p.y) && !a.shut(p.x, p.z, p.y, Math.min(this.top, this.from + TOP))))) this.thru = false;
    if (up && this.vy > 0 && !this.thru && !a.free(p.x, p.z, y)) {
      // 벽에 스치면 옆으로 밀려나며 오르고, 천장이면 멈춤
      const q = { x: p.x, y, z: p.z };
      if (a.shut(p.x, p.z, p.y, y) && !this.drift) {
        this.vy = 0;
        y = p.y;
      } else if (this.nudge(q)) {
        p.x = q.x;
        p.z = q.z;
      }
    }
    // 옆으로: 처마를 비켜 갈 때와 빈자리로 내려설 때는 그쪽으로 조금씩
    let mx = vx * dt, mz = vz * dt;
    if (this.drift) {
      const dx = this.drift[0] - p.x, dz = this.drift[1] - p.z, d = Math.hypot(dx, dz), k = Math.min(1, ((up ? 5.5 : 3.2) * dt) / (d || 1));
      if (d < 0.05 || (!up && this.air.s < 0.5)) this.drift = null;
      else {
        mx = dx * k + (up ? 0 : mx * 0.35);
        mz = dz * k + (up ? 0 : mz * 0.35);
      }
    }
    if ((mx || mz) && !this.thru) a.move(p, mx, mz, up && !this.drift ? this.top : p.y);
    const f = a.floor(p.x, p.z, p.y);
    if (f !== -Infinity) this.under = f;
    if (this.vy <= 0 && f !== -Infinity && y <= f) {
      this.land(p, f);
      return;
    }
    p.y = y;
    // 땅에 가까워지면 내려설 자리를 살핌
    if (this.vy < 0 && (this.look -= dt) <= 0) {
      this.look = 0.12;
      const h = p.y - this.under, T = (Math.sqrt(this.vy * this.vy + 2 * FALL * Math.max(0, h)) + this.vy) / FALL;
      const k = this.going ? 1 : 0.4, x = p.x + vx * T * k, z = p.z + vz * T * k, g = a.floor(x, z, p.y);
      if (g !== -Infinity && a.grounded(x, z, g)) {
        const q = a.spot(x, z, g, Math.min(3, 0.8 + T * 3.2));
        this.drift = q && Math.hypot(q[0] - x, q[2] - z) > 0.1 ? [q[0], q[2]] : null;
      } else this.drift = null;
    }
  }
  /** 벽·처마 끝에 살짝 걸린 몸을 가까운 빈 쪽으로 */
  private nudge(q: P) {
    for (let r = 0.08; r <= 0.4; r += 0.08)
      for (let k = 0; k < 12; k++) {
        const x = q.x + Math.cos(k * 0.5236) * r, z = q.z + Math.sin(k * 0.5236) * r;
        if (this.a.free(x, z, q.y) && this.a.floor(x, z, q.y) !== -Infinity) {
          q.x = x;
          q.z = z;
          return true;
        }
      }
    return false;
  }
  private land(p: P, f: number) {
    this.fly = this.held = false;
    this.drift = null;
    this.hit = Math.min(1, 0.25 + (Math.max(0, this.top - f) / TOP) * 0.75);
    this.vy = 0;
    p.y = this.under = f;
    this.down = 0;
    if (this.a.grounded(p.x, p.z, f)) this.ground(p);
  }
  /** 땅에 내려섬: 바로 걸을 수 있는 자리면 평소 걷기로, 아니면 가까운 빈자리로 비켜서서 */
  private ground(p: P) {
    this.look = 0.25;
    const q = this.a.spot(p.x, p.z, p.y, 2, true);
    if (!q) return; // 빈자리가 없으면 여기 규칙으로 계속 걸음 (막힌 마당 등)
    const d = Math.hypot(q[0] - p.x, q[2] - p.z);
    this.slip = d > 0.02 ? { x: p.x, y: p.y, z: p.z, to: q } : null;
    if (d <= 0.02) p.y = q[1];
    this.on = false;
  }
  /** 땅에서 비켜설 자리 (걷기 쪽에서 미끄러지듯 옮김) */
  slip: { x: number; y: number; z: number; to: [number, number, number] } | null = null;

  /** 내려선 뒤 무릎으로 받는 몸짓이 남았는가 */
  get easing() {
    return this.down < 0.6;
  }
  pose(dt: number, p: P) {
    const a = this.air;
    if (this.fly) {
      // 솟는 동안은 남은 높이로 (누르고 있으면 빠르기가 그대로라). 첫 0.4초엔 무릎을 차올린 모습까지
      const k = this.vy > 0 ? Math.max(0.16 * sm(0, 0.4, this.t), 0.5 * (1 - Math.sqrt(Math.max(0, this.top - p.y) / Math.max(0.5, this.top - this.y0)))) : 0.5 + 0.5 * sm(0, 1, Math.min(1, (this.top - p.y) / Math.max(1, this.top - this.under)));
      a.s += (Math.min(1, Math.max(0, k)) - a.s) * Math.min(1, dt * 14);
      const left = this.vy < 0 ? (p.y - this.under) / Math.max(1, -this.vy) : 1;
      a.w = sm(0, 0.12, this.t) * (1 - 0.35 * (1 - sm(0, 0.09, left)));
      a.dip = 0.2 * (1 - sm(0, 0.1, this.t));
      this.cam += (p.y - this.cam) * Math.min(1, dt * 16);
      this.cam = Math.min(p.y + 0.3, Math.max(p.y - 0.6, this.cam)); // 빨리 떨어질 때도 화면 밖으로 안 벗어나게
      return;
    }
    this.down += dt;
    a.w = Math.max(0, a.w - dt / 0.14);
    a.dip = (0.12 + 0.24 * this.hit) * sm(0, 0.08, this.down) * (1 - sm(0.14, 0.34 + 0.24 * this.hit, this.down));
    this.cam += (p.y - this.cam) * Math.min(1, dt * 10);
  }
  /** 서 있는 지붕에서 (dx, dz) 쪽 1.5m 안이 낭떠러지인가 (단추에 '내려가기') */
  edge(p: P, dx: number, dz: number) {
    if (!this.on || this.fly) return false;
    for (let s = 0.5; s <= 1.8; s += 0.3) {
      const f = this.a.floor(p.x + dx * s, p.z + dz * s, p.y + 0.9);
      if (f !== -Infinity && f < p.y - 1.2) return true;
    }
    return false;
  }
}
