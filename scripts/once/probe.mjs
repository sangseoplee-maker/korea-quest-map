// 한 번만 쓰는 점검: 게시판 목록 페이지가 열리는지, 글 링크 모양이 어떤지 로그로만 출력 (저장하지 않음)
const UA = { "user-agent": "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)", "accept-language": "ko" };
const SITES = JSON.parse(process.env.PROBE_SITES || "[]");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const u of SITES) {
  try {
    const r = await fetch(u, { headers: UA, redirect: "follow" });
    const buf = Buffer.from(await r.arrayBuffer());
    const ct = r.headers.get("content-type") || "";
    const enc = /euc-kr/i.test(ct) || /charset=["']?euc-kr/i.test(buf.subarray(0, 2000).toString("latin1")) ? "euc-kr" : "utf-8";
    const t = new TextDecoder(enc).decode(buf);
    const a = [...t.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
      .map((m) => [m[1], m[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()])
      .filter(([, x]) => x.length >= 8);
    console.log(`\n=== ${u} → ${r.status} ${ct} ${enc} ${t.length}자, 링크 ${a.length}`);
    for (const [h, x] of a.slice(0, 45)) console.log(`  ${h.slice(0, 110)} | ${x.slice(0, 60)}`);
    const dates = t.match(/\d{2,4}[.\/-]\d{2}[.\/-]\d{2}|\d{2}:\d{2}(:\d{2})?/g) || [];
    console.log("  날짜 모양:", [...new Set(dates)].slice(0, 8).join(" "));
  } catch (e) {
    console.log(`\n=== ${u} → ERR ${e.message}`);
  }
  await sleep(2000);
}
