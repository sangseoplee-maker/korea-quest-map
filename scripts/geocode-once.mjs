#!/usr/bin/env node
// 한 번만 쓰는 조사용: 종로·을지로 장소 후보를 OpenStreetMap에서 찾아 좌표를 로그로만 출력. 확인 후 삭제.
const UA = { "User-Agent": "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)", "Content-Type": "application/x-www-form-urlencoded" };
const BOX = "37.558,126.972,37.580,127.004";
const Q = ["보신각", "탑골공원", "청계광장", "세운|다시세운", "낙원상가|낙원악기", "피맛", "노가리|만선호프|을지OB", "을지로3가역", "을지로4가역", "종각역", "종로3가역", "광통교", "수표교", "서순라길", "공구상가|공구거리", "방산시장", "중부시장", "인쇄|인현시장", "명보아트홀|명보", "피카디리", "단성사", "우래옥", "을지다방", "커피한약방", "호랑이|혜민당", "청계천 ?(헌책|책방)|청계천박물관", "종로 ?포장마차|포차", "익선동", "돈화문", "국악로", "서울공예박물관|공예박물관", "운현궁", "덕수궁", "청계천", "을지트윈|을지로 ?노가리", "동대문 ?종합|광장시장", "삼일교|관수교|배오개", "대림상가|청계상가", "을지로 ?골뱅이|골뱅이", "종로 ?귀금속|귀금속", "YMCA|와이엠씨에이", "종로타워|종로 ?타워", "그랑서울", "센트로폴리스|공평", "서울글로벌문화관광|관광센터"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const q of Q) {
  const ql = `[out:json][timeout:60];(nwr["name"~"${q}",i](${BOX});nwr["name:en"~"${q}",i](${BOX}););out center tags 12;`;
  let els = [];
  for (const url of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
    try {
      const r = await fetch(url, { method: "POST", headers: UA, body: "data=" + encodeURIComponent(ql) });
      els = (await r.json()).elements || [];
      break;
    } catch (e) {
      console.log("# 실패", url, String(e));
    }
  }
  console.log(`## ${q}: ${els.length}`);
  for (const x of els) {
    const t = x.tags || {};
    const kind = ["amenity", "shop", "tourism", "leisure", "highway", "railway", "building", "historic", "office", "natural", "man_made", "bridge"].filter((k) => t[k]).map((k) => `${k}=${t[k]}`).join(",");
    console.log(`  ${t.name} | ${t["name:en"] ?? ""} | ${t["name:zh"] ?? ""} | ${t["name:ja"] ?? ""} | ${kind} | ${(x.lat ?? x.center?.lat)?.toFixed(6)},${(x.lon ?? x.center?.lon)?.toFixed(6)}`);
  }
  await sleep(1200);
}
