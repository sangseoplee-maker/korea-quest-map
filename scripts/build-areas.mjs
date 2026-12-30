#!/usr/bin/env node
/**
 * 서울 관광지역 지도 데이터 생성기
 *
 * OpenStreetMap(Overpass API)에서 지역별 건물·도로·물·녹지를 한 번 받아
 * 앱이 바로 그릴 수 있는 작은 JSON(public/areas/<id>.json)으로 만든다.
 * 실시간 지도 서버가 필요 없고, 결과 파일은 정적 호스팅으로 배포된다.
 *
 * 사용법:
 *   node scripts/build-areas.mjs              # 모든 지역
 *   node scripts/build-areas.mjs myeongdong   # 특정 지역만
 *   node scripts/build-areas.mjs --input raw.json --area myeongdong  # 저장된 Overpass 응답으로 (오프라인 테스트)
 *
 * 지도 데이터 © OpenStreetMap 기여자, ODbL 라이선스. 앱 화면에 출처를 표시한다.
 * "dem": true 인 지역은 실제 지형 높이 격자(e)도 넣는다 (scripts/lib/dem.mjs, AWS Terrain Tiles).
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { demGrid } from "./lib/dem.mjs";
import { estimateHeights } from "./lib/buildingHeight.mjs";
import { matchHeights } from "./lib/realHeights.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "areas");
const AREAS = JSON.parse(await readFile(join(ROOT, "src", "data", "areas.json"), "utf8"));

const MIRRORS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

const ROAD_WIDTH = {
  motorway: 22, trunk: 20, primary: 18, secondary: 14, tertiary: 11,
  unclassified: 8, residential: 7, living_street: 6, pedestrian: 7, service: 5, footway: 3,
};

/** 땅속으로 지나는 찻길(터널·지하차도, 60m 넘는 것): 산 위나 다른 길 위에 큰길로 그려지지 않게 뺌. 걷는 굴(한강 나들목 등)은 둠 */
const buried = (tags, g) => {
  if (!tags.tunnel || tags.tunnel === "no" || tags.tunnel === "building_passage" || !(ROAD_WIDTH[tags.highway] >= 5) || tags.highway === "pedestrian") return false;
  let len = 0;
  for (let i = 1; i < g.length; i++) len += Math.hypot((g[i].lat - g[i - 1].lat) * 110540, (g[i].lon - g[i - 1].lon) * 88000);
  return len > 60;
};

const GREEN = {
  leisure: ["park", "garden", "pitch", "playground", "golf_course"],
  landuse: ["grass", "forest", "recreation_ground", "meadow", "village_green", "cemetery"],
  natural: ["wood", "scrub", "grassland", "heath"],
};

const TRAD_BUILDING = new Set(["temple", "shrine", "palace", "hanok", "pagoda", "gate"]);

// ───────── 좌표 변환

function projector(area) {
  const [s, w, n, e] = area.bbox;
  const lat0 = (s + n) / 2, lon0 = (w + e) / 2;
  const kx = 111320 * Math.cos((lat0 * Math.PI) / 180), kz = 110540;
  const to = (lat, lon) => [(lon - lon0) * kx, -(lat - lat0) * kz];
  const [x0] = to(lat0, w), [x1] = to(lat0, e), [, z0] = to(n, lon0), [, z1] = to(s, lon0);
  return { to, box: { x0, x1, z0, z1 } };
}

const r1 = (v) => Math.round(v * 2) / 2; // 0.5m 단위로 반올림

// ───────── 자르기 (지역 경계 밖은 잘라냄)

function clipPolygon(pts, b) {
  // Sutherland–Hodgman, 사각형 경계
  const edges = [
    (p) => p[0] >= b.x0, (p) => p[0] <= b.x1, (p) => p[1] >= b.z0, (p) => p[1] <= b.z1,
  ];
  const cut = [
    (a, c) => [b.x0, a[1] + ((c[1] - a[1]) * (b.x0 - a[0])) / (c[0] - a[0])],
    (a, c) => [b.x1, a[1] + ((c[1] - a[1]) * (b.x1 - a[0])) / (c[0] - a[0])],
    (a, c) => [a[0] + ((c[0] - a[0]) * (b.z0 - a[1])) / (c[1] - a[1]), b.z0],
    (a, c) => [a[0] + ((c[0] - a[0]) * (b.z1 - a[1])) / (c[1] - a[1]), b.z1],
  ];
  let out = pts;
  for (let k = 0; k < 4 && out.length; k++) {
    const inp = out;
    out = [];
    for (let i = 0; i < inp.length; i++) {
      const cur = inp[i], prev = inp[(i + inp.length - 1) % inp.length];
      const ci = edges[k](cur), pi = edges[k](prev);
      if (ci) {
        if (!pi) out.push(cut[k](prev, cur));
        out.push(cur);
      } else if (pi) out.push(cut[k](prev, cur));
    }
  }
  return out;
}

