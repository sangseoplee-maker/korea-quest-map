/**
 * OpenStreetMap 카페 이름의 외국어 표기 (직접 옮김) — scripts/build-cafes.mjs가 씀
 * 한 줄에 "한국어|영어|중국어|일본어". OSM에 그 언어 이름이 이미 있으면 OSM 쪽을 씀.
 * 여기 없는 새 카페는 번역기(DeepL·Google 키가 있을 때) → 없으면 영어만 로마자로.
 */
const RAW = `
카페보라 삼청본점|Cafe Bora Samcheong|Cafe Bora 三清总店|カフェボラ 三清本店
별다방미스리 인사동점|Miss Lee Cafe Insadong|星茶房李小姐 仁寺洞店|ピョルダバン ミスリ 仁寺洞店
고희|Gohui|古喜咖啡|コヒ
파이키 l 찾는 사람이 임자|Fikee Cafe|Fikee 咖啡|パイキ カフェ
빙빙빙 삼청점|BingBing Samcheong|冰冰冰 三清店|ビンビンビン 三清店
테라로사커피 광화문점|Terarosa Coffee Gwanghwamun|Terarosa 咖啡 光化门店|テラロサコーヒー 光化門店
라 카페 갤러리, 서촌|La Cafe Gallery Seochon|La Cafe 画廊 西村|ラ カフェ ギャラリー 西村
오가다 삼청점|Ogada Samcheong|OGADA 三清店|オガダ 三清店
차마시는뜰|Tea Garden (Chamasineun Tteul)|喝茶的庭院|お茶を飲む庭（チャマシヌントゥル）
나무사이로|Namusairo Coffee|树木之间咖啡|ナムサイロ コーヒー
라플란드 드 카페는|Lappland de Caffé|Lappland de Caffé|ラップランド ド カフェ
북스쿡스|Bookscooks|Bookscooks 书与料理|ブックスクックス
어라운드시소|Around Seesaw|Around Seesaw 跷跷板咖啡|アラウンド シーソー
슬로우레시피|Slow Recipe|慢食谱咖啡|スローレシピ
낙원역|Nakwon Station Cafe|乐园站咖啡|楽園駅カフェ
융|Yung|Yung 咖啡|ユン
라끌레|La Clé Jazz Club|La Clé 爵士俱乐部|ラ・クレ ジャズクラブ
전통다원|Traditional Tea House (Jeontong Dawon)|传统茶院|伝統茶院
스탠다드브레드|Standard Bread|Standard Bread 面包|スタンダードブレッド
아벡쉐리|Avec Cheri|Avec Cheri|アベックシェリ
연남허니밀크|Yeonnam Honey Milk|延南 Honey Milk|延南ハニーミルク
페로몬|Pheromone|Pheromone 甜品|フェロモン
밀스|Mils|Mils 面包|ミルス
올웨이즈어거스트|Always August|Always August 咖啡|オールウェイズオーガスト
크레뮤러빙클럽|Cremeux Loving Club|Cremeux Loving Club|クレミューラビングクラブ
카페잼잼|Cafe Jam Jam|Jam Jam 咖啡|カフェジャムジャム
어니언|Onion|Onion 咖啡|オニオン
결 by Bean Brothers|Gyeol by Bean Brothers|纹 by Bean Brothers|キョル by ビーンブラザーズ
로코랩|Lokolab|Lokolab 咖啡|ロコラボ
카페마마스|Cafe Mamas|Cafe Mamas 妈妈咖啡|カフェママス
뜰안|Tteulan|庭院里咖啡|トゥラン
신옛찻집|Shin Old Teahouse|新旧茶馆|シン昔の茶屋
커피방앗간|Coffee Mill|咖啡磨坊|コーヒー粉ひき小屋
하티하티항우스|Hearty Hearty House|Hearty Hearty House|ハーティーハーティーハウス
인사동찻집|Insadong Traditional Teahouse|仁寺洞茶馆|仁寺洞の茶屋
카페 달|Cafe Moon (Dal)|月亮咖啡|カフェ タル（月）
기야마|Kiyama|Kiyama 咖啡|キヤマ
카페 로쏘(Café Rosso)|Café Rosso|Café Rosso 咖啡|カフェ ロッソ
2막|Act 2|第二幕咖啡|第二幕
통인동커피공방|Tongin-dong Coffee Workshop|通仁洞咖啡工坊|通仁洞コーヒー工房
똥빵|Ddong-bbang (Poop Bread) Cafe|便便面包|トンパン（うんちパン）
인사동 전통찻집 전통다원|Insadong Traditional Teahouse|仁寺洞传统茶院|仁寺洞 伝統茶院
카페부미|Café Bumi|Café Bumi 咖啡|カフェ ブミ
커피앳웍스|Coffee@Works|Coffee@Works 咖啡|コーヒーアットワークス
마이크임팩트스퀘어|MYCKIMPACT Square|MYCKIMPACT 广场|マイクインパクトスクエア
아티스트 베이커리|Artist Bakery|Artist Bakery 艺术家面包店|アーティスト ベーカリー
한약방|Hanyakbang (Herbal Pharmacy Cafe)|韩药房咖啡|ハニャッパン（韓薬房）
쓰윗 종각|Thweet Jonggak|Thweet 钟阁店|スウィート 鍾閣
스몰굿커피 플래그십스토어|Small Good Coffee Flagship|Small Good 咖啡旗舰店|スモールグッドコーヒー 旗艦店
혜민당|Hyemindang|惠民堂|ヘミンダン
아사시|Asasi|Asasi 咖啡|アササ
까페 콤포트|Cafe Comfort|Cafe Comfort 咖啡|カフェ コンフォート
콤포타블 남산|Komfortable Namsan|Komfortable 南山店|コンフォータブル 南山
베이커리카페 데쏘|Bakery Cafe Desso|Desso 面包咖啡|ベーカリーカフェ デッソ
오설록|Osulloc|雪绿茶室 O'sulloc|オソルロク
숏 스트리트 커피 고르터스|Short Street Coffee Roasters|Short Street 咖啡烘焙|ショートストリート コーヒーロースターズ
루프트커피 명동점|Luft Coffee Myeongdong|Luft 咖啡 明洞店|ルフトコーヒー 明洞店
레트로 팔코 커피|Retro Palco Coffee|Retro Palco 咖啡|レトロ パルコ コーヒー
로이터 커피 셸터|Reuter Coffee Shelter|Reuter 咖啡避风港|ロイター コーヒーシェルター
호랑이|Horangi (Tiger) Cafe|老虎咖啡|ホランイ（虎）
챔프커피 제3작업실|Champ Coffee Workshop 3|Champ 咖啡 第三工作室|チャンプコーヒー 第3作業室
론드리프로젝트|Laundry Project|洗衣房计划咖啡|ランドリープロジェクト
볼트커피|Volt Coffee|Volt 咖啡|ボルトコーヒー
오이스터|Oyster Seoul|Oyster 咖啡|オイスター
호텔 수선화|Hotel Suseonhwa (Narcissus) Cafe|水仙花酒店咖啡|ホテル水仙花（カフェ）
롤링핀|Rolling Pin|Rolling Pin 面包店|ローリングピン
아이에떼 커피 서울남대문시장점|Aiete Coffee Namdaemun Market|Aiete 咖啡 南大门市场店|アイエテ コーヒー 南大門市場店
바위위|Bawiwi (On the Rock)|岩石上咖啡|パウィウィ（岩の上）
레오니다스|Leonidas|Leonidas 比利时巧克力|レオニダス
뽀뽀|Ppoppo|啵啵咖啡|ポッポ
램프|Lamp|Lamp 咖啡|ランプ
브라운컬렉션|Brown Collection|Brown Collection 咖啡|ブラウンコレクション
Cafe Elim 카페엘림|Cafe Elim|Cafe Elim 咖啡|カフェ エリム
카페누티|Cafe Nuti|Cafe Nuti 咖啡|カフェ ヌティ
태평커피호프|Taepyeong Coffee & Pub|太平咖啡啤酒屋|テピョン コーヒー＆ビアホール
돌담콩|Doldam Kong (Stonewall Bean)|石墙豆咖啡|トルダムコン（石垣豆）
커피사피엔스|Coffee Sapiens|咖啡智人|コーヒーサピエンス
푸르파파 북창동 직영점|Purpapa Bukchang-dong|Purpapa 北仓洞店|プルパパ 北倉洞店
라 테라스|La Terrasse|La Terrasse 露台咖啡|ラ テラス
엔테라스|N Terrace|N Terrace 露台咖啡|エンテラス
파란만잔|Paranmanjan|波澜万盏咖啡|パランマンジャン
엑스엑스커피 메이커 을지로1호점|XX Coffee Maker Euljiro|XX 咖啡 乙支路1号店|XXコーヒーメーカー 乙支路1号店
땡스 네이쳐 카페|Thanks Nature Café|Thanks Nature 羊咖啡|サンクスネイチャーカフェ
카페언플러그드|Cafe Unplugged|Cafe Unplugged 咖啡|カフェ アンプラグド
야미요밀 Vegan Bakery|Yummyyomil Vegan Bakery|Yummyyomil 纯素面包店|ヤミヨミル ヴィーガンベーカリー
하와이킴|Hawaii Kim|Hawaii Kim 咖啡|ハワイキム
해머플레이스|Hammer Place|Hammer Place 咖啡|ハンマープレイス
원신 카페 인 서울|Genshin Cafe in Seoul|原神咖啡 首尔|原神カフェ イン ソウル
파스텔커피웍스|Pastel Coffee Works|Pastel 咖啡工坊|パステルコーヒーワークス
빌리프커피로스터스|Belief Coffee Roasters|Belief 咖啡烘焙|ビリーフコーヒーロースターズ
연남살롱|Yeonnam Salon|延南沙龙|延南サロン
공중캠프|Kuchu Camp|空中营地咖啡|空中キャンプ
아날로그가든|Analog Garden|模拟花园咖啡|アナログガーデン
콘하스|Conhas|Conhas 咖啡|コンハス
커피랩|Coffee Lab|咖啡实验室|コーヒーラボ
코코리코|Cocorico|Cocorico 咖啡|ココリコ
오스카커피부스|Oscar Coffee Booth|Oscar 咖啡亭|オスカーコーヒーブース
빈브라더스|Bean Brothers|Bean Brothers 咖啡|ビーンブラザーズ
아이야카페|Aiya Café|Aiya 咖啡|アイヤカフェ
그림카페|Greem Cafe|画画咖啡|グリムカフェ
메트로놈 커피|Metronome Coffee|节拍器咖啡|メトロノーム コーヒー
히트커피로스터스|Hit Coffee Roasters|Hit 咖啡烘焙|ヒットコーヒーロースターズ
로덴드론|Rhododendron|杜鹃花咖啡|ロードデンドロン
카페나무|Cafe Namu (Tree)|树咖啡|カフェ ナム（木）
카페아이엔지|Cafe ing|Cafe ing 咖啡|カフェ アイエンジー
엔트러사이트|Anthracite|Anthracite 无烟煤咖啡|アンスラサイト
까페플라넷|Cafe Planet|行星咖啡|カフェ プラネット
까페루치아|Cafe Lucia|Lucia 咖啡|カフェ ルチア
아오이토리|Aoitori|青鸟面包 Aoitori|アオイトリ
스노브|Snob|Snob 甜品|スノッブ
코티지블루|Cottage Blue|Cottage Blue 咖啡|コテージブルー
벌스투|Verse II|Verse II 咖啡|バースツー
일더하기이분의일|1 + 1/2|一又二分之一咖啡|1たす2分の1
피에스타7커피 연남점|Fiesta 7 Coffee Yeonnam|Fiesta 7 咖啡 延南店|フィエスタ7コーヒー 延南店
그로브 177|Grove 177|Grove 177 咖啡|グローブ177
커피덕|Coffee Duck|咖啡鸭|コーヒーダック
페스까|Pesca|Pesca 咖啡|ペスカ
뉴 로스팅 하우스|New Roasting House|新烘焙屋|ニュー ロースティングハウス
맥심1층카페|Maxim 1F Cafe|麦馨一楼咖啡|マキシム1階カフェ
맛차차|Matchacha|抹茶茶|マッチャチャ
마일스톤 커피 성수|Milestone Coffee Seongsu|Milestone 咖啡 圣水店|マイルストーンコーヒー 聖水
대림창고|Daelim Changgo (Warehouse)|大林仓库|テリム倉庫
오푸|OAFU|OAFU 咖啡|オアフ
모멘토 브루어스|Momento Brewers|Momento 咖啡|モメントブルワーズ
더네온문|The Neon Moon|霓虹月亮咖啡|ザ・ネオンムーン
목로정원|Mongno Garden|木炉庭院|モンノ庭園
먼치스앤구디스|Munchies and Goodies|Munchies and Goodies 甜品|マンチーズ＆グッディーズ
클레멘타인|Clementine|Clementine 咖啡|クレメンタイン
포어플랜|Fore Plan|Fore Plan 咖啡|フォアプラン
쎈느|Scène|Scène 咖啡|セーヌ
메쉬커피 Mesh Coffee|Mesh Coffee|Mesh 咖啡|メッシュコーヒー
젠젠|Zen Zen|Zen Zen 咖啡|ゼンゼン
홈볼트|Homebolt|Homebolt 咖啡|ホームボルト
테디스오븐|Teddy's Oven|泰迪烤箱面包店|テディーズオーブン
파머스카페|Farmer's Cafe|农夫咖啡|ファーマーズカフェ
카멜|Camel Coffee|骆驼咖啡 Camel|キャメルコーヒー
네모네|Nemone|四方咖啡 Nemone|ネモネ
따우전드|Thousand|Thousand 咖啡|サウザンド
카우앤독(CoWnDoG)|Cow & Dog|Cow & Dog 咖啡|カウアンドドッグ
퍼펙트커피|Perfect Coffee|完美咖啡|パーフェクトコーヒー
Milestone Coffee 성수|Milestone Coffee Seongsu|Milestone 咖啡 圣水店|マイルストーンコーヒー 聖水
GAMDO(감도)|Gamdo|GAMDO 感度咖啡|カムド（感度）
스윗바이브|Sweet Vibe|Sweet Vibe 甜品|スウィートバイブ
까사 다 루아(CASAdaLUA)|Casa da Lua|Casa da Lua 月亮之家|カーサ ダ ルア
에빠(Etba)|Etba|Etba 咖啡|エッパ
릴레이션 RELATION|Relation|Relation 咖啡|リレーション
프리미스(PRIMISE)|Primise|Primise 咖啡|プリミス
비니베이커리 Binny Bakery|Binny Bakery|Binny 面包店|ビニーベーカリー
클래식 밀크바 Classic Milk Bar|Classic Milk Bar|Classic Milk Bar 牛奶吧|クラシック ミルクバー
Cafe성수|Cafe Seongsu|圣水咖啡|カフェ聖水
이월 로스터스 송파1호점|February Roasters Songpa|二月烘焙 松坡1号店|イウォル ロースターズ 松坡1号店
의커파크|Uiker Park|Uiker Park 咖啡|ウィカーパーク
니커바커 베이글|Knickerbocker Bagel|Knickerbocker 贝果|ニッカボッカー ベーグル
커핀그루나루|Coffine Gurunaru|Coffine Gurunaru 咖啡|コーピングルナル
서울리즘|Seoulism|首尔主义咖啡|ソウリズム
오터|Otter|水獭咖啡 Otter|オッター
웰하우스|Well House|Well House 咖啡|ウェルハウス
카페헤게|Cafe Hege|Cafe Hege 咖啡|カフェ ヘゲ
원더어더|Wonder Other|Wonder Other 咖啡|ワンダーアザー
비위치드 에스프레소 바|Bewitched Espresso Bar|Bewitched 意式浓缩吧|ビウィッチド エスプレッソバー
Antique Coffee 잠실|Antique Coffee Jamsil|Antique 咖啡 蚕室店|アンティークコーヒー 蚕室
커피야|Coffeeya|咖啡呀|コーヒーヤ
짱구베이커리카페|Jjanggu Bakery Cafe|蜡笔面包咖啡|チャング ベーカリーカフェ
나무아래갤러리|Under the Tree Gallery Cafe|树下画廊咖啡|木の下ギャラリー
쥬시|Juicy|Juicy 果汁|ジューシー
카페데플뢰르 롯데월드|Café des Fleurs Lotte World|花之咖啡 乐天世界|カフェ・デ・フルール ロッテワールド
아메리칸트레일러|American Trailer|American Trailer 咖啡|アメリカントレーラー
오크베리|Oakberry|Oakberry 巴西莓碗|オークベリー
프라임쿡카페|Prime Cook Cafe|Prime Cook 咖啡|プライムクックカフェ
카페아모제|Cafe Amoje|Cafe Amoje 咖啡|カフェ アモジェ
백미당|Baekmidang|百味堂 牛奶冰淇淋|ペンミダン
고메팬트리|Gourmet Pantry|美食食品屋|グルメパントリー
자이언트스낵|Giant Snack|巨人零食|ジャイアントスナック
주빈|Jubin|主宾咖啡|チュビン
에스케렌시아|Esquerencia|Esquerencia 咖啡|エスケレンシア
부에노63 (BUENO63)|Bueno 63|Bueno 63 咖啡|ブエノ63
메이드|Made|Made 咖啡|メイド
브루클린커피|Brooklyn Coffee|布鲁克林咖啡|ブルックリンコーヒー
수류화개|Suryuhwagae|水流花开|スリュファゲ（水流花開）
바이러닉에스프레소바 여의도점|Byronic Espresso Bar Yeouido|Byronic 意式浓缩吧 汝矣岛店|バイロニック エスプレッソバー 汝矣島店
카페바이민|Cafe by Min|Cafe by Min 咖啡|カフェ バイ ミン
윤중싸롱|Yunjung Salon|轮中沙龙|ユンジュン サロン
골드브라운|Gold Brown|金棕咖啡|ゴールドブラウン
TYM커피|TYM Coffee|TYM 咖啡|TYMコーヒー
카페 어셈블리(도서관점)|Cafe Assembly (Library)|国会咖啡（图书馆店）|カフェ アセンブリー（図書館店）
테라로사 ifc몰점|Terarosa IFC Mall|Terarosa IFC 购物中心店|テラロサ IFCモール店
도쿄퍼펙트말차|Tokyo Perfect Matcha|东京完美抹茶|東京パーフェクト抹茶
라운지엑스|Lounge X|Lounge X 咖啡|ラウンジエックス
세이지라운지 더현대서울|Sage Lounge The Hyundai Seoul|Sage Lounge 现代百货首尔|セージラウンジ ザ・現代ソウル
도조커피|Dojo Coffee|道场咖啡|ドジョコーヒー
해례커피|Haerye Coffee|解例咖啡|ヘレコーヒー
베르그|Berg|Berg 咖啡|ベルク
콤비타|Comvita|康维他 Comvita|コンビタ
후르츠온|Fruits On|水果甜品 Fruits On|フルーツオン
리스카페|Lees Cafe|Lees 咖啡|リースカフェ
아리스타커피|Arista Coffee|Arista 咖啡|アリスタコーヒー
더아트리움라운지|The Atrium Lounge|中庭酒廊|ジ・アトリウムラウンジ
더트러플베이커리|The Truffle Bakery|松露面包店|ザ・トリュフベーカリー
강변서재|Riverside Library Cafe|江边书斋|川辺書斎
나폴레옹제과점 ifc몰점|Napoleon Bakery IFC Mall|拿破仑面包店 IFC店|ナポレオン製菓 IFCモール店
스탠다드번|Standard Bun|Standard Bun 面包|スタンダードバン
베이크|Bake|Bake 面包店|ベイク
런던베이글뮤지엄|London Bagel Museum|伦敦贝果博物馆|ロンドンベーグルミュージアム
아틀리에아티산 더현대서울|Atelier Artisan The Hyundai Seoul|Atelier Artisan 现代百货首尔|アトリエアルチザン ザ・現代ソウル
멜로드도산|Melod Dosan|Melod 岛山店|メロッド 島山
엔지니어링클럽|Engineering Club Coffee House|工程俱乐部咖啡|エンジニアリングクラブ
마담티라미수 용리단길 쇼룸|Madame Tiramisu Yongridan-gil|提拉米苏夫人 龙理团路|マダムティラミス 龍理団キル
케르반베이커리|Kervan Bakery|Kervan 土耳其面包店|ケルバン ベーカリー
케르반카페|Kervan Cafe|Kervan 土耳其咖啡|ケルバン カフェ
히코코 국립한글박물관점|Hikoco National Hangeul Museum|Hikoco 国立韩文博物馆店|ヒココ 国立ハングル博物館店
파차마마 베이커리|Pachamama Bakery|Pachamama 面包店|パチャママ ベーカリー
카데뜨|Cadette|Cadette 咖啡|カデット
스탠딩커피|Standing Coffee|站立咖啡|スタンディングコーヒー
도토리|Dotori (Acorn) Cafe|橡子咖啡|トトリ（どんぐり）
저스트카페|Just Cafe|Just 咖啡|ジャストカフェ
콩카페 이태원점|Cong Caphe Itaewon|Cộng 咖啡 梨泰院店|コンカフェ 梨泰院店
카프온카우치 Calf on Couch|Calf on Couch|Calf on Couch 咖啡|カーフ オン カウチ
맑음 (베이커리 카페)|Malgeum Bakery Cafe|晴朗面包咖啡|マルグム（晴れ）ベーカリーカフェ
국민빵집|Gungmin Bakery|国民面包店|国民パン屋
뮤지엄카페|Museum Cafe|博物馆咖啡|ミュージアムカフェ
더베이커스테이블|The Bakers Table|面包师的餐桌|ザ・ベイカーズテーブル
마린 커피|Marine Coffee|海洋咖啡|マリンコーヒー
티라벤토|Tiravento|Tiravento 咖啡|ティラベント
먼셀카페|Munsell Cafe|孟塞尔咖啡|マンセルカフェ
Bonilla churros 보닐라츄러스|Bonilla Churros|Bonilla 吉拿棒|ボニージャ チュロス
크림커넥션|Cream Connection|奶油连接甜品|クリームコネクション
노우웨이브|No Wave|No Wave 咖啡|ノーウェーブ
마일스톤 커피 한남 Milestone Coffee Hannam|Milestone Coffee Hannam|Milestone 咖啡 汉南店|マイルストーンコーヒー 漢南
이코이 카페 ikoi|Ikoi Cafe|Ikoi 咖啡|イコイ カフェ
비앙카 서울|Bianca Seoul|Bianca 首尔|ビアンカ ソウル
쌀람베이커리|Salam Bakery|Salam 面包店|サラーム ベーカリー
경리단루카페|Gyeongnidan Lu Cafe|经理团 Lu 咖啡|経理団 ルーカフェ
마하한남|Maha Hannam|Maha 汉南店|マハ漢南
서울앵무새|Seoul Aengmusae (Parrot)|首尔鹦鹉|ソウル鸚鵡
오월의종|Owol-ui Jong (May Bell) Bakery|五月之钟面包店|五月の鐘（ベーカリー）
동빙고|Dongbinggo|东冰库刨冰|トンビンゴ（東氷庫）
패션파이브|Passion 5|Passion 5 甜品店|パッションファイブ
반앤반|Ban & Ban|Ban & Ban 咖啡|バンアンドバン
카페더브레이브|Cafe The Brave|勇者咖啡|カフェ ザ・ブレイブ
스트라다 커피랩|Strada Coffee Lab|Strada 咖啡实验室|ストラーダ コーヒーラボ
루마커피하우스|Luma Coffee House|Luma 咖啡屋|ルマ コーヒーハウス
카페 모차르트 502|Cafe Mozart 502|莫扎特咖啡 502|カフェ モーツァルト502
ivy(아이비)|Ivy|Ivy 咖啡|アイビー
에프엘씨 커피 컴퍼니(FLC COFFEE COMPANY)|FLC Coffee Company|FLC 咖啡公司|FLC コーヒーカンパニー
마켓동광|Market Donggwang|东光市场咖啡|マーケット東光
벨랄라 커피|Bellala Coffee|Bellala 咖啡|ベララ コーヒー
피에로커피|Pierrot Coffee|小丑咖啡|ピエロコーヒー
스톤앤워터|Stone & Water|石与水|ストーン＆ウォーター
르봉마리아쥬|Le Bon Mariage|Le Bon Mariage 咖啡|ル・ボン・マリアージュ
웨스트 빌리지|West Village|West Village 咖啡|ウエストビレッジ
클럽 에스프레소|Club Espresso|Club Espresso 咖啡|クラブ エスプレッソ
카페스탐티쉬|Café Stammtisch|Stammtisch 咖啡|カフェ シュタムティッシュ
파스텔커피웍스 서촌 Pastel Coffee Works Seochon|Pastel Coffee Works Seochon|Pastel 咖啡工坊 西村店|パステルコーヒーワークス 西村
묘한빵집|Myohan Bakery|妙面包店|ミョハン パン屋
더숲 초소책방|The Forest Chosochaekbang|森林哨所书店|ザ・森 哨所書房
우주라이크커피|Would-U-Like Coffee|Would-U-Like 咖啡|ウジュライクコーヒー
미스터브리즈|Mr. Breeze Coffee|微风先生咖啡|ミスターブリーズ
카페다커피|CafeDa Coffee|CafeDa 咖啡|カフェダ コーヒー
부암동와플|Buam-dong Waffle|付岩洞华夫饼|付岩洞ワッフル
부암동스코프|Scoff Buam-dong|Scoff 付岩洞|スコフ 付岩洞
어퍼스트로피|Apostrophe|Apostrophe 咖啡|アポストロフィ
카키문 누하|Khaki Moon Nuha|Khaki Moon 楼下洞|カーキムーン 楼下
웬즈데이|Wednesday|星期三咖啡|ウェンズデー
테이스트메이드|Tastemade|Tastemade 咖啡|テイストメイド
카페더파크|Cafe The Park|公园咖啡|カフェ ザ・パーク
카페프리헷|Café Vrijheid|Vrijheid 咖啡|カフェ フライヘイト
흰곰베이커리|White Bear Bakery|白熊面包店|白熊ベーカリー
창의문뜰|Changuimun Garden|彰义门庭院|彰義門の庭
자하1993|Jaha 1993|紫霞 1993|チャハ1993
카페부암동가든|Cafe Buam-dong Garden|付岩洞花园咖啡|カフェ 付岩洞ガーデン
워킹어라운드|Walking Around|Walking Around 咖啡|ウォーキングアラウンド
라프레플루트서촌|La Prefruit Seochon|La Prefruit 西村店|ラプレフルート 西村
에코레카페앤그로서리|Ecole Cafe & Grocery|Ecole 咖啡杂货|エコール カフェ＆グロサリー
피즈소셜클럽|Fizz Social Club|Fizz 社交俱乐部|フィズ ソーシャルクラブ
후후라운지|Huhu Lounge|呼呼酒廊|フフラウンジ
풍류|Pungnyu|风流茶室|プンニュ（風流）
더소가카페|The Soga Cafe|The Soga 咖啡|ザ・ソガカフェ
비엔에이치알커피|BNHR Coffee|BNHR 咖啡|BNHRコーヒー
통인스윗|Tongin Sweet|通仁甜品|トンイン スウィート
에디션덴마크쇼룸|Edition Denmark Showroom|Edition Denmark 展厅|エディション・デンマーク ショールーム
고양이서점&카페|Cat Bookstore & Cafe|猫咪书店咖啡|猫の本屋＆カフェ
카페레종데르트|Café Raison d'Être|存在理由咖啡|カフェ レゾンデートル
바이트바이바이트|Bite by Bite|一口一口咖啡|バイト・バイ・バイト
너만모르는밀크티|The Milk Tea Only You Don't Know|只有你不知道的奶茶|君だけ知らないミルクティー
블루벨케이크|Bluebell Cake|蓝铃蛋糕|ブルーベルケーキ
한스|Hans Cafe|Hans 咖啡|ハンス
엠디에프 커피바|MDF Coffee Bar|MDF 咖啡吧|MDF コーヒーバー
카페온|Cafe On|Cafe On 咖啡|カフェ オン
은세|Eunse|银世咖啡|ウンセ
별콩다방 뚝섬유원지역점|Byeolkong Dabang Ttukseom Resort Stn.|星豆茶房 纛岛游园地站店|ピョルコン茶房 トゥクソム遊園地駅店
작은공간|Small Space Cafe|小空间咖啡|小さな空間
온더코너|On the Corner|街角咖啡|オン・ザ・コーナー
자양|Jayang Cafe|紫阳咖啡|チャヤン
카페율콩|Cafe Yulkong|栗豆咖啡|カフェ ユルコン
생마차|Saengmacha (Fresh Matcha)|生抹茶|生抹茶（センマチャ）
카페이르|Cafe Ire|Cafe Ire 咖啡|カフェ イル
라이프온마스|Life on Mars|火星生活咖啡|ライフ・オン・マーズ
웨이브(WAVE)|Wave|Wave 咖啡|ウェーブ
모서리에 커피집|Corner Coffee House|街角咖啡屋|角のコーヒー屋
인큐즈미(Incuse Me)|Incuse Me|Incuse Me 咖啡|インキューズミー
티노마드|T.nomad|T.nomad 茶|ティーノマド
밤부 베이커리&브루잉|Bamboo Bakery & Brewing|竹子面包与酿造|バンブー ベーカリー＆ブルーイング
카페 알롱제|Cafe Allongé|Allongé 咖啡|カフェ アロンジェ
키테넌트 - Keytenant|Keytenant|Keytenant 咖啡|キーテナント
포도앤커피|Podo n Coffee|葡萄与咖啡|ポド＆コーヒー
라이브 7089 (Live 7080)|Live 7080|Live 7080 音乐咖啡|ライブ7080
카페 썬샤인|Cafe Sunshine|阳光咖啡|カフェ サンシャイン
락떼스피릿|Latte Spirit|拿铁精神|ラテスピリット
마담 티라미수|Madame Tiramisu|提拉米苏夫人|マダム ティラミス
카페꼼마|Cafe Comma|逗号咖啡|カフェ コンマ
카페달작 (Cafe Daljak)|Cafe Daljak|甜蜜咖啡 Daljak|カフェ タルチャク
카페홈즈|Cafe Holmes|福尔摩斯咖啡|カフェ ホームズ
충당|Chungdang|忠堂咖啡|チュンダン
더페이머스램|The Famous Lamb|The Famous Lamb 咖啡|ザ・フェイマスラム
키싸|Kissa|喫茶 Kissa|キッサ（喫茶）
바리아토(Variato)|Variato|Variato 咖啡|バリアート
오리가미클럽|Origami Club|折纸俱乐部|オリガミクラブ
알토커피바_ 합정|Alto Coffee Bar Hapjeong|Alto 咖啡吧 合井店|アルトコーヒーバー 合井
게릴라방앗간|Guerrilla Mill|游击磨坊|ゲリラ粉ひき小屋
부니기|Bunigi|Bunigi 咖啡|プニギ
사이|Sai (In Between)|之间咖啡|サイ（あいだ）
마을|Maeul (Village) Cafe|村庄咖啡|マウル（村）
리얼커피 (Real Coffee)|Real Coffee|真咖啡|リアルコーヒー
가배두림 (Coffee Dream)|Gabaedurim (Coffee Dream)|咖啡梦|カベドゥリム
오늘의 위로|Today's Comfort|今日慰藉|今日のなぐさめ
엣모스피어|Atmosphere|氛围咖啡|アトモスフィア
브릭베이글|Brick Bagel|砖块贝果|ブリックベーグル
라방 (Lapin)|Lapin|Lapin 兔子咖啡|ラパン
학림다방|Hakrim Dabang (est. 1956)|学林茶房|学林茶房（ハンニム）
앤드히어|And Here|And Here 咖啡|アンドヒア
비투프로젝트|B2 Project|B2 Project 咖啡|ビーツープロジェクト
째즈스토리2|Jazz Story 2|爵士故事2|ジャズストーリー2
슬로우 즈트림|Slow Stream|慢溪咖啡|スローストリーム
루이스의 사물들|Louis's Things|路易斯的物品|ルイスのモノたち
효제 눅|Hyoje Nook|孝悌角落|ヒョジェ ヌック
아베베 베이커리 서울|Abebe Bakery Seoul|Abebe 面包店 首尔|アベベ ベーカリー ソウル
사미커피|Sami Coffee|Sami 咖啡|サミコーヒー
콘하스커피 디디피점|Conhas Coffee DDP|Conhas 咖啡 DDP店|コンハスコーヒー DDP店
낙타카페|Nakta (Camel) Cafe|骆驼咖啡|ラクダカフェ
카페보니애|Cafe Vonie|Vonie 咖啡|カフェ ボニエ
민들레처럼 홀씨둘 3호점|Like a Dandelion (Holssidul) 3|像蒲公英一样 3号店|タンポポのように 3号店
애드커피|Add Coffee|Add 咖啡|アドコーヒー
카페 페소니아|Cafe de Fessonia|Fessonia 咖啡|カフェ フェソニア
더보이앤버드|The Boy and Bird|男孩与鸟咖啡|ザ・ボーイ＆バード
콘크리트 팔레트|Concrete Palette|混凝土调色板咖啡|コンクリートパレット
투피스|Two Piece|Two Piece 咖啡|ツーピース
산 1-1|San 1-1|山 1-1 咖啡|サン1-1
인하우스 커피앤바|Inhouse Coffee & Bar|Inhouse 咖啡酒吧|インハウス コーヒー＆バー
하늘아래바람|Wind Under the Sky|天空下的风|空の下の風
방켓|Banquet|Banquet 咖啡|バンケット
콩스킹|Kongs King|豆王咖啡|コンスキング
일트(ILLT)|ILLT|ILLT 咖啡|イルト
한옥집|Hanok House Cafe|韩屋咖啡|韓屋の家
제프리카벤디쉬런던|Jeffrey Cavendish London|Jeffrey Cavendish 伦敦|ジェフリー キャベンディッシュ ロンドン
들다방|Deul Dabang|田野茶房|トゥル茶房
익골|Ikgol|益谷咖啡|イッコル
서울베이킹컴퍼니|Seoul Baking Company|首尔烘焙公司|ソウル ベーキングカンパニー
시월생커피|October Born Coffee|十月生咖啡|十月生まれコーヒー
로젤라또|Ro Gelato|Ro 意式冰淇淋|ロ ジェラート
크림스테어 에스프레소|Cream Stair Espresso|奶油阶梯意式浓缩|クリームステア エスプレッソ
에이드립까페(A DRIP CAFE)|A Drip Cafe|A Drip 手冲咖啡|エイドリップカフェ
반디살롱|Bandi Salon|萤火虫沙龙|パンディ サロン
볼륨|Volume|Volume 咖啡|ボリューム
NON커피숍|NON Coffee Shop|NON 咖啡店|NON コーヒーショップ
카페르뷰|Café Le View|Le View 咖啡|カフェ ル・ビュー
정지|Jeongji (Pause) Cafe|停止咖啡|チョンジ（停止）
동림씨씨|Donglim CC|东林 CC 咖啡|トンニム CC
푸드스토리705(Food Story 705)|Food Story 705|Food Story 705 咖啡|フードストーリー705
카페인버스 두타점|Cafe Inverse Doota|Inverse 咖啡 斗山塔店|カフェ インバース ドゥータ店
이음|Ieum (Connection)|连接咖啡|イウム（つながり）
강정이넘치는집|Gangjeong House|满满江冰糖|カンジョンあふれる家
레트로오븐|Retro Oven|复古烤箱|レトロオーブン
카페 사푼사푼|Cafe Sapun Sapun|轻轻咖啡|カフェ サプンサプン
홍차가게 청담|Black Tea Shop Cheongdam|红茶店 清潭|紅茶の店 清潭
파머스빈|Farmer's Bean|农夫豆|ファーマーズビーン
에슬로우 커피|Eslow Coffee|Eslow 咖啡|エスロウ コーヒー
카페온나 선릉점|Cafe Onna Seolleung|Cafe Onna 宣陵店|カフェ オンナ 宣陵店
포스톤즈 삼성본점|Fourstones Samseong|Fourstones 三成总店|フォーストーンズ 三成本店
에피그램(epigram)|Epigram|Epigram 咖啡|エピグラム
슈퍼보바 삼성본점|Super Boba Samseong|Super Boba 三成总店|スーパーボバ 三成本店
에스트레소 바시|Estresso Basi|Estresso 意式浓缩|エストレッソ バシ
오더에스프레소|Order Espresso|Order 意式浓缩|オーダー エスプレッソ
W카페|W Cafe|W 咖啡|Wカフェ
경성999|Gyeongseong 999|京城999|京城999
브레스브룸 강남구청점|Breath Broom Gangnam-gu Office|Breath Broom 江南区厅店|ブレスブルーム 江南区庁店
노아베이커리|Noah Bakery|诺亚面包店|ノアベーカリー
커피랑도서관 강남구청점|Coffee & Library Gangnam-gu Office|咖啡与图书馆 江南区厅店|コーヒーと図書館 江南区庁店
에슬로우라운지|Eslow Lounge|Eslow 酒廊|エスロウ ラウンジ
카페 봄|Cafe Bom (Spring)|春天咖啡|カフェ ボム（春）
서래원 베이커리|Seoraewon Bakery|瑞来园面包店|ソレウォン ベーカリー
널담은공간|Space That Holds You|装着你的空间|君を込めた空間
쉘터|Shelter|Shelter 咖啡|シェルター
카페올리버|Cafe Oliver|Oliver 咖啡|カフェ オリバー
오랑오랑|Orang Orang|Orang Orang 咖啡|オランオラン
빌라커피바|Villa Coffee Bar|别墅咖啡吧|ヴィラ コーヒーバー
베질 루르|Basilur Tea & Coffee|Basilur 茶与咖啡|バシラー
티 컬렉티브|Tea Collective|茶集|ティー コレクティブ
딜라이트|Bakery Cafe Delight|Delight 面包咖啡|ディライト
웰컴투유토피아|Welcome to Utopia|欢迎来到乌托邦|ウェルカム・トゥ・ユートピア
어닝 서프라이즈 청담 테라스|Earnings Surprise Cheongdam Terrace|Earnings Surprise 清潭露台|アーニングサプライズ 清潭テラス
해머스미스커피|Hammersmith Coffee|Hammersmith 咖啡|ハマースミス コーヒー
10꼬르소꼬모카페|10 Corso Como Cafe|10 Corso Como 咖啡|10 コルソ・コモ カフェ
에슬로우|Eslow|Eslow 咖啡|エスロウ
에르메스 카페마당|Hermès Café Madang|爱马仕 Café Madang|エルメス カフェ マダン
뉴스틸페이퍼커피 newsteelpapercoffee|New Steel Paper Coffee|New Steel Paper 咖啡|ニュースチールペーパーコーヒー
세로수길 Momo|Momo Serosu-gil|Momo 细路树街|モモ セロスギル
Twnty 압구정|Twnty Apgujeong|Twnty 狎鸥亭店|トゥエンティ 狎鴎亭
카페 바잇미|Cafe Bite Me|Bite Me 咖啡|カフェ バイトミー
파이굽는집|Pie Baking House|烤派的家|パイを焼く家
기욤|Guillaume|Guillaume 法式面包店|ギヨーム
마당|Madang (Courtyard)|庭院咖啡|マダン（庭）
아카이브 나인|Archive Nine|Archive Nine 咖啡|アーカイブ ナイン
코코스퀘어|Coco Square|Coco 广场|ココスクエア
카페비스타|Cafe Vista|Vista 咖啡|カフェ ビスタ
소르비|Sorbi|Sorbi 雪糕|ソルビ
블루폴라 압구정점|Blue Polar Apgujeong|Blue Polar 狎鸥亭店|ブルーポーラー 狎鴎亭店
루에랑|Rue et Rang|Rue et Rang 咖啡|リュエラン
자연도소금빵in도산|Jayeondo Salt Bread Dosan|自然岛盐面包 岛山店|自然島 塩パン 島山
카페 유나스|Cafe Yunas|Yunas 咖啡|カフェ ユナス
치즈앤 CHIZN|Chizn|Chizn 芝士甜品|チーズン
본뽀스또|Buon Posto|Buon Posto 咖啡|ボンポスト
라콜롬브|La Colombe|La Colombe 咖啡|ラ・コロンブ
비하이브|Beehive|蜂巢咖啡|ビーハイブ
티테라피카페|Tea Therapy Cafe|茶疗咖啡|ティーセラピーカフェ
미스터커피|Mr. Coffee|咖啡先生|ミスターコーヒー
타르틴 베이커리 서울|Tartine Bakery Seoul|Tartine 面包店 首尔|タルティーン ベーカリー ソウル
트라이바|Tri-Bar|Tri-Bar 咖啡|トライバー
크레마 카탈레나|Crema Catalena|Crema Catalena 咖啡|クレマ カタレナ
지니졸리|Jini Jolly|Jini Jolly 甜品|ジニジョリー
언카인드홈|Unkind Home|Unkind Home 咖啡|アンカインドホーム
팬케이크오리지널스토리|Pancake Original Story|松饼原创故事|パンケーキオリジナルストーリー
다이닝호수|The Dining Hosoo|湖畔餐厅咖啡|ダイニング湖水
스카이 프렌즈 카페|Sky Friends Cafe|天空朋友咖啡|スカイフレンズカフェ
얼티즌|Altizen|Altizen 咖啡|オルティズン
도바(DOBA)|Doba|DOBA 咖啡|ドバ
어반플랜트|Urban Plant|都市植物咖啡|アーバンプラント
디스코플래닛|Disco Planet|迪斯科星球|ディスコプラネット
언니커피2000원|Unni Coffee ₩2000|姐姐咖啡 2000韩元|オンニコーヒー2000ウォン
비아트 성수|B.Art Seongsu|B.Art 圣水店|ビアート 聖水
스코프|Scoff|Scoff 面包店|スコフ
밀도|Mildo Bakery|密度面包|ミルド
베이글리스트 라크루뜨|Bagelist La Croûte|Bagelist 贝果|ベーグリスト ラ・クルート
버터핑거팬케익스|Butterfinger Pancakes|Butterfinger 松饼|バターフィンガーパンケーキ
마피아디저트|Mafia Dessert|黑手党甜品|マフィア デザート
드모아젤|Demoiselle|Demoiselle 甜品|ドゥモワゼル
동양방아간|Dongyang Bangagan (Mill)|东洋磨坊|東洋精米所カフェ
달다구리제작소|Daldaguri Sweets Workshop|甜甜制作所|タルダグリ製作所
서촌스코프|Scoff Seochon|Scoff 西村店|スコフ 西村
프린지(FRINGE)|Fringe|Fringe 咖啡|フリンジ
커피프로젝트클라이브|Coffee Project Clive|Clive 咖啡计划|コーヒープロジェクト クライブ
이코복스커피|Ikovox Coffee|Ikovox 咖啡|イコボックス コーヒー
외계인방앗간|Alien Mill|外星人磨坊|宇宙人の粉ひき小屋
베러댄커피|Better Than Coffee|比咖啡更好|ベターザンコーヒー
포브신사|Fove Sinsa|Fove 新沙店|フォーブ 新沙
눈풀꽃|Nunpulkkot (Snowdrop)|雪花莲咖啡|スノードロップ（ヌンプルコッ）
빛의라운지 워커힐지점|Lounge of Light Walkerhill|光之酒廊 华克山庄店|光のラウンジ ウォーカーヒル店
카페테리아나루|Cafeteria Naru|渡口餐厅咖啡|カフェテリア ナル
카페진정성 한강편 티하우스 천천히하다 서|Cafe Jinjeongseong Han River Teahouse|真情咖啡 汉江茶屋|カフェ真正性 漢江ティーハウス
아잇코 컴퍼니|Aitko Company|Aitko 公司咖啡|アイッコ カンパニー
카페002|Cafe 002|002 咖啡|カフェ002
말론하우스|Mallon House|Mallon House 咖啡|マロンハウス
플레블리|Plebly|Plebly 咖啡|プレブリー
공간다반사|Gonggan Dabansa|空间茶饭事|空間茶飯事
케페르꼼뚜|Kepher Comptoir|Kepher Comptoir 咖啡|ケペル コントワール
빚은|Bizeun (Rice Cake Cafe)|Bizeun 韩式年糕|ピジュン（餅カフェ）
프롬하츠커피 종로점|From Hearts Coffee Jongno|From Hearts 咖啡 钟路店|フロムハーツコーヒー 鍾路店
고요채|Goyochae (Quiet House)|静谧斋|コヨチェ（静けさの家）
더스크 커피|Dusk Coffee|黄昏咖啡|ダスク コーヒー
별똥별|Byeolttongbyeol (Shooting Star)|流星咖啡|流れ星（ピョルトンビョル）
왕용 충무로|Wangyong Chungmuro|王龙 忠武路店|ワンヨン 忠武路
파브리카|Fabrica|Fabrica 咖啡|ファブリカ
그레인스쿠키|Grains Cookie|Grains 饼干|グレインズクッキー
엘보우룸|Elbow Room|Elbow Room 咖啡|エルボールーム
알페도 베이커리|Alpedo Bakery|Alpedo 面包店|アルペド ベーカリー
카페 마조앤새디 동대문역사문화공원점|Cafe Majo & Sady DDP|Majo & Sady 咖啡 东大门历史文化公园店|カフェ マジョ＆セディ 東大門歴史文化公園店
플레이스케이프|Placescape|Placescape 咖啡|プレイスケープ
해피클럽로스터스|Happy Club Roasters|Happy Club 烘焙咖啡|ハッピークラブ ロースターズ
골든커피로스터스|Golden Coffee Roasters|Golden 烘焙咖啡|ゴールデンコーヒー ロースターズ
티피와이보사노바커피로스터스|TPY Bossa Nova Coffee Roasters|TPY Bossa Nova 烘焙咖啡|TPY ボサノバコーヒー ロースターズ
기투커피로스터스|Gitu Coffee Roasters|Gitu 烘焙咖啡|キトゥコーヒー ロースターズ
온온커피(溫穩)|Onon Coffee|温稳咖啡|オンオン コーヒー（温穏）
애크로매틱커피파트너스|Achromatic Coffee Partners|Achromatic 咖啡|アクロマティック コーヒーパートナーズ
카페소피아|Cafe Sophia|索菲亚咖啡|カフェ ソフィア
우분트커피룸|Ubuntu Coffee Room|Ubuntu 咖啡屋|ウブントゥ コーヒールーム
웬디베이커리|Wendy Bakery|温蒂面包店|ウェンディ ベーカリー
커피산책|Coffee Walk|咖啡散步|コーヒー散歩
카페라또|Cafe Latto|Latto 咖啡|カフェ ラット
카페사비나|Cafe Savina|Savina 咖啡|カフェ サビナ
카페밤비|Cafe Bambi|小鹿咖啡|カフェ バンビ
밀리커피|Milly Coffee|Milly 咖啡|ミリー コーヒー
타임투카페|Time to Cafe|Time to 咖啡|タイムトゥカフェ
카페떠리|Cafe Tteori|Tteori 咖啡|カフェ トリ
크림푸커피|Creampu Coffee|Creampu 咖啡|クリームプ コーヒー
카페연|Cafe Yeon|妍咖啡|カフェ ヨン
카페라움|Cafe Raum|Raum 咖啡|カフェ ラウム
파크카페|Park Cafe|公园咖啡|パークカフェ
공간커피|Gonggan Coffee|空间咖啡|空間コーヒー
로미스베이커리|Romi's Bakery|罗米面包店|ロミーズ ベーカリー
콩밭커피로스터|Kongbat Coffee Roaster|豆田烘焙咖啡|コンバッ コーヒーロースター（豆畑）
베이커리오월의종|Bakery May Bell (Owol-ui Jong)|五月之钟面包店|五月の鐘ベーカリー
히트커피로스터스이태원|Hit Coffee Roasters Itaewon|Hit 烘焙咖啡 梨泰院|ヒットコーヒー ロースターズ 梨泰院
그랑프리베이커리|Grand Prix Bakery|Grand Prix 面包店|グランプリ ベーカリー
뉴델리베이커리|New Delhi Bakery|新德里面包店|ニューデリー ベーカリー
바른종베이커리|Bareunjong Bakery|Bareunjong 面包店|パルンジョン ベーカリー
솜솜베이커리|Somsom Bakery|棉棉面包店|ソムソム ベーカリー
바이더스커피|Bydus Coffee|Bydus 咖啡|バイダス コーヒー
카페선사|Cafe Seonsa|先史咖啡|カフェ 先史
커피마마퀸|Coffee Mama Queen|Mama Queen 咖啡|コーヒー ママクイーン
베베커피로스터즈|Bebe Coffee Roasters|Bebe 烘焙咖啡|ベベコーヒー ロースターズ
노슬립커피로스터즈|No Sleep Coffee Roasters|No Sleep 烘焙咖啡|ノースリープ コーヒーロースターズ
카페미도|Cafe Mido|Mido 咖啡|カフェ ミド
카페본주르유나이티드|Cafe Bonjour United|Bonjour United 咖啡|カフェ ボンジュール ユナイテッド
잼카페 코리아|Jam Cafe Korea|Jam 咖啡|ジャムカフェ コリア
카페그로잉업|Cafe Growing Up|Growing Up 咖啡|カフェ グローイングアップ
딜리카페|Dilly Cafe|Dilly 咖啡|ディリー カフェ
플랜티커피상암|Planty Coffee Sangam|Planty 咖啡 上岩|プランティ コーヒー 上岩
두루카페|Duru Cafe|Duru 咖啡|トゥル カフェ
행복한커피상점커피정|Happy Coffee Shop Jeong|幸福咖啡店|幸せなコーヒー店 コーヒージョン
커피이레|Coffee Ire|Ire 咖啡|コーヒー イレ
나인투식스베이커리|Nine to Six Bakery|Nine to Six 面包店|ナイントゥシックス ベーカリー
깅꼬커피|Ginkgo Coffee|银杏咖啡|ギンコー コーヒー
라비앙로즈카페|La Vie en Rose Cafe|玫瑰人生咖啡|ラヴィアンローズ カフェ
우리동네식빵|Our Town Bread|我们社区吐司面包|わが町の食パン
달맞이찻집|Dalmaji Teahouse|迎月茶馆|タルマジ茶屋
버터린베이커리|Butterin Bakery|Butterin 面包店|バターリン ベーカリー
카페공수|Cafe Gongsu|公须咖啡|カフェ コンス
카페윤|Cafe Yun|Yun 咖啡|カフェ ユン
카페마루|Cafe Maru|Maru 咖啡|カフェ マル
다다커피|Dada Coffee|达达咖啡|ダダ コーヒー
스타카토로스터스|Staccato Roasters|Staccato 烘焙咖啡|スタッカート ロースターズ
빵굽|Ppanggup Bakery|烤面包店|パングプ（パン焼き）
카페아이덴티티|Cafe Identity|Identity 咖啡|カフェ アイデンティティ
고영카페|Goyeong Cafe|Goyeong 咖啡|コヨン カフェ
카페로코|Cafe Loco|Loco 咖啡|カフェ ロコ
시랑대카페|Sirangdae Cafe|侍郎台咖啡|侍郎台カフェ
가로등로스터|Garodeung (Streetlight) Roaster|路灯烘焙咖啡|街灯ロースター
김현태베이커리|Kim Hyeon-tae Bakery|金贤泰面包店|キム・ヒョンテ ベーカリー
장명환베이커리|Jang Myeong-hwan Bakery|张明焕面包店|チャン・ミョンファン ベーカリー
커피공방청정구역|Coffee Workshop Clean Zone|清净区咖啡工坊|コーヒー工房 清浄区域
카페오륙도|Cafe Oryukdo|五六岛咖啡|カフェ 五六島
끄레몽커피|Cremont Coffee|Cremont 咖啡|クレモン コーヒー
카페마이쏭|Cafe My Song|My Song 咖啡|カフェ マイソング
카페아뽕|Cafe Appong|Appong 咖啡|カフェ アポン
커피있집|Coffee Itjip|有咖啡的家|コーヒー イッチプ
감내까페|Gamnae Cafe|甘川咖啡|カムネ カフェ
가온커피|Gaon Coffee|Gaon 咖啡|カオン コーヒー
카페젤라또|Cafe Gelato|意式冰淇淋咖啡|カフェ ジェラート
커피보이스|Coffee Voice|Voice 咖啡|コーヒー ボイス
조선커피|Joseon Coffee|Joseon 咖啡|チョソン コーヒー
투고베이커리|To Go Bakery|To Go 面包店|トゥーゴー ベーカリー
빵내음풍기는베이커리|Ppangnaeeum (Smell of Bread) Bakery|飘香面包店|パンの香りベーカリー
프로방스베이커리|Provence Bakery|普罗旺斯面包店|プロヴァンス ベーカリー
원베이커리|One Bakery|One 面包店|ワン ベーカリー
프리템포커피로스터리|Free Tempo Coffee Roastery|Free Tempo 烘焙咖啡|フリーテンポ コーヒーロースタリー
복커피숍|Bok Coffee Shop|福咖啡店|ポク コーヒーショップ
카페클라츠|Cafe Klatsch|Klatsch 咖啡|カフェ クラッチュ
카페아이빌|Cafe Ivill|Ivill 咖啡|カフェ アイヴィル
코코카페|Coco Cafe|Coco 咖啡|ココ カフェ
카페하리컨테이너|Cafe Hari Container|Hari 集装箱咖啡|カフェ ハリ コンテナ
쉬프렘베이커리|Supreme Bakery|Supreme 面包店|シュプレーム ベーカリー
콜프로스터스|Colf Roasters|Colf 烘焙咖啡|コルフ ロースターズ
카페C-three|Cafe C-three|C-three 咖啡|カフェ C-three
까페숲|Cafe Forest (Sup)|森林咖啡|カフェ 森
3.14카페|3.14 Cafe|3.14 咖啡|3.14カフェ
이나커피|Ina Coffee|Ina 咖啡|イナ コーヒー
카페다대포여기|Cafe Dadaepo Yeogi|多大浦这里咖啡|カフェ 多大浦ヨギ
카페우|Cafe U|U 咖啡|カフェ ウ
모찌커피|Mochi Coffee|麻糬咖啡|もちコーヒー
커피가배|Coffee Gabae|咖啡珈琲|コーヒー カベ
오늘도디저트|Oneuldo Dessert|今天也甜点|今日もデザート
화진포커피숍|Hwajinpo Coffee Shop|花津浦咖啡店|花津浦コーヒーショップ
뉴욕제과|New York Bakery|纽约面包店|ニューヨーク製菓
송지호관망타워카페|Songjiho Observatory Cafe|松池湖观景塔咖啡|松池湖 展望タワーカフェ
61카페|61 Cafe|61 咖啡|61カフェ
카페해변길|Cafe Beach Road|海边路咖啡|カフェ 海辺の道
파라다이스코브비치카페|Paradise Cove Beach Cafe|Paradise Cove 海滩咖啡|パラダイスコーブ ビーチカフェ
네르하카페|Nerja Cafe|内尔哈咖啡|ネルハ カフェ
레드인블루커피|Red in Blue Coffee|Red in Blue 咖啡|レッドインブルー コーヒー
카페아야진|Cafe Ayajin|我也津咖啡|カフェ 我也津
카페올라|Cafe Ola|Ola 咖啡|カフェ オラ
카페달홀|Cafe Dalhol|达忽咖啡|カフェ タルホル
카페모노톤|Cafe Monotone|Monotone 咖啡|カフェ モノトーン
카페청간정|Cafe Cheongganjeong|清涧亭咖啡|カフェ 清澗亭
카페라오라나|Cafe La Orana|La Orana 咖啡|カフェ ラ・オラナ
커피비밀단1275|Coffee Bimildan 1275|秘密团咖啡 1275|コーヒー秘密団1275
워터프런트커피|Waterfront Coffee|Waterfront 咖啡|ウォーターフロント コーヒー
커피죤|Coffee Zone|Coffee Zone 咖啡|コーヒーゾーン
카페와봄|Cafe Wabom|春日咖啡|カフェ ワボム
하조대커피|Hajodae Coffee|河赵台咖啡|河趙台コーヒー
에이쓰리커피|A3 Coffee|A3 咖啡|A3コーヒー
나나브런치카페|Nana Brunch Cafe|Nana 早午餐咖啡|ナナ ブランチカフェ
카페에픽|Cafe Epic|Epic 咖啡|カフェ エピック
카페누사|Cafe Nusa|Nusa 咖啡|カフェ ヌサ
커피티모르|Coffee Timor|帝汶咖啡|コーヒー ティモール
카페맬굼|Cafe Maelgum|Maelgum 咖啡|カフェ メルグム
커피1901|Coffee 1901|咖啡1901|コーヒー1901
카페연주로|Cafe Yeonju-ro|连珠路咖啡|カフェ 連珠路
엔젤제과|Angel Bakery|天使面包店|エンジェル製菓
카페하월지|Cafe Hawolji|Hawolji 咖啡|カフェ ハウォルジ
오엔카페|ON Cafe|ON 咖啡|オーエヌ カフェ
유원카페제니엘|Yuwon Cafe Jeniel|Jeniel 咖啡|ユウォンカフェ ジェニエル
커피하버|Coffee Harbor|港湾咖啡|コーヒーハーバー
혼디커피|Hondi Coffee|Hondi 咖啡|ホンディ コーヒー
작은공간커피|Small Space Coffee|小空间咖啡|小さな空間コーヒー
바다카페원조|Bada (Sea) Cafe Wonjo|元祖大海咖啡|海カフェ 元祖
초당커피정미소|Chodang Coffee Rice Mill|草堂咖啡碾米坊|草堂コーヒー精米所
카페덕덕|Cafe Deokdeok|德德咖啡|カフェ トクトク
카페우수|Cafe Usu|Usu 咖啡|カフェ ウス
카페동화|Cafe Donghwa (Fairy Tale)|童话咖啡|カフェ 童話
안목카페|Anmok Cafe|安木咖啡|安木カフェ
꿈앤카페해밀|Dream & Cafe Haemil|梦与咖啡 Haemil|夢＆カフェ ヘミル
커피아메리카|Coffee America|美国咖啡|コーヒー アメリカ
치즈카페에덴|Cheese Cafe Eden|伊甸芝士咖啡|チーズカフェ エデン
카페밀|Cafe Mil|小麦咖啡|カフェ ミル
어쿠커피|Aku Coffee|Aku 咖啡|アク コーヒー
카페프루스트|Cafe Proust|普鲁斯特咖啡|カフェ プルースト
정동커피|Jeongdong Coffee|正东咖啡|正東コーヒー
어게인디엠카페|Again DM Cafe|Again DM 咖啡|アゲインDMカフェ
강릉커피찐빵박종주반죽소|Gangneung Coffee Steamed Buns|江陵咖啡蒸包|江陵コーヒー蒸しパン
카페몽몽|Cafe Mongmong|梦梦咖啡|カフェ モンモン
카페희스토리|Cafe Heestory|Heestory 咖啡|カフェ ヒストーリー
테이크타임커피로스터스|Take Time Coffee Roasters|Take Time 烘焙咖啡|テイクタイム コーヒーロースターズ
카페사분의이|Cafe Two Quarters|四分之二咖啡|カフェ 四分の二
파파카페테리아|Papa Cafeteria|Papa 咖啡餐厅|パパ カフェテリア
이층빵집|Second-Floor Bakery|二楼面包店|二階のパン屋
이층빵집굽는아방|Second-Floor Bakery Abang|二楼面包店 Abang|二階のパン屋 アバン
까페노을숲|Cafe Sunset Forest (Noeulsup)|晚霞森林咖啡|カフェ 夕焼けの森
차귀도베이커리|Chagwido Bakery|遮归岛面包店|遮帰島ベーカリー
금성베이커리|Geumseong Bakery|金星面包店|クムソン ベーカリー
유명제과|Yumyeong Bakery|有名面包店|有名製菓
차귀도노을족욕카페|Chagwido Sunset Foot-bath Cafe|遮归岛晚霞足浴咖啡|遮帰島 夕焼け足湯カフェ
카페리나|Cafe Rina|Rina 咖啡|カフェ リナ
카페연우|Cafe Yeonu|烟雨咖啡|カフェ ヨヌ
미술카페쌤|Art Cafe Ssaem|美术咖啡 Ssaem|美術カフェ セム
카페기지|Cafe Giji (Base)|基地咖啡|カフェ 基地
기분존카페|Gibunjon Cafe|好心情咖啡|キブンジョン カフェ
강철카페|Gangcheol Cafe|钢铁咖啡|カンチョル カフェ
커피맛이멜로|Coffee Masi Mello|Mello 咖啡|コーヒーマシ メロ
세븐카페|Seven Cafe|Seven 咖啡|セブン カフェ
위미2리새마을문고북카페|Wimi 2-ri Village Book Cafe|为美2里村书咖啡|為美2里 村のブックカフェ
율커피|Yul Coffee|律咖啡|ユル コーヒー
에이드롭커피|A Drop Coffee|A Drop 咖啡|エードロップ コーヒー
카페엔이오|Cafe NEO|NEO 咖啡|カフェ NEO
르브아커피|Le Bois Coffee|Le Bois 咖啡|ルボア コーヒー
백한철꽈배기&식빵|Baek Han-cheol Twisted Doughnuts & Bread|白汉哲麻花&吐司|ペク・ハンチョル ねじりドーナツ＆食パン
툇마루커피|Toenmaru Coffee|廊台咖啡|縁側コーヒー
하나커피|Hana Coffee|Hana 咖啡|ハナ コーヒー
카페다온99.9|Cafe Daon 99.9|Daon 99.9 咖啡|カフェ ダオン99.9
여누카페|Yeonu Cafe|Yeonu 咖啡|ヨヌ カフェ
숲카페동천|Forest Cafe Dongcheon|洞天森林咖啡|森カフェ 洞天
킹베이커리|King Bakery|King 面包店|キング ベーカリー
한지섭베이커리|Han Ji-seop Bakery|韩智燮面包店|ハン・ジソプ ベーカリー
진명북카페|Jinmyeong Book Cafe|真明书咖啡|ジンミョン ブックカフェ
카페요디|Cafe Yodi|Yodi 咖啡|カフェ ヨディ
인텔리젠시아커피강남|Intelligentsia Coffee Gangnam|Intelligentsia 咖啡 江南|インテリジェンシア コーヒー 江南
더명인CNF로브커피|The Myeongin CNF Rob Coffee|The 名人 CNF 咖啡|ザ・ミョンイン CNF ロブコーヒー
더까페오시리아|The Cafe Osiria|The Cafe 奥西利亚|ザ・カフェ オシリア
포스트까페|Post Cafe|Post 咖啡|ポスト カフェ
방탄카페영포에버|Bangtan Cafe Young Forever|防弹咖啡 Young Forever|バンタンカフェ ヤングフォーエバー
`;

export const CAFE_NAMES = Object.fromEntries(
  RAW.trim()
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((p) => p.length === 4)
    .map(([ko, en, zh, ja]) => [ko, { en, zh, ja }]),
);
