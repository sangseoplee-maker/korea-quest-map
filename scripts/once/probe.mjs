// 한 번만 쓰는 점검: 커뮤니티·포털 사이트의 robots.txt와 RSS 주소가 열려 있는지 로그로만 출력
const UA = { "user-agent": "KoreaQuestMap/1.0 (+https://sangseoplee-maker.github.io/korea-quest-map/)" };
const SITES = JSON.parse(process.env.PROBE_SITES || "[]");
for (const u of SITES) {
  try {
    const r = await fetch(u, { headers: UA, redirect: "follow" });
    const t = await r.text();
    console.log(`\n=== ${u} → ${r.status} ${r.headers.get("content-type")} ${t.length}B`);
    console.log(t.slice(0, Number(process.env.PROBE_MAX || 1500)).replace(/\n{2,}/g, "\n"));
  } catch (e) {
    console.log(`\n=== ${u} → ERR ${e.message}`);
  }
}
// 네이버 검색 API 동작 확인 (키는 비밀값, 결과는 개수만)
if (process.env.NAVER_CLIENT_ID) {
  for (const kind of ["blog", "cafearticle"]) {
    const r = await fetch(`https://openapi.naver.com/v1/search/${kind}.json?query=${encodeURIComponent("경리단길 맛집")}&display=3&sort=date`, {
      headers: { "X-Naver-Client-Id": process.env.NAVER_CLIENT_ID, "X-Naver-Client-Secret": process.env.NAVER_CLIENT_SECRET },
    });
    const j = await r.json().catch(() => ({}));
    console.log(`naver ${kind}`, r.status, j.total, (j.items || []).map((x) => Object.keys(x).join(",")).slice(0, 1));
  }
}
console.log("KAKAO_REST_KEY 있음?", !!process.env.KAKAO_REST_KEY);
