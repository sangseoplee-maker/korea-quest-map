/**
 * OpenStreetMap·상가정보 식당 이름의 외국어 표기 (직접 옮김) — scripts/build-restaurants.mjs가 씀
 * 한 줄에 "한국어|영어|중국어|일본어". OSM에 그 언어 이름이 이미 있으면 OSM 쪽을 씀.
 * 여기 없는 새 식당은 번역기(DeepL·Google 키가 있을 때) → 없으면 영어만 로마자로.
 * scripts/restaurants-report.json 의 romanized 목록을 보고 어색한 이름을 여기 보충.
 */
const RAW = `
고향해장국|Gohyang Haejangguk (Hangover Soup)|故乡醒酒汤|コヒャン ヘジャングク
곤지암소머리국밥|Gonjiam Beef Head Soup|昆池岩牛头肉汤饭|昆池岩 牛頭クッパ
덕승재주|Deokseungjaeju|德胜在酒|トクスンジェジュ
가양식당|Gayang Restaurant|加阳食堂|加陽食堂
매반생면|Maeban Fresh Noodles|每饭生面|メバン生麺
먹보네맛집|Meokbone|贪吃鬼家|モクボネ
김둘레나주곰탕|Kim Dulle Naju Gomtang|金杜莱罗州牛骨汤|キムドゥルレ 羅州コムタン
문가네칼국수|Mun's Kalguksu|文家刀削面|ムンさんちのカルグクス
방화초록동원칼국수|Banghwa Chorokdongwon Kalguksu|傍花绿色东元刀削面|傍花 チョロク トンウォン カルグクス
한양함흥냉면&한우국밥|Hanyang Hamheung Naengmyeon & Beef Soup|汉阳咸兴冷面&韩牛汤饭|漢陽 咸興冷麺＆韓牛クッパ
진솔식당|Jinsol Restaurant|真率食堂|チンソル食堂
원주추어탕|Wonju Chueotang (Loach Soup)|原州泥鳅汤|原州チュオタン（どじょう汁）
깃발|Gitbal Noodles|旗帜面馆|キッパル（旗）
옹가네감자탕|Ong's Gamjatang|翁家脊骨土豆汤|オンさんちのカムジャタン
별카츠|Byeol Katsu|星星炸猪排|ピョルカツ
터닝포인터|Turning Pointer|Turning Pointer|ターニングポインター
둘레|Dulle|杜莱|トゥルレ
쭈막|Jjumak|酒幕烤肉|チュマク
한우촌|Hanu-chon (Korean Beef)|韩牛村|韓牛村
옛고을|Yetgoeul|古邑|イェッコウル
들내음|Deullaeeum|田野香|トゥルレウム
파라삐리포|Parappiripo|Parappiripo|パラピリポ
다락국밥|Darak Gukbap|阁楼汤饭|タラク クッパ
유쾌한꼼장어|Yukwaehan Grilled Hagfish|愉快盲鳗|愉快なコムジャンオ（ヌタウナギ）
진주물회|Jinju Mulhoe (Cold Raw Fish Soup)|晋州凉拌生鱼片汤|晋州ムルフェ
여름을밀면겨울이돼지국밥|Milmyeon & Pork Soup|夏天小麦冷面 冬天猪肉汤饭|夏はミルミョン 冬はテジクッパ
태종대손칼국수|Taejongdae Handmade Kalguksu|太宗台手工刀削面|太宗台 手打ちカルグクス
덕이네돼지국밥|Deok's Pork Soup|德伊家猪肉汤饭|トギネ テジクッパ
자갈치생선구이|Jagalchi Grilled Fish|札嘎其烤鱼|チャガルチ焼き魚
영도해녀집|Yeongdo Haenyeo (Women Divers) House|影岛海女之家|影島 海女の家
독도는우리땅|Dokdo-neun Uri Ttang|独岛食堂|トクトヌン ウリタン
태종대돌미역|Taejongdae Wild Seaweed|太宗台石海带|太宗台 岩ワカメ
권가네돌솥쌈밥|Kwon's Stone-Pot Ssambap|权家石锅包饭|クォンさんちの石釜サムパプ
둥지가든|Dungji Garden|鸟巢花园|トゥンジ ガーデン
청초집|Cheongcho-jip|青草家|チョンチョジプ
해바다|Haebada|海洋|ヘバダ
청아|Cheonga|青雅|チョンア
팔팔산장|Palpal Mountain Lodge|八八山庄|パルパル山荘
청룡가든|Cheongnyong Garden|青龙花园|青龍ガーデン
유씨집|Yu's House|刘家|ユさんの家
하마정원|Hama Garden|下马庭园|ハマ庭園
대밭집|Daebat-jip (Bamboo Grove House)|竹林家|テバッチプ（竹林の家）
청림|Cheongnim|青林|チョンニム
미방|Mibang|味房|ミバン
대나무집넘이네|Bamboo House Neomine|竹屋家|竹の家 ノミネ
손씨집|Son's House|孙家|ソンさんの家
청와장|Cheongwajang|青瓦庄|青瓦荘
아뜰리에331|Atelier 331|Atelier 331|アトリエ331
초도조개구이|Chodo Grilled Clams|草岛烤贝|草島 貝焼き
박가네메밀막국수|Park's Buckwheat Makguksu|朴家荞麦凉面|パクさんちのそばマッククス
화진면옥|Hwajin Myeonok|花津面屋|花津麺屋
오봉막국수|Obong Makguksu|五峰荞麦凉面|五峰マッククス
고성메밀이야|Goseong Buckwheat Noodles|高城荞麦面|高城メミリヤ
왕곡마을향토식당|Wanggok Village Local Restaurant|旺谷村乡土食堂|旺谷村 郷土食堂
황금메밀꽃막국수|Golden Buckwheat Flower Makguksu|金色荞麦花凉面|黄金そばの花マッククス
이가네|Lee's Place|李家|イさんち
마도로스횟집|Madoros Sashimi|水手生鱼片|マドロス刺身店
경북횟집|Gyeongbuk Sashimi|庆北生鱼片|慶北刺身店
풍어횟집|Pungeo Sashimi|丰渔生鱼片|豊漁刺身店
오호송지호식당|Oho Songjiho Restaurant|五湖松池湖食堂|五湖松池湖食堂
소문난순대국집|Somunnan Sundae Soup|有名血肠汤店|評判のスンデクク
고성명태한수위|Goseong Pollack House|高城明太鱼|高城 明太料理
송지호횟집|Songjiho Sashimi|松池湖生鱼片|松池湖刺身店
소담한밥상|Sodamhan Bapsang|丰盛饭桌|ソダマン パプサン
영동숯불갈비|Yeongdong Charcoal Galbi|岭东炭火排骨|嶺東 炭火カルビ
더샵식당|The Sharp Restaurant|The Sharp 食堂|ザ・シャープ食堂
남승횟집|Namseung Sashimi|南胜生鱼片|ナムスン刺身店
송심식당|Songsim Chinese Restaurant|松心中餐馆|松心 中華食堂
봉포대게찜게섯거라|Bongpo Steamed Snow Crab|凤浦清蒸雪蟹|鳳浦 ズワイガニ蒸し
천진봉평막국수|Cheonjin Bongpyeong Makguksu|天津蓬坪荞麦凉面|天津 蓬坪マッククス
해녀횟집|Haenyeo Sashimi|海女生鱼片|海女刺身店
대게좋아홍게|Snow Crab & Red Crab|雪蟹红蟹|ズワイガニ・紅ズワイガニ
민옥네장칼국수|Minok's Jang-kalguksu (Spicy Noodle Soup)|敏玉家辣酱刀削面|ミノクさんのジャンカルグクス
낭만조개|Nangman Clams|浪漫烤贝|ロマン貝焼き
장수생선구이맛집|Jangsu Grilled Fish|长寿烤鱼|長寿焼き魚
설악산파크식당|Seoraksan Park Restaurant|雪岳山公园食堂|雪岳山パーク食堂
다래정|Daraejeong|猕猴桃亭|タレジョン
설악궁전식당|Seorak Palace Restaurant|雪岳宫殿食堂|雪岳宮殿食堂
가람|Garam|伽蓝|カラム
민속그린식당|Minsok Green Restaurant|民俗绿色食堂|民俗グリーン食堂
송월파크|Songwol Park|松月公园食堂|松月パーク
설악가|Seorakga|雪岳家|雪岳家
점봉산자연산채|Jeombongsan Wild Greens|点凤山天然野菜|点鳳山 天然山菜
약수식당|Yaksu (Mineral Spring) Restaurant|药水食堂|薬水食堂
약수골식당|Yaksugol Restaurant|药水谷食堂|薬水谷食堂
한계령에서|Hangyeryeong-eseo|在寒溪岭|寒渓嶺にて
토박이식당|Tobagi Restaurant|本地人食堂|トバギ食堂
두메마을기와집|Dume Village Tile-roof House|山村瓦房|山里の瓦屋
채미골|Chaemigol|采薇谷|チェミゴル
금강산대게횟집|Geumgangsan Snow Crab & Sashimi|金刚山雪蟹生鱼片|金剛山 カニ・刺身店
한아름시골밥상|Hanareum Country Table|满怀乡村饭桌|ハナルム田舎ごはん
황태마을|Hwangtae (Dried Pollack) Village|黄太鱼村|ファンテ村
메밀꽃이피었습니다|Memilkkot (Buckwheat Flower)|荞麦花开了|そばの花が咲きました
녹원생선찜|Nogwon Braised Fish|鹿苑炖鱼|鹿苑 魚の煮付け
홍게국밥그리고낭만한잔|Red Crab Soup & a Drink|红蟹汤饭与浪漫一杯|紅ズワイクッパとロマンの一杯
낙산해신물회|Naksan Haesin Mulhoe (Cold Raw Fish Soup)|洛山海神凉拌生鱼片汤|洛山 海神ムルフェ
일미생감자옹심이|Ilmi Potato Ongsimi (Dumpling Soup)|一味鲜土豆丸子汤|一味 生じゃがいもオンシミ
지은수산가리비&물회|Jieun Scallops & Mulhoe|智恩扇贝&凉拌生鱼片汤|チウン水産 ホタテ＆ムルフェ
희주네맛집|Huiju's|喜珠家|ヒジュさんの店
강원소머리국밥|Gangwon Beef Head Soup|江原牛头肉汤饭|江原 牛頭クッパ
소문난파전|Somunnan Pajeon (Scallion Pancake)|有名葱煎饼|評判のパジョン
배부른고양이|The Full Cat|吃饱的猫|おなかいっぱいの猫
오대양수산회센타|Odaeyang Sashimi Center|五大洋生鱼片中心|五大洋 刺身センター
동해바다자연산|East Sea Wild-Caught Sashimi|东海天然生鱼片|東海 天然刺身
하조대횟집|Hajodae Sashimi|河赵台生鱼片|河趙台刺身店
뚱이네마실|Ttungi's|胖胖家|トゥンイネ
중광정리토종닭|Junggwangjeong Native Chicken|中光丁里土鸡|中光丁里 地鶏
춘천닭갈비한식전문|Chuncheon Dakgalbi & Korean Food|春川铁板鸡·韩餐|春川タッカルビ・韓食
시실리|Sicily Grill|西西里烤肉|シシリー
대왕갈비|Daewang Galbi|大王排骨|テワンカルビ
하조대평양면옥|Hajodae Pyongyang Naengmyeon|河赵台平壤冷面|河趙台 平壌冷麺
너랑횟집|Neorang Sashimi|与你生鱼片|ノラン刺身店
갑산메밀국수|Gapsan Buckwheat Noodles|甲山荞麦面|甲山そば
어촌마을물회섭국|Fishing Village Mulhoe & Mussel Soup|渔村凉拌生鱼片汤·贻贝汤|漁村 ムルフェ・ソプクク（ムール貝汁）
다락막국수|Darak Makguksu|阁楼荞麦凉面|タラク マッククス
양양막국수|Yangyang Makguksu|襄阳荞麦凉面|襄陽マッククス
양양순두부짬뽕|Yangyang Sundubu Jjamppong|襄阳嫩豆腐炒码面|襄陽 スンドゥブチャンポン
양양순두부식당|Yangyang Sundubu Restaurant|襄阳嫩豆腐食堂|襄陽 スンドゥブ食堂
최가네밥집|Choi's Bapjip|崔家饭店|チェさんちのごはん
백정함재율|Baekjeong Ham Jae-yul|白丁烤肉 咸在律|ペクチョン ハムジェユル
봉순이|Bongsuni|凤顺|ポンスニ
죽도식당|Jukdo Restaurant|竹岛食堂|チュクト食堂
양양하다|Yangyanghada|襄阳哈达|ヤンヤンハダ
인구비치|Ingu Beach|仁邱海滩|仁邱ビーチ
싱게물보말칼국수|Singgemul Bomal (Sea Snail) Kalguksu|Singgemul 海螺刀削面|シンゲムル ポマル カルグクス
어살아있네|Eo Sarainne (Fresh Fish)|鲜活鱼|オ サラインネ
백일|Baegil|百日|ペギル
사랑식당|Sarang Restaurant|爱食堂|サラン食堂
만인정|Maninjeong|万人情|マニンジョン
바사팬|Basapan|Basapan|バサパン
제주모퉁이돌|Jeju Motungidol|济州转角石|済州モトゥンイドル
성안식당|Seongan Restaurant|城内食堂|城内食堂
옛날국수갤러리|Old-Style Noodle Gallery|传统面条画廊|昔ながらの麺ギャラリー
금자매|Geum Sisters|金姐妹|クム姉妹
지서개식당|Jiseogae Restaurant|Jiseogae 食堂|チソゲ食堂
행복오뚜기|Haengbok Ottugi|幸福不倒翁|幸せオットゥギ
저지해장국|Jeoji Haejangguk|楮旨醒酒汤|楮旨ヘジャングク
우리집다음에맛있는집양평해장국|Second-Best Yangpyeong Haejangguk|仅次于我家的杨平醒酒汤|わが家の次においしい楊平ヘジャングク
닥몰해장국|Dakmol Haejangguk|Dakmol 醒酒汤|タクモル ヘジャングク
돔베고기닭칼국수|Dombe Pork & Chicken Kalguksu|砧板肉·鸡肉刀削面|トンベコギ・鶏カルグクス
모록밭|Morokbat|Morokbat|モロクバッ
큰길|Keungil|大路|クンギル
동백부엌|Dongbaek (Camellia) Kitchen|山茶花厨房|椿のキッチン
비자림로606가든국밥|Bijarim-ro 606 Garden Gukbap|榧子林路606花园汤饭|榧子林路606 ガーデンクッパ
아라연|Arayeon|Arayeon|アラヨン
에코하우스|Eco House|Eco House|エコハウス
하늘래기|Haneullaegi|Haneullaegi 面馆|ハヌルレギ
금보가든|Geumbo Garden|金宝花园|金宝ガーデン
삼다온|Samdaon|三多温|サムダオン
설문대할망큘라3|Seolmundae Halmang Cula 3|雪门台奶奶3|ソルムンデハルマン キュラ3
지안이네순대국|Jian's Sundae Soup|智安家血肠汤|ジアンさんちのスンデクク
송이와국진이네|Songi & Gukjin's|松伊与国真家|ソンイとククジンの店
양리단길라운지|Yangridan-gil Lounge|襄里团路 Lounge|ヤンリダンギル ラウンジ
바다한그릇|Bada Hangeureut (A Bowl of the Sea)|一碗大海|海の一杯
시옫시옫|Siot Siot|Siot Siot|シオッシオッ
넝쿨담쟁이|Neongkul Damjaengi (Ivy)|藤蔓常春藤|ツタの家
`;