function clipLine(pts, b) {
  // 선분마다 Liang–Barsky로 잘라 경계 안 구간들로 나눔
  const runs = [];
  let run = [];
  const inside = (p) => p[0] >= b.x0 && p[0] <= b.x1 && p[1] >= b.z0 && p[1] <= b.z1;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const dx = bx - ax, dz = bz - az;
    let t0 = 0, t1 = 1, ok = true;
    for (const [p, q] of [[-dx, ax - b.x0], [dx, b.x1 - ax], [-dz, az - b.z0], [dz, b.z1 - az]]) {
      if (p === 0) {
        if (q < 0) ok = false;
      } else {
        const t = q / p;
        if (p < 0) t0 = Math.max(t0, t);
        else t1 = Math.min(t1, t);
      }
    }
    if (!ok || t0 > t1) {
      if (run.length > 1) runs.push(run);
      run = [];
      continue;
    }
    const s = [ax + dx * t0, az + dz * t0], e = [ax + dx * t1, az + dz * t1];
    if (!run.length) run.push(s);
    run.push(e);
    if (!inside(pts[i])) {
      if (run.length > 1) runs.push(run);
      run = [];
    }
  }
  if (run.length > 1) runs.push(run);
  return runs;
}

// ───────── 단순화 (Douglas–Peucker)

function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let maxD = 0, idx = -1;
    const [ax, az] = pts[a], [bx, bz] = pts[b];
    const L = Math.hypot(bx - ax, bz - az) || 1e-9;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((bx - ax) * (az - pts[i][1]) - (ax - pts[i][0]) * (bz - az)) / L;
      if (d > maxD) {
        maxD = d;
        idx = i;
      }
    }
    if (maxD > tol) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** 닫힌 고리 단순화: 시작점에서 가장 먼 점에서 둘로 나눠 각각 단순화 */
function simplifyRing(pts, tol) {
  if (pts.length < 5) return pts;
  let far = 1, fd = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]);
    if (d > fd) {
        fd = d;
        far = i;
      }
  }
  const a = simplify(pts.slice(0, far + 1), tol);
  const b = simplify(pts.slice(far).concat([pts[0]]), tol);
  return a.concat(b.slice(1, -1));
}

function area2(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length];
    s += x1 * z2 - x2 * z1;
  }
  return Math.abs(s) / 2;
}

const flat = (pts) => pts.flatMap(([x, z]) => [r1(x), r1(z)]);

// ───────── 멀티폴리곤 외곽선 잇기

function stitch(ways) {
  const segs = ways.map((w) => w.slice());
  const rings = [];
  const same = (a, b) => Math.abs(a.lat - b.lat) < 1e-7 && Math.abs(a.lon - b.lon) < 1e-7;
  while (segs.length) {
    let ring = segs.shift();
    let grew = true;
    while (!same(ring[0], ring[ring.length - 1]) && grew) {
      grew = false;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const end = ring[ring.length - 1];
        if (same(end, s[0])) ring = ring.concat(s.slice(1));
        else if (same(end, s[s.length - 1])) ring = ring.concat(s.slice(0, -1).reverse());
        else continue;
        segs.splice(i, 1);
        grew = true;
        break;
      }
    }
    if (ring.length > 3) rings.push(ring);
  }
  return rings;
}

// ───────── 바다 (해안선 → 바다 다각형)
// OSM 해안선은 육지를 왼쪽에 두고 그린다. 네모 안으로 잘라 이은 해안선 조각마다
// 끝점에서 네모 둘레를 시계 방향(바다가 오른쪽)으로 따라가 다음 조각 시작점으로 이어 바다 다각형을 만든다.
// 네모 안에 통째로 들어온 섬(닫힌 고리)은 바다 위 땅으로 따로 돌려준다.

function joinDirected(lines) {
  const key = (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;
  const segs = lines.filter((l) => l.length > 1).map((l) => l.slice());
  let merged = true;
  while (merged) {
    merged = false;
    const byStart = new Map(segs.map((s, i) => [key(s[0]), i]));
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (key(s[0]) === key(s[s.length - 1])) continue;
      const j = byStart.get(key(s[s.length - 1]));
      if (j === undefined || j === i) continue;
      segs[i] = s.concat(segs[j].slice(1));
      segs.splice(j, 1);
      merged = true;
      break;
    }
  }
  return segs;
}

