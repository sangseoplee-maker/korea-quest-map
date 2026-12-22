/**
 * 유튜버 영상 제목·설명란에서 "가게 이름 + 주소"를 뽑는 규칙 (discover-youtubers.mjs 가 씀).
 * 유튜버 본인이 설명란에 적어 둔 가게 정보 줄만 읽고, 영상 내용·대사는 다루지 않음.
 * 서울·부산 주소만 받음 (지도 지역).
 */
const ADDR = /((?:(?:서울|부산)(?:특별시|광역시|시)?\s+[가-힣]+(?:구|군)|제주(?:특별자치도|도)?\s+(?:제주시|서귀포시))\s+[^\n*#[\]|📍☎()<>]{2,70})/;
const ADDR_G = new RegExp(ADDR.source, "g");
const AD = /(유료\s*광고\s*포함|광고를?\s*포함|협찬|소정의\s*원고료|제작\s*지원|PPL|유료\s*광고\s*\(|#광고)/i;
const NOT_AD = /(미포함|포함\s*되어\s*있지\s*않|포함하고\s*있지\s*않|광고\s*(절대\s*)?아님|광고\s*❌|광고\s*X|내돈내산|제돈제산)/i;
const BAD_NAME = /(주소|전국|편의점|GS25|광고|정보|영업|메뉴|가격|위치|타임라인|구독|인스타|문의|예약|전화|휴무|쿠폰|할인|이벤트|협찬|촬영|구매|링크|추천|맛집$|https?|www|\d{2,}-\d)/i;
export const cleanName = (s) =>
  String(s || "")
    .replace(/\(.*?\)|（.*?）|「.*?」/g, "")
    .replace(/[\p{Extended_Pictographic}\uFE0F★☆♥♡※▶▷►◆◇■□●○✔✅]/gu, "")
    .replace(/^[\s\-–—:：·|*.,]+|[\s\-–—:：·|*.,]+$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    .replace(/(점)\d$/, "$1"); // "본점1" 처럼 뒤에 붙은 번호
/** 가게 이름다운지 (지점 이름만 있는 "성수점" 같은 건 뺌) */
export const okName = (n) => n.length >= 2 && n.length <= 20 && !BAD_NAME.test(n) && /[가-힣A-Za-z]/.test(n) && !/^(서울|부산|제주|본점|식당|가게|상호)$/.test(n) && !(/^[가-힣]{1,3}(본점|점)$/.test(n) && !/(반점|육점|상점|매점|빵점|양점)$/.test(n));
export function cleanAddr(a) {
  let s = String(a || "").split(/[\p{Extended_Pictographic}]|\s-|\s(?:전화|☎|tel|TEL|영업|운영|메뉴|가격|네이버|NAVER|구글|Google|google|instagram|인스타|0\d{1,3}[-.)\s]\d{3,4}|010|※|\*|-\s|\/|ㅁ\s)/u)[0];
  s = s.replace(/[\s,.;·~]+$/, "").replace(/\s{2,}/g, " ").trim();
  if (s.length > 48) s = s.slice(0, 48).replace(/\s\S*$/, "");
  return s;
}
export const cityOf = (a) => (/^부산/.test(a) ? "busan" : /^제주/.test(a) ? "jeju" : "seoul");
/** 주소 안의 '…동/…가/…로/…길' 처럼 동네를 알 만한 낱말 (위치 찾기 힌트용) */
export function nearOf(a) {
  const t = a.split(/\s+/);
  return t.find((w, i) => i >= 2 && /[가-힣](동|가|로|길)\d*$/.test(w) && !/^\d/.test(w)) ?? t[1] ?? "";
}
export const isAd = (text) => AD.test(text) && !NOT_AD.test(text);
export const isClosed = (title, text) => /폐업|폐점|영업\s*종료|문\s*(을\s*)?닫(는|은|았|게\s*된)/.test(title) || /^\s*\[?폐업/.test(text);

/**
 * @param {string} title 영상 제목
 * @param {string} text 설명란(전체 또는 앞부분)
 * @param {{ mode?: "sung"|"hashtag"|"region", city?: string }} o 채널마다 다른 적는 방식
 * @returns {{ n: string, a?: string, near?: string, city: string }[]}
 */
export function extractShops(title, text, o = {}) {
  const out = [];
  const add = (n, a, near, city) => {
    n = cleanName(n);
    if (!okName(n)) return;
    a = a ? cleanAddr(a) : "";
    if (a && (a.split(/\s+/).length < 3 || !/\d/.test(a))) a = "";
    if (o.self && o.self.test(n)) return;
    if (!a && !near) return;
    if (out.some((x) => x.n === n)) return;
    out.push({ n, ...(a ? { a } : {}), ...(near ? { near } : {}), city: a ? cityOf(a) : city || o.city || "seoul" });
  };
  const T = String(text || "").replace(/\r/g, "");
  if (o.mode === "sung") {
    // "성시경의 먹을텐데 l 을지로 문화옥" — 동네 + 가게 하나인 회차만 (특집·여러 집은 손으로 적은 명단이 맡음)
    const m = title.match(/먹을텐데\s*[lIㅣ|]\s*(.+)$/);
    if (!m || /[,，&]|특집|모음|총정리|편$|\d탄/.test(m[1])) return out;
    const tk = m[1].replace(/\(.*?\)/g, "").trim().split(/\s+/);
    let city = "seoul";
    if (/^(부산|속초|제주)$/.test(tk[0])) city = { 부산: "busan", 속초: "gangwon", 제주: "jeju" }[tk.shift()];
    if (city === "gangwon") return out;
    if (tk.length < 2) return out;
    add(tk.slice(1).join(" "), "", tk[0], city);
    return out;
  }
  // 1) 이름표가 붙은 줄: "상호 : 기와실비 주소 : 경남 …", "가게(お店) : 대명해장 충무로 본점 서울 중구 …", "이름 : 정대포 주소 : …"
  for (const m of T.matchAll(/(?:상호명?|가게\s*(?:이름|명)?(?:\s*\(お店\))?|식당\s*(?:이름|명)|식당정보\s*[-:：]?\s*이름|매장명?|업체명|店名)\s*[:：]\s*([^\n:：*#[\]📍]{1,40}?)(?=\s*(?:\(|（|\n|주소|위치|[-*·|/]|(?:서울|부산)(?:특별시|광역시|시)?\s|제주(?:특별자치도|도)?\s)|$)/g)) {
    const rest = T.slice(m.index + m[0].length, m.index + m[0].length + 160);
    add(m[1], rest.match(ADDR)?.[1] ?? "", "", "");
  }
  // 2) "[소문난만두] 주소 : 서울 광진구 …", "📍홍이네 떡볶이 주소 : 서울 …"
  for (const m of T.matchAll(/(?:\[([^\]\n]{1,30})\]|📍\s*([^\n📍:：]{1,25}?))\s*(?:주소|위치)?\s*[:：]?\s*((?:(?:서울|부산)(?:특별시|광역시|시)?|제주(?:특별자치도|도)?)\s[^\n[\]📍]{4,80})/g)) {
    const a = m[3].match(ADDR)?.[1];
    if (a) add(m[1] ?? m[2], a, "", "");
  }
  // 3) 해시태그 + 주소 (맛있겠다): "#충무로맛집 #복정집 *서울 중구 퇴계로 235"
  if (o.mode === "hashtag") {
    for (const m of T.matchAll(ADDR_G)) {
      const before = T.slice(Math.max(0, m.index - 260), m.index);
      const tags = [...before.matchAll(/#([^\s#*]{2,30})/g)].map((x) => x[1]).filter((t) => !/맛있겠다|맛집|yummy|shorts|먹방|노포|mukbang|^(서울|부산|제주)|시장$|^\S+(동|구|역)$/i.test(t));
      if (tags.length) add(tags.at(-1), m[1], "", "");
      break; // 첫 주소만 (아래 주소는 보통 지번·옛 주소)
    }
  }
  // 4) 첫 줄 "[부산 남구 대연동 겐로쿠우동]" (츄릅켠) — 앞의 지역 낱말을 떼고 남은 것이 가게 이름
  if (o.mode === "region") {
    const m = T.trim().match(/^\[([^\]\n]{3,40})\]/);
    if (m && !/폐업/.test(m[1])) {
      const tk = m[1].trim().split(/\s+/);
      const reg = [];
      while (tk.length > 1 && /^(부산|서울)(시|광역시|특별시)?$|^제주(특별자치도|도|시)?$|^서귀포시?$|[가-힣](구|군|동|읍|면|리|역|로|길)$|^\S+동\d*가$/.test(tk[0]) && !/(식당|집|국수|횟집|가든|정|관)$/.test(tk[0])) reg.push(tk.shift());
      if (reg.length) {
        const city = reg.some((w) => /^서울/.test(w)) ? "seoul" : reg.some((w) => /^(제주|서귀포)/.test(w)) ? "jeju" : o.city || "busan";
        const full = T.match(ADDR)?.[1] ?? "";
        add(tk.join(" "), full, reg.filter((w) => !/^(부산|서울|제주(특별자치도|도)?$)/.test(w)).at(-1), city);
      }
    }
  }
  return out;
}
