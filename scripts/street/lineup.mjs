/** 살펴볼 때: 거리 행인을 씨앗마다 한 줄로 세워 찍음 (앱과 같은 모형·재질, 몇 초면 됨)
 *    OUT=<폴더> node scripts/street/lineup.mjs <이름> <종류,…> <칸×줄> <보기: body|face|side|back> [시작 씨앗] [가까움 0~2] [밤 0|1]
 *  ESBUILD=<esbuild 실행 파일>, FIND=1,20이면 그 소품을 쓴 사람만(1 야구 모자·2 비니·3 벙거지·11 둥근 안경·12 뿔테·13 선글라스·20 마스크), SEEDS=0.12,0.53 처럼 씨앗을 정할 수 있음. APART=1이면 앱처럼 서로 안 겹치게 고름 */
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { chromium } = createRequire(import.meta.url)("playwright");
const [, , tag, kinds, grid = "10x2", view = "body", from = "0", lod = "0", night = "0"] = process.argv;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lineup-")), src = path.join(tmp, "in.ts"), js = path.join(tmp, "out.js");
fs.writeFileSync(src, `
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { loadDioKit } from "@/components/map/street/assets";
import { crowdDepth, crowdMaterial, Pool } from "@/components/map/street/kitmat";
import { KINDS, styleOf } from "@/components/map/street/walkers";
import { apart, lookOf, sexOf } from "@/components/map/street/folks";
import { U } from "@/components/map/street/lit";
window.go = async (q) => {
  const a = await loadDioKit(false), [nx, ny] = q.grid, face = q.view !== "body", W = q.px * nx, H = Math.round(q.px * (face ? 1.1 : 2.3)) * ny;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(W, H, false);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 0.86;
  document.body.append(r.domElement);
  const s = new THREE.Scene(), g = new THREE.PMREMGenerator(r);
  s.background = new THREE.Color("#8d949c");
  s.environment = g.fromScene(new RoomEnvironment(), 0.04).texture;
  s.environmentIntensity = 0.62;
  const L = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); s.add(l, l.target); };
  L("#fff0df", 1.9, -2, 3, 4); L("#eaf0ff", 0.55, 4, 1.5, 2); L("#ffeedd", 1.5, 1, 3, -4);
  U.uNight.value = q.night;
  const cm = crowdMaterial(a), cd = crowdDepth(a.walk), pools = new Map(), dx = face ? 0.42 : 0.86, dy = face ? 0.462 : 1.978, seen = [];
  for (let i = 0; i < nx * ny; i++) {
    const kd = q.kinds[i % q.kinds.length], k = kd, x = (i % nx) * dx, y = -Math.floor(i / nx) * dy;
    let p = pools.get(k);
    if (!p) { p = new Pool(a.kit.get(k)[q.lod].geo, cm, nx * ny, { iA: 4, iG: 4, iT: 3, iB: 3, iH: 3 }, false, cd); pools.set(k, p); s.add(p.mesh); }
    let sd = q.seeds ? q.seeds[i % q.seeds.length] : (q.from + i * 0.61803398875) % 1;
    for (let k = 0; q.find && k < 999 && !q.find.some((w) => { const v = lookOf(sexOf(kd), sd, {}).iF[3]; return (v & 7) === w || ((v >> 3) & 7) + 10 === w || (w === 20 && v > 63); }); k++) sd = (sd + 0.61803398875) % 1;
    if (q.apart) { sd = apart(sexOf(k), sd, seen); seen.push({ sex: sexOf(k), seed: sd, d: 3 }); }
    const [w, id] = styleOf(KINDS.indexOf(k), sd);
    p.add(x, y, 0, { face: -0.18, side: 1.45, back: 3.0, body: -0.25 }[q.view], 1, { iA: [0, 0, sd, 1], iG: [q.pose ? -1 : w, id, 0, 0], iT: [0.3, 0.3, 0.3], iB: [0.2, 0.2, 0.2], iH: [0, 0, 0] });
  }
  for (const p of pools.values()) p.flush();
  const c = new THREE.OrthographicCamera(-dx / 2, dx * (nx - 0.5), face ? 1.83 : 1.92, (face ? 1.83 : 1.92) - dy * ny, 0.1, 20);
  c.position.set(0, 0, 8);
  U.uEye.value.set(dx * nx / 2, 1.6, 8);
  r.render(s, c);
  return r.info.render.triangles;
};
`);
const cfg = path.join(tmp, "tsconfig.json");
fs.writeFileSync(cfg, JSON.stringify({ compilerOptions: { baseUrl: ROOT, paths: { "@/*": [path.join(ROOT, "src/*")] } } }));
execFileSync(process.env.ESBUILD ?? path.join(ROOT, "node_modules/.bin/esbuild"), [src, "--bundle", `--tsconfig=${cfg}`, `--outfile=${js}`, "--format=iife", '--define:process.env.NEXT_PUBLIC_BASE_PATH=""', '--define:process.env.NEXT_PUBLIC_BUILD_ID="1"', "--log-level=error"], { env: { ...process.env, NODE_PATH: path.join(ROOT, "node_modules") } });
const srv = http.createServer((q, a) => {
  const u = decodeURIComponent(q.url.split("?")[0]), f = u === "/" ? null : u === "/out.js" ? js : path.join(ROOT, "public", path.normalize(u));
  if (!f) return a.writeHead(200, { "content-type": "text/html" }).end("<style>body{margin:0}</style><body><script src=/out.js></script>");
  fs.readFile(f, (e, b) => (e ? a.writeHead(404).end() : a.writeHead(200, { "content-type": f.endsWith(".js") ? "text/javascript" : "application/octet-stream" }).end(b)));
}).listen(0);
await new Promise((r) => srv.once("listening", r));
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage();
p.on("pageerror", (e) => console.log("오류", e.message));
p.on("console", (m) => /error|warn/.test(m.type()) && !/404|GPU stall/.test(m.text()) && console.log(m.text().slice(0, 1500)));
await p.goto(`http://localhost:${srv.address().port}/`);
const g = grid.split("x").map(Number), px = +(process.env.PX ?? Math.floor(1900 / g[0]));
console.log(tag, "삼각형", await p.evaluate((q) => window.go(q), { kinds: kinds.split(","), grid: g, view, from: +from, lod: +lod, night: +night, px, seeds: process.env.SEEDS?.split(",").map(Number), apart: !!process.env.APART, find: process.env.FIND?.split(",").map(Number) }));
const u = await p.evaluate(() => document.querySelector("canvas").toDataURL("image/jpeg", 0.92));
fs.writeFileSync(path.join(process.env.OUT ?? ".", `${tag}.jpg`), Buffer.from(u.split(",")[1], "base64"));
await b.close();
srv.close();
fs.rmSync(tmp, { recursive: true });