export function seaPolygons(lines, b) {
  const per = 2 * (b.x1 - b.x0) + 2 * (b.z1 - b.z0);
  const eps = 0.6;
  // 둘레 위치 (화면 기준 시계 방향: 위(z0) 왼→오 · 오른쪽 위→아래 · 아래 오→왼 · 왼쪽 아래→위)
  // x=동, z=남이라 위에서 보면 북쪽이 z0. 바다를 오른쪽에 두는 방향 = 위에서 볼 때 시계 방향.
  const W = b.x1 - b.x0, H = b.z1 - b.z0;
  const pos = (p) => {
    if (Math.abs(p[1] - b.z0) < eps) return p[0] - b.x0;
    if (Math.abs(p[0] - b.x1) < eps) return W + (p[1] - b.z0);
    if (Math.abs(p[1] - b.z1) < eps) return W + H + (b.x1 - p[0]);
    if (Math.abs(p[0] - b.x0) < eps) return 2 * W + H + (b.z1 - p[1]);
    return -1;
  };
  const corners = [[W, [b.x1, b.z0]], [W + H, [b.x1, b.z1]], [2 * W + H, [b.x0, b.z1]], [per, [b.x0, b.z0]]];
  const runs = [], islands = [];
  const inBox = (p) => p[0] > b.x0 && p[0] < b.x1 && p[1] > b.z0 && p[1] < b.z1;
  for (let line of joinDirected(lines)) {
    const closed = Math.hypot(line[0][0] - line[line.length - 1][0], line[0][1] - line[line.length - 1][1]) < 0.01;
    if (closed && line.every(inBox)) {
      islands.push(line.slice(0, -1));
      continue;
    }
    if (closed) {
      // 섬 고리: 육지가 안쪽(지도에서 반시계)이 되게 맞추고, 네모 밖 점에서 시작하게 돌림
      const r = line.slice(0, -1);
      let sa = 0;
      for (let i = 0; i < r.length; i++) {
        const [x1, z1] = r[i], [x2, z2] = r[(i + 1) % r.length];
        sa += x1 * -z2 - x2 * -z1;
      }
      if (sa < 0) r.reverse();
      const k = r.findIndex((p) => !inBox(p));
      if (k < 0) continue;
      line = r.slice(k).concat(r.slice(0, k + 1));
    }
    for (const r of clipLine(line, b)) {
      const a = pos(r[0]), e = pos(r[r.length - 1]);
      if (a < 0 || e < 0) return null; // 해안선이 네모 안에서 끊김: 믿을 수 없으니 바다 없음
      // osmium이 닫힌 해안선(섬)을 선·면으로 두 번 내보내면 같은 조각이 겹쳐, 두 번째 바퀴가 본토 해안선 없이
      // 네모 전체를 바다로 감싸 버림(이기대·다대포가 통째로 바다였던 것) → 같은 조각은 한 번만
      if (runs.some((q) => Math.abs(q.a - a) < 0.05 && Math.abs(q.e - e) < 0.05)) continue;
      runs.push({ pts: r, a, e, used: false });
    }
  }
  const out = [];
  if (!runs.length) return { sea: islands.length ? [[[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]]] : [], islands };
  for (const start of runs) {
    if (start.used) continue;
    const poly = [];
    let cur = start;
    for (let guard = 0; guard < runs.length + 1; guard++) {
      cur.used = true;
      poly.push(...cur.pts);
      // 끝점에서 시계 방향으로 가장 가까운 조각 시작점
      const d = (t) => (t - cur.e + per) % per;
      let next = null;
      for (const r of runs) if ((!r.used || r === start) && (!next || d(r.a) < d(next.a))) next = r;
      if (!next) break;
      const from = cur.e, dist = d(next.a) || (next === cur ? per : 0);
      const cs = corners.map(([t, c]) => [(t - from + per) % per || per, c]).filter(([dt]) => dt > 1e-6 && dt < dist).sort((p, q) => p[0] - q[0]);
      for (const [, c] of cs) poly.push(c);
      if (next === start) break;
      cur = next;
    }
    out.push(poly);
  }
  return { sea: out, islands };
}

function addSea(coast, box, sea, land, label) {
  if (!coast.length) return;
  const r = seaPolygons(coast, box);
  if (!r) {
    console.warn(`  ! ${label}: 해안선이 끊겨 바다를 못 만듦`);
    return;
  }
  r.sea.forEach(sea);
  r.islands.forEach(land);
}

// ───────── 분류

/** OSM에 적힌 실제 높이(height, 없으면 building:levels 층수) — 없으면 null */
function knownHeight(tags) {
  const h = parseFloat(String(tags.height || "").replace(/[^0-9.]/g, ""));
  if (h > 0) return Math.min(h, 560);
  const lv = parseFloat(tags["building:levels"]);
  if (lv > 0) return Math.min(lv * 3.3 + 1, 400);
  return null;
}

function heightOf(tags, id) {
  const known = knownHeight(tags);
  if (known) return known;
  const pseudo = ((id * 2654435761) >>> 0) / 4294967295;
  const t = tags.building;
  if (["house", "detached", "hanok", "garage", "shed", "kiosk", "roof"].includes(t)) return 5 + pseudo * 4;
  if (["apartments", "office", "commercial", "hotel"].includes(t)) return 22 + pseudo * 40;
  return 8 + pseudo * 14;
}

function isTraditional(tags) {
  return (
    TRAD_BUILDING.has(tags.building) ||
    !!tags.historic ||
    tags["building:architecture"] === "traditional" ||
    (tags.amenity === "place_of_worship" && tags.religion === "buddhist") ||
    !!tags["heritage"]
  );
}

/** 궁궐·종묘·왕릉 경내: 이 안의 전통건축 아닌 건물은 앱이 그리지 않음 (궁 안에 현대식 상자가 서 있던 것) */
const HERITAGE_NAMES = new Set(["경복궁", "창덕궁", "창경궁", "덕수궁", "경희궁", "운현궁", "종묘"]);
function isHeritageGround(tags) {
  if (tags.building || tags["building:part"]) return false;
  const nm = tags["name:ko"] || tags.name;
  return tags.historic === "palace" || tags.historic === "tomb" || (tags.historic === "castle" && tags.castle_type === "palace") || HERITAGE_NAMES.has(nm) || HERITAGE_NAMES.has(tags.name);
}

