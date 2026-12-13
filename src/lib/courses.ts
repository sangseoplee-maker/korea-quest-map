import { dataFetch } from "@/lib/offline";
import { VENUES } from "./events";
import type { L10n } from "./i18n";
import { PLACES } from "./places";

/**
 * 추천 관광 코스: 지역마다 걸어서 도는 순서대로 묶은 명소들.
 * stops 는 지도 핀 id (큐레이션 명소 또는 v-공연장·박물관). 머무는 시간(분)은 stay 로.
 * 걷는 시간은 직선거리 × 1.3 ÷ 시속 4km 로 어림.
 */
export interface Course {
  id: string;
  area: string;
  emoji: string;
  name: L10n;
  tip?: L10n;
  stops: { id: string; stay: number }[];
}

const S = (id: string, stay = 30) => ({ id, stay });

export const COURSES: Course[] = [
  // ── 경복궁·북촌·인사동
  {
    id: "royal", area: "gyeongbok", emoji: "👑",
    name: { ko: "궁궐 핵심", en: "Palace highlights", zh: "宫殿精华", ja: "宮殿ハイライト" },
    tip: { ko: "오전 10시 수문장 교대식에 맞춰 광화문에서 시작하세요. 화요일은 경복궁 휴궁.", en: "Start at Gwanghwamun for the 10:00 guard ceremony. Gyeongbokgung is closed Tuesdays.", zh: "建议配合上午10点守门将换岗仪式从光化门出发。景福宫周二闭馆。", ja: "午前10時の守門将交代式に合わせて光化門から。景福宮は火曜休宮。" },
    stops: [S("gwanghwamun-square", 20), S("gwanghwamun", 20), S("gyeongbokgung", 90), S("v-folkmuseum", 40), S("bukchon", 40)],
  },
  {
    id: "east-palaces", area: "gyeongbok", emoji: "🌿",
    name: { ko: "동궐·종묘", en: "East palaces & Jongmyo", zh: "东阙与宗庙", ja: "東闕と宗廟" },
    tip: { ko: "창덕궁·창경궁은 월요일, 종묘는 화요일 휴무라 수~일요일이 좋아요. 후원은 미리 예약.", en: "Changdeokgung and Changgyeonggung close Mondays, Jongmyo Tuesdays — go Wed–Sun. Book the Secret Garden ahead.", zh: "昌德宫、昌庆宫周一闭馆，宗庙周二闭馆，建议周三至周日前往。后苑请提前预约。", ja: "昌徳宮・昌慶宮は月曜、宗廟は火曜休みなので水〜日曜がおすすめ。後苑は事前予約を。" },
    stops: [S("changdeokgung", 80), S("changgyeonggung", 50), S("jongmyo", 60), S("ikseondong", 50)],
  },
  {
    id: "bukchon-walk", area: "gyeongbok", emoji: "🏘️",
    name: { ko: "북촌·인사동 산책", en: "Bukchon & Insadong stroll", zh: "北村·仁寺洞漫步", ja: "北村・仁寺洞さんぽ" },
    tip: { ko: "북촌 핵심 구역은 오전 10시~오후 5시에만 관광할 수 있어요.", en: "Bukchon's core zone is open to tourists 10:00–17:00 only.", zh: "北村核心区仅限上午10点至下午5点游览。", ja: "北村の中心区域の観光は午前10時〜午後5時のみ。" },
    stops: [S("v-mmca", 50), S("samcheong", 40), S("bukchon", 50), S("jogyesa", 20), S("insadong", 50)],
  },
  // ── 서촌·인왕산
  {
    id: "seochon", area: "inwangsan", emoji: "📜",
    name: { ko: "서촌·시인의 언덕", en: "Seochon & Poet's Hill", zh: "西村与诗人之丘", ja: "西村と詩人の丘" },
    tip: { ko: "통인시장 도시락 카페로 점심을 먹고 시작해요. 윤동주문학관은 월요일 휴관.", en: "Have lunch at Tongin Market's lunchbox café first. The Yun Dong-ju museum closes Mondays.", zh: "先在通仁市场便当咖啡馆吃午饭再出发。尹东柱文学馆周一闭馆。", ja: "通仁市場のお弁当カフェで昼食をとってから出発。尹東柱文学館は月曜休館。" },
    stops: [S("tongin-market", 40), S("seochon", 50), S("yundongju", 40), S("inwangsan", 60)],
  },
  // ── 명동·남산
  {
    id: "jeongdong", area: "myeongdong", emoji: "🏛️",
    name: { ko: "덕수궁·정동·남대문", en: "Deoksugung, Jeong-dong & Namdaemun", zh: "德寿宫·贞洞·南大门", ja: "徳寿宮・貞洞・南大門" },
    stops: [S("deoksugung", 60), S("v-sema", 40), S("seoul-plaza", 15), S("sungnyemun", 15), S("namdaemun", 50)],
  },
  {
    id: "namsan", area: "myeongdong", emoji: "🗼",
    name: { ko: "명동·남산타워", en: "Myeongdong & N Seoul Tower", zh: "明洞·南山塔", ja: "明洞・Nソウルタワー" },
    tip: { ko: "해 질 무렵 케이블카로 올라가면 야경까지 볼 수 있어요.", en: "Ride the cable car up around sunset to catch the night view too.", zh: "傍晚乘缆车上山，还能欣赏夜景。", ja: "夕暮れにケーブルカーで上がれば夜景まで楽しめます。" },
    stops: [S("cathedral", 20), S("myeongdong-street", 60), S("namsan-cable", 20), S("nseoultower", 60), S("namsan-trail", 40)],
  },
  // ── 동대문·광장시장
  {
    id: "citywall", area: "dongdaemun", emoji: "🧱",
    name: { ko: "한양도성·낙산 야경", en: "City wall & Naksan night view", zh: "汉阳都城·骆山夜景", ja: "漢陽都城・駱山の夜景" },
    stops: [S("ddp", 40), S("heunginjimun", 20), S("ihwa", 30), S("naksan", 40)],
  },
  {
    id: "market", area: "dongdaemun", emoji: "🧺",
    name: { ko: "광장시장·청계천", en: "Gwangjang Market & Cheonggyecheon", zh: "广藏市场·清溪川", ja: "広蔵市場・清渓川" },
    stops: [S("cheonggyecheon", 30), S("gwangjang", 60), S("dongdaemun-fashion", 60), S("ddp", 40)],
  },
  // ── 홍대·연남
  {
    id: "yeonnam", area: "hongdae", emoji: "🎸",
    name: { ko: "연남·홍대", en: "Yeonnam & Hongdae", zh: "延南·弘大", ja: "延南・弘大" },
    tip: { ko: "주말 저녁 홍대 걷고싶은거리에서 버스킹이 많아요.", en: "Weekend evenings bring lots of busking on Hongdae's main street.", zh: "周末傍晚弘大步行街有很多街头表演。", ja: "週末の夕方は弘大の通りで路上ライブが多いです。" },
    stops: [S("gyeongui-path", 30), S("yeontral", 30), S("yeonnam-food", 60), S("hongdae-street", 60), S("sangsang", 30)],
  },
  // ── 성수
  {
    id: "seongsu", area: "seongsu", emoji: "☕",
    name: { ko: "서울숲·성수 팝업", en: "Seoul Forest & Seongsu pop-ups", zh: "首尔林·圣水快闪", ja: "ソウルの森・聖水ポップアップ" },
    stops: [S("seoulforest", 60), S("understand", 30), S("seongsu-popup", 60), S("seongsu-cafe", 40)],
  },
  // ── 잠실
  {
    id: "lotte", area: "jamsil", emoji: "🎢",
    name: { ko: "롯데월드·석촌호수", en: "Lotte World & Seokchon Lake", zh: "乐天世界·石村湖", ja: "ロッテワールド・石村湖" },
    stops: [S("lotte-world", 180), S("magic-island", 40), S("seokchon", 40), S("lotte-tower", 60)],
  },
  // ── 여의도
  {
    id: "yeouido", area: "yeouido", emoji: "🌉",
    name: { ko: "여의도 한강", en: "Yeouido & the Han River", zh: "汝矣岛·汉江", ja: "汝矣島・漢江" },
    tip: { ko: "봄에는 벚꽃, 저녁에는 한강 유람선 야경이 좋아요.", en: "Cherry blossoms in spring; take an evening river cruise for the night view.", zh: "春天看樱花，傍晚坐汉江游船看夜景。", ja: "春は桜、夕方は漢江クルーズで夜景を。" },
    stops: [S("seoul-dal", 30), S("yeouido-park", 30), S("thehyundai", 60), S("hangang-park", 40), S("hangang-cruise", 60)],
  },
  // ── 올림픽공원
  {
    id: "olympic", area: "olympic", emoji: "🌳",
    name: { ko: "올림픽공원·백제 토성", en: "Olympic Park & Baekje fortress", zh: "奥林匹克公园·百济土城", ja: "オリンピック公園・百済の土城" },
    stops: [S("peace-gate", 20), S("v-soma", 40), S("mongchon", 40), S("olympic-park", 30)],
  },
  // ── 용산·이태원
  {
    id: "museums", area: "yongsan", emoji: "🏺",
    name: { ko: "박물관·용리단길", en: "Museums & Yongridan-gil", zh: "博物馆·龙理团路", ja: "博物館・龍理団キル" },
    tip: { ko: "국립중앙박물관·한글박물관은 무료예요 (특별전 제외).", en: "The National Museum of Korea and the Hangeul Museum are free (except special exhibitions).", zh: "国立中央博物馆和韩文博物馆免费（特展除外）。", ja: "国立中央博物館・ハングル博物館は無料（特別展を除く）。" },
    stops: [S("v-nmk", 120), S("v-hangeul", 40), S("yongridan", 50), S("v-warmemorial", 60)],
  },
  // ── 반포
  {
    id: "banpo", area: "banpo", emoji: "🌈",
    name: { ko: "반포 무지개분수", en: "Banpo Rainbow Fountain", zh: "盘浦彩虹喷泉", ja: "盤浦虹の噴水" },
    tip: { ko: "분수 쇼는 봄~가을 저녁에만 열려요. 시간표를 확인하세요.", en: "The fountain show runs on spring–autumn evenings only; check the schedule.", zh: "喷泉表演仅在春季至秋季的傍晚举行，请确认时间表。", ja: "噴水ショーは春〜秋の夜だけ。時刻表を確認して。" },
    stops: [S("goto-mall", 60), S("sebitseom", 30), S("rainbow-fountain", 30)],
  },
  // ── 코엑스·봉은사
  {
    id: "coex", area: "coex", emoji: "📚",
    name: { ko: "봉은사·코엑스", en: "Bongeunsa & COEX", zh: "奉恩寺·COEX", ja: "奉恩寺・COEX" },
    stops: [S("bongeunsa", 40), S("coex", 60), S("coex-aquarium", 60), S("coex-wave", 15)],
  },
  {
    id: "seonjeongneung", area: "coex", emoji: "🌲",
    name: { ko: "선정릉 숲길·삼성동 설렁탕", en: "Royal tomb forest & seolleongtang", zh: "宣靖陵林荫道·三成洞雪浓汤", ja: "宣靖陵の森・三成洞ソルロンタン" },
    tip: { ko: "선정릉은 월요일 휴무예요. 한국문화의집 공연은 일정과 예약을 먼저 확인하세요.", en: "The royal tombs close on Mondays. Check KOUS show dates and book ahead.", zh: "宣靖陵周一休息。韩国文化之家演出请先确认日程并预约。", ja: "宣靖陵は月曜休み。韓国文化の家の公演は日程と予約を先に確認を。" },
    stops: [S("kous", 20), S("seonjeongneung", 60), S("wegojip", 50), S("bongeunsa", 40), S("bongeunsa-maitreya", 15)],
  },
  {
    id: "coex-rainy", area: "coex", emoji: "☔",
    name: { ko: "비 오는 날 코엑스 지하", en: "Rainy-day COEX underground", zh: "雨天COEX地下游", ja: "雨の日のCOEX地下めぐり" },
    tip: { ko: "삼성역부터 코엑스몰·파르나스몰·현대백화점까지 지하로 이어져 우산 없이 다닐 수 있어요.", en: "Samseong Station, COEX Mall, Parnas Mall and Hyundai Department Store are all linked underground—no umbrella needed.", zh: "三成站、COEX商场、Parnas购物中心和现代百货地下相连，不用撑伞。", ja: "三成駅からCOEXモール・パルナスモール・現代百貨店まで地下でつながり、傘いらず。" },
    stops: [S("coex", 40), S("coex-aquarium", 70), S("megabox-coex", 120), S("parnas-mall", 30), S("hyundai-trade", 50)],
  },
  // ── 청담·압구정 로데오
  {
    id: "cheongdam", area: "cheongdam", emoji: "🛍️",
    name: { ko: "가로수길에서 청담 명품거리까지", en: "Garosu-gil to Cheongdam’s luxury street", zh: "从林荫道到清潭名品街", ja: "カロスキルから清潭ブランド通りへ" },
    tip: { ko: "한 번에 걷기엔 3km쯤이에요. 압구정역~압구정로데오역은 지하철 한 정거장이라 지친다면 수인분당선을 타세요.", en: "About 3 km on foot. Apgujeong to Apgujeong Rodeo is one subway stop—hop on the Suin-Bundang line if your feet tire.", zh: "步行约3公里。狎鸥亭站到狎鸥亭罗德奥站只有一站，累了可以搭水仁·盆唐线。", ja: "歩くと約3km。狎鴎亭駅〜狎鴎亭ロデオ駅は地下鉄で1駅なので、疲れたら水仁・盆唐線へ。" },
    stops: [S("garosugil", 60), S("hyundai-apgujeong", 40), S("dosan-park", 30), S("apgujeong-rodeo", 60), S("galleria-luxury", 40), S("cheongdam-luxury", 40)],
  },
  // ── 한남동·한강진
  {
    id: "hannam", area: "hannam", emoji: "🎨",
    name: { ko: "리움에서 한남동 골목, 매봉산 노을까지", en: "Leeum, Hannam’s lanes and a Maebongsan sunset", zh: "从Leeum到汉南洞小巷与鹰峰山晚霞", ja: "リウムから漢南洞の路地、梅峰山の夕焼けへ" },
    tip: { ko: "리움은 온라인 예약이 편해요. 저녁엔 블루스퀘어 공연까지 이어 보세요.", en: "Book Leeum online. In the evening, finish with a show at Blue Square.", zh: "Leeum建议在线预约。晚上可以接着去Blue Square看演出。", ja: "リウムはオンライン予約が便利。夜はブルースクエアの公演へ。" },
    stops: [S("hannam-leeum", 90), S("hyundaicard-music", 40), S("hannam-street", 60), S("maebongsan-view", 40), S("v-bluesquare", 120)],
  },
  // ── 종로·을지로·익선동
  {
    id: "jongno", area: "jongno", emoji: "🏮",
    name: { ko: "청계광장에서 을지로 노가리 골목까지", en: "Cheonggye Plaza to Euljiro's nogari alley", zh: "从清溪广场到乙支路明太鱼干胡同", ja: "清渓広場から乙支路ノガリ横丁へ" },
    tip: { ko: "낮엔 익선동·서순라길, 해 질 무렵 세운옥상에서 노을을 보고 을지로로 내려가면 딱 좋아요. 종묘는 화요일 휴무.", en: "Do Ikseon-dong and Seosulla-gil by day, catch sunset on the Sewoon rooftop, then head down into Euljiro. Jongmyo closes Tuesdays.", zh: "白天逛益善洞和西巡逻路，傍晚在世运屋顶看晚霞，再走到乙支路刚刚好。宗庙周二闭馆。", ja: "昼は益善洞・西巡邏キル、夕暮れに世運屋上で夕焼けを見て乙支路へ下るのがぴったり。宗廟は火曜休み。" },
    stops: [S("cheonggye-plaza", 20), S("bosingak", 10), S("pimatgol", 40), S("tapgol-park", 20), S("ikseondong", 60), S("seosulla-gil", 30), S("sewoon-rooftop", 30), S("nogari-alley", 60)],
  },
  // ── 경리단길·해방촌
  {
    id: "haebangchon", area: "haebangchon", emoji: "🌇",
    name: { ko: "경리단길에서 해방촌 노을까지", en: "Gyeongnidan-gil to a Haebangchon sunset", zh: "从经理团路到解放村晚霞", ja: "経理団キルから解放村の夕焼けへ" },
    tip: { ko: "오르막이 많아요. 오후 늦게 출발해 해방촌 루프탑에서 해 지는 남산타워를 보세요.", en: "Lots of uphill. Start late afternoon and catch sunset over N Seoul Tower from a Haebangchon rooftop.", zh: "上坡较多。建议傍晚出发，在解放村屋顶看南山塔日落。", ja: "上り坂が多め。午後遅くに出発して解放村の屋上で夕暮れの南山タワーを。" },
    stops: [S("noksapyeong-garden", 20), S("bugundang-park", 15), S("gyeongnidan", 60), S("namsan-botanical", 40), S("sinheung-market", 40), S("haebangchon", 60)],
  },
  // ── 망원
  {
    id: "mangwon", area: "mangwon", emoji: "🥟",
    name: { ko: "망원시장·한강 피크닉", en: "Mangwon Market & riverside picnic", zh: "望远市场·汉江野餐", ja: "望遠市場・漢江ピクニック" },
    stops: [S("mangwon-market", 50), S("mangwon-park", 60)],
  },
  // ── 부산
  {
    id: "haeundae-sea", area: "haeundae", emoji: "🌊",
    name: { ko: "해운대 바닷길", en: "Haeundae seaside walk", zh: "海云台海边路", ja: "海雲台の海辺さんぽ" },
    tip: { ko: "동백섬에서 해운대해수욕장을 따라 걷고, 미포에서 해변열차로 청사포까지 가요. 열차는 미리 예약하면 편해요.", en: "Walk from Dongbaekseom along Haeundae Beach, then ride the beach train from Mipo to Cheongsapo. Booking ahead helps.", zh: "从冬柏岛沿海云台海滩走，再从尾浦乘海滨列车到青沙浦。列车建议提前预约。", ja: "冬柏島から海雲台ビーチ沿いに歩き、尾浦から海辺列車で青沙浦へ。列車は予約がおすすめ。" },
    stops: [S("dongbaekseom", 50), S("haeundae-beach", 40), S("haeundae-market", 40), S("blueline-park", 60)],
  },
  {
    id: "gwangalli-night", area: "gwangalli", emoji: "🌉",
    name: { ko: "광안리 야경", en: "Gwangalli night view", zh: "广安里夜景", ja: "広安里の夜景" },
    tip: { ko: "해 지기 전에 도착해 노을을 보고, 다리 조명이 켜지면 민락수변공원 쪽으로 걸어가요.", en: "Arrive before sunset, then walk toward Millak Waterfront Park once the bridge lights come on.", zh: "日落前到达看晚霞，大桥亮灯后走向民乐水边公园。", ja: "日没前に着いて夕焼けを見て、橋のライトが点いたら民楽水辺公園へ。" },
    stops: [S("gwangalli-beach", 60), S("millak-waterfront", 40)],
  },
  {
    id: "nampo-port", area: "nampo", emoji: "⚓",
    name: { ko: "남포 시장과 항구", en: "Nampo markets & port", zh: "南浦市场与港口", ja: "南浦の市場と港" },
    tip: { ko: "오후 2시 영도대교 도개에 맞춰 시작하면 좋아요. 저녁엔 부평깡통시장 야시장이 열려요.", en: "Start for the 2 p.m. lift of Yeongdodaegyo. Bupyeong Kkangtong night market opens in the evening.", zh: "配合下午2点影岛大桥开合出发最好，晚上富平罐头市场有夜市。", ja: "午後2時の影島大橋の跳開に合わせて出発を。夜は富平カントン市場の夜市へ。" },
    stops: [S("yeongdo-bridge", 20), S("jagalchi", 60), S("biff-square", 20), S("gukje-market", 50), S("yongdusan-park", 50)],
  },
  {
    id: "seomyeon-cafe", area: "seomyeon", emoji: "☕",
    name: { ko: "서면 국밥과 카페", en: "Seomyeon gukbap & cafés", zh: "西面汤饭与咖啡", ja: "西面クッパとカフェ" },
    stops: [S("seomyeon-food-alley", 50), S("jeonpo-cafe-street", 70)],
  },
  {
    id: "seomyeon-park", area: "seomyeon", emoji: "🌳",
    name: { ko: "부전시장과 시민공원", en: "Bujeon Market & Citizens Park", zh: "釜田市场与市民公园", ja: "釜田市場と市民公園" },
    stops: [S("bujeon-market", 40), S("busan-citizens-park", 60), S("seomyeon-1st-street", 50)],
  },
  {
    id: "dongnae-oncheon", area: "dongnae", emoji: "♨️",
    name: { ko: "동래온천과 모모스 본점", en: "Dongnae hot springs & Momos main store", zh: "东莱温泉与MOMOS本店", ja: "東莱温泉とモモス本店" },
    tip: { ko: "복천박물관에서 시작해 동래읍성을 지나 온천장으로 내려오면 대부분 내리막이에요. 마지막에 족욕으로 다리를 쉬어요.", en: "Start at Bokcheon Museum and walk past the fortress down to Oncheonjang; it's mostly downhill. Rest your legs in the footbath at the end.", zh: "从福泉博物馆出发，经东莱邑城走到温泉场，大多是下坡，最后泡泡脚休息。", ja: "福泉博物館から東莱邑城を通って温泉場へ下ると、ほぼ下り坂。最後は足湯で足を休めて。" },
    stops: [S("bokcheon-museum", 40), S("dongnae-eupseong", 40), S("dongnae-halmae-pajeon", 50), S("momos-oncheonjang", 50), S("dongnae-footbath", 20)],
  },
  {
    id: "nampo-history", area: "nampo", emoji: "📚",
    name: { ko: "피란수도의 골목", en: "Lanes of the wartime capital", zh: "战时首都的小巷", ja: "避難首都の路地" },
    tip: { ko: "근현대역사관에서 부산의 옛 모습을 먼저 보고 걸으면 골목 이야기가 더 잘 보여요. 저녁엔 깡통시장 야시장으로 마무리해요.", en: "See the Museum of Modern History first so the lanes make more sense, then end at the Kkangtong night market.", zh: "先在近现代历史馆了解釜山旧貌再走巷子，更能读懂故事，晚上以罐头市场夜市收尾。", ja: "近現代歴史館で昔の釜山を見てから歩くと路地の物語がよく分かります。夜はカントン市場の夜市で締めくくり。" },
    stops: [S("busan-modern-history", 50), S("forty-steps", 20), S("bosu-book-alley", 40), S("bupyeong-market", 60)],
  },
  {
    id: "gamcheon-hill", area: "gamcheon", emoji: "🎨",
    name: { ko: "감천과 비석마을 언덕길", en: "Gamcheon & Tombstone Village hill walk", zh: "甘川与碑石村山路", ja: "甘川と碑石村の坂道" },
    tip: { ko: "언덕이 가팔라요. 버스로 감천문화마을까지 올라가 내리막으로 걷는 쪽이 편해요.", en: "It’s steep. Taking the bus up to Gamcheon and walking downhill is easier.", zh: "坡很陡，坐公交上到甘川文化村再往下走比较轻松。", ja: "坂が急です。バスで甘川文化村まで上がり、下りながら歩くのが楽です。" },
    stops: [S("gamcheon-village", 70), S("biseok-village", 30), S("cheonmasan-park", 30)],
  },
  {
    id: "yeongdo-island", area: "yeongdo", emoji: "⛵",
    name: { ko: "영도 한 바퀴", en: "Around Yeongdo", zh: "影岛一圈", ja: "影島ひとめぐり" },
    stops: [S("kkangkkangi-village", 40), S("huinnyeoul", 60), S("bongnaesan", 90)],
  },
  {
    id: "choryang-ibagu", area: "choryang", emoji: "🪜",
    name: { ko: "초량 이바구길", en: "Choryang Ibagu-gil", zh: "草梁故事路", ja: "草梁イバグキル" },
    tip: { ko: "부산역에서 바로 시작해요. 168계단은 모노레일로 올라가면 다리가 편해요.", en: "Starts right from Busan Station. Take the monorail up the 168 Stairs to save your legs.", zh: "从釜山站直接出发，168台阶可乘单轨车上去，省些脚力。", ja: "釜山駅からすぐ始められます。168階段はモノレールで上がると楽です。" },
    stops: [S("busan-chinatown", 50), S("choryang-ibagu-gil", 30), S("168-stairs", 20), S("yuchihwan-postbox", 30)],
  },
  {
    id: "songdo-sea", area: "songdo", emoji: "🚡",
    name: { ko: "송도 바다 위 산책", en: "Songdo over the sea", zh: "松岛海上漫步", ja: "松島の海の上さんぽ" },
    stops: [S("songdo-beach", 30), S("songdo-skywalk", 30), S("songdo-cablecar", 40), S("amnam-park", 50)],
  },
  {
    id: "taejongdae-cliff", area: "taejongdae", emoji: "🗼",
    name: { ko: "태종대 절벽과 등대", en: "Taejongdae cliffs & lighthouse", zh: "太宗台悬崖与灯塔", ja: "太宗台の断崖と灯台" },
    tip: { ko: "공원 안은 넓어서 순환열차 다누비를 타고 전망대와 등대에서 내리면 편해요.", en: "The park is large, so ride the Danubi loop tram and hop off at the lookout and lighthouse.", zh: "公园很大，乘环线小火车Danubi在观景台和灯塔下车比较方便。", ja: "園内は広いので、循環列車ダヌビで展望台と灯台に降りると楽です。" },
    stops: [S("taejongdae", 30), S("taejongdae-observatory", 30), S("yeongdo-lighthouse", 50)],
  },
  {
    id: "oryukdo-coast", area: "oryukdo", emoji: "🪨",
    name: { ko: "오륙도에서 이기대까지", en: "Oryukdo to Igidae", zh: "从五六岛到二妓台", ja: "五六島から二妓台へ" },
    tip: { ko: "해안 길은 오르내림이 있어 운동화가 좋아요. 끝까지 걸으면 광안대교가 보여요.", en: "The coastal trail goes up and down, so wear sneakers. Walk to the end for a view of Gwangan Bridge.", zh: "海岸步道有起伏，建议穿运动鞋，走到尽头可看到广安大桥。", ja: "海岸の道はアップダウンがあるのでスニーカーで。最後まで歩くと広安大橋が見えます。" },
    stops: [S("oryukdo-skywalk", 30), S("oryukdo-sunrise-park", 20), S("igidae-coastal-trail", 120)],
  },
  {
    id: "unpark-peace", area: "unpark", emoji: "🕊️",
    name: { ko: "평화와 역사의 공원", en: "Parks of peace & history", zh: "和平与历史公园", ja: "平和と歴史の公園" },
    stops: [S("un-memorial-cemetery", 50), S("peace-park", 30), S("busan-museum", 60), S("busan-cultural-center", 20)],
  },
  {
    id: "cheongsapo-coast", area: "cheongsapo", emoji: "🚃",
    name: { ko: "청사포에서 송정까지", en: "Cheongsapo to Songjeong", zh: "从青沙浦到松亭", ja: "青沙浦から松亭へ" },
    stops: [S("cheongsapo", 40), S("darritdol-skywalk", 30), S("songjeong-beach", 60)],
  },
  {
    id: "dadaepo-sunset", area: "dadaepo", emoji: "🌅",
    name: { ko: "다대포 노을", en: "Dadaepo sunset", zh: "多大浦晚霞", ja: "多大浦の夕焼け" },
    tip: { ko: "해 지기 한두 시간 전에 몰운대부터 걸어 노을 시간에 해변에 닿으면 좋아요.", en: "Start at Molundae an hour or two before sunset so you reach the beach as the sky turns.", zh: "日落前一两个小时从没云台出发，晚霞时正好到达海滩。", ja: "日没の1〜2時間前に没雲台から歩き始め、夕焼けの時間に浜に着くのがおすすめ。" },
    stops: [S("molundae", 50), S("goeuni-eco-trail", 30), S("dadaepo-beach", 40), S("dadaepo-fountain", 20)],
  },
  {
    id: "centum-art", area: "centum", emoji: "🎬",
    name: { ko: "센텀 영화와 미술", en: "Centum film & art", zh: "Centum电影与艺术", ja: "センタムの映画とアート" },
    stops: [S("apec-naru-park", 30), S("busan-cinema-center", 50), S("shinsegae-centum", 60), S("busan-museum-of-art", 60)],
  },
  {
    id: "haedong-coast", area: "haedong", emoji: "🛕",
    name: { ko: "용궁사와 오시리아 해안", en: "Yonggungsa & Osiria coast", zh: "龙宫寺与奥西利亚海岸", ja: "龍宮寺とオシリア海岸" },
    stops: [S("haedong-yonggungsa", 50), S("osiria-coastal-walk", 50)],
  },
];

