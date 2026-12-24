/** 강원·제주 바닷가와 들판의 물건: 갯바위, 테트라포드, 매인 고깃배, 돌하르방, 억새·유채·풀포기, 귤나무 */
import { at, hash, inPoly, type StreetField } from "./field";
import type { Placed, Spots } from "./layout";
import type { RuralLook } from "./ground";
import { WATER_Y } from "./shore";

type V3 = [number, number, number];
export interface CoastLook extends RuralLook {
  /** 얕은 바다 빛 */
  sea: V3;
}
const WHITE: Partial<CoastLook> = { sand: [0.6, 0.545, 0.44], sea: [0.05, 0.3, 0.29] };
const LOOK: Record<string, Partial<CoastLook>> = {
  hyeopjae: { ...WHITE, sea: [0.05, 0.34, 0.33] }, udo: WHITE, woljeong: WHITE, sehwa: WHITE, hamdeok: { ...WHITE, sea: [0.05, 0.34, 0.34] }, pyoseon: { ...WHITE, sea: [0.05, 0.24, 0.24] }, aewol: { sea: [0.045, 0.25, 0.26] }, sinchang: { sea: [0.045, 0.22, 0.23] },
  iho: { sand: [0.2, 0.185, 0.165] }, soesokkak: { sand: [0.1, 0.096, 0.092], sea: [0.02, 0.17, 0.17] }, jungmun: { sand: [0.36, 0.29, 0.22] },
  sanbang: { sand: [0.24, 0.215, 0.185], rock: [0.27, 0.235, 0.185] }, songaksan: { sand: [0.22, 0.2, 0.17], rock: [0.19, 0.16, 0.125] }, seongsan: { sand: [0.27, 0.235, 0.19], rock: [0.2, 0.175, 0.135] }, suwolbong: { rock: [0.2, 0.17, 0.13] },
  seogwipo: { rock: [0.17, 0.16, 0.14] },
};
export function coastLook(city: string, area: string): CoastLook {
  const j = city === "jeju";
  return { kind: j ? 2 : 1, sand: j ? [0.4, 0.345, 0.26] : [0.45, 0.37, 0.262], rock: j ? [0.105, 0.1, 0.097] : [0.4, 0.365, 0.31], sea: j ? [0.035, 0.19, 0.2] : [0.035, 0.155, 0.175], ...LOOK[area] };
}

/** 물가를 한 바퀴 돌며 갯바위·테트라포드·배를 둠 (한 번에 전부, 그리는 건 걷는 둘레만) */
export function placeCoast(f: StreetField, look: CoastLook, heightAt: (x: number, z: number) => number, y0: number, P: Placed) {
  const S = f.shore, R = f.rural;
  if (!R) return;
  const put = (k: string, x: number, y: number, z: number, ry: number, s: number, r: number, t: V3 = [1, 1, 1]) => P.props.add({ k, x, y, z, ry, s, a: [0, 0, hash(Math.round(x * 13 + z * 7)), 0], t, r });
  const tint = look.rock.map((v) => (look.kind === 2 ? Math.min(0.5, v * 1.7) : v * 0.7)) as V3;
  const wharf = (f.data.x ?? []).filter((l) => l[0] === 3).map((l) => l.slice(1));
  const wg = new Set<number>(), K = (x: number, z: number) => (Math.floor(x / 14) + 512) * 1024 + Math.floor(z / 14) + 512;
  for (const l of wharf)
    for (let i = 0; i + 3 < l.length; i += 2) {
      const L = Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]);
      for (let s = 0; s <= L; s += 7) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) wg.add(K(l[i] + ((l[i + 2] - l[i]) * s) / (L || 1) + a * 10, l[i + 1] + ((l[i + 3] - l[i + 1]) * s) / (L || 1) + b * 10));
    }
  let boat = 0;
  if (S)
    for (const [ax, az, bx, bz] of S.edges()) {
      const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, sd = S.water(mx + uz * 0.9, mz - ux * 0.9) ? 1 : -1, nx = uz * sd, nz = -ux * sd; // 물 쪽
      if (Math.abs(S.level(mx + nx * 2, mz + nz * 2) - WATER_Y) > 0.25 || Math.abs(mx) > f.hw - 6 || Math.abs(mz) > f.hd - 6) continue;
      const zn = f.zone(mx, mz), pier = wg.has(K(mx, mz)), open = S.d(mx + nx * 42, mz + nz * 42) < -30, town = R.town(mx, mz);
      for (let s = hash(Math.round(ax * 3 + az)) * 2; s < L; s += pier && open ? 1.9 : 2.6) {
        const x = ax + ux * s, z = az + uz * s, h = hash(Math.round(x * 5) * 31 + Math.round(z * 5)), h2 = hash(Math.round(x * 5) * 17 + Math.round(z * 5) + 5);
        if (S.sand(x, z) > 0.08 || f.deck(x, z) < 3) continue;
        if (pier && open) {
          for (const o of h < 0.7 ? [1.0, 2.9] : [1.8]) put("s_tetra", x + nx * o, WATER_Y - 0.15 - o * 0.16 + h2 * 0.35, z + nz * o, h * 6.3 + o, 1.05 + 0.3 * h2, 0, [1, 1, 1]);
          continue;
        }
        if (zn.boats && !open) {
          boat -= 2.6;
          if (boat < 0 && h < 0.8 && S.d(x + nx * 5.5, z + nz * 5.5) < -4.6 && S.d(x + nx * 2 + ux * 5, z + nz * 2 + uz * 5) < -1.3 && S.d(x + nx * 2 - ux * 5, z + nz * 2 - uz * 5) < -1.3) {
            put(!look || f.opt.city === "gangwon" || h2 < 0.3 ? "s_boatl" : "s_boat", x + nx * 2.35, WATER_Y + 0.05, z + nz * 2.35, Math.atan2(ux, uz) + (h2 < 0.5 ? 0 : Math.PI), 0.9 + 0.25 * h2, 0);
            boat = 12 + h2 * 12;
          }
          continue;
        }
        if (zn.boats || town > 0.6 || h > 0.84) continue; // 안벽
        const o = h2 * 4.4 - 1.1, q = Math.floor(h * 71) % 3;
        const y = o > 0.4 ? WATER_Y - 0.12 - o * 0.1 : y0 + f.level(x + nx * o, z + nz * o) - 0.35;
        const k = 0.75 + 1.5 * hash(Math.round(h * 1e5) + 3) ** 2;
        const v = 0.75 + 0.5 * h2;
        put("s_crag" + q, x + nx * o, y, z + nz * o, h * 40, k, o < 1 ? k * 0.8 : 0, [tint[0] * v, tint[1] * v, tint[2] * v]);
      }
    }
  // 돌하르방: 마을 어귀·길가에 둘씩
  let n = 0;
  f.lines.forEach((l, li) => {
    if (l.cls < 0 || l.len < 24 || n > 60) return;
    const p = at(l, 5), zn = f.zone(p.x, p.z);
    if (!zn.haru || hash(li * 77 + 1) > 0.4) return;
    for (const sd of [1, -1]) {
      const x = p.x + p.dz * sd * (l.hw + 0.7), z = p.z - p.dx * sd * (l.hw + 0.7);
      if (f.building(x, z) >= 0 || f.wall(x, z) < 0.55 || f.carriage(x, z) < 0.4 || f.land(x, z) < 2) continue;
      n++;
      put("s_haru", x, y0 + heightAt(x, z) + f.step(x, z), z, Math.atan2(-p.dz * sd, p.dx * sd), 1.05 + 0.25 * hash(li), 0.4);
    }
  });
}