function isGreen(tags) {
  return Object.entries(GREEN).some(([k, vals]) => vals.includes(tags[k]));
}

/**
 * 빈터를 채우는 바닥 구역: "p" 지상 주차장, "q" 광장·보행 광장,
 * 숫자는 토지 용도 (1 주거 · 2 상업 · 3 공업·철도 · 4 학교 · 5 공사장)
 */
function zoneOf(tags) {
  if (tags.amenity === "parking" && !/underground|multi-storey|rooftop/.test(tags.parking || "")) return "p";
  if (tags.place === "square" || (tags.highway === "pedestrian" && tags.area === "yes") || tags["area:highway"] === "pedestrian") return "q";
  const lu = tags.landuse;
  if (lu === "residential") return 1;
  if (lu === "commercial" || lu === "retail") return 2;
  if (lu === "industrial" || lu === "railway") return 3;
  if (lu === "education" || ["school", "university", "college"].includes(tags.amenity)) return 4;
  if (lu === "construction") return 5;
  if (tags.natural === "beach" || tags.natural === "sand") return 6;
  return null;
}

/** 읍내·마을·들판이 많은 지역 (강원 동해안·제주): 낮은 집 높이, 들판·바위·돌담 자료를 더 넣음 */
const rural = (area) => area.city === "gangwon" || area.city === "jeju";

/**
 * 걸어보기 바닥용 자연 종류 (시골 지역만, "f" = [종류, ...다각형]):
 * 1 숲 · 2 풀밭·억새·덤불 · 3 밭 · 4 과수원(제주는 귤밭) · 5 비닐하우스 · 6 바위 · 7 논
 */
function natureOf(tags) {
  const lu = tags.landuse, n = tags.natural;
  if (n === "wood" || lu === "forest") return 1;
  if (n === "scrub" || n === "grassland" || n === "heath" || lu === "meadow") return 2;
  if (lu === "greenhouse_horticulture" || tags.building === "greenhouse") return 5;
  if (lu === "farmland") return tags.crop === "rice" || tags.paddy ? 7 : 3;
  if (lu === "orchard" || lu === "vineyard" || lu === "plant_nursery") return 4;
  if (n === "bare_rock" || n === "scree" || n === "rock") return 6;
  return 0;
}
/** 선으로 된 것 ("x" = [종류, ...선]): 1 벼랑(오른쪽이 낮은 쪽) · 2 담 · 3 부두·방파제 */
function edgeOf(tags) {
  if (tags.natural === "cliff") return 1;
  if (tags.barrier === "wall" || tags.barrier === "city_wall") return 2;
  if (tags.man_made === "pier" || tags.man_made === "breakwater" || tags.man_made === "groyne") return 3;
  return 0;
}

function isWater(tags) {
  return tags.natural === "water" || tags.waterway === "riverbank" || tags.landuse === "reservoir" || tags.landuse === "basin";
}

// ───────── Overpass

function query(area) {
  const [s, w, n, e] = area.bbox;
  const bb = `${s},${w},${n},${e}`;
  return `[out:json][timeout:180];
(
  way["building"](${bb});
  relation["building"](${bb});
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|pedestrian|service|footway|cycleway|path|track|steps)$"](${bb});
  way["natural"="water"](${bb});
  relation["natural"="water"](${bb});
  way["waterway"="riverbank"](${bb});
  way["landuse"~"^(reservoir|basin|grass|forest|recreation_ground|meadow|village_green|cemetery)$"](${bb});
  relation["landuse"~"^(grass|forest|recreation_ground)$"](${bb});
  way["leisure"~"^(park|garden|pitch|playground|golf_course)$"](${bb});
  relation["leisure"="park"](${bb});
  way["natural"~"^(wood|scrub|grassland|heath)$"](${bb});
  relation["natural"~"^(wood|water)$"](${bb});
  way["landuse"~"^(residential|commercial|retail|industrial|railway|education|construction)$"](${bb});
  relation["landuse"~"^(residential|commercial|retail|industrial|education)$"](${bb});
  way["amenity"~"^(parking|school|university|college)$"](${bb});
  relation["amenity"~"^(school|university|college)$"](${bb});
  way["place"="square"](${bb});
  way["highway"="pedestrian"]["area"="yes"](${bb});
  way["area:highway"="pedestrian"](${bb});
  way["historic"~"^(palace|tomb|castle)$"](${bb});
  relation["historic"~"^(palace|tomb|castle)$"](${bb});
  way["name"~"^(종묘|경복궁|창덕궁|창경궁|덕수궁|경희궁|운현궁)$"](${bb});
  relation["name"~"^(종묘|경복궁|창덕궁|창경궁|덕수궁|경희궁|운현궁)$"](${bb});
);
out geom;`;
}

