/**
 * 시장 가게 한 칸 짓기: 업종마다 실제 재래시장 좌판 사진을 보고 놓는 법을 맞춤
 * (채소 계단 진열·빨간 소쿠리, 스티로폼 얼음 위 생선·수조, 자루째 펼친 곡물·고추, 스텐 반찬통, 빈대떡 번철과 맷돌, 김 오르는 솥·찜기, 원단 두루마리…).
 * 자리는 가게 앞선 가운데 기준: x 옆, y 바닥에서, z 손님 쪽(+). 가게 안은 z 0 ~ -D, 내민 진열은 0 ~ disp.
 */
import { hash } from "../field";
import { GOODS, type Good } from "../goodsList";
import { Bits, M, type V3 } from "./bits";
import { boardRect, cardRect, hangRect, type Trade } from "./board";
import type { Bay } from "./lanes";
import type { Tray } from "./trays";

export interface Folk {
  k: string;
  x: number;
  y: number;
  z: number;
  ry: number;
  /** 크기 */
  s: number;
  seed: number;
  /** 부딪히나 */
  r: number;
}
export interface Puff {
  x: number;
  y: number;
  z: number;
  s: number;
}
export interface Ctx {
  bits: Bits;
  boards: Bits;
  trays: Tray[];
  folk: Folk[];
  puffs: Puff[];
}
const SHOPPERS = ["p_puffer_m", "p_coat_f", "p_puffer_f", "p_hoodie_m", "p_tourist_m", "p_dress_f", "p_coat_f", "p_puffer_f"];
const SITTERS = ["p_c_sit_f", "p_c_sit_m", "p_c_sit_o"];

export class Stall {
  private n = 0;
  private c: number;
  private s: number;
  constructor(
    private o: Ctx,
    readonly b: { x: number; y: number; z: number; ry: number; k: number },
  ) {
    this.c = Math.cos(b.ry);
    this.s = Math.sin(b.ry);
    this.look();
  }
  /** 이 칸 좌표로 */
  look() {
    this.o.bits.at(this.b);
    this.o.boards.at(this.b);
  }
  h(i = 0) {
    return hash(this.b.k * 97 + i * 31 + 7);
  }
  next() {
    return hash(this.b.k * 131 + ++this.n * 17 + 3);
  }
  pick<T>(l: readonly T[]): T {
    return l[Math.floor(this.next() * l.length) % l.length];
  }
  W(x: number, z: number): [number, number] {
    return [this.b.x + x * this.c + z * this.s, this.b.z - x * this.s + z * this.c];
  }
  get bits() {
    return this.o.bits;
  }
  /** 물건 판 */
  tray(g: Good, x: number, y: number, z: number, w: number, d: number, tilt = 0, e: Partial<Tray> = {}) {
    const [X, Z] = this.W(x, z);
    this.o.trays.push({ g, x: X, y: this.b.y + y, z: Z, ry: this.b.ry, w, d, tilt, s: this.next(), ...e });
  }
  /** 물건 담긴 상자 (윗면은 물건, 멀면 물건 색으로) */
  bin(g: Good, x: number, y: number, z: number, w: number, d: number, h: number, col: string, m: number = M.plastic, tilt = 0, e: Partial<Tray> = {}) {
    const B = this.o.bits, c = Math.cos(tilt), s = Math.sin(tilt), far = GOODS[g][3];
    const P = (i: number, j: number, k: number): V3 => {
      const v = (k * d) / 2, u = (j - 1) * h;
      return [x + (i * w) / 2, y + h + u * c - v * s, z + u * s + v * c];
    };
    const u: [number, number, number, number] = [0, 0, w, h], q: [number, number, number, number] = [0, 0, d, h];
    B.quad(P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1), col, m, u);
    B.quad(P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1), col, m, q);
    B.quad(P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1), col, m, q);
    const t = 0.94;
    const Q = (i: number, k: number): V3 => {
      const v = (k * d * t) / 2;
      return [x + (i * w * t) / 2, y + h - v * s - 0.006 * c, z + v * c - 0.006 * s];
    };
    B.quad(Q(-1, 1), Q(1, 1), Q(1, -1), Q(-1, -1), far, M.paint, [0, 0, w, d]);
    this.tray(g, x, y + h - 0.002, z, w * t, d * t, tilt, e);
  }
  /** 둥근 소쿠리·대야·자루 */
  tub(g: Good, x: number, y: number, z: number, r: number, h: number, col: string, m: number = M.plastic, e: Partial<Tray> = {}) {
    this.o.bits.cyl(x, y, z, r * 0.8, r, h, col, m, 10, false, GOODS[g][3]);
    this.tray(g, x, y + h + 0.004, z, r * 1.94, r * 1.94, 0, { round: true, dome: r * 0.3, ...e });
  }
  /** 값표 (골판지·코팅지) */
  card(g: Good, x: number, y: number, z: number, w = 0.24, tilt = 0.25, lit = 0) {
    const h = w * 0.46, t = Math.sin(tilt) * h;
    this.o.boards.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z - t], [x - w / 2, y + h, z - t], lit ? "#ff0000" : "#000000", 0, cardRect(g), true);
  }
  /** 값표 꽂이까지 */
  tag(g: Good, x: number, y: number, z: number, w = 0.22) {
    this.o.bits.box(x, y - 0.12, z - 0.015, 0.012, 0.16, 0.012, "#c8b48a", M.wood);
    this.card(g, x, y, z, w, 0.12);
  }
  board(t: Trade, k: number, x: number, y: number, z: number, w: number, h: number, lit = 1, both = false) {
    this.o.boards.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], lit ? "#ff0000" : "#300000", 0, boardRect(t, k), false);
    if (both) this.o.boards.quad([x + w / 2, y, z - 0.08], [x - w / 2, y, z - 0.08], [x - w / 2, y + h, z - 0.08], [x + w / 2, y + h, z - 0.08], "#ff0000", 0, boardRect(t, k), false);
  }
  /** 벽에서 튀어나온 네모 간판 (통로를 따라 걸으며 보임) */
  hang(t: Trade, x: number, y: number, z: number, a = 0.62) {
    const u = hangRect(t), B = this.o.boards;
    this.o.bits.box(x, y - 0.02, z, 0.1, a + 0.04, a + 0.04, "#e8e4da", M.paint, true);
    this.o.bits.bar([x, y + a + 0.06, z - a / 2 - 0.12], [x, y + a + 0.06, z + a / 2], 0.012, "#8a8e92");
    for (const s of [1, -1]) B.quad([x + 0.056 * s, y, z + (a / 2) * s], [x + 0.056 * s, y, z - (a / 2) * s], [x + 0.056 * s, y + a, z - (a / 2) * s], [x + 0.056 * s, y + a, z + (a / 2) * s], "#ff0000", 0, u);
  }
  /** 서서 파는 사람 (가게 앞선 안쪽) */
  vendor(x: number, z: number, face = 0, k?: string) {
    const [X, Z] = this.W(x, z);
    this.o.folk.push({ k: k ?? this.pick(["p_v_aunt", "p_v_aunt", "p_v_uncle", "p_v_cook"]), x: X, y: this.b.y, z: Z, ry: this.b.ry + face, s: 0.95 + this.next() * 0.08, seed: this.next(), r: 0 });
  }
  /** 구경하는 손님 */
  shopper(x: number, z: number, face = Math.PI) {
    const [X, Z] = this.W(x, z);
    this.o.folk.push({ k: this.pick(SHOPPERS), x: X, y: this.b.y, z: Z, ry: this.b.ry + face + (this.next() - 0.5) * 0.7, s: 0.93 + this.next() * 0.12, seed: this.next(), r: 0.26 });
  }
  sitter(x: number, z: number, face: number) {
    const [X, Z] = this.W(x, z);
    this.o.folk.push({ k: this.pick(SITTERS), x: X, y: this.b.y, z: Z, ry: this.b.ry + face + (this.next() - 0.5) * 0.25, s: 0.96 + this.next() * 0.08, seed: this.next(), r: 0.24 });
  }
  puff(x: number, y: number, z: number, s = 0.5) {
    const [X, Z] = this.W(x, z);
    this.o.puffs.push({ x: X, y: this.b.y + y, z: Z, s });
  }
  bulb(x: number, y: number, z: number, top: number) {
    this.o.bits.bulb(x, y, z, 0.05);
    this.o.bits.box(x, y + 0.05, z, 0.05, 0.06, 0.05, "#2a2a2a");
    this.o.bits.box(x, y + 0.1, z, 0.012, Math.max(0.02, top - y - 0.1), 0.012, "#1a1a1a");
  }
  /** 갓 씌운 전등 */
  shade(x: number, y: number, z: number, top: number, col = "#c8281c") {
    const B = this.o.bits;
    B.cyl(x, y, z, 0.19, 0.05, 0.13, col, M.plastic, 10);
    B.box(x, y - 0.012, z, 0.17, 0.012, 0.17, "#fff0cc", M.lamp, true, 0.7);
    B.box(x, y + 0.13, z, 0.012, Math.max(0.02, top - y - 0.13), 0.012, "#1a1a1a");
  }
  table(x: number, z: number, w: number, d: number, h: number, col = "#b9bdc0", m: number = M.steel, skirt?: string) {
    const B = this.o.bits;
    B.box(x, h - 0.04, z, w, 0.04, d, col, m, true);
    if (skirt) B.box(x, 0.02, z, w - 0.04, h - 0.06, d - 0.05, skirt, M.cloth);
    else {
      for (const i of [-1, 1]) for (const j of [-1, 1]) B.box(x + i * (w / 2 - 0.04), 0, z + j * (d / 2 - 0.04), 0.035, h - 0.04, 0.035, "#7e8488", M.steel);
      B.box(x, 0.16, z, w - 0.08, 0.02, d - 0.08, col, m);
    }
  }
  stool(x: number, z: number, col = "#c8281c") {
    this.o.bits.cyl(x, 0, z, 0.16, 0.125, 0.44, col, M.plastic, 8);
  }
  pot(x: number, y: number, z: number, r: number, h: number, soup = "#c9b48a", col = "#c6cacc") {
    this.o.bits.cyl(x, y, z, r, r, h, col, M.steel, 12, true);
    this.o.bits.cyl(x, y + 0.02, z, r * 0.95, r * 0.95, h * 0.82, soup, M.broth, 12);
    this.puff(x, y + h, z, 0.45 + r);
  }
  /** 벽 선반: 앞을 보고 선 물건 판을 층층이 */
  shelf(g: Good | Good[], x: number, z: number, w: number, y0: number, y1: number, n: number, e: Partial<Tray> = {}, col = "#cfc6b4") {
    const B = this.o.bits, H = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const G = Array.isArray(g) ? g[(i + this.b.k) % g.length] : g;
      B.box(x, y0 + i * H, z, w, 0.03, 0.3, col, M.wood, true);
      B.quad([x - w / 2, y0 + i * H + 0.03, z], [x + w / 2, y0 + i * H + 0.03, z], [x + w / 2, y0 + (i + 1) * H, z], [x - w / 2, y0 + (i + 1) * H, z], GOODS[G][3], M.paint, [0, 0, w, H]);
      this.tray(G, x, y0 + i * H + H / 2 + 0.015, z + 0.015, w * 0.98, H - 0.05, Math.PI / 2, e);
    }
  }
}

