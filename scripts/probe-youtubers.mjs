// 임시 조사용: 유튜버 채널 영상 제목(+목록·RSS 설명 속 가게·주소 줄)을 Actions 주석으로만 남긴다(저장소에 저장 안 함).
const C = {
  tzuyang: "UCfpaSruWW3S4dibonKXENjA", jeongyuk: "UC1oXmhvYHVI2bApphh3IzuQ", hoesarang: "UCoLPofyAZuuq6v4EWrWRguw", ttogan: "UC4ZA57iJrf73bJlApKFeLRw", dudely: "UCmJEpV4hLzGWLU5rrdOHMhQ",
  heebab: "UCA6KBBX8cLwYZNepxlE_7SA", kimsawon: "UC-x55HF1-IilhxZOzwJm7JA", bimirya: "UCaKQ7_GT0k8u_sL0nE2tgkA",
};
const Q = { tzuyang: "쯔양", jeongyuk: "정육왕", hoesarang: "회사랑", ttogan: "또간집", dudely: "더들리", heebab: "히밥", kimsawon: "김사원세끼", bimirya: "비밀이야" };
const H = { "accept-language": "ko-KR,ko;q=0.9", cookie: "CONSENT=YES+1; SOCS=CAI", "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(u) { for (let i = 0; i < 2; i++) { try { const r = await fetch(u, { headers: H, signal: AbortSignal.timeout(15000) }); if (r.ok) return await r.text(); } catch {} await sleep(1000); } return ""; }
const esc = (s) => s.replace(/%/g, "%25").replace(/\r/g, "").replace(/\n/g, "%0A").replace(/::/g, ": :");
const txt = (o) => (o ? o.simpleText ?? o.content ?? (o.runs || []).map((r) => r.text).join("") : "");
function walk(o, out) {
  if (!o || typeof o !== "object") return;
  if (Array.isArray(o)) { for (const x of o) walk(x, out); return; }
  if (typeof o.videoId === "string" && o.title) out.set(o.videoId, { t: txt(o.title), d: txt(o.descriptionSnippet) });
  if (typeof o.contentId === "string" && o.metadata?.lockupMetadataViewModel) out.set(o.contentId, { t: txt(o.metadata.lockupMetadataViewModel.title), d: "" });
  for (const k in o) walk(o[k], out);
}
function initial(h) { const m = h.match(/var ytInitialData = (\{.*?\});<\/script>/s); try { return m ? JSON.parse(m[1]) : null; } catch { return null; } }
const KEEP = /(서울|부산|강원|속초|강릉|춘천|주소|📍|상호|가게|식당|위치|매장|구 |동 |로 \d|길 \d)/;
for (const key of process.argv.slice(2)) {
  const out = [];
  let ch = C[key];
  if (!ch) { const h = await get(`https://www.youtube.com/results?search_query=${encodeURIComponent(Q[key])}&sp=EgIQAg%253D%253D`); const d = initial(h); const m = JSON.stringify(d || {}).match(/"channelRenderer":\{"channelId":"(UC[\w-]{22})","title":\{"simpleText":"([^"]*)"/); if (m) { ch = m[1]; out.push(`search→ ${m[2]}`); } }
  const top = ch ? await get(`https://www.youtube.com/channel/${ch}`) : "";
  out.push(`channel ${ch} ${(top.match(/<meta property="og:title" content="([^"]*)"/) || [])[1] || "?"} handle ${(top.match(/"canonicalBaseUrl":"\/(@[^"]+)"/) || [])[1] || "?"}`);
  // oEmbed 시험
  const vids = new Map();
  if (ch) {
    for (const u of ["/videos", `/search?query=${encodeURIComponent("서울")}`, `/search?query=${encodeURIComponent("부산")}`, `/search?query=${encodeURIComponent("맛집")}`]) { walk(initial(await get(`https://www.youtube.com/channel/${ch}${u}`)), vids); await sleep(600); }
    const rss = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch}`);
    for (const e of rss.split("<entry>").slice(1)) {
      const id = (e.match(/<yt:videoId>([^<]+)/) || [])[1]; if (!id) continue;
      const d = ((e.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] || "").split("\n").map((x) => x.trim()).filter((x) => KEEP.test(x) && !/http|#|구독|문의|협찬/i.test(x)).slice(0, 4).join(" / ");
      vids.set(id, { t: (e.match(/<title>([^<]*)/) || [])[1] || "", d: "RSS: " + d });
    }
    const first = [...vids.keys()][0];
    if (first) { const o = await get(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${first}&format=json`); out.push(`oembed ${first}: ${o.slice(0, 200)}`); }
  }
  for (const [id, v] of [...vids].slice(0, 120)) out.push(`${id} | ${v.t.slice(0, 80)}${v.d ? " | " + v.d.slice(0, 140) : ""}`);
  console.log(`::notice title=${key}::${esc(out.join("\n"))}`);
}
