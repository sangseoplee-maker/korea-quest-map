/** 시장 상인·앉은 손님: 거리 행인(folks.ts, 사진 기반)의 몸을 일하는·앉은 자세로 미리 굽히고,
 *  그 옷 겉면에 맞춰 지은 조끼·앞치마·토시·모자·장화(market.pack, scripts/street/market_people.py)를 입힘.
 *  무게 칸: 5 = 일하는 손(오르내림), 6 = 고개(천천히 둘러봄), 나머지 0 (walkers.ts pose). 걷지 않음 */
import * as THREE from "three";
import { url, type Lod } from "../assets";
import { type FolkSex, GRIP_RUN, type Only } from "../folks";

type V3 = [number, number, number];
interface Pose {
  /** 왼·오른 어깨, 팔꿈치 굽힘, 안쪽으로 모음 (라디안) */
  sh: [number, number];
  el: [number, number];
  inw: [number, number];
  lean: number;
  nod: number;
  /** 앉은 높이(m)·무릎 벌림 */
  sit?: number;
  open?: number;
}
interface Spec {
  /** 어느 행인 모형으로 짓나 */
  from: string;
  /** 나올 수 있는 머리·윗옷 번호 (folks.ts lookOf) */
  pick: Only;
  glove?: V3;
  q: Pose;
}
/** 먹는 손님: 모자·안경만 (마스크는 벗음) */
const EAT = [0, 1, 2, 3, 4];
const SPEC: Record<string, Spec> = {
  p_v_aunt: { from: "p_coat_f", pick: { heads: [2, 2, 1], tops: [2], acc: [3, 4, 6] }, glove: [216, 72, 90], q: { sh: [0.42, 0.28], el: [0.92, 1.12], inw: [0.3, 0.34], lean: 0.12, nod: 0.24 } },
  p_v_uncle: { from: "p_puffer_m", pick: { tops: [2], acc: [3, 4] }, q: { sh: [0.3, 0.55], el: [1.05, 0.72], inw: [0.25, 0.2], lean: 0.12, nod: 0.18 } },
  p_v_cook: { from: "p_coat_f", pick: { heads: [2, 1], tops: [2], acc: [3, 4, 6] }, q: { sh: [0.52, 0.3], el: [0.72, 1.1], inw: [0.22, 0.32], lean: 0.15, nod: 0.28 } },
  p_v_granny: { from: "p_coat_f", pick: { heads: [1, 2], tops: [2], acc: [] }, q: { sit: 0.3, sh: [0.7, 0.62], el: [0.75, 0.9], inw: [0.12, 0.2], lean: 0.32, nod: 0.12, open: 0.22 } },
  p_c_sit_f: { from: "p_coat_f", pick: { acc: EAT }, q: { sit: 0.47, sh: [0.45, 0.8], el: [1.05, 1.55], inw: [0.22, 0.25], lean: 0.18, nod: 0.26 } },
  p_c_sit_m: { from: "p_puffer_m", pick: { acc: EAT }, q: { sit: 0.47, sh: [0.42, 0.62], el: [1.1, 1.0], inw: [0.2, 0.25], lean: 0.22, nod: 0.24, open: 0.12 } },
  p_c_sit_o: { from: "p_puffer_m", pick: { heads: [1, 0], tops: [0, 1], acc: EAT }, q: { sit: 0.47, sh: [0.55, 0.75], el: [0.95, 1.7], inw: [0.2, 0.3], lean: 0.2, nod: 0.16, open: 0.14 } },
};
/** 상인·앉은 손님 종류 → 성별과 나올 수 있는 모습 (folks.ts apart) */
export const keeperOf = (k: string) => {
  const s = SPEC[k];
  return s && { sex: (s.from.endsWith("_f") ? "f" : "m") as FolkSex, only: s.pick };
};
/** people.py의 관절 자리와 지을 때 벌린 팔 */
const HIP: V3 = [0.092, 0.93, 0], KNEE: V3 = [0.1, 0.505, 0.018], SHO: V3 = [0.183, 1.415, -0.012], ELB: V3 = [0.243, 1.135, -0.034], ARM = 0.5;
const sm = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** 점·법선을 관절 (ox, oy, oz) 둘레로 축 k(0 x·1 y·2 z)마다 a만큼 */
function spin(p: number[], n: number[], ox: number, oy: number, oz: number, k: 0 | 1 | 2, a: number) {
  if (!a) return;
  const c = Math.cos(a), s = Math.sin(a), i = k === 0 ? 2 : k === 1 ? 0 : 1, j = k === 0 ? 1 : k === 1 ? 2 : 0, o = [ox, oy, oz];
  // k=0: z→y (팔을 앞으로), k=1: x→z, k=2: y→-x
  for (const v of [p, n]) {
    const q = v === p ? o : [0, 0, 0], u = v[i] - q[i], w = v[j] - q[j];
    v[i] = u * c + (k === 0 ? -w : w) * s + q[i];
    v[j] = w * c + (k === 0 ? u : -u) * s + q[j];
  }
}
/** 한 점을 자세대로 굽힘. l = [가지, 윗관절, 가운데관절] → 새 무게 [가지, 세기] */
function bend(p: number[], n: number[], ch: number, w1: number, w2: number, q: Pose, fem: boolean): [number, number] {
  const y0 = p[1], sw = fem ? 0.93 : 1;
  let out: [number, number] = [0, 0];
  if (ch === 3 || ch === 4) {
    const i = ch - 3, sd = i ? 1 : -1, S: V3 = [SHO[0] * sd * sw, SHO[1], SHO[2]], E: V3 = [ELB[0] * sd * sw, ELB[1], ELB[2]];
    spin(p, n, ...S, 2, -w1 * sd * ARM);
    spin(p, n, ...E, 0, w2 * q.el[i]);
    spin(p, n, ...S, 0, w1 * q.sh[i]);
    spin(p, n, ...S, 1, -w1 * sd * q.inw[i]);
    out = [5, w2 * (i ? 1 : 0.35)];
  }
  if (q.sit !== undefined && ch < 3 && (ch > 0 || y0 < 0.93)) {
    // 앉기: 넓적다리 앞으로, 무릎 아래는 곧게
    const sd = ch === 1 ? -1 : ch === 2 ? 1 : p[0] > 0 ? 1 : -1, up = ch === 0 ? 1 - sm(0.8, 0.95, y0) : 1 - sm(0.78, 0.99, y0), kn = ch === 0 ? 0 : 1 - sm(KNEE[1] - 0.07, KNEE[1] + 0.07, y0), th = 1.45 + (0.47 - q.sit) * 1.3;
    spin(p, n, KNEE[0] * sd, KNEE[1], KNEE[2], 0, -kn * th);
    spin(p, n, HIP[0] * sd, HIP[1], HIP[2], 0, up * th);
    spin(p, n, HIP[0] * sd, HIP[1], HIP[2], 1, up * sd * (q.open ?? 0.05));
  }
  // 허리 숙이기 (골반 위) → 고개
  const bow = ch > 2 ? 1 : ch > 0 ? 0 : sm(0.93, 1.12, y0);
  spin(p, n, 0, 0.98, 0, 0, -bow * q.lean);
  const hd = ch === 0 ? sm(1.47, 1.55, y0) : 0;
  if (hd > 0) {
    spin(p, n, 0, 0.98 + 0.52 * Math.cos(q.lean), 0.52 * Math.sin(q.lean), 0, -hd * q.nod);
    if (hd > 0.01) out = [6, hd];
  }
  if (q.sit !== undefined) p[1] += q.sit - 0.93 + 0.055;
  return out;
}

