const API = "https://api.cloudflare.com/client/v4", NAME = "welcome";
const cf = async (p) => { const r = await fetch(API + p, { headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` }, signal: AbortSignal.timeout(20000) }); const j = await r.json(); if (!j.success) throw new Error(`Cloudflare ${r.status} ${j.errors?.[0]?.code ?? ""}`); return j.result; };
let id = process.env.CLOUDFLARE_ACCOUNT_ID;
if (!id) { const a = await cf("/accounts"); if (a.length !== 1) throw new Error("account"); id = a[0].id; }
const names = (await cf(`/accounts/${id}/workers/scripts`)).map((s) => s.id);
if (names.includes(NAME)) { console.log(`::error::'${NAME}' already exists`); process.exit(1); }
const sub = await cf(`/accounts/${id}/workers/subdomain`);
if (sub.subdomain !== "livetouristmap") { console.log("::error::unexpected subdomain"); process.exit(1); }
console.log("::notice::name is free");