const GREEN = "#2f7d3a", RED = "#c22a1e", BLUE = "#2a5fa8", FOAM = "#f1f2ef", STEEL = "#c4c8ca", CRATE = ["#d9c23a", "#2f7d3a", "#2a5fa8", "#d8d2c2", "#b03028"];
const VEG: Good[] = ["cabbage", "radish", "greens", "daepa", "onion", "potato", "carrot", "cucumber", "chili", "mushroom", "greens", "tofu", "garlic"];
const FRUIT: Good[] = ["apple", "pear", "tangerine", "persimmon", "grape", "banana", "strawberry", "hallabong", "apple", "tangerine"];
const FISH: Good[] = ["godeungeo", "galchi", "gwangeo", "ureok", "ojingeo", "godeungeo", "saeu", "jogae", "muneo", "crab"];
const BAN: Good[] = ["kimchi", "muchim", "namul", "jorim", "jeotgal", "kimchi", "myeolchi", "muchim", "gim"];
const GRAIN: Good[] = ["rice", "beans", "redbean", "mixgrain", "daechu", "nuts", "rice", "beans"];
const DRY: Good[] = ["myeolchi", "dried_squid", "bugeo", "gim", "myeolchi", "saeu", "nuts"];

/** 내민 진열 (z 0 ~ d), 너비 w */
export function display(q: Stall, t: Trade, w: number, d: number) {
  const B = q.bits, W = w - 0.14, n = (step: number) => Math.max(1, Math.round(W / step));
  const cols = (step: number) => {
    const k = n(step), u = W / k;
    return Array.from({ length: k }, (_, i) => [-W / 2 + (i + 0.5) * u, u * 0.95] as const);
  };
  if (d < 0.45) {
    // 좁은 길: 문 앞에 상자 한 줄
    if (["fabric", "hanbok", "bed", "clothes", "bags"].includes(t)) return;
    const L = t === "fish" || t === "crab" ? FISH : t === "fruit" || t === "tangerine" ? FRUIT : t === "banchan" ? BAN : t === "grain" || t === "chili" ? GRAIN : t === "dryfish" ? DRY : t === "veg" ? VEG : null;
    if (L) for (const [x, u] of cols(0.6)) q.bin(q.pick(L), x, 0.3, 0.0, u, 0.42, 0.24, q.pick(CRATE), M.crate, 0.3);
    return;
  }
  switch (t) {
    case "veg":
    case "fruit":
    case "tangerine": {
      const L = t === "veg" ? VEG : t === "fruit" ? FRUIT : (["tangerine", "hallabong", "tangerine", "hallabong", "tangerine", "apple"] as Good[]);
      const rows = d > 1.0 ? 3 : 2, wood = q.h(3) < 0.4;
      for (let r = 0; r < rows; r++) {
        const z = 0.18 + r * 0.42, y = 0.82 - r * 0.27, c = wood ? "#b8925c" : q.h(4) < 0.5 ? "#4a8f4a" : q.pick(CRATE);
        B.box(0, 0, z - 0.02, W, y - 0.02, 0.36, "#4a5248", M.cloth);
        for (const [x, u] of cols(0.56 + q.next() * 0.1)) {
          const g = q.pick(L);
          q.bin(g, x, y, z, u, 0.42, 0.15, c, wood ? M.wood : M.crate, 0.24, { dome: 0.05 });
          if (q.next() < 0.7) q.tag(g, x + (q.next() - 0.5) * 0.2, y + 0.24, z - 0.05);
        }
      }
      // 앞줄: 빨간 소쿠리
      const z = 0.18 + rows * 0.42 - 0.02;
      if (z + 0.17 < d + 0.12) for (const [x] of cols(0.4)) if (q.next() < 0.85) q.tub(q.pick(L), x, 0.14 + 0.05 * q.next(), z, 0.17, 0.1, q.pick([RED, RED, GREEN, "#e0a030"]));
      if (z + 0.17 < d + 0.12) B.box(0, 0, z, W, 0.13, 0.36, "#7a6a50", M.wood);
      break;
    }
    case "fish":
    case "crab": {
      const cr = t === "crab", tank = q.h(5) < (cr ? 0.95 : 0.4);
      if (tank) {
        const w2 = cr ? W : W * 0.42, x0 = cr ? 0 : -W / 2 + w2 / 2, dz = Math.min(0.7, d - 0.1), z0 = 0.05 + dz / 2, L = cr ? 3 : 2;
        B.box(x0, 0, z0, w2, 0.3, dz, "#3a5a78", M.paint);
        for (let i = 0; i < L; i++) {
          const y = 0.3 + i * 0.5, k = Math.max(1, Math.round(w2 / 0.95)), u = w2 / k;
          for (let j = 0; j < k; j++) {
            const x = x0 - w2 / 2 + (j + 0.5) * u, c = "#" + ((20 + Math.floor(q.next() * 80)) << 16).toString(16).padStart(6, "0");
            B.quad([x - u / 2 + 0.02, y, z0 + dz / 2], [x + u / 2 - 0.02, y, z0 + dz / 2], [x + u / 2 - 0.02, y + 0.44, z0 + dz / 2], [x - u / 2 + 0.02, y + 0.44, z0 + dz / 2], c, M.tank, [0, 0, 1, 0.6]);
          }
          B.quad([x0 + w2 / 2, y, z0 + dz / 2], [x0 + w2 / 2, y, z0 - dz / 2], [x0 + w2 / 2, y + 0.44, z0 - dz / 2], [x0 + w2 / 2, y + 0.44, z0 + dz / 2], "#320000", M.tank, [0, 0, 0.8, 0.6]);
          B.quad([x0 - w2 / 2, y, z0 - dz / 2], [x0 - w2 / 2, y, z0 + dz / 2], [x0 - w2 / 2, y + 0.44, z0 + dz / 2], [x0 - w2 / 2, y + 0.44, z0 - dz / 2], "#500000", M.tank, [0, 0, 0.8, 0.6]);
          B.box(x0, y + 0.44, z0, w2 + 0.04, 0.06, dz + 0.04, "#c9ced2", M.steel, true);
          for (let j = 0; j <= k; j++) B.box(x0 - w2 / 2 + j * u, y, z0 + dz / 2, 0.035, 0.44, 0.03, "#aab0b4", M.steel);
        }
        B.bar([x0 - w2 / 2 + 0.1, 0.3 + L * 0.5, z0], [x0 - w2 / 2 + 0.1, 2.5, z0 - 0.3], 0.02, "#d8d8d0", M.plastic);
        if (cr && d > 1.0) for (const [x] of cols(0.62)) q.tub(q.pick(["crab", "jogae", "meongge", "muneo", "crab"]), x, 0, d - 0.18, 0.25, 0.16, q.pick([RED, BLUE, RED]));
        if (cr) break;
      }
      const x0 = tank ? W * 0.23 : 0, w2 = tank ? W * 0.54 : W, k = Math.max(1, Math.round(w2 / 0.6)), u = w2 / k;
      B.box(x0, 0, 0.42, w2, 0.55, 0.7, q.pick(["#a8b4ba", "#2f6a94", "#b8bcb8"]), M.tile);
      B.quad([x0 - w2 / 2, 0.55, 0.77], [x0 + w2 / 2, 0.55, 0.77], [x0 + w2 / 2, 0.78, 0.07], [x0 - w2 / 2, 0.78, 0.07], STEEL, M.steel, [0, 0, w2, 0.7]);
      for (let i = 0; i < k; i++)
        for (const j of [0, 1]) {
          const x = x0 - w2 / 2 + (i + 0.5) * u, g = q.pick(FISH);
          q.bin(g, x, 0.68 - j * 0.12, 0.24 + j * 0.36, u * 0.94, 0.34, 0.13, FOAM, M.foam, 0.32);
          if (q.next() < 0.6) q.tag(g, x, 0.9 - j * 0.12, 0.2 + j * 0.36, 0.2);
        }
      if (d > 0.95) for (const [x] of cols(0.52)) if (q.next() < 0.8) q.tub(q.pick(["jogae", "saeu", "meongge", "ojingeo", "jogae", "muneo"]), x, 0, 0.98, 0.2, 0.12, q.pick([RED, RED, BLUE, "#e8e8e2"]));
      break;
    }
    case "dryfish": {
      for (let r = 0; r < (d > 0.9 ? 2 : 1); r++) {
        const z = 0.24 + r * 0.46, y = 0.72 - r * 0.24;
        B.box(0, 0, z, W, y, 0.44, "#8a6a42", M.wood);
        for (const [x, u] of cols(0.5)) {
          const g = q.pick(DRY);
          q.bin(g, x, y, z, u, 0.44, 0.1, q.pick(["#e8e2d2", "#c89a5c", "#e8e2d2"]), M.paper, 0.22, { dome: 0.06 });
          if (q.next() < 0.75) q.tag(g, x, y + 0.2, z - 0.04, 0.2);
        }
      }
      B.bar([-W / 2, 2.32, 0.15], [W / 2, 2.32, 0.15], 0.014, "#8a8e92");
      for (const [x, u] of cols(0.75)) q.tray("dryfish_row", x, 2.02, 0.16, u * 0.9, 0.52, Math.PI / 2, { amp: 1.4 });
      break;
    }
    case "grain":
    case "chili": {
      const L: Good[] = t === "grain" ? GRAIN : ["gochu", "gochugaru", "garlic", "gochu", "chili", "garlic"];
      for (let r = 0; r < Math.floor((d + 0.1) / 0.4); r++) {
        const y = 0.36 - r * 0.17;
        if (y > 0) B.box(0, 0, 0.2 + r * 0.4, W, y, 0.4, "#7a5c38", M.wood);
        for (const [x] of cols(0.42)) {
          const g = q.pick(L);
          q.tub(g, x, Math.max(0, y), 0.2 + r * 0.4, 0.19, 0.24, t === "grain" ? q.pick(["#d8c8a4", "#cdb88c", "#e6e0d0"]) : q.pick(["#d8d2c4", "#c8281c", "#d8d2c4"]), M.cloth, { dome: 0.08 });
          if (q.next() < 0.6) q.tag(g, x, Math.max(0, y) + 0.36, 0.16 + r * 0.4, 0.18);
        }
      }
      break;
    }
    case "banchan": {
      const L = q.h(6) < 0.3 ? (["jeotgal", "kimchi", "jeotgal", "kimchi", "jeotgal"] as Good[]) : BAN;
      B.box(0, 0, 0.46, W, 0.62, 0.78, q.pick(["#a9afb0", "#8c2a22", "#2f5a48", "#b8a06a"]), q.h(7) < 0.4 ? M.steel : M.cloth);
      for (let r = 0; r < 3; r++)
        for (const [x, u] of cols(0.38)) {
          const g = q.pick(L);
          q.bin(g, x, 0.84 - r * 0.1, 0.18 + r * 0.27, u * 0.96, 0.25, 0.09, STEEL, M.steel, 0.3, { dome: 0.045 });
          if (r === 0 && q.next() < 0.6) q.card(g, x, 1.0, 0.06, 0.2);
        }
      break;
    }
    case "tteok": {
      B.box(0, 0, 0.36, W, 0.72, 0.62, q.pick(["#d8b0a8", "#e0d4b8", "#a83a4a"]), M.cloth);
      const L: Good[] = ["songpyeon", "injeolmi", "packs", "injeolmi", "packs", "songpyeon"];
      for (let r = 0; r < 2; r++) for (const [x, u] of cols(0.46)) {
        const g = q.pick(L);
        q.bin(g, x, 0.8 - r * 0.08, 0.2 + r * 0.31, u * 0.94, 0.28, 0.05, "#e9e4d6", M.wood, 0.2, { dome: 0.03 });
        if (q.next() < 0.5) q.card(g, x, 0.92, 0.06, 0.2);
      }
      break;
    }
    case "meat": {
      B.box(0, 0, 0.34, W, 0.62, 0.62, "#eceeee", M.panel);
      for (const [x, u] of cols(0.5)) for (const r of [0, 1]) q.bin("meat", x, 0.7 - r * 0.07, 0.18 + r * 0.3, u * 0.95, 0.28, 0.05, "#e8e8e8", M.steel, 0.25);
      B.box(0, 1.16, 0.32, W, 0.035, 0.6, "#dfe4e6", M.steel, true);
      B.box(0, 1.13, 0.55, W - 0.1, 0.03, 0.05, "#ffb8b0", M.led, true);
      for (const x of [-W / 2 + 0.02, W / 2 - 0.02]) B.box(x, 0.62, 0.33, 0.03, 0.55, 0.6, "#cfd4d6", M.steel);
      for (const [x] of cols(0.9)) q.shade(x, 2.0, 0.3, 2.72);
      break;
    }
    case "jeon": {
      // 번철(무쇠판) + 수북이 쌓은 부침개 + 녹두 가는 맷돌
      q.table(0, 0.42, W, 0.76, 0.78, "#c4c8ca");
      const g0 = -W * 0.2;
      B.box(g0, 0.78, 0.44, W * 0.52, 0.07, 0.66, "#1a1918", M.iron);
      q.tray("bindaetteok", g0, 0.856, 0.44, W * 0.48, 0.6, 0, { amp: 0.7 });
      q.puff(g0, 0.95, 0.4, 0.8);
      const x1 = W * 0.28;
      q.bin("bindaetteok", x1, 0.78, 0.24, W * 0.36, 0.34, 0.22, STEEL, M.steel, 0.15, { dome: 0.05, amp: 0.45 });
      q.bin("jeon", x1, 0.78, 0.6, W * 0.36, 0.32, 0.1, "#d8c090", M.wicker, 0.2, { dome: 0.06 });
      q.card("bindaetteok", x1, 1.12, 0.1, 0.34);
      if (d > 0.95) {
        for (const [y, r] of [[0.32, 0.23], [0.5, 0.21]] as const) B.cyl(W * 0.33, y, 0.98, r, r, 0.15, "#8e8c86", M.stone, 12, false, "#d8c878");
        B.cyl(W * 0.33, 0, 0.98, 0.3, 0.3, 0.32, "#8a2a22", M.plastic, 12, false, "#d9ca7c");
      }
      break;
    }
    case "gimbap":
    case "sundae":
    case "yukhoe": {
      q.table(0, 0.4, W, 0.72, 0.8, t === "yukhoe" ? "#e8eaea" : "#c4c8ca", M.steel, t === "yukhoe" ? "#b01c22" : undefined);
      const L: Good[] = t === "gimbap" ? ["gimbap", "gimbap", "eomuk", "tteokbokki"] : t === "sundae" ? ["sundae", "jokbal", "sundae", "jokbal"] : ["yukhoe", "muneo", "yukhoe", "namul"];
      cols(0.62).forEach(([x, u], i) => {
        const g = L[i % L.length];
        q.bin(g, x, 0.8, 0.26, u * 0.94, 0.4, 0.1, STEEL, M.steel, 0.12, { dome: 0.12 });
        q.bin(L[(i + 1) % L.length], x, 0.8, 0.6, u * 0.9, 0.24, 0.05, "#e6e2d6", M.plastic, 0.1, { dome: 0.04 });
        if (i % 2 === 0) q.card(g, x, 1.06, 0.1, 0.3);
      });
      if (t === "sundae") q.puff(-W * 0.25, 1.0, 0.25, 0.7);
      break;
    }
    case "noodle": {
      q.table(0, 0.38, W, 0.66, 0.8);
      q.pot(-W * 0.3, 0.8, 0.36, 0.27, 0.3, "#d8c8a0");
      q.pot(-W * 0.3 + 0.62, 0.8, 0.36, 0.24, 0.26, "#c09a5a");
      for (let i = 0; i < 4; i++) B.cyl(W * 0.22 + (i % 2) * 0.2, 0.8, 0.24 + (i >> 1) * 0.24, 0.05, 0.085, 0.3, "#eceae2", M.plastic, 8);
      q.bin("mandu", W * 0.4, 0.8, 0.36, 0.42, 0.5, 0.06, "#e0dccf", M.wood, 0.1);
      q.card("mandu", -W * 0.05, 1.22, 0.06, 0.34);
      break;
    }
    case "bunsik": {
      q.table(0, 0.42, W, 0.76, 0.8, "#c4c8ca", M.steel, "#c8281c");
      const L: Good[] = ["tteokbokki", "eomuk", "sundae", "twigim"];
      cols(0.6).forEach(([x, u], i) => {
        const g = L[i % 4];
        q.bin(g, x, 0.8, 0.44, u * 0.95, 0.66, 0.1, STEEL, M.steel, 0.06, { dome: g === "twigim" ? 0.12 : 0.02 });
        if (g !== "twigim") q.puff(x, 0.95, 0.4, 0.6);
        q.card(g, x, 1.14, 0.08, 0.26);
      });
      break;
    }
    case "fried": {
      q.table(0, 0.4, W, 0.72, 0.8, "#c4c8ca", M.steel, "#d8a01c");
      cols(0.62).forEach(([x, u], i) => {
        const g: Good = i % 2 ? "twigim" : "dakgangjeong";
        q.bin(g, x, 0.8, 0.38, u * 0.95, 0.6, 0.12, STEEL, M.steel, 0.18, { dome: 0.16 });
        q.card(g, x, 1.16, 0.06, 0.28);
      });
      q.puff(0, 1.05, 0.2, 0.6);
      break;
    }
    case "mandu": {
      q.table(0, 0.4, W, 0.72, 0.62);
      for (const [i, x] of [-W * 0.3, W * 0.02].entries()) {
        for (let j = 0; j < 4 + i; j++) B.cyl(x, 0.62 + j * 0.13, 0.36, 0.3, 0.3, 0.12, j % 2 ? "#c9cdce" : "#d9dcdc", M.steel, 14);
        q.puff(x, 0.62 + (4 + i) * 0.13, 0.36, 1.1);
      }
      q.bin("mandu", W * 0.34, 0.62, 0.38, W * 0.3, 0.6, 0.16, "#d8c8a0", M.wicker, 0.18, { dome: 0.05 });
      q.card("mandu", W * 0.34, 1.0, 0.06, 0.3);
      break;
    }
    case "hotteok": {
      q.table(0, 0.42, W, 0.76, 0.8, "#c4c8ca", M.steel, "#e0a01c");
      B.box(-W * 0.18, 0.8, 0.46, W * 0.5, 0.05, 0.6, "#26221e", M.iron);
      q.tray("hotteok", -W * 0.18, 0.856, 0.46, W * 0.46, 0.54, 0);
      q.puff(-W * 0.18, 0.95, 0.4, 0.7);
      q.bin("bread", W * 0.3, 0.8, 0.44, W * 0.34, 0.6, 0.12, "#d8c090", M.wicker, 0.2, { dome: 0.1 });
      q.card("hotteok", -W * 0.2, 1.12, 0.06, 0.34);
      q.card("bread", W * 0.3, 1.14, 0.06, 0.26);
      break;
    }
    case "fabric": {
      // 포목: 낮은 마루에 접은 원단 더미
      B.box(0, 0, 0.36, W, 0.5, 0.68, "#6a4a2c", M.wood);
      for (const [x, u] of cols(0.7)) {
        const h = 0.18 + q.next() * 0.3;
        q.bin("bolts", x, 0.5, 0.34, u * 0.96, 0.6, h, q.pick(["#a83a5a", "#3a5a8c", "#c8a040", "#e8e0d0"]), M.cloth, 0.06);
      }
      break;
    }
    case "hanbok": {
      B.box(0, 0, 0.26, W, 0.42, 0.48, "#7a4a30", M.wood);
      for (const [x, u] of cols(0.9)) q.bin("bolts", x, 0.42, 0.26, u * 0.92, 0.42, 0.12 + q.next() * 0.12, q.pick(["#d86a8a", "#e8d8a0", "#7ab0c8"]), M.cloth, 0.05);
      break;
    }
    case "bed": {
      for (const [x, u] of cols(0.95)) {
        const h = 0.55 + q.next() * 0.5;
        B.box(x, 0, 0.4, u * 0.94, h, 0.74, GOODS.blankets[3], M.cloth);
        q.tray("blankets", x, h / 2, 0.79, u * 0.92, h, Math.PI / 2, { amp: 0.7 });
        q.tray("bolts", x, h + 0.01, 0.4, u * 0.9, 0.7, 0.03, { amp: 0.8 });
      }
      break;
    }
    case "clothes": {
      const rail = d > 0.75;
      if (rail) {
        const z = 0.24;
        for (const x of [-W / 2 + 0.03, W / 2 - 0.03]) B.box(x, 0, z, 0.03, 1.72, 0.03, "#b0b4b6", M.steel);
        B.bar([-W / 2, 1.7, z], [W / 2, 1.7, z], 0.014, "#c8ccce");
        for (const [x, u] of cols(1.0)) {
          B.box(x, 0.78, z, u * 0.96, 0.88, 0.2, GOODS.hanging[3], M.cloth);
          q.tray("hanging", x, 1.2, z + 0.11, u * 0.96, 0.92, Math.PI / 2, { amp: 1 });
        }
      }
      if (d > 0.9 || !rail) {
        const z = rail ? 0.74 : 0.3;
        q.table(0, z, W, 0.56, 0.6, "#d8d2c4", M.wood, q.pick(["#3a4a6a", "#8a2a3a", "#e0dccf"]));
        for (const [x, u] of cols(0.8)) q.tray(q.pick(["clothes", "socks", "clothes"]), x, 0.61, z, u, 0.54, 0.1, { dome: 0.12 });
        q.tag(q.pick(["clothes", "socks"]), W * (q.next() - 0.5) * 0.6, 0.86, z - 0.12, 0.3);
      }
      break;
    }
    case "shoes": {
      for (let r = 0; r < Math.floor(d / 0.32); r++) {
        const z = 0.18 + r * 0.32, y = 0.86 - r * 0.24;
        B.box(0, 0, z, W, y, 0.32, "#4a4e54", M.paint);
        for (const [x, u] of cols(0.8)) q.tray(q.pick(["shoes", "shoes", "socks"]), x, y + 0.02, z, u, 0.32, 0.4);
      }
      break;
    }
    case "bags": {
      q.table(0, 0.4, W, 0.7, 0.62, "#d8d2c4", M.wood, "#3a3430");
      for (const [x, u] of cols(0.9)) q.tray("bags", x, 0.64, 0.4, u, 0.68, 0.18, { dome: 0.1 });
      B.bar([-W / 2, 2.2, 0.2], [W / 2, 2.2, 0.2], 0.014, "#8a8e92");
      for (const [x, u] of cols(0.95)) q.tray("bags", x, 1.78, 0.22, u * 0.9, 0.78, Math.PI / 2, { amp: 1.6 });
      break;
    }
    case "kitchen": {
      for (let r = 0; r < 2; r++) {
        const z = 0.26 + r * 0.44, y = 0.6 - r * 0.35;
        B.box(0, 0, z, W, y, 0.44, "#6a5a44", M.wood);
        for (const [x, u] of cols(0.42)) {
          // 쌓은 대접·접시·냄비
          const R = Math.min(0.17, u * 0.42), n = 3 + Math.floor(q.next() * 6), c = q.pick(["#e9e6de", "#e9e6de", "#c9ccd0", "#d9b44a", "#8aa3b8", "#5a3a2a", "#c9ccd0", "#b8543a"]), st = c === "#c9ccd0" || c === "#d9b44a";
          if (q.next() < 0.22) q.tray("pots", x, y + 0.02, z, u * 0.96, 0.42, 0.15, { dome: 0.03, amp: 0.4 });
          else for (let i = 0; i < n; i++) B.cyl(x, y + 0.01 + i * 0.045, z, R * 0.62, R, 0.04, c, st ? M.steel : M.panel, 8, i < n - 1);
        }
      }
      for (let i = 0; i < 5; i++) {
        const x = (q.next() - 0.5) * W * 0.9;
        B.cyl(x, 0, d - 0.12, 0.17, 0.21, 0.2 + 0.25 * q.next(), q.pick(["#b9bdc0", RED, BLUE, "#d8b080", "#b9bdc0"]), q.next() < 0.5 ? M.steel : M.plastic, 10, true);
      }
      break;
    }
    case "flower": {
      for (let r = 0; r < 3; r++) for (const [x] of cols(0.42)) {
        const y = 0.5 - r * 0.22;
        if (y > 0.1) B.box(x, 0, 0.2 + r * 0.38, 0.42, y, 0.38, "#4a5a48", M.wood);
        B.cyl(x, Math.max(0, y), 0.2 + r * 0.38, 0.1, 0.15, 0.24, q.pick(["#8a5a3a", "#2a2a2a", "#c86a4a"]), M.plastic, 8);
        q.tray("flowers", x, Math.max(0, y) + 0.36, 0.2 + r * 0.38, 0.4, 0.4, 0.3, { round: true, dome: 0.16, amp: 2.2 });
      }
      break;
    }
    default: {
      // 과자·잡화
      for (let r = 0; r < Math.max(2, Math.floor(d / 0.36)); r++) {
        const z = 0.2 + r * 0.36, y = 0.8 - r * 0.24;
        B.box(0, 0, z, W, Math.max(0.05, y - 0.02), 0.36, "#c8a060", M.wood);
        for (const [x, u] of cols(0.62)) q.bin(q.pick(["snacks", "snacks", "packs", "jars", "nuts"]), x, Math.max(0.05, y), z, u * 0.95, 0.34, 0.12, q.pick(CRATE), M.crate, 0.32);
      }
      q.tag("snacks", 0, 1.1, 0.1, 0.3);
    }
  }
}

