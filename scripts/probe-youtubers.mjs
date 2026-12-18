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
const KW = ["종로", "을지로", "명동", "광장시장", "동대문", "홍대", "연남", "성수", "잠실", "여의도", "용산", "강남", "압구정", "청담", "한남", "이태원", "망원", "신사", "서촌", "해운대", "광안리", "서면", "남포", "자갈치", "부산", "속초", "강릉", "주문진", "식당정보", "가게 정보"];
const INFO = /(식당정보|가게 ?정보|위치 ?정보|식당명|상호|촬영 ?장소|📍)/;
for (const key of process.argv.slice(2)) {
  const ch = C[key]; const out = []; const vids = new Map();
  const rss = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch}`);
  for (const e of rss.split("<entry>").slice(1)) {
    const id = (e.match(/<yt:videoId>([^<]+)/) || [])[1]; if (!id) continue;
    const L = ((e.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] || "").split("\n").map((x) => x.trim()).filter(Boolean);
    const i = L.findIndex((x) => INFO.test(x));
    const d = i < 0 ? "" : L.slice(i, i + 8).filter((x) => !/http|구독|문의|광고|카톡|번호이동|카드사/i.test(x)).join(" / ");
    vids.set(id, { t: (e.match(/<title>([^<]*)/) || [])[1] || "", d: d ? "RSS " + d : "" });
  }
  for (const k of KW) { const m = new Map(); walk(initial(await get(`https://www.youtube.com/channel/${ch}/search?query=${encodeURIComponent(k)}`)), m); for (const [id, v] of m) if (!vids.has(id)) vids.set(id, { ...v, k }); await sleep(500); }
  for (const [id, v] of vids) out.push(`${id}|${v.k ?? ""}|${v.t.slice(0, 70)}|${(v.d || "").replace(/\s+/g, " ").slice(0, 170)}`);
  // 주석 한 개 글자 수 제한 때문에 1700자씩 나눔(최대 10개)
  const chunks = []; let cur = "";
  for (const l of out) { if ((cur + l).length > 1700) { chunks.push(cur); cur = ""; } cur += l + "\n"; }
  if (cur) chunks.push(cur);
  chunks.slice(0, 10).forEach((c, i) => console.log(`::notice title=${key} ${i + 1}/${chunks.length}::${esc(c)}`));
}
