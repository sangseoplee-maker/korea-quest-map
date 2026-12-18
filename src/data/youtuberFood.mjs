/**
 * 유명 유튜버가 영상에서 다녀간 식당 (직접 옮겨 적은 명단)
 *
 * 출처는 유튜버 본인 채널의 공개 영상뿐: 영상 제목·주소(youtube.com/watch?v=…)만 적고 영상 내용은 옮기지 않음.
 * 가게 이름은 영상 제목에 적힌 그대로. near = 제목에 나온 동네·역 이름(위치 찾기 힌트).
 * 좌표는 scripts/build-youtubers.mjs 가 찾음(카카오 로컬 키가 있으면 카카오, 없으면 OpenStreetMap).
 * 못 찾은 곳(폐업·이전 포함)은 지도에 안 나오고 scripts/youtubers-report.json 에 남음 → 여기 addr(도로명 주소)을 보충.
 * 문을 닫은 곳은 closed: true 로 남겨 두면 지도에서 빠짐.
 *
 * 항목: [가게 이름, near, 영상 id 또는 [영상 id, …], { city, addr, alias, closed }]
 */

export const CREATORS = {
  sung: {
    name: { ko: "성시경 · 먹을텐데", en: "Sung Si-kyung · Meokeultende", zh: "成始璄 · 吃什么好呢", ja: "ソン・シギョン · モグルテンデ" },
    icon: "🎤",
    // 영상 제목 모양: "성시경의 먹을텐데 l 을지로 문화옥"
    title: (name, near) => `성시경의 먹을텐데 l ${near} ${name}`,
  },
};

export const YT_EDITION = "2026-12-18";

/** 영상 제목이 위 모양과 다른 것만 따로 적음 (id → 제목) */
export const TITLES = {
  "28pXe1a9yrA": "성시경의 먹을텐데 l 어머니 대성집 해장국",
  wu1fOmsPEr8: "성시경의 먹을텐데 l 대성집 도가니탕",
  "83rTZdp9ty8": "성시경의 먹을텐데 l 서촌 도량, 오쁘띠베르",
  "0r19H2CGeTg": "성시경의 먹을텐데 l 경리단길 폴스다이너, 여수댁",
  Nz0jI_Lck0U: "성시경의 먹을텐데 l 콩국수 특집 (문배동 진미식당, 신당동 홍탁 목포집, 신촌 즉석 생우동)",
  De6AAPkpYzA: "성시경의 먹을텐데 l 을지로 황평집닭곰탕",
  RZJDKKl7VrM: "성시경의 먹을텐데 l 망원역 몽골생소금구이 (with. 화사)",
  "1tg6dEbU1no": "성시경의 먹을텐데 l 한남동 압구정진주 (with.박서준)",
  llHQEbY28a4: "성시경의 먹을텐데 l 삼성역 해봉정육 본점 (with John K)",
  "Khjn-JspNkQ": "성시경의 먹을텐데 l 속초 화진호 이선장네",
  kX4ZBtthf4g: "성시경의 먹을텐데 l 부산 오두리할매셋째딸연탄쭈꾸미",
  "k9pte2X-4NA": "성시경의 먹을텐데 l 부산 중앙역 중앙곰탕",
  MvX_vWtm8P0: "성시경의 먹을텐데 l 부산 진미 언양불고기",
  L9DMbzAsRXM: "성시경의 먹을텐데 l 부산 해운대 논골집",
};

