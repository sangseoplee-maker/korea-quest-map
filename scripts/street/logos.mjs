// 걸어보기 간판에 거는 상표 그림 판 만들기 → public/street/logos.webp + src/data/brandLogos.json
//
//   node scripts/street/logos.mjs <원본 그림 폴더>
//
// - 원본(svg·png)은 저장소에 두지 않음. 아래 LIST의 src가 파일 이름, from이 가져온 곳(docs/brand-logos.md에 같이 적음).
// - 열쇠(첫 칸)는 signStyle.ts BRANDS 둘째 칸의 말과 똑같아야 함.
// - 빼야 할 상표가 생기면 이 목록에서 지우고 다시 돌리거나, 급하면 signStyle.ts의 LOGO_OFF에 적음.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { LIST } from "./logoList.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const dir = process.argv[2];
if (!dir) throw new Error("원본 그림 폴더를 적을 것");
const W = 1024, PAD = 4;
const items = LIST.map((l) => {
  const buf = readFileSync(join(dir, l.src)), ext = extname(l.src).slice(1).toLowerCase();
  return { ...l, url: `data:image/${ext === "svg" ? "svg+xml" : ext === "jpg" ? "jpeg" : ext};base64,${buf.toString("base64")}` };
});
const b = await chromium.launch();
const p = await b.newPage();
const out = await p.evaluate(async ([items, W, PAD]) => {
  const cut = [];
  for (const it of items) {
    const im = new Image();
    im.src = it.url;
    await im.decode();
    // 크게 그려 → (색 바꾸기) → 빈 둘레를 자르고 → 칸 크기로 줄임
    const big = (it.crop ? 2000 : 1200) / Math.max(im.naturalWidth || 100, im.naturalHeight || 100);
    let w = Math.round((im.naturalWidth || 100) * big), h = Math.round((im.naturalHeight || 100) * big);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d", { willReadFrequently: true });
    if (it.crop) x.drawImage(im, it.crop[0] * im.naturalWidth, it.crop[1] * im.naturalHeight, (it.crop[2] - it.crop[0]) * im.naturalWidth, (it.crop[3] - it.crop[1]) * im.naturalHeight, 0, 0, w = Math.round((it.crop[2] - it.crop[0]) * w), h = Math.round((it.crop[3] - it.crop[1]) * h));
    else x.drawImage(im, 0, 0, w, h);
    if (it.disc) { x.globalCompositeOperation = "destination-in"; x.beginPath(); x.arc(w / 2, h / 2, Math.min(w, h) * it.disc, 0, 7); x.fill(); x.globalCompositeOperation = "source-over"; }
    const D = x.getImageData(0, 0, w, h), d = D.data;
    if (it.auto) {
      // 네모 바탕이 있는 그림: 왼쪽 위 점의 색을 간판 바탕으로 삼고 그 색을 비움
      const q = (Math.round(h * 0.02) * w + Math.round(w * 0.02)) * 4;
      it.key = [d[q], d[q + 1], d[q + 2]].map((v) => v.toString(16).padStart(2, "0")).join("");
      it.bg ??= "#" + (Math.min(d[q], d[q + 1], d[q + 2]) > 246 ? "ffffff" : it.key);
    }
    if (it.key) {
      // 바탕색(흰색 등)을 비움: 가장자리와 이어진 것만이 아니라 모두
      const k = it.key.match(/\w\w/g).map((v) => parseInt(v, 16));
      for (let i = 0; i < d.length; i += 4) { const q = Math.max(Math.abs(d[i] - k[0]), Math.abs(d[i + 1] - k[1]), Math.abs(d[i + 2] - k[2])); d[i + 3] = Math.min(d[i + 3], Math.max(0, Math.min(255, (q - (it.auto ? 24 : 12)) * 5))); }
    }
    if (it.tint) { const k = it.tint.match(/\w\w/g).map((v) => parseInt(v, 16)); for (let i = 0; i < d.length; i += 4) { d[i] = k[0]; d[i + 1] = k[1]; d[i + 2] = k[2]; } }
    x.putImageData(D, 0, 0);
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) if (d[(y * w + i) * 4 + 3] > 24) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const a = x1 - x0 + 1, e = y1 - y0 + 1, [mw, mh] = it.k === "m" ? [112, 112] : [330, 96], s = Math.min(mw / a, mh / e), cw = Math.max(1, Math.round(a * s)), ch = Math.max(1, Math.round(e * s));
    // 반씩 줄여 가며 (한 번에 줄이면 가는 획이 끊김)
    let cur = document.createElement("canvas"); cur.width = a; cur.height = e; cur.getContext("2d").drawImage(c, -x0, -y0);
    while (cur.width > cw * 2) { const n = document.createElement("canvas"); n.width = Math.ceil(cur.width / 2); n.height = Math.max(1, Math.ceil(cur.height / 2)); const g = n.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(cur, 0, 0, n.width, n.height); cur = n; }
    cut.push({ it, cur, cw, ch });
  }
  cut.sort((p, q) => q.ch - p.ch || q.cw - p.cw);
  let X = PAD, Y = PAD, row = 0;
  for (const q of cut) { if (X + q.cw + PAD > W) { X = PAD; Y += row + PAD * 2; row = 0; } q.x = X; q.y = Y; X += q.cw + PAD * 2; row = Math.max(row, q.ch); }
  let H = 256; while (H < Y + row + PAD) H += 256;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"); g.imageSmoothingQuality = "high";
  const logos = {};
  for (const q of cut) { g.drawImage(q.cur, q.x, q.y, q.cw, q.ch); logos[q.it.id] = { r: [q.x, q.y, q.cw, q.ch], k: q.it.k ?? "w", ...(q.it.bg ? { bg: q.it.bg } : {}), ...(q.it.fg ? { fg: q.it.fg } : {}) }; }
  return { url: c.toDataURL("image/webp", 0.93), size: [W, H], logos };
}, [items, W, PAD]);
await b.close();
const img = Buffer.from(out.url.split(",")[1], "base64"), v = createHash("sha1").update(img).digest("hex").slice(0, 8);
writeFileSync("public/street/logos.webp", img);
const keys = LIST.map((l) => l.id);
writeFileSync("src/data/brandLogos.json", `{"size":${JSON.stringify(out.size)},"v":"${v}","logos":{\n${keys.map((k) => `${JSON.stringify(k)}:${JSON.stringify(out.logos[k])}`).join(",\n")}\n}}\n`);
console.log(keys.length, "개", out.size.join("×"), (img.length / 1024).toFixed(0) + "KB");
// 허가 받을 목록도 같이 고쳐 적음
const DOC = "docs/brand-logos.md", head = "## 허가를 받을 곳";
const doc = readFileSync(DOC, "utf8");
const was = new Map([...doc.matchAll(/^\| (.+?) \| .+? \| (.+?) \|$/gm)].map((m) => [m[1], m[2]])); // 적어 둔 허가 상태는 그대로
writeFileSync(DOC, `${doc.slice(0, doc.indexOf(head))}${head}\n\n| 간판 | 그림을 가져온 곳 | 허가 |\n| --- | --- | --- |\n${LIST.map((l) => `| ${l.id} | ${l.from} | ${was.get(l.id) ?? "아직"} |`).join("\n")}\n`);