interface Extra {
  s: number;
  g: Record<string, [number, number, number, number][]>;
  raw: ArrayBuffer;
  v0: number;
  i0: number;
}
export async function pullExtra(tally: { n: number }): Promise<Extra> {
  const r = await fetch(url("market.pack"));
  if (!r.ok) throw new Error(`market.pack ${r.status}`);
  const z = await r.blob();
  tally.n += z.size;
  const m = new Uint8Array(await z.slice(0, 2).arrayBuffer());
  const raw = await new Response(m[0] === 0x1f && m[1] === 0x8b ? z.stream().pipeThrough(new DecompressionStream("gzip")) : z).arrayBuffer(), dv = new DataView(raw);
  if (dv.getUint32(0, true) !== 0x4b52414d) throw new Error("market magic");
  const hl = dv.getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 8, hl))) as { s: number; v: number; g: Extra["g"] };
  return { s: h.s, g: h.g, raw, v0: 8 + hl, i0: 8 + hl + h.v * 24 };
}

type Run = { id: number; a: number; n: number };
function dress(lod: Lod, near: boolean, spec: Spec, sex: FolkSex, x: Extra, row?: [number, number, number, number]): Lod {
  const G = lod.geo, at = (k: string) => G.getAttribute(k).array, P = at("position"), N = at("normal"), L = at("aLimb"), UV = at("aUv"), C = at("aCol"), I = G.index!.array, fem = sex === "f";
  const uses = (id: number) => id < GRIP_RUN && (id < 3 ? !spec.pick.heads || spec.pick.heads.includes(id) : id < 6 ? !spec.pick.tops || spec.pick.tops.includes(id - 3) : id < 9 || !spec.pick.acc || spec.pick.acc.includes(id - 9));
  const runs = (G.userData.runs as Run[]).filter((q) => uses(q.id)), map = new Int32Array(P.length / 3).fill(-1);
  let nv = 0, ni = 0;
  for (const q of runs) for (let i = q.a; i < q.a + q.n; i++, ni++) if (map[I[i]] < 0) map[I[i]] = nv++;
  const vx = row ? row[1] : 0, ix = row ? row[3] : 0, T = nv + vx;
  const pos = new Float32Array(T * 3), nor = new Int8Array(T * 4), lim = new Uint8Array(T * 4), uv = new Uint16Array(T * 2), col = new Uint8Array(T * 4), idx = new Uint16Array(ni + ix);
  const p = [0, 0, 0], n = [0, 0, 0];
  const put = (j: number, ch: number, w1: number, w2: number) => {
    const [a, b] = bend(p, n, ch, w1, w2, spec.q, fem), l = Math.hypot(n[0], n[1], n[2]) || 1;
    for (let k = 0; k < 3; k++) {
      pos[j * 3 + k] = p[k];
      nor[j * 4 + k] = Math.round((n[k] / l) * 127);
    }
    lim[j * 4] = a;
    lim[j * 4 + 1] = Math.round(b * 255);
  };
  for (let i = 0; i < map.length; i++) {
    const j = map[i];
    if (j < 0) continue;
    for (let k = 0; k < 3; k++) {
      p[k] = P[i * 3 + k];
      n[k] = N[i * 4 + k] / 127;
    }
    col.set(C.subarray(i * 4, i * 4 + 4) as Uint8Array, j * 4);
    uv.set(UV.subarray(i * 2, i * 2 + 2) as Uint16Array, j * 2);
    if (spec.glove && C[i * 4 + 2] === 1) {
      // 고무장갑: 손을 조금 부풀려 그 빛깔로
      for (let k = 0; k < 3; k++) p[k] += n[k] * 0.0028;
      col[j * 4 + 2] = 5;
      uv[j * 2] = spec.glove[0] | (spec.glove[1] << 8);
      uv[j * 2 + 1] = spec.glove[2];
    }
    put(j, L[i * 4], L[i * 4 + 1] / 255, L[i * 4 + 2] / 255);
  }
  if (row) {
    const raw = new Uint8Array(x.raw, x.v0 + row[0] * 24, vx * 24).slice(), i16 = new Int16Array(raw.buffer), u16 = new Uint16Array(raw.buffer), i8 = new Int8Array(raw.buffer);
    for (let i = 0; i < vx; i++) {
      const o = i * 24, j = nv + i;
      for (let k = 0; k < 3; k++) {
        n[k] = i8[o + 8 + k] / 127;
        p[k] = i16[i * 12 + k] * x.s + (near ? 0 : n[k] * 0.007); // 성긴 모형은 옷이 비치지 않게 조금 더 부풀림
      }
      uv[j * 2] = u16[i * 12 + 8];
      uv[j * 2 + 1] = u16[i * 12 + 9];
      col.set([raw[o + 11] * 3 + raw[o + 20], raw[o + 7], raw[o + 21], raw[o + 6]], j * 4);
      put(j, raw[o + 12], raw[o + 13] / 255, raw[o + 14] / 255);
    }
  }
  // 덧옷은 윗옷과 한 벌로 (같은 번호)
  const own: Run[] = [], ex = row ? new Uint16Array(x.raw.slice(x.i0 + row[2] * 2, x.i0 + (row[2] + ix) * 2)) : null, wear = 3 + (spec.pick.tops?.[0] ?? 0);
  let o = 0;
  for (const q of runs) {
    const a = o;
    for (let i = q.a; i < q.a + q.n; i++) idx[o++] = map[I[i]];
    if (ex && q.id === wear) for (const v of ex) idx[o++] = v + nv;
    own.push({ id: q.id, a, n: o - a });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true));
  g.setAttribute("aLimb", new THREE.BufferAttribute(lim, 4));
  g.setAttribute("aUv", new THREE.BufferAttribute(uv, 2, true));
  g.setAttribute("aCol", new THREE.BufferAttribute(col, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  if (near)
    g.userData.parts = own.map((q) => {
      const e = new THREE.BufferGeometry();
      for (const [k, v] of Object.entries(g.attributes)) e.setAttribute(k, v);
      e.setIndex(new THREE.BufferAttribute(idx.slice(q.a, q.a + q.n), 1));
      e.userData.id = q.id;
      return e;
    });
  g.userData.folk = sex;
  g.userData.pick = spec.pick;
  g.userData.runs = own;
  return { geo: g, tris: idx.length / 9, bark: 0 };
}

/** 거리 행인 모형(street) + 덧옷 → 시장 사람 종류 이름마다의 모형 */
export function keepers(street: Map<string, Lod[]>, x: Extra): Map<string, Lod[]> {
  const out = new Map<string, Lod[]>();
  for (const [k, s] of Object.entries(SPEC)) {
    const l = street.get(s.from)!, row = x.g[k.slice(2)];
    out.set(k, l.map((q, i) => dress(q, i < 2, s, q.geo.userData.folk as FolkSex, x, row?.[i])));
  }
  return out;
}
