#!/usr/bin/env node
// 한 번만 쓰는 조사용: 미쉐린 가이드 서울 2026 발표 기사(공개 뉴스)를 그냥 읽어 본문 글자만 로그로 출력. 저장 안 함, 확인 후 삭제.
const URLS = [
  "https://guide.michelin.com/ae-az/en/article/michelin-guide-ceremony/all-the-stars-michelin-guide-seoul-busan-2026",
  "https://www.hotelrestaurant.co.kr/news/articleView.html?idxno=21384",
  "https://www.sommeliertimes.com/news/articleView.html?idxno=130361",
  "https://www.gukjenews.com/news/articleView.html?idxno=3521285",
  "https://www.gukjenews.com/news/articleView.html?idxno=3516225",
  "https://www.thetrippick.com/news/articleView.html?idxno=3080",
];
const UA = { "User-Agent": "Mozilla/5.0 (compatible; korea-quest-map research)" };
const text = (h) =>
  h
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<(br|p|li|tr|h\d|div)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/[ \t]+/g, " ")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n");
for (const u of URLS) {
  try {
    const r = await fetch(u, { headers: UA });
    const h = await r.text();
    const t = text(h);
    // 본문만: 미쉐린·스타·빕 이 처음 나오는 곳부터
    const i = Math.max(0, t.search(/빕 구르망|Bib Gourmand|Three Stars|3스타|1스타/) - 400);
    console.log(`\n===== ${u} HTTP ${r.status} ${h.length}B`);
    console.log(t.slice(i, i + 14000));
  } catch (e) {
    console.log(`\n===== ${u} 실패 ${e}`);
  }
}
