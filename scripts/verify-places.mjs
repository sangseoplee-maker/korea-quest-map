// 큐레이션 장소(src/lib/places.ts)의 좌표를 OpenStreetMap과 대조한다.
// 체크인 반경이 80~200m라 좌표가 어긋나면 퀘스트·도장이 안 된다.
// 사용: node scripts/verify-places.mjs [도시id] (기본 busan). 결과는 scripts/verify-places-report.json
// GitHub Actions(verify-places.yml)에서는 결과를 작업 요약과 주석으로도 남긴다.
import { readFile, writeFile, appendFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CITY = process.argv[2] ?? "busan";
const AREAS = JSON.parse(await readFile(join(ROOT, "src/data/areas.json"), "utf8"));
const areaIds = new Set(AREAS.filter((a) => (a.city ?? "seoul") === CITY).map((a) => a.id));
const src = await readFile(join(ROOT, "src/lib/places.ts"), "utf8");

const places = [];
for (const m of src.matchAll(/id: "([^"]+)", area: "([^"]+)", cat: "[^"]+",[^\n]*?lat: ([\d.]+), lon: ([\d.]+)[\s\S]*?name: \{ ko: "([^"]+)"/g)) {
  if (areaIds.has(m[2])) places.push({ id: m[1], area: m[2], lat: +m[3], lon: +m[4], ko: m[5] });
}
console.log(CITY, "장소", places.length);

// OSM에서 이름이 다르게 올라간 곳은 여기서 찾을 이름을 더한다
const ALIAS = {
  "yongdusan-park": ["용두산공원", "부산타워", "부산다이아몬드타워"],
  "biff-square": ["BIFF광장", "비프광장", "BIFF 광장"],
  "jeonpo-cafe-street": ["전포카페거리", "전포 카페거리", "전포공구길"],
  "seomyeon-food-alley": ["돼지국밥골목", "서면시장", "서면 돼지국밥"],
  "gukje-market": ["국제시장"],
  "dongbaekseom": ["동백섬", "누리마루"],
  "haeundae-market": ["해운대시장", "해운대전통시장"],
  "huinnyeoul": ["흰여울문화마을", "흰여울"],
  "momos-oncheonjang": ["모모스커피", "모모스 커피", "Momos Coffee", "모모스"],
  "momos-yeongdo": ["모모스커피", "모모스 커피", "Momos Coffee", "모모스"],
  "momos-marinecity": ["모모스커피", "모모스 커피", "Momos Coffee", "모모스"],
  "momos-domoheon": ["모모스커피", "모모스 커피", "도모헌", "Momos Coffee"],
  "dongnae-eupseong": ["동래읍성", "동래읍성지", "북문"],
  "bokcheon-museum": ["복천박물관", "복천동고분군", "복천동 고분군"],
  "geumgang-park": ["금강공원"],
  "dongnae-footbath": ["족욕", "노천족욕", "동래온천"],
  "dongnae-halmae-pajeon": ["동래할매파전", "할매파전"],
  "seongiljip": ["성일집"],
  "mulkkong-sikdang": ["물꽁식당", "물꽁"],
  "busan-myeongmul-hoetjip": ["부산명물횟집", "명물횟집"],
  "chowon-bokguk": ["초원복국"],
  "geumsu-bokguk": ["금수복국"],
  "pyeongsanok": ["평산옥"],
  "naeho-naengmyeon": ["내호냉면"],
  "chunhachudong-milmyeon": ["춘하추동"],
  "sinbalwon": ["신발원"],
  "blueline-park": ["미포정거장", "블루라인", "해변열차", "미포"],
  "millak-waterfront": ["민락수변공원", "민락수변"],
  "yeongdo-bridge": ["영도대교"],
  "the-bay-101": ["더베이101", "더베이 101", "The Bay 101"],
  "busan-x-the-sky": ["엘시티", "LCT", "엘시티 랜드마크타워", "부산엑스더스카이", "BUSAN X the SKY"],
  "doosan-zenith": ["해운대두산위브더제니스", "해운대 두산위브더제니스", "We've the Zenith"],
  "haeundae-ipark": ["해운대아이파크아파트", "해운대 아이파크", "해운대아이파크", "Haeundae I'Park"],
  "bifc": ["부산국제금융센터", "BIFC", "부산국제금융센터 BIFC"],
  nurimaru: ["누리마루"],
  "millak-fish-market": ["민락어민활어직판장", "민락회센터", "활어직판장"],
  "bupyeong-market": ["부평깡통시장", "부평시장", "깡통", "부평 "],
  "bosu-book-alley": ["보수동책방골목", "보수동 책방골목", "책방골목"],
  "busan-modern-history": ["부산근현대역사관"],
  "gwangbok-ro": ["광복로"],
  "forty-steps": ["40계단"],
  "biseok-village": ["비석문화마을", "비석마을"],
  "cheonmasan-park": ["천마산", "조각공원"],
  "kkangkkangi-village": ["깡깡이", "대평동"],
  bongnaesan: ["봉래산"],
  "busan-citizens-park": ["부산시민공원"],
  "seomyeon-1st-street": ["젊음의거리", "서면1번가", "서면 1번가"],
  "bujeon-market": ["부전시장", "부전마켓"],
  "lotte-world-busan": ["롯데월드"],
  "osiria-coastal-walk": ["오시리아 해안", "오랑대"],
  "busan-cinema-center": ["영화의전당", "영화의 전당"],
  "shinsegae-centum": ["신세계센텀시티", "신세계 센텀시티"],
  "busan-museum-of-art": ["부산시립미술관"],
  "apec-naru-park": ["APEC나루공원", "나루공원"],
  bexco: ["벡스코", "BEXCO"],
  "choryang-ibagu-gil": ["이바구길", "이바구"],
  "168-stairs": ["168계단", "168 계단"],
  "busan-chinatown": ["차이나타운", "상해거리", "상해문"],
  "yuchihwan-postbox": ["유치환"],
  "songdo-cablecar": ["송도해상케이블카", "해상케이블카", "송도베이스테이션"],
  "songdo-skywalk": ["구름산책로", "송도구름"],
  "taejongdae-observatory": ["태종대전망대", "태종대 전망대"],
  "oryukdo-skywalk": ["스카이워크", "오륙도"],
  "igidae-coastal-trail": ["이기대"],
  "oryukdo-sunrise-park": ["해맞이공원", "오륙도해맞이"],
  "un-memorial-cemetery": ["유엔기념공원", "UN기념공원", "유엔묘지"],
  "peace-park": ["평화공원"],
  "darritdol-skywalk": ["다릿돌"],
  "dadaepo-beach": ["다대포해수욕장", "다대포 해수욕장"],
  "dadaepo-fountain": ["낙조분수", "꿈의 낙조"],
  "goeuni-eco-trail": ["고우니", "생태탐방로"],
};
const names = (p) => ALIAS[p.id] ?? [p.ko.replace(/·.*/, "")];

const MIRRORS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
async function overpass(q) {
  for (let t = 0; t < 2; t++)
    for (const url of MIRRORS) {
      try {
        const r = await fetch(url, { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "User-Agent": "korea-quest-map verify-places" }, signal: AbortSignal.timeout(70000) });
        console.log(" ", url, r.status);
        if (r.ok) return (await r.json()).elements ?? [];
      } catch (e) {
        console.log(" ", url, e.name);
      }
      await new Promise((r) => setTimeout(r, 3000));
    }
  throw new Error("overpass 실패");
}
const R = 6371000;
const dist = (a, b) => {
  const dl = ((b.lat - a.lat) * Math.PI) / 180, dn = ((b.lon - a.lon) * Math.PI) / 180;
  const x = Math.sin(dl / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dn / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(x)));
};
const esc = (s) => s.replace(/[\\"]/g, "\\$&").replace(/[.*+?^${}()|[\]]/g, "\\$&");

const report = { city: CITY, at: new Date().toISOString(), places: [] };
const shape = (e, p) => {
  const c = e.center ?? e;
  return { name: e.tags?.name, kind: Object.entries(e.tags ?? {}).filter(([k]) => /^(tourism|amenity|natural|leisure|place|historic|shop|highway|man_made|building)$/.test(k)).map(([k, v]) => `${k}=${v}`).join(","), lat: +c.lat.toFixed(5), lon: +c.lon.toFixed(5), d: dist(p, c) };
};
// 장소가 많아 한 곳씩 물으면 20분 안에 못 끝나므로, 구역마다 한 번에 묻는다 (구역 범위 + 약 3km)
const byArea = new Map();
for (const p of places) byArea.set(p.area, [...(byArea.get(p.area) ?? []), p]);
for (const [areaId, list] of byArea) {
  const [S, W, N, E] = AREAS.find((a) => a.id === areaId).bbox;
  const M = 0.03;
  const re = [...new Set(list.flatMap(names))].map(esc).join("|");
  const q = `[out:json][timeout:90];nwr["name"~"${re}"](${S - M},${W - M},${N + M},${E + M});out center tags;`;
  let els;
  try {
    els = await overpass(q);
  } catch (e) {
    for (const p of list) {
      report.places.push({ ...p, error: String(e) });
      console.log("✗", p.id, e.message);
    }
    continue;
  }
  for (const p of list) {
    const want = new RegExp(names(p).map(esc).join("|"));
    const found = els.filter((e) => want.test(e.tags?.name ?? "")).map((e) => shape(e, p)).filter((f) => f.d <= 4000);
    found.sort((a, b) => a.d - b.d);
    const best = found[0];
    const verdict = !best ? "없음" : best.d <= 80 ? "맞음" : best.d <= 200 ? "가까움" : "어긋남";
    report.places.push({ ...p, verdict, best, others: found.slice(1, 4) });
    console.log(verdict, p.id, best ? `${best.d}m ${best.name} (${best.lat}, ${best.lon}) ${best.kind}` : "");
  }
  await new Promise((r) => setTimeout(r, 1500));
}

await writeFile(join(ROOT, "scripts", "verify-places-report.json"), JSON.stringify(report, null, 2) + "\n");
if (process.env.GITHUB_STEP_SUMMARY) {
  const rows = report.places.map((p) => `| ${p.id} | ${p.verdict ?? "오류"} | ${p.best ? `${p.best.d}m · ${p.best.name} · ${p.best.lat}, ${p.best.lon} · ${p.best.kind}` : p.error ?? ""} |`);
  await appendFile(process.env.GITHUB_STEP_SUMMARY, `## ${CITY} 장소 좌표 대조\n\n| 장소 | 결과 | 가장 가까운 OSM |\n|---|---|---|\n${rows.join("\n")}\n`);
  for (const p of report.places) {
    const msg = p.best ? `${p.verdict} ${p.best.d}m | ${p.best.name} | ${p.best.lat},${p.best.lon} | ${p.best.kind} | 그다음: ${p.others.map((o) => `${o.name} ${o.d}m ${o.lat},${o.lon}`).join(" / ")}` : p.error ?? "OSM에서 못 찾음";
    console.log(`::notice title=${p.id}::${msg}`);
  }
}
