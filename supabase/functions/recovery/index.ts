// 복구 이메일과 비밀번호 찾기
// - 로그인한 사람: status(내 복구 이메일) / set(등록·변경 → 인증 코드 메일) / verify(코드 확인) / remove
// - 로그인 못 한 사람: forgot(아이디 → 인증된 복구 이메일로 6자리 코드) / reset(코드 + 새 비밀번호)
// 메일은 Brevo(BREVO_API_KEY) 또는 Resend(RESEND_API_KEY)로 보냄. 보내는 주소는 MAIL_FROM. 없으면 'mail_off'.
// 코드는 해시로만 저장, 15분 유효, 5번 틀리면 무효. 아이디가 있는지 없는지 드러내지 않음.
import { createClient } from "jsr:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const ID_DOMAIN = "id.seoulquest.app";

type L = "ko" | "en" | "zh" | "ja";
const MAIL: Record<L, { verify: string; reset: string; body: (code: string, reset: boolean) => string }> = {
  ko: { verify: "[마이투어맵] 복구 이메일 인증 코드", reset: "[마이투어맵] 비밀번호 재설정 코드", body: (c, r) => `${r ? "비밀번호를 다시 정하려면" : "복구 이메일을 인증하려면"} 아래 코드를 15분 안에 입력해 주세요.<br><br><b style="font-size:28px;letter-spacing:6px">${c}</b><br><br>직접 요청하지 않았다면 이 메일은 무시하셔도 됩니다.` },
  en: { verify: "[Live Tourist Map] Verify your recovery email", reset: "[Live Tourist Map] Password reset code", body: (c, r) => `Enter this code within 15 minutes to ${r ? "reset your password" : "verify your recovery email"}.<br><br><b style="font-size:28px;letter-spacing:6px">${c}</b><br><br>If you didn't ask for this, you can ignore this email.` },
  zh: { verify: "[Live Tourist Map] 恢复邮箱验证码", reset: "[Live Tourist Map] 重置密码验证码", body: (c, r) => `请在15分钟内输入以下验证码以${r ? "重置密码" : "验证恢复邮箱"}。<br><br><b style="font-size:28px;letter-spacing:6px">${c}</b><br><br>如果不是你本人操作，请忽略此邮件。` },
  ja: { verify: "[Live Tourist Map] 復旧用メールの認証コード", reset: "[Live Tourist Map] パスワード再設定コード", body: (c, r) => `${r ? "パスワードを再設定するには" : "復旧用メールを認証するには"}、15分以内に次のコードを入力してください。<br><br><b style="font-size:28px;letter-spacing:6px">${c}</b><br><br>心当たりがない場合は、このメールを無視してください。` },
};

function mailReady() {
  return !!Deno.env.get("MAIL_FROM") && !!(Deno.env.get("BREVO_API_KEY") || Deno.env.get("RESEND_API_KEY"));
}

async function sendMail(to: string, subject: string, html: string) {
  const from = Deno.env.get("MAIL_FROM")!;
  const name = Deno.env.get("MAIL_FROM_NAME") ?? "Live Tourist Map";
  const brevo = Deno.env.get("BREVO_API_KEY");
  if (brevo) {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": brevo, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ sender: { email: from, name }, to: [{ email: to }], subject, htmlContent: html }),
    });
    return r.ok;
  }
  const resend = Deno.env.get("RESEND_API_KEY");
  if (resend) {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resend}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: `${name} <${from}>`, to: [to], subject, html }),
    });
    return r.ok;
  }
  return false;
}