/** 가게 벽 물건: 뒷벽(z 0)이나 옆 칸막이에 기대어. side면 칸막이 (통로를 따라 걸을 때 가장 잘 보이는 벽) */
function inside(q: Stall, t: Trade, w: number, side = false) {
  const W = w - 0.1, z = 0.18, B = q.bits;
  switch (t) {
    case "fabric": q.shelf("bolts", 0, z, W, 0.3, 2.5, 3); break;
    case "hanbok":
      q.tray("hanbok", 0, 1.35, z, W, 2.0, Math.PI / 2, { amp: 1.2 });
      B.box(0, 2.36, z, W, 0.03, 0.05, "#c8b070", M.wood);
      break;
    case "bed": q.shelf("blankets", 0, z, W, 0.1, 2.5, 3); break;
    case "clothes": for (const y of [0.95, 1.95]) q.tray("hanging", 0, y, z, W, 0.95, Math.PI / 2, { amp: 1.2 }); break;
    case "shoes": q.shelf("shoes", 0, z, W, 0.2, 2.5, 4); break;
    case "bags": q.shelf("bags", 0, z, W, 0.4, 2.5, 2, { amp: 1.4 }); break;
    case "kitchen": q.shelf("pots", 0, z, W, 0.2, 2.5, 4, { amp: 0.4 }); break;
    case "snack": case "tangerine": q.shelf(["snacks", "packs", "snacks"], 0, z, W, 0.2, 2.5, 4); break;
    case "grain": case "chili": q.shelf(["jars", "mixgrain", "jars"], 0, z, W, 0.2, 2.5, 4); break;
    case "dryfish": q.shelf(["gim", "packs", "dryfish_row"], 0, z, W, 0.2, 2.5, 3); break;
    case "flower": q.shelf("flowers", 0, z, W, 0.3, 2.3, 3, { amp: 2 }); break;
    case "banchan": case "tteok": case "meat": case "veg": case "fruit": case "fish": case "crab": {
      const f = t === "fish" || t === "crab";
      if (side) {
        // 상자 더미와 벽에 붙인 값 적은 종이
        for (let i = 0; i < 9; i++) B.box(((i % 3) - 1) * W * 0.32 + (q.next() - 0.5) * 0.08, Math.floor(i / 3) * 0.31, z + 0.02, W * 0.3, 0.3, 0.36, f ? FOAM : q.pick(["#c49a62", "#b98d54", "#d0a870", "#2a5fa8", "#d9c23a"]), f ? M.foam : q.next() < 0.7 ? M.paper : M.crate);
        const G: Good[] = f ? ["godeungeo", "galchi", "ojingeo", "crab"] : t === "meat" ? ["meat"] : t === "banchan" ? ["kimchi", "jeotgal", "namul"] : t === "tteok" ? ["songpyeon", "injeolmi"] : ["apple", "cabbage", "tangerine", "onion"];
        for (let i = 0; i < 3; i++) if (q.next() < 0.7) q.card(q.pick(G), (i - 1) * W * 0.32, 2.05, 0.03, W * 0.28, 0);
        if (f) for (let i = 0; i < 3; i++) B.box((i - 1) * W * 0.3, 0.93 + 0.3 * Math.floor(q.next() * 2), z, 0.5, 0.29, 0.38, FOAM, M.foam, false, (q.next() - 0.5) * 0.2);
        else q.shelf(q.pick([["jars", "packs"], ["packs", "jars"], ["jars", "snacks"]] as Good[][]), 0, z, W, 1.0, 1.9, 2);
        break;
      }
      // 냉장고 + 상자 더미
      const x = (q.h(21) < 0.5 ? -1 : 1) * (W / 2 - 0.55);
      B.box(x, 0.02, z + 0.12, 1.0, 2.0, 0.56, "#dfe3e4", M.paint);
      B.quad([x - 0.45, 0.4, z + 0.41], [x + 0.45, 0.4, z + 0.41], [x + 0.45, 1.75, z + 0.41], [x - 0.45, 1.75, z + 0.41], "#8fb0b8", M.led);
      q.tray(t === "meat" ? "meat" : t === "fish" || t === "crab" ? "packs" : "jars", x, 1.08, z + 0.42, 0.86, 1.28, Math.PI / 2, { tint: [0.8, 0.86, 0.9] });
      for (let i = 0; i < 7; i++) B.box(-x + (q.next() - 0.5) * (W - 1.5), (i % 3) * 0.3, z + 0.05 + 0.1 * (i > 3 ? 1 : 0), 0.52, 0.29, 0.4, f ? FOAM : q.pick(["#c49a62", "#b98d54", "#d0a870"]), f ? M.foam : M.paper);
      break;
    }
    default: {
      // 먹거리집: 차림표·탁자
      for (let i = 0; i < 4; i++) q.card((["bindaetteok", "mandu", "sundae", "jokbal", "yukhoe", "gimbap"] as Good[])[Math.floor(q.next() * 6)], -W / 2 + ((i + 0.5) * W) / 4, 1.78, z - 0.14, W / 4.4, 0, 1);
      for (let i = 0; i < 3; i++) if (q.next() < 0.8) q.card(q.pick(["bindaetteok", "mandu", "sundae", "tteokbokki", "yukhoe", "gimbap"]), -W / 2 + ((i + 0.5) * W) / 3, 1.28, z - 0.15, W / 3.6, 0, 0);
      B.box(0, 0.02, z + 0.15, W * 0.9, 0.86, 0.5, "#c4c8ca", M.steel);
      if (side) break;
      B.box(W * 0.25, 0.88, z + 0.15, 0.4, 0.5, 0.4, "#d8dcdc", M.steel);
      for (let i = 0; i < 3; i++) B.cyl(-W * 0.3 + i * 0.3, 0.88, z + 0.15, 0.12, 0.12, 0.2, "#c9b060", M.steel, 8);
    }
  }
}
const FOOD = new Set<Trade>(["jeon", "gimbap", "sundae", "yukhoe", "noodle", "bunsik", "fried", "mandu", "hotteok"]);
const AWN = ["#b8281c", "#2a6a3a", "#2a5a9a", "#c87a1c", "#b8281c", "#8a2a4a"];

