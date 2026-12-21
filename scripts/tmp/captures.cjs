// 한 번만 쓰는 캡처 스크립트 (captures-once.yml)
const { chromium } = require("playwright");
const fs = require("fs");
const B = "http://localhost:8765";
(async () => {
  fs.mkdirSync("shots", { recursive: true });
  const br = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, locale: "ko-KR" });
  const log = [];
  const shot = async (p, name, full = false) => {
    try {
      await p.evaluate(() => window.dispatchEvent(new CustomEvent("kqm-pause", { detail: true })));
      await p.waitForTimeout(800);
      await p.screenshot({ path: `shots/${name}.png`, fullPage: full, timeout: 120000, animations: "disabled" });
      log.push(name);
    } catch (e) {
      log.push("FAIL " + name + ": " + String(e).slice(0, 150));
    } finally {
      await p.evaluate(() => window.dispatchEvent(new CustomEvent("kqm-pause", { detail: false }))).catch(() => {});
    }
  };
  await ctx.addInitScript(() => { try { localStorage.setItem("kqm-guide-v1", "1"); } catch {} });
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000);
  page.on("pageerror", (e) => log.push("pageerror: " + String(e).slice(0, 200)));
  // 1) 앱 화면: 아래 탭
  await page.goto(`${B}/ko/app/?area=gyeongbok`, { waitUntil: "load" });
  await page.waitForTimeout(15000);
  await shot(page, "01_앱_지도탭_아래탭3개");
  const tabs = await page.$$eval("nav button", (bs) => bs.map((b) => b.textContent.trim()));
  log.push("tabs: " + JSON.stringify(tabs));
  // 2) 장소 카드: 이곳 이야기·글쓰기 없고 주변 관광정보만
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("kqm-focus", { detail: { id: "gyeongbokgung", area: "gyeongbok", lat: 37.5788, lon: 126.977, name: "경복궁" } })));
  await page.waitForTimeout(5000);
  await shot(page, "02_장소카드_주변관광정보");
  const body = await page.textContent("body");
  log.push("card has 이곳 이야기: " + body.includes("이곳 이야기") + ", 주변 관광정보: " + body.includes("주변 관광정보"));
  // 3) 관광정보 탭: 쿠폰·스크랩 없음
  await page.getByRole("button", { name: /관광정보/ }).last().click();
  await page.waitForTimeout(4000);
  await shot(page, "03_관광정보탭");
  const info = await page.textContent("body");
  log.push("info has 쿠폰: " + info.includes("쇼핑 쿠폰") + ", 스크랩: " + info.includes("스크랩"));
  // 4) 내 정보 → 진짜 계정 패널
  await page.locator("nav button", { hasText: "내 정보" }).click();
  await page.waitForTimeout(4000);
  await shot(page, "04_내정보_계정패널");
  // 5) 약관 페이지
  for (const [u, n] of [["/privacy/", "05_개인정보처리방침"], ["/terms/", "06_이용약관"], ["/biz/", "07_가맹점_콘솔_로그인"], ["/admin/", "08_관리자_콘솔_로그인"]]) {
    const p = await ctx.newPage();
    await p.goto(B + u, { waitUntil: "load" });
    await p.waitForTimeout(3000);
    await shot(p, n);
    const sc = await p.evaluate(() => {
      const el = [...document.querySelectorAll("body *")].find((e) => { const cs = getComputedStyle(e); return (cs.overflowY === "auto" || cs.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 50; });
      if (!el) return "no scroll box";
      el.scrollTop = el.scrollHeight;
      return `scroll ${el.clientHeight}/${el.scrollHeight} top=${el.scrollTop}`;
    });
    log.push(n + " " + sc);
    await p.waitForTimeout(500);
    await shot(p, n + "_끝까지");
    await p.close();
  }
  fs.writeFileSync("shots/log.txt", log.join("\n"));
  console.log(log.join("\n"));
  await br.close();
})();