export const YT_FOOD = {
  sung: [
    // 종로·을지로·명동·충무로
    ["황평집", "을지로", "De6AAPkpYzA", { alias: ["황평집닭곰탕"] }],
    ["시골집", "을지로", "KJSKPIrDcSw"],
    ["인천집", "을지로", "ysMucw9HzSc"],
    ["문화옥", "을지로", "BvUQLE3nD1Y"],
    ["산수갑산", "을지로", "uhyzFcLB8lI"],
    ["을지칼국수", "을지로", "1Q-_xTROMkE"],
    ["동강나루터", "을지로", "AxYI-p5wzYw"],
    ["서린낙지", "종로", "YfEY2fPIw8s"],
    ["행화촌", "명동", "DnWF9WuObgE"],
    ["산동교자", "명동", "AmZ5ceHhkG8"],
    ["복향원판점", "충무로", "IOz7sdH57PQ", { alias: ["복향원"] }],
    ["필동면옥", "충무로", "EnMwZlMLPWY"],
    ["양미옥", "남대문", "_9gvfDueofc"],
    ["부산갈매기", "시청역", "naqn5QAKsnM"],
    ["대성집", "독립문", ["28pXe1a9yrA", "wu1fOmsPEr8"]],
    ["도량", "서촌", "83rTZdp9ty8"],
    ["오쁘띠베르", "서촌", "83rTZdp9ty8", { cafe: true }],
    // 용산·이태원·한남·경리단길
    ["갯마을", "이촌역", "wbF4eKn4ly0"],
    ["까치네", "남영동", "Nyg6h7-xxEA"],
    ["진미식당", "문배동", "Nz0jI_Lck0U"],
    ["부자피자", "한남동", "U5WHtm6Yhj0"],
    ["고다이", "한남동", "_Rskex6miE4"],
    ["압구정진주", "한남동", "1tg6dEbU1no"],
    ["바바라스키친", "한남동", "hVbs-5rv0Fw"],
    ["버거스낵", "이태원", "bkdYYIBe0PM"],
    ["크리스피포크타운", "녹사평역", "BI7EPHvf0dY"],
    ["폴스다이너", "경리단길", "0r19H2CGeTg"],
    ["여수댁", "경리단길", "0r19H2CGeTg"],
    // 신당·성수
    ["굴예찬", "신당역", "uJNmfZnVw8Q"],
    ["녹동뻘낙지", "신당동", "C38dKDRH10U"],
    ["시미베", "신당동", "BY3BY_7ZYSk"],
    ["홍탁목포집", "신당동", "Nz0jI_Lck0U", { alias: ["홍탁 목포집", "목포집"] }],
    ["성수아구찜", "성수동", "kgvkGuMNJN8"],
    ["성수감자탕", "성수동", "MAIrp4WYAx4"],
    ["코치", "성수동", "77dousCT2Fs"],
    ["세스크멘슬", "성수역", "cXmQC8Y1Ow0"],
    ["행복한식당", "성수동", "s82K2tU3t1w"],
    // 홍대·연남·망원·신촌
    ["국일순대국", "서교동", "wCriYW5dB98"],
    ["몽골생소금구이", "망원역", "RZJDKKl7VrM"],
    ["일등식당", "망원동", "1lL4GBfr-JY"],
    ["편의방", "연남동", "fk_BFKQ3UI8"],
    ["서대문 양꼬치", "연남동", "OHPgGihCSZQ", { alias: ["서대문양꼬치"] }],
    ["철길왕갈비살", "홍대", "-HMjbflpVIg"],
    ["신촌생우동", "신촌", ["M06R491YFF4", "Nz0jI_Lck0U"], { alias: ["신촌즉석생우동", "즉석생우동"] }],
    // 여의도·강남·잠원·반포
    ["서궁", "여의도", "9slrbVqZrhY"],
    ["농부와닭동네", "여의도", "m5QDgJ3zWsY"],
    ["김수사", "신사역", "jJwnrEp1CLo"],
    ["한신치킨호프", "잠원동", "47bO-VRW13Q"],
    ["뱃고동", "압구정로데오", "Jh-xHVzBL80"],
    ["해봉정육 본점", "삼성역", "llHQEbY28a4", { alias: ["해봉정육"] }],
    ["삼계탕마을", "반포동", "AcShBsKZW8w"],
    // 부산
    ["논골집", "해운대", "L9DMbzAsRXM", { city: "busan" }],
    ["해진아나고", "부산", "VkW3eo6C0fA", { city: "busan" }],
    ["진미언양불고기", "부산", "MvX_vWtm8P0", { city: "busan", alias: ["진미 언양불고기"] }],
    ["만우장", "부산", "zA-F9EtsRJc", { city: "busan" }],
    ["오두리할매셋째딸연탄쭈꾸미", "부산", "kX4ZBtthf4g", { city: "busan", alias: ["오두리할매셋째딸"] }],
    ["중앙곰탕", "중앙역", "k9pte2X-4NA", { city: "busan" }],
    // 강원 동해안
    ["화진호이선장네", "속초", "Khjn-JspNkQ", { city: "gangwon", alias: ["화진호 이선장네", "이선장네"] }],
    ["전원식당", "속초", "IJwIJZ3G-pw", { city: "gangwon" }],
  ],
};
