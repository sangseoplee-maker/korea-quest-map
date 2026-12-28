/** 식당 고르는 규칙 (build-restaurants · pick-restaurants가 같이 씀) */

// 프랜차이즈 (어디서나 볼 수 있어 관광 지도에서는 뺌)
export const CHAIN =
  /맥도날드|mcdonald|롯데리아|lotteria|버거킹|burger\s?king|kfc|맘스터치|mom'?s\s?touch|서브웨이|써브웨이|subway|쉐이크쉑|shake\s?shack|노브랜드\s?버거|프랭크\s?버거|도미노|domino|피자헛|pizza\s?hut|미스터\s?피자|파파존스|papa\s?john|피자스쿨|반올림피자|7번가피자|청년피자|본죽|본도시락|본비빔밥|김밥천국|김가네|고봉민|바르다\s?김선생|한솥|이삭토스트|isaac|교촌|kyochon|bbq|bhc|굽네|goobne|네네치킨|처갓집|페리카나|호식이|60계|자담치킨|푸라닭|노랑통닭|땅땅치킨|멕시카나|또래오래|아웃백|outback|빕스|vips|애슐리|ashley|쿠우쿠우|명륜진사|새마을식당|한신포차|홍콩반점|역전우동|롤링파스타|빽보이|백종원|원할머니|놀부|채선당|샤브올데이|두끼|신전떡볶이|엽기떡볶이|동대문엽기|죠스떡볶이|국대떡볶이|청년다방|배떡|하남돼지집|이차돌|봉추찜닭|역전할머니|명랑핫도그|홍루이젠|봉구스|코바코|마라공방|라화쿵부|탕화쿵푸|미즈컨테이너|매드포갈릭|mad\s?for\s?garlic|돈까스클럽|사보텐|saboten|아비꼬|coco\s?ichibanya|코코이찌방야|요시노야|yoshinoya|스시로|sushiro|쿠우|bonchon|본촌|하이디라오|haidilao|육쌈냉면|봉피양|bongpiyang|bhc치킨|bbq치킨|진대감|생생돈까스|오봉도시락|토마토도시락|김밥나라|김밥왕|명동할머니국수/i;
// 관광객이 찾는 식당이 아닌 곳 (카페는 build-cafes 쪽)
export const NOT_FOOD = /구내식당|직원식당|사내식당|학생식당|학식|교직원|기숙사|급식|구내|매점|푸드코트|food\s?court|웨딩|뷔페\s?홀|연회|예식|컨벤션|장례|병원|교회|성당|학원|대학교|주식회사|\(주\)|㈜|편의점|마트|정육점|반찬|도시락\s?배달|케이터링|catering|카페|cafe|coffee|커피|베이커리|bakery|빵집|디저트|dessert/i;
