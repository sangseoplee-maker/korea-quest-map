/**
 * 비짓부산(부산광역시 관광정책과) 공공데이터 API 공통 — 공공데이터포털 6260000
 *   명소 AttractionService(15063481) · 맛집 FoodService(15063472) · 도보여행 WalkingService(15063454) · 축제 FestivalService(15063500)
 * 국문·영문·중문(간체)·일문을 받아 UC_SEQ(없으면 가까운 좌표)로 묶는다.
 * 공공데이터포털 '활용신청'이 승인되기 전에는 키가 통하지 않으므로, 실패하면 빈 결과와 보고만 돌려준다(던지지 않음).
 * 사진(MAIN_IMG_*)은 출처·이용 조건을 확인하기 전까지 쓰지 않는다.
 */
const BASE = "https://apis.data.go.kr/6260000";
export const VB_KINDS = {
  spot: { svc: "AttractionService", op: "getAttraction" },
  food: { svc: "FoodService", op: "getFood" },
  walk: { svc: "WalkingService", op: "getWalking" },
  festival: { svc: "FestivalService", op: "getFestival" },
};
// 언어별 오퍼레이션 접미사 후보 (문서마다 표기가 달라 차례로 시도)
const SUFFIX = { ko: ["Kr"], en: ["En"], zh: ["Chs", "Zhs", "Cn"], ja: ["Ja", "Jp"] };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function hideKey(m, key) {
  let s = String(m).replace(/serviceKey=[^&\s]+/g, "serviceKey=***");
  if (key) s = s.split(key).join("***");
  return s.slice(0, 200);
}

async function getText(url) {
  let last;
  for (let i = 0; i < 2; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status} ${text.slice(0, 100)}`);
      return text;
    } catch (e) {
      last = e;
      await sleep(1200);
    }
  }
  throw last;
}

/** 응답에서 항목 배열과 전체 수를 찾는다 (최상위 이름이 오퍼레이션마다 달라서) */
function parse(text) {
  const t = text.trim();
  if (!t.startsWith("{")) {
    const code = /<returnAuthMsg>([^<]+)/.exec(t)?.[1] || /<resultMsg>([^<]+)/.exec(t)?.[1] || t.slice(0, 80);
    throw new Error(code);
  }
  const j = JSON.parse(t);
  const root = Object.values(j).find((v) => v && typeof v === "object") || {};
  const code = root.header?.code ?? root.header?.resultCode;
  if (code && code !== "00") throw new Error(`${code} ${root.header?.message ?? root.header?.resultMsg ?? ""}`);
  const it = root.item ?? root.body?.items?.item ?? [];
  return { items: Array.isArray(it) ? it : it ? [it] : [], total: Number(root.totalCount ?? root.body?.totalCount ?? 0) };
}

async function fetchOp(svc, op, key) {
  const kp = key.includes("%") ? key : encodeURIComponent(key);
  const out = [];
  for (let page = 1; page <= 10; page++) {
    const { items, total } = parse(await getText(`${BASE}/${svc}/${op}?serviceKey=${kp}&pageNo=${page}&numOfRows=100&resultType=json`));
    out.push(...items);
    if (!items.length || page * 100 >= total) break;
    await sleep(200);
  }
  return out;
}

/** kind의 언어별 원본 목록. report[kind-lang] 에 개수나 오류를 적는다 */
export async function fetchVisitBusan(kind, key, report = {}) {
  const { svc, op } = VB_KINDS[kind];
  const byLang = {};
  for (const [lang, sufs] of Object.entries(SUFFIX)) {
    byLang[lang] = [];
    let err = "";
    for (const suf of sufs) {
      try {
        byLang[lang] = await fetchOp(svc, op + suf, key);
        report[`${kind}-${lang}`] = `${byLang[lang].length} (${op}${suf})`;
        err = "";
        break;
      } catch (e) {
        err = hideKey(e.message, key);
      }
    }
    if (err) report[`${kind}-${lang}`] = `오류: ${err}`;
    // 국문이 안 되면(활용신청 전 등) 외국어도 안 될 가능성이 커서 건너뜀
    if (lang === "ko" && err) break;
  }
  return byLang;
}

const R = 6371000;
export function distM(a, b) {
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export const plain = (s) =>
  String(s ?? "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

export const clip = (s, n = 160) => (s.length > n ? `${s.slice(0, n - 1).trim()}…` : s);

export const point = (x) => {
  const lat = Number(x.LAT);
  const lon = Number(x.LNG);
  return lat > 34.8 && lat < 35.5 && lon > 128.7 && lon < 129.4 ? { lat, lon } : null;
};

/** 국문 항목마다 외국어 짝을 찾는다: 같은 UC_SEQ, 없으면 50m 안의 가장 가까운 것 */
export function pairLangs(byLang) {
  const ko = byLang.ko ?? [];
  return ko.map((k) => {
    const p = point(k);
    const m = { ko: k };
    for (const l of ["en", "zh", "ja"]) {
      const list = byLang[l] ?? [];
      // 언어마다 UC_SEQ가 다를 수 있어, 같은 번호라도 300m 넘게 떨어지면 다른 곳으로 봄
      let f = list.find((x) => String(x.UC_SEQ) === String(k.UC_SEQ) && (!p || !point(x) || distM(p, point(x)) < 300));
      if (!f && p) {
        let best = 50;
        for (const x of list) {
          const q = point(x);
          const d = q ? distM(p, q) : 1e9;
          if (d < best) {
            best = d;
            f = x;
          }
        }
      }
      if (f) m[l] = f;
    }
    return m;
  });
}
