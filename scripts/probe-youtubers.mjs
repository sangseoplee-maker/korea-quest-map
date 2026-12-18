// 임시 조사용(저장소에 데이터 저장 안 함): 참고 채널들의 공개 RSS·채널 검색 결과에서 설명란 형식을 본다. 결과는 Actions 주석으로만.
const CH = {
  yummy: "UCQA89gPDjJ-1M1o9bwdGF-g", chureup: "UCqVjsRNWQM-ZBl27Pp8qI5g", hoontae: "UCkBoDzncl64EZ-Ggh4g5pCw", julseo: "UCIP3hSJruPL4dIi95lsuCZA",
  ddeok: "UCAoyR-sL6B0S93AMR-HVTvg", sung2: "UCl23-Cci_SMqyGXE1T_LYUg", matnyeo: "UCsOW9TPy2TKkqCchUHL04Fg", saengsaeng: "UCHlSeJxRIXZWMARC2oMwmcQ",
  ayumi: "UCljC_51FZKtUBh7vn3yF-Og", ikoreau: "UC1SlWAFBwvCSprh1W-NFHJA", joel: "UCp9OcaJXW6s0znQHtpDTNMQ", ewig: "UC_lPYQ5ddh506aZ9CcEUIig",
  kao: "UCqvy85cli7yRKCUIpm-pm6Q", tsg: "UCI_4xw1y0CV-1gVYK2PgW-A",
};
const H = { "accept-language": "ko-KR,ko;q=0.9", cookie: "CONSENT=YES+1; SOCS=CAI", "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => s.replace(/%/g, "%25").replace(/\r/g, "").replace(/\n/g, "%0A").replace(/::/g, ": :");
const note = (t, s) => console.log(`::notice title=${t}::${esc(s.slice(0, 3800))}`);
async function get(u) { try { const r = await fetch(u, { headers: H, signal: AbortSignal.timeout(20000) }); return { s: r.status, t: await r.text() }; } catch (e) { return { s: 0, t: "" }; } }
const dec = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const txt = (o) => (o ? o.simpleText ?? o.content ?? (o.runs || []).map((r) => r.text).join("") : "");
function walk(o, out) {
  if (!o || typeof o !== "object") return;
  if (Array.isArray(o)) return o.forEach((x) => walk(x, out));
  if (typeof o.videoId === "string" && o.title) out.set(o.videoId, { t: txt(o.title), d: txt(o.descriptionSnippet), p: txt(o.publishedTimeText) });
  for (const k in o) walk(o[k], out);
}
const initial = (h) => { const m = h.match(/var ytInitialData = (\{.*?\});<\/script>/s); try { return m ? JSON.parse(m[1]) : null; } catch { return null; } };
const keys = process.argv.slice(2);
for (const k of keys) {
  const ch = CH[k];
  const { s, t } = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch}`);
  const es = t.split("<entry>").slice(1);
  let out = `${s} ${dec(t.match(/<title>([^<]*)/)?.[1] ?? "")} entries=${es.length}\n`;
  for (const e of es.slice(0, 3)) {
    const d = dec(e.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1] ?? "");
    out += `● ${e.match(/<yt:videoId>([^<]+)/)?.[1]} ${e.match(/<published>([^<]+)/)?.[1]?.slice(0, 10)} ${dec(e.match(/<title>([^<]*)/)?.[1] ?? "")}\n${d.replace(/\n+/g, " ⏎ ").slice(0, 800)}\n`;
  }
  note(`rss ${k}`, out);
  const m = new Map();
  for (const q of ["주소", "서울", "부산"]) { walk(initial((await get(`https://www.youtube.com/channel/${ch}/search?query=${encodeURIComponent(q)}`)).t), m); await sleep(500); }
  let o2 = `search uniq=${m.size}\n`;
  for (const [id, v] of [...m].slice(0, 12)) o2 += `${id}|${v.p}|${v.t.slice(0, 60)}|${v.d.replace(/\s+/g, " ").slice(0, 160)}\n`;
  note(`search ${k}`, o2);
}
