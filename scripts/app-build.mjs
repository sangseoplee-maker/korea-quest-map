// 앱(안드로이드·iOS)용 빌드: 하위 경로 없이 out/ 을 만들고, 데이터는 배포된 사이트에서 최신본을 받도록 설정
// 사용: npm run app:build  (그다음 npx cap sync — Capacitor CLI 는 Node 24 이상 필요)
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const origin = process.env.NEXT_PUBLIC_DATA_ORIGIN ?? JSON.parse(readFileSync(new URL("../src/data/site.json", import.meta.url), "utf8")).site;
const env = { ...process.env, NEXT_PUBLIC_BASE_PATH: "", NEXT_PUBLIC_DATA_ORIGIN: origin };
console.log(`앱 빌드: 데이터 출처 = ${origin || "(앱에 들어 있는 사본만)"}`);
const r = spawnSync("npx", ["next", "build"], { stdio: "inherit", env, shell: process.platform === "win32" });
if (r.status) process.exit(r.status);
process.exit(spawnSync("node", ["scripts/stamp.mjs", "out"], { stdio: "inherit" }).status ?? 1); // 권리 표시
