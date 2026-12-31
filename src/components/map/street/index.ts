/**
 * 걸어보기 거리 세계 (경복궁 지역부터): 지도 장면과 따로 둔 장면 하나.
 * 걷기를 시작할 때만 받아서(dynamic import) 짓고, 끝내면 지도로 그대로 돌아감 — 지도 화면은 하나도 안 바뀜.
 *
 * 짓는 순서: 받기(assets) → 땅 셈(field) → 둘레 가까운 것부터 조금씩(jobs) → 멀리.
 * 매 프레임: 사람·차 움직임(crowd) → 둘레 물건 채우기 → 그림자·하늘 → 마무리(post).
 */
import * as THREE from "three";
import "../safeShader";
import { SunLight } from "three/examples/jsm/lights/SunLight.js";
import type { AreaData } from "../areaData";
import type { CgStream } from "../cheonggyeStream";
import type { EnvLook, EnvState } from "../environment";
import { envDate, rimeOn, seasonFxOn, snowing, sunPosition } from "../environment";
import type { AvatarLook } from "@/lib/avatar";
import { OUTFIT_COLORS, REAL_HAIR } from "@/lib/avatar";
import { holdAssets, loadAssets, releaseAssets, type Assets } from "./assets";
import { StreetFall } from "./fall";
import { driftOf, SeasonDrift } from "../seasonFx";
import { fetchRing, type RingData } from "../outerCity";
import { cityOf } from "@/lib/cities";
import type { AreaMeta } from "@/lib/areas";
import { buildBridges } from "./bridge";
import { buildWater } from "./water";
import { buildBackdrop } from "./backdrop";
import { GRIP, Life, phase, type Ped } from "./crowd";
import { buildWalls, facadeMaterial, patchFacadeHead, type AcSpot, type ShopSpot } from "./facade";
import { hash, inPoly, StreetField, type Over } from "./field";
import { buildHanok, hanokMaterial } from "./hanok";
import { Coupons, type CouponSpot } from "./coupon";
import { PICK } from "./gait";
import { Givers } from "./giver";
import { freeHuman, Human } from "./human";
import { buildChunk, CH, chunkSteps, FAR, groundMaterial, setSeason } from "./ground";
import { itemTop, Leap, LEAP, planLeap, SOFT, type Plan, type Terrain } from "./leap";
import type { Air } from "./air";
import { Aloft } from "./aloft";
import { High } from "./high";
import { CEIL, Flight, type Site, type Sky } from "./flight";
import { SkyMap } from "./skymap";
import { KINDS, stepOn, WALK } from "./walkers";
import { billboardMaterial, crowdDepth, crowdMaterial, objectMaterial, Pool, treeDepth, treeMaterial, mirrorX } from "./kitmat";
import type { Folk } from "./market/stalls";
import { CAR, dressLots, plantWoods, WOOD, placeShops, placeStreet, Spots, type Item, type Placed } from "./layout";
import { U } from "./lit";
import { buildMarks, marksMaterial, type Stop } from "./marks";
import { freeMarket, Lanes, loadMarket, MARKET_MODELS, MarketWorld, type MarketAssets } from "./market";
import { ALLEY, buildPads, courts, findHalls, GATE, inGate, inHall, palacePads, REAL, realModels, Tint, yardsOf, type RealHall } from "./palace";
import { buildPonds, POND, pondMaterial, type Pond } from "./pond";
import { StreetPost } from "./post";
import { replant, type Replant } from "./modelTrees";
import { awningMaterial, buildSigns, signAtlas, signMaterial } from "./signs";
import { bindNames, buildNames, fetchNames, signLang } from "./names";
import { StreetSky } from "./sky";
import { BODY, DROP as FALL, Solid, type SolidKind } from "./solid";
import { buildPalaceWalls, buildWires, palaceWallMaterial } from "./walls";
import { buildRoofs, roofMaterial } from "./roofs";
import { coastLook, HERB, placeCoast, plantHerbs, type CoastLook } from "./coast";
import { buildFences, fenceMaterial, rockMaterial } from "./stonewall";
import { buildVillage, villageMaterial } from "./village";

export type { Leap } from "./leap";
export type { Flight } from "./flight";
/** 말을 걸 수 있는 사람 */
export interface Talker {
  ped: Ped | null;
  folk: Folk | null;
  /** 사람 종류 (crowd.ts KINDS, 상인은 p_v_…) */
  kind: string;
  seed: number;
  tall: number;
  /** 쿠폰 나눠 주는 사람인가 (seed 대신 id로 구분) */
  gift?: boolean;
  /** 이미 쿠폰을 준 사람 */
  done?: boolean;
}
export interface StreetHost {
  renderer: THREE.WebGLRenderer;
  data: AreaData;
  hw: number;
  hd: number;
  origin: [number, number];
  heightAt: (x: number, z: number) => number;
  /** 명소 모형이 이미 서 있어 건물·담을 짓지 않는 자리 (but에 든 모형은 없는 셈) */
  cleared: (x: number, z: number, but?: Set<string>) => boolean;
  /** 걷는 동안 빌려 오는 명소 모형 묶음 (끝나면 돌려줌) */
  landmarks: THREE.Object3D[];
  /** 청계천 물길 (디오라마 보기에서만 있음) */
  stream: CgStream | null;
  trees: { x: number; z: number; pine?: boolean }[];
  season: "spring" | "summer" | "autumn" | "winter";
  /** 설정에서 가벼운 화질을 골랐는지 */
  low: boolean;
  /** 받은 정도 0~1 */
  step?: (k: number) => void;
  /** 내 아바타 모습 (거리와 함께 미리 받아 둠) */
  me?: AvatarLook;
  area: AreaMeta;
  /** 실제 지형(산) 지역 */
  dem: boolean;
  /** 실물 크기 다리(광안·반포·잠수교)가 이 자리를 덮는 상판들 */
  decks: (x: number, z: number, ground: number) => { y: number; lo: number }[];
}
export const Y0 = 0.5; // 거리 바닥 높이 (지도의 길 띠 높이와 맞춤)
const DROP = 0.12; // 청계천 모형은 지도의 길 높이(0.62)에 맞춰져 있어 그만큼 내려 거리 바닥에 맞춤
const TILE = 128;
/** 궁궐 문을 열고 모형 벽에서 막히게 하는 지역 */
const PALACE = new Set(["gyeongbok", "jongno"]);
const isRural = (a: AreaMeta) => cityOf(a) === "gangwon" || cityOf(a) === "jeju";
/** 먼 나무 그림판에 찍어 두는 나무 (앞의 넷은 모든 도시, 뒤는 강원·제주) */
const FAR_TREES = ["t_ginkgo0", "t_zelkova0", "t_pine0", "t_pine1", "t_palm0", "t_palm1", "t_citrus0", "t_ever0"];
const farCell = (k: string) => (k === "t_ever1" ? 7 : Math.max(0, FAR_TREES.indexOf(k)));
/** 느티나무의 다른 모습 두 칸 (그림판 맨 끝): 봄 = 벚꽃 둘, 가을 = 노란·붉은 단풍 */
const ALT = ["t_zelkova0", "t_zelkova0"];
/** 봄에 벚나무 길인가 (90m 칸마다 통째로) */
const cherryRow = (x: number, z: number) => hash(Math.floor(x / 90) * 13.7 + Math.floor(z / 90) * 5.3 + 2) < 0.55;
/** 강원·제주 나무·풀의 잎 그림 번호 (leaf-coast.webp는 4번부터) */
const LEAVES: Record<string, number> = { t_palm0: 4, t_palm1: 4, t_citrus0: 5, t_ever0: 5, t_ever1: 5, t_reed0: 6, t_canola0: 7, t_tuft0: 8 };
const HERBS = new Set(["t_reed0", "t_canola0", "t_tuft0"]);
const tmpV = new THREE.Vector3(), tmpE = new THREE.Euler();
const tmpB = new THREE.Box3();

const NAMES: Record<string, SolidKind> = {
  // 청계천: 물·풀밭은 못 디디고, 난간은 막히지만 카메라는 지나 봄
  grass: 1, bed: 1, water: 1, foam: 1, fall: 1, rock: 1, reed: -1, bush: -1, crown: -1, railG: 2, railW: 2, railS: 2, bridge: 3,
  GB_water: 1, GB_grass: 0,
  // 콤포트 서울: 유리벽과 유리 난간은 막히고, 불빛 자국은 없는 셈
  CF_glass: 2, CF_glassUp: 2, CF_rail: 2, CF_block: 2, CF_glow: -1, CF_led: -1,
};
/** 지도에서만 보이는 모형인가: 축제 장식, 거리가 같은 집을 따로 짓는 동네(북촌). 걷는 동안 안 그리고 부딪히지도 않음 */
const mapOnly = (c: THREE.Object3D) => c.name === "festival" || !!c.userData.mapOnly;
/** 모형 조각이 벽인가 물인가 잎인가 */
const solidKind = (m: THREE.Mesh): SolidKind => {
  if (!m.visible) return -1;
  const k = NAMES[m.name];
  if (k !== undefined) return k;
  if (/leaf|pine|hedge|blossom|tree|glow|halo/i.test(m.name)) return -1;
  const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial;
  if (!mat || mat.alphaTest > 0 || mat.blending === THREE.AdditiveBlending || (mat.transparent && !mat.depthWrite)) return -1;
  if (!mat.transparent || mat.opacity >= 0.9) return 0;
  const b = tmpB.setFromObject(m);
  return b.max.y - b.min.y < 0.1 ? 1 : 2; // 납작하고 비치는 판은 물 (분수·연못), 서 있으면 유리
};

/** 지도의 청계천 모형을 거리 바닥에 맞춰 읽기 */
const streamOver = (c: CgStream): Over => ({
  band: c.band,
  step: (x, z) => {
    const y = c.floorY(x, z);
    return y === null ? null : y - DROP - Y0;
  },
  blocks: (x, z) => c.blocks(x, z),
  gap: (x, z) => c.gap(x, z),
  sunk: (x, z) => (c.floorY(x, z) !== null || c.inside(x, z, 3.4)) && !c.under(x, z),
});

/** 이름 간판을 한꺼번에 그리는 칸 (m)과 그려 두는 거리 */
const BOARD = 56, BOARD_FAR = 165;

export class StreetWorld {
  readonly scene = new THREE.Scene();
  readonly field: StreetField;
  private sun = new SunLight(0xffffff, 6);
  private fill = new THREE.HemisphereLight(0xffffff, 0x888888, 0);
  private fog = new THREE.FogExp2(0xbfd0dd, 0.0004);
  private sky: StreetSky;
  private fall = new StreetFall();
  /** 벚꽃잎·낙엽·반딧불이 */
  private drift = new SeasonDrift(false);
  private post: StreetPost;
  /** 강원·제주: 모래·바위·바다 빛 (다른 곳은 null) */
  private look: CoastLook | null = null;
  private lang = signLang();
  private gone = false;
  private mats: ReturnType<StreetWorld["makeMats"]>;
  private jobs: { d: number; run: () => void }[] = [];
  private jobsAt = new THREE.Vector2(1e9, 0);
  private life!: Life;
  private placed!: Placed;
  private stops: Stop[] = [];
  private props = new Map<string, Pool>();
  private trees = new Map<string, Pool>();
  private far?: Pool;
  private atlas?: THREE.WebGLRenderTarget;
  private propsAt = new THREE.Vector2(1e9, 0);
  private propHits: { x: number; z: number; r: number; it?: Item }[] = [];
  private signals: { it: Item; pool: Pool; i: number }[] = [];
  private H: (x: number, z: number) => number;
  private envAt = new THREE.Vector3(1e9, 0, 0);
  private envDirty = true;
  private envN = 0;
  private home = new Map<THREE.Object3D, { p: THREE.Object3D; v: boolean }>();
  private me: Ped | null = null;
  private night = 0;
  private sunDir = new THREE.Vector3(0, 1, 0);
  private cloud = 0;
  private exposure = 1;
  private ft: number[] = [];
  private lastT = 0;
  private q = 0; // 화질 단계 (0이 가장 좋음)
  /** 화질을 자동으로 바꾸지 않기 (화면 찍기용) */
  static fixed: number | null = null;
  private built = { walls: 0 };
  private t0 = 0;

  /** alive: 받는 사이 걷기를 끝냈으면 짓지 않고 null */
  static async create(h: StreetHost, alive: () => boolean): Promise<StreetWorld | null> {
    const an = Math.min(8, h.renderer.capabilities.getMaxAnisotropy()), small = Math.min(screen.width, screen.height) < 700;
    // 재래시장이 있는 지역이면 통로를 먼저 셈 (물건 그림도 이때만 받음)
    const lanes = Lanes.make(h.data, h.origin, h.hw, h.hd);
    const got = loadAssets(an, isRural(h.area), h.step);
    if (h.me) Human.warm(h.me, an);
    const [a, ring, names, goods] = await Promise.all([got, fetchRing(h.area.id), fetchNames(h.area.id), lanes ? loadMarket(an, small || !!h.low, got.then((q) => q.kit)).catch(() => null) : null]);
    return alive() ? new StreetWorld(h, a, ring, goods && lanes, goods, names) : null;
  }

