import { isNative } from "./native";

/**
 * 지도 데이터 받기 + 오프라인 지도 (지역 내려받기).
 *
 * - 웹: 지금처럼 같은 사이트의 `${BASE}/...json`을 받음.
 * - 앱: 앱 안에 묶인 데이터는 앱을 낼 때의 것이라, NEXT_PUBLIC_DATA_ORIGIN(배포 사이트 주소)에서 최신을 받고,
 *   못 받으면 내려받아 둔 것 → 앱에 묶인 것 순으로 씀.
 * - 지역 내려받기: 그 지역 3D 지도·주변 회색 도시·관광지·장소 설명 + 공통 데이터(식당·카페·행사 등)를
 *   이 기기(IndexedDB)에 저장. 인터넷이 없을 때 이 사본으로 지도를 봄. 내려받은 파일은 온라인일 때 받을 때마다 새것으로 바뀜.
 *
 * 우리가 만든 공개 데이터(OpenStreetMap·공공데이터)만 저장함. Google·카카오·네이버 장소 정보는 약관상 저장하지 않으므로
 * 이 함수로 받지 않고, 검색 결과에서 모은 buzz.json(블로그·카페 글 모음)도 내려받기에서 뺌.
 */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";

function remoteOrigin(): string {
  return isNative() ? (process.env.NEXT_PUBLIC_DATA_ORIGIN || "").replace(/\/$/, "") : "";
}

/** 경로('/areas/x.json?v=..') → 받을 주소 */
export function dataUrl(path: string): string {
  return `${remoteOrigin() || BASE}${path}`;
}

const keyOf = (path: string) => path.split("?")[0];

// ───────── IndexedDB (파일 사본)

const DB = "kqm-offline";
const STORE = "files";
let dbp: Promise<IDBDatabase | null> | null = null;

function db(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  dbp ??= new Promise((res) => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result);
      r.onerror = () => res(null);
    } catch {
      res(null);
    }
  });
  return dbp;
}

async function idb<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T | undefined> {
  const d = await db();
  if (!d) return undefined;
  return new Promise((res) => {
    try {
      const tx = d.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => res(req.result as T);
      tx.onerror = () => res(undefined);
      tx.onabort = () => res(undefined);
    } catch {
      res(undefined);
    }
  });
}

const getFile = (k: string) => idb<{ t: string; at: number }>("readonly", (s) => s.get(k));
const hasFile = async (k: string) => ((await idb<number>("readonly", (s) => s.count(k))) ?? 0) > 0;
const putFile = (k: string, t: string) => idb("readwrite", (s) => s.put({ t, at: Date.now() }, k));
const delFile = (k: string) => idb("readwrite", (s) => s.delete(k));

function jsonResponse(t: string) {
  return new Response(t, { status: 200, headers: { "Content-Type": "application/json" } });
}

/** 응답 머리가 이 시간 안에 안 오면 사본으로 (본문 받는 시간은 따지지 않음) */
const HEAD_TIMEOUT = 8000;

async function netFetch(url: string): Promise<Response> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), HEAD_TIMEOUT);
  try {
    return await fetch(url, { signal: ac.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * fetch 대신 쓰는 데이터 받기. path는 BASE를 뺀 경로('/places/jamsil.json?v=…').
 * 반환은 보통 Response (사본에서 왔어도 같은 모양).
 */
export async function dataFetch(path: string): Promise<Response> {
  const key = keyOf(path);
  const remote = remoteOrigin();
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  let firstErr: unknown = null;
  let bad: Response | null = null;
  if (!offline) {
    try {
      const res = await netFetch(dataUrl(path));
      if (res.ok) {
        // 내려받아 둔 파일이면 새것으로 바꿔 둠
        void hasFile(key).then(async (has) => {
          if (has) await putFile(key, await res.clone().text());
        });
        return res;
      }
      bad = res;
    } catch (e) {
      firstErr = e;
    }
  }
  const copy = await getFile(key);
  if (copy) return jsonResponse(copy.t);
  if (remote) {
    // 앱: 앱에 묶여 나간 데이터
    try {
      const res = await fetch(`${BASE}${path}`);
      if (res.ok) return res;
    } catch {
      /* 아래로 */
    }
  }
  if (bad) return bad;
  if (offline) return fetch(dataUrl(path));
  throw firstErr ?? new Error("offline");
}

// ───────── 지역 내려받기

/** 모든 지역이 같이 쓰는 데이터 (한 번만 받음) */
export const SHARED_FILES = [
  "/models/nature.json",
  "/foods.json",
  "/michelin.json",
  "/souvenirs.json",
  "/restaurants.json",
  "/cafes.json",
  "/venues-live.json",
  "/hangang.json",
  "/courses.json",
  "/events.json",
  "/weather.json",
];

export interface OfflineArea {
  at: string; // 받은 시각 ISO
  bytes: number;
  files: number;
}
interface Manifest {
  v: 1;
  areas: Record<string, OfflineArea & { keys: number }>;
  shared?: { at: string; bytes: number };
}

const MAN = "kqm-offline-v1";
// 지역별로 받은 장소 설명 목록 (지울 때 씀). 다른 지역도 같이 쓰는 파일이 있을 수 있음
const LIST = (id: string) => `kqm-offline-list-${id}`;

function loadMan(): Manifest {
  try {
    const m = JSON.parse(localStorage.getItem(MAN) || "null") as Manifest | null;
    if (m && m.v === 1 && m.areas) return m;
  } catch {
    /* 무시 */
  }
  return { v: 1, areas: {} };
}
function saveMan(m: Manifest) {
  try {
    localStorage.setItem(MAN, JSON.stringify(m));
  } catch {
    /* 무시 */
  }
}

/** 내려받은 지역들: id → 정보 */
export function offlineAreas(): Record<string, OfflineArea> {
  return loadMan().areas;
}

/** 저장소 쓰는 양 (브라우저가 알려 줄 때만) */
export async function storageUse(): Promise<{ used: number; quota: number } | null> {
  try {
    const e = await navigator.storage?.estimate();
    return e && e.quota ? { used: e.usage ?? 0, quota: e.quota } : null;
  } catch {
    return null;
  }
}

/** 지운 파일이 다시 쓰이지 않게 저장 공간을 오래 쓰겠다고 요청 (브라우저가 허락할 때만) */
async function persist() {
  try {
    if (navigator.storage?.persisted && !(await navigator.storage.persisted())) await navigator.storage.persist?.();
  } catch {
    /* 무시 */
  }
}

async function grab(path: string): Promise<number> {
  const res = await netFetch(dataUrl(`${path}?v=${VER}`));
  if (!res.ok) return 0;
  const t = await res.text();
  await putFile(path, t);
  return new Blob([t]).size;
}

async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) await fn(items[i++]);
    }),
  );
}

