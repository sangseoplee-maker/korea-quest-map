/** 얼굴 목록에 쓰는 작은 사진 찍기 → public/street/me/p-<얼굴>.webp
 *    node scripts/street/portraits.mjs [px] [얼굴 id …]   (esbuild·playwright 필요: ESBUILD=<esbuild 실행 파일>)
 *  BODY=1 이면 내 정보 맨 위의 온몸 사진(바탕 투명) → b-<얼굴>.webp: 흰 바탕·검은 바탕으로 두 번 찍어 그 차이로 옅기를 셈
 *  앱의 미리보기(src/components/map/street/portrait.ts)와 같은 조명으로 그 얼굴의 기본 머리·옷을 입혀 찍음 */
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ".."), ME = path.join(ROOT, "public/street/me");
const { chromium } = createRequire(import.meta.url)("playwright");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "portrait-"));
const src = path.join(tmp, "in.ts"), js = path.join(tmp, "out.js");
fs.writeFileSync(src, `
import { Portrait } from "@/components/map/street/portrait";
import { DEFAULT_LOOK, FACES } from "@/lib/avatar";
import { Color } from "three";
const c = document.createElement("canvas"), p = new Portrait(c);
p.size(400, 400, 1);
window.ids = FACES.map((f) => f.id);
window.shoot = async (id, px, yaw, wear) => {
  const f = FACES.find((x) => x.id === id), [outfit, outfitColor] = wear ? [wear, f.wear[1]] : f.wear;
  await p.wear({ ...DEFAULT_LOOK, ...f, face: id, outfit, outfitColor, acc: "none", ...window.LOOK });
  if (window.HIDE) (p as any).human.group.children.forEach((m: any) => window.HIDE.split(",").includes(m.name) && (m.visible = false)); // 살펴볼 때: 숨길 조각 이름
  if (!window.BODY) return p.shoot(px, yaw, "image/png", 1, window.CAM);
  const q = p as any, old = q.scene.background, draw = q.draw.bind(q);
  let white = "", n = 0;
  q.floor.visible = false;
  q.draw = (...v: any[]) => {
    if (n++) return draw(...v);
    q.scene.background = new Color(1, 1, 1);
    draw(...v);
    white = q.r.domElement.toDataURL("image/png");
    q.scene.background = new Color(0, 0, 0);
    draw(...v);
  };
  const black = p.shoot(px, yaw, "image/png", 1, window.CAM);
  q.draw = draw;
  q.scene.background = old;
  return black + "|" + white;
};
`);
const cfg = path.join(tmp, "tsconfig.json");
fs.writeFileSync(cfg, JSON.stringify({ compilerOptions: { baseUrl: ROOT, paths: { "@/*": [path.join(ROOT, "src/*")] } } }));
execFileSync(process.env.ESBUILD ?? path.join(ROOT, "node_modules/.bin/esbuild"), [src, "--bundle", `--tsconfig=${cfg}`, `--outfile=${js}`, "--format=iife", '--define:process.env.NEXT_PUBLIC_BASE_PATH=""', '--define:process.env.NEXT_PUBLIC_BUILD_ID="1"', "--log-level=error"], { env: { ...process.env, NODE_PATH: path.join(ROOT, "node_modules") } });
const srv = http.createServer((q, a) => {
  const u = decodeURIComponent(q.url.split("?")[0]), f = u === "/" ? null : u === "/out.js" ? js : path.join(ROOT, "public", path.normalize(u));
  if (!f) return a.writeHead(200, { "content-type": "text/html" }).end("<body><script src=/out.js></script>");
  fs.readFile(f, (e, b) => (e ? a.writeHead(404).end() : a.writeHead(200, { "content-type": f.endsWith(".js") ? "text/javascript" : "application/octet-stream" }).end(b)));
}).listen(0);
await new Promise((r) => srv.once("listening", r));
const BODY = !!process.env.BODY, CUT = `
import sys, numpy as np
from PIL import Image
a, b = [np.asarray(Image.open(f).convert("RGB")).astype(float) / 255 for f in sys.argv[1:3]]
al = np.clip(1 - ((b - a) / np.maximum(b[4, 4] - a[4, 4], 1e-3)).mean(2), 0, 1)
al[al < 0.02] = 0
m = Image.fromarray((np.dstack([np.clip(a / np.maximum(al, 1e-3)[..., None], 0, 1) * (al > 0)[..., None], al]) * 255 + 0.5).astype("uint8"), "RGBA")
m = m.crop(m.getchannel("A").getbbox())
m.thumbnail((900, 900), Image.LANCZOS)
m.save(sys.argv[3], quality=86, method=6)`;
if (BODY) process.env.CAM ??= "5.2,1.15,0.9,21";
const px = +(process.argv[2] ?? (BODY ? 550 : 240)), want = process.argv.slice(3), OUT = process.env.OUT ?? ME;
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = async (n, k) => {
  const p = await b.newPage();
  p.on("pageerror", (e) => console.log(e.message));
  p.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && console.log(m.text().slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/`);
  if (process.env.CAM) await p.evaluate((v) => (window.CAM = v), process.env.CAM.split(",").map(Number)); // 거리, 눈높이, 보는 높이, 화각
  if (BODY) await p.evaluate(() => (window.BODY = true));
  if (process.env.HIDE) await p.evaluate((v) => (window.HIDE = v), process.env.HIDE);
  if (process.env.LOOK) await p.evaluate((v) => (window.LOOK = JSON.parse(v)), process.env.LOOK); // 살펴볼 때: 모자·머리 등 {"hat":"cap"}
  const ids = (await p.evaluate(() => window.ids)).filter((i) => !want.length || want.includes(i));
  // 살펴볼 때 WEAR=suit,tee: 옷마다 따로 p-<얼굴>-<옷>.webp
  const jobs = ids.flatMap((id) => (process.env.WEAR ? process.env.WEAR.split(",") : [""]).map((o) => [id, o]));
  for (const [i, [id, o]] of jobs.entries()) {
    if (i % k !== n) continue;
    const u = await p.evaluate(([id, px, yaw, o]) => window.shoot(id, px, yaw ?? (id[1] === "m" ? 0.34 : -0.3), o), [id, px * 2, process.env.YAW ? +process.env.YAW : null, o]);
    if (BODY) {
      const two = u.split("|").map((x, j) => {
        const f = path.join(tmp, `${id}-${j}.png`);
        fs.writeFileSync(f, Buffer.from(x.split(",")[1], "base64"));
        return f;
      });
      execFileSync("python3", ["-c", CUT, ...two, path.join(OUT, `b-${id}.webp`)]);
      continue;
    }
    const f = path.join(tmp, `${id}.png`);
    fs.writeFileSync(f, Buffer.from(u.split(",")[1], "base64"));
    execFileSync("python3", ["-c", "import sys;from PIL import Image;Image.open(sys.argv[1]).convert('RGB').resize((int(sys.argv[3]),)*2,Image.LANCZOS).save(sys.argv[2],quality=84,method=6)", f, path.join(OUT, `p-${id}${o && "-" + o}.webp`), String(px)]);
  }
  await p.close();
};
await Promise.all([0, 1, 2].map((n) => page(n, 3)));
await b.close();
srv.close();
fs.rmSync(tmp, { recursive: true });
