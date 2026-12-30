/**
 * 골목·시장 디오라마: 실제 지도 조각(dioramaSlice) 위에 걸어보기와 같은 거리를 지음.
 * 걸어보기의 짓는 도구(street/)를 그대로 씀 — 벽돌·타일 벽과 가게 속이 보이는 유리창, 실제 가게 이름 간판(names.ts)·차양, 한옥, 연석·보도블록 바닥,
 * 가로등·전봇대·가로수, 재래시장 통로(street/market, 가운데는 지붕을 걷어 안이 보이게).
 * 걸어보기는 걷는 둘레만 조금씩 짓지만 여기서는 네모 안을 한꺼번에 지음.
 */
import * as THREE from "three";
import type { AreaMeta } from "@/lib/areas";
import { cityOf } from "@/lib/cities";
import type { AreaData } from "./areaData";
import type { DioSpots, TreeKind } from "./dioramaKit";
import { buildRoofs, roofMaterial } from "./street/roofs";
import { freeAssets, pullAssets, type Assets } from "./street/assets";
import { coastLook, placeCoast } from "./street/coast";
import { buildWalls, facadeMaterial, patchFacadeHead, type AcSpot, type ShopSpot } from "./street/facade";
import { hash, StreetField } from "./street/field";
import { buildChunk, CH, FAR, groundMaterial, setSeason } from "./street/ground";
import { buildHanok, hanokMaterial } from "./street/hanok";
import { crowdDepth, crowdMaterial, mirrorX, objectMaterial, Pool } from "./street/kitmat";
import { CAR, dressLots, placeShops, placeStreet, plantWoods, WOOD, type Item } from "./street/layout";
import { U } from "./street/lit";
import { dropMarket, folkLook, Lanes, pullMarket, stillMarket, type MarketAssets } from "./street/market";
import { buildMarks, marksMaterial } from "./street/marks";
import { awningMaterial, buildSigns, signAtlas, signMaterial } from "./street/signs";
import { bindNames, buildNames, fetchNames, signLang } from "./street/names";
import { buildFences, fenceMaterial } from "./street/stonewall";
import { buildVillage, villageMaterial } from "./street/village";
import type { StreetZone } from "./street/zones";
import { buildPalaceWalls, buildWires, palaceWallMaterial } from "./street/walls";

export interface StreetLookOpt {
  /** 시장 지붕을 씌울 자리 (조각 좌표). 없으면 모두 걷음 */
  roof?: (x: number, z: number) => boolean;
  /** 거리 성격 바꾸기: 벽 모양(look)·한옥 비율·높이 한도 등 */
  tone?: Partial<StreetZone>;
  /** 산비탈까지 집이 들어찬 동네 (비탈을 숲으로 보지 않음) */
  slope?: boolean;
  /** 길에서 떨어진 안쪽 빈터는 채우지 않음 */
  loose?: boolean;
  /** 이 자리 집은 한옥으로 (자료엔 보통 집으로만 적힌 한옥) */
  hanok?: (x: number, z: number) => boolean;
  /** 집을 채우지 않고 비워 둘 자리 (광장·마당) */
  bare?: (x: number, z: number) => boolean;
}
export interface StreetStuff {
  a: Assets;
  goods: MarketAssets | null;
  lanes: Lanes | null;
  /** 실제 가게 이름 */
  names: Awaited<ReturnType<typeof fetchNames>>;
}

const rural = (m: AreaMeta) => cityOf(m) === "gangwon" || cityOf(m) === "jeju";
const phone = () => Math.min(screen.width, screen.height) < 700;

/** 네모에 시장 통로가 들면 그 지역 건물을 통로대로 자르고, 그림·모형을 받음 */
export async function loadStreet(meta: AreaMeta, data: AreaData, org: [number, number], hw: number, hd: number, ox: number, oz: number, r: number): Promise<StreetStuff> {
  const all = Lanes.make(data, org, hw, hd);
  const lanes = all?.lanes.some((l) => l.box[0] < ox + r && l.box[2] > ox - r && l.box[1] < oz + r && l.box[3] > oz - r) ? all : null;
  const got = pullAssets(8, rural(meta), phone() ? 256 : undefined);
  const [a, names, goods] = await Promise.all([got, fetchNames(meta.id), lanes ? pullMarket(8, phone(), got.then((q) => q.kit)).catch(() => null) : null]);
  return { a, goods, lanes: goods && lanes, names };
}