/** 양옆 가게 한 칸. up: 앞선 위로 올라가는 벽 높이, open: 지붕 없는 시장 */
export function shop(o: Ctx, b: Bay, y: number, up: number, style: { rib: string; open: boolean; hall: boolean; can?: string; para?: boolean }) {
  const q = new Stall(o, { x: b.x, y, z: b.z, ry: b.ry, k: b.k }), B = o.bits, { w, D, disp, trade: t } = b;
  const C = style.hall ? 2.75 : 2.95;
  const wall = q.pick(["#cfc4ab", "#c2c6c0", "#d6ccb2", "#b7bdba", "#c9b48f", "#d8d4c8"]);
  // 가게 속: 뒷벽·칸막이·천장
  B.quad([-w / 2, 0, -D + 0.02], [w / 2, 0, -D + 0.02], [w / 2, C, -D + 0.02], [-w / 2, C, -D + 0.02], wall, ["fish", "crab", "meat", "banchan"].includes(t) ? M.tile : M.panel, [0, 0, w, C]);
  B.quad([-w / 2, C, 0.05], [-w / 2, C, -D], [w / 2, C, -D], [w / 2, C, 0.05], "#e4e2da", M.panel, [0, 0, D, w]);
  const side = (x: number, s: number) => B.quad([x, 0, s > 0 ? -D : 0.02], [x, 0, s > 0 ? 0.02 : -D], [x, C, s > 0 ? 0.02 : -D], [x, C, s > 0 ? -D : 0.02], wall, M.panel, [0, 0, D, C]);
  side(-w / 2 + 0.02, 1);
  side(w / 2 - 0.02, -1);
  for (const x of [-w / 2, w / 2]) B.box(x, 0, 0.0, 0.09, C, 0.09, q.pick(["#c9cdd0", "#b8bcc0", style.rib]), M.paint);
  if (b.l) side(-w / 2 - 0.045, -1);
  if (b.r) side(w / 2 + 0.045, 1);
  for (const [f, s] of [[b.l, -1], [b.r, 1]] as const) {
    if (!f || D < 0.8) continue;
    const [X, Z] = q.W(s * (w / 2 + 0.05), -D / 2), e = new Stall(o, { x: X, z: Z, y, ry: b.ry + (s * Math.PI) / 2, k: b.k * 7 + s });
    e.board(t, Math.floor(e.h(1) * 4), 0, 2.2, 0.03, Math.min(2.4, D * 0.94), Math.min(2.4, D * 0.94) / 5.2, 0);
    const g: Good[] = ["bindaetteok", "mandu", "apple", "kimchi", "godeungeo", "gimbap", "tteokbokki"];
    for (let i = 0; i < 6; i++) if (e.next() < 0.75) e.card(e.pick(g), ((i % 3) - 1) * D * 0.3, 1.15 + (i > 2 ? 0.45 : 0), 0.03, D * 0.26, 0);
    for (let i = 0; i < 4; i++) if (e.next() < 0.7) o.bits.box((i - 1.5) * D * 0.23, 0, 0.22, 0.46, 0.28 + 0.29 * Math.floor(e.next() * 3), 0.36, e.pick(["#c49a62", "#2a5fa8", "#d9c23a", "#b98d54", "#b03028"]), e.next() < 0.5 ? M.paper : M.crate);
    q.look();
  }
  // 형광등
  for (const z of D > 1.5 ? [-0.5, -1.5] : [-0.4]) B.box(0, C - 0.09, z, Math.min(1.25, w * 0.5), 0.05, 0.07, "#fff6e4", M.led, true);
  if (D > 1.2) {
    const sub = (x: number, z: number, ry: number, k: number) => new Stall(o, { x: q.W(x, z)[0], z: q.W(x, z)[1], y, ry: b.ry + ry, k: b.k * 3 + k });
    inside(sub(0, -D + 0.02, 0, 0), t, w);
    inside(sub(-w / 2 + 0.03, -D / 2 - 0.05, Math.PI / 2, 1), t, D - 0.5, true);
    inside(sub(w / 2 - 0.03, -D / 2 - 0.05, -Math.PI / 2, 2), t, D - 0.5, true);
    q.look();
  }
  display(q, t, w, disp);
  // 간판 띠
  const h = Math.min(0.52, (w * 0.96) / 5.2), y0 = C - 0.14;
  B.box(0, y0 - 0.05, 0.06, w, h + 0.12, 0.14, q.pick(["#d8d4c8", "#b9bdc0", "#e8e4da"]), M.paint, true);
  q.board(t, Math.floor(q.h(8) * 4), 0, y0, 0.135, w * 0.95, h);
  const top = y0 + h + 0.07;
  // 위 벽
  if (up > top + 0.2) {
    const c = q.pick(style.open ? ["#cfc6b4", "#b98a6a", "#c9ccc8", "#ddd4c2", "#9aa0a2"] : ["#d8d6ce", "#cfd4d4", "#ddd8ca"]);
    B.quad([-w / 2, top, 0.02], [w / 2, top, 0.02], [w / 2, up, 0.02], [-w / 2, up, 0.02], c, style.open ? M.tile : M.panel, [0, 0, w, up - top]);
    {
      B.quad([-w / 2, up, 0.02], [w / 2, up, 0.02], [w / 2, up, -D], [-w / 2, up, -D], "#8a8c8a", M.paint, [0, 0, w, D]);
      for (const [f, s] of [[b.l, -1], [b.r, 1]] as const) if (f) B.quad([(s * w) / 2, C, s > 0 ? 0.02 : -D], [(s * w) / 2, C, s > 0 ? -D : 0.02], [(s * w) / 2, up, s > 0 ? -D : 0.02], [(s * w) / 2, up, s > 0 ? 0.02 : -D], c, M.tile, [0, 0, D, up - C]);
    }
    if (!style.open && up - top > 0.6) {
      // 간판 위 벽: 윗간판·현수막·실외기·전선관
      const H = up - top, r = q.h(30);
      if (r < 0.5) q.board(q.pick(["fabric", "hanbok", "bed", t, t, "banchan", "noodle", "jeon", "tteok"]), Math.floor(q.h(37) * 4), 0, top + H * 0.12, 0.05, Math.min(w * 0.96, (H * 0.7) * 5.2), Math.min(H * 0.7, (w * 0.96) / 5.2), r < 0.34 ? 1 : 0);
      else if (r < 0.72) B.box((q.h(31) - 0.5) * w * 0.5, top + H * 0.18, 0.2, 0.82, Math.min(0.6, H * 0.6), 0.34, "#c9ccc8", M.paint, true);
      B.box(0, up - 0.14, 0.07, w, 0.05, 0.08, "#5a5e60", M.steel, true);
      B.box(0, up - 0.24, 0.06, w, 0.03, 0.05, "#2a2c2e", M.plastic, true);
      B.box(q.h(32) * w * 0.8 - w * 0.4, top, 0.04, 0.05, H, 0.05, "#8a8e8c", M.steel);
    }
    for (let v = top + 0.35; style.open && v + 1.1 < up; v += 2.7) {
      const r = q.next();
      if (r < 0.62) {
        B.box(0, v - 0.05, 0.02, w * 0.66, 1.2, 0.05, "#e6e6e2", M.paint, true);
        for (const s of [-1, 1]) B.quad([s * w * 0.16 - w * 0.145, v, 0.05], [s * w * 0.16 + w * 0.145, v, 0.05], [s * w * 0.16 + w * 0.145, v + 1.08, 0.05], [s * w * 0.16 - w * 0.145, v + 1.08, 0.05], r < 0.2 ? "#d8c89a" : "#2c3a44", r < 0.2 ? M.paper : M.iron);
      } else if (r < 0.9) q.board(q.pick(["clothes", "fabric", "bags", "shoes", "kitchen", "bed", "hanbok", t]), Math.floor(q.next() * 4), 0, v + 0.1, 0.06, w * 0.9, 0.5);
      if (q.next() < 0.3) B.box(w * 0.3, v - 0.3, 0.2, 0.75, 0.55, 0.3, "#d8dad8", M.paint, true); // 실외기
    }
  }
  // 옆으로 튀어나온 간판
  if (q.h(9) < 0.62) q.hang(t, (q.h(10) < 0.5 ? -1 : 1) * (w / 2 - 0.2), top + 0.02, 0.5, 0.6);
  // 차양: 앞으로 내린 천
  const awn = style.can ?? (q.h(11) < (style.open ? 0.75 : 0.45) ? q.pick(AWN) : "");
  if (awn && disp > 0.6) {
    const L = Math.min(1.5, disp + 0.25), ya = y0 - 0.04, yb = ya - 0.42;
    B.quad([-w / 2 + 0.03, yb, L], [w / 2 - 0.03, yb, L], [w / 2 - 0.03, ya, 0.12], [-w / 2 + 0.03, ya, 0.12], awn, M.stripe, [0, 0, w, L], true);
    B.quad([-w / 2 + 0.03, yb - 0.2, L + 0.005], [w / 2 - 0.03, yb - 0.2, L + 0.005], [w / 2 - 0.03, yb, L], [-w / 2 + 0.03, yb, L], awn, M.stripe, [0, 0, w, 0.2], true);
    for (const x of [-w / 2 + 0.06, w / 2 - 0.06]) B.bar([x, ya - 0.3, 0.1], [x, yb, L - 0.04], 0.012, "#c9cdd0");
  }
  // 앞에 내놓은 짐: 빈 상자·둥근 의자·들통
  if (q.h(33) < 0.5 && disp > 0.4) {
    const x = (q.h(34) < 0.5 ? -1 : 1) * (w / 2 - 0.24), z = disp + 0.16, r = q.h(35);
    if (r < 0.4) for (let i = 0; i < 1 + Math.floor(q.h(36) * 4); i++) B.box(x + (q.next() - 0.5) * 0.04, i * 0.27, z, 0.42, 0.26, 0.32, ["fish", "crab"].includes(t) ? FOAM : q.pick(CRATE), ["fish", "crab"].includes(t) ? M.foam : M.crate, false, (q.next() - 0.5) * 0.2);
    else if (r < 0.7) for (let i = 0; i < 1 + Math.floor(q.h(36) * 3); i++) B.cyl(x, i * 0.08, z, 0.16, 0.13, 0.42, q.pick([RED, RED, BLUE]), M.plastic, 8);
    else B.cyl(x, 0, z, 0.15, 0.2, 0.36, q.pick(["#2a5fa8", "#b9bdc0", "#c86a2a", "#3a3a3a"]), M.plastic, 10, true);
  }
  // 전구
  if (disp > 0.5) for (const x of [-w * 0.27, w * 0.27]) if (q.next() < 0.75) {
    if (["fish", "crab", "meat", "veg", "fruit"].includes(t) && q.h(12) < 0.6) q.shade(x, 1.98, disp * 0.45, 2.6);
    else q.bulb(x, 2.12, disp * 0.45, 2.7);
  }
  if (style.para && q.h(13) < 0.7) parasol(q, (q.h(14) - 0.5) * w * 0.5, disp * 0.6);
  // 사람
  if (D > 1.2 && q.h(15) < 0.8) q.vendor((q.h(16) - 0.5) * w * 0.55, -0.5, (q.h(17) - 0.5) * 0.7, FOOD.has(t) ? (q.h(18) < 0.6 ? "p_v_aunt" : "p_v_cook") : undefined);
  const crowd = FOOD.has(t) ? 0.75 : 0.42;
  if (q.h(19) < crowd) q.shopper((q.h(20) - 0.5) * w * 0.7, disp + 0.42);
  if (q.h(22) < crowd * 0.4) q.shopper(w * 0.32, disp + 0.5, Math.PI + 0.5);
}

