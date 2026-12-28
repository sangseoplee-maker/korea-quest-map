/**
 * 가게의 주요리·갈래 알아내기 (갈래표는 src/data/foodDishes.mjs)
 *  차례: 가게 이름에 적힌 음식 → 관광공사 대표 메뉴·명단의 메뉴 → 상가정보 업종 → 관광공사 분류 코드 → OSM cuisine
 *  - 한국어 이름은 낱말의 뒤가 요리 이름 (해물칼국수 = 칼국수, 한우곰탕 = 곰탕, 짬뽕순두부 = 순두부)
 *  - 아무 자료에도 없으면 비워 둠 (지어내지 않음)
 */
import { BAR_GROUPS, CAFE_GROUPS, DISHES, GROUPS, KINDS } from "../../src/data/foodDishes.mjs";

const kindOf = (id) => DISHES[id]?.[0] ?? id; // 주요리 → 묶음 (묶음·나라는 그대로)
export const groupOf = (id) => KINDS[kindOf(id)]?.[0] ?? kindOf(id);
export const isCafe = (id) => !!id && groupOf(id) in CAFE_GROUPS;
export const isBar = (id) => !!id && groupOf(id) in BAR_GROUPS;
export const isDish = (id) => id in DISHES;

// [id, 말, 얼마나 확실한지] 0 요리 이름 · 1 재료나 굽는 법(다른 요리 이름이 있으면 그쪽) · 2 나라 이름 · 3 '카페'
// 위에서부터 찾고, 찾은 글자는 지움 (돼지국밥을 찾으면 '돼지'로는 다시 세지 않음)
const R = [
  // 다른 말 속에 숨는 것 먼저 (탕수육 속 '수육', 속초코다리 속 '초코')
  ["tangsuyuk", /탕수육|꿔바로우|궈바로우|궈보러우|동파육|깐풍|유린기/], ["hwangtae", /황태|북[엇어]국|북어|명태|코다리|먹태/], ["hanwoo", /한우\s?오마카세|본앤브레드/], ["dwaejigalbi", /돼지갈비\s?강정/], ["buffet", /애슐리|마키노차야|다이닝원|토다이|쿠우쿠우|자연별곡/], ["dakbokkeum", /도리탕/], ["sotbap", /냄비밥/], ["tteokbokki", /[가-힣]볶이(?=\s|$)|즉떡/], ["seafood", /과메기/, 1], ["japanese", /갓포/, 2], ["indian", /탄두리(?:\s?치킨)?|치킨\s?(?:마카니|마살라|티카)/], ["lamb", /양꼬치|(?<![가-힣])양\s?(?:갈비|고기|다리)|프렌치\s?랙|lamb/i], ["brunch", /프렌치\s?토스트|브런치|에그\s?베네|팬케이크|brunch|pancake/i],
  // 카페 쪽
  ["patjuk", /단팥죽|팥죽/],
  ["salted", /소금빵|salt bread/i], ["bagel", /베이글|bagel/i], ["croissant", /크[로루][와아]상|크로플|크루키|croissant/i], ["scone", /스콘|scone/i],
  ["hotteok", /붕어빵|호떡|찐빵|국화빵|잉어빵|십원빵|hotteok/i],
  ["bingsu", /빙수|눈꽃|bingsu|patbingsu/i], ["gelato", /젤라[또토]|아이스크림|소프트콘|선데|gelato|ice ?cream/i], ["tart", /타르트|애플파이|호두파이|에그타르|\btart|\bpies?\b/i], ["cake", /케[이익]크|티라미수|롤케|바스크|치즈케|cakes?\b|tiramisu/i],
  ["macaron", /마카롱|다쿠아즈|macaron/i], ["waffle", /와플|waffle/i], ["donut", /도넛|도너[츠쓰]|꽈배기|츄러스|donut|doughnut|churros/i], ["choco", /초콜[릿렛]|쇼콜라|초코|chocolat/i], ["cookie", /쿠키|cookie/i],
  ["hangwa", /한과|약과|강정(?=[^가-힣]|$)(?<!닭강정)|개성주악|주악|양갱|hangwa/i],
  ["einspanner", /아인슈페너|비엔나커피|einsp/i], ["handdrip", /핸드\s?드립|드립커피|필터\s?커피|브루잉|싱글오리진|hand ?drip/i],
  ["milktea", /밀크티|버블티|milk ?tea|bubble tea/i], ["matcha", /말차|녹차|홍차|matcha|green tea/i], ["tradtea", /쌍화|대추차|전통차|전통찻|오미자|유자차|십전대보|한방차|수정과|식혜/],
  // 한식: 긴 이름부터
  ["dwaejigukbap", /(?:돼지|돈|순대돼지)국밥|돼국/], ["sundaeguk", /순[대댓]\s?국밥?|순대탕/], ["kongnamul", /콩나물\s?(?:국밥|해장국|국)/], ["gukbap", /소머리\s?국밥|소고기\s?국밥|굴국밥/],
  ["seolleongtang", /[설선]렁탕|설농탕|seolleongtang|snow ox/i], ["galbitang", /갈비탕|왕갈비탕|galbitang/i], ["gamjatang", /감자탕|감자국|뼈다귀|뼈해장|등뼈|gamjatang/i], ["samgyetang", /삼계탕|삼계|samgyetang/i], ["yukgaejang", /육개장|닭개장/], ["chueotang", /추어탕|추어/], ["momguk", /몸국|보말국|고사리\s?육개장/], ["miyeokguk", /미역국/], ["budae", /부대\s?(?:찌개|전골)|budae/i], ["kimchijjigae", /김치\s?(?:찌개|찜|전골)|묵은지|kimchi ?jjigae/i], ["doenjang", /된장|청국장|강된장/],
  ["daegu", /생대구|대구\s?(?:탕|지리|뽈)|뽈찜|대구머리|속씨원한대구/], ["maeun", /매운탕|생선국|알탕|동태탕|동태|생태탕|물메기|곰치국?|물곰탕?|장치찜|섭국|섭탕|우럭[탕젓]|지리탕|어죽|(?:생태|동태|도루묵|생선|서덜|우럭)\s?찌개/], ["bok", /복국(?!수)|복집|복지리|복어|복요리|복매운탕|은복|까치복|bokguk|puffer/i],
  ["gomtang", /곰탕|도가니|꼬리\s?(?:탕|토막|찜)|양지탕|소머리|우족|수구레|내장탕|gomtang/i], ["haejangguk", /해장국|선지|우거지|haejang/i],
  ["dakgalbi", /닭\s?갈비|dakgalbi/i], ["dakgangjeong", /닭\s?강정/], ["jjimdak", /찜닭|안동닭/], ["dakhanmari", /닭\s?한\s?마리|dakhanmari|whole chicken/i], ["dakbokkeum", /닭\s?(?:볶음탕|도리탕|매운탕|볶음)/], ["dakbal", /닭발|불닭발/], ["baeksuk", /백숙|닭곰탕|누룽지\s?통닭|초계(?:국수|탕)|옻닭/], ["chicken", /치킨|통닭|닭튀김|fried chicken|\bchicken\b(?! soup)|炸鸡|チキン/i], ["chicken", /(?<![가-힣])닭집|닭구이/],
  ["peking", /북경\s?오리|베이징\s?(?:덕|코야)|카오야|peking duck/i], ["duck", /(?<![가-힣])오리(?!지|엔|온|올|진|역)|유황오리|훈제오리|오리(?=[구불백탕주집고로])|\bduck\b/i],
  ["tteokgalbi", /떡갈비/], ["dwaejigalbi", /돼지\s?갈비|dwaeji ?galbi|pork (?:ribs|galbi)/i], ["galbijjim", /갈비찜|찜갈비|galbi-?jjim/i], ["galbi", /갈비|galbi/i],
  ["heukdwaeji", /흑돼지|흑돈|흑오겹|흑\s?모둠|근고기|돔베고기|black pork|黑猪|黒豚/i], ["samgyeop", /삼겹|목살|오겹|항정|가브리|samgyeop|pork belly/i], ["bossam", /보쌈|수육|bossam/i], ["jokbal", /족발|jokbal/i], ["jeyuk", /제육|두루치기|돼지\s?(?:불백|주물럭)|불백|주물럭|오삼불고기/], ["bulgogi", /불고기|bulgogi/i], ["gopchang", /곱창|막창|대창|양대창|특양|양구이|gopchang|makchang|tripe/i], ["yukhoe", /육회|육사시미|뭉티기|생고기회/], ["beefbbq", /차돌|등심|안심(?!식)|채끝|갈빗?살|부채살|토시살|소고기|쇠고기|우대갈비/, 1],
  ["mulhoe", /물회|mulhoe/i], ["gejang", /게장|gejang/i], ["crab", /대게|홍게|꽃게|킹크랩|게찜|게탕|크랩|daegae|\bcrab/i], ["lobster", /랍스[터타]|바닷가재|lobster/i], ["unagi", /장어\s?덮밥|히츠마부시|우나[기동]/], ["kkomjang", /꼼장어|곰장어|먹장어|kkomjangeo|gomjangeo/i], ["eel", /장어|아나고|\beel\b/i], ["nakji", /낙지|낙곱새|낙새|nakji/i], ["jukkumi", /[쭈주]꾸미|jjukkumi|webfoot/i], ["squid", /오징어|한치|squid/i], ["octopus", /문어|octopus/i], ["galchi", /(?<!자)갈치\s?(?:조림|구이|국|찜)?|galchi|cutlass/i], ["godeungeo", /고등어\s?(?:조림|구이|찜|회)?|mackerel/i], ["jogae", /조개|가리비|clam/i], ["agu", /아[구귀]\s?(?:찜|탕|수육|불고기)?|monkfish/i], ["oyster", /굴(?=[국밥전구보찜]|\s?요리)|석화|oyster/i], ["shrimp", /새우|대하|shrimp|prawn/i], ["seongge", /성게|sea urchin/i], ["fishgrill", /생선\s?(?:구이|모듬|모둠|정식)|옥돔|굴비|가자미|삼치|갈삼구이|화덕생선|grilled fish/i], ["jorim", /(?:생선|갈치|우럭|가오리|병어|도치|장치|쥐치)?\s?조림|(?:가오리|생선|우럭|병어|민어|갈치)찜/], ["haenyeo", /해녀|haenyeo/i],
  ["juk", /전복죽|깅이죽|잣죽|호박죽|본죽|(?<=[가-힣])죽(?=[^가-힣]|$)/], ["sotbap", /솥밥|돌솥(?!비빔)|영양밥|가마솥밥/], ["abalone", /전복|abalone/i], ["haemul", /해물\s?(?:탕|찜|뚝배기|전골)|해천탕|조개탕|연포탕/], ["soup", /뚝배기/, 1], ["haemul", /해신탕/], ["seafood", /해물|해산물|꼬막|재첩|멍게|소라|seafood|海鲜|海鮮/i, 1],
  ["hoe", /횟집|(?<=[가-힣]{2})회집|횟|회센[타터]|회타운|회포장|활어|막회|세꼬시|자연산|모[듬둠]\s?회|방어(?!진)|도다리|광어|우럭|돔(?=회|$)|감성돔|숙성회|(?<=[가-힣]{0,6})(?<![상연협교총집육사대])회(?=$|[(\s,/&])|hoetjip|raw fish|sashimi restaurant|生鱼片/i],
  ["milmyeon", /밀면|milmyeon/i], ["makguksu", /막국수|makguksu/i], ["gogiguksu", /고기\s?국수|돔베국수/], ["kongguksu", /콩국수|콩국|서리태/], ["kalguksu", /칼국수|칼제비|kalguksu/i], ["sujebi", /수제비|옹심이/], ["ramyeon", /해물라면|문어라면|(?<!돈코츠)(?<!미소)라면|ramyeon/], ["naengmyeon", /냉면|면옥|naengmyeon|冷面|冷麺/i], ["pho", /쌀국수|\bpho\b|퍼보|フォー/i], ["memil", /메밀|모밀|memil/i], ["guksu", /국수|국시|온면|소면|잔치국|guksu|gooksoo/i],
  ["gukbap", /국밥|gukbap|汤饭/i], ["shabu", /샤[브부]|shabu/i], ["sukiyaki", /스[끼키]야[끼키]|sukiyaki/i], ["jeongol", /전골|찌개|짜글이|어복쟁반|두부탕|버섯탕|어탕|jjigae/i],
  ["hanjeongsik", /한정식|진어별만찬|hanjeongsik|韩定食|韓定食/i], ["royal", /궁중|수라/], ["temple", /사찰|채식|비건|발우|베지테리언|vegan|vegetarian/i], ["ssambap", /쌈밥|쌈정식|우렁쌈|ssambap/i], ["boribap", /보리밥|꽁보리/], ["bibimbap", /비빔밥|골동반|bibimbap/i], ["sundubu", /순두부|초두부|sundubu/i], ["dubu", /두부|콩비지|비지찌개/, 1], ["sanchae", /산채|곰취|(?<!콩)나물|곤드레|버섯|능이|더덕/], ["baekban", /백반|가정식|집밥|기사식당|밥상|home.?style/i, 1], ["jeongsik", /정식(?!당)|한상|반상|소반/, 1],
  ["tteokbokki", /떡볶이|떡뽁이|떡복이|떡볶기|tteok-?bokki/i], ["gimbap", /김밥|충무김|gimbap|kimbap|紫菜包饭|キンパ/i], ["dimsum", /딤섬|샤오롱|소[룡롱]포|하가우|샤오마이|dim ?sum/i], ["mandu", /만두|만둣|편수|완당|mandu\b|dumpling/i], ["sundae", /순대|sundae/i], ["eomuk", /어묵|오뎅|고로케|eomuk|fish ?cake/i], ["toast", /토스트/], ["twigim", /튀김(?!우동|덮밥)/], ["bunsik", /분식|bunsik/i],
  ["jeon", /전집|빈대떡|녹두전|파전|부침개|감자전|육전|배추전|부추전|지짐|모[듬둠]전|김치전|해물전|메밀전|pajeon|\bjeon\b/i], ["muk", /묵집|묵밥|묵사발|도토리/], ["hongeo", /홍어|홍탁/], ["golbaengi", /골뱅이|golbaeng/i],
  // 일식
  ["omakase", /오마카세|omakase/i], ["tuna", /참치|tuna/i], ["sushi", /스시|초밥|\bsushi|寿司|鮨/i], ["sashimi", /사시미|sashimi/i], ["okonomi", /오[꼬코]노미|타[코꼬]야[끼키]|몬자|okonomi|takoyaki/i], ["yakiniku", /야키니쿠|니쿠야|yakiniku/i], ["yakitori", /야[끼키]토리|꼬치(?!구이집)|쿠시|yakitori/i],
  ["ramen", /라멘|츠케|마제|돈코츠|미소라면|쇼유|시오라|탄탄멘|\bramen|ラーメン/i], ["udon", /우동|udon/i], ["soba", /(?<!에스프레|시술)소바|\bsoba/i], ["tendon", /텐동|덴푸라|텐푸라|tempura|tendon/i], ["tonkatsu", /돈[까가]스|돈까츠|돈카츠|(?<=[심치])까스|[카가규]츠(?!동)|tonkatsu|\bkatsu/i], ["donburi", /돈부리|규동|카츠동|사케동|카이센동|텐쿠|가츠동|덮밥|[가-힣]+동(?=[(\s,/&]|$)(?<=[연장규]어동|사케동)|donburi/i], ["jcurry", /카레|curry rice/i], ["hambak", /함[박바][그스]?(?:스테이크)?|함바그|햄버그/],
  // 중식
  ["beefnoodle", /우육[면탕]|란주|beef noodle/i], ["mala", /마라(?!도|톤|케)|麻辣|\bmala/i], ["hotpot", /훠궈|hot ?pot|火锅/i], ["jjajang", /짜장|자장|간짜장|jjajang/i], ["jjamppong", /짬뽕|jjamppong/i], ["jjajang", /볶음밥(?=.*(?:탕수|짬뽕))/],
  // 다른 나라
  ["pizza", /피자|마르게리|콰트로|pizza|披萨|ピザ/i], ["risotto", /리[조소]또|risotto/i], ["pasta", /파스타|스파게[티띠]|라자냐|뇨[끼키]|까르보나라|라구|봉골레|알리오|탈리아|링귀[네니]|부카티니|pasta|spaghetti/i], ["burger", /버거|burger|汉堡/i], ["steak", /스테이크|티본|토마호크|steak/i], ["usbbq", /브리스[킷켓]|텍사스|스모크|풀드포크|폭립|빽립|바베큐플래터|smokehouse|texas/i], ["hotdog", /핫도그|hot ?dog/i], ["crepe", /크레페|갈레트|crêpe|crepe/i], ["paella", /[빠파]에[야리]|타파스|감바스|paella|tapas/i], ["omurice", /오므라이스|오므/], ["taco", /타코|부리또|브리또|퀘사디야|나초|\btacos?\b|burrito/i], ["bunbo", /분짜|반미(?![가-힣])|분보|짜조|월남쌈|bun ?cha|banh ?mi/i], ["padthai", /팟타이|[똠톰][얌양]|뿌팟|쏨땀|pad ?thai|tom ?yum/i], ["curry", /(?<!이)커리(?!큘)|마살라|\bcurry/i], ["kebab", /케밥|kebab/i], ["poke", /포케|\bpoke\b/i], ["sandwich", /샌드위치|파니니|잠봉|바게트|sandwich/i], ["salad", /샐러드|salad/i], ["steak", /립아이|채끝스/],
  // 재료·굽는 법
  ["porkbbq", /갈매기살|뒷고기|한돈/], ["porkbbq", /돼지|돈가(?![가-힣]*스)|통돈|\bpork/i, 1], ["hanwoo", /한우|하누(?=정|가|촌|마을|$)|hanwoo|韩牛/i, 1], ["beefbbq", /\bbeef|소갈비/i, 1], ["bbq", /숯불|구이|화로|고깃|(?<!물)고기|생고기|정육|바[베비]큐|철판|주먹구이|직화|bbq|barbecue|\bgrill|烤肉|焼肉/i, 1], ["seafood", /수산|어촌|생선|바다(?=식당|횟|장)|\bfish\b/i, 1], ["poultry", /닭|鸡|鶏/, 1], ["tteok", /떡(?=집|방|카페|공방|$|[\s,])|찹쌀떡|오메기|인절미|가래떡|병과|백설기|rice cake/i],
  // 나라
  ["chinese", /중화|중국|중식|대만|홍콩|반점|차이나|북경|베이징|상하이|상해|쓰촨|시추안|사천|chinese|taiwan|hong ?kong|sichuan|中餐|中華|四川/i, 2], ["italian", /이탈리|이태리|트라토리아|오스테리아|리스토란테|trattoria|osteria|ristorante|italia|意大利|イタリア/i, 2], ["french", /프렌치|프랑스|브라세리|\bfrench|\bfrance|brasserie|法国|フランス/i, 2], ["spanish", /스페인|spanish|\bspain/i, 2], ["american", /미국|아메리칸|다이너(?!스티)|american|\bdiner\b/i, 2], ["mexican", /멕시코|멕시칸|mexic/i, 2],
  ["vietnamese", /베트남|월남|사이공|하노이|호치민|다낭|호이안|vietnam|saigon|hanoi|越南|ベトナム/i, 2], ["thai", /(?<![가-힣])타이(?=\s|$|음식|펍)|태국|방콕|치앙마이|소이연남|\bthai|bangkok|泰国|タイ料理/i, 2], ["indian", /인도(?!네)|네팔|에베레스트|뉴델리|델리인디아|봄베이|인디안(?!썸머)|\bindia|\bdelhi|nepal|印度|インド/i, 2], ["mideast", /[허후홈훔]무스|허머스|팔라펠|타볼라|터키|튀르키예|할랄|모로코|중동(?=\s?음식)|아라비|아랍|이집트|레바논|페르시|이스탄불|아살람|halal|turkish|\barab|lebanes|moroc|persian/i, 2],
  ["buffet", /뷔페|buffet/i, 2], ["world", /인도네시아|말레이|싱가포르|필리핀|미얀마|동남아|아시안|우즈벡|사마르칸트|몽골|러시아|독일|브라질|페루|그리스|아프리카|에티오피아|\basian|uzbek|mongol|russia|german|\bgreek|brazil|\bperu|africa|singapore/i, 2], ["japanese", /이자카야|일본|일식(?!당)|izakaya|japanese|日本料理|日料|和食/i, 2], ["western", /경양식|서양식|(?<![가-힣])양식|지중해|레스토랑|비스트로|western|bistro/i, 2], ["korean", /한식|코리안|korean/i, 2],
  // 카페
  ["bakery", /베이커리|브레드|제과|과자점|명과|식빵|베이킹|베이크|파[티띠]세리|블랑제|바게뜨|(?<!점)빵|bakery|\bbread|boulangerie|patisserie|pâtisserie|\bbake|\bbaking|面包|ベーカリー|パン/i, 0], ["dessert", /디저트|스위츠|푸딩|파르페|요거트|요거볼|크림라벨|dessert|sweets|pudding|甜品|スイーツ/i, 0], ["tea", /찻집|다원(?!빌|식당)|차마시|(?<!삼)다도(?!해)|티하우스|티룸|티테라피|\btea\b|teahouse|茶馆|茶屋/i, 0], ["coffee", /카페|까페|커피|로스터|다방|에스프레소|아메리카노|라[떼테]|카푸치노|플랫\s?화이트|콜드브루|모카|코르타도|coffee|caf[eé]|roaster|espresso|latte|咖啡|カフェ|コーヒー/i, 3],
];

/** 글 한 토막에서 음식 찾기 → [{ id, at, lv }] */
function scan(word) {
  let s = word;
  const out = [];
  for (const [id, re, lv = 0] of R)
    for (let m; (m = re.exec(s)); ) {
      if (!m[0]) break;
      out.push({ id, at: m.index + m[0].length, lv });
      s = s.slice(0, m.index) + "\u0001".repeat(m[0].length) + s.slice(m.index + m[0].length);
    }
  return out.sort((a, b) => a.at - b.at);
}
// 두 낱말로 띄어 쓴 요리 이름은 붙임 (돼지 국밥 → 돼지국밥)
const JOIN = /(돼지|소머리|소고기|콩나물|순대|굴|닭|고기|해물|생선|김치|된장|부대|갈비|메밀|냉|비빔|매운|왕|손) (국밥|국수|찌개|탕|찜|구이|조림|갈비|불고기|칼국수|전골|한마리|한 마리|볶음탕|만두|냉면|막국수|김밥|돈까스|돈가스)/g;
/** 글 → 음식 차례대로 (첫째가 주요리). 이름은 낱말마다, 메뉴는 쉼표로 나눈 것마다 맨 뒤에 나온 요리 이름. 한국어가 아니면 통째로 */
function dishes(text, ok = () => true, split = /[\s,，·ㆍ/&＆+|]+|과 |와 /) {
  const t = String(text || "").normalize("NFC").replace(JOIN, "$1$2");
  if (!t.trim()) return [];
  const words = /[가-힣]/.test(t) ? t.replace(/[()[\]（）{}]/g, " / ").split(split) : [t];
  const hits = [];
  words.forEach((w, i) => {
    const f = scan(w).filter((x) => ok(x.id));
    const best = Math.min(...f.map((x) => x.lv));
    const head = f.filter((x) => x.lv === best).pop();
    if (head) hits.push({ ...head, i });
  });
  hits.sort((a, b) => a.lv - b.lv || a.i - b.i);
  const seen = new Set();
  return hits.filter((h) => !seen.has(h.id) && seen.add(h.id));
}
const MENU = /[,，·ㆍ/&＆+|\n]+| - /;

/** 상가정보 업종(소분류) → 요리나 갈래. 여기 없는 업종(구내식당·뷔페 등)은 모름, 주점은 아래 barKinds */
const SHOP = {
  "백반/한정식": "baekban", "족발/보쌈": "jokbal", "전/부침개": "jeon", "기타 한식 음식점": "korean",
  "돼지고기 구이/찜": "porkbbq", "소고기 구이/찜": "beefbbq", "곱창 전골/구이": "gopchang",
  횟집: "hoe", "해산물 구이/찜": "seafood", "복 요리 전문": "bok",
  "국수/칼국수": "guksu", "냉면/밀면": "naengmyeon", "국/탕/찌개류": "soup",
  "김밥/만두/분식": "bunsik", 치킨: "chicken", "닭/오리고기 구이/찜": "poultry",
  "일식 회/초밥": "jsushi", "일식 면 요리": "jnoodle", "일식 카레/돈가스/덮밥": "jrice", "기타 일식 음식점": "japanese",
  중국집: "chinese", "마라탕/훠궈": "mala",
  피자: "pizza", 버거: "burger", 경양식: "western", "파스타/스테이크": "western", 패밀리레스토랑: "western", "기타 서양식 음식점": "western", "토스트/샌드위치/샐러드": "sandwich",
  "베트남식 전문": "vietnamese", "기타 동남아식 전문": "world", "분류 안된 외국식 음식점": "world",
  카페: "coffee", "빵/도넛": "bakery", "떡/한과": "tteok", "아이스크림/빙수": "dessert",
};
export const shopKind = (kind) => SHOP[kind];
/** 관광공사 분류 코드(lclsSystm3) → 갈래. 앞에서부터 맞는 것 */
const TOUR = [["FD01", "korean"], ["FD0201", "chinese"], ["FD0202", "japanese"], ["FD0203", "western"], ["FD0204", "world"], ["FD0206", "mideast"], ["FD0301", "bakery"], ["FD0302", "american"], ["FD0303", "chicken"], ["FD0304", "bunsik"], ["FD0502", "tea"], ["FD0503", "dessert"], ["FD05", "coffee"], ["A05020100", "korean"], ["A05020200", "western"], ["A05020300", "japanese"], ["A05020400", "chinese"], ["A05020700", "world"], ["A05020900", "coffee"]];
export const tourKind = (code) => TOUR.find(([k]) => String(code || "").startsWith(k))?.[1];
/** OSM cuisine·shop 태그 값 → 갈래 */
const OSM = [
  [/^(bakery|bread)$/, "bakery"], [/^bagel$/, "bagel"], [/^(pastry|confectionery|dessert)$/, "dessert"], [/ice_cream|frozen_yogurt/, "gelato"], [/^cake$/, "cake"], [/donut/, "donut"], [/waffle/, "waffle"], [/^chocolate$/, "choco"], [/bubble_tea/, "milktea"], [/^tea$/, "tea"], [/^(coffee_shop|cafe|coffee)$/, "coffee"],
  [/sushi/, "sushi"], [/ramen/, "ramen"], [/udon/, "udon"], [/soba/, "soba"], [/tonkatsu/, "tonkatsu"], [/donburi|beef_bowl/, "donburi"], [/yakitori/, "yakitori"], [/japanese|teppan/, "japanese"], [/dumpling/, "mandu"], [/hot_?pot/, "hotpot"], [/chinese|mala|taiwan|cantonese/, "chinese"],
  [/vietnam/, "vietnamese"], [/thai/, "thai"], [/indian(?!oc)|nepal|curry/, "indian"], [/kebab/, "kebab"], [/turkish|arab|leban|jordan|middle_east|syrian|egypt|morocc|persian|falafel/, "mideast"], [/taco/, "taco"], [/mexic|tex-mex/, "mexican"],
  [/buffet/, "buffet"], [/pizza/, "pizza"], [/pasta/, "pasta"], [/italian/, "italian"], [/crepe/, "crepe"], [/french|bistro/, "french"], [/spanish|tapas/, "spanish"], [/burger/, "burger"], [/steak/, "steak"], [/hot_dog/, "hotdog"], [/american|diner/, "american"], [/fine_dining/, "fine"], [/sandwich/, "sandwich"], [/brunch|breakfast/, "brunch"], [/salad/, "salad"], [/western|european|mediterr|british/, "western"],
  [/asian|african|nigeri|german|greek|uzbek|russian|indones|brazil|australian/, "world"], [/fried_chicken/, "chicken"], [/chicken|duck/, "poultry"], [/gopchang/, "gopchang"], [/barbecue|bbq|grill/, "bbq"], [/seafood|fish|sashimi|crab|oyster/, "seafood"], [/gukbap/, "gukbap"], [/soup|stew/, "soup"], [/noodle|naengmyeon|guksu/, "noodle"], [/snack|bunsik|fast_food/, "bunsik"], [/korean|regional|local/, "korean"],
];
// ───────── 술집 (지도 '🍺 술집·바' 칩, scripts/build-bars.mjs)
/** 이름에 적힌 술집 종류. 앞에서부터 — 여럿이면 앞의 것이 주종 (수제맥주 펍 = 수제맥주) */
const BAR = [
  ["craft", /수제\s?맥주|크래프트(?!지)|\bcraft|브[루류]어리|브루잉|브루하우스|브루펍|\bbrew|탭\s?룸|탭\s?하우스|\btap ?(?:room|house|s\b)|에일(?=$|\s|[가-힣]*[점바펍]|웍스|크루|당)|\bales?\b|비어컴퍼니|beer company|맥주양조|精酿|クラフトビール/i],
  ["makgeolli", /막걸리|막걸[이리]|동동주|탁주|(?<!와인)주막|makgeolli|米酒|マッコリ/i],
  ["tradliquor", /전통주|우리\s?술|민속주|한국술|증류소|술도가|전통술|전통주점|우리술방|소주\s?양조|traditional liquor|伝統酒/i],
  ["sake", /사케|니혼슈|일본술|\bsake\b/i],
  ["izakaya", /이자카야|이자까야|izakaya|居酒屋|오뎅\s?바|어묵\s?바|로바타|쿠시야키|쿠시아게|야키토리|꼬치\s?주점/i],
  ["pocha", /포차(?!이나|돌)|포장마차|실내마차|pocha|布帐马车|ポチャ/i],
  ["wine", /와인|\bwines?\b|비노(?!스)|\bvino\b|\bvin\b|샴페인|champagne|葡萄酒|ワイン/i],
  ["whisky", /위스키|whisk|싱글\s?몰트|몰트(?=$|\s|바|하우스)|\bmalt|버번|bourbon|하이볼|highball/i],
  ["cocktailbar", /칵테일|cocktail|스피크이지|speakeasy|믹솔로지|mixology|진토닉|데킬라|테킬라|tequila|메즈칼|鸡尾酒|カクテル/i],
  ["jazz", /재즈|\bjazz|블루스|\bblues\b|라이브\s?(?:바|펍|클럽|하우스)|live ?(?:bar|pub|club|house)/i],
  ["lp", /\blp\b|엘피|바이닐|비닐바|vinyl|레코드|\brecords?\b|뮤직\s?(?:바|펍)|music ?(?:bar|pub)|음악다방/i],
  ["rooftop", /루프\s?[탑톱]|roof ?top|스카이\s?(?:라운지|바|펍)|sky ?(?:lounge|bar)/i],
  ["pub", /펍(?=$|[^가-힣]|&|앤|[가-힣]*점$)|\bpubs?\b|아이리[쉬시]|\birish|\btavern/i],
  ["hof", /호프(?!만|집게)|생맥|맥주|맥줏집|비어(?=$|\s|가든|홀|하우스|스테이션|팩토리|펍|[가-힣]*점$)|\bbeer|\bhof\b|치맥|啤酒|ビール/i],
];
/** 요리 이름이 없으면 식당 자료에 있어도 술집으로 볼 만큼 뚜렷한 말 */
const BAR_WORD = /포차(?!이나|돌)|포장마차|이자카야|이자까야|선술집|술집|(?<![제전광원경진충청파양여상나영공성])주점(?!부리)|와인주막|호프|생맥|맥주|막걸리|펍(?=$|\s|[가-힣]*점$)|와인\s?바|칵테일|위스키|사케\s?바|오뎅\s?바|브[루류]어리|브루잉|탭\s?룸|탭\s?하우스|재즈\s?바|lp\s?바|엘피\s?바|뮤직\s?바|루프탑\s?바|izakaya|\bpub\b|brewery|brewing|tap ?room|(?:wine|cocktail|whisk[e]?y|jazz|lp|music|rooftop|sky) ?bar/i;
export const barShop = (kind) => /요리 주점|맥주 전문/.test(kind || "");
/**
 * 술집 종류: 가게 이름 → OSM 태그(microbrewery·pub) → 상가정보 업종(생맥주 전문). 모르면 '주점·바'
 * @param {{ names?: string[], shop?: string, osm?: string }} p @returns {string} "craft,pub" — 첫째가 주종, 셋까지
 */
export function barKinds({ names = [], shop = "", osm = "" }) {
  const text = names.filter(Boolean).join(" / ").normalize("NFC");
  const hit = BAR.filter(([, re]) => re.test(text)).map(([id]) => id);
  const tags = String(osm).toLowerCase().split(/[;,]/).map((x) => x.trim());
  if (tags.includes("microbrewery") || tags.includes("brewery")) hit.unshift("craft");
  if (!hit.length && tags.includes("izakaya")) hit.push("izakaya");
  if (!hit.length && tags.includes("biergarten")) hit.push("hof");
  if (!hit.length && tags.includes("pub")) hit.push("pub");
  if (!hit.length && /맥주/.test(shop)) hit.push("hof");
  // 수제맥주·펍이면 '맥주'라는 말은 군더더기
  const out = [...new Set(hit)].filter((x) => x !== "hof" || !hit.some((y) => y === "craft" || y === "pub" || y === "whisky"));
  return out.slice(0, 3).join(",") || "tavern";
}

/** 이름만으로는 알 수 없는 이름난 집 (띄어쓴 '○○점'은 떼고 견줌) */
const KNOWN = {
  계향각: "chinese", 진진: "chinese", 팔선: "chinese", 호빈: "chinese", 송죽장: "chinese", 한일관: "bulgogi", "㈜한일관": "bulgogi", 남영돈: "porkbbq", 신안촌: "nakji", 애플하우스: "tteokbokki", 은행골: "sushi",
};
/** 요리는 몰라도 상호가 한식집인 곳 (부산식당·하동집·용금옥·할매…). 중국집일 수 있는 ○○장·○○루·○○각은 넣지 않음 */
const KOREAN_NAME = /식당|밥상|밥집|회관|가든|할매|할머니|할머님|원조|가마솥|시골|토속|향토|고향|주막|종가|[가-힣]{2}(집|옥|네)(?=\s|$|[가-힣]*점$)/;
/** 명단의 메뉴 글자에만: 나라를 못 정하는 고급 요리 */
const FINE = /^(컨템퍼러리|이노베이티브|모던 퀴진)/;

// 관광공사가 정한 나라: 메뉴 글자만으로 다른 나라로 보지 않게 (탄두리치킨 집을 한식 치킨집으로 보던 것)
const WITHIN = { chinese: ["chinese"], japanese: ["japanese"], western: ["western", "italian", "french", "american", "spanish", "mexican", "fine"], american: ["american", "western", "italian", "french"], world: ["world", "vietnamese", "thai", "indian", "mideast", "mexican", "chinese", "spanish"], mideast: ["mideast"] };
const VAGUE = ["chicken", "salad", "sandwich", "steak", "burger", "jeongsik", "shrimp", "lamb"]; // 어느 나라 식당에나 있는 메뉴
const BROAD = ["western", "world"]; // 나라까지는 모르는 넓은 갈래
const RAW = ["porkbbq", "beefbbq", "hanwoo", "dubu", "baekban", "jeongsik"]; // 다른 요리 이름이 있으면 뒤로

/**
 * @param {{ names?: string[], menu?: string, cu?: string, shop?: string, code?: string, osm?: string, cafe?: boolean }} p
 *   names 가게 이름 (한국어 먼저. 중국어·일본어 이름은 우리가 옮긴 말일 수 있어 다른 것이 없을 때만 넣을 것)
 *   cu 공식 명단이 적은 요리 (미쉐린 '국수'·'프렌치') — 이름보다 이것이 먼저
 *   menu 관광공사 대표 메뉴·명단의 메뉴 · shop 상가정보 소분류 · code 관광공사 분류 코드 · osm cuisine/shop 태그 · cafe 이미 카페로 아는 곳 · bar 이미 술집으로 아는 곳
 * @returns {string | undefined} "dwaejigukbap,bossam" — 첫째가 주요리(모르면 묶음·나라), 셋까지
 */
export function foodKinds({ names = [], menu = "", cu = "", shop = "", code = "", osm = "", cafe = false, bar = false }) {
  if (bar) return barKinds({ names, shop, osm });
  if (cu) {
    if (FINE.test(cu)) return "fine";
    const said = dishes(cu, undefined, MENU);
    if (said.length) {
      const own = (foodKinds({ names, shop }) ?? "").split(",").filter((x) => x && isDish(x) && groupOf(x) === groupOf(said[0].id));
      return [...new Set([...said.map((x) => x.id).filter(isDish), ...own])].slice(0, 3).join(",") || said[0].id;
    }
  }
  const known1 = KNOWN[String(names[0] ?? "").replace(/\s+\S+점$/, "").trim()];
  if (known1) return known1;
  const byCode = tourKind(code);
  if (isCafe(byCode)) cafe = true;
  const ok = cafe ? isCafe : undefined;
  const [ko, ...other] = names.filter(Boolean);
  const m = FINE.test(menu) ? [{ id: "fine", lv: 2 }] : dishes(menu, ok, MENU);
  let name = dishes(ko, ok);
  if (!name.length && !m.some((x) => x.lv < 2)) for (const n of other) if ((name = dishes(n, ok)).length) break;
  const tags = String(osm).toLowerCase().split(/[;,]/).map((o) => OSM.find(([re]) => re.test(o.trim()))?.[1]);
  // 요리 이름은 없고 술집이라는 말(포차·이자카야·호프)이나 술집 업종이면 술집으로 (치킨호프·골뱅이집은 먹거리 그대로)
  const said = /[가-힣]/.test(ko ?? "") ? [ko] : names, word = BAR_WORD.test(said.join(" / ")), barCode = /^FD04/.test(String(code)); // 외국어 이름은 우리가 옮긴 말일 수 있음
  const cook = name.some((x) => x.lv === 0) || (!(barCode && word) && m.some((x) => x.lv === 0));
  if (!cafe && !cook && !/유흥/.test(shop) && (word || barCode || (barShop(shop) && !osm && !KOREAN_NAME.test(ko ?? "") && !name.length))) return barKinds({ names: said, shop, osm });
  const rest = [shopKind(shop), byCode, ...tags].filter((k) => k && (!cafe || isCafe(k)));
  const top = name[0], sure = top?.lv === 0;
  const all = sure
    ? [...name.filter((x) => x.lv === 0), ...m].map((x) => x.id)
    : [...m.filter((x) => x.lv < 2), ...name, ...m].map((x) => x.id).concat(rest); // 재료·나라 이름뿐이면 메뉴·업종으로 더 또렷하게
  if (cafe) all.push("coffee");
  if (!all.length) return KOREAN_NAME.test(ko ?? "") ? "korean" : undefined;

  // 어느 나라(카페면 카페의 어느 갈래)인지
  let g = groupOf(sure || (top && top.lv < 3) ? top.id : all[0]);
  if (!sure && !cafe) {
    const may = WITHIN[byCode], menuOnly = !top || top.lv === 3;
    // '그 밖의 나라'로 적힌 곳은 분류가 틀린 데가 있어(평가옥) 메뉴가 뚜렷하면 메뉴로
    if (may && menuOnly && !may.includes(g) && (byCode !== "world" || VAGUE.includes(all[0]))) g = byCode;
    else if (byCode && !isCafe(byCode) && menuOnly && isCafe(g)) g = groupOf(byCode); // 식당인데 메뉴에 커피가 먼저 적힌 곳
    if (BROAD.includes(g)) g = groupOf(all.find((x) => !BROAD.includes(groupOf(x)) && !isCafe(x) && (!may || may.includes(groupOf(x))) && groupOf(x) !== "korean") ?? g);
  }
  if (g === "chinese") all.splice(0, all.length, ...all.map((x) => (x === "mandu" ? "cmandu" : x)));
  const same = [...new Set(all)].filter((x) => groupOf(x) === g || (isCafe(x) && isCafe(g)));
  const known = same.filter(isDish), clear = known.filter((x) => !RAW.includes(x));
  if (!known.length) return same.find((x) => x in KINDS) ?? same[0] ?? g;
  // 카페는 갈래(베이커리·찻집)가 맨 앞에 확실하면 그대로 두고 그 뒤에 메뉴
  if (cafe && !isDish(same[0]) && same[0] !== "coffee") return [same[0], ...known.filter((x) => groupOf(x) === same[0])].slice(0, 3).join(",");
  if (cafe && same[0] === "coffee") return ["coffee", ...known].slice(0, 3).join(",");
  return (clear.length ? [...clear, ...(clear.length < 2 ? known.filter((x) => ["hanwoo", "baekban"].includes(x) && kindOf(x) !== kindOf(clear[0])) : [])] : known).slice(0, 3).join(",");
}
