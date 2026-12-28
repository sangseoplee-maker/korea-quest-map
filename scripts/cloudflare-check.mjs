#!/usr/bin/env node
/**
 * Cloudflare에 올린 뒤 새 주소가 제대로 열리는지 확인 (.github/workflows/deploy-cloudflare.yml).
 *   node scripts/cloudflare-check.mjs <주소 또는 wrangler 출력 파일(ndjson)>
 */
import { existsSync, readFileSync } from "node:fs";

const arg = process.argv[2];
const targets = existsSync(arg) ? readFileSync(arg, "utf8").trim().split("\n").map((l) => JSON.parse(l)).find((e) => e.type === "deploy")?.targets ?? [] : [arg];
const base = targets.map((t) => (/^https?:/.test(t) ? t : `https://${t}`)).find((t) => URL.canParse(t))?.replace(/\/$/, "");
if (!base) {
  console.log("::error::올린 주소를 찾지 못함 (wrangler 출력을 볼 것)");
  process.exit(1);
}
const day = "max-age=86400", ten = "max-age=600";
// [주소, 응답, 꼭 들어 있을 것, 저장 규칙]
const LIST = [
  ["/", 200, "Live Tourist Map"],
  ["/ko/app/", 200, "마이투어맵"],
  ["/en/app/?area=gyeongbok", 200, "Live Tourist Map"],
  ["/biz/", 200, ""],
  ["/move/", 200, "kqm-moved"],
  ["/speed/", 200, "속도 견주기"],
  ["/areas/gyeongbok.json", 200, "", ten],
  ["/restaurants.json", 200, "restaurants", ten],
  ["/models/lotte-tower.glb", 200, "glTF", day],
  ["/street/walk.pack", 200, "", day],
  ["/sw.js", 200, "notificationclick"],
  ["/no-such-page/", 404, ""],
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const one = async ([path, status, has, cache]) => {
  const r = await fetch(base + path, { signal: AbortSignal.timeout(30000) }), body = Buffer.from(await r.arrayBuffer());
  const cc = r.headers.get("cache-control") ?? "";
  const why = r.status !== status ? `응답 ${r.status}` : has && !body.includes(has) ? `'${has}' 없음` : cache && !cc.includes(cache) ? `저장 규칙 ${cc || "없음"}` : cache && r.headers.get("access-control-allow-origin") !== "*" ? "앱에서 읽기 허용 없음" : "";
  return { path, why, line: `${why ? "✗" : "✓"} ${path} ${r.status} ${(body.length / 1024).toFixed(0)}KB ${cc}${why ? ` — ${why}` : ""}` };
};
let last = [];
// 처음 올린 주소는 인증서가 준비되기까지 몇 분 걸릴 수 있음
for (let i = 0; i < 20; i++) {
  last = await Promise.all(LIST.map((x) => one(x).catch((e) => ({ path: x[0], why: "연결", line: `✗ ${x[0]} — ${e.cause?.code ?? e.message}` }))));
  if (last.every((x) => !x.why)) break;
  if (i < 19) await sleep(Number(process.env.CHECK_WAIT ?? 15000));
}
console.log(last.map((x) => x.line).join("\n"));
const bad = last.filter((x) => x.why);
console.log(bad.length ? `::error::${base} 에서 ${bad.length}곳이 안 됨: ${bad.map((x) => `${x.path} ${x.why}`).join(", ")}` : `::notice::새 주소 ${base} 확인 끝 (${last.length}곳) · 속도 견주기 ${base}/speed/`);
process.exit(bad.length ? 1 : 0);