export function parasol(q: Stall, x: number, z: number, col = "") {
  const B = q.bits, c = col || q.pick(["#c8281c", "#2a6a9a", "#d8b01c", "#2f7d3a", "#e0dccf"]), n = 8, R = 1.25;
  B.box(x, 0, z, 0.4, 0.08, 0.4, "#6a6a66", M.stone);
  B.box(x, 0, z, 0.035, 2.5, 0.035, "#e0e0dc", M.steel);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, k = i % 2 ? c : "#efe9dc";
    B.quad([x + Math.sin(a) * R, 2.16, z + Math.cos(a) * R], [x + Math.sin(b) * R, 2.16, z + Math.cos(b) * R], [x + Math.sin(b) * 0.04, 2.56, z + Math.cos(b) * 0.04], [x + Math.sin(a) * 0.04, 2.56, z + Math.cos(a) * 0.04], k, M.cloth, [0, 0, 1, 1], true);
  }
}

/** 통로 가운데 먹거리 좌판: 네모난 판매대 안에 주인, 양옆 긴 의자에 손님 (광장시장·부평깡통시장) */
export function island(o: Ctx, b: Bay, y: number, rib: string) {
  const q = new Stall(o, { x: b.x, y, z: b.z, ry: b.ry, k: b.k }), B = o.bits, w = b.w - 0.1, t = b.trade, H = 0.8;
  const GO: Partial<Record<Trade, Good[]>> = { jeon: ["bindaetteok", "jeon", "bindaetteok"], gimbap: ["gimbap", "gimbap", "eomuk"], sundae: ["sundae", "jokbal", "sundae"], yukhoe: ["yukhoe", "muneo", "yukhoe"], noodle: ["mandu", "namul", "kimchi"], bunsik: ["tteokbokki", "eomuk", "twigim"], mandu: ["mandu", "mandu", "kimchi"], hotteok: ["hotteok", "bread", "hotteok"], fried: ["dakgangjeong", "twigim", "dakgangjeong"], banchan: ["namul", "kimchi", "jorim"], tteok: ["injeolmi", "songpyeon", "packs"], fish: ["gwangeo", "ojingeo", "jogae"] };
  const L = GO[t] ?? (["snacks", "packs", "socks"] as Good[]);
  const skirt = q.pick(["#b9bfc2", "#a83224", "#c9cdcf", "#2f5a44", "#b9bfc2"]);
  for (const s of [1, -1]) {
    // 긴 판매대
    B.box(0, 0, s * 0.56, w, H - 0.03, 0.36, skirt, M.steel);
    const face = new Stall(o, { ...q.b, ry: b.ry + (s > 0 ? 0 : Math.PI), k: b.k + 9 });
    for (let i = 0; i < 4; i++) face.card(L[i % L.length], (i - 1.5) * w * 0.24, 0.42, 0.755, w * 0.2, 0);
    q.look();
    B.box(0, H - 0.03, s * 0.6, w, 0.04, 0.5, "#cfd3d5", M.steel, true);
    const n = Math.max(3, Math.round(w / 0.55)), u = (w - 0.1) / n;
    for (let i = 0; i < n; i++) {
      const g = L[(i + (s > 0 ? 0 : 1)) % L.length], x = -w / 2 + 0.05 + (i + 0.5) * u;
      if (t === "jeon" && i === (s > 0 ? 1 : n - 2)) {
        B.box(x, H, s * 0.54, u, 0.06, 0.34, "#181716", M.iron);
        q.tray("bindaetteok", x, H + 0.066, s * 0.54, u * 0.94, 0.32, 0, { amp: 0.7 });
        q.puff(x, H + 0.1, s * 0.5, 0.8);
      } else q.bin(g, x, H, s * 0.5, u * 0.93, 0.3, 0.1 + (g === "bindaetteok" || g === "jeon" ? 0.08 : 0), q.pick([STEEL, STEEL, "#d8c090"]), M.steel, 0, { dome: g === "bindaetteok" || g === "jeon" ? 0.045 : 0.1, amp: g === "bindaetteok" || g === "jeon" ? 0.42 : 1, k: g === "bindaetteok" ? 0.75 : 1 });
      // 손님 앞 접시
      if (i % 2 === (s > 0 ? 0 : 1)) {
        B.cyl(x, H + 0.01, s * 0.76, 0.07, 0.11, 0.025, "#6fb08a", M.plastic, 9);
        q.tray(g, x, H + 0.042, s * 0.76, 0.17, 0.17, 0, { round: true, dome: 0.03, k: 0.5 });
        B.cyl(x + 0.2, H + 0.01, s * 0.76, 0.03, 0.036, 0.09, "#d8dcdc", M.steel, 6);
      }
    }
    // 긴 나무 의자 + 앉은 손님
    B.box(0, 0.4, s * 1.16, w * 0.96, 0.05, 0.28, "#8a5e34", M.wood, true);
    for (const x of [-w * 0.4, 0, w * 0.4]) B.box(x, 0, s * 1.16, 0.05, 0.4, 0.24, "#6a4a2c", M.wood);
    const m = Math.floor(w / 0.62);
    for (let i = 0; i < m; i++) if (q.next() < 0.66) q.sitter(-w * 0.48 + (i + 0.5) * ((w * 0.96) / m), s * 1.14, s > 0 ? Math.PI : 0);
    // 머리 위 간판
    B.box(0, 2.18, s * 0.66, w * 0.94, 0.46, 0.05, rib, M.paint, true);
    const f = s > 0 ? 1 : -1, bw = w * 0.92, r = boardRect(t, Math.floor(q.h(s > 0 ? 40 : 41) * 4));
    o.boards.quad([(-bw / 2) * f, 2.2, s * 0.69], [(bw / 2) * f, 2.2, s * 0.69], [(bw / 2) * f, 2.62, s * 0.69], [(-bw / 2) * f, 2.62, s * 0.69], "#ff0000", 0, r);
  }
  // 옆 막음·솥·그릇 더미
  B.box(-w / 2 + 0.16, 0, 0, 0.34, H, 0.78, skirt, M.panel);
  if (t === "jeon") {
    B.cyl(-w / 2 + 0.2, H, 0, 0.17, 0.17, 0.12, "#8e8c86", M.stone, 12, false, "#d8c878");
    B.cyl(-w / 2 + 0.2, H + 0.12, 0, 0.16, 0.16, 0.12, "#98968f", M.stone, 12);
  } else q.pot(-w / 2 + 0.2, H, 0, 0.17, 0.26, "#b87a3a");
  for (let i = 0; i < 3; i++) B.cyl(w / 2 - 0.16, H, -0.3 + i * 0.3, 0.06, 0.09, 0.2 + 0.08 * i, "#e8e6de", M.plastic, 8);
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) for (const s of [1, -1]) B.box(x, H, s * 0.66, 0.04, 2.64 - H, 0.04, "#b8bcc0", M.steel);
  B.box(0, 2.64, 0, w, 0.03, 1.4, "#d8d4c6", M.plastic, true);
  for (const x of [-w * 0.32, 0, w * 0.32]) for (const z of [-0.34, 0.34]) q.bulb(x + z * 0.2, 1.98, z, 2.64);
  q.vendor(w * 0.12, 0, q.h(1) < 0.5 ? 0 : Math.PI, "p_v_aunt");
  if (q.h(2) < 0.5) q.vendor(-w * 0.22, 0, q.h(1) < 0.5 ? Math.PI : 0, q.pick(["p_v_aunt", "p_v_cook"]));
}

