/**
 * 검색에서만 쓰는 다른 이름·다른 표기 (지도와 카드에 적히는 이름은 그대로)
 *  - 열쇠는 핀 id. 같은 가게가 관광공사와 OpenStreetMap 두 자료에 있으면 둘 다 적을 것 (한쪽 자료가 빠져도 찾아지게)
 *  - 띄어쓰기·대소문자·점은 검색이 알아서 무시하니 하나만 적으면 됨
 */
const COMFORT = ["컴포트", "컴포트 서울", "콤포트 서울", "카페 콤포트", "카페 컴포트", "Comfort", "Comfort Seoul"];

/** @type {Record<string, string[]>} */
export const ALSO_CALLED = {
  t3417988: COMFORT, // 후암동 콤포트 (관광공사)
  "cf-n12192232712": COMFORT, // 까페 콤포트 (OpenStreetMap, 같은 건물 4층)
};
