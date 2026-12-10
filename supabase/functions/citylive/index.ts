// 서울시 실시간 도시데이터 중계 (혼잡도·도로·지하철·버스·주차·따릉이·날씨)
// - GET            : 지도 구역 안 장소들의 요약(혼잡도 등). 5분 지나면 서울시에서 새로 받아 캐시.
// - GET ?code=POI… : 한 장소의 자세한 정보
// - POST           : GitHub Actions가 OIDC 토큰으로 서울시 인증키를 넘겨줌 (키는 DB 비공개 테이블에만 보관)
import { createClient } from "jsr:@supabase/supabase-js@2";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const SITE = "https://sangseoplee-maker.github.io/korea-quest-map";
const REPO = "sangseoplee-maker/korea-quest-map";
const AUD = "kqm-citylive";
const FRESH_MS = 5 * 60 * 1000;
const JWKS = createRemoteJWKSet(new URL("https://token.actions.githubusercontent.com/.well-known/jwks"));
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type, x-gh-oidc, apikey, authorization, x-client-info",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, "content-type": "application/json; charset=utf-8", ...extra } });

type Place = { code: string; name: string; lat: number; lon: number; area: string | null };
let placeCache: { t: number; list: Place[] } | null = null;
async function places(): Promise<Place[]> {
  if (placeCache && Date.now() - placeCache.t < 3600_000) return placeCache.list;
  const r = await fetch(`${SITE}/city-places.json?h=${Math.floor(Date.now() / 3600_000)}`);
  const j = await r.json();
  const list = (j.places as Place[]).filter((p) => p.area && p.lat && p.lon);
  placeCache = { t: Date.now(), list };
  return list;
}

// deno-lint-ignore no-explicit-any
type Any = any;
const s = (v: Any) => (v == null ? undefined : String(v).trim() || undefined);
const n = (v: Any) => { const x = parseFloat(v); return Number.isFinite(x) ? x : undefined; };
const arr = (v: Any): Any[] => (Array.isArray(v) ? v : v ? [v] : []);

