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

export const RESTAURANT_NAMES = Object.fromEntries(
  RAW.trim()
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((p) => p.length === 4)
    .map(([ko, en, zh, ja]) => [ko, { en, zh, ja }]),
);