  private makeMats(a: Assets) {
    const fac = facadeMaterial(a);
    patchFacadeHead(fac);
    const ground = groundMaterial(a, this.look ?? undefined);
    setSeason(ground, (this.h.season === "winter" ? 1 : this.h.season === "autumn" ? 0.45 : 0) * (this.look?.kind === 2 ? 0.45 : 1)); // 제주는 겨울에도 반쯤 푸름
    return {
      ground,
      marks: marksMaterial(),
      facade: fac,
      hanok: hanokMaterial(a),
      roof: roofMaterial(),
      wall: palaceWallMaterial(a),
      sign: signMaterial(signAtlas(Math.min(8, this.h.renderer.capabilities.getMaxAnisotropy()), this.h.area.id, this.lang)),
      awn: awningMaterial(),
      pond: pondMaterial(),
      crowd: crowdMaterial(a),
      crowdD: crowdDepth(a.walk),
      obj: objectMaterial(),
      tree: treeMaterial(a),
      treeD: treeDepth(a),
      ...(this.look ? { village: villageMaterial(), fence: fenceMaterial(), crag: rockMaterial(this.look.rock) } : {}),
    };
  }

  private constructor(
    private h: StreetHost,
    private a: Assets,
    ring: RingData | null,
    lanes: Lanes | null,
    goods: MarketAssets | null,
    names: Awaited<ReturnType<typeof fetchNames>>,
  ) {
    if (lanes) this.h = h = { ...h, data: lanes.data };
    this.heaven = { top: (x, z) => this.top(x, z), ceil: 0, hw: h.hw - 3, hd: h.hd - 3, site: (x, z, y) => this.landing(x, z, y) };
    holdAssets();
    this.look = isRural(h.area) ? coastLook(cityOf(h.area), h.area.id) : null;
    this.tint = new Tint(h.season);
    const r = h.renderer;
    this.sky = new StreetSky(r);
    this.post = new StreetPost(r);
    this.mats = this.makeMats(a);
    this.own = new Set(Object.values(this.mats));
    this.scene.fog = this.fog;
    this.scene.add(this.sky.dome, this.sun, this.fill, this.fall.group, this.drift.points);
    this.sun.castShadow = true;
    this.sun.shadow.camera.far = 150;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.12;
    this.sun.shadow.radius = 1.6;
    const small = Math.min(screen.width, screen.height) < 700;
    this.sun.shadow.mapSize.setScalar(small ? 1536 : 2048);
    this.post.useAO = true;
    this.q = h.low ? 3 : small ? 1 : 0;
    this.best = h.low ? 2 : 0;

    // 궁궐 정전은 제자리에 세우고 둘레는 실제 건물로 (palace.ts)
    this.firm = PALACE.has(h.area.id);
    if (this.firm) this.halls = findHalls(h.data, h.origin, h.landmarks);
    const real = new Set([...this.halls.map((l) => l.spec.id).filter((id) => REAL.has(id)), ...(this.firm ? ALLEY : []), ...(lanes ? MARKET_MODELS : [])]);
    const own = this.halls.map((l) => h.data.b[l.bld]);
    const cleared = (x: number, z: number, but?: string) => h.cleared(x, z, but ? new Set([...real, but]) : real) || own.some((b) => inPoly(b, x, z, 2)) || inHall(this.halls, x, z);
    const court = this.firm ? courts(h.data, h.origin) : { walls: [], pads: [], shrine: null };
    const f = (this.field = new StreetField(h.data, h.hw, h.hd, h.origin, cleared, {
      y0: Y0, heightAt: h.heightAt, over: h.stream && streamOver(h.stream), dem: h.dem, city: cityOf(h.area), area: h.area.id, plain: h.area.id === "gyeongbok",
      lanes,
      palace: this.firm ? { yards: yardsOf(this.halls), pads: [...palacePads(h.landmarks, this.halls), ...court.pads], courts: court.walls, shrine: court.shrine } : undefined,
    }));
    bindNames(f, names, this.lang, (x, z) => f.cleared(x, z) || !!lanes?.inside(x, z, 0.5));
    this.H = (x, z) => f.level(x, z);
    // 궁궐 담 (부딪힘·바닥 때를 함께 셈하도록 가장 먼저)
    this.raise(buildPalaceWalls(f, this.H, Y0, this.mats.wall, this.firm ? (x, z) => cleared(x, z, GATE) || inGate(h.landmarks, x, z) : h.cleared, court.walls));
    const pads = buildPads(f, f.pads, this.H, Y0, this.mats.ground);
    if (pads) this.scene.add(pads);
    const pond = buildPonds(f.ponds, (p) => this.level(p), this.mats.pond);
    if (pond) this.scene.add(pond);
    const mk = buildMarks(f, this.H, Y0, this.mats.marks);
    this.stops = mk.stops;
    this.scene.add(mk.group);
    this.placed = placeStreet(f, this.stops, this.H, Y0, h.trees);
    if (this.look) placeCoast(f, this.look, this.H, Y0, this.placed);
    const wires = buildWires(this.placed.wires);
    if (wires) this.scene.add(wires);
    this.life = new Life(f, a, this.stops, mk.zebras, this.H, Y0, h.season === "winter", this.mats);
    if (lanes && goods) {
      this.market = new MarketWorld(f, lanes, goods, a.kit, (x, z) => Y0 + this.H(x, z) + f.step(x, z), this.mats, Math.min(8, r.capabilities.getMaxAnisotropy()));
      this.scene.add(this.market.group);
      this.life.others = (x, z, R) => this.market!.seen(x, z, R);
    }
    if (this.firm)
      this.life.floorOn = (x, z, y) => {
        const h = this.solid ? this.solid.floor(x, z, y + 0.9, y) : y;
        return this.solid?.floorKind ? y : h;
      };
    this.givers = new Givers(this.life, (x, z) => this.roomy(x, z));
    this.scene.add(this.life.group, this.coupons.group, this.givers.group);
    if (f.shore) this.extra(buildWater(f.shore, cityOf(h.area) !== "seoul", this.look?.sea));
    const br = buildBridges(f, Y0, this.mats.roof);
    if (br) {
      this.extra(br);
      this.tall.push(br);
    }
    this.extra(buildBackdrop({ origin: h.origin, hw: h.hw, hd: h.hd, season: h.season, city: cityOf(h.area), dem: h.dem, soft: !f.opt.plain, edgeY: (x, z) => Y0 + h.heightAt(x, z), water: !!f.shore, ring }));
    this.makePools();
    this.plan();
  }

  /** 거리에 세운 건물 벽·지붕·담 (공중·지붕 위에서 부딪히고 딛는 것들) */
  private tall: THREE.Object3D[] = [];
  private raise(o: THREE.Object3D | null | undefined) {
    if (!o) return;
    this.tall.push(o);
    this.scene.add(o);
  }
  /** 물·다리·바깥 풍경처럼 제 재질을 가진 덩어리 */
  private extras: THREE.Object3D[] = [];
  private extra(o: THREE.Object3D) {
    this.extras.push(o);
    this.scene.add(o);
  }
  private levels = new Map<Pond, number>();
  /** 연못 물 높이: 둘레 땅에서 가장 낮은 곳보다 조금 아래 */
  private level(p: Pond) {
    let y = this.levels.get(p);
    if (y === undefined) {
      y = Math.min(...Array.from({ length: p.poly.length / 2 }, (_, i) => this.h.heightAt(p.poly[i * 2], p.poly[i * 2 + 1]))) + Y0 - POND;
      this.levels.set(p, y);
    }
    return y;
  }

  // ───────── 짓기 (조금씩)
  private plan() {
    const { h, field: f, mats } = this;
    const job = (x: number, z: number, run: () => void) => this.jobs.push({ d: 0, run, x, z } as (typeof this.jobs)[number]);
    // 멀리 보이는 성긴 땅은 지도 전체에, 촘촘한 땅은 둘레에만 (nearGround)
    for (let cx = Math.floor(-h.hw / FAR); cx <= Math.floor(h.hw / FAR); cx++)
      for (let cz = Math.floor(-h.hd / FAR); cz <= Math.floor(h.hd / FAR); cz++)
        job((cx + 0.5) * FAR, (cz + 0.5) * FAR, () => {
          const m = buildChunk(f, cx, cz, this.H, Y0, mats.ground, true);
          if (m) this.scene.add(m);
          if (f.opt.plain) return;
          dressLots(f, cx * FAR, cz * FAR, FAR, this.H, Y0, this.placed);
          this.built.walls++;
        });
    // 건물: 96m 칸. 전통 건물·한옥 동네의 낮은 집은 한옥 부품으로
    const seen = new Set<string>();
    const tiles = new Map<string, { w: number[]; k: number[]; x: number; z: number }>();
    f.data.b.forEach((b, i) => {
      if (b[1] === 2) return;
      let cx = 0, cz = 0, a = 0;
      const n = (b.length - 2) / 2;
      for (let k = 2, j = b.length - 2; k + 1 < b.length; j = k, k += 2) {
        cx += b[k];
        cz += b[k + 1];
        a += b[j] * b[k + 1] - b[k] * b[j + 1];
      }
      cx /= n;
      cz /= n;
      if (f.cleared(cx, cz)) return;
      const id = b.slice(2).map(Math.round).join();
      if (seen.has(id)) return;
      seen.add(id);
      const A = Math.abs(a) / 2;
      const hk = (b[1] === 1 || f.passes.has(i) || (b[0] <= 11 && A > 24 && A < 420 && hash(i * 71 + 5) < f.zone(cx, cz).hanok));
      const T = hk ? TILE * 1.5 : TILE;
      const key = (hk ? "h" : "") + Math.floor(cx / T) + "," + Math.floor(cz / T);
      let t = tiles.get(key);
      if (!t) tiles.set(key, (t = { w: [], k: [], x: (Math.floor(cx / T) + 0.5) * T, z: (Math.floor(cz / T) + 0.5) * T }));
      (hk ? t.k : t.w).push(i);
    });
    const phone = Math.min(screen.width, screen.height) < 700, aniso = Math.min(8, h.renderer.capabilities.getMaxAnisotropy());
    /** 실제 이름 간판 */
    this.hang = (l) => buildNames(l, this.lang, { small: phone, aniso });
    const hang = (shops: ShopSpot[]) => {
      for (const s of shops) {
        if (!s.name) continue;
        const i = Math.floor(s.x / BOARD), j = Math.floor(s.z / BOARD), k = `${i},${j}`, c = this.boards.get(k);
        if (!c) this.boards.set(k, { x: (i + 0.5) * BOARD, z: (j + 0.5) * BOARD, l: [s], n: 0, o: null, busy: false });
        else c.l.push(s);
      }
    };
    const walls = (ids: number[], tx: number, tz: number) => {
      const shops: ShopSpot[] = [], acs: AcSpot[] = [];
      const m = buildWalls(f, ids, this.H, Y0, mats.facade, shops, acs);
      this.raise(m);
      this.raise(buildRoofs(f, ids, this.H, Y0, mats.roof));
      if (mats.village) this.raise(buildVillage(f, ids, this.H, Y0, mats.village));
      const L = f.opt.lanes, own = L ? <T extends { x: number; z: number }>(l: T[]) => l.filter((q) => !L.inside(q.x, q.z, 0.5)) : <T,>(l: T[]) => l; // 시장 안 가게는 market/가 지음
      for (const o of buildSigns(own(shops), mats.sign, mats.awn)) {
        this.scene.add(o);
        this.small.push({ o, x: tx, z: tz, d: 230 });
      }
      hang(own(shops));
      placeShops(f, own(shops), own(acs), this.H, Y0, this.placed.props);
    };
    for (const t of tiles.values()) {
      if (t.w.length)
        job(t.x, t.z, () => {
          walls(t.w, t.x, t.z);
          this.built.walls++;
        });
      if (t.k.length)
        job(t.x, t.z, () => {
          const { mesh, rest, signs } = buildHanok(f, t.k, this.H, Y0, mats.hanok);
          this.raise(mesh);
          hang(signs);
          if (rest.length) walls(rest, t.x, t.z);
        });
    }
  }
  /** 실제 가게 이름 간판: 글자 그림이 커서 걷는 곳 둘레만 그려 두고 멀어지면 비움 */
  private boards = new Map<string, { x: number; z: number; l: ShopSpot[]; n: number; o: THREE.InstancedMesh | null; busy: boolean }>();
  private hang: (l: ShopSpot[]) => Promise<THREE.InstancedMesh | null> = async () => null;
  private nameBoards(x: number, z: number, many: number) {
    let next: { d: number; c: { l: ShopSpot[]; n: number; o: THREE.InstancedMesh | null; busy: boolean } }[] = [];
    for (const c of this.boards.values()) {
      const d = Math.hypot(c.x - x, c.z - z);
      if (d > BOARD_FAR + 60 && c.o) {
        this.scene.remove(c.o);
        c.o.userData.free();
        c.o = null;
        c.n = 0;
      } else if (d < BOARD_FAR && !c.busy && c.n !== c.l.length) next.push({ d, c }); // 새로 지은 집이 더해졌으면 다시
    }
    next = next.sort((p, q) => p.d - q.d).slice(0, many);
    for (const { c } of next) {
      c.busy = true;
      const n = c.l.length;
      void this.hang(c.l.slice()).then((o) => {
        c.busy = false;
        c.n = n;
        if (this.gone) return void o?.userData.free();
        if (c.o) {
          this.scene.remove(c.o);
          c.o.userData.free();
        }
        c.o = o;
        if (o) this.scene.add(o);
      });
    }
  }
  /** 둘레 150m 안은 촘촘한 땅 (한 번에 몇 칸씩), 멀어지면 버림 */
  private near = new Map<string, THREE.Mesh | null>();
  private making: { k: string; g: ReturnType<typeof chunkSteps> } | null = null;
  private small: { o: THREE.Object3D; x: number; z: number; d: number }[] = [];
  private nearGround(x: number, z: number, ms: number) {
    const t = performance.now();
    // 짓다 만 칸부터 마저
    const go = () => {
      const c = this.making!;
      while (performance.now() - t < ms) {
        const r = c.g.next();
        if (!r.done) continue;
        if (r.value) this.scene.add(r.value);
        this.near.set(c.k, r.value);
        this.making = null;
        return true;
      }
      return false;
    };
    if (this.making && !go()) return;
    const R = this.q >= 3 ? 90 : 135;
    const c0 = Math.floor(x / CH), c1 = Math.floor(z / CH), n = Math.ceil(R / CH);
    for (let ring = 0; ring <= n; ring++)
      for (let i = -ring; i <= ring; i++)
        for (let j = -ring; j <= ring; j++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
          const cx = c0 + i, cz = c1 + j, k = cx + "," + cz;
          if (this.near.has(k) || Math.hypot((cx + 0.5) * CH - x, (cz + 0.5) * CH - z) > R + 24) continue;
          this.making = { k, g: chunkSteps(this.field, cx, cz, this.H, Y0, this.mats.ground) };
          if (!go()) return;
        }
    if (this.near.size > 90)
      for (const [k, m] of this.near) {
        const [cx, cz] = k.split(",").map(Number);
        if (Math.hypot((cx + 0.5) * CH - x, (cz + 0.5) * CH - z) < R + 90) continue;
        if (m) {
          this.scene.remove(m);
          m.geometry.dispose();
        }
        this.near.delete(k);
      }
  }
  private work(x: number, z: number, ms: number, R = 1e9) {
    if (!this.jobs.length) return;
    if (Math.hypot(this.jobsAt.x - x, this.jobsAt.y - z) > 40) {
      this.jobsAt.set(x, z);
      for (const j of this.jobs as ((typeof this.jobs)[number] & { x: number; z: number })[]) j.d = Math.hypot(j.x - x, j.z - z);
      this.jobs.sort((a, b) => b.d - a.d);
    }
    const t = performance.now();
    while (this.jobs.length && performance.now() - t < ms && this.jobs[this.jobs.length - 1].d < R) this.jobs.pop()!.run();
  }

