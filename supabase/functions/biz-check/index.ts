// 사업자등록번호 상태 확인 (국세청 사업자등록정보 상태조회, 공공데이터포털)
// 가게 주인 또는 관리자가 부름 → 결과를 merchants.biz_check 에 저장 (관리자 심사 때 참고)
// 비밀값 NTS_KEY(공공데이터포털 인증키)가 없으면 '확인 대기'로 남김.
import { createClient } from "jsr:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { merchant_id } = await req.json();
    // 부른 사람 확인
    const user = createClient(URL_, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
    const { data: me } = await user.auth.getUser();
    if (!me.user) return json({ error: "login" }, 401);
    const { data: m } = await admin.from("merchants").select("id, owner, biz_no").eq("id", merchant_id).maybeSingle();
    if (!m) return json({ error: "not found" }, 404);
    const { data: isAdm } = await admin.from("admins").select("user_id").eq("user_id", me.user.id).maybeSingle();
    if (m.owner !== me.user.id && !isAdm) return json({ error: "forbidden" }, 403);

    const key = Deno.env.get("NTS_KEY");
    let result: Record<string, unknown>;
    if (!key) {
      result = { state: "unchecked", note: "NTS_KEY 미설정 — 관리자가 직접 확인", at: new Date().toISOString() };
    } else {
      const r = await fetch(`https://api.odcloud.kr/api/nts-businessman/v1/status?serviceKey=${encodeURIComponent(key)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ b_no: [m.biz_no] }),
      });
      const d = await r.json().catch(() => ({}));
      const row = d?.data?.[0] ?? {};
      // b_stt_cd: 01 계속사업자, 02 휴업자, 03 폐업자. 미등록이면 tax_type에 안내 문구
      const state = row.b_stt_cd === "01" ? "active" : row.b_stt_cd === "02" ? "suspended" : row.b_stt_cd === "03" ? "closed" : "unknown";
      result = { state, b_stt: row.b_stt ?? null, tax_type: row.tax_type ?? null, end_dt: row.end_dt ?? null, at: new Date().toISOString() };
    }
    await admin.from("merchants").update({ biz_check: result }).eq("id", m.id);
    return json(result);
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