/** 손수레 (남대문·야시장). led: 밤시장 수레 */
export function cart(o: Ctx, b: Bay, y: number, led: boolean) {
  const q = new Stall(o, { x: b.x, y, z: b.z, ry: b.ry, k: b.k }), B = o.bits, w = b.w - 0.2, t = b.trade;
  const z0 = led ? 0.45 : 0, body = q.pick(led ? ["#e8b01c", "#2a6aa8", "#c8301c", "#2f8a5a"] : ["#b8bcbe", "#c8301c", "#2a5a8a", "#b8bcbe"]);
  const sh = new Stall(o, { ...q.b, x: q.W(0, z0 - 0.45)[0], z: q.W(0, z0 - 0.45)[1] });
  B.box(0, 0.24, 0.42, w, 0.06, 0.8, body, M.paint, true);
  for (const s of [-1, 1]) {
    B.box(s * w * 0.34, 0, -0.02, 0.07, 0.42, 0.42, "#1a1a1a", M.plastic);
    B.box(s * w * 0.34, 0, 0.86, 0.07, 0.42, 0.42, "#1a1a1a", M.plastic);
  }
  display(sh, t, w, 0.85);
  // 지붕
  const posts = [-w / 2 + 0.03, w / 2 - 0.03];
  for (const x of posts) for (const z of [0.05, 0.85]) B.box(x, 0.24, z, 0.035, 2.1, 0.035, "#c9cdd0", M.steel);
  const can = led ? body : q.pick(AWN);
  B.quad([-w / 2 - 0.1, 2.2, 1.15], [w / 2 + 0.1, 2.2, 1.15], [w / 2 + 0.1, 2.5, 0.42], [-w / 2 - 0.1, 2.5, 0.42], can, M.stripe, [0, 0, w, 0.8], true);
  B.quad([w / 2 + 0.1, 2.2, -0.3], [-w / 2 - 0.1, 2.2, -0.3], [-w / 2 - 0.1, 2.5, 0.42], [w / 2 + 0.1, 2.5, 0.42], can, M.stripe, [0, 0, w, 0.8], true);
  const h = (w * 0.9) / 5.2;
  B.box(0, 2.0, 1.16, w * 0.94, h + 0.05, 0.05, "#2a2a2a", M.paint, true);
  sh.board(t, Math.floor(q.h(42) * 4), 0, 2.02, 1.16 + 0.45 - z0 + 0.03, w * 0.9, h);
  sh.look();
  q.look();
  for (const x of [-w * 0.25, w * 0.25]) q.bulb(x, 1.95, 0.5, 2.4);
  q.vendor(0, -0.45, 0);
  if (q.h(3) < 0.85) q.shopper((q.h(4) - 0.5) * w * 0.8, 1.5);
  if (q.h(5) < 0.5) q.shopper(w * 0.4, 1.6);
}

