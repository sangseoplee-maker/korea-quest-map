#!/usr/bin/env node
/**
 * 유튜버 맛집 자동 모으기 — 유튜버 본인 채널의 공개 영상 목록에서 "가게 이름 + 주소"를 찾아 scripts/youtuber-auto.json 에 쌓음.
 *
 *  - 읽는 곳: 채널 공개 RSS(최근 15개, 설명 전체)와 채널 안 검색 결과(제목 + 설명 앞부분). 영상 페이지·댓글·다른 사이트는 안 읽음.
 *  - 뽑는 것: 유튜버가 설명란에 적어 둔 가게 정보 줄(상호·주소)과 영상 제목·아이디·올린 날만. 영상 내용·대사는 저장 안 함.
 *  - 광고(유료 광고 포함) 영상, 폐업이라고 적힌 영상은 뺌. 서울·부산·제주 주소만.
 *  - 전에 찾은 가게는 지우지 않고 쌓음. 채널을 못 읽은 날은 그 채널 기록을 그대로 둠.
 *  - channels.<유튜버>.lastVideo = 이번까지 반영한 그 채널의 가장 새 영상(날짜·제목) — 다음 점검 때 이 뒤로 올라온 영상만 보면 됨.
 *
 *   node scripts/discover-youtubers.mjs              # (Actions) 모든 채널
 *   node scripts/discover-youtubers.mjs yummy ddeok  # 몇 채널만
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CREATORS, AUTO_CHANNELS } from "../src/data/youtuberFood.mjs";
import { extractShops, isAd, isClosed, okName, cleanName } from "./youtuber-parse.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "scripts", "youtuber-auto.json");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const today = new Date().toISOString().slice(0, 10);
const norm = (s) => String(s || "").toLowerCase().replace(/\(.*?\)/g, "").replace(/[\s·・.,'’&\-_/]/g, "");

const H = { "accept-language": "ko-KR,ko;q=0.9", cookie: "CONSENT=YES+1; SOCS=CAI", "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36" };
const stat = { req: 0, fail: 0 };
async function get(u) {
  for (let i = 0; i < 3; i++) {
    try {
      stat.req++;
      const r = await fetch(u, { headers: H, signal: AbortSignal.timeout(20000) });
      if (r.ok) return await r.text();
      if (r.status === 404) return "";
    } catch {}
    await sleep(2000 * (i + 1));
  }
  stat.fail++;
  return null;
}
const dec = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const txt = (o) => (o ? (o.simpleText ?? o.content ?? (o.runs || []).map((r) => r.text).join("")) : "");
function walk(o, out) {
  if (!o || typeof o !== "object") return;
  if (Array.isArray(o)) return o.forEach((x) => walk(x, out));
  if (typeof o.videoId === "string" && o.title && !out.has(o.videoId)) out.set(o.videoId, { t: txt(o.title), d: txt(o.descriptionSnippet), when: txt(o.publishedTimeText) });
  for (const k in o) walk(o[k], out);
}
/** "3일 전", "2년 전" → 대략 날짜 */
function ago(s) {
  const m = String(s || "").match(/(\d+)\s*(초|분|시간|일|주|개월|년)/);
  if (!m) return "";
  const n = +m[1];
  const d = new Date();
  if (m[2] === "일") d.setDate(d.getDate() - n);
  else if (m[2] === "주") d.setDate(d.getDate() - 7 * n);
  else if (m[2] === "개월") d.setMonth(d.getMonth() - n);
  else if (m[2] === "년") d.setFullYear(d.getFullYear() - n);
  return d.toISOString().slice(0, 7); // 대략이라 달까지만
}

const SEOUL_Q = ["종로", "을지로", "명동", "충무로", "중구", "용산", "이태원", "성수", "성동", "광진", "동대문", "중랑", "성북", "강북", "도봉", "노원", "은평", "서대문", "신촌", "마포", "홍대", "망원", "연남", "양천", "강서", "구로", "금천", "영등포", "여의도", "동작", "관악", "서초", "강남", "송파", "잠실", "강동", "광장시장"];
const BUSAN_Q = ["해운대", "수영", "광안리", "부산진", "서면", "동래", "연제", "연산동", "부산 남구", "대연동", "사하", "금정", "기장", "남포", "자갈치", "부평", "영도", "사상", "부산 북구", "초량"];
const JEJU_Q = ["제주", "제주시", "서귀포", "애월", "한림", "협재", "성산", "함덕", "중문", "표선", "구좌", "월정리", "조천", "모슬포", "우도"];
const BASE_Q = ["주소", "상호", "서울", "부산", "제주", "맛집"];

const PREV = await readFile(OUT, "utf8").then(JSON.parse).catch(() => ({ channels: {}, items: [] }));
const items = new Map(PREV.items.map((x) => [`${x.c}:${norm(x.n)}:${(x.a ?? "").split(/\s+/)[1] ?? x.near ?? ""}`, x]));
const channels = { ...PREV.channels };
const only = process.argv.slice(2);