function compact(p: Place, c: Any) {
  const lp = arr(c.LIVE_PPLTN_STTS)[0] || {};
  const road = c.ROAD_TRAFFIC_STTS?.AVG_ROAD_DATA || {};
  const w = arr(c.WEATHER_STTS)[0] || {};
  return {
    code: p.code, name: p.name, area: p.area, lat: p.lat, lon: p.lon,
    cg: s(lp.AREA_CONGEST_LVL), cgMsg: s(lp.AREA_CONGEST_MSG),
    pMin: n(lp.AREA_PPLTN_MIN), pMax: n(lp.AREA_PPLTN_MAX), pt: s(lp.PPLTN_TIME),
    fc: arr(lp.FCST_PPLTN).slice(0, 12).map((f: Any) => ({
      t: s(f.FCST_TIME)?.slice(11, 16), lv: s(f.FCST_CONGEST_LVL), min: n(f.FCST_PPLTN_MIN), max: n(f.FCST_PPLTN_MAX),
    })),
    road: { idx: s(road.ROAD_TRAFFIC_IDX), spd: n(road.ROAD_TRAFFIC_SPD), msg: s(road.ROAD_MSG), t: s(road.ROAD_TRAFFIC_TIME) },
    subs: arr(c.SUB_STTS).slice(0, 4).map((x: Any) => ({
      nm: s(x.SUB_STN_NM), line: s(x.SUB_STN_LINE), lat: n(x.SUB_STN_Y), lon: n(x.SUB_STN_X),
      arr: arr(x.SUB_DETAIL).slice(0, 6).map((d: Any) => ({
        line: s(d.SUB_LINE ?? d.SUB_ROUTE_NM), dir: s(d.SUB_DIR ?? d.SUB_TERMINAL ?? d.SUB_NT_STN),
        msg: s(d.SUB_ARVINFO ?? d.SUB_ARMG1 ?? d.SUB_ARRIVALMSG1 ?? d.SUB_ARVTIME),
      })),
    })),
    buses: arr(c.BUS_STN_STTS).slice(0, 5).map((b: Any) => ({
      nm: s(b.BUS_STN_NM), ars: s(b.BUS_ARS_ID), lat: n(b.BUS_STN_Y), lon: n(b.BUS_STN_X),
      arr: arr(b.BUS_DETAIL).slice(0, 6).map((d: Any) => ({ rt: s(d.RTE_NM), msg: s(d.RTE_ARRV_TM ?? d.ARRV_MSG1 ?? d.RTE_ARRV_STTS) })),
    })),
    prk: arr(c.PRK_STTS).slice(0, 6).map((x: Any) => ({
      nm: s(x.PRK_NM), cap: n(x.CPCTY), cur: x.CUR_PRK_YN === "Y" ? n(x.CUR_PRK_CNT) : undefined,
      pay: s(x.PAY_YN), lat: n(x.LAT), lon: n(x.LNG),
    })),
    bike: arr(c.SBIKE_STTS).slice(0, 6).map((x: Any) => ({
      nm: s(x.SBIKE_SPOT_NM), cnt: n(x.SBIKE_PARKING_CNT), rack: n(x.SBIKE_RACK_CNT), lat: n(x.SBIKE_Y), lon: n(x.SBIKE_X),
    })),
    acc: arr(c.ACDNT_CNTRL_STTS).slice(0, 5).map((x: Any) => ({
      type: s(x.ACDNT_TYPE), d: s(x.ACDNT_DTYPE), info: s(x.ACDNT_INFO)?.slice(0, 200), end: s(x.EXP_CLR_DT),
      lat: n(x.ACDNT_Y), lon: n(x.ACDNT_X),
    })),
    w: { temp: n(w.TEMP), pcp: s(w.PCP_MSG), ptype: s(w.PRECPT_TYPE), pm10: s(w.PM10_INDEX), pm25: s(w.PM25_INDEX), air: s(w.AIR_IDX) },
    cm: s(c.LIVE_CMRCL_STTS?.AREA_CMRCL_LVL),
  };
}

async function secretKey() {
  const { data } = await sb.from("app_secret").select("value").eq("name", "seoul_key").maybeSingle();
  return data?.value as string | undefined;
}

async function refresh() {
  const key = await secretKey();
  let lastErr: string | null = null, backoff: string | null = null, sample: Any = null;
  try {
    if (!key) throw new Error("no key");
    const list = await places();
    const rows: Any[] = [];
    for (let i = 0; i < list.length; i += 6) {
      const part = list.slice(i, i + 6);
      const got = await Promise.all(part.map(async (p) => {
        try {
          const r = await fetch(`http://openapi.seoul.go.kr:8088/${encodeURIComponent(key)}/json/citydata/1/5/${p.code}`, {
            signal: AbortSignal.timeout(25000),
          });
          const j = await r.json();
          const c = j?.CITYDATA;
          if (!c?.AREA_NM) {
            const msg = `${j?.RESULT?.["RESULT.CODE"] ?? j?.RESULT?.CODE ?? ""} ${j?.RESULT?.["RESULT.MESSAGE"] ?? j?.RESULT?.MESSAGE ?? ""}`.trim();
            lastErr = `${p.code}: ${msg || "응답 없음"}`;
            if (/ERROR-33[67]|한도|초과/.test(msg)) backoff = new Date(Date.now() + 3600_000).toISOString();
            return null;
          }
          if (!sample) {
            const sub = arr(c.SUB_STTS)[0];
            const bus = arr(c.BUS_STN_STTS).find((b: Any) => b.BUS_DETAIL);
            sample = {
              code: p.code, fc: arr(arr(c.LIVE_PPLTN_STTS)[0]?.FCST_PPLTN)[0], sub: sub && { ...sub, SUB_DETAIL: arr(sub.SUB_DETAIL).slice(0, 2), SUB_FACIINFO: undefined },
              bus: bus && { ...bus, BUS_DETAIL: arr(bus.BUS_DETAIL).slice(0, 2) }, bike: arr(c.SBIKE_STTS)[0], acc: arr(c.ACDNT_CNTRL_STTS)[0],
              dst: arr(c.LIVE_DST_MESSAGE)[0],
            };
          }
          return { code: p.code, area: p.area, data: compact(p, c), updated_at: new Date().toISOString() };
        } catch (e) {
          lastErr = `${p.code}: ${String((e as Error).message).split(key).join("***").slice(0, 120)}`;
          return null;
        }
      }));
      rows.push(...got.filter(Boolean));
      if (backoff) break;
    }
    if (rows.length) await sb.from("city_live").upsert(rows);
  } catch (e) {
    lastErr = String((e as Error).message).slice(0, 200);
  }
  const upd: Any = { refreshed_at: new Date().toISOString(), refreshing_at: null, last_error: lastErr, backoff_until: backoff };
  if (sample) upd.sample = sample;
  await sb.from("city_live_meta").update(upd).eq("id", 1);
}