  // ───────── 물건·나무 통
  private makePools() {
    const { a, mats } = this;
    const herb: Record<string, number> = { t_reed0: 2400, t_canola0: 2400, t_tuft0: 1600, t_citrus0: 240 };
    const cap: Record<string, number> = { s_crag0: 90, s_crag1: 90, s_crag2: 90, s_tetra: 160, s_boat: 24, s_boatl: 24, s_haru: 16, s_bollard: 90, s_bollard2: 90, s_ac: 260, s_bike: 60, s_pole: 40, s_lamp: 40, s_lantern: 70, s_planter: 90, s_aframe: 70 };
    for (const [k, l] of a.kit) {
      if (k.startsWith("s_") && k !== "s_taxisign") {
        let g = l[0].geo;
        if (k === "s_signal") g = mirrorX(g);
        const p = new Pool(g, mats.obj, cap[k] ?? 40, { iA: 4, iT: 3, iW: 3 }, k !== "s_ac");
        this.props.set(k, p);
        this.scene.add(p.mesh);
      }
      if (k === "c_scooter") {
        const p = new Pool(l[0].geo, mats.obj, 30, { iA: 4, iT: 3, iW: 3 }, true);
        this.props.set(k, p);
        this.scene.add(p.mesh);
      }
      if (k.startsWith("t_")) {
        const p = new Pool(l[0].geo, mats.tree, herb[k] ?? 60, { iA: 4, iT: 3 }, !HERBS.has(k), mats.treeD);
        this.trees.set(k, p);
        this.scene.add(p.mesh);
      }
    }
  }

