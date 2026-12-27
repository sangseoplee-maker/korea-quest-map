// 게시판에 처음부터 있는 예시 글 (4개 언어). 화면에 늘 '예시'라고 적힘. 실제 가게 이름은 쓰지 않음(시장·동네·명소만).
// 여기 적은 사실(쉬는 날·예약·들어갈 수 있는 시간)은 누구에게나 도움이 되도록 맞는 것만: 바뀌면 고칠 것
import type { Locale } from "./i18n";
import type { ProtoPost } from "./protoData";

const LI: Record<Locale, number> = { ko: 0, en: 1, zh: 2, ja: 3 };
/** "한국어|English|中文|日本語" */
type Q = string;
type Seed = Omit<ProtoPost, "title" | "body" | "comments" | "at" | "days" | "cost" | "ate" | "when" | "meetAt" | "kind"> & {
  ago: number; // 몇 분 전
  t: Q;
  b: Q;
  re?: [who: string, flag: string, ago: number, text: Q][];
  days?: [id: string, ko: string, note: Q][][];
  cost?: Q;
  ate?: Q;
  /** 모임: 며칠 뒤 몇 시 */
  in?: [days: number, hour: number];
  meetAt?: Q;
};

const H = 60, D = 1440;
const S: Seed[] = [
  // ── 여행기
  {
    id: "b-t1", board: "trip", sub: "solo", area: "gyeongbok", placeId: "gyeongbokgung", placeName: "경복궁", author: "지수", flag: "🇰🇷", likes: 41, ago: 9 * H,
    t: "혼자 걸은 종로 하루|A day alone in old Seoul|一个人走过的钟路一天|ひとりで歩いた鍾路の一日",
    b: "지하철 한 번 타고 나머지는 다 걸었어요. 궁에서 시작하면 점심때 딱 시장에 닿아요.|One subway ride, and I walked the rest. Start at the palace and you reach the market right at lunchtime.|只坐了一次地铁，其余都是走路。从宫殿出发，正好中午走到市场。|地下鉄に乗ったのは一度だけ、あとは全部歩きました。宮殿から始めると、ちょうどお昼に市場に着きます。",
    cost: "하루 6만 원쯤|About ₩60,000|一天约6万韩元|1日6万ウォンくらい",
    days: [[
      ["gyeongbokgung", "경복궁", "문 여는 시간에 가면 마당이 비어 있어요|Go at opening time and the courtyards are empty|开门时去，庭院几乎没人|開門直後は庭が空いています"],
      ["tongin-market", "통인시장", "조금씩 여러 가지로 점심|Small bites of many things for lunch|每样来一点当午饭|少しずついろいろでお昼"],
      ["seochon", "서촌", "골목 안쪽 카페에서 한 시간 쉬었어요|Rested an hour in a café down an alley|在小巷里的咖啡馆歇了一小时|路地のカフェで1時間休憩"],
      ["bukchon", "북촌 한옥마을", "사는 분들이 계시니 조용히 걸었어요|People live here, so I kept quiet|这里有居民，要安静地走|住んでいる方がいるので静かに歩きました"],
      ["cheonggye-plaza", "청계광장", "해 지고 물가를 따라 걸으며 끝|Ended with a walk by the stream after dark|天黑后沿着溪边散步收尾|日が沈んでから川沿いを歩いて終わり"],
    ]],
    re: [["Lucas", "🇫🇷", 5 * H, "이 순서대로 걸었는데 정말 편했어요|I followed this order and it was easy|照这个顺序走，真的很轻松|この順番で歩いたら本当に楽でした"]],
  },
  {
    id: "b-t2", board: "trip", sub: "two", area: "haeundae", placeId: "haeundae-beach", placeName: "해운대해수욕장", author: "Emma", flag: "🇬🇧", likes: 28, ago: 2 * D,
    t: "둘이 다녀온 부산 1박 2일|Two days in Busan for two|两个人的釜山两天一夜|ふたりで釜山1泊2日",
    b: "첫날은 동쪽 바다, 둘째 날은 남포동 쪽으로 나눴더니 버스를 덜 탔어요.|East coast on day one, the Nampo side on day two. That cut down on buses.|第一天东边海岸，第二天南浦洞一带，少坐了很多公交。|1日目は東の海、2日目は南浦洞側と分けたら、バスの移動が減りました。",
    cost: "둘이 28만 원쯤, 숙소 빼고|About ₩280,000 for two, without the room|两人约28万韩元，不含住宿|ふたりで28万ウォンくらい、宿代は別",
    days: [
      [
        ["haeundae-beach", "해운대해수욕장", "아침 바다가 가장 조용했어요|The beach was quietest in the morning|早上的海最安静|朝の海がいちばん静かでした"],
        ["blueline-park", "해운대 블루라인파크", "해변열차는 미리 예약하고 갔어요|We booked the beach train ahead|海岸列车提前预约了|海辺列車は予約して行きました"],
        ["gwangalli-beach", "광안리해수욕장", "밤에는 다리에 불이 켜져요|The bridge lights up at night|晚上大桥会亮灯|夜は橋に明かりがつきます"],
      ],
      [
        ["gamcheon", "감천문화마을", "위쪽 입구에서 내려오면 덜 힘들어요|Start from the top entrance and walk down|从上面的入口往下走更省力|上の入口から下りると楽です"],
        ["jagalchi", "자갈치시장", "점심은 여기서 생선구이|Grilled fish here for lunch|午饭在这里吃烤鱼|お昼はここで焼き魚"],
        ["huinnyeoul", "흰여울문화마을", "바다 옆 골목길을 따라 마무리|Finished along the lane above the sea|沿着海边小路收尾|海沿いの路地を歩いておしまい"],
      ],
    ],
  },
  {
    id: "b-t3", board: "trip", sub: "family", area: "seongsan", placeId: "seongsan-ilchulbong", placeName: "성산일출봉", author: "하늘", flag: "🇰🇷", likes: 19, ago: 5 * D,
    t: "아이와 제주 동쪽 하루|East Jeju in a day with a child|带孩子玩济州东部一天|子どもと済州の東側を1日で",
    b: "한 군데에 한 시간 넘게 있을 생각으로 네 곳만 넣었어요. 렌터카로 다녔습니다.|We planned only four stops so we could stay over an hour at each. We had a rental car.|只安排了四个地方，每处都能待一个多小时。我们租了车。|1か所に1時間以上いられるように4か所だけ。レンタカーで回りました。",
    cost: "입장료와 점심 9만 원쯤|About ₩90,000 for entry and lunch|门票和午饭约9万韩元|入場料とお昼で9万ウォンくらい",
    days: [[
      ["seongsan-ilchulbong", "성산일출봉", "계단이 많지만 쉬면서 올라갔어요|Lots of steps, but we rested on the way|台阶很多，边歇边爬|階段は多いけれど休みながら登りました"],
      ["seopjikoji", "섭지코지", "바람이 세니 겉옷을 챙기세요|It gets windy, bring a jacket|风很大，记得带外套|風が強いので上着を忘れずに"],
      ["woljeong-beach", "월정리해수욕장", "모래가 고와서 아이가 좋아했어요|Fine sand, a hit with our kid|沙子很细，孩子很喜欢|砂が細かくて子どもが喜びました"],
      ["bijarim", "비자림", "길이 평평해서 마지막에 걷기 좋아요|A flat path, good for the last walk|路很平，适合最后散步|道が平らで最後の散歩にぴったり"],
    ]],
  },
  // ── 맛집 후기
  {
    id: "b-f1", board: "food", sub: "market", area: "dongdaemun", placeId: "gwangjang", placeName: "광장시장", author: "도윤", flag: "🇰🇷", likes: 52, ago: 4 * H, rating: 5, won: 5000, wait: 0, solo: true,
    t: "평일 두 시에 가면 바로 앉아요|Go at 2 pm on a weekday and sit right away|平日下午两点去，马上有座|平日の2時ならすぐ座れます",
    b: "점심 손님이 빠진 뒤라 가운데 좌판에 자리가 있었어요. 한 장이 커서 혼자면 하나로 충분합니다. 현금을 조금 챙기면 편해요.|The lunch crowd had gone, so there were seats at the middle stalls. One pancake is big enough for one person. Bring a little cash.|午饭高峰过后，中间的摊位有空位。一张很大，一个人吃一张就够。带点现金更方便。|お昼のお客さんが引いたあとで、真ん中の屋台に席がありました。1枚が大きいので、ひとりなら1枚で十分。現金が少しあると便利です。",
    ate: "빈대떡 한 장|One mung bean pancake|一张绿豆煎饼|ピンデトク1枚",
    re: [["Mei", "🇨🇳", 2 * H, "혼자 가도 어색하지 않나요?|Is it fine to go alone?|一个人去会尴尬吗？|ひとりでも大丈夫ですか？"], ["도윤", "🇰🇷", 100, "혼자 온 사람이 더 많았어요|Most people there were alone|一个人来的反而更多|ひとりの人のほうが多かったです"]],
  },
  {
    id: "b-f2", board: "food", sub: "market", area: "inwangsan", placeId: "tongin-market", placeName: "통인시장", author: "Anna", flag: "🇩🇪", likes: 33, ago: D, rating: 4, won: 12000, wait: 1, solo: true,
    t: "조금씩 골라 담는 재미|Fun to pick a little of everything|每样挑一点，很有意思|少しずつ選ぶのが楽しい",
    b: "반찬 가게마다 조금씩 담아 한 끼를 만들었어요. 기름떡볶이는 맵지 않은 간장 맛도 있어요.|I built a meal from small portions at each stall. The oil tteokbokki also comes in a mild soy version.|在每家小菜店各盛一点，凑成一顿饭。油炒年糕也有不辣的酱油味。|お店ごとに少しずつ盛って1食に。油トッポッキには辛くないしょうゆ味もあります。",
    ate: "반찬 여섯 가지와 밥|Six side dishes and rice|六样小菜和米饭|おかず6種とごはん",
  },
  {
    id: "b-f3", board: "food", sub: "market", area: "abai", placeId: "sokcho-market", placeName: "속초관광수산시장", author: "Yuki", flag: "🇯🇵", likes: 21, ago: 3 * D, rating: 5, won: 15000, wait: 2, solo: false,
    t: "오징어순대는 둘이 하나면 충분|One squid sundae is plenty for two|鱿鱼米肠两个人吃一份就够|イカスンデはふたりで1つで十分",
    b: "달걀을 입혀 부쳐 줘서 따뜻할 때가 가장 맛있어요. 주말 저녁에는 줄이 길어서 30분쯤 기다렸어요.|They fry it in egg, so eat it while it's hot. On a weekend evening I waited about thirty minutes.|裹上鸡蛋现煎，趁热最好吃。周末晚上排队很长，等了大约三十分钟。|卵をつけて焼いてくれるので、熱いうちがいちばん。週末の夜は30分くらい並びました。",
    ate: "오징어순대 한 접시|A plate of squid sundae|一盘鱿鱼米肠|イカスンデ1皿",
  },
  // ── 명소 후기
  {
    id: "b-s1", board: "spot", sub: "palace", area: "gyeongbok", placeId: "changdeokgung", placeName: "창덕궁", author: "서연", flag: "🇰🇷", likes: 64, ago: 7 * H, rating: 5, stay: 2,
    t: "후원은 예약하고 가세요|Book ahead for the Secret Garden|后苑要提前预约|後苑は予約してから",
    b: "후원은 궁 입장권과 따로 사야 하고, 들어가는 시간이 정해져 있어요. 연못 앞 정자가 가장 오래 기억에 남습니다. 월요일은 쉬어요.|The garden needs its own ticket and a set entry time. The pavilion by the pond stays with you the longest. Closed on Mondays.|后苑要另外买票，而且规定入场时间。池塘前的亭子最难忘。周一休息。|後苑は宮殿とは別のチケットで、入る時間が決まっています。池の前の東屋がいちばん心に残りました。月曜は休みです。",
    re: [["Lucas", "🇫🇷", 6 * H, "비 온 다음 날이 정말 예뻤어요|It was lovely the day after rain|下过雨的第二天特别美|雨の翌日が本当にきれいでした"]],
  },
  {
    id: "b-s2", board: "spot", sub: "alley", area: "gyeongbok", placeId: "bukchon", placeName: "북촌 한옥마을", author: "Mina", flag: "🇺🇸", likes: 47, ago: D + 3 * H, rating: 4, stay: 1,
    t: "아침 10시가 가장 좋았어요|Ten in the morning was best|早上十点最好|朝10時がいちばんよかった",
    b: "사람이 사는 동네라 오후 5시부터 다음 날 아침 10시까지는 여행자가 들어갈 수 없는 골목이 있어요. 문 여는 시간에 맞춰 가면 조용히 걸을 수 있습니다.|People live here, so some lanes are closed to visitors from 5 pm to 10 am. Arrive when they open and you can walk in quiet.|这里有居民居住，有些小巷从下午五点到次日上午十点不对游客开放。刚开放时去，可以安静地走走。|人が暮らす町なので、夕方5時から翌朝10時までは観光客が入れない路地があります。開く時間に合わせて行くと静かに歩けます。",
  },
  {
    id: "b-s3", board: "spot", sub: "alley", area: "gamcheon", placeId: "gamcheon", placeName: "감천문화마을", author: "Leo", flag: "🇨🇦", likes: 30, ago: 3 * D, rating: 5, stay: 2,
    t: "위에서 내려오면 편해요|Walk it from the top down|从上往下走更轻松|上から下りると楽です",
    b: "마을버스를 타고 위쪽 입구에서 내려 골목을 따라 내려왔어요. 계단이 많으니 편한 신발을 신으세요.|I took the village bus to the top entrance and came down through the lanes. There are many steps, so wear comfortable shoes.|坐社区小巴到上面的入口，再沿小巷往下走。台阶很多，穿舒服的鞋。|マウルバスで上の入口まで行き、路地を下りました。階段が多いので歩きやすい靴で。",
  },
  {
    id: "b-s4", board: "spot", sub: "hill", area: "seongsan", placeId: "seongsan-ilchulbong", placeName: "성산일출봉", author: "하늘", flag: "🇰🇷", likes: 26, ago: 6 * D, rating: 5, stay: 1,
    t: "정상까지 30분이면 올라가요|Half an hour to the top|三十分钟就能到山顶|30分で頂上まで",
    b: "올라가는 길과 내려오는 길이 달라 붐벼도 걸을 만했어요. 해돋이를 보려면 해 뜨기 한 시간 전에는 도착하세요.|The way up and the way down are separate, so it was fine even when busy. For sunrise, arrive an hour before.|上山和下山是不同的路，人多也还好走。想看日出，请提前一小时到。|登りと下りの道が別なので、混んでいても歩けました。日の出を見るなら1時間前には着いてください。",
  },
  // ── 묻고 답하기
  {
    id: "b-q1", board: "ask", sub: "plan", area: "yongsan", placeName: "", author: "Yuki", flag: "🇯🇵", likes: 12, ago: 3 * H, ans: 0,
    t: "비 오는 날 서울에서 반나절, 어디가 좋을까요?|Half a rainy day in Seoul. Where should I go?|下雨天在首尔待半天，去哪里好？|雨の日、ソウルで半日過ごすならどこがいいですか？",
    b: "내일 비 예보예요. 지하철로 갈 수 있고 안에서 오래 있을 수 있는 곳을 찾아요.|Rain is forecast tomorrow. I'm looking for somewhere near the subway where I can stay indoors for a while.|明天预报有雨。想找地铁能到、可以在室内待久一点的地方。|明日は雨の予報です。地下鉄で行けて、屋内で長く過ごせる場所を探しています。",
    re: [
      ["도윤", "🇰🇷", 2 * H, "국립중앙박물관이요. 상설 전시는 무료이고 이촌역에서 이어져요|The National Museum of Korea. The permanent galleries are free and it connects to Ichon Station|国立中央博物馆。常设展免费，和二村站相连|国立中央博物館です。常設展は無料で、二村駅とつながっています"],
      ["Emma", "🇬🇧", 90, "코엑스도 좋아요. 도서관과 수족관이 한 건물에 있어요|COEX works too. The library and aquarium are in one building|COEX也不错，图书馆和水族馆在同一栋楼里|COEXもいいですよ。図書館と水族館が同じ建物にあります"],
    ],
  },
  {
    id: "b-q2", board: "ask", sub: "way", area: "myeongdong", placeName: "", author: "Lucas", flag: "🇫🇷", likes: 9, ago: 11 * H, ans: 0,
    t: "인천공항에서 서울역까지 뭐가 가장 편해요?|Easiest way from Incheon Airport to Seoul Station?|从仁川机场到首尔站怎么去最方便？|仁川空港からソウル駅まで、何がいちばん楽ですか？",
    b: "큰 짐이 두 개 있어요. 저녁 일곱 시쯤 도착합니다.|I have two big suitcases and land around 7 pm.|有两个大行李，晚上七点左右到。|大きな荷物が2つあり、夜7時ごろ着きます。",
    re: [["서연", "🇰🇷", 9 * H, "공항철도가 편해요. 직통열차는 서울역까지 바로 가고, 일반열차는 홍대입구역에도 서요|Take the airport railroad. The express runs straight to Seoul Station and the all-stop train also stops at Hongik Univ.|坐机场铁路最方便。直达车直接到首尔站，普通车也停弘大入口站|空港鉄道が楽です。直通列車はソウル駅まで直行、一般列車は弘大入口駅にも止まります"]],
  },
  {
    id: "b-q3", board: "ask", sub: "book", area: "gyeongbok", placeId: "gyeongbokgung", placeName: "경복궁", author: "Mei", flag: "🇨🇳", likes: 15, ago: 2 * D, ans: 0,
    t: "한복을 입으면 궁 입장료가 정말 없나요?|Is palace entry really free in a hanbok?|穿韩服进宫真的免费吗？|韓服を着ると宮殿の入場料は本当に無料ですか？",
    b: "빌려 입어도 되는지도 궁금해요.|Does a rented one count too?|租来的韩服也可以吗？|レンタルでもいいのかも知りたいです。",
    re: [["지수", "🇰🇷", 2 * D - 4 * H, "네, 빌린 한복도 돼요. 경복궁은 화요일에 쉬니 날짜만 확인하세요|Yes, rented is fine. Gyeongbokgung is closed on Tuesdays, so check the day|可以，租的也行。景福宫周二休息，注意日期|はい、レンタルでも大丈夫です。景福宮は火曜が休みなので曜日だけ確認を"]],
  },
  {
    id: "b-q4", board: "ask", sub: "eat", area: "hongdae", placeName: "", author: "Leo", flag: "🇨🇦", likes: 6, ago: 50,
    t: "혼자서 고기 구워 먹을 수 있는 동네가 있을까요?|Any area where I can eat Korean barbecue alone?|有没有适合一个人吃烤肉的地方？|ひとりで焼肉が食べられるエリアはありますか？",
    b: "두 사람 분부터 주문하라는 곳이 많다고 들었어요.|I heard many places only take orders for two or more.|听说很多店要两人份起点。|2人前からというお店が多いと聞きました。",
  },
  // ── 같이 가요 (진짜 모임이 아니라는 것을 화면에 늘 적음)
  {
    id: "b-m1", board: "meet", area: "dongdaemun", placeId: "gwangjang", placeName: "광장시장", author: "Emma", flag: "🇬🇧", likes: 7, ago: 5 * H, joined: 2, cap: 4, in: [3, 18],
    t: "광장시장에서 저녁 같이 먹어요|Dinner together at Gwangjang Market|一起去广藏市场吃晚饭|広蔵市場で一緒に夕ごはん",
    b: "여럿이 가면 조금씩 나눠 먹을 수 있어요. 한국어를 몰라도 괜찮아요.|With more people we can share more dishes. No Korean needed.|人多可以多点几样分着吃。不会韩语也没关系。|人数がいるといろいろ分けて食べられます。韓国語がわからなくても大丈夫。",
    meetAt: "종로5가역 8번 출구|Jongno 5-ga Station, exit 8|钟路5街站8号出口|鍾路5街駅8番出口",
  },
  {
    id: "b-m2", board: "meet", area: "dongdaemun", placeId: "naksan", placeName: "낙산공원", author: "도윤", flag: "🇰🇷", likes: 11, ago: D, joined: 3, cap: 6, in: [5, 19],
    t: "낙산 성곽길 밤 산책|Night walk along the Naksan wall|骆山城墙夜间散步|駱山の城郭道を夜の散歩",
    b: "혜화역에서 올라가 동대문으로 내려와요. 한 시간쯤 걸립니다.|We go up from Hyehwa Station and come down to Dongdaemun. About an hour.|从惠化站上去，下到东大门，大约一小时。|恵化駅から登って東大門へ下ります。1時間くらいです。",
    meetAt: "혜화역 2번 출구|Hyehwa Station, exit 2|惠化站2号出口|恵化駅2番出口",
  },
  // ── 지금 현지 (진짜 제보가 없을 때 어떻게 올라오는지 보여 주는 보기)
  {
    id: "b-n1", board: "now", area: "gyeongbok", placeId: "gyeongbokgung", placeName: "경복궁", author: "서연", flag: "🇰🇷", likes: 0, ago: 12,
    t: "매표소 줄 20분|20 min line at the ticket office|售票处排队20分钟|チケット売り場は20分待ち", b: "|||",
  },
  {
    id: "b-n2", board: "now", area: "hongdae", placeName: "홍대 걷고싶은거리", author: "지수", flag: "🇰🇷", likes: 0, ago: 25,
    t: "걷고싶은거리에서 공연 중|Street performance on the main strip|步行街正在表演|歩きたい通りで路上ライブ中", b: "|||",
  },
];