async function sha(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const newCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
const mask = (e: string) => {
  const [u, d] = e.split("@");
  return `${u.slice(0, 2)}${"*".repeat(Math.max(1, u.length - 2))}@${d}`;
};

async function issue(uid: string, email: string, purpose: "verify" | "reset", lang: L) {
  const code = newCode();
  await admin.from("account_recovery").update({
    code_hash: await sha(`${uid}:${code}`),
    code_purpose: purpose,
    code_expires: new Date(Date.now() + 15 * 60e3).toISOString(),
    code_tries: 0,
    last_sent_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }).eq("user_id", uid);
  const m = MAIL[lang] ?? MAIL.en;
  return sendMail(email, purpose === "reset" ? m.reset : m.verify, `<div style="font-family:sans-serif;font-size:15px;line-height:1.6">${m.body(code, purpose === "reset")}</div>`);
}

async function checkCode(uid: string, code: string, purpose: "verify" | "reset") {
  const { data: r } = await admin.from("account_recovery").select("*").eq("user_id", uid).maybeSingle();
  if (!r || r.code_purpose !== purpose || !r.code_hash || !r.code_expires) return "code_wrong";
  if (new Date(r.code_expires).getTime() < Date.now()) return "code_expired";
  if (r.code_tries >= 5) return "code_locked";
  if ((await sha(`${uid}:${code}`)) !== r.code_hash) {
    await admin.from("account_recovery").update({ code_tries: r.code_tries + 1 }).eq("user_id", uid);
    return "code_wrong";
  }
  return null;
}

async function limited(ip: string, kind: string, max: number) {
  const since = new Date(Date.now() - 3600e3).toISOString();
  const { count } = await admin.from("recovery_attempts").select("id", { count: "exact", head: true }).eq("ip", ip).eq("kind", kind).gte("at", since);
  if ((count ?? 0) >= max) return true;
  await admin.from("recovery_attempts").insert({ ip, kind });
  return false;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const b = await req.json().catch(() => ({}));
    const action = String(b.action ?? "");
    const lang: L = ["ko", "en", "zh", "ja"].includes(b.lang) ? b.lang : "en";
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";

    // ── 로그인 없이: 비밀번호 찾기
    if (action === "forgot" || action === "reset") {
      const u = String(b.username ?? "").trim().toLowerCase();
      if (!/^[a-z0-9_]{4,20}$/.test(u)) return json({ error: "id_format" }, 400);
      if (action === "forgot" && !mailReady()) return json({ error: "mail_off" }, 503);
      if (await limited(ip, action, action === "forgot" ? 5 : 15)) return json({ error: "slowdown" }, 429);
      const { data: p } = await admin.from("profiles").select("id").ilike("username", u).maybeSingle();
      const { data: r } = p ? await admin.from("account_recovery").select("*").eq("user_id", p.id).maybeSingle() : { data: null };
      if (action === "forgot") {
        // 아이디가 없거나 인증된 이메일이 없어도 같은 답 (있는지 드러내지 않음)
        if (p && r?.email && r.verified_at) {
          const recent = r.last_sent_at && Date.now() - new Date(r.last_sent_at).getTime() < 60e3;
          if (!recent) await issue(p.id, r.email, "reset", lang);
          return json({ ok: true, to: mask(r.email) });
        }
        return json({ ok: true });
      }
      const pw = String(b.password ?? "");
      if (pw.length < 8 || pw.length > 72) return json({ error: "pw_length" }, 400);
      if (pw.toLowerCase().includes(u)) return json({ error: "pw_weak" }, 400);
      if (!p || !r?.verified_at) return json({ error: "code_wrong" }, 400);
      const bad = await checkCode(p.id, String(b.code ?? "").trim(), "reset");
      if (bad) return json({ error: bad }, 400);
      const { error } = await admin.auth.admin.updateUserById(p.id, { password: pw });
      if (error) return json({ error: /password/i.test(error.message) ? "pw_weak" : "server" }, 400);
      await admin.from("account_recovery").update({ code_hash: null, code_purpose: null, code_expires: null, code_tries: 0 }).eq("user_id", p.id);
      return json({ ok: true, email: `${u}@${ID_DOMAIN}` });
    }

    // ── 로그인한 사람
    const user = createClient(URL_, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
    const { data: me } = await user.auth.getUser();
    if (!me.user) return json({ error: "login" }, 401);
    const uid = me.user.id;
    const { data: r } = await admin.from("account_recovery").select("*").eq("user_id", uid).maybeSingle();

    if (action === "status") {
      return json({ email: r?.email ? mask(r.email) : null, verified: !!r?.verified_at, pending: r?.code_purpose === "verify", mail: mailReady() });
    }
    if (action === "set") {
      const email = String(b.email ?? "").trim().toLowerCase();
      if (!EMAIL_RE.test(email) || email.length > 254 || email.endsWith(`@${ID_DOMAIN}`)) return json({ error: "email_format" }, 400);
      if (await limited(ip, "set", 10)) return json({ error: "slowdown" }, 429);
      await admin.from("account_recovery").upsert({ user_id: uid, email, verified_at: null, code_hash: null, code_purpose: null, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
      if (!mailReady()) return json({ ok: true, sent: false, error: "mail_off" });
      const sent = await issue(uid, email, "verify", lang);
      return json({ ok: true, sent });
    }
    if (action === "resend") {
      if (!r?.email || r.verified_at) return json({ error: "nothing" }, 400);
      if (!mailReady()) return json({ error: "mail_off" }, 503);
      if (r.last_sent_at && Date.now() - new Date(r.last_sent_at).getTime() < 60e3) return json({ error: "slowdown" }, 429);
      return json({ ok: true, sent: await issue(uid, r.email, "verify", lang) });
    }
    if (action === "verify") {
      const bad = await checkCode(uid, String(b.code ?? "").trim(), "verify");
      if (bad) return json({ error: bad }, 400);
      await admin.from("account_recovery").update({ verified_at: new Date().toISOString(), code_hash: null, code_purpose: null, code_expires: null, code_tries: 0 }).eq("user_id", uid);
      return json({ ok: true });
    }
    if (action === "remove") {
      await admin.from("account_recovery").update({ email: null, verified_at: null, code_hash: null, code_purpose: null }).eq("user_id", uid);
      return json({ ok: true });
    }
    return json({ error: "action" }, 400);
  } catch (e) {
    return json({ error: "server", detail: String(e).slice(0, 120) }, 500);
  }
});