/** 들풀·억새·유채·귤나무 (48m 칸마다) */
export const HERB = 48;
export function plantHerbs(f: StreetField, cx: number, cz: number, heightAt: (x: number, z: number) => number, y0: number, herbs: Spots, trees: Spots) {
  const R = f.rural!, r = new Float64Array(4), pt = new Float64Array(2), X0 = cx * HERB, Z0 = cz * HERB;
  const jeju = R.jeju;
  const clear = (x: number, z: number, m: number) => {
    if (Math.abs(x) > f.hw - 1 || Math.abs(z) > f.hd - 1) return false;
    f.roads(x, z, r);
    if (Math.min(r[0], r[1]) < m || f.wall(x, z, false) < 2 || f.building(x, z) >= 0 || f.cleared(x, z)) return false;
    if (f.shore && (f.land(x, z) < 1 || f.sandy(x, z))) return false;
    f.path(x, z, pt);
    return pt[0] > 0.35 && !f.inside("q", x, z) && !f.inside("p", x, z) && !f.inside("h", x, z);
  };
  const G = 1.5, N = Math.round(HERB / G);
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const s = Math.abs((cx * 7919 + i * 131 + cz * 104729 + j * 5717) | 0), x = X0 + (i + hash(s)) * G, z = Z0 + (j + hash(s + 1)) * G;
      const nat = R.nature(x, z), h = hash(s + 2);
      let k = "", p = 0, sc = 1;
      if (nat === 2) [k, p, sc] = [h < 0.62 ? "t_reed0" : "t_tuft0", 0.8, 0.75 + 0.45 * hash(s + 3)];
      else if (nat === 3 && f.zone(x, z).canola && R.bloom(x, z)) [k, p] = ["t_canola0", 0.95];
      else if (nat === 1) [k, p, sc] = ["t_tuft0", 0.16, 1.2];
      else if (nat === 8 || nat === 4) [k, p, sc] = ["t_tuft0", 0.07, 0.8];
      else if (nat === 3 || nat === 7) {
        // 밭 가장자리(담·길 밑)에만 풀
        if (h > 0.5) continue;
        f.roads(x, z, r);
        if (Math.min(r[0], r[1]) < 1.6 || f.wall(x, z) < 0.9) [k, p, sc] = ["t_tuft0", 0.5, jeju ? 0.8 : 1];
      }
      if (!k || hash(s + 4) > p || !clear(x, z, 0.35)) continue;
      const sl = R.slope(x, z);
      if (sl > 0.75) continue;
      herbs.add({ k, x, y: y0 + heightAt(x, z) + f.step(x, z) - 0.03, z, ry: h * 40, s: sc * (0.85 + 0.35 * hash(s + 5)), a: [0, hash(s + 6), 1, 0], t: [1, 1, 1] });
    }
  // 귤밭: 줄 맞춰 심은 귤나무
  const Q = 4.1, M = Math.floor(HERB / Q);
  for (let i = 0; i < M; i++)
    for (let j = 0; j < M; j++) {
      const s = Math.abs((cx * 331 + i * 77 + cz * 9973 + j * 1301) | 0), x = X0 + (i + 0.5) * Q + (hash(s) - 0.5) * 0.5, z = Z0 + (j + 0.5) * Q + (hash(s + 1) - 0.5) * 0.5;
      if (R.nature(x, z) !== 4 || hash(s + 2) < 0.05 || !clear(x, z, 1.9) || f.wall(x, z) < 1.6) continue;
      trees.add({ k: "t_citrus0", x, y: y0 + heightAt(x, z) - 0.05, z, ry: hash(s + 3) * 40, s: 1.05 + 0.35 * hash(s + 4), a: [0, hash(s + 5), 1, 0], t: [1, 1, 1], lim: 210 });
    }
}
export { inPoly };
