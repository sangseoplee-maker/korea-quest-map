// 내 정보 "화면 디자인" 고르기의 작은 그림 → 지금 폴더에 th-<디자인>.png (270×378로 줄여 public/looks/ui/에). out을 8767에 띄운 뒤
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
(async () => { const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--ignore-certificate-errors"] });
  await Promise.all(["clean", "mix", "line", "sky", "basic"].map(async (look) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    await c.addInitScript((k) => { localStorage.setItem("kqm-look2", k); localStorage.setItem("kqm-intro-v2", "1"); }, look);
    // 하늘은 늘 낮 그림으로
    await c.addInitScript(() => { const D = Date, off = D.UTC(2026, 11, 27, 5, 30) - D.now(); window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + off); } static now() { return D.now() + off; } }; });
    const p = await c.newPage(); let n = 0; await p.route(/visitkorea/, (r) => r.fulfill({ path: "public/looks/sky/" + (n++ % 2 ? "w-1000.webp" : "w-1300.webp") }).catch(() => {})); await p.goto("http://localhost:8767/ko/app/"); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll("nav[class*=tabs] button")[2].click()); await p.waitForTimeout(5000);
    await p.screenshot({ path: `th-${look}.png`, clip: { x: 0, y: 0, width: 390, height: 546 } });
  })); await b.close(); })();