/**
 * 사람이 고른 식당(src/data/foodPicks.json)의 이름 — 그 가게에만 씀 (같은 상호가 다른 동네에도 있어서)
 * 한 줄에 "상가정보 상호|영어|중국어|일본어|화면에 보일 한국어 이름(상호가 어색하게 적힌 곳만)"
 */
const PICKED = `
잡방|Ikseon Jabbang|益善杂房|益善チャッパン|익선잡방
고가빈커리하우스|Goga Bin Curry House|高家Bin咖喱屋|コガビン カレーハウス
멜팅샵|Melting Shop|Melting Shop|メルティングショップ
오레노야끼|Oreno Yaki|Oreno Yaki|オレノヤキ|오레노 야끼
다운타우너|Downtowner Anguk|Downtowner 安国店|ダウンタウナー 安国|다운타우너 안국
후라토|Furato Restaurant|Furato食堂|フラト食堂|후라토식당
금성회관시청 직영점|Geumseong Hoegwan City Hall|金星会馆 市厅店|金星会館 市庁店|금성회관 시청직영점
청와옥 을지로점|Cheongwaok Euljiro (Sundae Soup)|青瓦屋 乙支路店|青瓦屋 乙支路店
떼르세로코스테스|Tercero Costes|Tercero Costes|テルセロ コステス|떼르세로 코스테스
알에프디란주칼면|Lanzhou Knife-Cut Noodles|兰州刀削面|蘭州刀削麺|란주칼면
이태리국시한남|Itaeri Guksi Hannam (Pasta)|意大利面馆 汉南|イタリククシ 漢南|이태리국시 한남
능동미나리|Neungdong Minari|陵洞水芹|ヌンドンミナリ（セリ）
르번미 이촌점|Le Banh Mi Ichon|Le Banh Mi 二村店|ル・バインミー 二村店
도야집|Doyajip (Pork BBQ)|都亚家烤猪肉|トヤジプ（豚焼肉）
어번그룹바토스이태원점|Vatos Urban Tacos Itaewon|Vatos墨西哥卷饼 梨泰院店|バトス アーバンタコス 梨泰院|바토스 이태원점
르미야|Lemiya|Lemiya|ルミヤ
페레힐|Pere Hill|Pere Hill|ペレヒル
청류|Cheongryu Eunpyeong Hanok Village|清流|清流（チョンニュ）
카츠업|Katsu Up|Katsu Up炸猪排|カツアップ
카라멘야|Karamenya|辛拉面屋|カラメンヤ
중국연경연희점|Yanjing Chinese Restaurant Yeonhui|燕京 延禧店|燕京 延禧店|연경 연희점
목란|Mokran (Chinese)|木兰|木蘭（モクラン）
연희김밥|Yeonhui Gimbap|延禧紫菜包饭|延禧キンパ
미쁘동|Mippeudong (Rice Bowls)|Mippeudong盖饭|ミップ丼
우이락망원 본점|Uirak Mangwon (Jeon & Makgeolli)|雨而乐 望远总店|ウイラク 望遠本店|우이락 망원본점
육지|Yukji|陆地|ユクチ
츠케루|Tsukeru|Tsukeru沾面|つける
연하동|Yeonhadong|Yeonhadong|ヨンハドン
셔우드|Sherwood Pizza|Sherwood披萨|シャーウッド
뉴욕아파트먼트|New York Apartment|New York Apartment|ニューヨークアパートメント|뉴욕 아파트먼트
테이커테이블|Taker Table|Taker Table|テイカーテーブル
전원짚불뼈구이|Jeonwon Straw-Fire Grilled Pork Ribs|田园稻草火烤骨|チョンウォン 藁火焼き骨付き肉
무탄코엑스몰 본점|Mutan COEX Mall|Mutan COEX店|ムタン COEXモール|무탄 코엑스몰점
류몽민|Ryumongmin|柳梦民|リュモンミン
동경산책|Tokyo Sanchaek Seokchon Lake|东京散步|東京散策
고든램지버거롯데월드몰점|Gordon Ramsay Burger Lotte World Mall|戈登·拉姆齐汉堡 乐天世界购物中心店|ゴードン・ラムゼイ・バーガー ロッテワールドモール|고든램지버거 롯데월드몰점
배키|Baeki Yonbang|Baeki Yonbang|ベキヨンバン|배키욘방
해목|Haemok Lotte World Mall|海木 乐天世界购物中心店|海木 ロッテワールドモール|해목 롯데월드몰점
표현식당 방이점|Pyohyeon Sikdang Bangi|表现食堂 芳荑店|ピョヒョン食堂 芳荑店
대팔이네|Daepal's Gopchang|大八家烤牛肠|テパリネ コプチャン|대팔이네곱창
더식당|The Sikdang|The食堂|ザ・シクタン
스시야미|Sushi Yami|Sushi Yami寿司|スシヤミ
미친막창|Michin Makchang (Grilled Offal)|疯狂烤猪大肠|ミチン マクチャン
장인닭갈비남포|Jangin Dakgalbi Nampo|匠人铁板鸡 南浦|匠人タッカルビ 南浦|장인닭갈비 남포점
안쪽집|Anjjokjip|里屋|アンチョクチプ
깡통사거리분식|Kkangtong Sageori Bunsik|罐头市场路口小吃|カントン四つ角粉食
뽕사시미|Ppong Sashimi|Ppong生鱼片|ポン刺身
모시모시|Moshi Moshi Sushi|Moshi Moshi寿司|もしもし寿司|모시모시 스시
한월횟집|Hanwol Raw Fish Restaurant|汉月生鱼片店|ハンウォル刺身店
1969부원동칼국수부 산본점|1969 Buwon-dong Kalguksu|1969富原洞刀削面|1969 富院洞カルグクス|1969부원동칼국수
깡돼후야시장|Kkangdwaehu|Kkangdwaehu夜市|カンデフ|깡돼후
이승학돈까스|Lee Seung-hak Donkatsu|李承鹤炸猪排|イ・スンハクとんかつ
그집|Geujip Gop-dori-tang (Spicy Chicken & Tripe)|那家牛肠炖鸡|クジプ コプトリタン|그집곱도리탕
부엉이마을|Buengi Maeul|猫头鹰村|プオンイマウル
종각집|Jonggakjip (Noodles)|钟阁家面馆|鐘閣チプ
최고밀양돼지국밥|Choego Miryang Pork Soup|最高密阳猪肉汤饭|チェゴ密陽テジクッパ
무신명품민물장어|Musin Premium Freshwater Eel|武信名品河鳗|ムシン名品うなぎ
남도갈비|Namdo Galbi|南道排骨|南道カルビ
참새방앗간|Chamsae Bangatgan|麻雀磨坊|チャムセパンアッカン
우연지|Uyeonji|Uyeonji|ウヨンジ
명품물회 송도점|Myeongpum Mulhoe Songdo|名品凉拌生鱼片汤 松岛店|名品ムルフェ 松島店
코리태리|Koritaly|Koritaly|コリタリー
경북산꼼장어|Gyeongbuk Grilled Hagfish|庆北活盲鳗|慶北コムジャンオ（ヌタウナギ）
주렁박|Jureongbak|葫芦家|チュロンバク
소문난불백|Somunnan Bulbaek (Pork Bulgogi Set)|有名烤肉套餐|ソムンナン プルベク
또시아|Ttosia|Ttosia越南菜|トシア
도날드즉석떡뽁기|Donald Instant Tteokbokki|Donald即煮炒年糕|ドナルド即席トッポッキ|도날드 즉석떡볶이
빨간등대|Ppalgan Deungdae (Raw Fish)|红灯塔生鱼片|赤い灯台 刺身
올리버다이너|Oliver Diner|Oliver Diner|オリバーダイナー|올리버 다이너
톤섬|Tonsum|Tonsum|トンソム
제주할매순대국밥|Jeju Halmae Sundae Gukbap|济州奶奶血肠汤饭|チェジュハルメ スンデクッパ
도우개러지|Dough Garage Pizza|Dough Garage披萨|ドウガレージ ピザ|도우개러지 피자
수라상|Surasang (Private-Room BBQ)|御膳烤肉|スラサン
피클스|Pickles|Pickles|ピクルス
한끼맛있다|Hankki Masitda|一顿美味|ハンキマシッタ
라멘야|Ramenya|拉面屋|ラーメン屋
프리윌피자|Free Will Pizza|Free Will披萨|フリーウィルピザ
판나|Panna|Panna|パンナ
서면페이센동 본점|Peisen-dong Seomyeon (Seafood Rice Bowl)|西面海鲜盖饭|西面ペイセン丼|페이센동 서면본점
물찬제비|Mulchan Jebi|Mulchan Jebi|ムルチャンチェビ
이또이스시|Itoi Sushi|Itoi寿司|イトイ寿司
카츠키친|Katsu Kitchen|Katsu Kitchen炸猪排|カツキッチン
신촌양푼이|Sinchon Yangpuni|新村铜盆料理|シンチョン ヤンプニ
반핀|Banpin (Vietnamese)|Banpin越南菜|バンピン
후발대|Hubaldae|后发队|フバルデ
하루우동|Haru Udon|Haru乌冬|ハルうどん
스시이안앤서면전포 직영점|Sushi Ian Seomyeon Jeonpo|Sushi Ian 西面田浦店|寿司イアン 西面田浦店|스시이안앤 서면전포점
하선옥|Haseonok|河善屋|ハソノク
몽뜰|Mongtteul|Mongtteul|モントゥル
낙불집|Nakbuljip (Spicy Octopus & Bulgogi)|章鱼烤肉家|ナクプルチプ（タコプルコギ）
도희네|Dohee's Grilled Clams|道熙家烤贝|トヒネ 貝焼き|도희네 조개구이
달인막창|Darin Makchang (Grilled Offal)|达人烤猪大肠|達人マクチャン
승한막창|Seunghan Makchang|胜汉烤猪大肠|スンハン マクチャン
루아앤티그리|Lua & Tigri|Lua & Tigri|ルア＆ティグリ
극동돼지국밥|Geukdong Pork Soup|极东猪肉汤饭|極東テジクッパ
미포집엔구덕포|Mipojip Songjeong|尾浦家 松亭店|ミポチプ 松亭店|미포집 송정점
디지컴퍼니한다솥|Handasot Haeridan-gil (Pot Rice)|Handasot锅饭 海理团路店|ハンダソッ 海理団キル|한다솥 해리단길점
삼도축산식육식당|Samdo Butcher's BBQ|三道畜产烤肉店|三道畜産 焼肉食堂|삼도축산
다대포돌짜장|Dadaepo Stone-Plate Jjajang|多大浦石板炸酱面|多大浦 石焼きジャージャー麺
불쭈왕쭈꾸미|Buljju King Jjukkumi (Spicy Webfoot Octopus)|王牌辣炒短蛸|プルチュ王チュクミ
참숯왕소금구이|Jidaeru Charcoal Salt-Grilled Pork|炭火盐烤猪肉|炭火 王塩焼き|지대루참숯왕소금구이
만서리이가네막국수|Lee's Makguksu|李家荞麦凉面|イさんちのマックッス|만서리 이가네막국수
갓지동부산장전점|Gatjidong Busan Jangjeon|Gatjidong寿司 釜山长箭店|カッチドン 釜山長箭店|갓지동 부산장전점
광안리진양호횟집|Jinyangho Raw Fish Gwangalli|晋阳湖生鱼片 广安里|チニャンホ刺身店 広安里|광안리 진양호횟집
청춘조개포차광안 직영점|Cheongchun Clam Pocha Gwangalli|青春贝类大排档 广安店|青春貝ポチャ 広安店|청춘조개 광안점
조개뷰광안 본점|Jogae View Gwangalli (Grilled Clams)|贝景烤贝 广安总店|チョゲビュー 広安本店|조개뷰 광안본점
청산1954|Cheongsan 1954|青山1954|青山1954
돌닭|Doldak (Stone-Grilled Chicken)|石板烤鸡|トルダク
톤쇼우|Tonshou|豚照炸猪排|とんしょう
조개남바완|Jogae Number One (Grilled Clams)|贝类No.1|貝ナンバーワン
광안리해린횟집|Haerin Raw Fish Gwangalli|海麟生鱼片 广安里|ヘリン刺身店 広安里|광안리 해린횟집
용이초밥|Yongi Sushi|龙伊寿司|ヨンイ寿司
조개한상광안 본점|Jogae Hansang Gwangalli (Clam Feast)|贝类一桌 广安总店|貝ハンサン 広安本店|조개한상 광안본점
광안다찌광안리 본점|Gwangan Datchi|广安Datchi|広安タッチ 広安里本店|광안다찌
이낙에산다|Inage Sanda|Inage Sanda|イナゲサンダ
동화집|Donghwajip|童话屋|童話チプ
플렌터|Planter|Planter|プランター
강산푸드바보낙지 기장점|Babo Nakji Gijang (Spicy Octopus)|傻瓜辣章鱼 机张店|パボナクチ 機張店|바보낙지 기장점
파도정원|Pado Garden (Oven-Grilled Fish)|波涛庭园烤鱼|波の庭園 かまど焼き魚|파도정원 화덕생선구이
갈치음식점궁서체|Gungseoche Galchi (Cutlassfish)|宫书体带鱼料理|宮書体 タチウオ料理|갈치음식점 궁서체
금돈상회|Geumdon Sanghoe (Black Pork)|金豚商会|金豚商会
서울분식|Seoul Bunsik|首尔小吃店|ソウル粉食
스스럼|Seuseureom|Seuseureom|ススロム
매콤달콤오일장떡볶이|Five-Day Market Tteokbokki|五日集市炒年糕|五日市トッポッキ|오일장떡볶이
제주라면 2호점|Jeju Ramyeon No. 2|济州拉面 2号店|チェジュラーメン 2号店
대춘해장국이호점|Daechun Haejangguk Iho|大春醒酒汤 梨湖店|テチュン ヘジャングク 梨湖店|대춘해장국 이호점
제주곶서귀포해물라면|Jeju Got Seafood Ramyeon|济州串海鲜拉面|チェジュゴッ 海鮮ラーメン|제주곶 해물라면
남매네흑돼지|Nammaene Black Pork|兄妹家黑猪肉|ナムメネ黒豚
먹고정|Meokgojeong|Meokgojeong|モッコジョン
국수바다 본점|Guksu Bada|面之海 总店|ククスパダ 本店
까망돼지|Kkamang Black Pork|黑黑猪肉|カマン黒豚
돌담흑돼지중문|Doldam Black Pork Jungmun|石墙黑猪肉 中文|石垣黒豚 中文|돌담흑돼지 중문점
궤네깃도중문흑돼지제주 본점|Gwenegitdo Black Pork Jungmun|Gwenegitdo黑猪肉 中文总店|クェネギット黒豚 中文本店|궤네깃도 중문흑돼지
서귀포중문마리조아|Marijoa Jungmun|Marijoa 中文店|マリジョア 中文店|마리조아 중문점
제주훈도애월흑돼지|Hundo Aewol Black Pork|薰道涯月黑猪肉|フンド 涯月黒豚|훈도 애월흑돼지
애월온기|Aewol Ongi|涯月温气|涯月オンギ
애월해송횟집|Haesong Raw Fish Aewol|海松生鱼片 涯月|涯月 海松刺身店
어박사|Eobaksa (Dr. Fish)|鱼博士|魚博士
제주정직한돈협재한림점|Honest Pork Hyeopjae|济州正直猪肉 挟才店|チェジュ正直な豚 挟才店|제주정직한돈 협재점
제주협재리식당|Hyeopjae-ri Restaurant|挟才里食堂|挟才里食堂|협재리식당
갈치도|Galchido (Cutlassfish)|带鱼岛|カルチド
제주흑돼지감성돈협재 본점|Gamseongdon Black Pork Hyeopjae|感性豚黑猪肉 挟才总店|カムソンドン黒豚 挟才本店|감성돈 협재본점
오만정성|Oman Jeongseong|五万诚心|オマンジョンソン
도돈|Dodon Black Pork|道豚|トドン
한경가든|Hangyeong Garden|翰京花园|翰京ガーデン
제주베지스|Jeju Veggies|Jeju Veggies|チェジュベジーズ
저지면옥|Jeoji Myeonok (Cold Noodles)|楮旨冷面屋|楮旨麺屋
그린사이공|Green Saigon|Green Saigon|グリーンサイゴン
더애월김치찌개저지점 전문점|The Aewol Kimchi-jjigae Jeoji|The涯月泡菜汤 楮旨店|ザ・エウォル キムチチゲ 楮旨店|더애월 저지점
릇|Reut|Reut|ルッ
청수미방|Cheongsu Mibang|清水味房|清水味房
큰돈가서쪽대표 본점|Keundonga (Black Pork)|大豚家 总店|クンドンガ 本店|큰돈가 본점
송악산해물라면오빠네본가|Oppane Seafood Ramyeon Songaksan|松岳山哥哥家海鲜拉面|松岳山 オッパネ海鮮ラーメン|송악산 해물라면오빠네
산방산흑돼지|Sanbangsan Black Pork|山房山黑猪肉|山房山黒豚
산방산나들목|Sanbangsan Nadeulmok|山房山路口食堂|山房山ナドゥルモク
사계흑돼지산방 산본점|Sagye Black Pork Sanbangsan|沙溪黑猪肉 山房山总店|沙渓黒豚 山房山本店|사계흑돼지 산방산본점
고은물식당|Goeunmul Restaurant|Goeunmul食堂|コウンムル食堂
더비치크랩|The Beach Crab|The Beach Crab螃蟹|ザ・ビーチクラブ（カニ）
모먼트게스트하우스;팔미돈가|Palmi Donga (Pork BBQ)|八味豚家|八味豚家|팔미돈가
산방도감|Sanbang Dogam|山房图鉴|山房図鑑
표선흑돼지삼형제|Three Brothers Black Pork Pyoseon|表善黑猪肉三兄弟|表善 黒豚三兄弟|흑돼지삼형제
표선어로횟집서귀포시 본점|Eoro Raw Fish Pyoseon|表善渔捞生鱼片|表善 オロ刺身店|표선어로횟집
검은여식당 본점|Geomeunnyeo Restaurant|黑礁食堂 总店|コムンニョ食堂 本店|검은여식당
돌담칼국수|Doldam Kalguksu Pyoseon|石墙刀削面 表善|石垣カルグクス 表善|표선 돌담칼국수
삼신할망밥상|Samsin Halmang Bapsang|三神奶奶饭桌|サムシンハルマン食卓
황금뱃지|Golden Badge Pyoseon|黄金徽章 表善店|黄金バッジ 表善店
표선해비치에갓더라면|Gatdeo Ramyeon Pyoseon Haevichi|表善Haevichi海鲜拉面|カットラーメン 表善ヘビチ|표선 해비치에 갓더라면
흑돼지브라더스 본점|Black Pork Brothers|黑猪肉兄弟 总店|黒豚ブラザーズ 本店
남돈가|Namdonga (Pork BBQ)|南豚家|南豚家
비스트로유오|Bistro Yuo|Bistro Yuo|ビストロ ユオ|비스트로 유오
주원푸드서비스성산봄죽칼국수|Seongsan Bomjuk Kalguksu|城山春粥刀削面|城山ポムジュクカルグクス|성산봄죽칼국수
성산바다풍경회포장|Seongsan Bada Punggyeong (Raw Fish)|城山海景生鱼片|城山 海の風景 刺身|성산바다풍경
성산흑돈쭐|Seongsan Heukdonjjul (Black Pork)|城山黑猪肉Heukdonjjul|城山フクドンチュル
어물전|Jeju Eomuljeon (Seafood)|济州鱼物廛|チェジュ魚物廛|제주어물전
중앙식당반값흑돼지성 산본점|Jungang Restaurant Black Pork Seongsan|中央食堂黑猪肉 城山总店|中央食堂 黒豚 城山本店|중앙식당 흑돼지 성산본점
칠돈가seongsanagain|Childonga Seongsan (Black Pork)|七豚家 城山|七豚家 城山|칠돈가 성산
육성가|Yukseongga Black Pork|肉城家黑猪肉|ユクソンガ黒豚|성산흑돼지 육성가
몰마농|Molmanong (Seafood Ramyeon)|Molmanong海鲜拉面|モルマノン 海鮮ラーメン
도민상회월정점|Domin Sanghoe Woljeong|岛民商会 月汀店|島民商会 月汀店|도민상회 월정점
숙자네숟가락젓가락|Sukja's Spoon & Chopsticks|淑子家勺子筷子|スクチャネ スプーンと箸
정민이네갈치월정 본점|Jeongmin's Galchi Woljeong (Cutlassfish)|正民家带鱼 月汀总店|チョンミニネ タチウオ 月汀本店|정민이네갈치 월정본점
제주로움|Jejuroum|Jejuroum|チェジュロウム
영희네우럭명가|Yeonghui's Fried Rockfish|英姬家炸石斑鱼|ヨンヒネ メバル唐揚げ
제주순풍해장국 함덕점|Sunpung Haejangguk Hamdeok|顺风醒酒汤 咸德店|順風ヘジャングク 咸徳店|제주순풍해장국 함덕점
화로위함덕흑돼지보리짚불구이|Hwarowi Straw-Fire Black Pork Hamdeok|炉上咸德黑猪肉麦秆火烤|ファロウィ 咸徳黒豚 藁火焼き|화로위 함덕흑돼지
함덕고등어쌈밥|Hamdeok Mackerel Ssambap|咸德青花鱼包饭|咸徳 サバのサムパプ
여기고씨네제주 함덕점|Yeogi Gossine Hamdeok|高氏家 咸德店|ヨギコシネ 咸徳店|여기고씨네 함덕점
계절식탁 함덕점|Seasonal Table Hamdeok|季节餐桌 咸德店|季節の食卓 咸徳店
함덕흑돼지우돈향|Udonhyang Black Pork Hamdeok|牛豚香黑猪肉 咸德|牛豚香 咸徳黒豚|함덕흑돼지 우돈향
갈치옥|Galchiok (Cutlassfish)|带鱼屋|カルチオク
함덕연옥|Hamdeok Yeonok|咸德莲玉|咸徳ヨノク
할매고등어쌈밥반값할인|Halmae Mackerel Ssambap|奶奶青花鱼包饭|ハルメ サバのサムパプ|할매고등어쌈밥
이어돈함덕그첫번째이야기|Ieodon Hamdeok (Black Pork)|Ieodon黑猪肉 咸德|イオドン 咸徳|이어돈 함덕
불차돌해장국함덕|Bul Chadol Haejangguk Hamdeok|火牛胸肉醒酒汤 咸德|プルチャドル ヘジャングク 咸徳|불차돌해장국 함덕
해안로|Haeanro Bomal Kalguksu|海岸路海螺刀削面|海岸路 ボマルカルグクス|해안로 보말칼국수
해장살롱|Haejang Salon|醒酒沙龙|ヘジャンサロン
제주갈치명가|Jeju Galchi Myeongga (Cutlassfish)|济州带鱼名家|チェジュ タチウオ名家
제주흑돼지함덕그때그집|Geuttae Geujip Black Pork Hamdeok|那时那家黑猪肉 咸德|クッテクジプ黒豚 咸徳|그때그집 함덕
우도물들이|Udo Muldeuri|牛岛Muldeuri|牛島ムルドゥリ
해신짬뽕|Haesin Jjamppong|海神炒码面|海神チャンポン
톨칸이|Tolkani|Tolkani|トルカニ
피넛아일랜드|Peanut Island|花生岛|ピーナッツアイランド|피넛 아일랜드
우도돌담집|Udo Doldamjip|牛岛石墙屋|牛島 石垣の家
검멀레슈퍼|Geommeolle Super|黑沙海滩小店|コムモルレ スーパー
로카츠|Rokatsu|Rokatsu炸猪排|ロカツ
우도짜장면집|Udo Jajangmyeon House|牛岛炸酱面馆|牛島ジャージャー麺の店
제주산방식당우도점|Sanbang Restaurant Udo (Wheat Noodles)|山房食堂 牛岛店|山房食堂 牛島店|제주산방식당 우도점
제주삼춘네우도점|Jeju Samchunne Udo|济州三春家 牛岛店|チェジュサムチュンネ 牛島店|제주삼춘네 우도점
봉추반점|Bongchu Chinese Restaurant|凤雏饭店|鳳雛飯店
소섬바라기|Soseom Baragi|Soseom Baragi|ソソムパラギ
우육면관|Niroumianguan (Beef Noodle Soup)|牛肉面馆|牛肉麺館
삼겹살 전문점 대통령|Daetongnyeong Samgyeopsal|总统五花肉专门店|サムギョプサル専門店 テトンニョン
필동함박 본점|Pildong Hambak (Hamburg Steak)|笔洞汉堡排 总店|筆洞ハンバーグ 本店
이태리국시성수 주식회사|Itaeri Guksi Seongsu (Pasta)|意大利面馆 圣水|イタリククシ 聖水|이태리국시 성수
연희동칼국수|Yeonhui-dong Kalguksu|延禧洞刀削面|延禧洞カルグクス
연남동 베르데|Verde Yeonnam-dong|Verde 延南洞|ベルデ 延南洞
빌라더다이닝(Villa The Dining)|Villa The Dining|Villa The Dining|ヴィラ・ザ・ダイニング|빌라 더 다이닝
육몽|Yukmong (Pork BBQ)|肉梦|ユンモン
호우섬|Howoo Seom The Hyundai Seoul (Chinese)|Howoo Seom中餐|ホウソム（中華）
이태리국시 도산공원|Itaeri Guksi Dosan Park (Pasta)|意大利面馆 岛山公园|イタリククシ 島山公園
군스빽립|Gun's Back Ribs|Gun's猪肋排|グンズ バックリブ
본참치|Bon Chamchi (Tuna)|本金枪鱼|ボンチャムチ（まぐろ）
칸다소바|Kanda Soba|神田荞麦面|神田そば
고결|Gogyeol|高洁|コギョル
돈바당|Donbadang (Black Pork)|豚海|トンバダン
문개|Mungae (Octopus Seafood Ramyeon)|Mungae章鱼海鲜拉面|ムンゲ（タコ海鮮ラーメン）
동화가든|Donghwa Garden (Jjamppong Sundubu)|东华花园（炒码嫩豆腐）|トンファガーデン（チャンポン純豆腐）|동화가든
강릉수제어묵고로케|Gangneung Handmade Fishcake Croquettes|江陵手工鱼饼可乐饼|江陵 手作りおでんコロッケ
배니닭강정|Baeni Dakgangjeong|Baeni甜辣炸鸡|ペニ タッカンジョン|배니닭강정
강릉엄지네꼬막집.엄지네포장마차|Eomjine Pojangmacha (Cockles)|大拇指家布帐马车（泥蚶）|オムジネ ポジャンマチャ（コマク）|엄지네포장마차
나상명강릉초당순두부|Na Sang-myeong Chodang Sundubu|罗相明草堂嫩豆腐|ナ・サンミョン 草堂純豆腐|나상명 강릉초당순두부
초당훈이순두부짬뽕|Chodang Huni Sundubu Jjamppong|草堂勋儿嫩豆腐炒码面|草堂フニ 純豆腐チャンポン|초당훈이순두부짬뽕
동해|Gyeongpo Donghae Raw Fish|镜浦东海生鱼片店|鏡浦 東海刺身店|경포동해횟집
고고횟집|Gogo Raw Fish House|Gogo生鱼片店|ゴゴ刺身店
최대게 본점|Gangneung Choi Daege (Snow Crab)|江陵崔大蟹 总店|江陵 チェ・デゲ 本店（ズワイガニ）|강릉최대게 본점
솔향대게|Solhyang Daege (Snow Crab)|松香雪蟹|ソルヒャン ズワイガニ
다이닝조개 본점|Dining Jogae (Clams)|Dining Jogae烤贝 总店|ダイニング チョゲ 本店（貝料理）|다이닝조개 강릉본점
정은숙초당순두부초당면옥|Jeong Eun-suk Chodang Sundubu|郑恩淑草堂嫩豆腐|チョン・ウンスク 草堂純豆腐|정은숙초당순두부
강릉신대게나라|Sin Daege Nara (Snow Crab)|新雪蟹王国|新ズワイガニの国
삼교리동치미막국수|Samgyo-ri Dongchimi Makguksu|三桥里萝卜水泡菜荞麦凉面|三橋里トンチミマッククス
영덕대게횟집|Yeongdeok Daege (Snow Crab)|盈德雪蟹|盈徳ズワイガニ|영덕대게 1호점
강릉감자닭강정|Gangneung Potato Dakgangjeong|江陵土豆甜辣炸鸡|江陵 じゃがいもタッカンジョン
황금오징어순대|Golden Squid Sundae|黄金鱿鱼米肠|黄金イカスンデ|강릉원조누룽지 황금오징어순대
차현희순두부청국장|Cha Hyeon-hui Sundubu & Cheonggukjang|车贤姬嫩豆腐清麹酱|チャ・ヒョンヒ 純豆腐・清麹醤
대게특별시|Daege City (Snow Crab)|雪蟹特别市|ズワイガニ特別市
대영유통|Daeyeong Snow Crab|大永雪蟹|テヨン ズワイガニ|강릉대영유통
샌마르|San Mar (Pizza)|San Mar披萨|サンマル（ピザ）
주문진홍게무한리필|Jumunjin Red Snow Crab All-You-Can-Eat|注文津红雪蟹自助|注文津 紅ズワイガニ食べ放題|주문진홍게
이미자강릉초당콩감자탕|Chodang Bean Gamjatang|草堂豆脊骨土豆汤|草堂 豆カムジャタン|강릉초당콩감자탕
바다를담다|Badareul Damda (Seafood)|盛满大海（海鲜）|パダルル タムダ（海鮮）|바다를 담다
브라보칼국수강릉 본점|Bravo Kalguksu|Bravo刀切面 总店|ブラボー カルグクス 本店|브라보칼국수 강릉본점
까치칼국수|Kkachi Kalguksu|喜鹊刀切面|カチ カルグクス
소나무집초당순두부|Sonamujip Chodang Sundubu|松树家草堂嫩豆腐|松の家 草堂純豆腐
기와옥초당순두부강릉 본점|Giwaok Chodang Sundubu|瓦屋草堂嫩豆腐 总店|キワオク 草堂純豆腐 本店|기와옥초당순두부 강릉본점
초당오죽헌소갈비찜|Ojukheon Braised Beef Ribs|乌竹轩炖牛排骨|烏竹軒 牛カルビチム|오죽헌소갈비찜
짬뽕1번지|Gangneung Jjamppong No. 1|江陵炒码面1号|江陵チャンポン1番地|강릉짬뽕1번지
교동반점|Gyodong Banjeom (Jjamppong)|校洞饭店（炒码面）|校洞飯店（チャンポン）|원조강릉교동반점 본점
바다마을횟집|Bada Village Raw Fish House|海边村生鱼片店|海の村 刺身店
강릉교동대게|Gyodong Daege (Snow Crab)|校洞雪蟹|校洞ズワイガニ|교동대게 강릉본점
강릉한우금송아지|Golden Calf Hanwoo|江陵韩牛金牛犊|江陵韓牛 金の子牛|강릉한우 금송아지
강릉엄지네꼬막집 1호점|Eomjine Cockles No. 1|大拇指家泥蚶店 1号店|オムジネ コマク専門店 1号店
중앙시장횟집|Jungang Market Raw Fish (Blue Sign)|中央市场生鱼片（蓝招牌）|中央市場 刺身店（青い看板）|중앙시장 횟집 파란간판집
정동진보스대게|Jeongdongjin Boss Snow Crab|正东津Boss雪蟹|正東津 ボスズワイガニ|정동진 보스대게
형제칼국수|Hyeongje Kalguksu (Spicy)|兄弟刀切面（辣酱）|兄弟カルグクス（辛口）
인생물회|Insaeng Mulhoe|人生凉拌生鱼片|インセン ムルフェ
강릉다물선횟집|Damulseon Raw Fish House|多勿船生鱼片店|タムルソン刺身店
감자바우|Gamja Bau (Jang Kalguksu)|土豆石头（辣酱刀切面）|カムジャバウ（醤カルグクス）|감자바우 장칼국수
썬한식|Sun Hansik|Sun韩餐|サン韓食|썬한식 정동진 본점
금학칼국수분식|Geumhak Kalguksu|金鹤刀切面|金鶴カルグクス|금학칼국수
강릉순두부장칼국수|Gangneung Sundubu & Jang Kalguksu|江陵嫩豆腐辣酱刀切面|江陵 純豆腐・醤カルグクス
안반데기바이강릉길감자|Gangneung Gil Gamja (Street Potatoes)|江陵街头土豆|江陵キルカムジャ（じゃがいも）|강릉길감자
아스따|Asta (Pasta)|Asta意面|アスタ（パスタ）|강릉파스타 아스따
해동대게|Haedong Daege (Snow Crab)|海东雪蟹|海東ズワイガニ
여포갈비|Yeopo Galbi|吕布排骨|ヨポカルビ
큰기와집|Keun Giwajip|大瓦房|クンギワチプ
해돈가|Haedonga (Pork BBQ)|海豚家（烤猪肉）|ヘドンガ（豚焼肉）
동일장칼국수|Dongil Jang Kalguksu|东日辣酱刀切面|東一 醤カルグクス
선채향|Seonchaehyang (Kalguksu)|仙菜香（刀切面）|ソンチェヒャン（カルグクス）
내마음에찜강릉 본점|Naemaeume Jjim (Braised Fish)|我心中的炖鱼 总店|ネマウメ チム 本店（蒸し煮）|내마음에찜 강릉본점
정동진어부횟집|Eobu Raw Fish House|正东津渔夫生鱼片店|正東津 漁師の刺身店|어부횟집
버거웍스|Burger Works|Burger Works汉堡|バーガーワークス
리틀다이너|Little Diner (Pizza)|Little Diner披萨|リトルダイナー（ピザ）
온정당|Onjeongdang|温情堂|温情堂
스테이크킹강릉점|Steak King Gangneung|Steak King牛排 江陵店|ステーキキング 江陵店|스테이크킹
너울|Neoul Jumak|浪涛酒幕|ノウル酒幕|너울주막
이쉐프의돈까스|Chef Lee's Donkatsu|李主厨炸猪排|イ・シェフのとんかつ
짬뽕한선생|Jjamppong Hanseonsaeng|韩先生炒码面|チャンポン韓先生|강릉짬뽕한선생
강릉조개랑대게랑|Jogaerang Daegerang (Clams & Crab)|江陵贝与蟹|江陵 貝とカニ|강릉 조개랑 대게랑 본점
더크랩인강릉|The Crab in Gangneung|The Crab in 江陵|ザ・クラブ・イン江陵（カニ）
영동막국수|Yeongdong Makguksu|岭东荞麦凉面|嶺東マッククス
예당|Yedang|艺堂|イェダン
남항진어촌식당|Namhangjin Fishing Village Sikdang|南项津渔村食堂|南項津 漁村食堂
남항진순대국밥|Namhangjin Sundae Gukbap|南项津血肠汤饭|南項津スンデクッパ
선식당입암점|Seon Sikdang|善食堂|ソン食堂|선식당 강릉입암점
남산막국수|Namsan Makguksu|南山荞麦凉面|南山マッククス
애너벨리|Annabel Lee|Annabel Lee西餐厅|アナベル・リー
청초수|Cheongchosu Mulhoe|青草水凉拌生鱼片|青草水ムルフェ|청초수물회 속초본점
만석닭강정|Manseok Dakgangjeong|万石甜辣炸鸡|万石タッカンジョン|만석닭강정 중앙시장점
중앙닭강정 본점|Jungang Dakgangjeong|中央甜辣炸鸡 总店|中央タッカンジョン 本店|중앙닭강정 속초본점
부부활어회센터|Bubu Live Fish Center|夫妇活鱼生鱼片中心|夫婦活魚刺身センター
조개상회속초해수욕장점|Jogae Sanghoe (Clams)|贝壳商会 束草海水浴场店|貝商会 束草海水浴場店|조개상회 속초본점
속초머구리횟집|Meoguri Raw Fish House|潜水员生鱼片店|モグリ刺身店|머구리횟집
88생선구이푸드주|88 Grilled Fish|88烤鱼|88焼き魚|88생선구이
신다신|Sindasin (Abai Sundae)|信多信（阿爸米肠）|シンダシン（アバイスンデ）
명가횟집|Myeongga Raw Fish House|名家生鱼片店|名家刺身店|명가횟집 속초대포항점
동명항대게마을|Dongmyeong Port Crab Village|东明港雪蟹村|東明港ズワイガニ村
단천식당|Dancheon Sikdang (Abai Sundae)|端川食堂（阿爸米肠）|端川食堂（アバイスンデ）
현태네튀김|Hyeontae's Fritters|贤泰家炸物|ヒョンテの天ぷら|현태네튀김 속초중앙시장본점
속초새우아저씨|Sokcho Shrimp Uncle|束草虾大叔|束草エビおじさん
서민갑부똑이네튀김|Ttogine Fritters|Ttogi家炸物|トギネ天ぷら|똑이네 튀김
수빈이네찜|Subin's Braised Seafood|秀彬家炖海鲜|スビンの蒸し煮|수빈이네찜 본점
달빛돈가|Dalbit Donga (Pork BBQ)|月光豚家（烤猪肉）|月明かり豚家（豚焼肉）|달빛돈가 속초본점
탑골막국수|Tapgol Makguksu|塔谷荞麦凉面|タプコルマッククス|속초탑골막국수 본점
강릉초당골짬뽕순두부 속초점|Chodanggol Jjamppong Sundubu Sokcho|草堂谷炒码嫩豆腐 束草店|草堂谷チャンポン純豆腐 束草店
너도대게나도대게|Neodo Daege Nado Daege (Snow Crab)|你也雪蟹我也雪蟹|君もズワイ僕もズワイ
장터순대국 본점|Jangteo Sundaeguk|集市血肠汤 总店|チャントスンデクク 本店|장터순대국
팔팔회센타 본점|Palpal Raw Fish Center|八八生鱼片中心 总店|パルパル刺身センター 本店
양반댁함흥냉면|Yangbandaek Hamheung Naengmyeon|两班宅咸兴冷面|両班宅 咸興冷麺|양반댁함흥냉면 속초본점
임수호남경막국수|Namgyeong Makguksu|南京荞麦凉面 总店|ナムギョンマッククス 本店|남경막국수 본점
코끼리분식|Kokkiri Bunsik|大象小吃店|ゾウ粉食
바다제면속초 본점|Bada Jemyeon (Noodles)|大海制面 总店|海製麺 本店|바다제면 속초본점
북한횟집|Bukhan Raw Fish House|北韩生鱼片店|北韓刺身店|북한횟집 속초대포항본점
만석찜가|Manseok Jjimga (Braised Seafood)|万石炖菜家|万石チムガ（蒸し煮）|만석찜가 속초본점
대포리|Daepori (Raw Fish)|大浦里生鱼片|テポリ（刺身）
모녀가리비|Monyeo Scallops|母女扇贝|母娘ホタテ
속초대게나라홍게마을|Sokcho Daege Nara (Crab)|束草雪蟹王国红蟹村|束草 ズワイガニの国
도천짚불구이|Docheon Straw-fire Grill|道川稻草火烤|道川 わら焼き|도천 짚불구이 본점
나룻배식당|Narutbae Sikdang (Abai Sundae)|渡船食堂（阿爸米肠）|渡し舟食堂（アバイスンデ）|나룻배식당 아바이순대
속초그바다로|Sokcho Geu Badaro (Seafood)|束草那片海（海鲜）|束草 あの海へ（海鮮）
속초동명항게찜|Dongmyeong Port Steamed Crab|东明港蒸蟹|東明港 蒸しガニ
속초문어국밥|Sokcho Octopus Gukbap|束草章鱼汤饭|束草タコクッパ
팔도대게찜|Paldo Steamed Snow Crab|八道蒸雪蟹|八道 蒸しズワイガニ
함흥냉면옥|Hamheung Naengmyeonok|咸兴冷面屋|咸興冷麺屋|함흥냉면옥 속초본점
아바이회국수|Abai Hoe-guksu|阿爸生鱼片拌面|アバイフェグクス
속초중앙상회|Sokcho Jungang Sanghoe|束草中央商会|束草中央商会
스끼다시천국|Sukidashi Heaven Raw Fish|小菜天国生鱼片店|突き出し天国 刺身店|스끼다시천국횟집
속초홍게데이무한리필|Honge Day Red Crab All-You-Can-Eat|红蟹Day自助|紅ズワイデー 食べ放題|속초홍게데이 무한리필
속초대게천국|Sokcho Snow Crab Heaven|束草雪蟹天国|束草ズワイガニ天国
정든식당|Jeongdeun Sikdang (Jang Kalguksu)|亲情食堂（辣酱刀切面）|チョンドゥン食堂（醤カルグクス）
하누정|Hanujeong|韩牛亭|ハヌジョン
해원|Haewon Red Crab All-You-Can-Eat|海源红蟹自助|海源 紅ズワイ食べ放題|해원 홍게 무한리필 속초본점
남포동찹쌀씨앗호떡외할머니뻥튀기|Nampo-dong Seed Hotteok|南浦洞糯米坚果糖饼|南浦洞もち米シアッホットク|남포동찹쌀씨앗호떡
북청전통아바이순대2대 본점|Bukcheong Traditional Abai Sundae|北青传统阿爸米肠 第二代总店|北青 伝統アバイスンデ 二代目本店|북청전통아바이순대 2대본점
유진이네|Yujin's (Abai Sundae)|宥真家（阿爸米肠）|ユジンの店（アバイスンデ）
다래정|Daraejeong Sikdang|猕猴桃亭食堂|タレジョン食堂|다래정식당
승진호홍게무한리필|Seungjinho Red Crab All-You-Can-Eat|胜进号红蟹自助|スンジン号 紅ズワイ食べ放題|승진호 홍게 무한리필
비선대만남의광장|Biseondae Meeting Plaza|飞仙台相会广场|飛仙台 出会いの広場|비선대 만남의광장
하마식당|Hama Sikdang|河马食堂|ハマ食堂
우바다|Ubada (Seafood)|牛海（海鲜）|ウバダ（海鮮）|우바다 양양본점
전라도식당|Jeollado Sikdang|全罗道食堂|全羅道食堂
광주빛고을식당|Gwangju Bitgoeul Sikdang|光州光之乡食堂|光州ピッコウル食堂
금강산대게횟집|Geumgangsan Crab & Raw Fish|金刚山雪蟹生鱼片店|金剛山 ズワイガニ・刺身店
낙산바다회마을|Naksan Sea Raw Fish Village|洛山大海生鱼片村|洛山 海の刺身村
낙산해신물회|Naksan Haesin Mulhoe|洛山海神凉拌生鱼片|洛山 海神ムルフェ
전북팔도식당|Jeonbuk Paldo Sikdang|全北八道食堂|全北八道食堂|낙산 전북팔도식당
버거월드|Burger World|Burger World汉堡|バーガーワールド
플리즈웨잇|Please Wait|Please Wait|プリーズウェイト
파머스키친|Farmer's Kitchen|Farmer's Kitchen|ファーマーズキッチン
양양막국수|Yangyang Makguksu|襄阳荞麦凉面|襄陽マッククス
죽도식당|Jukdo Sikdang|竹岛食堂|竹島食堂（チュクト）
양양하다|Yangyang Hada|襄阳Hada|ヤンヤンハダ
등선대식당|Deungseondae Sikdang|登仙台食堂|登仙台食堂
하조대막국수면옥|Hajodae Makguksu|河赵台荞麦凉面|河趙台マッククス|하조대막국수
동해바다자연산|Donghae Bada Wild Raw Fish|东海野生生鱼片|東海 天然魚の刺身
통나무집|Osaek Log Cabin (Mountain Greens)|五色圆木屋（山野菜）|五色 丸太小屋（山菜）|오색통나무집
곰취식당|Gomchwi Sikdang (Mountain Greens)|蹄叶橐吾食堂（山野菜）|コムチュィ食堂（山菜）
토박이식당|Tobagi Sikdang|本地人食堂|トバギ食堂
채미골|Chaemigol|采薇谷|チェミゴル
하조대횟집|Hajodae Raw Fish House|河赵台生鱼片店|河趙台刺身店
시실리|Sicily (Pork BBQ)|Sicily烤猪肉|シシリ（豚焼肉）
화진포박포수가든|Hwajinpo Bak Posu Garden (Makguksu)|花津浦朴猎手花园（荞麦凉面）|花津浦パクポスガーデン（マッククス）
봉포조개공장|Bongpo Clam Factory|凤浦贝壳工厂|鳳浦 貝工場
어글리패티|Ugly Patty (Burgers)|Ugly Patty汉堡|アグリーパティ（バーガー）|어글리패티 고성봉포본점
송지호막국수|Songjiho Makguksu|松池湖荞麦凉面|松池湖マッククス
돌고래횟집|Dolgorae Raw Fish House|海豚生鱼片店|イルカ刺身店
송지호횟집|Songjiho Raw Fish House|松池湖生鱼片店|松池湖刺身店
고성메밀이야|Goseong Memiriya (Buckwheat Noodles)|高城荞麦呀|高城メミリヤ（そば）
더샵식당|The Shop Sikdang|The Shop食堂|ザ・ショップ食堂
남승횟집|Namseung Raw Fish House|南胜生鱼片店|ナムスン刺身店
박가네메밀막국수|Bakgane Buckwheat Makguksu|朴家荞麦凉面|パク家 そばマッククス
`;

export const RESTAURANT_NAMES = Object.fromEntries(
  RAW.trim()
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((p) => p.length === 4)
    .map(([ko, en, zh, ja]) => [ko, { en, zh, ja }]),
);
export const PICK_NAMES = Object.fromEntries(
  PICKED.trim()
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .map(([key, en, zh, ja, ko]) => [key, { ko, en, zh, ja }]),
);
