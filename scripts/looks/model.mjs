// 디오라마 모형을 바탕 없이 그려 public/looks 그림과 src/data/models.json을 만듦 (화면 디자인 '모형'·'노선'·도장 모으기용)
// 준비: npm run build, `python3 -m http.server 8765 -d out`, NODE_PATH=$(npm root -g)
//   node scripts/looks/model.mjs <장소 id> '#1a7560' [turn]
// turn을 주면 24장 회전 그림(public/looks/t/<id>.avif, 6×4)도. 색은 옆 장소들과 안 겹치게 고를 것 (models.json 참고)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, "../..");
const [id, hue, turn] = process.argv.slice(2);
if (!id || !/^#[0-9a-f]{6}$/i.test(hue ?? "")) throw new Error("쓰는 법: node scripts/looks/model.mjs <장소 id> '#색' [turn]");
const tmp = mkdtempSync(join(tmpdir(), "looks-")), bundle = join(tmp, "m.js");
execFileSync("npx", ["esbuild", join(here, "model.ts"), "--bundle", `--tsconfig=${join(root, "tsconfig.json")}`, `--outfile=${bundle}`, "--format=iife", "--log-level=error", "--banner:js=var process={env:{}};"], { cwd: root, stdio: "inherit" });
const { chromium } = require("playwright");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage();
p.on("pageerror", (e) => console.log("오류", e.message.slice(0, 200)));
await p.route("**/__h.html", (r) => r.fulfill({ contentType: "text/html", body: '<meta charset=utf-8><body style="margin:0"><script src="/__m.js"></script>' }));
await p.route("**/__m.js", (r) => r.fulfill({ contentType: "text/javascript", body: readFileSync(bundle) }));
await p.goto((process.env.BASEU ?? "http://localhost:8765") + "/__h.html");
await p.waitForFunction(() => window.ready);
const yaw = turn ? Array.from({ length: 24 }, (_, i) => i * 15) : [0];
const r = await p.evaluate(([i, o]) => window.model(i, o), [id, { yaw, size: [800, 800], base: "#f4f1ea", k: 1.2, fov: 18, lift: 0.44, q: 0.86 }]);
await b.close();
if (!r) throw new Error("디오라마에 없는 장소: " + id);
r.out.forEach((u, i) => writeFileSync(join(tmp, `${String(i).padStart(2, "0")}.webp`), Buffer.from(u.split(",")[1], "base64")));
for (const d of ["m", "t"]) mkdirSync(join(root, "public/looks", d), { recursive: true });
execFileSync("python3", [join(here, "pack.py"), tmp, id, hue, root], { stdio: "inherit" });
