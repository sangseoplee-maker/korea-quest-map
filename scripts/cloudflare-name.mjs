#!/usr/bin/env node
/**
 * 계정에 workers.dev 이름이 아직 없으면 정함 (.github/workflows/deploy-cloudflare.yml, 배포 바로 앞).
 * 이미 있으면 건드리지 않음. 안 되면 알림만 남기고 배포 도구가 이유를 말하게 둠.
 * 이름은 나중에 Cloudflare 화면에서 바꿀 수 있음: 주소 = live-tourist-map.<이름>.workers.dev
 */
const API = process.env.CLOUDFLARE_API_BASE_URL || "https://api.cloudflare.com/client/v4";
const NAMES = ["livetouristmap", "live-tourist-map", "livetouristmap-korea", "walkkorea3d"];

async function cf(path, init) {
  const r = await fetch(API + path, { ...init, headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(20000) });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok && j.success, result: j.result, code: j.errors?.[0]?.code ?? r.status };
}

async function main() {
  let id = process.env.CLOUDFLARE_ACCOUNT_ID;
  if (!id) {
    const a = await cf("/accounts");
    if (!a.ok || a.result.length !== 1) return `계정을 하나로 고르지 못함 (${a.ok ? `${a.result.length}개` : `오류 ${a.code}`})`;
    id = a.result[0].id;
  }
  const now = await cf(`/accounts/${id}/workers/subdomain`);
  if (now.ok && now.result?.subdomain) return `workers.dev 이름: ${now.result.subdomain}`;
  if (!now.ok && now.code !== 10007) return `workers.dev 이름을 읽지 못함 (오류 ${now.code})`;
  let last = 0;
  for (const subdomain of NAMES) {
    const put = await cf(`/accounts/${id}/workers/subdomain`, { method: "PUT", body: JSON.stringify({ subdomain }) });
    if (put.ok) return `workers.dev 이름을 새로 정함: ${put.result?.subdomain ?? subdomain}`;
    last = put.code;
    if (last !== 10031) break; // 10031 = 다른 사람이 쓰는 이름
  }
  return `workers.dev 이름을 정하지 못함 (오류 ${last})`;
}
console.log(`::notice::${await main().catch((e) => `workers.dev 이름 확인 실패 (${e.cause?.code ?? e.message})`)}`);