export interface CourseStop {
  id: string;
  lat: number;
  lon: number;
  name: Partial<L10n>;
  stay: number;
}

/** 화면에서 쓰는 코스 (직접 고른 코스 + 관광공사 공식 코스 + 내 코스) */
export interface AnyCourse {
  id: string;
  area: string;
  emoji: string;
  name: Partial<L10n>;
  tip?: Partial<L10n>;
  kind: "pick" | "kto" | "mine";
  time?: string; // 관광공사가 적은 소요시간 (예: "당일", "3시간")
  stops: CourseStop[];
}

export const fromCurated = (c: Course): AnyCourse => ({ id: c.id, area: c.area, emoji: c.emoji, name: c.name, tip: c.tip, kind: "pick", stops: courseStops(c) });

/** 관광공사 여행코스 (scripts/build-courses.mjs → public/courses.json) */
interface KtoCourse {
  cid: string;
  area: string;
  n: Partial<L10n>;
  time?: string;
  stops: { id: string; n: string; t?: Partial<L10n>; lat: number; lon: number }[];
}
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let ktoOnce: Promise<AnyCourse[]> | null = null;
export function loadKtoCourses(): Promise<AnyCourse[]> {
  ktoOnce ??= dataFetch(`/courses.json?v=${VER}`)
    .then((r) => (r.ok ? (r.json() as Promise<{ courses?: KtoCourse[] }>) : { courses: [] }))
    .then((d) =>
      (d.courses ?? []).map((c) => ({
        id: `kto-${c.cid}`,
        area: c.area,
        emoji: "🧭",
        name: c.n,
        kind: "kto" as const,
        time: c.time,
        stops: c.stops.map((x) => ({ id: x.id, lat: x.lat, lon: x.lon, name: { ko: x.n, ...(x.t ?? {}) }, stay: 30 })),
      })),
    )
    .catch(() => []);
  return ktoOnce;
}

export function courseStops(c: Course): CourseStop[] {
  const out: CourseStop[] = [];
  for (const s of c.stops) {
    if (s.id.startsWith("v-")) {
      const v = VENUES.find((x) => `v-${x.id}` === s.id);
      if (v) out.push({ id: s.id, lat: v.lat, lon: v.lon, name: v.name, stay: s.stay });
    } else {
      const p = PLACES.find((x) => x.id === s.id);
      if (p) out.push({ id: s.id, lat: p.lat, lon: p.lon, name: p.name, stay: s.stay });
    }
  }
  return out;
}

const distM = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) =>
  Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);

/** 걷는 거리(m)와 전체 시간(분: 걷기 + 머무는 시간) */
export function courseStats(stops: CourseStop[]) {
  let walk = 0;
  for (let i = 1; i < stops.length; i++) walk += distM(stops[i - 1], stops[i]) * 1.3;
  const minutes = walk / 67 + stops.reduce((n, s) => n + s.stay, 0); // 시속 4km ≈ 분당 67m
  return { meters: Math.round(walk / 100) * 100, minutes: Math.round(minutes / 30) * 30 };
}