/** 올레시장 가운데 긴 의자와 물길 화분 */
export function bench(o: Ctx, b: Bay, y: number) {
  const q = new Stall(o, { x: b.x, y, z: b.z, ry: b.ry, k: b.k }), B = o.bits, w = b.w;
  B.box(0, 0, 0, w, 0.36, 0.7, "#3a3c3e", M.stone);
  for (const s of [-1, 1]) B.box(0, 0.36, s * 0.36, w, 0.06, 0.42, "#a8743c", M.wood, true);
  q.tray("flowers", 0, 0.42, 0, w * 0.94, 0.26, 0, { dome: 0.12, amp: 2.4 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) if (q.next() < 0.45) q.sitter((i - 1) * w * 0.32, s * 0.4, s > 0 ? 0 : Math.PI);
}

/** 땅바닥 난전 (동묘·황학동): 자리 깔고 물건을 늘어놓음 */
export function ground(o: Ctx, b: Bay, y: number) {
  const q = new Stall(o, { x: b.x, y, z: b.z, ry: b.ry, k: b.k }), B = o.bits, w = b.w - 0.15, d = Math.max(1, b.disp), t = b.trade;
  B.box(0, 0.0, d / 2, w, 0.02, d, q.pick(["#2a5a9a", "#c8c4b8", "#7a3a30", "#3a6a4a"]), M.cloth);
  if (q.h(1) < 0.5 && (t === "clothes" || t === "bags" || t === "shoes")) {
    display(q, t, w, Math.min(1.0, d));
  } else {
    const L: Good[] = t === "clothes" ? ["clothes", "socks", "clothes", "bags"] : t === "shoes" ? ["shoes", "shoes", "socks"] : t === "kitchen" ? ["pots", "pots", "jars"] : t === "bags" ? ["bags", "shoes", "bags"] : t === "fabric" || t === "bed" ? ["bolts", "blankets", "bolts"] : t === "flower" ? ["flowers", "greens", "flowers"] : t === "veg" ? VEG : ["pots", "jars", "bags", "shoes", "socks", "pots"];
    const n = Math.max(2, Math.round(w / 0.85)), u = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      const g = q.pick(L), x = -w / 2 + (i + 0.5) * u, z = d * (0.27 + 0.46 * j), h = 0.05 + (1 - j) * 0.24 * q.next();
      q.bin(g, x, 0.02, z, u * 0.94, d * 0.44, h, q.pick(["#8a6a44", "#d8d2c4", "#2a5fa8"]), M.wood, 0.06, { dome: 0.1 });
    }
    for (let i = 0; i < 3; i++) if (q.next() < 0.6) B.box((q.next() - 0.5) * w * 0.8, 0, -0.05 + 0.1 * q.next(), 0.5, 0.3 + 0.6 * q.next(), 0.4, q.pick(["#b98d54", "#4a5a6a", "#8a5a3a", "#d8d2c4"]), q.next() < 0.5 ? M.paper : M.wood, false, q.next());
  }
  if (q.h(2) < 0.55) parasol(q, (q.h(3) - 0.5) * w * 0.4, 0.35);
  if (q.h(4) < 0.8) q.vendor((q.h(5) - 0.5) * w * 0.5, -0.12, 0, q.h(6) < 0.5 ? "p_v_granny" : "p_v_uncle");
  if (q.h(7) < 0.55) q.shopper((q.h(8) - 0.5) * w * 0.8, d + 0.4);
}