async function setKey(req: Request) {
  const tok = req.headers.get("x-gh-oidc") || "";
  try {
    const { payload } = await jwtVerify(tok, JWKS, { issuer: "https://token.actions.githubusercontent.com", audience: AUD });
    if (payload.repository !== REPO) return json({ error: "repo" }, 403);
  } catch {
    return json({ error: "auth" }, 401);
  }
  const body = await req.json().catch(() => ({}));
  const key = typeof body.key === "string" ? body.key.trim() : "";
  if (!/^[A-Za-z0-9]{10,100}$/.test(key)) return json({ error: "key" }, 400);
  await sb.from("app_secret").upsert({ name: "seoul_key", value: key, updated_at: new Date().toISOString() });
  await sb.from("city_live_meta").update({ backoff_until: null, refreshed_at: null }).eq("id", 1);
  return json({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method === "POST") return setKey(req);

  const url = new URL(req.url);
  const { data: meta } = await sb.from("city_live_meta").select("refreshed_at,refreshing_at,backoff_until").eq("id", 1).single();
  const now = Date.now();
  const stale = !meta?.refreshed_at || now - Date.parse(meta.refreshed_at) > FRESH_MS;
  const blocked = meta?.backoff_until && Date.parse(meta.backoff_until) > now;
  if (stale && !blocked) {
    const cut = new Date(now - 3 * 60_000).toISOString();
    const { data: got } = await sb.from("city_live_meta")
      .update({ refreshing_at: new Date(now).toISOString() }).eq("id", 1)
      .or(`refreshing_at.is.null,refreshing_at.lt."${cut}"`).select("id");
    if (got?.length) {
      const job = refresh();
      const { count } = await sb.from("city_live").select("code", { count: "exact", head: true });
      if (!count) await job;
      // deno-lint-ignore no-explicit-any
      else (globalThis as any).EdgeRuntime?.waitUntil?.(job);
    }
  }

  const code = url.searchParams.get("code");
  if (code) {
    const { data } = await sb.from("city_live").select("data,updated_at").eq("code", code).maybeSingle();
    if (!data) return json({ error: "not found" }, 404);
    return json({ ...data.data, u: data.updated_at }, 200, { "cache-control": "public, max-age=60" });
  }
  const { data: rows } = await sb.from("city_live").select("data,updated_at");
  const items = (rows || []).map((r: Any) => ({
    code: r.data.code, name: r.data.name, area: r.data.area, lat: r.data.lat, lon: r.data.lon,
    cg: r.data.cg, pMin: r.data.pMin, pMax: r.data.pMax, road: r.data.road?.idx, acc: r.data.acc?.length || 0, u: r.updated_at,
  }));
  return json({ items, at: new Date().toISOString() }, 200, { "cache-control": "public, max-age=60" });
});