async function fetchOverpass(area) {
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    for (const url of MIRRORS) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "korea-quest-map/0.1 (tourism beta)" },
          body: "data=" + encodeURIComponent(query(area)),
          signal: AbortSignal.timeout(240000), // 서버가 응답 없이 붙잡고 있으면 다음 서버로
        });
        if (!res.ok) throw new Error(`${url} → ${res.status}`);
        return await res.json();
      } catch (e) {
        lastErr = e;
        console.warn(`  ! ${e.message}`);
      }
    }
    await new Promise((r) => setTimeout(r, 15000));
  }
  throw lastErr;
}

// ───────── 변환

/** 추정 높이를 out.b에 넣음 (차양은 b[1]=2) */
export function applyHeights(out, meta, low = false, to = null) {
  if (to) {
    const got = matchHeights(out.id, out, meta, to);
    if (got) {
      // 얼마나 맞는지: 대장 높이를 아는 건물에 추정을 돌려 견줌 (분포를 쓴 것 · 예전 규칙 · 둘의 가운데)
      const know = meta.map((m, i) => (m.led > 0 && !m.sure && out.b[i][1] !== 1 ? i : -1)).filter((i) => i >= 0);
      const run = (strip) => estimateHeights(out, meta.map((m) => ({ ...m, led: 0, led2: 0, known: null, ...strip })), { low });
      const A = run({}), B = run({ stat: null }), miss = (f) => know.reduce((s, i) => s + Math.abs(f(i) - meta[i].led), 0);
      console.log(`HT ${JSON.stringify({ id: out.id, n: out.b.length, lots: got.lots, roads: got.roads, know: know.length, miss: [miss((i) => A[i].h), miss((i) => B[i].h), miss((i) => (A[i].h + B[i].h) / 2)].map(Math.round), note: got.note.map((r) => r.map((v) => Math.round(v * 100) / 100)) })}`);
    }
  }
  const est = estimateHeights(out, meta, { low });
  out.b.forEach((b, i) => {
    b[0] = Math.round(est[i].h);
    if (est[i].canopy && b[1] !== 1) b[1] = 2;
  });
  const n = est.filter((e) => e.est).length;
  console.log(`  높이: 실제 ${est.length - n} · 추정 ${n}`);
}

