/**
 * 높이 자료(OSM height·building:levels)가 없는 건물의 높이 추정.
 *
 * 예전에는 건물 아이디로 정한 임의 높이(상가·사무 22~62m, 그 밖 8~22m)라
 * 골목 2층 상가가 15층 빌딩처럼, 북촌 한옥 옆 집이 6층처럼 솟았다.
 * 이제는 실제 바닥 넓이·생김새, 맞닿은 길의 넓이(큰길 = 높은 건물),
 * 둘레의 한옥·궁궐(낮은 동네), 토지 용도로 층수를 정한다.
 * 기준은 이 지역에서 실제 층수·높이가 OSM에 적힌 건물들과 맞춰 봄(scripts/height-check.mjs).
 *
 * 입력은 build-areas의 출력(out: 미터 좌표)만 쓰므로, 이미 만든 지역 파일에 다시 돌릴 수도 있다.
 */

const FLOOR = 3.3; // 한 층 높이(m)
const ROOF = 1.0; // 옥상 난간

const SMALL_TYPES = new Set(["garage", "garages", "shed", "kiosk", "carport", "hut", "container", "toilets", "cabin", "bunker", "transformer_tower", "service"]);
const HOUSE_TYPES = new Set(["house", "detached", "hanok", "bungalow", "semidetached_house", "terrace", "farm"]);
// 쓰임이 층수를 정하는 것은 동네 분포를 쓰지 않음
const PLAIN_TYPES = new Set(["apartments", "church", "kindergarten", "school", "university", "college", "parking", "garage", "warehouse", "industrial"]);
export const CANOPY_TYPES = new Set(["roof"]);

function hash(n) {
  return ((Math.imul(n | 0, 2654435761) >>> 0) % 10007) / 10007;
}

function ringArea(f, off = 0) {
  let a = 0;
  for (let i = off, j = f.length - 2; i < f.length; j = i, i += 2) a += (f[j] - f[i]) * (f[j + 1] + f[i + 1]);
  return Math.abs(a / 2);
}

function bboxOf(f, off = 0) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = off; i + 1 < f.length; i += 2) {
    if (f[i] < x0) x0 = f[i];
    if (f[i] > x1) x1 = f[i];
    if (f[i + 1] < z0) z0 = f[i + 1];
    if (f[i + 1] > z1) z1 = f[i + 1];
  }
  return [x0, z0, x1, z1];
}