for (const [c, conf] of Object.entries(AUTO_CHANNELS)) {
  if (only.length && !only.includes(c)) continue;
  const who = CREATORS[c];
  const vids = new Map(); // id → { t, d, date, full }
  // 1) RSS: 최근 15개, 설명 전체
  const rss = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${conf.ch}`);
  const chTitle = dec(rss?.match(/<title>([^<]*)/)?.[1] ?? "");
  for (const e of (rss ?? "").split("<entry>").slice(1)) {
    const id = e.match(/<yt:videoId>([^<]+)/)?.[1];
    if (id) vids.set(id, { t: dec(e.match(/<title>([^<]*)/)?.[1] ?? ""), d: dec(e.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1] ?? ""), date: e.match(/<published>([^<]+)/)?.[1]?.slice(0, 10) ?? "", full: true });
  }
  const rssNewest = [...vids.entries()].sort((a, b) => b[1].date.localeCompare(a[1].date))[0];
  // 2) 채널 안 검색: 동네 이름 등으로 옛 영상까지 (제목 + 설명 앞부분)
  const qs = [...new Set([...(conf.q ?? []), ...BASE_Q, ...(conf.city === "busan" ? BUSAN_Q : [...SEOUL_Q, ...BUSAN_Q]), ...JEJU_Q])];
  let searched = 0;
  for (const q of qs) {
    const h = await get(`https://www.youtube.com/channel/${conf.ch}/search?query=${encodeURIComponent(q)}`);
    const m = h?.match(/var ytInitialData = (\{.*?\});<\/script>/s);
    const found = new Map();
    try {
      if (m) walk(JSON.parse(m[1]), found);
    } catch {}
    if (found.size) searched++;
    for (const [id, v] of found) if (!vids.has(id)) vids.set(id, { t: v.t, d: v.d, date: ago(v.when), full: false });
    await sleep(350);
  }
  if (!vids.size) {
    console.log(`${c}: 채널을 못 읽음 — 지난 기록 그대로 둠`);
    channels[c] = { ...(channels[c] ?? {}), ok: false, tried: today };
    continue;
  }
  let shops = 0, ads = 0, closed = 0, lastAdded = null;
  for (const [id, v] of vids) {
    const text = v.d;
    if (isClosed(v.t, text)) { closed++; continue; }
    if (isAd(`${v.t}\n${text}`)) { ads++; continue; }
    for (const s of extractShops(v.t, text, { mode: conf.mode, city: conf.city, self: conf.self })) {
      const key = `${c}:${norm(s.n)}:${(s.a ?? "").split(/\s+/)[1] ?? s.near ?? ""}`;
      const it = items.get(key) ?? { c, n: s.n, city: s.city, v: [] };
      if (s.a && !it.a) it.a = s.a;
      if (s.near && !it.near) it.near = s.near;
      if (!it.v.some((x) => x.id === id)) it.v.push({ id, t: v.t, ...(v.date ? { d: v.date } : {}) });
      items.set(key, it);
      shops++;
      if (v.full && (!lastAdded || v.date > lastAdded.d)) lastAdded = { id, d: v.date, t: v.t, n: s.n };
    }
  }
  const prevLast = channels[c]?.lastVideo;
  channels[c] = {
    name: who?.name.ko ?? c,
    channel: chTitle || channels[c]?.channel || "",
    ch: conf.ch,
    ok: true,
    checked: today,
    videos: vids.size,
    searches: `${searched}/${qs.length}`,
    shopsSeen: shops,
    skippedAds: ads,
    skippedClosed: closed,
    // 그 채널에서 이번에 본 가장 새 영상 (다음 점검의 기준)
    lastVideo: rssNewest ? { id: rssNewest[0], d: rssNewest[1].date, t: rssNewest[1].t } : (prevLast ?? null),
    // 가게를 지도 명단에 더한 영상 중 가장 새 것
    lastAdded: lastAdded && (!channels[c]?.lastAdded || lastAdded.d >= channels[c].lastAdded.d) ? lastAdded : (channels[c]?.lastAdded ?? null),
  };
  console.log(`${c} (${chTitle}): 영상 ${vids.size} · 가게 줄 ${shops} · 광고 뺌 ${ads} · 폐업 뺌 ${closed} · 검색 ${searched}/${qs.length}`);
}
// 규칙이 바뀌었을 때 전에 쌓인 가게도 다시 거름 (이름이 가게 이름 같지 않거나, 문 닫는다는 영상에서만 나온 곳)
for (const [k, it] of items) {
  it.v = it.v.filter((x) => !isClosed(x.t, ""));
  it.n = cleanName(it.n);
  if (!okName(it.n) || !it.v.length) items.delete(k);
}
const list = [...items.values()].sort((a, b) => a.c.localeCompare(b.c) || a.n.localeCompare(b.n, "ko"));
for (const c of Object.keys(channels)) channels[c].items = list.filter((x) => x.c === c).length;
await writeFile(OUT, JSON.stringify({ at: today, note: "discover-youtubers.mjs 가 만듦(손으로 고치지 않음). 유튜버 본인 영상 설명란의 가게 이름·주소와 영상 제목·아이디만.", channels, items: list }, null, 1) + "\n");
console.log(`가게 ${list.length}곳 · 요청 ${stat.req} · 실패 ${stat.fail}`);