export function convert(area, osm) {
  const { to, box } = projector(area);
  const out = { v: 1, id: area.id, b: [], r: [], w: [], g: [], c: [], k: [], u: [], p: [], q: [], l: [], h: [] };
  // heights: "fit" 지역 — 높이 없는 건물을 바닥 넓이·맞닿은 길·한옥 동네로 추정(scripts/lib/buildingHeight.mjs),
  // 지붕만 있는 차양(building=roof)은 b[1]=2, 같은 건물이 두 번 들어온 것(osmium이 닫힌 길을 선·면으로 둘 다 내보냄)은 한 번만
  const fit = area.heights === "fit";
  const meta = [];
  const seenB = new Set();
  const TRAIL = new Set(["path", "track", "steps", "bridleway"]);
  const ring = (geom) => geom.map((p) => to(p.lat, p.lon));
  const coast = [];

  const addPoly = (pts, kind, tags, id) => {
    if (pts.length > 1) {
      const [a, z] = [pts[0], pts[pts.length - 1]];
      if (Math.hypot(a[0] - z[0], a[1] - z[1]) < 0.01) pts = pts.slice(0, -1); // 닫는 중복점 제거
    }
    let p = clipPolygon(pts, box);
    if (p.length < 3) return;
    if (fit && kind === "b") {
      const key = p.map(([x, z]) => `${Math.round(x * 2)},${Math.round(z * 2)}`).sort().join(";");
      if (seenB.has(key)) return;
      seenB.add(key);
    }
    p = simplifyRing(p, kind === "b" ? 0.4 : 1.2);
    if (p.length < 3) return;
    const a = area2(p);
    if (a < (kind === "b" ? 10 : kind === "u" ? 300 : 60)) return;
    if (kind === "b" && fit) {
      out.b.push([0, isTraditional(tags) ? 1 : 0, ...flat(p)]);
      meta.push({ known: knownHeight(tags), sure: parseFloat(String(tags.height || "").replace(/[^0-9.]/g, "")) > 0, type: tags.building, id });
    } else if (kind === "b") out.b.push([Math.round(heightOf(tags, id)), isTraditional(tags) ? 1 : 0, ...flat(p)]);
    else if (kind === "u") out.u.push([zoneOf(tags), ...flat(p)]);
    else out[kind].push(flat(p));
  };

  if (rural(area)) Object.assign(out, { f: [], x: [] });
  for (const el of osm.elements || []) {
    const tags = el.tags || {};
    if (el.type === "way" && el.geometry) {
      if (tags.natural === "coastline") {
        coast.push(ring(el.geometry));
        continue;
      }
      if (out.f) {
        const k = natureOf(tags), e = edgeOf(tags), g = el.geometry;
        const closed = g.length > 3 && Math.hypot(g[0].lat - g[g.length - 1].lat, g[0].lon - g[g.length - 1].lon) < 1e-7;
        if (k && closed) {
          const p = simplifyRing(clipPolygon(ring(g).slice(0, -1), box), 1.5);
          if (p.length > 2 && area2(p) > 80) out.f.push([k, ...flat(p)]);
        }
        if (e)
          for (const run of clipLine(ring(g), box)) {
            const s = simplify(run, 0.8);
            if (s.length > 1) out.x.push([e, ...flat(s)]);
          }
      }
      if (isHeritageGround(tags)) addPoly(ring(el.geometry), "h", tags, el.id); // 궁궐·종묘·왕릉 경내 (앱이 안의 현대식 상자 건물을 뺌)
      const z = tags.building ? null : zoneOf(tags);
      if (tags.building) addPoly(ring(el.geometry), "b", tags, el.id);
      else if (z === "p" || z === "q") addPoly(ring(el.geometry), z, tags, el.id);
      else if (tags.highway === "cycleway" || (tags.highway && tags.bicycle === "designated" && !ROAD_WIDTH[tags.highway])) {
        // 자전거 도로
        for (const run of clipLine(ring(el.geometry), box)) {
          const s = simplify(run, 1.5);
          if (s.length > 1) out.c.push(flat(s));
        }
      } else if (TRAIL.has(tags.highway) && (/비법정|폐쇄|출입\s*금지/.test(tags.name ?? "") || (/^(no|private)$/.test(tags.access ?? "") && !/^(yes|designated|permissive)$/.test(tags.foot ?? "")))) {
        // 국립공원 출입 금지 길(비법정탐방로)·막힌 길은 등산로로 그리지 않음
      } else if (TRAIL.has(tags.highway)) {
        // 등산로·산책로
        for (const run of clipLine(ring(el.geometry), box)) {
          const s = simplify(run, 1.5);
          if (s.length > 1) out.k.push(flat(s));
        }
      } else if (tags.highway) {
        const w = ROAD_WIDTH[tags.highway];
        if (!w || tags.area === "yes" || buried(tags, el.geometry)) continue;
        for (const run of clipLine(ring(el.geometry), box)) {
          const s = simplify(run, 1);
          if (s.length > 1) out.r.push([w, ...flat(s)]);
        }
      } else if (isWater(tags)) addPoly(ring(el.geometry), "w", tags, el.id);
      else if (isGreen(tags)) addPoly(ring(el.geometry), "g", tags, el.id);
      else if (typeof z === "number") addPoly(ring(el.geometry), "u", tags, el.id);
    } else if (el.type === "relation" && el.members) {
      const outers = el.members.filter((m) => m.type === "way" && m.role !== "inner" && m.geometry).map((m) => m.geometry);
      if (isHeritageGround(tags)) for (const r of stitch(outers)) addPoly(ring(r), "h", tags, el.id);
      const z = zoneOf(tags);
      const kind = tags.building ? "b" : isWater(tags) ? "w" : isGreen(tags) ? "g" : typeof z === "number" ? "u" : z;
      if (!kind) continue;
      for (const r of stitch(outers)) addPoly(ring(r), kind, tags, el.id);
    }
  }
  addSea(coast, box, (p) => addPoly(p, "w", {}, 0), (p) => addPoly(p, "l", {}, 0), area.id);
  if (fit) applyHeights(out, meta, rural(area), to);
  // 큰 녹지·물을 먼저(아래에) 그리도록 정렬
  out.g.sort((a, b) => b.length - a.length);
  out.w.sort((a, b) => b.length - a.length);
  out.u.sort((a, b) => b.length - a.length);
  if (out.f) {
    out.f.sort((a, b) => b.length - a.length);
    // 선·면으로 두 번 내보낸 것 하나로
    for (const k of ["f", "x"]) out[k] = [...new Map(out[k].map((v) => [v.join(), v])).values()];
  }
  return out;
}

// ───────── 지도 바깥 둘레 (앱이 바깥을 회색 도시로 그릴 때 씀: public/areas/ring/<id>.json)
// 지역 네모 밖 RING_M 미터까지. 좌표는 지역 원점 기준 1m 단위 정수.
// b: 건물을 주축 방향 상자로 줄여 [x, z, 너비, 깊이, 각도(도), 높이]를 이어 붙인 한 줄 배열
// r: 길 [폭, x0, z0, ...] (보도 제외), w: 물, g: 녹지 다각형
export const RING_M = 1100;

/** 지역 bbox를 RING_M 만큼 넓힌 [남, 서, 북, 동] */
export function ringBbox(area) {
  const [s, w, n, e] = area.bbox;
  const dLat = RING_M / 110540;
  const dLon = RING_M / (111320 * Math.cos((((s + n) / 2) * Math.PI) / 180));
  return [s - dLat, w - dLon, n + dLat, e + dLon];
}

