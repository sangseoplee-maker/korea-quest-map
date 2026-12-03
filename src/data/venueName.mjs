/**
 * 이름으로 공연장 판별 (관광공사·카카오 데이터 공통).
 * 관광공사는 공연장을 '문화시설'로 묶어 주기 때문에 이름을 보고 '공연·전시'로 옮긴다.
 */
export const VENUE_NAME =
  /소극장|극장|공연장|아트홀|라이브\s?홀|라이브\s?클럽|라이브\s?하우스|콘서트\s?홀|뮤직\s?홀|롤링홀|무브홀|프리즘홀|씨어터|시어터|theat(?:er|re)|concert\s?hall|live\s?(?:hall|club|house)|劇場|剧场|ライブハウス/i;
// 영화관·극장 이름이 붙은 가게는 공연장이 아님
export const NOT_VENUE = /영화관|시네마|cgv|메가박스|롯데시네마|cinema|movie|극장점|극장가|전용관점/i;

export const isVenueName = (name) => VENUE_NAME.test(name) && !NOT_VENUE.test(name);

/** 라이브 클럽(밴드 공연) / 극장(연극·뮤지컬) */
export const venueKind = (name) =>
  /라이브|live|롤링홀|무브홀|프리즘홀|콘서트|concert|뮤직|music|ライブ/i.test(name) ? "live" : "theater";