export type DlProgress = { done: number; total: number };

/**
 * 지역 하나 내려받기. 진행률 콜백. 끝나면 정보, 실패(지도 파일을 못 받음)면 null.
 * 지도 파일만 꼭 있어야 하고 나머지는 없으면 건너뜀.
 */
export async function downloadArea(id: string, onProgress?: (p: DlProgress) => void): Promise<OfflineArea | null> {
  if (!(await db())) return null;
  void persist();
  const man = loadMan();
  let bytes = 0;
  let files = 0;
  // 1) 지도·관광지 (관광지 목록에서 장소 설명 파일을 앎)
  const mapBytes = await grab(`/areas/${id}.json`).catch(() => 0);
  if (!mapBytes) return null;
  bytes += mapBytes;
  files++;
  let detailIds: string[] = [];
  try {
    const res = await netFetch(dataUrl(`/places/${id}.json?v=${VER}`));
    if (res.ok) {
      const t = await res.text();
      await putFile(`/places/${id}.json`, t);
      bytes += new Blob([t]).size;
      files++;
      const d = JSON.parse(t) as { places?: { id: string }[] };
      detailIds = (d.places ?? []).map((p) => p.id).filter((x) => /^t[a-z]{0,2}\d+$/.test(x));
    }
  } catch {
    /* 관광지 없이도 지도는 됨 */
  }
  // 부산 지역: 비짓부산 명소·맛집·도보여행 (서울 지역은 파일이 없어 404 → 건너뜀)
  try {
    const res = await netFetch(dataUrl(`/visitbusan/${id}.json?v=${VER}`));
    if (res.ok) {
      const t = await res.text();
      await putFile(`/visitbusan/${id}.json`, t);
      bytes += new Blob([t]).size;
      files++;
      const d = JSON.parse(t) as { places?: { id: string }[] };
      detailIds.push(...(d.places ?? []).map((p) => p.id).filter((x) => /^vb\d+$/.test(x)));
    }
  } catch {
    /* 없어도 됨 */
  }
  const rest = [`/areas/ring/${id}.json`, ...detailIds.map((x) => `/details/${x}.json`)];
  const shared = man.shared ? [] : SHARED_FILES;
  const all = [...rest, ...shared];
  let done = 0;
  const total = all.length + 2;
  onProgress?.({ done: 2, total });
  let sharedBytes = 0;
  const got: string[] = [];
  await pool(all, 6, async (p) => {
    const b = await grab(p).catch(() => 0);
    if (b) {
      if (shared.includes(p)) sharedBytes += b;
      else {
        bytes += b;
        files++;
        if (p.startsWith("/details/")) got.push(p);
      }
    }
    done++;
    onProgress?.({ done: done + 2, total });
  });
  try {
    localStorage.setItem(LIST(id), JSON.stringify(got));
  } catch {
    /* 무시 */
  }
  const info: OfflineArea = { at: new Date().toISOString(), bytes, files };
  const m2 = loadMan();
  m2.areas[id] = { ...info, keys: got.length };
  if (shared.length) m2.shared = { at: info.at, bytes: sharedBytes };
  saveMan(m2);
  return info;
}

/** 지역 사본 지우기. 마지막 지역이면 공통 데이터도 지움 */
export async function removeArea(id: string): Promise<void> {
  const m = loadMan();
  delete m.areas[id];
  let mine: string[] = [];
  try {
    mine = JSON.parse(localStorage.getItem(LIST(id)) || "[]") as string[];
    localStorage.removeItem(LIST(id));
  } catch {
    /* 무시 */
  }
  // 다른 지역도 받아 둔 장소 설명은 남김
  const keep = new Set<string>();
  for (const other of Object.keys(m.areas)) {
    try {
      for (const k of JSON.parse(localStorage.getItem(LIST(other)) || "[]") as string[]) keep.add(k);
    } catch {
      /* 무시 */
    }
  }
  const drop = [`/areas/${id}.json`, `/areas/ring/${id}.json`, `/places/${id}.json`, `/visitbusan/${id}.json`, ...mine.filter((k) => !keep.has(k))];
  if (!Object.keys(m.areas).length) {
    drop.push(...SHARED_FILES);
    delete m.shared;
  }
  for (const k of drop) await delFile(k);
  saveMan(m);
}

/** 공통 데이터 크기 (받았으면) */
export function sharedBytes(): number {
  return loadMan().shared?.bytes ?? 0;
}

export function fmtBytes(b: number): string {
  return b >= 1e6 ? `${(b / 1e6).toFixed(1)}MB` : `${Math.max(1, Math.round(b / 1e3))}KB`;
}