export function convertRing(area, osm) {
  const { to, box: inner } = projector(area);
  const outer = { x0: inner.x0 - RING_M, x1: inner.x1 + RING_M, z0: inner.z0 - RING_M, z1: inner.z1 + RING_M };
  const out = { v: 1, id: area.id, d: RING_M, b: [], r: [], w: [], g: [] };
  const ri = (v) => Math.round(v);
  const flatI = (pts) => pts.flatMap(([x, z]) => [ri(x), ri(z)]);
  const isIn = (p) => p[0] > inner.x0 + 1 && p[0] < inner.x1 - 1 && p[1] > inner.z0 + 1 && p[1] < inner.z1 - 1;
  const distOut = (x, z) => Math.hypot(Math.max(0, inner.x0 - x, x - inner.x1), Math.max(0, inner.z0 - z, z - inner.z1));
  const ring = (geom) => geom.map((p) => to(p.lat, p.lon));
  const seen = new Set();
  const coast = [];
  const low = rural(area);

  const addBuilding = (pts, tags, id) => {
    if (pts.length < 3 || pts.some(isIn)) return;
    let cx = 0, cz = 0;
    for (const [x, z] of pts) {
      cx += x;
      cz += z;
    }
    cx /= pts.length;
    cz /= pts.length;
    if (cx < outer.x0 || cx > outer.x1 || cz < outer.z0 || cz > outer.z1) return;
    const d = distOut(cx, cz);
    if (d > RING_M) return;
    let sxx = 0, szz = 0, sxz = 0;
    for (const [x, z] of pts) {
      sxx += (x - cx) ** 2;
      szz += (z - cz) ** 2;
      sxz += (x - cx) * (z - cz);
    }
    const a = 0.5 * Math.atan2(2 * sxz, sxx - szz);
    const ca = Math.cos(a), sa = Math.sin(a);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of pts) {
      const u = (x - cx) * ca + (z - cz) * sa, v = -(x - cx) * sa + (z - cz) * ca;
      u0 = Math.min(u0, u);
      u1 = Math.max(u1, u);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
    }
    const bw = u1 - u0, bd = v1 - v0;
    // 작은 창고·담은 빼고, 멀리 있는 작은 집은 솎아 냄 (파일 크기)
    if (bw * bd < 25 || (d > 600 && bw * bd < 70)) return;
    const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
    const x = cx + uc * ca - vc * sa, z = cz + uc * sa + vc * ca;
    const key = `${ri(x / 2)},${ri(z / 2)}`;
    if (seen.has(key)) return;
    seen.add(key);
    let deg = ri((a * 180) / Math.PI) % 180;
    if (deg < 0) deg += 180;
    out.b.push(ri(x), ri(z), Math.max(2, ri(bw)), Math.max(2, ri(bd)), deg, Math.max(3, ri(low && !(knownHeight(tags) > 0) ? (bw * bd < 160 ? 4.5 : bw * bd < 400 ? 7 : bw * bd < 1200 ? 10 : 12) + (id % 5) * 0.6 : heightOf(tags, id))));
  };
  const addPoly = (pts, kind) => {
    if (pts.length > 1) {
      const [a, z] = [pts[0], pts[pts.length - 1]];
      if (Math.hypot(a[0] - z[0], a[1] - z[1]) < 0.01) pts = pts.slice(0, -1);
    }
    let p = clipPolygon(pts, outer);
    if (p.length < 3 || p.every(isIn)) return;
    p = simplifyRing(p, 2.5);
    if (p.length < 3 || area2(p) < 200) return;
    out[kind].push(flatI(p));
  };
  const addRoad = (pts, w) => {
    for (const run of clipLine(pts, outer)) {
      // 지역 안쪽 구간은 빼고 바깥 구간만
      let cur = [];
      const flush = () => {
        if (cur.length > 1) {
          const s = simplify(cur, 2);
          if (s.length > 1) out.r.push([w, ...flatI(s)]);
        }
        cur = [];
      };
      for (let i = 0; i < run.length; i++) {
        const segIn = i > 0 && isIn(run[i - 1]) && isIn(run[i]);
        if (segIn) {
          flush();
          cur = [run[i]];
        } else {
          if (!cur.length && i > 0) cur.push(run[i - 1]);
          cur.push(run[i]);
        }
      }
      flush();
    }
  };

  for (const el of osm.elements || []) {
    const tags = el.tags || {};
    if (el.type === "way" && el.geometry) {
      if (tags.natural === "coastline") coast.push(ring(el.geometry));
      else if (tags.building) addBuilding(ring(el.geometry), tags, el.id);
      else if (tags.highway) {
        const w = ROAD_WIDTH[tags.highway];
        if (!w || w < 5 || tags.area === "yes" || buried(tags, el.geometry)) continue;
        addRoad(ring(el.geometry), w);
      } else if (isWater(tags)) addPoly(ring(el.geometry), "w");
      else if (isGreen(tags)) addPoly(ring(el.geometry), "g");
    } else if (el.type === "relation" && el.members) {
      const outers = el.members.filter((m) => m.type === "way" && m.role !== "inner" && m.geometry).map((m) => m.geometry);
      const kind = tags.building ? "b" : isWater(tags) ? "w" : isGreen(tags) ? "g" : null;
      if (!kind) continue;
      for (const r of stitch(outers)) {
        if (kind === "b") addBuilding(ring(r), tags, el.id);
        else addPoly(ring(r), kind);
      }
    }
  }
  addSea(coast, outer, (p) => addPoly(p, "w"), () => {}, "ring " + area.id);
  out.g.sort((a, b) => b.length - a.length);
  out.w.sort((a, b) => b.length - a.length);
  return out;
}

