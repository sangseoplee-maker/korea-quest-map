/**
 * 걸어보기 자산 받기: 재질 띠 그림(webp) → 텍스처 배열, 모형 묶음(kit.pack) → 인스턴싱용 geometry.
 * 모두 scripts/street/*.py 로 직접 만든 것 (public/street/, 출처는 public/street/README.md). 걷기를 처음 시작할 때만 받음.
 */
import * as THREE from "three";
import { folkInto } from "./folks";
import { loadWalks, type WalkTable } from "./walkers";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
export const url = (f: string) => `${BASE}/street/${f}?v=${VER}`;

/** 재질 한 칸의 실제 크기(m) — scripts/street/textures.py의 S와 같아야 함 */
export const GROUND_SIZE = [3.0, 2.4, 2.4, 1.84, 3.0, 2.4, 2.0, 2.4];
export const WALL_SIZE = [2.0, 2.0, 2.4, 1.8, 2.4, 1.6, 2.4, 2.0, 1.8, 1.6];
/** 바닥 번호 */
export const G = { asphalt: 0, paver: 1, slab: 2, brick: 3, concrete: 4, flag: 5, grass: 6, masato: 7, sand: 8, bak: 9 } as const; // 8 모래·9 박석은 셰이더가 그림
/** 벽 번호 */
export const W = { red: 0, ivory: 1, panel: 2, exposed: 3, stucco: 4, mosaic: 5, palace: 6, hanok: 7, wood: 8, metal: 9 } as const;

export interface Lod {
  geo: THREE.BufferGeometry;
  tris: number;
  bark: number; // 나무: 줄기 번호 수 (뒤는 잎 판)
}
export interface Assets {
  groundC: THREE.DataArrayTexture;
  groundN: THREE.DataArrayTexture;
  wallC: THREE.DataArrayTexture;
  wallN: THREE.DataArrayTexture;
  winC: THREE.DataArrayTexture;
  winM: THREE.DataArrayTexture;
  shopC: THREE.DataArrayTexture;
  shopM: THREE.DataArrayTexture;
  room: THREE.DataArrayTexture;
  leaf: THREE.DataArrayTexture;
  kit: Map<string, Lod[]>;
  /** 군중 걸음 표 */
  walk: WalkTable;
  /** 행인 그림 (여섯 사람, folks.ts) */
  folk: THREE.DataArrayTexture;
  bytes: number;
}

/** to: 칸 크기를 줄여 받음 (휴대폰 메모리). keep: 메모리 사본을 남김 (창을 열 때마다 그리개가 새로 생기는 디오라마) */
export async function strip(files: string | string[], srgb: boolean, tally: { n: number }, aniso: number, clamp = false, to?: number, keep = false): Promise<THREE.DataArrayTexture> {
  const bmps = await Promise.all(
    [files].flat().map(async (file) => {
      const r = await fetch(url(file));
      if (!r.ok) throw new Error(`${file} ${r.status}`);
      const blob = await r.blob();
      tally.n += blob.size;
      return createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    }),
  );
  // 여러 장이면 뒤에 이어 붙임 (칸 크기는 같음)
  const w0 = bmps[0].width, w = to ?? w0, cells = bmps.flatMap((b) => Array.from({ length: Math.round(b.height / w0) }, (_, i) => [b, i] as const)), n = cells.length;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = w;
  const x = cv.getContext("2d", { willReadFrequently: true })!;
  const data = new Uint8Array(w * w * 4 * n);
  for (let i = 0; i < n; i++) {
    // 그림은 위가 0행, 텍스처는 아래가 v=0 → 뒤집어 넣음
    x.setTransform(1, 0, 0, -1, 0, w);
    x.clearRect(0, 0, w, w);
    x.drawImage(cells[i][0], 0, cells[i][1] * w0, w0, w0, 0, 0, w, w);
    data.set(x.getImageData(0, 0, w, w).data, i * w * w * 4);
  }
  bmps.forEach((b) => b.close());
  const t = new THREE.DataArrayTexture(data, w, w, n);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  // GPU에 올라가면 메모리 사본은 버림 (휴대폰 메모리)
  if (!keep) t.onUpdate = () => {
    (t.image as { data: Uint8Array | null }).data = null as unknown as Uint8Array;
    t.onUpdate = null;
  };
  return t;
}

