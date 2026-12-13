/**
 * 서울미래유산으로 선정된 식당 50곳 (2020년 기준).
 * 출처: 서울연구원 서울인포그래픽스 320 '서울미래유산 노포 현황'(내 손안에 서울 기사로 공개, 자료: 서울미래유산 futureheritage.seoul.go.kr)
 * 이름·자치구·음식 분류·개업 해만 옮겨 적음. 좌표는 scripts/build-legacy.mjs가 OpenStreetMap 식당 점과 이름으로 맞춤.
 * 같은 이름이 여럿이거나 OSM에 없으면 addr(도로명 주소)·near: [위도, 경도]·at: [위도, 경도](사람이 확인한 점)를 보충.
 * 새 선정 발표가 나오면 이 목록에 더함.
 */
export const HERITAGE_EDITION = "2020";

export const HERITAGE_FOOD = [
  { ko: "이문설농탕", gu: "종로구", cu: "설농탕", y: 1904 },
  { ko: "진아춘", gu: "종로구", cu: "중식", y: 1925 },
  { ko: "용금옥", gu: "중구", cu: "추어탕", y: 1932 },
  { ko: "은호식당", gu: "중구", cu: "꼬리곰탕", y: 1932 },
  { ko: "잼배옥", gu: "중구", cu: "설렁탕", y: 1933 },
  { ko: "청진옥", gu: "종로구", cu: "해장국", y: 1937 },
  { ko: "한일관", gu: "강남구", cu: "갈비", y: 1939 },
  { ko: "유진식당", gu: "종로구", cu: "평양냉면", y: 1944 },
  { ko: "대성관", gu: "동작구", cu: "막국수", y: 1946 },
  { ko: "우래옥", gu: "중구", cu: "평양냉면", y: 1946 },
  { ko: "부여집", gu: "영등포구", cu: "곰탕", y: 1947 },
  { ko: "마포옥", gu: "마포구", cu: "설렁탕", y: 1950 },
  { ko: "평래옥", gu: "중구", cu: "평양냉면", y: 1950 },
  { ko: "문화옥", gu: "중구", cu: "곰탕", y: 1952 },
  { ko: "연남서식당", gu: "마포구", cu: "갈비", y: 1953 },
  { ko: "오장동 흥남집", gu: "중구", cu: "냉면", y: 1953, alt: ["흥남집"] },
  { ko: "열차집", gu: "종로구", cu: "빈대떡", y: 1954 },
  { ko: "미진", gu: "종로구", cu: "메밀국수", y: 1954 },
  { ko: "왕십리 대도식당", gu: "성동구", cu: "소고기구이", y: 1954, alt: ["대도식당"], near: [37.5673, 127.0306] },
  { ko: "마포진짜원조최대포", gu: "마포구", cu: "돼지갈비", y: 1956, alt: ["최대포"] },
  { ko: "원조 할머니 떡볶이", gu: "종로구", cu: "떡볶이", y: 1956 },
  { ko: "부민옥", gu: "중구", cu: "육개장", y: 1956 },
  { ko: "삼거리먼지막순대국", gu: "영등포구", cu: "순대국", y: 1957, alt: ["대림동삼거리먼지막순대국", "먼지막순대국"] },
  { ko: "태조감자국", gu: "성북구", cu: "감자국", y: 1958 },
  { ko: "오장동함흥냉면", gu: "중구", cu: "냉면", y: 1958 },
  { ko: "고려삼계탕", gu: "중구", cu: "삼계탕", y: 1960 },
  { ko: "유림면", gu: "중구", cu: "국수", y: 1960, near: [37.5642, 126.9761] },
  { ko: "초가집", gu: "강북구", cu: "한정식", y: 1960 },
  { ko: "황해", gu: "용산구", cu: "스테이크·부대찌개", y: 1960 },
  { ko: "서북면옥", gu: "광진구", cu: "냉면", y: 1960 },
  { ko: "통술집", gu: "서대문구", cu: "돼지갈비", y: 1961 },
  { ko: "산골막국수", gu: "중구", cu: "막국수", y: 1944 },
  { ko: "역전회관", gu: "마포구", cu: "바싹불고기", y: 1962 },
  { ko: "진주회관", gu: "중구", cu: "콩국수", y: 1962 },
  { ko: "영동 스낵카", gu: "강남구", cu: "한식", y: 1962, alt: ["영동스낵카"] },
  { ko: "안동장", gu: "중구", cu: "중식", y: 1964 },
  { ko: "라 칸티나", gu: "중구", cu: "이탈리아 요리", y: 1967, en: "La Cantina" },
  { ko: "창성옥", gu: "용산구", cu: "해장국", y: 1970 },
  { ko: "무교동 북어국집", gu: "중구", cu: "북어국", y: 1968, alt: ["무교동북어국집", "북어국집"] },
  { ko: "성북동 국시집", gu: "성북구", cu: "국수", y: 1968, alt: ["국시집"] },
  { ko: "대문점", gu: "영등포구", cu: "중식", y: 1969 },
  { ko: "선천집", gu: "종로구", cu: "한정식", y: 1971 },
  { ko: "청일집", gu: "종로구", cu: "빈대떡", y: 1973 },
  { ko: "중림장", gu: "중구", cu: "설렁탕", y: 1974 },
  { ko: "순흥옥", gu: "중구", cu: "꼬리곰탕", y: 1976 },
  { ko: "림스치킨", gu: "종로구", cu: "치킨", y: 1977 },
  { ko: "옛날집 낙원아구찜", gu: "종로구", cu: "아구찜", y: 1977, alt: ["낙원아구찜"] },
  { ko: "원대구탕", gu: "용산구", cu: "대구탕", y: 1979 },
  { ko: "동흥관", gu: "금천구", cu: "중식", y: 1983 },
  { ko: "쌍다리식당", gu: "성북구", cu: "돼지불백", y: 1986 },
];

/** 음식 분류 영어 (카드 한 줄용) */
export const CUISINE_EN = {
  설농탕: "Seolleongtang (ox bone soup)", 설렁탕: "Seolleongtang (ox bone soup)", 중식: "Korean-Chinese", 추어탕: "Loach soup", 꼬리곰탕: "Oxtail soup",
  해장국: "Haejangguk (hangover soup)", 갈비: "Galbi (ribs)", 평양냉면: "Pyongyang naengmyeon", 막국수: "Buckwheat noodles", 곰탕: "Gomtang (beef soup)",
  냉면: "Naengmyeon (cold noodles)", 빈대떡: "Mung bean pancake", 메밀국수: "Buckwheat noodles", 소고기구이: "Grilled beef", 돼지갈비: "Pork ribs",
  떡볶이: "Tteokbokki", 육개장: "Spicy beef soup", 순대국: "Sundae soup", 감자국: "Pork bone soup", 삼계탕: "Samgyetang", 국수: "Noodles",
  한정식: "Korean full-course", "스테이크·부대찌개": "Steak & army stew", 바싹불고기: "Crispy bulgogi", 콩국수: "Cold soy noodles", 한식: "Korean",
  "이탈리아 요리": "Italian", 북어국: "Dried pollock soup", 치킨: "Fried chicken", 아구찜: "Braised monkfish", 대구탕: "Cod soup", 돼지불백: "Pork bulgogi set",
};