/** osmium export(GeoJSON) 결과를 Overpass 응답 형태로 바꿔 같은 변환기를 씀 */
function featuresToOsm(lines) {
  const elements = [];
  let n = 0;
  for (const line of lines) {
    const t = line.replace(/^\x1e/, "").trim();
    if (!t) continue;
    let f;
    try {
      f = JSON.parse(t);
    } catch {
      continue;
    }
    const tags = f.properties || {};
    const g = f.geometry;
    if (!g) continue;
    const pt = ([lon, lat]) => ({ lat, lon });
    const id = ++n;
    if (g.type === "LineString") elements.push({ type: "way", id, tags, geometry: g.coordinates.map(pt) });
    else if (g.type === "Polygon") elements.push({ type: "way", id, tags, geometry: g.coordinates[0].map(pt) });
    else if (g.type === "MultiPolygon")
      for (const poly of g.coordinates) elements.push({ type: "way", id: ++n, tags, geometry: poly[0].map(pt) });
  }
  return { elements };
}

async function main() {
  const args = process.argv.slice(2);
  const inputIdx = args.indexOf("--input");
  const areaIdx = args.indexOf("--area");
  await mkdir(OUT, { recursive: true });

  // 워크플로가 둘레를 잘라 낼 넓힌 bbox 목록: "id 서 남 동 북"
  if (args.includes("--ring-bboxes")) {
    for (const a of AREAS) {
      const [s, w, n, e] = ringBbox(a);
      console.log(a.id, w.toFixed(6), s.toFixed(6), e.toFixed(6), n.toFixed(6));
    }
    return;
  }

  // osmium으로 잘라 둔 지역별 GeoJSON 폴더 (GitHub Actions 기본 경로)
  const geoIdx = args.indexOf("--geojson-dir");
  if (geoIdx >= 0) {
    const dir = args[geoIdx + 1];
    let ok = 0;
    for (const area of AREAS) {
      try {
        const text = await readFile(join(dir, `${area.id}.geojsonseq`), "utf8");
        await write(area, convert(area, featuresToOsm(text.split("\n"))));
        ok++;
      } catch (e) {
        console.error(`  ✗ ${area.id}: ${e.message}`);
      }
      // 지도 바깥 둘레 (있을 때만)
      try {
        const text = await readFile(join(dir, `ring-${area.id}.geojsonseq`), "utf8");
        await writeRing(area, convertRing(area, featuresToOsm(text.split("\n"))));
      } catch (e) {
        console.error(`  ✗ ring ${area.id}: ${e.message}`);
      }
    }
    if (!ok) throw new Error("변환된 지역이 없음");
    return;
  }

  if (inputIdx >= 0) {
    const area = AREAS.find((a) => a.id === args[areaIdx + 1]);
    if (!area) throw new Error("--area <id> 필요");
    const osm = JSON.parse(await readFile(args[inputIdx + 1], "utf8"));
    await write(area, convert(area, osm));
    return;
  }

  const only = args.filter((a) => !a.startsWith("--"));
  const list = only.length ? AREAS.filter((a) => only.includes(a.id)) : AREAS;
  let ok = 0;
  for (const area of list) {
    console.log(`▶ ${area.id} (${area.name.ko}) 다운로드 중…`);
    try {
      const osm = await fetchOverpass(area);
      await write(area, convert(area, osm));
      ok++;
    } catch (e) {
      console.error(`  ✗ ${area.id} 실패: ${e.message} (다음 실행 때 다시 시도)`);
    }
    await new Promise((r) => setTimeout(r, 5000)); // 공개 서버 예의상 간격
  }
  if (!ok) throw new Error("모든 지역 다운로드 실패");
}

async function writeRing(area, data) {
  await mkdir(join(OUT, "ring"), { recursive: true });
  const json = JSON.stringify(data);
  await writeFile(join(OUT, "ring", `${area.id}.json`), json);
  console.log(`  ✓ ring ${area.id}: 건물 ${data.b.length / 6}, 도로 ${data.r.length}, 물 ${data.w.length}, 녹지 ${data.g.length} → ${(json.length / 1024).toFixed(0)} KB`);
}

async function write(area, data) {
  // 산·바위가 있는 지역: 실제 지형 높이 격자 (AWS Terrain Tiles)
  if (area.dem) {
    try {
      data.e = await demGrid(area, data.w);
    } catch (e) {
      console.error(`  ✗ ${area.id} 지형 높이: ${e.message}`);
    }
  }
  const file = join(OUT, `${area.id}.json`);
  const json = JSON.stringify(data);
  await writeFile(file, json);
  console.log(`  ✓ ${area.id}: 건물 ${data.b.length}, 도로 ${data.r.length}, 물 ${data.w.length}, 녹지 ${data.g.length}, 자전거 ${data.c?.length ?? 0}, 등산로 ${data.k?.length ?? 0} → ${(json.length / 1024).toFixed(0)} KB`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