const memo = new Map<Locale, ProtoPost[]>();
/** 이 언어의 예시 글 */
/** 다른 말 화면에서는 한글 이름을 로마자로 */
const ROMAN: Record<string, string> = { 지수: "Jisu", 도윤: "Doyun", 서연: "Seoyeon", 하늘: "Haneul" };
export function boardSeeds(l: Locale): ProtoPost[] {
  const had = memo.get(l);
  if (had) return had;
  const i = LI[l], w = (q: Q) => q.split("|")[i] ?? "", who = (n: string) => (l === "ko" ? n : (ROMAN[n] ?? n)), now = Date.now(), ago = (m: number) => new Date(now - m * 60000).toISOString();
  const out = S.map(({ t, b, re, ago: a, days, cost, ate, in: when, meetAt, ...p }): ProtoPost => {
    const d = new Date(now + 9 * 3600e3 + (when?.[0] ?? 0) * 864e5);
    return {
      ...p,
      author: who(p.author),
      kind: p.board === "ask" ? "question" : p.board === "meet" ? "meetup" : p.board === "now" ? "tip" : "review",
      title: w(t),
      body: w(b),
      at: ago(a),
      comments: (re ?? []).map(([author, flag, m, x], k) => ({ id: `${p.id}-c${k}`, author: who(author), flag, body: w(x), at: ago(m) })),
      ...(days ? { days: days.map((L) => L.map(([id, name, note]) => ({ id, name, note: w(note) }))) } : {}),
      ...(cost ? { cost: w(cost) } : {}),
      ...(ate ? { ate: w(ate) } : {}),
      ...(when ? { when: `${d.toISOString().slice(0, 10)}T${String(when[1]).padStart(2, "0")}:00:00+09:00` } : {}),
      ...(meetAt ? { meetAt: w(meetAt) } : {}),
    };
  });
  memo.set(l, out);
  return out;
}
export const isSeed = (id: string) => id.startsWith("b-");