const reach = (p: number[], o: number, x0: number, z0: number, x1: number, z1: number) => {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (let i = o; i + 1 < p.length; i += 2) {
    a = Math.min(a, p[i]);
    c = Math.max(c, p[i]);
    b = Math.min(b, p[i + 1]);
    d = Math.max(d, p[i + 1]);
  }
  return a < x1 && c > x0 && b < z1 && d > z0;
};

/** 네모 끝에 걸려 얇은 벽 조각만 남은 건물 */
const thin = (c: number[], p: number[]) => {
  const m = (q: number[]) => {
    let a = 0, l = 0;
    for (let i = 0, j = q.length - 2; i + 1 < q.length; j = i, i += 2) {
      a += q[j] * q[i + 1] - q[i] * q[j + 1];
      l += Math.hypot(q[i] - q[j], q[i + 1] - q[j + 1]);
    }
    return [Math.abs(a) / 2, l];
  };
  const [a, l] = m(c), [b] = m(p);
  return a < b * 0.98 && a / l < 1.25;
};

export function buildStreet(q: {
  night: boolean;
  meta: AreaMeta;
  data: AreaData;
  org: [number, number];
  hw: number;
  hd: number;
  ox: number;
  oz: number;
  r: number;
  /** 조각 좌표의 땅 높이 */
  Y: (x: number, z: number) => number;
  dem: boolean;
  /** 네모에 맞춰 다각형을 자름 (조각 좌표) */
  cut: (p: number[]) => number[];
  stuff: StreetStuff;
  look: StreetLookOpt;
  /** 채운 집의 높이 바로잡기 (자료에 있는 집은 부르는 쪽에서 이미 고침) */
  tall?: (h: number, x: number, z: number, area: number, i: number) => number;
  spots: DioSpots;
}) {
  const { meta, org, ox, oz, r, stuff: { a, goods, lanes }, spots } = q;
  const group = new THREE.Group();
  group.position.set(-ox, 0, -oz);
  // ── 네모 둘레 자료만
  const m = 70, W4 = [ox - r - m, oz - r - m, ox + r + m, oz + r + m] as const;
  const near = <T extends number[]>(l: T[] | undefined, o: number) => (l ?? []).filter((p) => reach(p, o, ...W4));
  const D = q.data;
  const home = (p: number[]) => reach(p, 0, ox - r, oz - r, ox + r, oz + r);
  const trim = (b: number[]) => {
    const p = b.slice(2);
    if (!home(p)) return b;
    const c = q.cut(p.map((v, k) => v - (k % 2 ? oz : ox)));
    return c.length < 6 || thin(c, p) ? null : [b[0], b[1], ...c.map((v, k) => v + (k % 2 ? oz : ox))];
  };
  const data = { ...D, b: near(D.b, 2).map(trim).filter((b): b is number[] => !!b), r: near(D.r, 1), g: near(D.g, 0), h: near(D.h, 0), k: near(D.k, 0), c: near(D.c, 0), q: near(D.q, 0), p: near(D.p, 0), u: near(D.u, 1), w: near(D.w, 0), f: near(D.f, 1), x: near(D.x, 1) } as AreaData;
  const ry = rural(meta), look = ry ? coastLook(cityOf(meta), meta.id) : null;
  const f = new StreetField(data, q.hw, q.hd, org, (x, z) => !!q.look.bare?.(x - ox, z - oz), { y0: 0, heightAt: (x, z) => q.Y(x - ox, z - oz), dem: q.dem, city: cityOf(meta), area: meta.id, lanes, dense: (x, z) => !q.look.loose && Math.abs(x - ox) < r + 4 && Math.abs(z - oz) < r + 4 && !q.look.bare?.(x - ox, z - oz), tone: q.look.tone, built: q.look.slope });
  const lang = signLang();
  bindNames(f, q.stuff.names, lang, (x, z) => f.cleared(x, z) || !!lanes?.inside(x, z, 0.5));
  const H = (x: number, z: number) => f.level(x, z);
  const floor = (x: number, z: number) => H(x + ox, z + oz) + f.step(x + ox, z + oz);
  const inBox = (x: number, z: number, e = 0) => Math.abs(x - ox) < r - e && Math.abs(z - oz) < r - e;

  const mats = {
    ground: groundMaterial(a, look ?? undefined),
    marks: marksMaterial(),
    facade: patchFacadeHead(facadeMaterial(a)),
    hanok: hanokMaterial(a),
    roof: roofMaterial(),
    wall: palaceWallMaterial(a),
    sign: signMaterial(signAtlas(8, meta.id, lang)),
    awn: awningMaterial(),
    obj: objectMaterial(),
    crowd: crowdMaterial(a),
    crowdD: crowdDepth(a.walk),
  };
  setSeason(mats.ground, 0);
  const add = (o: THREE.Object3D | null | undefined) => o && group.add(o);

  // ── 땅
  const T = r > 130 ? FAR : CH;
  for (let i = Math.floor((ox - r) / T); i <= Math.floor((ox + r) / T); i++) for (let j = Math.floor((oz - r) / T); j <= Math.floor((oz + r) / T); j++) add(buildChunk(f, i, j, H, 0, mats.ground, T === FAR));
  add(buildPalaceWalls(f, H, 0, mats.wall, () => false));
  const mk = buildMarks(f, H, 0, mats.marks);
  add(mk.group);
  const P = placeStreet(f, mk.stops, H, 0, []);
  if (look) placeCoast(f, look, H, 0, P);
  dressLots(f, ox - r, oz - r, 2 * r, H, 0, P);
  for (let i = Math.floor((ox - r) / WOOD); i <= Math.floor((ox + r) / WOOD); i++) for (let j = Math.floor((oz - r) / WOOD); j <= Math.floor((oz + r) / WOOD); j++) plantWoods(f, i, j, H, 0, P);
  add(buildWires(P.wires.filter((w) => inBox(w.x, w.z, 1))));
  if (f.rural) {
    const { list } = f.rural.near(ox, oz, r * 1.45, 1e9);
    if (list.length) add(buildFences(f, list, H, 0, fenceMaterial()));
  }

  // ── 건물
  const frees: (() => void)[] = [];
  let gone = false;
  const hang = (l: ShopSpot[]) => {
    void buildNames(l.filter((s) => inBox(s.x, s.z, 1.5)), lang, { small: phone(), aniso: 8 }).then((o) => {
      if (!o) return;
      const free = o.userData.free as () => void;
      if (gone) return free();
      add(o);
      frees.push(free);
    });
  };
  const walls: number[] = [], hanok: number[] = [], seen = new Set<string>();
  f.data.b.forEach((b, i) => {
    if (b[1] === 2 || !home(b.slice(2))) return;
    const c = trim(b); // 빈터를 채운 집도 네모 끝에서 자름
    if (!c) return;
    if (i >= data.b.length && q.tall) c[0] = q.tall(c[0], c[2] - ox, c[3] - oz, 120, i);
    if (c[0] <= 0) return;
    f.data.b[i] = b = c;
    const n = (b.length - 2) / 2, id = b.slice(2).map(Math.round).join();
    if (seen.has(id)) return;
    seen.add(id);
    let cx = 0, cz = 0, s = 0;
    for (let k = 2, j = b.length - 2; k + 1 < b.length; j = k, k += 2) {
      cx += b[k] / n;
      cz += b[k + 1] / n;
      s += b[j] * b[k + 1] - b[k] * b[j + 1];
    }
    const A = Math.abs(s) / 2;
    (b[1] === 1 || q.look.hanok?.(cx - ox, cz - oz) || (b[0] <= 11 && A > 24 && A < 420 && hash(i * 71 + 5) < f.zone(cx, cz).hanok) ? hanok : walls).push(i);
  });
  if (hanok.length) {
    const { mesh, rest, signs } = buildHanok(f, hanok, H, 0, mats.hanok);
    add(mesh);
    hang(signs);
    walls.push(...rest);
  }
  const shops: ShopSpot[] = [], acs: AcSpot[] = [];
  add(buildWalls(f, walls, H, 0, mats.facade, shops, acs));
  add(buildRoofs(f, walls, H, 0, mats.roof));
  if (ry) add(buildVillage(f, walls, H, 0, villageMaterial()));
  const own = <V extends { x: number; z: number }>(l: V[]) => l.filter((s) => inBox(s.x, s.z, 1.5) && !lanes?.inside(s.x, s.z, 0.5)); // 시장 안 가게는 시장이 지음
  for (const o of buildSigns(own(shops), mats.sign, mats.awn)) add(o);
  hang(own(shops));
  placeShops(f, own(shops), own(acs), H, 0, P.props);

  // ── 시장 통로
  const mkt = lanes && goods ? stillMarket(lanes, goods, (x, z) => H(x, z) + f.step(x, z), { at: [ox, oz], r, top: (x, z) => !!q.look.roof?.(x - ox, z - oz), aniso: 8, small: phone() }) : null;
  add(mkt?.group);
  const pools: Pool[] = [];
  if (mkt) {
    const by = new Map<string, typeof mkt.folk>();
    for (const p of mkt.folk) if (inBox(p.x, p.z)) (by.get(p.k) ?? by.set(p.k, []).get(p.k)!).push(p);
    for (const [k, L] of by) {
      const l = goods!.kit.get(k) ?? a.kit.get(k);
      if (!l) continue;
      const p = new Pool(l[Math.min(l.length - 1, r < 60 ? 1 : 2)].geo, mats.crowd, L.length, { iA: 4, iG: 4, iT: 3, iB: 3, iH: 3 }, true, mats.crowdD);
      for (const w of L) p.add(w.x, w.y, w.z, w.ry, w.s, folkLook(w));
      pools.push(p);
    }
  }

  // ── 물건·세워 둔 차·나무
  const items = new Map<string, Item[]>(), R2 = r * 1.5;
  P.props.near(ox, oz, R2, (i) => {
    if (inBox(i.x, i.z, 0.4) && a.kit.has(i.k)) (items.get(i.k) ?? items.set(i.k, []).get(i.k)!).push(i);
  });
  for (const [k, L] of items) {
    const car = CAR[k], l = a.kit.get(k)!;
    const g = k === "s_signal" ? mirrorX(l[0].geo) : l[car && r > 60 ? Math.min(1, l.length - 1) : 0].geo;
    const p = new Pool(g, mats.obj, L.length, { iA: 4, iT: 3, iW: 3 }, k !== "s_ac");
    for (const i of L) p.add(i.x, i.y, i.z, i.ry, i.s, { iA: i.a, iT: i.t, iW: car ? [car.r, car.R, 0] : [0, 0.3, 0] });
    pools.push(p);
  }
  for (const p of pools) {
    p.flush();
    p.mesh.userData.dioTree = true;
    group.add(p.mesh);
  }
  const KIND: Record<string, [TreeKind, number]> = { t_pine0: ["pine", 9], t_pine1: ["pine", 9], t_palm0: ["palm", 8], t_palm1: ["palm", 8] };
  const tree = (i: Item) => {
    if (!inBox(i.x, i.z, 1)) return;
    const [k, h] = KIND[i.k] ?? ["leaf", 11];
    spots.trees.push([i.x - ox, i.y, i.z - oz, i.s * h, k]);
  };
  P.trees.near(ox, oz, R2, tree);

  // ── 밤: 가운데에서 가까운 가로등·시장 전등 여덟
  if (q.night) {
    const L: [number, number, number, number][] = [];
    P.props.near(ox, oz, r, (i) => {
      if (i.k === "s_lamp") L.push([i.x + Math.sin(i.ry) * 2.2 - ox, i.y + 8.9, i.z + Math.cos(i.ry) * 2.2 - oz, 46]);
      else if (i.k === "s_lantern") L.push([i.x - ox, i.y + 3.75, i.z - oz, 13]);
    });
    L.sort((p, s) => Math.hypot(p[0], p[2]) - Math.hypot(s[0], s[2]));
    const pick: typeof L = [];
    for (const l of L) if (pick.length < 8 && pick.every((s) => Math.hypot(s[0] - l[0], s[2] - l[2]) > r * 0.22)) pick.push(l);
    U.uLamp.value.forEach((v, i) => (pick[i] ? v.set(...pick[i]) : v.set(0, -999, 0, 0)));
  }
  return {
    group,
    field: f,
    floor,
    dispose() {
      mkt?.dispose();
      for (const p of pools) p.dispose();
      for (const x of Object.values(mats)) x.dispose();
      gone = true;
      for (const x of frees) x();
      freeAssets(a);
      if (goods) dropMarket(goods);
    },
  };
}