  /** 가까운 나무를 한 번씩 찍어 멀리 있는 나무 그림판으로 */
  private bakeTrees() {
    const r = this.h.renderer;
    const N = 256;
    const L = [...(this.look ? FAR_TREES : FAR_TREES.slice(0, 4)), ...ALT];
    this.altCell = L.length - ALT.length;
    const rt = this.atlas ?? new THREE.WebGLRenderTarget(N * L.length, N, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const s = new THREE.Scene();
    s.add(new THREE.HemisphereLight(0xffffff, 0xb8b4a8, 3.1));
    const cam = new THREE.OrthographicCamera(-6, 6, 12, 0, 0.1, 40);
    cam.position.set(0, 0, 20);
    const old = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
    r.setClearColor(0x000000, 0);
    r.setRenderTarget(rt);
    r.clear();
    const night = U.uNight.value;
    U.uNight.value = 0;
    const W = this.leafSet();
    L.forEach((k, i) => {
      const p = new Pool(this.a.kit.get(k)![0].geo, this.mats.tree, 1, { iA: 4, iT: 3 }, false);
      const w = W(k, 0.4, Math.max(0, i - this.altCell + 1));
      p.add(k.startsWith("t_pine") ? -1 : 0, 0.15, 0, 0.7, 1, { iA: w.a, iT: w.t });
      p.flush();
      s.add(p.mesh);
      rt.viewport.set(i * N, 0, N, N);
      rt.scissor.set(i * N, 0, N, N);
      rt.scissorTest = true;
      r.setRenderTarget(rt);
      const ac = r.autoClear;
      r.autoClear = false;
      r.render(s, cam);
      r.autoClear = ac;
      s.remove(p.mesh);
      p.dispose();
    });
    U.uNight.value = night;
    rt.scissorTest = false;
    r.setRenderTarget(old);
    r.setClearColor(cc, ca);
    this.bakedRime = U.uRime.value;
    if (this.atlas) return;
    this.atlas = rt;
    const q = new THREE.PlaneGeometry(12, 12).translate(0, 6, 0);
    this.far = new Pool(q, billboardMaterial(rt.texture, L.length, !!this.look), this.look ? 2600 : 1600, { iA: 4 }, false);
    this.far.mesh.renderOrder = 2;
    this.scene.add(this.far.mesh);
  }

  /** 먼 나무 그림판에서 ALT가 시작하는 칸 */
  private altCell = 4;
  /** 그림판을 찍을 때 눈꽃이 피어 있었는지 (바뀌면 다시 찍음) */
  private bakedRime = 0;
  /** 느티나무가 두 가지 다른 모습 가운데 어느 것인가 (0 = 보통) */
  private altOf(k: string, h: number, x: number, z: number) {
    if (k !== "t_zelkova0") return 0;
    const s = this.h.season;
    if (s === "spring") return seasonFxOn() && cherryRow(x, z) ? (h < 0.5 ? 1 : 2) : 0;
    return s === "autumn" ? (h < 0.36 ? 1 : h < 0.68 ? 2 : 0) : 0;
  }
  /** 계절마다 잎 그림·빛깔 */
  private leafSet() {
    const s = this.h.season;
    return (k: string, h: number, alt = 0): { a: [number, number, number, number]; t: [number, number, number] } => {
      const pine = k.startsWith("t_pine"), gk = k.startsWith("t_ginkgo");
      const ln = LEAVES[k];
      if (ln) {
        const j = this.look?.kind === 2, dry = s === "winter" ? (j ? 0.35 : 1) : s === "autumn" ? (j ? 0.25 : 0.6) : 0, m = (a: number, b: number) => a + (b - a) * dry, sil = s === "winter" ? 1 : s === "autumn" ? 0.85 : 0.1, w = (a: number, b: number) => a + (b - a) * sil;
        const t: [number, number, number] = k === "t_tuft0" ? [m(0.42, 1.0) + h * 0.12, m(0.66, 0.8), m(0.2, 0.46)] : k === "t_reed0" ? [w(0.6, 0.86), w(0.92, 0.72), w(0.5, 0.56)] : k === "t_citrus0" ? [0.9, 1.0, 0.7] : k.startsWith("t_ever") ? [0.72 + h * 0.3, 0.86 + h * 0.14, 0.62] : [1, 1, 0.92];
        return { a: [ln, h, 1, 0], t };
      }
      if (pine) return { a: [2, h, 1, 0], t: [0.42 + h * 0.12, 0.56, 0.34] };
      if (s === "winter") return { a: [3, h, 1, 0], t: [1, 1, 1] };
      if (alt) {
        const p = h * 0.3;
        if (s === "spring") return { a: [1, h, 1, 0], t: alt === 1 ? [2.5, 1.62 + p, 1.95] : [2.6, 2.0 + p * 0.5, 2.2] };
        return { a: [1, h, 1, 0], t: alt === 1 ? [2.35, 1.5 + p, 0.3] : [1.95, 0.52 + p * 0.5, 0.26] };
      }
      if (s === "autumn") return gk ? { a: [0, h, 1, 0], t: [2.6 + h * 0.5, 1.9 + h * 0.25, 0.4] } : { a: [1, h, 1, 0], t: [2.3 - h * 0.5, 0.95 + h * 0.35, 0.45] };
      // 잎 그림은 무채색이라 여기서 초록을 입힘 (봄은 조금 밝은 연두)
      const v = s === "spring" ? 1.3 : 1;
      return { a: [gk ? 0 : 1, h, 1, 0], t: [v * (0.27 + h * 0.15), v * (0.44 + h * 0.06), 0.1] };
    };
  }

  private planted = new Set<string>();
  private herbs = new Spots();
  private herbed = new Set<string>();
  private plantHerbs(x: number, z: number, R: number) {
    for (let i = Math.floor((x - R - 8) / HERB); i <= Math.floor((x + R + 8) / HERB); i++)
      for (let j = Math.floor((z - R - 8) / HERB); j <= Math.floor((z + R + 8) / HERB); j++) {
        const k = i + "," + j;
        if (this.herbed.has(k)) continue;
        this.herbed.add(k);
        plantHerbs(this.field, i, j, this.H, Y0, this.herbs, this.placed.trees);
      }
  }
  private fenceAt = new THREE.Vector2(1e9, 0);
  /** 둘레 담 짓기: 40m쯤 옮길 때마다 새로 들어온 줄만 (한 번에 조금씩) */
  private fences(x: number, z: number, ms: number) {
    const R = this.field.rural;
    if (!R || !this.mats.fence || Math.hypot(this.fenceAt.x - x, this.fenceAt.y - z) < 40) return;
    const { list, done } = R.near(x, z, 200, ms);
    if (list.length) {
      const m = buildFences(this.field, list, this.H, Y0, this.mats.fence);
      if (m) {
        this.scene.add(m);
        this.small.push({ o: m, x: m.geometry.boundingSphere!.center.x, z: m.geometry.boundingSphere!.center.z, d: 420 });
      }
    }
    if (done) this.fenceAt.set(x, z);
  }
  /** 둘레 산자락에 숲을 심음 (한 번에 몇 칸씩, 가까운 칸부터) */
  private woods(x: number, z: number) {
    if (this.field.opt.plain) return;
    const L: { x: number; z: number; d: number }[] = [];
    for (let i = Math.floor((x - 330) / WOOD); i <= Math.floor((x + 330) / WOOD); i++)
      for (let j = Math.floor((z - 330) / WOOD); j <= Math.floor((z + 330) / WOOD); j++)
        if (!this.planted.has(i + "," + j)) L.push({ x: i, z: j, d: Math.hypot((i + 0.5) * WOOD - x, (j + 0.5) * WOOD - z) });
    const first = !this.planted.size;
    L.sort((a, b) => a.d - b.d);
    for (const t of L.slice(0, first ? 60 : 4)) {
      this.planted.add(t.x + "," + t.z);
      plantWoods(this.field, t.x, t.z, this.H, Y0, this.placed);
    }
  }

  private fillProps(x: number, z: number) {
    this.propsAt.set(x, z);
    for (const p of this.props.values()) p.reset();
    for (const p of this.trees.values()) p.reset();
    this.far?.reset();
    this.propHits = [];
    this.life.solid = [];
    this.signals = [];
    this.parked = [];
    const R = this.q >= 3 ? 90 : 130;
    this.placed.props.near(x, z, R, (i, d) => {
      const lim = i.k === "s_ac" ? 60 : i.k.startsWith("s_bollard") || i.k === "s_bike" || i.k === "s_aframe" ? 75 : R;
      if (d > lim) return;
      if (i.k in CAR) {
        // 차는 길쭉하니 동그라미 셋으로 (걷는 사람·행인 모두 비켜 감)
        if (d < 48) for (const o of [-0.56, 0, 0.56]) this.life.solid.push({ x: i.x + Math.sin(i.ry) * CAR[i.k].L * o, z: i.z + Math.cos(i.ry) * CAR[i.k].L * o, r: 0.98, it: i });
        this.parked.push(i);
        return;
      }
      if (i.r && d < 40) this.propHits.push({ x: i.x, z: i.z, r: i.r, it: i });
      const p = this.props.get(i.k);
      if (!p) return;
      const n = p.add(i.x, i.y, i.z, i.ry, i.s, { iA: i.a, iT: i.t, iW: [0, 0.3, 0] });
      if (i.ns !== undefined && n >= 0) this.signals.push({ it: i, pool: p, i: n });
    });
    if (this.market) this.life.solid.push(...this.market.solid);
    this.propHits.push(...this.life.solid);
    const W = this.leafSet();
    const nearR = (this.q >= 2 ? 34 : 52) * (1 - 0.8 * Math.min(1, this.alt / 60));
    this.woods(x, z);
    const farT: { i: Item; d: number }[] = [];
    const tree = (i: Item, d: number) => {
      if (i.lim && d > i.lim) return;
      if (d < nearR) {
        if (d < 30) this.propHits.push({ x: i.x, z: i.z, r: 0.28 });
        const w = W(i.k, i.a[1], this.altOf(i.k, i.a[1], i.x, i.z));
        if (this.trees.get(i.k)!.add(i.x, i.y, i.z, i.ry, i.s, { iA: w.a, iT: w.t }) >= 0) return;
      }
      farT.push({ i, d });
    };
    this.placed.trees.near(x, z, 620, tree);
    this.plants.near(x, z, 420, tree);
    if (this.look) {
      // 들풀·억새: 가까이만
      const R2 = this.q >= 3 ? 26 : this.q >= 2 ? 36 : 48;
      this.plantHerbs(x, z, R2);
      const L: { i: Item; d: number }[] = [];
      this.herbs.near(x, z, R2, (i, d) => L.push({ i, d }));
      L.sort((p, q) => p.d - q.d);
      for (const { i, d } of L) {
        const w = W(i.k, i.a[1]);
        this.trees.get(i.k)!.add(i.x, i.y, i.z, i.ry, i.s * Math.min(1, (R2 - d) / 9 + 0.15), { iA: w.a, iT: w.t });
      }
    }
    // 나무가 자리보다 많으면 가까운 것부터
    if (farT.length > (this.look ? 2600 : 1600)) farT.sort((p, q) => p.d - q.d);
    for (const { i } of farT) {
      const alt = this.altOf(i.k, i.a[1], i.x, i.z);
      if (this.far && this.far.add(i.x, i.y, i.z, 0, i.s, { iA: [alt ? this.altCell + alt - 1 : farCell(i.k), 0, 0, 0] }) < 0) break;
    }
    for (const p of this.props.values()) p.flush();
    for (const p of this.trees.values()) p.flush();
    this.far?.flush();
    // 멀리 있는 명소 모형은 그리지 않음 (모형 하나가 수천 조각). 지도에서 보라고 크게 만든 축제 장식은 거리에선 늘 숨김
    for (const g of this.home.keys())
      for (const c of g.children) {
        let b = this.lmBox.get(c);
        if (!b) {
          b = new THREE.Box3().setFromObject(c).getBoundingSphere(new THREE.Sphere());
          if (b.radius > 0) {
            this.lmBox.set(c, b);
            this.thin(c);
          }
          let n = 0;
          c.traverse(() => n++);
          c.userData.streetFar = b.radius > 150 ? 2600 : n > 200 ? 230 : n > 80 ? 420 : 800; // 조각이 많은 모형일수록 가까이서만. 아주 큰 건물(엘시티)은 땅에서도 멀리 보여야 함: 날다 내려오는 순간 통째로 사라지던 것
        }
        c.visible = !mapOnly(c) && !(this.market && MARKET_MODELS.some((id) => c.name === `dio:${id}`)) && Math.hypot(b.center.x - x, b.center.z - z) - b.radius < c.userData.streetFar * (1 + Math.min(1.6, this.alt / 40)) && !this.swaps.some((s) => s.src === c);
      }
    for (const s of this.small) s.o.visible = Math.hypot(s.x - x, s.z - z) < s.d + TILE * 0.7;
    // 밤 가로등 8개
    const L: { x: number; y: number; z: number; w: number; d: number }[] = [];
    this.placed.props.near(x, z, 70, (i, d) => {
      if (i.k === "s_lamp") L.push({ x: i.x + Math.sin(i.ry) * 2.2, y: i.y + 8.9, z: i.z + Math.cos(i.ry) * 2.2, w: 46, d });
      else if (i.k === "s_lantern") L.push({ x: i.x, y: i.y + 3.75, z: i.z, w: 13, d });
    });
    for (const q of this.market?.lamps ?? []) L.push({ ...q, d: Math.hypot(q.x - x, q.z - z) });
    L.sort((p, q) => p.d - q.d);
    U.uLamp.value.forEach((v, i) => (L[i] ? v.set(L[i].x, L[i].y, L[i].z, L[i].w) : v.set(0, -999, 0, 0)));
  }
  private parked: Item[] = [];
  private lmBox = new Map<THREE.Object3D, THREE.Sphere>();

  // ───────── 들어오고 나가기
  enter(x: number, z: number, look: AvatarLook | null) {
    this.stand.x = 1e9; // 새로 시작: 다리 위·밑은 자리로 다시 가림
    const st = this.h.stream?.group;
    for (const o of st ? [...this.h.landmarks, st] : this.h.landmarks) {
      if (this.home.has(o) || !o.parent) continue;
      this.home.set(o, { p: o.parent, v: o.visible });
      this.scene.add(o);
      o.visible = true;
      if (o === st) o.position.y = -DROP;
    }
    if (this.mats.crag)
      for (const o of this.home.keys())
        o.traverse((q) => {
          const m = q as THREE.Mesh, r = m.material as THREE.MeshStandardMaterial;
          if (!m.isMesh || !m.userData.crag || Array.isArray(r) || this.crags.has(m)) return;
          this.crags.set(m, r);
          m.material = this.mats.crag!;
        });
    this.stream = st ? -4.3 : 0;
    this.setMe(look);
    this.solids(x, z, 700);
    this.fences(x, z, 500);
    this.nearGround(x, z, 900);
    this.work(x, z, 900, 120);
    this.market?.work(x, z, 1200, 60);
    this.propsAt.set(1e9, 0);
    this.envDirty = true;
    this.envN = 0;
    this.t0 = this.jolted = 0;
    this.shown = 0;
  }
  /** 모형의 작은 조각(반지름 0.7m 아래)은 그림자를 따로 그리지 않음 — 수백 조각이라 휴대폰에 부담 */
  private noCast: THREE.Object3D[] = [];
  private thin(o: THREE.Object3D) {
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh || !m.castShadow) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      const s = m.getWorldScale(tmpV);
      if (m.geometry.boundingSphere!.radius * Math.max(s.x, s.y, s.z) > 0.7) return;
      m.castShadow = false;
      this.noCast.push(m);
    });
  }
  exit() {
    this.life.endChat();
    this.stopPick();
    this.noCast.forEach((o) => (o.castShadow = true));
    this.noCast = [];
    for (const [o, s] of this.home) {
      for (const c of o.children) c.visible = true;
      s.p.add(o);
      o.visible = s.v;
      if (o === this.h.stream?.group) o.position.y = 0;
    }
    this.home.clear();
    this.solid = this.next = null;
    this.skymap?.dispose();
    this.skymap = null;
    this.alt = this.rush = 0;
    this.unswap();
    this.tint.off();
    this.crags.forEach((r, m) => (m.material = r));
    this.crags.clear();
  }
  setMe(look: AvatarLook | null) {
    this.worn = look;
    const hanbok = look?.outfit === "hanbok";
    const kind = !look ? 8 : hanbok ? (look.hat === "gat" ? 6 : 5) : ({ tee: 8, rib: 8, shirt: 8, hoodie: 4, knit: 4, sweater: 4, cardigan: 4, overshirt: 4, sweat: 4, dress: 7, suit: 2, blazer: 2, turtle: 2, hanbok: 5 } as const)[look.outfit];
    const c = new THREE.Color(OUTFIT_COLORS[look?.outfitColor ?? 7] ?? "#2f3542");
    const hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    c.setHSL(hsl.h, hsl.s * 0.55, Math.min(0.78, hsl.l * 0.72)); // 옷감답게 가라앉힌 색
    const hair = REAL_HAIR[look?.hairColor ?? 0] ?? REAL_HAIR[0];
    this.me = this.life.me(kind, "#" + c.getHexString(), hair, hanbok ? "#34406e" : undefined);
    // 정밀한 내 아바타는 따로 받음. 다 받을 때까지(또는 못 받으면) 거리 사람 모형으로
    const gen = ++this.meGen;
    this.dressing = true;
    Human.load(look, Math.min(8, this.h.renderer.capabilities.getMaxAnisotropy()), this.bag)
      .then((m) => {
        if (gen !== this.meGen) return m.dispose();
        this.human?.dispose();
        this.human = m;
        m.group.visible = false;
        this.scene.add(m.group);
        this.dressing = false;
        this.shown = Math.min(this.shown, 3); // 아바타까지 그려 본 뒤에 엶
      })
      .catch(() => {
        if (gen === this.meGen) this.dressing = false;
      });
  }
  private human: Human | null = null;
  private meGen = 0;
  private worn: AvatarLook | null = null;

  // ───────── 거리에 뿌려진 쿠폰 (coupon.ts)
  private bag = false; // 쿠폰 담는 작은 가방을 멨나
  readonly coupons = new Coupons(
    (x, z) => this.roomy(x, z),
    (x, z) => this.floor(x, z),
  );
  readonly givers: Givers;
  private roomy(x: number, z: number) {
    const f = this.field;
    if (Math.abs(x) > this.h.hw - 6 || Math.abs(z) > this.h.hd - 6 || this.blocked(x, z) || f.carriage(x, z) < 0.7 || f.wall(x, z) < 0.9) return false;
    // 둘레 한 걸음도 비어 있고 평평해야 쪼그려 앉아 집을 수 있음
    const y = this.floor(x, z);
    for (let a = 0; a < 6; a++) {
      const u = x + Math.cos(a * 1.05) * 0.8, v = z + Math.sin(a * 1.05) * 0.8;
      if (this.blocked(u, v) || Math.abs(this.floor(u, v) - y) > 0.22) return false;
    }
    let ok = true;
    this.placed.props.near(x, z, 1.3, () => (ok = false));
    return ok;
  }
  setCoupons(list: CouponSpot[], bag: boolean) {
    this.coupons.set(list);
    if (bag && !this.bag) {
      this.bag = true;
      this.setMe(this.worn);
    }
  }
  private act: { id: string; got: boolean; put: boolean; by?: Ped } | null = null;
  /** 말을 걸 만한 가까운 사람: 길 가는 사람이나 시장 상인 */
  nearTalker(x: number, y: number, z: number, face: number): Talker | null {
    const p = this.life.nearby(x, y, z, face), m = this.market?.seller(x, z, face);
    const near = (q: { x: number; z: number }) => Math.hypot(q.x - x, q.z - z) - 1.1 * Math.cos(Math.atan2(q.x - x, q.z - z) - face);
    if (m && (!p || near(m) < near(p))) return { ped: null, folk: m, kind: m.k, seed: m.seed, tall: m.s * (/granny|_sit_/.test(m.k) ? 0.8 : 0.96) };
    return p && { ped: p, folk: null, kind: KINDS[p.kind], seed: p.job ? p.job.id : p.seed, tall: p.tall, gift: !!p.job, done: p.job?.done };
  }
  startTalk(t: Talker) {
    if (t.ped) this.life.startChat(t.ped);
    if (t.ped?.job) {
      t.ped.job.busy = true;
      if (!this.bag) {
        // 받은 것을 넣을 작은 가방
        this.bag = true;
        this.setMe(this.worn);
      }
    }
  }
  endTalk() {
    for (const p of this.life.hosts) p.job!.busy = false;
    this.life.endChat();
  }
  speak(on: boolean) {
    this.life.speak(on);
  }
  /** 쿠폰 나눠 주는 사람에게서 손으로 받기 */
  startGive(c: { coupon: number; title: string; shop: string }, by: Ped) {
    const h = this.human;
    by.job!.done = by.job!.give = true;
    this.givers.cheer(by);
    this.coupons.burst(by.x, by.y + 1.75, by.z, 60, 1.5, true);
    if (!h) return false;
    h.gait.act = { t: 0, z: 0.56, y: 1.1, pack: h.pack, hand: true };
    h.group.add(this.coupons.hold(c));
    this.act = { id: "", got: true, put: false, by };
    return true;
  }
  /** 줍기 몸짓 시작: 아바타는 쿠폰을 보고 서 있어야 함. 정밀 아바타가 아직이면 false */
  startPick(id: string, x: number, y: number, z: number) {
    const c = this.coupons.at(id), h = this.human;
    if (!c || !h) return false;
    h.gait.act = { t: 0, z: THREE.MathUtils.clamp(Math.hypot(c.x - x, c.z - z) - 0.06, 0.42, 0.75), y: THREE.MathUtils.clamp(c.y - y, -0.2, 0.2) + 0.31, pack: h.pack };
    this.act = { id, got: false, put: false };
    return true;
  }
  /** 몸짓이 얼마나 갔나 (초), 안 하고 있으면 -1 */
  get picking() {
    return this.human?.gait.act?.t ?? -1;
  }
  stopPick() {
    if (this.human) this.human.gait.act = null;
    this.act = null;
    this.coupons.drop();
  }
  private pickStep(p: { x: number; y: number; z: number; face: number }) {
    const a = this.act, h = this.human;
    if (!a || !h) return;
    const g = h.gait, t = g.act?.t ?? 99;
    if (!a.got && t >= PICK.grab - 0.05) {
      a.got = true;
      this.coupons.take(a.id);
      if (this.coupons.held) h.group.add(this.coupons.held);
    }
    const o = this.coupons.held;
    if (o) {
      o.visible = g.ticket.k > 0;
      o.position.copy(g.ticket.p);
      o.quaternion.copy(g.ticket.q);
      o.scale.setScalar(Math.max(0.01, g.ticket.k));
      if (a.by && t < PICK.grab + 0.1) {
        // 내민 손에 들려 있다가 내 손끝으로 (아바타 기준 자리로 바꿈)
        const q = this.life.offer(a.by), u = THREE.MathUtils.smoothstep(t, PICK.grab - 0.12, PICK.grab + 0.08);
        o.visible = !!q;
        if (q) {
          const x = q[0] - p.x, z = q[2] - p.z, c = Math.cos(p.face), s = Math.sin(p.face);
          tmpV.set(x * c - z * s, q[1] - p.y + 0.02, x * s + z * c - 0.05);
          o.position.lerpVectors(tmpV, g.ticket.p, u);
          o.quaternion.setFromEuler(tmpE.set(-0.55, Math.PI, 0)).slerp(g.ticket.q, u);
          o.scale.setScalar(1);
        }
      }
    }
    if (!a.put && t >= PICK.stow + 0.1) {
      a.put = true;
      this.coupons.drop();
      // 가방 자리에서 반짝
      const c = Math.cos(p.face), s = Math.sin(p.face), [u, v, w] = h.pack ? [-0.06, 1.5, -0.2] : [0.08, 1.12, 0.2];
      this.coupons.burst(p.x + c * u + s * w, p.y + v, p.z - s * u + c * w, 26, 0.75);
    }
    if (!g.act) this.act = null;
  }

  /** 하늘·해·날씨 */
  setEnv(L: EnvLook, env: EnvState) {
    const { el, dir } = sunPosition(envDate(env.time));
    const cloud = env.weather === "clear" ? 0.12 : env.weather === "cloudy" ? 0.72 : 1;
    this.cloud = cloud;
    const day = THREE.MathUtils.smoothstep(el, -4, 9);
    this.night = 1 - THREE.MathUtils.smoothstep(el, -7, 3);
    U.uNight.value = this.night;
    U.uWet.value = env.weather === "rain" ? 1 : 0;
    const fx = seasonFxOn(), snow = env.weather === "snow" || snowing();
    U.uSnow.value = snow ? 1 : 0;
    U.uRime.value = snow || rimeOn() ? 1 : 0;
    const drift = fx && env.weather !== "rain" && !snow ? driftOf(this.h.season) : "none";
    U.uLitter.value = fx && !snow ? (this.h.season === "spring" ? 1 : this.h.season === "autumn" ? 2 : 0) : 0;
    this.drift.set(drift, day, this.night > 0.5);
    this.fall.set(env.weather === "rain" ? "rain" : snow ? "snow" : "none", this.h.renderer.domElement.height);
    const warm = 1 - THREE.MathUtils.smoothstep(el, 3, 30);
    const moon = el < -2;
    this.sunDir.copy(moon ? tmpV.set(-0.45, 0.72, 0.4).normalize() : dir);
    if (!moon && this.sunDir.y < 0.05) this.sunDir.setY(0.05).normalize();
    const c = new THREE.Color(1, 0.955, 0.885).lerp(new THREE.Color(1, 0.6, 0.3), warm * warm * 0.85);
    if (moon) c.set(0.55, 0.66, 1);
    this.sun.color.copy(c);
    const k = cloud > 0.5 ? 0.12 : 1;
    this.sun.intensity = moon ? 0.1 : (1.2 + 8.6 * THREE.MathUtils.smoothstep(el, 0, 26)) * k;
    this.sun.shadow.intensity = cloud > 0.5 ? 0.6 : 1;
    this.sun.position.copy(this.sunDir);
    if (this.sky.set(L, this.sunDir, moon ? new THREE.Color(0.02, 0.025, 0.04) : c, cloud)) this.envDirty = true;
    this.fog.color.copy(this.sky.horizon);
    const dust = Math.max(0, env.dust - 1);
    this.fog.density = (0.00024 + dust * 0.0004) * (env.weather === "rain" ? 3 : env.weather === "snow" ? 5 : cloud > 0.5 ? 1.7 : 1) * (0.6 + 0.4 * day);
    this.exposure = 0.92 + 1.15 * (1 - day) + (cloud > 0.5 ? 0.28 : 0) + 0.25 * warm * day;
    const b = 0.09 * this.sun.intensity * Math.max(0.12, this.sunDir.y);
    U.uBounce.value.setRGB(b * c.r + 0.05 * day, b * c.g * 0.97 + 0.05 * day, b * c.b * 0.92 + 0.05 * day);
    this.scene.environmentIntensity = 1.32;
    // 밤: 도시 불빛이 사방에서 고르게 비추는 밝은 야경 (화면 밝기가 낮의 절반을 넘게)
    this.fill.intensity = 0.05 + 2.25 * this.night;
    this.fill.color.setRGB(0.67, 0.64, 0.67);
    this.fill.groundColor.setRGB(0.56, 0.46, 0.34);
  }

  // ───────── 걷기에 쓰는 셈
  /** 빌려 온 모형(궁궐·한옥·청계천)의 단단한 면. 지은 자리에서 멀어지면 next를 지어 바꿔 끼움 */
  private solid: Solid | null = null;
  private next: Solid | null = null;
  private parts = 0;
  private partsT = 0;
  /** 모형 조각이 몇 개인지 (늦게 받아 온 모형이 끼어들면 다시 담게) */
  private countParts() {
    let n = 0;
    for (const g of this.home.keys()) for (const c of g.children) n += 1 + c.children.length;
    return n;
  }
  private solids(x: number, z: number, ms: number) {
    const s = this.solid;
    if (!this.next) {
      const now = performance.now();
      let again = !s || Math.hypot(s.x - x, s.z - z) > 26;
      if (!again && now - this.partsT > 2500) {
        this.partsT = now;
        again = this.countParts() !== this.parts;
      }
      if (!again) return;
      if (this.parts !== this.countParts()) this.unswap(); // 늦게 받은 모형이 끼면 옮길 것도 다시 고름
      this.parts = this.countParts();
      for (const g of this.home.keys()) if (g !== this.h.stream?.group) this.tint.on(g);
      this.swap();
      const base = Y0 - DROP;
      this.next = new Solid(this.roots(), x, z, 72, solidKind, (px, pz) => base + this.h.heightAt(px, pz));
    }
    if (this.next.work(ms)) {
      this.solid = this.next;
      this.next = null;
    }
  }
  /** 부딪힘을 셈할 모형들 */
  private roots() {
    const off = new Set(this.swaps.map((s) => s.src)), l: THREE.Object3D[] = this.swaps.map((s) => s.g);
    for (const { rest } of this.regrown.meshes) if (rest) l.push(rest);
    for (const g of this.home.keys()) l.push(...g.children.filter((c) => !off.has(c) && !mapOnly(c)));
    for (const g of [...this.home.keys(), ...l]) g.updateMatrixWorld(true);
    return l;
  }
  private tint: Tint;
  /** 걷는 동안 바꿔 끼운 화강암 봉우리·바위의 원래 재질 */
  private crags = new Map<THREE.Mesh, THREE.Material>();
  private stream = 0; // 청계천 물 높이 (없으면 0)
  /** 모형 벽·기둥에서 막히고 모형 바닥을 딛는 지역인가 */
  readonly firm: boolean;
  private halls: RealHall[] = [];
  private market: MarketWorld | null = null;
  /** 지도 모형 대신 세운 것 (제자리로 옮긴 정전, 문을 연 광화문) */
  private swaps: ReturnType<typeof realModels> = [];
  private swap() {
    if (this.swapped) return;
    this.swapped = true;
    this.swaps = realModels([...this.home.keys()], this.halls, this.mats.hanok);
    // 모형에 딸린 각진 나무는 거리용 나무로
    const off = new Set(this.swaps.map((s) => s.src));
    this.regrown = { items: [], meshes: [] };
    for (const r of this.home.keys()) {
      if (r === this.h.stream?.group) continue;
      r.updateMatrixWorld(true);
      for (const c of r.children) {
        if (off.has(c)) continue;
        replant(c, this.regrown);
        for (const d of c.children) if (d.children.length) replant(d, this.regrown);
      }
    }
    this.plants = new Spots();
    this.regrown.items.forEach((i) => this.plants.add(i));
    for (const { src, rest } of this.regrown.meshes) {
      src.visible = false;
      if (rest) this.scene.add(rest);
    }
    this.propsAt.set(1e9, 0);
    for (const { src, g } of this.swaps) {
      src.visible = false;
      this.scene.add(g);
      this.thin(g);
    }
  }
  private regrown: Replant = { items: [], meshes: [] };
  private plants = new Spots();
  private swapped = false;
  private unswap() {
    this.swapped = false;
    for (const { src, rest } of this.regrown.meshes) {
      src.visible = true;
      if (!rest) continue;
      this.scene.remove(rest);
      rest.geometry.dispose();
    }
    this.regrown = { items: [], meshes: [] };
    this.plants = new Spots();
    for (const { g } of this.swaps) {
      this.scene.remove(g);
      g.userData.free?.();
    }
    this.swaps = [];
  }

  /** 지도 땅의 바닥 높이 (모형 바닥은 foot). from: 지금 발 높이 (다리 위인지 밑인지) */
  floor(x: number, z: number, from?: number) {
    return this.surface(x, z, from).y;
  }
  /** 걷는 사람 자리 (다리 위인지 밑인지 가리려고) */
  private stand = { x: 1e9, z: 0, y: 0 };
  /** 발 디딜 높이. 실물 크기 다리에선 지금 높이에서 올라설 수 있는 가장 높은 상판, wall = 앞을 막는 다리 몸통·난간 */
  private surface(x: number, z: number, from?: number) {
    const g = Y0 + this.H(x, z) + this.field.step(x, z), out = { y: g, on: false, wall: false };
    const D = this.h.decks(x, z, g - Y0);
    const near = Math.hypot(this.stand.x - x, this.stand.z - z) < 4;
    if (this.firm || (!D.length && !(near && this.stand.y > g + 1.2))) return out;
    let y0 = from ?? (near ? this.stand.y : g);
    // 강·바다 위에서 걷기를 시작하면 가장 낮은 상판(잠수교)에 섬
    if (!near && D.length && y0 < g + 1 && !this.field.open(x, z)) y0 = Math.min(...D.map((d) => d.y));
    for (const d of D) {
      if (d.y <= y0 + 1) {
        if (d.y > out.y - 0.3 && (!out.on || d.y > out.y)) {
          out.y = d.y;
          out.on = true;
        }
      } else if (d.lo < y0 + 1.9) out.wall = true;
    }
    if (near && y0 - out.y > 1.2) out.wall = true; // 난간 너머 허공
    return out;
  }
  /** 지도 땅의 높이. 물길·연못처럼 땅이 뚫려 있어 모형 바닥만 딛는 자리는 -Infinity */
  private base(x: number, z: number) {
    const o = this.field.over, s = o?.step(x, z) ?? null;
    if (s !== null ? s < -1 : o?.blocks(x, z)) return -Infinity;
    return s === null && this.field.inside("w", x, z) ? -Infinity : this.floor(x, z);
  }
  private footKind = 0;
  /** 높이 y에 있는 사람의 발밑. 디딜 곳이 없으면 -Infinity */
  private under(x: number, z: number, y: number) {
    this.footKind = 0;
    if (!this.solid) return this.floor(x, z, y);
    const h = this.solid.floor(x, z, y, this.base(x, z));
    this.footKind = this.solid.floorKind;
    return h;
  }
  /** 발밑 높이 (디딜 곳이 없으면 지도 땅) */
  foot(x: number, z: number, y: number) {
    const h = this.under(x, z, y);
    return h > y - 12 ? h : this.floor(x, z);
  }
  /** 담·기둥·나무·차·모형에 부딪히거나 디딜 수 없는 자리인가 (y: 발 높이) */
  /** 둘레에 시장 통로가 있으면 그 안에서 걷기 시작할 자리 [x, z, 얼굴] */
  aisle(x: number, z: number, R: number): [number, number, number] | null {
    return this.market?.start(x, z, R, (u, v) => this.blocked(u, v)) ?? null;
  }
  blocked(x: number, z: number, y?: number) {
    const s = this.surface(x, z, y);
    if (s.wall) return true;
    if (!s.on && (this.field.building(x, z) >= 0 || (!this.firm && this.field.ghost(x, z)) || this.field.wall(x, z) < 0.3 || !this.field.open(x, z, 0.35, !this.solid))) return true;
    if (this.solid && !s.on) { // 다리 상판에 서 있으면 상판이 바닥
      const h = this.under(x, z, y ?? s.y);
      if (h === -Infinity || this.footKind === 1 || !this.solid.free(x, z, h)) return true;
    }
    for (const p of this.propHits) if (Math.hypot(p.x - x, p.z - z) < p.r + 0.18) return true;
    return this.life.hit(x, z);
  }
  /** 가려는 자리를 벽·기둥 겉으로 밀어냄 (못 가면 null) */
  slide(x: number, z: number, y?: number, solid: Solid | null = null, loose = false): [number, number] | null {
    if (!this.firm) {
      const deck = this.surface(x, z);
      if (deck.wall || (deck.on && deck.y > Y0 + this.H(x, z) + 0.6)) {
        if (deck.wall) return this.nudge(x, z, (a, b) => this.surface(a, b).wall);
        return this.life.aside(x, z);
      }
    }
    for (let k = 0; k < 2; k++) {
      for (const p of this.propHits) {
        const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), R = (p.r + 0.24) * (1 - this.soft);
        if (d >= R) continue;
        const a = Math.atan2(dz, dx) + 0.35; // 정면으로 부딪쳐도 옆으로 돌아가게 조금 틀어 밀기
        x = p.x + Math.cos(a) * R;
        z = p.z + Math.sin(a) * R;
      }
      const w = this.field.wall(x, z);
      if (w < 0.34) {
        const gx = this.field.wall(x + 0.04, z) - this.field.wall(x - 0.04, z), gz = this.field.wall(x, z + 0.04) - this.field.wall(x, z - 0.04);
        const g = Math.hypot(gx, gz);
        if (g < 1e-4) return null;
        x += (gx / g) * (0.345 - w);
        z += (gz / g) * (0.345 - w);
      }
      if (solid) {
        const p = solid.push(x, z, y ?? 0);
        if (!p) return null;
        [x, z] = p;
      }
    }
    // 청계천 난간: 가장 가까운 바깥으로
    const o = this.field.over;
    if (!this.solid && o?.blocks(x, z)) {
      const b = this.nudge(x, z, (p, q) => o.blocks(p, q));
      if (!b) return null;
      [x, z] = b;
    }
    // 명소 모형이 선 자리: 이미 안이면(걷기 시작한 자리) 나올 때까지는 그냥 둠
    if (!this.firm && !loose && this.field.ghost(x, z)) {
      const b = this.nudge(x, z, (p, q) => this.field.ghost(p, q));
      if (!b) return null;
      [x, z] = b;
    }
    const c = this.life.aside(x, z); // 세워 둔 듯한 차는 옆면을 따라 비켜 감
    if (!c) return null;
    [x, z] = c;
    if (this.field.building(x, z) >= 0 || this.field.wall(x, z) < 0.25 || !this.field.open(x, z, 0.3, !this.solid)) return null;
    return [x, z];
  }
  /** 장애물에 파고든 깊이(m). 0 이하면 빈자리, 3이면 얼마나 깊은지 모르는 막힌 곳(물·모형·차) */
  private pen(x: number, z: number, y: number, solid: Solid | null, loose: boolean) {
    if (!this.firm) {
      const deck = this.surface(x, z, y);
      if (deck.wall) return 3;
      if (deck.on && deck.y > Y0 + this.H(x, z) + 0.6) return this.life.hit(x, z) ? 3 : -1;
    }
    const w = this.field.wall(x, z);
    if (this.field.building(x, z) >= 0) return 0.5 + w; // 건물 안: 벽 쪽으로 갈수록 얕음
    let m = 0.25 - w;
    if (this.soft < 1) for (const p of this.propHits) m = Math.max(m, (p.r + 0.2) * (1 - this.soft) - Math.hypot(p.x - x, p.z - z));
    if (!this.field.open(x, z, 0.3, !this.solid) || (!this.solid && this.field.over?.blocks(x, z)) || (!this.firm && !loose && this.field.ghost(x, z))) return 3;
    if ((solid && !solid.free(x, z, y, BODY - 0.08)) || this.life.hit(x, z)) return 3;
    return m;
  }
  /** 한 발(12~25cm) 옮김. 막히면 벽·물가·기둥을 따라 비켜 가고, 그래도 안 되면 false. floor: 명소 모형 바닥까지 아는 높이 셈 (없으면 지도 땅) */
  move(p: { x: number; y: number; z: number }, dx: number, dz: number, floor?: (x: number, z: number, y: number) => number) {
    const { hw, hd } = this.h, L2 = dx * dx + dz * dz;
    if (L2 < 1e-10) return false;
    // 이미 모형에 끼어 있으면(걷기 시작한 자리 등) 빠져나올 때까지 모형 벽은 없는 셈
    const solid = this.solid && this.solid.free(p.x, p.z, p.y, BODY - 0.08) ? this.solid : null;
    const loose = !this.firm && this.field.ghost(p.x, p.z);
    const land = (x: number, z: number) => {
      if (Math.abs(x) > hw - 2 && Math.abs(x) >= Math.abs(p.x)) return false;
      if (Math.abs(z) > hd - 2 && Math.abs(z) >= Math.abs(p.z)) return false;
      if (!this.solid && this.field.over?.blocks(x, z)) return false;
      if (!this.firm) {
        const y = floor ? floor(x, z, p.y) : this.floor(x, z, p.y);
        if (y - p.y > 1.3) return false; // 1.3m 넘는 턱은 벽
        p.y = y;
      } else {
        const y = this.under(x, z, p.y);
        if (this.solid && (y === -Infinity || this.footKind === 1 || p.y - y > FALL)) {
          if (this.under(p.x, p.z, p.y) !== -Infinity) return false; // 지금 자리도 허공이면 그냥 가게 둠
          p.y = this.floor(x, z);
        } else p.y = y;
      }
      p.x = x;
      p.z = z;
      return true;
    };
    for (const a of [0, 0.6, -0.6, 1.2, -1.2]) {
      const c = Math.cos(a), s = Math.sin(a), k = a ? c : 1;
      const q = this.slide(p.x + (dx * c - dz * s) * k, p.z + (dx * s + dz * c) * k, p.y, solid, loose);
      // 밀려서 제자리이거나 되돌아가면 안 간 것
      if (!q || (q[0] - p.x) * dx + (q[1] - p.z) * dz < L2 * (a ? 0.1 : 0.25)) continue;
      if (land(q[0], q[1])) return true;
    }
    // 나무와 벽 사이처럼 양쪽에서 서로 밀어내는 틈: 밀지 않고, 파고드는 깊이가 늘지 않는 쪽으로만 그대로 옮김
    const m0 = this.pen(p.x, p.z, p.y, solid, loose);
    for (const a of [0, 0.35, -0.35, 0.8, -0.8, 1.25, -1.25]) {
      const c = Math.cos(a), s = Math.sin(a), k = Math.max(0.35, c);
      const x = p.x + (dx * c - dz * s) * k, z = p.z + (dx * s + dz * c) * k, m = this.pen(x, z, p.y, solid, loose);
      if (m > 0 && !(m < m0 - 1e-5 || (m0 >= 3 && m <= m0))) continue;
      if (land(x, z)) return true;
    }
    return false;
  }
  /** 물건(화분·간판·벤치·세운 차·좌판)을 비집고 지나가는 정도 0~1. 벽·물가는 그대로 막음 */
  private soft = 0;
  private squeeze = false;
  /** 밀어도 맴도는 자리: 재기 시작한 곳, 민 시간(초), 다음에 살펴볼 때, 여섯 쪽으로 민 시간 */
  private held = { x: 1e9, z: 0, t: 0, next: 0.5, dirs: new Float32Array(6) };
  /** 걷기를 새로 시작하거나 자리를 옮겼을 때 */
  unhold() {
    this.held.x = 1e9;
    this.soft = 0;
    this.squeeze = false;
  }
  /** 걸림 풀기 (매 프레임). (dx, dz) = 밀고 있는 쪽, 안 밀면 0. auto = 쿠폰·사람에게 저절로 다가가는 중.
   *  0.5m 안에서 맴돌며 밀고 있으면, 나갈 쪽이 적은 틈에서는 물건을 비집고 지나가게 하고,
   *  그래도 막힌 자리이거나 여러 쪽으로 밀어도 안 되면 옮겨 갈 트인 자리 [x, z]를 돌려줌 */
  loosen(p: { x: number; y: number; z: number }, dx: number, dz: number, dt: number, auto: boolean, floor?: (x: number, z: number, y: number) => number): [number, number] | null {
    const h = this.held, push = !!(dx || dz);
    if (Math.hypot(p.x - h.x, p.z - h.z) > 0.5) {
      h.x = p.x;
      h.z = p.z;
      h.t = 0;
      h.next = 0.5;
      h.dirs.fill(0);
    } else if (push) {
      h.t += dt;
      h.dirs[Math.floor(((Math.atan2(dx, dz) / (Math.PI * 2) + 1) % 1) * 6) % 6] += dt;
    }
    // 틈을 빠져나왔고 물건과 겹쳐 있지 않으면 다시 단단하게
    if (this.squeeze && h.t < 0.3 && !this.propHits.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 0.25)) this.squeeze = false;
    this.soft = Math.max(0, Math.min(1, this.soft + (this.squeeze ? dt : -dt) / 0.3));
    if (!push || h.t < h.next) return null;
    h.next = h.t + 0.45;
    const tried = h.dirs.reduce((n, v) => n + (v > 0.25 ? 1 : 0), 0);
    if (!this.squeeze) {
      if (auto || tried > 2 || this.exits(p, floor) < 7) this.squeeze = true;
      return null;
    }
    if (this.soft < 1 || !(h.t > 2.4 && tried > 3) && this.exits(p, floor) > 3) return null;
    const q = this.rescue(p, floor);
    if (q) this.unhold();
    return q;
  }
  /** 실제 걸음 폭(5cm)으로 열두 쪽으로 걸어 far(m) 넘게 나갈 수 있는 쪽 수. need = 이만큼이면 그만 셈 */
  private exits(p: { x: number; y: number; z: number }, floor?: (x: number, z: number, y: number) => number, far = 0.6, need = 12) {
    let n = 0;
    const step = far > 1 ? 0.12 : 0.05;
    for (let k = 0; k < 12 && n < need; k++) {
      const q = { x: p.x, y: p.y, z: p.z }, dx = Math.cos(k * 0.5236) * step, dz = Math.sin(k * 0.5236) * step;
      for (let i = 0; i < (far / step) * 1.6; i++) if (!this.move(q, dx, dz, floor)) break;
      if (Math.hypot(q.x - p.x, q.z - p.z) > far) n++;
    }
    return n;
  }
  /** 가장 가까운 트인 자리 [x, z]: 사방으로 나갈 수 있고 어느 쪽으로든 4m는 걸어지는 곳(막힌 마당 말고) */
  private rescue(p: { x: number; y: number; z: number }, floor?: (x: number, z: number, y: number) => number): [number, number] | null {
    const soft = this.soft;
    this.soft = 0;
    let out: [number, number] | null = null;
    for (let r = 0.6; r < 26 && !out; r += r < 4 ? 0.4 : 1.5)
      for (let k = 0; k < 16 && !out; k++) {
        const x = p.x + Math.cos(k * 0.3927 + r) * r, z = p.z + Math.sin(k * 0.3927 + r) * r;
        if (Math.abs(x) > this.h.hw - 4 || Math.abs(z) > this.h.hd - 4 || this.blocked(x, z)) continue;
        const y = floor ? floor(x, z, p.y) : this.foot(x, z, p.y), q = { x, y, z };
        if (Math.abs(y - p.y) > (r < 8 ? 1.4 : 4)) continue; // 다리 위·물길 아래처럼 다른 층으로는 안 보냄
        if (this.exits(q, floor, 0.6, 8) >= 8 && this.exits(q, floor, 4, 1)) out = [x, z];
      }
    this.soft = soft;
    return out;
  }
  /** 사람과 닿았나: 닿은 만큼 물러서고, 아바타는 어깨를 틀거나 휘청임. 돌려주는 값 = 부딪힌 세기와 밀린 쪽·비켜 갈 옆걸음 */
  meet(p: { x: number; y: number; z: number }, face: number, vx: number, vz: number, dt: number) {
    const T = this.life.meet(p.x, p.y, p.z, face, vx, vz, dt);
    if (T.x || T.z) this.move(p, T.x, T.z);
    const g = this.human?.gait;
    if (g) {
      g.brush = this.act ? 0 : T.tw;
      if (T.hit > 0.7 && this.t0 > this.jolted) {
        this.jolted = this.t0 + 0.7;
        g.jolt(T.nx, T.nz, Math.min(1, T.hit / 5));
      }
    }
    return T;
  }
  private jolted = 0;
  // ───────── 점프 (leap.ts): 앞의 낮은 담·장애물을 넘을 길
  private solidTop(x: number, z: number, y: number, s: Solid): number {
    // 무릎 턱부터 넘을 수 있는 높이까지, 겹쳐 얹힌 것(난간 위 기둥 머리 등)은 한 번 더 봄
    let m = s.crest(x, z, y + 0.3, y + LEAP + 0.1, 0.16);
    if (m > y + LEAP) return Infinity;
    if (m === -Infinity) m = y;
    return s.crest(x, z, m + 0.12, m + 1.15, 0.16) === -Infinity ? m : Infinity; // 그 위로 몸이 지나갈 만큼 비어 있나
  }
  private terrain(floor?: (x: number, z: number, y: number) => number): Terrain {
    const f = this.field, on = (x: number, z: number, y: number) => (this.firm ? this.under(x, z, y) : floor ? floor(x, z, y) : this.floor(x, z, y));
    return {
      drop: this.firm ? FALL : 1.3,
      step: this.firm ? 0.46 : 1.3,
      blocked: (x, z, y) => Math.abs(x) > this.h.hw - 4 || Math.abs(z) > this.h.hd - 4 || this.blocked(x, z, y),
      floor: on,
      crowd: (x, z, y) => this.life.at(x, z, y),
      roomy: (x, y, z) => this.exits({ x, y, z }, floor, 0.6, 4) >= 4,
      top: (x, z, y) => {
        const no = { y: Infinity, soft: false };
        const wall = (o: number) => f.wall(x, z, true, o) < 0.27;
        if (f.building(x, z) >= 0 || (!this.firm && (f.ghost(x, z) || this.surface(x, z, y).wall)) || wall(LEAP) || !f.open(x, z, 0.1, !this.solid) || this.life.hit(x, z)) return no;
        const g = this.firm ? this.base(x, z) : on(x, z, y);
        let h = g, soft = false;
        if (h === -Infinity && !this.solid) return no;
        const w = f.lowWall(x, z, 0.24);
        if (w) h = Math.max(h, Y0 + this.H(x, z) + f.step(x, z) + w);
        for (const p of this.propHits) {
          const d = Math.hypot(p.x - x, p.z - z);
          if (d > (p.it ? 3 : p.r + 0.12)) continue;
          if (!p.it) return no; // 나무·상인
          const t = itemTop(p.it, this.a.kit.get(p.it.k), x, z);
          if (t < 0.05) continue;
          if (p.it.y + t > h) {
            h = p.it.y + t;
            soft = SOFT.has(p.it.k);
          }
        }
        if (this.solid) {
          const m = this.under(x, z, y + LEAP - 0.46); // 올라설 바닥
          if (this.footKind === 1 || m === -Infinity) return no; // 물 위로는 안 넘음
          const c = this.solidTop(x, z, Math.max(y, m), this.solid);
          if (c > h) [h, soft] = [c, false];
        }
        return { y: h, soft };
      },
    };
  }
  /** (dx, dz) 쪽으로 빠르기 v로 뛰면 넘어갈 길 (넘을 것이 없거나 못 넘으면 null). wide = 비스듬한 쪽도 봄 */
  leapPath(p: { x: number; y: number; z: number }, dx: number, dz: number, v: number, floor?: (x: number, z: number, y: number) => number, wide = true): Plan | null {
    return planLeap(this.terrain(floor), p, dx, dz, v, wide);
  }
  // ───────── 높은 곳 (aloft.ts): 지붕·담 위와 공중
  /** 지도 땅이나 다리 상판의 높이. 물 위면 -Infinity */
  private deckOr(x: number, z: number, y: number) {
    if (this.firm) {
      const b = this.base(x, z);
      if (b !== -Infinity || !this.solid) return b;
      const h = this.under(x, z, y); // 청계천 물가 길처럼 땅이 뚫린 자리는 모형 바닥
      return this.footKind !== 1 && h < Y0 + this.H(x, z) + 0.3 ? h : -Infinity;
    }
    const g = Y0 + this.H(x, z) + this.field.step(x, z);
    let h = this.field.open(x, z, 0.3) ? g : -Infinity;
    for (const d of this.h.decks(x, z, g - Y0)) if (d.y <= y + 0.46 && d.y > h) h = d.y;
    return h;
  }
  readonly aloft = new Aloft({
    roots: () => [
      ...this.tall,
      ...(this.market ? this.market.group.children.filter((c) => !(c as THREE.InstancedMesh).isInstancedMesh) : []),
      ...(this.firm ? this.roots() : [...this.home.keys()].flatMap((g) => (g.updateMatrixWorld(true), g.children.filter((c) => !mapOnly(c))))),
    ],
    kind: (m) => (this.own.has(m.material as THREE.Material) ? 0 : solidKind(m)),
    land: (x, z) => Y0 + this.h.heightAt(x, z),
    ground: (x, z, y) => this.deckOr(x, z, y),
    roof: (x, z) => {
      const i = this.field.building(x, z);
      if (i < 0) return -Infinity;
      const H = Math.max(3.4, this.field.data.b[i][0]);
      return Y0 + this.field.base(i, this.H) + H - (H > 7 ? 0.75 : 0.02);
    },
    low: (x, z, h) => {
      if (h > 4) return false;
      const f = this.field;
      if (f.lowWall(x, z, 0.27) > h || (h < 1.4 && f.wall(x, z, true, 1e9) < 0.25) || (h < 1.5 && this.life.hit(x, z))) return true;
      return this.propHits.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 0.2 && (p.it ? itemTop(p.it, this.a.kit.get(p.it.k), x, z, 0.3) : 2.4) > h);
    },
    stand: (x, z, y) => {
      const s = this.stand, [sx, sy, sz] = [s.x, s.y, s.z];
      [s.x, s.y, s.z] = [x, y, z];
      const ok = !this.blocked(x, z, y) && !this.life.at(x, z, y) && this.exits({ x, y, z }, undefined, 0.6, 3) >= 3;
      [s.x, s.y, s.z] = [sx, sy, sz];
      return ok;
    },
    alley: (x, z) => this.field.wall(x, z, false) < 1.1,
    bound: (x, z) => Math.abs(x) < this.h.hw - 2 && Math.abs(z) < this.h.hd - 2,
  });
  /** 높은 점프 (high.ts) */
  readonly high = new High(this.aloft);
  private own = new Set<THREE.Material>();

  // ───────── 날기 (flight.ts): 부딪힘은 위에서 내려다본 높이(skymap.ts), 내려설 자리는 aloft.ts로
  private skymap: SkyMap | null = null;
  private mapped = 0; // 높이 지도를 그렸을 때 지어 둔 것의 수
  /** 나는 동안 발밑에서 잰 높이와 빠르기 (걷는 동안은 0) */
  private alt = 0;
  private rush = 0;
  private solidOf = new Map<THREE.Object3D, boolean>();
  /** 날 때 묻는 것들: 자리마다의 높이, 내려설 자리 */
  readonly heaven: Sky;
  /** 그 자리에서 가장 높은 겉: 높이 지도 + (아직 못 읽었을 때를 위해) 지도 자료의 땅·건물 */
  private top(x: number, z: number) {
    const f = this.field, i = f.building(x, z, true); // 건물 밑 통로도 하늘에서는 막힌 것으로
    let y = Y0 + this.H(x, z);
    if (i >= 0) y = Math.max(y, Y0 + f.base(i, this.H) + Math.max(3.4, f.data.b[i][0]));
    return Math.max(y, this.skymap?.at(x, z) ?? -Infinity);
  }
  /** 날기 시작. launched = 이미 떠 있음 */
  takeoff(p: { x: number; y: number; z: number }, vx: number, vy: number, vz: number, launched: boolean) {
    this.unhold();
    this.high.stop();
    this.skymap ??= new SkyMap(this.h.renderer, this.scene, (mark) => {
      const go = (o: THREE.Object3D) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          let k = this.solidOf.get(m);
          if (k === undefined) this.solidOf.set(m, (k = this.own.has(m.material as THREE.Material) || solidKind(m) >= 0));
          if (k) mark(m);
        }
        for (const c of o.children) go(c);
      };
      for (const o of this.aloft.roots) go(o);
    });
    this.mapped = -1;
    this.skymap.keep(p.x, p.z, 0, 0, true);
    if (!this.heaven.ceil) {
      // 가장 높은 땅에서 CEIL까지. 더 높은 탑이 있으면 그 위까지
      let y = 0;
      for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) y = Math.max(y, this.h.heightAt((i / 6 - 1) * this.h.hw * 0.98, (j / 6 - 1) * this.h.hd * 0.98));
      y += CEIL;
      for (const g of this.home.keys()) for (const c of g.children) if (!mapOnly(c)) y = Math.max(y, Math.min(700, tmpB.setFromObject(c).max.y) + 45);
      this.heaven.ceil = Y0 + y;
    }
    return new Flight(p, vx, vy, vz, this.lead, launched);
  }
  /** 나는 동안 매 프레임: 높이 지도를 따라 옮기고, 내려갈 때는 내려설 자리 둘레의 모양을 담음 */
  soarOn(F: Flight, p: THREE.Vector3) {
    const n = this.tall.length;
    this.skymap?.keep(p.x, p.z, F.v.x, F.v.z, n !== this.mapped && (this.mapped < 0 || n - this.mapped > 12 || !this.jobs.length));
    if (this.skymap && this.mapped !== n) this.mapped = n;
    if (F.mode === "land" || this.alt < 12) this.aloft.keep(p.x, p.z, F.mode === "land" ? 9 : 2, p.y);
    return this.heaven;
  }
  private came = 0;
  /** 순간이동한 자리(x, z)의 둘레가 다 지어지고 높이 지도까지 새로 읽었는가. first = 막 옮긴 참. 매 프레임 물음 */
  arrived(x: number, z: number, first: boolean) {
    if (first) this.came = 0;
    if (this.jobs.length && (Math.hypot(this.jobsAt.x - x, this.jobsAt.y - z) > 90 || this.jobs[this.jobs.length - 1].d < 220)) return false;
    if (this.alt < 45 && this.making) return false;
    const m = this.skymap;
    if (!m) return true;
    if (!this.came) {
      if (!m.redraw(x, z)) return false;
      this.came = m.n;
      this.mapped = this.tall.length;
    }
    return m.got >= this.came;
  }
  /** 내려섬: 지붕이면 지붕 걷기로 이어 줌 */
  alightAt(S: Site) {
    this.unhold();
    if (S.roof) this.high.perch(S);
    this.alt = this.rush = 0;
    this.propsAt.set(1e9, 0);
  }
  /** (x, z)에서 가장 가까운 내려설 자리: 하늘이 트인 땅이나 판판한 지붕 */
  private landing(x: number, z: number, y: number): Site | null | undefined {
    const a = this.aloft;
    if (!a.ready(x, z) || (this.firm && !(this.solid && Math.hypot(this.solid.x - x, this.solid.z - z) < 34))) return undefined;
    const flat = (px: number, pz: number, f: number) => {
      let wide = 0;
      for (let k = 0; k < 8; k++) {
        const c = Math.cos(k * 0.7854), s = Math.sin(k * 0.7854);
        if (!(Math.abs(a.floor(px + c * 0.5, pz + s * 0.5, f) - f) < 0.24)) return false;
        if (Math.abs(a.floor(px + c * 1.05, pz + s * 1.05, f) - f) < 0.3) wide++;
      }
      return wide > 4 && a.free(px, pz, f);
    };
    for (const r of [0, 0.5, 1, 1.6, 2.4, 3.4, 4.6, 6, 8, 11, 15, 20, 26, 32])
      for (let k = 0, n = r ? (r < 3 ? 8 : 14) : 1; k < n; k++) {
        const px = x + Math.cos((k / n) * 6.2832 + r) * r, pz = z + Math.sin((k / n) * 6.2832 + r) * r;
        if (Math.abs(px) > this.h.hw - 6 || Math.abs(pz) > this.h.hd - 6) continue;
        const h = this.top(px, pz);
        if (h > y + 1.5) continue; // 나보다 높은 곳으로는 안 감
        const f = a.floor(px, pz, h + 0.3);
        if (f === -Infinity || f < h - 0.8) continue; // 물이거나, 그 위에 덮인 것이 있음
        if (a.grounded(px, pz, f)) {
          const q = a.spot(px, pz, f + 0.1, 0);
          if (q) return { x: px, y: q[1], z: pz, roof: false };
        } else if (flat(px, pz, f)) return { x: px, y: f, z: pz, roof: true };
      }
    // 둘레 32m가 다 물이면 가장 가까운 땅 (거기까지 날아가 다시 찾음)
    for (let r = 36; r <= 120; r += 6)
      for (let k = 0; k < 24; k++) {
        const px = x + Math.cos(k * 0.2618) * r, pz = z + Math.sin(k * 0.2618) * r;
        if (Math.abs(px) < this.h.hw - 10 && Math.abs(pz) < this.h.hd - 10 && this.field.land(px, pz, false) > 5 && this.field.building(px, pz, true) < 0 && this.top(px, pz) < y) return { x: px, y: this.top(px, pz), z: pz, roof: false, far: true };
      }
    return null;
  }
  /** 높이 떠 있을 때 바로 아래 바닥에 비추는 동그라미 (내려설 곳이 보이게) */
  private spotMark: THREE.Mesh | null = null;
  private markSpot(p: { x: number; y: number; z: number }, F?: Flight | null) {
    // 나는 동안: 내려가는 중이면 정한 자리에, 낮게 떠 있으면 바로 아래에
    const h = this.high, S = F?.up ? (F.site ?? (F.agl < 70 ? { x: p.x, y: F.ground, z: p.z } : null)) : null;
    const on = S ?? { x: p.x, y: h.under, z: p.z }, up = S || (h.on && h.fly) ? p.y - on.y : 0;
    if (!this.spotMark) {
      if (up < 1) return;
      const m = new THREE.MeshBasicMaterial({ color: 0x0b0f16, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
      this.spotMark = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28).rotateX(-Math.PI / 2), m);
      this.spotMark.renderOrder = 5;
      this.scene.add(this.spotMark);
    }
    const o = this.spotMark, k = Math.min(1, Math.max(0, (up - 0.8) / 2.5));
    o.visible = k > 0;
    o.position.set(on.x, on.y + 0.04, on.z);
    o.scale.setScalar(1 + up * 0.06);
    (o.material as THREE.MeshBasicMaterial).opacity = 0.5 * k;
  }
  /** 막힌 자리에서 0.5m 안의 가장 가까운 트인 자리 */
  private nudge(x: number, z: number, bad: (x: number, z: number) => boolean): [number, number] | null {
    for (let r = 0.06; r < 0.5; r += 0.06)
      for (let k = 0; k < 16; k++) {
        const px = x + Math.cos(k * 0.3927) * r, pz = z + Math.sin(k * 0.3927) * r;
        if (!bad(px, pz)) return [px, pz];
      }
    return null;
  }
  /** 점프 시작 (plan이 없으면 그 자리에서). 지금 디딘 발로 밀어 차고 반대 다리가 앞에 나감 */
  leap(plan: Plan | null, p: { x: number; y: number; z: number }, v: number, going: boolean) {
    return new Leap(plan, { x: p.x, y: p.y, z: p.z }, v, this.lead, going, this.life.umbrella);
  }
  /** 다음에 앞으로 나갈 다리 (1 왼쪽) */
  get lead(): 1 | -1 {
    const g = this.human?.gait;
    return g && g.m > 0.3 && g.ph < 0.5 ? -1 : 1;
  }
  /** 앞에 나간 발로 내려섬: 걸음도 그 발부터 이어지게 */
  alight(side: 1 | -1) {
    this.unhold();
    if (this.human) this.human.gait.ph = side > 0 ? 0.04 : 0.54;
  }
  /** 뛰어넘는 동안: 행인·차는 나를 알아보고 비키지만 나를 밀지는 않음 */
  passing(p: { x: number; y: number; z: number }, face: number, vx: number, vz: number, dt: number) {
    this.life.meet(p.x, p.y, p.z, face, vx, vz, dt);
    if (this.human) this.human.gait.brush = 0;
  }
  /** 카메라가 벽에 박히는가. y를 주면 그 아래로 지나는 낮은 담은 넘어서 봄. 높은 곳에선 지붕 위로 */
  camBlocked(x: number, z: number, y?: number) {
    if (this.high.on && y !== undefined && y > Y0 + this.H(x, z) + 3) {
      const i = this.field.building(x, z);
      return i >= 0 && y < Y0 + this.field.base(i, this.H) + Math.max(3.4, this.field.data.b[i][0]) + 0.25;
    }
    return this.field.building(x, z) >= 0 || this.field.wall(x, z, true, y === undefined ? 0 : y - Y0 - this.H(x, z) - 0.2) < 0.35;
  }
  /** a와 b 사이를 낮은 담이 가로막는가 */
  lowBetween(ax: number, az: number, bx: number, bz: number) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3);
    for (let i = 1; i <= n; i++) if (this.field.lowWall(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, 0.2) > 0.9) return true;
    return false;
  }
  /** a에서 b로 모형에 막히지 않고 보이는 만큼 (0~1) */
  sight(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    if (this.high.on) return this.aloft.sight(ax, ay, az, bx, by, bz);
    return this.solid ? this.solid.sight(ax, ay, az, bx, by, bz) : 1;
  }

  // ───────── 프레임
  /** foot = 발밑 땅 높이 (점프해 떠 있으면 y와 다름), air = 공중 몸짓 */
  update(t: number, dt: number, p: { x: number; y: number; z: number; face: number; speed: number; camYaw: number; hide?: boolean; foot?: number; air?: Air | null; rise?: number; fly?: Flight | null }, cam: THREE.PerspectiveCamera) {
    this.t0 += dt;
    U.uTime.value = t;
    const F = p.fly, alt = (this.alt = F ? Math.max(0, F.agl) : 0), rush = (this.rush = F ? F.speed : 0);
    if (this.firm && alt < 60) this.solids(p.x, p.z, F?.mode === "land" ? 7 : this.solid ? 2.5 : 8);
    this.stand.x = F?.up ? 1e9 : p.x;
    this.stand.y = p.foot ?? p.y;
    this.stand.z = p.z;
    this.fences(p.x, p.z, 3);
    if (alt < 45 || F?.mode === "land") this.nearGround(p.x, p.z, this.hurry ? 40 : 4); // 높이 뜨면 촘촘한 땅은 안 보임
    if (alt < 60) this.nameBoards(p.x, p.z, this.hurry ? 4 : 1);
    this.work(p.x, p.z, this.hurry ? 60 : this.t0 < 1 ? 14 : F ? 7 : 4);
    if (!this.far || this.bakedRime !== U.uRime.value) this.bakeTrees();
    if (Math.hypot(this.propsAt.x - p.x, this.propsAt.y - p.z) > 7 + alt * 0.12 + rush * 0.3 || (this.jobs.length && this.built.walls !== this.lastWalls)) {
      this.lastWalls = this.built.walls;
      this.fillProps(p.x, p.z);
    }
    const ph = phase(t);
    let dirty: Pool | null = null;
    for (const s of this.signals) {
      const g = (s.it.ns ? ph.ns : ph.ew) ? 1 : 0;
      if (s.it.a[1] !== g) {
        s.it.a[1] = g;
        const at = s.pool.mesh.geometry.getAttribute("iA") as THREE.InstancedBufferAttribute;
        at.setY(s.i, g);
        at.needsUpdate = true;
        dirty = s.pool;
      }
    }
    void dirty;
    const m = this.me;
    if (m) {
      m.x = p.x;
      m.y = p.y;
      m.z = p.z;
      m.ry = p.face;
      const run = p.speed > 2.4;
      if (m.sty[0] === WALK.m || m.sty[0] === WALK.jog) m.sty[0] = run ? WALK.jog : WALK.m;
      stepOn(this.a.walk, m, m.sty[0], p.speed * dt, dt, 1);
    }
    const mk = this.market?.crowd(p.x, p.z) ?? 0; // 시장 안에서는 가까이 북적이게
    this.life.reach = mk ? 46 : 88;
    this.life.shadow(!mk || !this.market!.covered(p.x, p.z));
    this.life.maxPeds = (mk ? [96, 72, 50, 32] : [120, 90, 64, 44])[Math.min(3, this.q)];
    if (alt > 30) this.life.maxPeds = Math.round(this.life.maxPeds * (alt > 70 ? 0.2 : 0.5)); // 높은 데서는 사람이 점으로 보임
    this.life.umbrella = U.uWet.value > 0.5;
    this.life.maxCars = [36, 28, 20, 14][Math.min(3, this.q)];
    const me = this.human;
    if (me) {
      me.gait.rise = p.rise ?? 0;
      const roof = this.high.on && !this.high.fly;
      me.update(dt, p, (x, z) => (roof ? Math.max(p.y - 0.4, this.aloft.floor(x, z, p.y)) : this.firm ? this.foot(x, z, p.y + 0.3) : this.floor(x, z, p.y)), this.life.umbrella && !F, this.sunDir);
      const c = Math.cos(p.face), s = Math.sin(p.face), q = me.hand;
      this.life.held = this.life.umbrella && !p.hide && !F ? [p.x + c * q.x + s * q.z, p.y + q.y - GRIP, p.z - s * q.x + c * q.z, p.face] : null;
    }
    this.markSpot(p, F);
    this.market?.update(p.x, p.z, cam.position, p.camYaw, this.q);
    this.pickStep(p);
    this.coupons.update(t, dt, p.x, p.z, this.act?.id);
    this.givers.update(t, dt, p.x, p.z, p.camYaw);
    this.life.update(t, dt, p.x, p.z, p.camYaw, p.hide || me ? null : m, cam.position, () => {
      for (const i of this.parked) this.life.parked(i.k, i.x, i.y, i.z, i.ry, i.a, i.t, Math.hypot(i.x - p.x, i.z - p.z));
    });
  }
  private lastWalls = -1;
  private adapt = 0;

  render(cam: THREE.PerspectiveCamera, dt: number) {
    const r = this.h.renderer;
    U.uEye.value.copy(cam.position);
    this.drift.update(dt, cam.position, 30, r.domElement.height);
    this.sky.dome.position.copy(cam.position);
    this.sky.dome.updateMatrixWorld();
    // 둘레 반사: 첫 프레임은 하늘만으로, 그다음 실제 거리까지 찍음. 70m 옮기면 다시
    const far = !this.alt && this.envAt.distanceTo(cam.position) > 70; // 나는 동안은 다시 찍지 않음
    if (this.envDirty || far) {
      const at = tmpV.set(cam.position.x, cam.position.y + (this.market?.covered(cam.position.x, cam.position.z) ? 15 : 7), cam.position.z); // 시장 지붕 밑이면 지붕 위에서
      const sh = r.shadowMap.autoUpdate;
      r.shadowMap.autoUpdate = false; // 그림자는 화면용 것을 그대로 (면마다 다시 그리지 않게)
      if (this.envN === 0) {
        const s = new THREE.Scene();
        s.add(this.sky.dome);
        this.scene.environment = this.sky.capture(s, at);
        this.scene.add(this.sky.dome);
      } else {
        const hide = [this.life.group, this.fall.group, this.drift.points, this.coupons.group, ...this.home.keys()].filter((o) => o.visible);
        hide.forEach((o) => (o.visible = false));
        this.scene.environment = this.sky.capture(this.scene, at);
        hide.forEach((o) => (o.visible = true));
        this.envDirty = false;
        this.envAt.copy(cam.position);
      }
      this.envN++;
      r.shadowMap.autoUpdate = sh;
    }
    // 눈이 그늘에 익듯: 좁은 골목·그늘에선 조금 밝게
    const open = this.field.sky(cam.position.x, cam.position.z, cam.position.y - 1.5);
    const cov = this.market?.covered(cam.position.x, cam.position.z) ?? 0; // 시장 지붕 아래는 따로 셈한 빛이라 덜 밝힘
    const want = THREE.MathUtils.lerp(1.62 - 0.62 * THREE.MathUtils.smoothstep(open, 0.25, 0.85), 1.22, cov);
    this.adapt += (want - this.adapt) * (this.adapt ? Math.min(1, dt * 1.2) : 1);
    this.tune(performance.now());
    r.toneMapping = THREE.NoToneMapping;
    // 가까운 물 (연못·청계천)에는 맑은 날에도 화면 공간 반사를 씀
    const near = this.q < 3 ? this.field.ponds.filter((p) => Math.hypot(p.x - cam.position.x, p.z - cam.position.z) < p.r + 45)[0] : undefined;
    this.post.water.set(near ? this.level(near) : -999, this.q < 3 && this.stream && this.field.over?.step(cam.position.x, cam.position.z) !== null && cam.position.y < -0.5 ? this.stream - DROP : -999);
    this.post.render(this.scene, cam, this.exposure * this.adapt, this.night);
    this.shown++;
  }
  private shown = 0; // 들어온 뒤 그린 장면 수
  private dressing = true; // 내 아바타를 받는 중
  /** 화면을 열어도 되는가: 내 아바타·둘레 거리·하늘 반사까지 다 갖춰짐 (그전에는 준비 화면이 가림). 높이 떠서 들어오면 가까운 땅은 짓지 않으니 기다리지 않음 */
  get ready() {
    return !this.dressing && this.shown > 5 && !this.envDirty && !!this.far && (!this.making || this.alt >= 45) && !(this.jobs.length && this.jobs[this.jobs.length - 1].d < 160);
  }
  /** 준비 화면 뒤에서는 부드러움보다 빨리 짓는 게 먼저 */
  hurry = false;

  /** 기기가 버거워하면 안쪽 그림 크기·사람 수·그림자를 한 단계씩 낮춤 (넉넉하면 되돌림) */
  private tune(now: number) {
    const v = this.h.renderer.getDrawingBufferSize(new THREE.Vector2());
    const cap = Math.min(1, Math.sqrt((this.touch ? 1.35e6 : 2.6e6) / (v.x * v.y)));
    if (StreetWorld.fixed !== null) this.q = StreetWorld.fixed;
    else if (this.lastT && this.t0 > 2 && !document.hidden) {
      this.ft.push(now - this.lastT);
      if (this.ft.length >= 50) {
        const s = [...this.ft].sort((a, b) => a - b)[25];
        this.ft = [];
        if (now < this.hold) {
          // 낮춰도 빨라지지 않던 기기(절전 모드로 초당 30장에 묶인 경우 등): 잠시 그대로 둠
        } else if (s > 27 && this.q < 4) {
          this.fail = this.prev && s > this.prev * 0.94 ? this.fail + 1 : 0;
          this.prev = s;
          if (this.fail >= 2) {
            this.q = Math.max(this.best, this.q - 2);
            this.hold = now + 60_000;
            this.fail = this.prev = 0;
          } else this.q++;
        }
        else if (s < 14.5 && this.q > this.best && this.good++ > 5) {
          this.q--;
          this.good = 0;
        } else if (s >= 14.5) this.good = 0;
      }
    }
    this.lastT = now;
    this.post.scale = cap * [1, 0.9, 0.78, 0.68, 0.58][this.q];
    this.post.samples = this.q >= 3 ? 2 : 4;
    this.post.useAO = this.q < 4;
    // 높이 뜰수록 그림자를 멀리까지 (안 그러면 도시가 그림자 없이 떠 보임)
    const far = Math.round(([150, 130, 100, 80, 60][this.q] + Math.min(300, this.alt * 2.2)) / 10) * 10;
    if (this.sun.shadow.camera.far !== far) this.sun.shadow.camera.far = far;
  }
  private good = 0;
  private touch = matchMedia("(pointer: coarse)").matches;
  private prev = 0;
  private fail = 0;
  private hold = 0;
  private best = 0;

  /** 직접 만든 효과를 켜고 끄기 (넣은 화면과 뺀 화면 비교용): wet 젖은 길 반사, room 유리 안 가게 속 */
  effect(k: "wet" | "room", on: boolean) {
    if (k === "wet") this.post.useWet = on;
    else U.uRoom.value = on ? 1 : 0;
  }
  get stats() {
    return { q: this.q, jobs: this.jobs.length, night: +this.night.toFixed(2), scale: +this.post.scale.toFixed(2), bytes: this.a.bytes, props: this.placed.props.n, trees: this.placed.trees.n, ...this.life.stats };
  }

  dispose() {
    this.gone = true;
    this.exit();
    this.meGen++;
    this.coupons.dispose();
    this.givers.dispose();
    this.human?.dispose();
    this.human = null;
    freeHuman();
    this.market?.dispose();
    if (this.market) freeMarket();
    this.life.dispose();
    this.sky.dispose();
    this.fall.dispose();
    this.drift.dispose();
    this.post.dispose();
    this.atlas?.dispose();
    this.far?.dispose();
    for (const p of [...this.props.values(), ...this.trees.values()]) p.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      (m.userData.free as (() => void) | undefined)?.();
      m.geometry.dispose();
      if ((m as unknown as THREE.InstancedMesh).isInstancedMesh) (m as unknown as THREE.InstancedMesh).dispose();
    });
    this.sun.dispose();
    this.scene.clear();
    for (const o of this.extras) (o.userData.dispose as (() => void) | undefined)?.();
    for (const m of Object.values(this.mats)) m?.dispose();
    releaseAssets(this.a);
  }
}