export async function kit(file: string, tally: { n: number }): Promise<Map<string, Lod[]>> {
  const r = await fetch(url(file));
  if (!r.ok) throw new Error(`${file} ${r.status}`);
  const z = await r.blob();
  tally.n += z.size;
  // 압축해 둔 묶음을 풂 (서버가 이미 풀어 준 경우엔 그대로).
  // 이름을 .gz로 두면 안드로이드 포장이 멋대로 풀고 이름을 바꿔 앱에서 못 찾으므로 .pack
  const m = new Uint8Array(await z.slice(0, 2).arrayBuffer());
  const buf = await new Response(m[0] === 0x1f && m[1] === 0x8b ? z.stream().pipeThrough(new DecompressionStream("gzip")) : z).arrayBuffer();
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x4b515354) throw new Error("kit magic");
  const hl = dv.getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))) as { m: Record<string, number[][]>; v: number };
  const v0 = 8 + hl;
  const i0 = v0 + head.v * 20;
  const out = new Map<string, Lod[]>();
  for (const [name, rows] of Object.entries(head.m)) {
    out.set(
      name,
      rows.map(([vs, vn, is, inn, sc, bark]) => {
        const ib = new THREE.InterleavedBuffer(new Int8Array(buf, v0 + vs * 20, vn * 20), 20);
        const g = new THREE.BufferGeometry();
        // int16 자리는 따로 풀어 둠 (실수 배율이 곱해져 그림자·충돌 계산이 쉬움)
        const p16 = new Int16Array(buf, v0 + vs * 20, vn * 10);
        const pos = new Float32Array(vn * 3);
        for (let k = 0; k < vn; k++) for (let a = 0; a < 3; a++) pos[k * 3 + a] = p16[k * 10 + a] * sc;
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("normal", new THREE.InterleavedBufferAttribute(ib, 3, 8, true));
        const u8 = new Uint8Array(buf, v0 + vs * 20, vn * 20);
        const col = new Uint8Array(vn * 4), lim = new Uint8Array(vn * 4);
        for (let k = 0; k < vn; k++)
          for (let a = 0; a < 4; a++) {
            col[k * 4 + a] = u8[k * 20 + 12 + a];
            lim[k * 4 + a] = u8[k * 20 + 16 + a];
          }
        g.setAttribute("aCol", new THREE.BufferAttribute(col, 4, false));
        g.setAttribute("aLimb", new THREE.BufferAttribute(lim, 4, false));
        g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(i0 + is * 2, i0 + (is + inn) * 2)), 1));
        return { geo: g, tris: inn / 3, bark: bark ?? 0 };
      }),
    );
  }
  return out;
}

let cache: Promise<Assets> | null = null;
let coastal = false;
/** coast: 강원·제주에서만 쓰는 모형·잎 그림도 (야자·귤나무·억새·갯바위·고깃배…) */
export function loadAssets(aniso: number, coast = false, step?: (k: number) => void): Promise<Assets> {
  if (cache && coast && !coastal) cache = null; // 다른 도시에서 받아 둔 것엔 바닷가 모형이 없음
  if (!cache) coastal = coast;
  cache ??= pullAssets(aniso, coast, undefined, step);
  cache.catch(() => (cache = null));
  return cache;
}
/** 받아서 풀기만 (나눠 쓰지 않음): 디오라마 창처럼 그리개가 따로인 곳. to = 칸 크기를 줄여 받음 */
export async function pullAssets(aniso: number, coast: boolean, to?: number, step?: (k: number) => void): Promise<Assets> {
  const t = { n: 0 }, kp = kit("kit.pack", t);
  let done = 0;
  const all = <T extends readonly unknown[]>(l: readonly [...T]) => {
    if (step) for (const p of l) void Promise.resolve(p).then(() => step(++done / l.length), () => 0); // 받은 만큼 알림 (걸어보기 준비 화면)
    return Promise.all(l);
  };
  const [groundC, groundN, wallC, wallN, winC, winM, shopC, shopM, room, leaf, k, walk, folk, more] = await all([
    strip("ground-c.webp", true, t, aniso, false, to),
    strip("ground-n.webp", false, t, aniso, false, to),
    strip("wall-c.webp", true, t, aniso, false, to),
    strip("wall-n.webp", false, t, Math.min(4, aniso), false, to),
    strip("win-c.webp", true, t, aniso, true),
    strip("win-m.webp", false, t, Math.min(4, aniso), true),
    strip("shop-c.webp", true, t, aniso, true, to),
    strip("shop-m.webp", false, t, Math.min(4, aniso), true, to),
    strip("room.webp", true, t, 1, true, to),
    strip(coast ? ["leaf.webp", "leaf-coast.webp"] : "leaf.webp", true, t, Math.min(4, aniso), true),
    kp,
    loadWalks(t),
    folkInto(kp, t, Math.min(4, aniso)),
    coast ? kit("coast.pack", t) : null,
  ]);
  more?.forEach((v, n) => k.set(n, v));
  return { groundC, groundN, wallC, wallN, winC, winM, shopC, shopM, room, leaf, kit: k, walk, folk, bytes: t.n };
}
export function freeAssets(a: Assets) {
  for (const v of Object.values(a)) if (v instanceof THREE.Texture) v.dispose();
  a.walk.tex.dispose();
  for (const l of a.kit.values()) for (const o of l) o.geo.dispose();
}

/** 디오라마 창에서 쓰는 것만: 나무 잎 그림 + 모형 묶음 (약 3MB, 제주는 바닷가 것도) */
export type DioKit = Pick<Assets, "leaf" | "kit" | "walk" | "folk">;
const dioCache = new Map<boolean, Promise<DioKit>>();
export function loadDioKit(coast: boolean): Promise<DioKit> {
  let p = dioCache.get(coast);
  if (!p) {
    p = (async () => {
      const t = { n: 0 }, kp = kit("kit.pack", t);
      const [leaf, k, walk, folk, more] = await Promise.all([strip(coast ? ["leaf.webp", "leaf-coast.webp"] : "leaf.webp", true, t, 4, true, undefined, true), kp, loadWalks(), folkInto(kp, t, 4, true), coast ? kit("coast.pack", t) : null]);
      more?.forEach((v, n) => k.set(n, v));
      return { leaf, kit: k, walk, folk };
    })();
    p.catch(() => dioCache.delete(coast));
    dioCache.set(coast, p);
  }
  return p;
}
export function dropDioKit(coast: boolean) {
  dioCache.delete(coast);
}

let users = 0;
/** 거리 세계 하나가 쓰기 시작 / 다 씀. 아무도 안 쓰면 그래픽 메모리(약 100MB)를 비움 */
export function holdAssets() {
  users++;
}
export function releaseAssets(a: Assets) {
  if (--users > 0) return;
  cache = null;
  freeAssets(a);
}