/** 오일장 좌대: 큰 지붕 아래 낮은 평상. D: 뒤로 쓸 수 있는 깊이 */
export function stand(o: Ctx, b: Bay, y: number, D: number) {
  const q = new Stall(o, { x: b.x, y, z: b.z, ry: b.ry, k: b.k }), B = o.bits, w = b.w, t = b.trade, d = Math.min(1.35, D - 1.2);
  const u = new Stall(o, { ...q.b, x: q.W(0, -d)[0], z: q.W(0, -d)[1] });
  display(u, t, w, d);
  u.vendor((q.h(1) - 0.5) * w * 0.5, FOOD.has(t) ? -0.45 : -0.5, 0, FOOD.has(t) ? "p_v_aunt" : q.h(2) < 0.35 ? "p_v_granny" : undefined);
  // 뒤쪽 상자 더미·칸막이 천
  for (let i = 0; i < 5; i++) {
    const f = t === "fish" || t === "crab", x = (q.next() - 0.5) * (w - 0.6);
    u.bits.box(x, 0, -D + d + 0.5 + q.next() * 0.4, 0.5, 0.28 + 0.3 * Math.floor(q.next() * 3), 0.42, f ? FOAM : q.pick(["#c49a62", "#b98d54", "#2a5fa8", "#d9c23a"]), f ? M.foam : q.next() < 0.6 ? M.paper : M.plastic);
  }
  if (["clothes", "bed", "fabric", "bags"].includes(t)) {
    u.tray(t === "bags" ? "bags" : t === "bed" ? "blankets" : "hanging", 0, 1.75, -D + d + 0.3, w * 0.94, 1.0, Math.PI / 2, { amp: 1.3 });
    u.bits.bar([-w / 2, 2.27, -D + d + 0.28], [w / 2, 2.27, -D + d + 0.28], 0.015, "#c8ccce");
  }
  for (const x of [-w * 0.25, w * 0.25]) if (q.next() < 0.7) u.bulb(x, 2.2, d * 0.5, 2.75);
  // 업종 간판
  if (q.h(3) < 0.55) {
    const bw = Math.min(2.4, w * 0.86), h = bw / 5.2;
    q.look();
    q.board(t, Math.floor(q.h(42) * 4), 0, 2.6, 0.02, bw, h, 1);
    B.box(0, 2.58, 0, bw + 0.06, h + 0.04, 0.03, "#e8e4da", M.paint, true);
    for (const x of [-bw / 2, bw / 2]) B.box(x, 2.58 + h, 0, 0.012, 1.2, 0.012, "#8a8e92", M.steel);
  }
  if (FOOD.has(t)) for (const x of [-w * 0.3, 0, w * 0.3]) if (q.next() < 0.6) {
    q.stool(x, 0.32);
    q.sitter(x, 0.32, Math.PI);
  }
  if (!FOOD.has(t) && q.h(5) < 0.5) q.shopper((q.h(6) - 0.5) * w * 0.7, 0.45);
}
