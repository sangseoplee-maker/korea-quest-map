#!/usr/bin/env node
// 한 번만 쓰는 조사용: 청담·압구정 / 한남동 장소 후보와 미쉐린 식당을 OpenStreetMap에서 찾아 좌표를 로그로만 출력. 확인 후 삭제.
const UA = { "User-Agent": "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)", "Content-Type": "application/x-www-form-urlencoded" };
const BOX = { cheongdam: "37.515,127.015,37.535,127.062", hannam: "37.528,126.993,37.548,127.02" };
const Q = {
  cheongdam: ["도산공원", "안창호", "가로수길", "로데오", "압구정역", "청담역", "갤러리아", "현대백화점", "송은|SONGEUN|Songeun", "호림", "K-?Star|K스타|강남돌|GangnamDol", "하우스 ?도산|HAUS|젠틀몬스터|Gentle", "Louis Vuitton|루이 ?비통", "Dior|디올", "청담 ?근린|청담공원", "학동공원", "권숙수|Kwonsooksoo", "에빗|Evett", "미토우|Mitou", "기와강|GiwaKang", "고료리|Goryori", "무오키|Muoki", "세븐스 ?도어|7th Door", "레귬|L[eé]gume", "에스콘디도|Escondido", "제로 ?콤플렉스|Zero Complex", "밍글스|Mingles", "소수헌", "무니", "정식당|Jungsik", "만두집", "알라 ?프리마|alla prima", "꼴라쥬|Collage", "스와니예|Soign", "이스트|y.?east", "익스퀴진|Exquisine", "강민철", "윤서울|YUN", "솔밤"],
  hannam: ["블루스퀘어|Blue ?Square", "현대카드|Hyundai Card", "리움|Leeum", "한강진", "사운즈|Sounds Hannam", "꼼데|COMME", "독서당", "매봉산", "한남대교", "순천향", "모수|Mosu", "소설한남|Soseoul", "오일제", "Oilje", "이타닉|Eatanic", "빈호|VINHO", "온지음", "아더|ADER", "한남 ?동 ?카페|꿀길"],
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const [area, list] of Object.entries(Q)) {
  console.log(`\n######## ${area}`);
  for (const q of list) {
    const ql = `[out:json][timeout:60];(nwr["name"~"${q}",i](${BOX[area]});nwr["name:en"~"${q}",i](${BOX[area]}););out center tags 15;`;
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
      const kind = ["amenity", "shop", "tourism", "leisure", "highway", "railway", "building", "historic", "office", "natural", "man_made"].filter((k) => t[k]).map((k) => `${k}=${t[k]}`).join(",");
      console.log(`  ${t.name} | ${t["name:en"] ?? ""} | ${kind} | ${(x.lat ?? x.center?.lat)?.toFixed(6)},${(x.lon ?? x.center?.lon)?.toFixed(6)} | ${t["addr:street"] ?? ""} ${t["addr:housenumber"] ?? ""}`);
    }
    await sleep(1200);
  }
}
