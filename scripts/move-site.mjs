#!/usr/bin/env node
/**
 * 본 주소가 바뀐 뒤 예전 주소(GitHub Pages)에 올릴 '이사' 화면을 만듦 (.github/workflows/deploy.yml).
 *
 * 본 주소는 src/data/site.json 한 곳. 다른 서버로 이사했으면(site.json은 github.io가 아닌데 GitHub Pages는 아직 github.io)
 * 화면마다 새 주소로 넘기는 작은 쪽만 올림. GitHub Pages에 우리 도메인을 직접 붙였으면(Settings › Pages › Custom domain)
 * 이사한 것이 아니라 그 주소에서 그대로 보여 주는 것이라 평소대로 올리고, 하위 경로만 없앰:
 * - 보던 화면과 ?area= 같은 뒷값을 그대로 이어 줌
 * - 이 기기에 저장된 기록(kqm-*: 도장·일정·아바타·쿠폰·설정)을 #뒤에 실어 새 주소의 /move/가 받게 함 (서버로 안 감). 로그인은 옮기지 않음
 * - 알림: 예전 주소에서 켠 구독은 여기 남은 sw.js가 계속 받음. 새 주소에서 알림을 바꾸면 lib/push.ts가 예전 구독을 지움
 *
 *   PAGES_URL=<GitHub Pages가 지금 쓰는 주소> node scripts/move-site.mjs --check   # moved·base (GITHUB_OUTPUT)
 *   node scripts/move-site.mjs <폴더> [새 주소]
 */
import { appendFileSync, readFileSync } from "node:fs";
import { copyFile, mkdir, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = process.argv[2];
const site = (process.argv[3] ?? JSON.parse(readFileSync(join(ROOT, "src/data/site.json"), "utf8")).site).replace(/\/$/, "");
const moved = new URL(site).hostname.endsWith("github.io") ? "" : "1";

if (arg === "--check") {
  const pages = process.env.PAGES_URL?.replace(/\/$/, "");
  // 넘겨주는 화면을 우리 도메인에 올리면 자기에게 끝없이 넘기므로, 어디에 올라가는지 모르면 멈춤
  if (!pages && moved) throw new Error("GitHub Pages가 지금 어느 주소를 쓰는지 몰라 멈춤 (PAGES_URL 없음)");
  const own = !!pages && !new URL(pages).hostname.endsWith("github.io"); // 우리 도메인을 GitHub Pages에 붙임
  const base = pages ? new URL(pages).pathname.replace(/\/$/, "") : new URL(site).pathname.replace(/\/$/, "");
  const go = own ? "" : moved;
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `moved=${go}\nbase=${base}\n`);
  console.log(go ? `본 주소가 ${site} → 넘겨주는 화면만 올림` : `${pages || site}에서 평소대로 (하위 경로 '${base}')`);
  if (own && new URL(pages).host !== new URL(site).host) console.log(`::warning::GitHub Pages 주소가 ${pages}인데 src/data/site.json은 ${site} — site.json을 새 주소로 바꿀 것`);
  process.exit(0);
}
if (!arg || !moved) throw new Error("쓰는 법: node scripts/move-site.mjs <폴더> [github.io가 아닌 새 주소]");

/** src/app의 화면 주소 (page.tsx가 있는 곳, [locale]은 네 말로 펼침) */
async function routes(dir, at = "") {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.name === "page.tsx") out.push(at);
    if (!e.isDirectory()) continue;
    for (const n of e.name === "[locale]" ? ["ko", "en", "zh", "ja"] : [e.name]) out.push(...(await routes(join(dir, e.name), `${at}${n}/`)));
  }
  return out;
}

/** 브라우저에서 도는 스크립트 (route = 이 쪽의 주소, 404 쪽은 null) */
function run(SITE, BASE, route) {
  const to = (route === null ? location.pathname.replace(BASE, "").replace(/^\//, "") : route) + location.search + location.hash;
  const pack = async () => {
    const all = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (/^kqm-/.test(k) && !/^kqm-(auth|offline|moved)/.test(k)) all[k] = localStorage.getItem(k);
    }
    const reg = await navigator.serviceWorker?.getRegistration(`${BASE}/`), sub = await reg?.pushManager?.getSubscription();
    if (sub) all["kqm-push-old"] = sub.endpoint;
    if (!Object.keys(all).length) return "";
    const code = async () => {
      const text = new Blob([JSON.stringify(all)]), z = typeof CompressionStream === "function";
      const b = new Uint8Array(await new Response(z ? text.stream().pipeThrough(new CompressionStream("deflate-raw")) : text).arrayBuffer());
      let s = "";
      for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
      return (z ? "z" : "p") + btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    };
    let s = await code();
    // 주소가 너무 길면 다시 만들 수 있는 것(내 모습 사진)과 덜 중요한 것부터 뺌
    for (const k of ["kqm-avatar-pic", "kqm-alerted", "kqm-recent-search", "kqm-proto-v2"]) if (s.length > 60000 && delete all[k]) s = await code();
    return s.length > 200000 ? "" : s;
  };
  const go = (data) => location.replace(data ? `${SITE}/move/?to=${encodeURIComponent(to)}#${data}` : `${SITE}/${to}`);
  Promise.race([pack().catch(() => ""), new Promise((r) => setTimeout(r, 2500, ""))]).then(go);
}

const BASE = "/korea-quest-map";
const page = (route) => `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="referrer" content="origin" />
<title>마이투어맵 · Live Tourist Map</title>
<link rel="canonical" href="${site}/${route ?? ""}" />
<link rel="manifest" href="${BASE}/manifest.webmanifest" />
<noscript><meta http-equiv="refresh" content="0; url=${site}/${route ?? ""}" /></noscript>
<style>body{margin:0;min-height:100dvh;display:grid;place-content:center;padding:24px;text-align:center;font:16px/1.7 system-ui,sans-serif;background:#bfe4f7;color:#14324a}a{color:#1d4fb0;font-weight:600}</style>
</head>
<body>
<p>주소가 바뀌었어요. 새 주소로 이동하고 있어요.<br />We have moved. Taking you to the new address.</p>
<p><a href="${site}/${route ?? ""}">${new URL(site).host}</a></p>
<script>(${run.toString()})(${JSON.stringify(site)}, ${JSON.stringify(BASE)}, ${JSON.stringify(route)});</script>
</body>
</html>
`;

const list = await routes(join(ROOT, "src/app"));
for (const r of list) {
  await mkdir(join(arg, r), { recursive: true });
  await writeFile(join(arg, r, "index.html"), page(r));
}
await writeFile(join(arg, "404.html"), page(null));
// 예전에 켠 알림과 홈 화면 아이콘이 계속 쓰는 파일
for (const f of ["sw.js", "icon-192.png", "icon-512.png", "badge-72.png", "apple-touch-icon.png", "manifest.webmanifest", "manifest.ko.webmanifest"]) await copyFile(join(ROOT, "public", f), join(arg, f));
console.log(`넘겨주는 화면 ${list.length}개 → ${site}`);
