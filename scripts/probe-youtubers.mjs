// 임시 조사용: 유튜버 채널 영상의 제목과 설명 속 가게·주소 줄을 Actions 주석으로만 남긴다(저장소에 저장 안 함).
const C = {
  tzuyang: { q: "쯔양", handle: "tzuyang6145", seed: ["UISTkxlXibw", "J-8YlExkAnI", "P57SSkR7Gro"] },
  jeongyuk: { q: "정육왕", seed: ["8B8boXS8_iU", "6wlP7sAj_rc", "Hyb0CJRbUEE", "q9YXPx8y5nQ", "pTKvobB_vjU"] },
  hoesarang: { q: "회사랑", seed: [] },
  ttogan: { q: "또간집", seed: ["mp6spPgo3Vc", "uXq3hmDhpps", "yCQxgkJXI5E", "vbBYnmELwqk", "fvD36nHVbhs", "he0KEFFhvvA"] },
  dudely: { q: "더들리", id: "UCmJEpV4hLzGWLU5rrdOHMhQ", seed: ["RtLq2MZbJH4", "RPiK4slrw28", "NgZudDFbxPQ", "x6IxViGcFjM", "CBdh_7UDcxI"] },
  heebab: { q: "히밥", id: "UCA6KBBX8cLwYZNepxlE_7SA", seed: ["XNI-f2DcbKU", "1IMJ1eGQa2w", "st93fKBxfEc", "Zc3sYVe9WXE", "K72dmmtRJPs"] },
  kimsawon: { q: "김사원세끼", seed: ["t6YcnTb8Rhk", "VJ2a3jzg5Xs", "lEGlTJ48MqY", "fu_GUWMdZQU", "56180gMWiyo", "5xhedN7br2U", "rGpeLKJdcKU", "kKF1g0UDwSo", "gF_R86nGCMg"] },
  bimirya: { q: "비밀이야", path: "bimirya", seed: ["srdS3Ty1L54", "qXxRjlsUUTg", "9gwbNOTVTao", "GzcOIB_sTCg", "70uYpPqor4g", "TVThlkbwn2c"] },
};
const H = { "accept-language": "ko-KR,ko;q=0.9", cookie: "CONSENT=YES+1; SOCS=CAI", "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(u) { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { headers: H, signal: AbortSignal.timeout(15000) }); if (r.ok) return await r.text(); } catch {} await sleep(1500); } return ""; }
const esc = (s) => s.replace(/%/g, "%25").replace(/\r/g, "").replace(/\n/g, "%0A").replace(/::/g, ": :");
const ids = (h) => [...new Set([...h.matchAll(/"videoId":"([\w-]{11})"/g)].map((m) => m[1]))];
async function channelOf(c) {
  if (c.id) return c.id;
  const pages = [c.handle && `https://www.youtube.com/@${c.handle}`, c.path && `https://www.youtube.com/${c.path}`, `https://www.youtube.com/results?search_query=${encodeURIComponent(c.q)}&sp=EgIQAg%253D%253D`].filter(Boolean);
  for (const u of pages) { const h = await get(u); const m = h.match(/"(?:externalId|channelId|browseId)":"(UC[\w-]{22})"/); if (m) return m[1]; }
  return "";
}
const KEEP = /(서울|부산|강원|속초|강릉|춘천|주소|📍|상호|가게|식당|위치|매장|영업|구 |동 |로 \d|길 \d)/;
for (const key of process.argv.slice(2)) {
  const c = C[key]; const out = [];
  const ch = await channelOf(c);
  const top = ch ? await get(`https://www.youtube.com/channel/${ch}`) : "";
  const name = (top.match(/<meta property="og:title" content="([^"]*)"/) || [])[1] || "?";
  out.push(`channel ${ch} ${name}`);
  let list = [...c.seed];
  if (ch) for (const u of [`/videos`, `/search?query=${encodeURIComponent("서울")}`, `/search?query=${encodeURIComponent("부산")}`, `/search?query=${encodeURIComponent("맛집")}`]) { list.push(...ids(await get(`https://www.youtube.com/channel/${ch}${u}`))); await sleep(800); }
  list = [...new Set(list)].slice(0, 45);
  for (const v of list) {
    const h = await get(`https://www.youtube.com/watch?v=${v}`); await sleep(700);
    const t = ((h.match(/<meta name="title" content="([^"]*)"/) || [])[1] || "").slice(0, 45);
    const own = (h.match(/"channelId":"(UC[\w-]{22})"/) || [])[1] || "";
    const dm = h.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/); let d = "";
    try { d = dm ? JSON.parse(`"${dm[1]}"`) : ""; } catch {}
    const lines = d.split("\n").map((x) => x.trim()).filter((x) => x && KEEP.test(x) && !/http|#|구독|문의|협찬|instagram|business/i.test(x)).slice(0, 6).map((x) => x.slice(0, 90));
    out.push(`${v} ${own === ch ? "OWN" : "other:" + own.slice(0, 8)} | ${t} | ${lines.join(" / ")}`);
  }
  console.log(`::notice title=${key}::${esc(out.join("\n"))}`);
}