function inRing(f, x, z, off = 0) {
  let inside = false;
  for (let i = off, j = f.length - 2; i < f.length; j = i, i += 2) {
    const xi = f[i], zi = f[i + 1], xj = f[j], zj = f[j + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l = dx * dx + dz * dz;
  let t = l ? ((px - ax) * dx + (pz - az) * dz) / l : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
}

/** 가장 작은 둘러싼 돌린 네모에 대한 채움 비율 (한옥 ㄱ·ㄷ·ㅁ자는 낮음) */
function fillRatio(f, off, area) {
  let best = Infinity;
  const n = (f.length - off) >> 1;
  for (let k = 0; k < n; k++) {
    const i = off + 2 * k, j = off + 2 * ((k + 1) % n);
    const ex = f[j] - f[i], ez = f[j + 1] - f[i + 1];
    const l = Math.hypot(ex, ez);
    if (l < 0.5) continue;
    const ux = ex / l, uz = ez / l;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let m = off; m + 1 < f.length; m += 2) {
      const u = f[m] * ux + f[m + 1] * uz, v = -f[m] * uz + f[m + 1] * ux;
      a0 = Math.min(a0, u); a1 = Math.max(a1, u);
      b0 = Math.min(b0, v); b1 = Math.max(b1, v);
    }
    best = Math.min(best, (a1 - a0) * (b1 - b0));
  }
  return best < Infinity && best > 0 ? area / best : 1;
}

/** 구역 격자: 길 선분·한옥 점·궁궐 다각형을 빨리 찾음 */
function grid(cell) {
  const m = new Map();
  const key = (x, z) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
  return {
    add(x0, z0, x1, z1, v) {
      for (let x = Math.floor(x0 / cell); x <= Math.floor(x1 / cell); x++)
        for (let z = Math.floor(z0 / cell); z <= Math.floor(z1 / cell); z++) {
          const k = `${x},${z}`;
          if (!m.has(k)) m.set(k, []);
          m.get(k).push(v);
        }
    },
    near(x0, z0, x1, z1) {
      const s = new Set();
      for (let x = Math.floor(x0 / cell); x <= Math.floor(x1 / cell); x++)
        for (let z = Math.floor(z0 / cell); z <= Math.floor(z1 / cell); z++) for (const v of m.get(`${x},${z}`) ?? []) s.add(v);
      return s;
    },
    key,
  };
}

/**
 * out.b의 각 건물에 높이를 채움.
 * meta[i] = { known: 실제 높이(m)|null, type: OSM building 값, id } (out.b와 같은 순서)
 * 돌려주는 값: 건물마다 { h, canopy } — 높이(m)와 지붕만 있는 차양(building=roof) 여부
 */
export function estimateHeights(out, meta, opt = {}) {
  // low: 읍내·어촌·중산간 마을(강원 동해안·제주). 큰 도시 골목과 달리 작은 집은 단층, 읍내 큰길가도 3~5층
  const low = !!opt.low;
  const houses = grid(60);
  if (low)
    out.b.forEach((b) => {
      const [x0, z0, x1, z1] = bboxOf(b, 2);
      houses.add((x0 + x1) / 2, (z0 + z1) / 2, (x0 + x1) / 2, (z0 + z1) / 2, b);
    });
  const roads = grid(40);
  out.r.forEach((r) => {
    const w = r[0];
    for (let k = 1; k + 3 < r.length; k += 2) {
      const ax = r[k], az = r[k + 1], bx = r[k + 2], bz = r[k + 3];
      roads.add(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), [w, ax, az, bx, bz]);
    }
  });
  const hanoks = grid(50);
  out.b.forEach((b) => {
    if (b[1] !== 1) return;
    const [x0, z0, x1, z1] = bboxOf(b, 2);
    hanoks.add((x0 + x1) / 2, (z0 + z1) / 2, (x0 + x1) / 2, (z0 + z1) / 2, [(x0 + x1) / 2, (z0 + z1) / 2]);
  });
  const palaces = (out.h ?? []).map((p) => ({ p, bb: bboxOf(p) }));
  const waters = (out.w ?? []).map((p) => ({ p, bb: bboxOf(p) }));
  const isles = (out.l ?? []).map((p) => ({ p, bb: bboxOf(p) }));
  const inAny = (l, x, z) => l.some(({ p, bb }) => x >= bb[0] && x <= bb[2] && z >= bb[1] && z <= bb[3] && inRing(p, x, z));
  const zones = (out.u ?? []).map((u) => ({ z: u[0], f: u, bb: bboxOf(u, 1) }));

  return out.b.map((b, i) => {
    const m = meta[i] ?? {};
    const type = m.type ?? "yes";
    const canopy = CANOPY_TYPES.has(type);
    // 차례: OSM에 적힌 높이 → 건축물대장(realHeights.mjs) → OSM 층수 → 추정
    if (m.led > 0 && !m.sure && !canopy && b[1] !== 1) return { h: Math.min(m.led, 560), canopy, est: false, led: true };
    if (m.known > 0) return { h: Math.min(m.known, 560), canopy, est: false };
    if (m.led2 > 0 && !canopy && b[1] !== 1) return { h: m.led2, canopy, est: false, led: true };
    const seed = hash(m.id ?? i);
    if (canopy) return { h: 4 + seed * 2, canopy, est: true };
    if (b[1] === 1) return { h: 5 + seed * 2, canopy: false, est: true }; // 한옥·전각 (앱은 한옥 지붕 부품으로 그림)
    const area = ringArea(b, 2);
    const [x0, z0, x1, z1] = bboxOf(b, 2);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (SMALL_TYPES.has(type)) return { h: 3 + seed, canopy: false, est: true };

    // 맞닿은 가장 넓은 길 (윤곽에서 길 가장자리까지 6m 안)
    let front = 0;
    for (const [w, ax, az, bx, bz] of roads.near(x0 - 40, z0 - 40, x1 + 40, z1 + 40)) {
      if (w <= front) continue;
      let d = Infinity;
      for (let k = 2; k + 1 < b.length; k += 2) d = Math.min(d, segDist(b[k], b[k + 1], ax, az, bx, bz));
      // 큰길 빌딩은 공개 공지·보도만큼 물러나 있어 큰길일수록 넉넉히 봄
      if (d - w / 2 < (area < 600 ? 6 : w >= 18 ? 26 : w >= 11 ? 14 : 6)) front = w;
    }
    // 한옥 동네: 60m 안 한옥 수
    let hn = 0;
    for (const [hx, hz] of hanoks.near(cx - 60, cz - 60, cx + 60, cz + 60)) if (Math.hypot(hx - cx, hz - cz) < 60) hn++;
    // 궁궐 담장 둘레 (안이거나 40m 안)
    let nearPalace = false;
    for (const { p, bb } of palaces) {
      if (cx < bb[0] - 40 || cx > bb[2] + 40 || cz < bb[1] - 40 || cz > bb[3] + 40) continue;
      if (inRing(p, cx, cz)) { nearPalace = true; break; }
      let d = Infinity;
      for (let k = 0; k + 3 < p.length; k += 2) d = Math.min(d, segDist(cx, cz, p[k], p[k + 1], p[k + 2], p[k + 3]));
      if (d < 40) { nearPalace = true; break; }
    }
    let zone = 0;
    for (const { z, f, bb } of zones) if (cx >= bb[0] && cx <= bb[2] && cz >= bb[1] && cz <= bb[3] && inRing(f, cx, cz, 1)) { zone = z; break; }

    // 동네 대장의 층수 분포가 있으면: 같은 넓이 건물들 가운데 큰길가는 높은 쪽, 골목 안은 낮은 쪽에서
    if (m.stat && !PLAIN_TYPES.has(type)) {
      const lift = front >= 18 ? 0.3 : front >= 14 ? 0.18 : front >= 11 ? 0.06 : front && front <= 6 ? -0.06 : 0;
      const u = Math.max(0, Math.min(3.999, ((0.22 + seed * 0.56 + lift - 0.1) / 0.8) * 4)), k = Math.floor(u);
      let fl = Math.round(m.stat[k] + (m.stat[k + 1] - m.stat[k]) * (u - k));
      if (nearPalace) fl = Math.min(fl, 4);
      if (inAny(waters, cx, cz) && !inAny(isles, cx, cz)) fl = Math.min(fl, 2);
      fl = Math.max(1, fl);
      return { h: fl === 1 && area < 200 ? 3.8 + seed : fl * FLOOR + ROOF, canopy: false, est: true };
    }

    // 바닥 넓이 → 기본 층수 (서울 도심 골목: 작은 필지 2~4층, 큰 바닥일수록 높음)
    let fl = area < 45 ? 1.6 : area < 90 ? 2.4 : area < 160 ? 3 : area < 300 ? 3.6 : area < 600 ? 4.3 : area < 1200 ? 5 : area < 2500 ? 5.5 : 6;
    let dense = 0;
    if (low) {
      dense = houses.near(cx - 60, cz - 60, cx + 60, cz + 60).size; // 둘레 180m 네모 안 건물 수 (읍내 60~120, 마을 10~40)
      fl = area < 60 ? 1 : area < 120 ? 1.1 : area < 200 ? 1.5 : area < 350 ? 2.1 : area < 700 ? 2.7 : area < 1500 ? 3 : 2.6;
      if (dense > 70 && area >= 90) fl += 0.9;
      else if (dense < 12 && area < 700) fl = Math.min(fl, 1.8);
    }
    if (HOUSE_TYPES.has(type)) {
      // 단독주택·한옥: ㄱ·ㄷ·ㅁ자(채움 비율 낮음)는 단층 한옥, 아니면 2층 집
      const fill = fillRatio(b, 2, area);
      fl = fill < 0.78 && area < 400 ? 1 : area > 260 ? 2.6 : low ? 1.4 : 2;
    } else if (type === "apartments") fl = area < 250 ? 4.5 : area < 700 ? 9 : 14;
    else if (type === "hotel") fl = Math.max(fl, low ? (area < 350 ? 3.5 : area < 900 ? 5 : 8) : 7);
    else if (type === "office") fl = Math.max(fl, low ? 3 : 5);
    else if (type === "church") fl = Math.min(Math.max(fl, 2.5), 5);
    else if (type === "kindergarten") fl = 2;
    else if (type === "school") fl = 4;
    else if (type === "university" || type === "college") fl = 5;
    else if (type === "parking") fl = Math.max(2, Math.min(fl, 6));
    else if (type === "garage" || type === "warehouse" || type === "industrial") fl = 1.3;

    // 큰길에 맞닿은 건물은 높고(간선 1.8배), 좁은 골목 안은 낮음
    const typed = HOUSE_TYPES.has(type) || type === "apartments" || type === "school" || type === "kindergarten";
    if (!typed && low) {
      if (type !== "hotel") fl *= front >= 14 && dense > 50 ? 1.5 : front >= 11 && dense > 35 ? 1.25 : 1;
      fl = Math.min(fl, type === "hotel" ? 12 : area < 300 ? 4 : area < 1200 ? 6 : 8);
    } else if (!typed) {
      // 간선(세종대로·종로·율곡로 등) 큰 바닥은 도심 업무 빌딩(실제 OSM 층수 있는 건물들 기준: 바닥 2천㎡ 넘으면 20층 안팎)
      const tower = area < 300 ? 5 : area < 600 ? 8 : area < 1200 ? 12 : area < 2500 ? 18 : 22;
      if (front >= 18) fl = Math.max(fl * 1.8, tower);
      else if (front >= 14) fl = Math.max(fl * 1.4, tower * 0.65);
      else if (front >= 11) fl *= 1.15;
      else if (front && front <= 6) fl *= 0.9;
    }
    // 낮은 동네: 한옥이 많은 곳(북촌·익선동 등)은 2층까지, 궁궐 담장 둘레는 4층까지
    if (hn >= 12) fl = Math.min(fl, area > 500 ? 3 : 2);
    else if (hn >= 5) fl = Math.min(fl, area > 500 ? 4 : 3);
    if (nearPalace) fl = Math.min(fl, 4);
    if (zone === 1 && !typed) fl = Math.min(fl, area < 300 ? 4 : 7); // 주거지: 빌라·다세대
    // 물 위(한강 유람선 선착장·물 위 식당 같은 떠 있는 건물): 2층까지
    if (inAny(waters, cx, cz) && !inAny(isles, cx, cz)) fl = Math.min(fl, 2);
    // 같은 줄 건물이 똑같지 않게 ±0.4층
    fl = Math.max(1, fl + (seed - 0.5) * 0.8);
    const flr = Math.max(1, Math.round(fl));
    const h = flr === 1 && HOUSE_TYPES.has(type) ? 4.5 + seed : flr * FLOOR + ROOF;
    return { h, canopy: false, est: true };
  });
}
