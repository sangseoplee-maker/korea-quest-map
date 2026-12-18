// 아이디·비밀번호 가입 (이메일 인증 없음)
// Supabase 로그인은 이메일 칸이 꼭 필요해서, 아이디로 메일이 가지 않는 내부 주소(아이디@id.seoulquest.app)를 만들고
// 서버에서 '인증 완료' 상태로 계정을 만든다. 같은 IP는 1시간에 5번까지.
// { check: "아이디" } → 쓸 수 있는지 / { username, password, nickname, resident, country, interests, prefs, account_type } → 가입
// account_type: "merchant"는 사장님 페이지(/biz)에서 가입할 때만 보냄. 그 밖에는 모두 일반 회원("user")
import { createClient } from "jsr:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

const ID_DOMAIN = "id.seoulquest.app";
const ID_RE = /^[a-z0-9_]{4,20}$/;
const RESERVED = new Set(["admin", "administrator", "root", "system", "support", "seoulquest", "official", "manager", "staff", "help", "null", "undefined", "test"]);
const CATS = new Set(["culture", "nature", "food", "fun", "shop", "show", "outdoor", "view", "service"]);
const pickOne = (v: unknown, ok: string[]) => (typeof v === "string" && ok.includes(v) ? v : undefined);

async function taken(u: string) {
  const { data } = await admin.from("profiles").select("id").ilike("username", u).maybeSingle();
  return !!data;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    const u = String(body.username ?? "").trim().toLowerCase();
    if (!ID_RE.test(u)) return json({ error: "id_format" }, 400);
    if (RESERVED.has(u)) return json({ error: "id_taken" }, 409);
    if (body.check) return json({ available: !(await taken(u)) });

    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
    const since = new Date(Date.now() - 3600e3).toISOString();
    const { count } = await admin.from("signup_attempts").select("id", { count: "exact", head: true }).eq("ip", ip).gte("at", since);
    if ((count ?? 0) >= 5) return json({ error: "slowdown" }, 429);
    await admin.from("signup_attempts").insert({ ip });

    const pw = String(body.password ?? "");
    if (pw.length < 8 || pw.length > 72) return json({ error: "pw_length" }, 400);
    if (pw.toLowerCase().includes(u)) return json({ error: "pw_weak" }, 400);
    if (await taken(u)) return json({ error: "id_taken" }, 409);

    const nickname = String(body.nickname ?? "").trim().slice(0, 20) || u;
    const account_type = body.account_type === "merchant" ? "merchant" : "user";
    const resident = pickOne(body.resident, ["local", "visitor"]) ?? null;
    const country = typeof body.country === "string" && /^[A-Z]{2}$/.test(body.country) ? body.country : "";
    const interests = Array.isArray(body.interests) ? body.interests.filter((c: unknown) => typeof c === "string" && CATS.has(c)).slice(0, 9) : [];
    const p = body.prefs ?? {};
    const prefs = Object.fromEntries(
      Object.entries({
        style: pickOne(p.style, ["relaxed", "packed"]),
        with: pickOne(p.with, ["solo", "friends", "couple", "family"]),
        stay: pickOne(p.stay, ["1-2", "3-4", "5+"]),
        likes: Array.isArray(p.likes) ? p.likes.filter((x: unknown) => typeof x === "string" && /^[a-z_]{2,16}$/.test(x)).slice(0, 12) : undefined,
        location: typeof p.location === "boolean" ? p.location : undefined,
        share: typeof p.share === "boolean" ? p.share : undefined,
      }).filter(([, v]) => v !== undefined),
    );

    const { data, error } = await admin.auth.admin.createUser({
      email: `${u}@${ID_DOMAIN}`,
      password: pw,
      email_confirm: true,
      user_metadata: { username: u, account_type },
    });
    if (error || !data.user) {
      const m = String(error?.message ?? "");
      if (/already|exists|registered/i.test(m)) return json({ error: "id_taken" }, 409);
      if (/password/i.test(m)) return json({ error: "pw_weak" }, 400);
      return json({ error: "server", detail: m.slice(0, 120) }, 500);
    }
    // 프로필은 auth.users 트리거가 만들어 둠 → 채우기 (없으면 만듦)
    await admin.from("profiles").upsert({ id: data.user.id, username: u, nickname, resident, country, interests, prefs, account_type }, { onConflict: "id" });
    await admin.from("signup_attempts").update({ ok: true }).eq("ip", ip).gte("at", since);
    return json({ ok: true, email: `${u}@${ID_DOMAIN}` });
  } catch (e) {
    return json({ error: "server", detail: String(e).slice(0, 120) }, 500);
  }
});
