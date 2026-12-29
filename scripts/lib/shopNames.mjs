/**
 * 가게 이름의 외국어 표기 짓기 (번역기 없이, 식당·카페·주점 수집기가 같이 씀)
 *
 * 자주 쓰는 낱말(커피·돼지국밥·해운대 …)은 아래 표의 말로, 나머지 고유한 이름은 영어·중국어는 로마자, 일본어는 가타카나로 읽는 대로.
 *   낙원떡집 → Nagwon Rice Cake Shop / Nagwon年糕店 / ナグォン餅屋
 *   크레이저커피 서면점 → Keureijeo Coffee Seomyeon / Keureijeo咖啡 西面店 / クレイジョコーヒー 西面店
 * 이름난 집은 이보다 먼저 직접 옮긴 이름(src/data/*Names.mjs)을 씀. 지점이 여럿인 상호는 아래 BRANDS에.
 * known = 모르는 말이 하나도 없음.
 */
import { romanize } from "../romanize.mjs";

// 한국어|영어|중국어|일본어. 끝에 $가 붙은 말은 낱말 끝에서만 (한 글자 말이 이름 가운데서 잘못 걸리지 않게)
const WORDS = `
약국$|Pharmacy|药店|薬局
편의점|Convenience Store|便利店|コンビニ
미용실$|Hair Salon|美发店|美容室
헤어샵|Hair Shop|美发店|ヘアサロン
헤어$|Hair|美发|ヘア
헤어살롱|Hair Salon|美发沙龙|ヘアサロン
이발관$|Barber|理发店|理髪店
이용원$|Barber|理发店|理髪店
바버샵|Barber Shop|理发店|バーバーショップ
네일$|Nail|美甲|ネイル
네일샵|Nail Shop|美甲店|ネイルサロン
안경$|Optician|眼镜店|メガネ
안경원$|Optician|眼镜店|メガネ店
세탁소$|Laundry|洗衣店|クリーニング
빨래방$|Laundromat|自助洗衣|コインランドリー
크리닝$|Cleaners|洗衣店|クリーニング
부동산$|Real Estate|房产中介|不動産
공인중개사사무소$|Real Estate|房产中介|不動産
공인중개사$|Real Estate|房产中介|不動産
치과의원$|Dental Clinic|牙科诊所|歯科医院
치과$|Dental Clinic|牙科|歯科
한의원$|Korean Medicine Clinic|韩医院|韓医院
피부과의원$|Dermatology Clinic|皮肤科诊所|皮膚科医院
피부과$|Dermatology|皮肤科|皮膚科
성형외과의원$|Plastic Surgery|整形外科|美容外科
성형외과$|Plastic Surgery|整形外科|美容外科
이비인후과의원$|ENT Clinic|耳鼻喉科|耳鼻咽喉科
이비인후과$|ENT Clinic|耳鼻喉科|耳鼻咽喉科
정형외과의원$|Orthopedics|骨科诊所|整形外科
정형외과$|Orthopedics|骨科|整形外科
소아청소년과의원$|Pediatrics|儿科诊所|小児科
소아청소년과$|Pediatrics|儿科|小児科
산부인과$|Women's Clinic|妇产科|産婦人科
안과의원$|Eye Clinic|眼科诊所|眼科医院
안과$|Eye Clinic|眼科|眼科
내과의원$|Internal Medicine|内科诊所|内科医院
내과$|Internal Medicine|内科|内科
가정의학과의원$|Family Clinic|家庭医学诊所|家庭医学科
의원$|Clinic|诊所|医院
동물병원$|Animal Hospital|动物医院|動物病院
병원$|Hospital|医院|病院
은행$|Bank|银行|銀行
새마을금고$|MG Bank|新村金库|セマウル金庫
환전소$|Money Exchange|货币兑换|両替所
환전$|Money Exchange|货币兑换|両替
우체국$|Post Office|邮局|郵便局
마트$|Mart|超市|マート
슈퍼마켓$|Supermarket|超市|スーパー
슈퍼$|Supermarket|小超市|スーパー
할인마트|Discount Mart|折扣超市|ディスカウントマート
서점$|Books|书店|書店
책방$|Bookshop|书店|本屋
문고$|Books|书店|文庫
문구$|Stationery|文具店|文具
문방구$|Stationery|文具店|文房具
꽃집$|Florist|花店|花屋
플라워|Flower|花艺|フラワー
화원$|Florist|花店|花屋
화랑$|Gallery|画廊|画廊
한복대여|Hanbok Rental|韩服租赁|韓服レンタル
한복|Hanbok|韩服|韓服
사진관$|Photo Studio|照相馆|写真館
노래방$|Karaoke|练歌房|カラオケ
노래연습장$|Karaoke|练歌房|カラオケ
피씨방$|PC Bang|网吧|ネットカフェ
학원$|Academy|补习班|塾
어학원$|Language School|语言学院|語学院
태권도$|Taekwondo|跆拳道|テコンドー
필라테스|Pilates|普拉提|ピラティス
요가|Yoga|瑜伽|ヨガ
철물$|Hardware|五金店|金物店
철물점$|Hardware|五金店|金物店
정육점$|Butcher|肉铺|精肉店
축산$|Butcher|肉铺|精肉店
청과$|Fruit Shop|水果店|青果
과일$|Fruit|水果|果物
건어물$|Dried Seafood|干海产|乾物
게스트하우스|Guesthouse|民宿|ゲストハウス
호스텔|Hostel|青年旅舍|ホステル
모텔|Motel|汽车旅馆|モーテル
펜션|Pension|度假屋|ペンション
레지던스|Residence|公寓酒店|レジデンス
굿즈|Goods|周边|グッズ
플래그쉽|Flagship|旗舰店|フラッグシップ
플래그십|Flagship|旗舰店|フラッグシップ
스토어즈|Stores|商店|ストアーズ
쥬얼리|Jewelry|珠宝|ジュエリー
주얼리|Jewelry|珠宝|ジュエリー
금은방$|Jewelers|金银首饰店|貴金属店
수선$|Alterations|改衣店|お直し
소품샵|Gift Shop|杂货店|雑貨店
기념품|Souvenirs|纪念品|お土産
화장품|Cosmetics|化妆品|化粧品
인쇄$|Printing|印刷|印刷
상회$|Store|商会|商会
전자$|Electronics|电子|電子
여행사$|Travel Agency|旅行社|旅行社
빌딩|Building|大厦|ビル
센터|Center|中心|センター
카페|Cafe|咖啡馆|カフェ
까페|Cafe|咖啡馆|カフェ
커피숍|Coffee Shop|咖啡店|コーヒーショップ
커피집|Coffee House|咖啡屋|コーヒー店
커피볶는집|Coffee Roasters|咖啡烘焙屋|コーヒー焙煎所
커피로스터스|Coffee Roasters|咖啡烘焙|コーヒーロースターズ
커피하우스|Coffee House|咖啡屋|コーヒーハウス
커피|Coffee|咖啡|コーヒー
로스터스|Roasters|烘焙|ロースターズ
로스터리|Roastery|烘焙坊|ロースタリー
에스프레소바|Espresso Bar|浓缩咖啡吧|エスプレッソバー
에스프레소|Espresso|浓缩咖啡|エスプレッソ
브루잉|Brewing|冲煮|ブリューイング
베이커리카페|Bakery Cafe|面包咖啡馆|ベーカリーカフェ
베이커리|Bakery|面包房|ベーカリー
베이크하우스|Bakehouse|烘焙屋|ベイクハウス
베이크샵|Bakeshop|烘焙店|ベイクショップ
베이크|Bake|烘焙|ベイク
베이킹|Baking|烘焙|ベイキング
블랑제리|Boulangerie|法式面包房|ブーランジェリー
파티세리|Patisserie|法式甜品店|パティスリー
제과점|Bakery|糕点店|製菓店
과자점|Confectionery|糕点店|菓子店
양과점|Patisserie|西点店|洋菓子店
제과|Bakery|糕点|製菓
제빵소|Bakery|面包坊|製パン所
빵공장|Bread Factory|面包工厂|パン工場
빵집|Bakery|面包店|パン屋
떡카페|Rice Cake Cafe|年糕咖啡馆|餅カフェ
떡집|Rice Cake Shop|年糕店|餅屋
떡방앗간|Rice Cake Mill|年糕坊|餅屋
떡방아간|Rice Cake Mill|年糕坊|餅屋
떡공방|Rice Cake Studio|年糕工坊|餅工房
떡방|Rice Cakes|年糕坊|餅屋
방앗간|Mill|磨坊|製粉所
다방|Dabang|茶房|茶房
다원|Tea Garden|茶园|茶園
찻집|Tea House|茶馆|茶屋
티하우스|Tea House|茶馆|ティーハウス
디저트카페|Dessert Cafe|甜品咖啡馆|デザートカフェ
디저트|Dessert|甜品|デザート
북카페|Book Cafe|书吧|ブックカフェ
마카롱|Macaron|马卡龙|マカロン
떡케이크|Rice Cake|年糕蛋糕|餅ケーキ
컵케이크|Cupcakes|纸杯蛋糕|カップケーキ
케이크|Cake|蛋糕|ケーキ
케익|Cake|蛋糕|ケーキ
베이글|Bagel|贝果|ベーグル
도넛|Donuts|甜甜圈|ドーナツ
도너츠|Donuts|甜甜圈|ドーナツ
찹쌀꽈배기|Twisted Donuts|糯米麻花|もち米クァベギ
꽈배기|Twisted Donuts|麻花|クァベギ
호두과자|Walnut Cakes|核桃糕|クルミ菓子
왕호두|Walnut Cakes|核桃糕|クルミ菓子
호두|Walnut|核桃|クルミ
씨앗호떡|Seed Hotteok|坚果糖饼|シアッホットク
호떡|Hotteok|糖饼|ホットク
붕어빵|Bungeoppang|鲫鱼饼|たい焼き
계란빵|Egg Bread|鸡蛋面包|ケランパン
단팥빵|Red Bean Bread|红豆面包|あんパン
소금빵|Salt Bread|盐面包|塩パン
크림빵|Cream Bread|奶油面包|クリームパン
마늘빵|Garlic Bread|蒜香面包|ガーリックパン
찐빵|Steamed Buns|豆沙包|蒸しパン
식빵|Loaf Bread|吐司|食パン
빵|Bread|面包|パン
팥빙수|Red Bean Bingsu|红豆刨冰|パッピンス
빙수|Bingsu|刨冰|ピンス
젤라또|Gelato|意式冰淇淋|ジェラート
젤라떼리아|Gelateria|意式冰淇淋店|ジェラテリア
아이스크림|Ice Cream|冰淇淋|アイスクリーム
타르트|Tart|蛋挞|タルト
타르틀레트|Tartelette|小挞|タルトレット
와플|Waffle|华夫饼|ワッフル
크로와상|Croissant|可颂|クロワッサン
푸딩|Pudding|布丁|プリン
쿠키|Cookie|曲奇|クッキー
파이|Pie|派|パイ
초콜릿|Chocolate|巧克力|チョコレート
쇼콜라|Chocolat|巧克力|ショコラ
초코|Choco|巧克力|チョコ
카스테라|Castella|蜂蜜蛋糕|カステラ
샌드위치|Sandwich|三明治|サンドイッチ
샌드|Sand|夹心饼|サンド
토스트|Toast|吐司|トースト
브레드|Bread|面包|ブレッド
한과|Hangwa|韩果|韓菓
오메기떡|Omegi Tteok|奥梅吉年糕|オメギ餅
오메기|Omegi|奥梅吉|オメギ
떡$|Rice Cakes|年糕|餅
빈티지|Vintage|复古|ヴィンテージ
라운지|Lounge|休闲吧|ラウンジ
하우스|House|之家|ハウス
가든|Garden|花园|ガーデン
스튜디오|Studio|工作室|スタジオ
공방|Studio|工坊|工房
공작소|Workshop|工作所|工作所
작업실|Atelier|工作室|アトリエ
연구소|Lab|研究所|研究所
클럽|Club|俱乐部|クラブ
테라스|Terrace|露台|テラス
비치|Beach|海滩|ビーチ
오션뷰|Ocean View|海景|オーシャンビュー
오션|Ocean|海洋|オーシャン
브릿지|Bridge|桥|ブリッジ
호텔|Hotel|酒店|ホテル
갤러리|Gallery|画廊|ギャラリー
키친|Kitchen|厨房|キッチン
스토어|Store|商店|ストア
스위트|Sweet|甜蜜|スイート
럭키|Lucky|幸运|ラッキー
페이퍼|Paper|纸|ペーパー
그린|Green|绿|グリーン
블루|Blue|蓝|ブルー
레드|Red|红|レッド
블랙|Black|黑|ブラック
핑크|Pink|粉红|ピンク
골든|Golden|金色|ゴールデン
스마일|Smile|微笑|スマイル
마이|My|我的|マイ
앤드|&|&|&
앤|&|&|&
더프레쉬|The Fresh|The Fresh|ザ・フレッシュ
식당|Sikdang|食堂|食堂
회관|Hoegwan|会馆|会館
밥상|Bapsang|饭桌|パプサン
밥집|Rice House|饭店|ごはん屋
맛집|Matjip|美食店|マッチプ
가마솥|Gamasot|铁锅|釜炊き
돼지국밥|Pork Gukbap|猪肉汤饭|テジクッパ
순대국밥|Sundae Gukbap|血肠汤饭|スンデクッパ
순대국|Sundaeguk|血肠汤|スンデクク
순댓국|Sundaeguk|血肠汤|スンデクク
소머리국밥|Someori Gukbap|牛头汤饭|牛頭クッパ
콩나물국밥|Bean Sprout Gukbap|豆芽汤饭|もやしクッパ
소고기국밥|Beef Gukbap|牛肉汤饭|牛肉クッパ
국밥|Gukbap|汤饭|クッパ
백암순대|Baegam Sundae|白岩血肠|ペガムスンデ
순대|Sundae|血肠|スンデ
뼈해장국|Bone Haejangguk|脊骨醒酒汤|ピョヘジャングク
해장국|Haejangguk|醒酒汤|ヘジャングク
설렁탕|Seolleongtang|雪浓汤|ソルロンタン
곰탕|Gomtang|牛骨汤|コムタン
갈비탕|Galbitang|排骨汤|カルビタン
삼계탕|Samgyetang|参鸡汤|サムゲタン
감자탕|Gamjatang|脊骨土豆汤|カムジャタン
추어탕|Chueotang|泥鳅汤|チュオタン
매운탕|Maeuntang|辣鱼汤|メウンタン
해물탕|Seafood Stew|海鲜汤|海鮮鍋
대구탕|Codfish Soup|鳕鱼汤|タラ鍋
복국|Bokguk|河豚汤|ふぐスープ
성게국|Sea Urchin Soup|海胆汤|ウニスープ
부대찌개|Budae Jjigae|部队锅|プデチゲ
김치찌개|Kimchi Jjigae|泡菜锅|キムチチゲ
된장찌개|Doenjang Jjigae|大酱汤|テンジャンチゲ
찌개|Jjigae|汤锅|チゲ
된장|Doenjang|大酱|テンジャン
김치|Kimchi|泡菜|キムチ
전골|Jeongol|火锅|チョンゴル
샤브샤브|Shabu-shabu|涮锅|しゃぶしゃぶ
샤브|Shabu|涮锅|しゃぶ
손칼국수|Handmade Kalguksu|手工刀切面|手打ちカルグクス
장칼국수|Jang Kalguksu|辣酱刀切面|ジャンカルグクス
해물칼국수|Seafood Kalguksu|海鲜刀切面|海鮮カルグクス
바지락칼국수|Clam Kalguksu|蛤蜊刀切面|アサリカルグクス
칼국수|Kalguksu|刀切面|カルグクス
고기국수|Pork Noodle Soup|猪肉汤面|コギグクス
멸치국수|Anchovy Noodles|鳀鱼汤面|ミョルチグクス
콩국수|Soybean Noodles|豆浆面|コングクス
메밀국수|Buckwheat Noodles|荞麦面|そば
막국수|Makguksu|荞麦凉面|マッククス
쌀국수|Pho|越南米粉|フォー
국수|Noodles|面条|ククス
평양냉면|Pyongyang Naengmyeon|平壤冷面|平壌冷麺
함흥냉면|Hamheung Naengmyeon|咸兴冷面|咸興冷麺
밀냉면|Milmyeon|小麦冷面|ミルミョン
냉면|Naengmyeon|冷面|冷麺
밀면|Milmyeon|小麦冷面|ミルミョン
면옥|Myeonok|面屋|麺屋
라면|Ramyeon|拉面|ラーメン
왕만두|King Dumplings|大馒头|ワンマンドゥ
손만두|Handmade Dumplings|手工饺子|手作り餃子
만두|Dumplings|饺子|マンドゥ
족발보쌈|Jokbal & Bossam|猪蹄菜包肉|チョッパル・ポッサム
족발|Jokbal|猪蹄|チョッパル
보쌈|Bossam|菜包肉|ポッサム
수육|Suyuk|白切肉|スユク
생삼겹살|Samgyeopsal|五花肉|サムギョプサル
삼겹살|Samgyeopsal|五花肉|サムギョプサル
목살|Pork Neck|猪颈肉|モクサル
오겹살|Ogyeopsal|带皮五花肉|オギョプサル
흑돼지|Black Pork|黑猪肉|黒豚
돼지갈비|Pork Galbi|猪排骨|豚カルビ
소갈비|Beef Galbi|牛排骨|牛カルビ
매운갈비찜|Spicy Braised Ribs|辣炖排骨|辛口カルビチム
갈비찜|Braised Ribs|炖排骨|カルビチム
숯불갈비|Charcoal Galbi|炭火排骨|炭火カルビ
떡갈비|Tteokgalbi|牛肉饼|トッカルビ
닭갈비|Dakgalbi|铁板鸡|タッカルビ
갈비|Galbi|排骨|カルビ
불고기|Bulgogi|烤牛肉|プルコギ
곱창|Gopchang|烤牛肠|コプチャン
대창|Daechang|牛大肠|テチャン
막창|Makchang|烤皱胃|マクチャン
양곱창|Yang Gopchang|牛肚肥肠|ヤンコプチャン
한우|Hanwoo Beef|韩牛|韓牛
정육식당|Butcher's Restaurant|肉铺餐厅|精肉食堂
육회|Beef Tartare|生拌牛肉|ユッケ
숯불구이|Charcoal Grill|炭火烤肉|炭火焼き
숯불|Charcoal|炭火|炭火
화로구이|Brazier Grill|炉火烤肉|七輪焼き
연탄구이|Briquette Grill|煤炭烤肉|練炭焼き
생고기|Fresh Meat|鲜肉|生肉
돼지|Pork|猪肉|豚
고기집|Barbecue House|烤肉店|焼肉店
고깃집|Barbecue House|烤肉店|焼肉店
닭한마리|Dakhanmari|一只鸡|タッカンマリ
닭강정|Dakgangjeong|甜辣炸鸡|タッカンジョン
닭발|Chicken Feet|鸡爪|タッパル
토종닭|Free-range Chicken|土鸡|地鶏
찜닭|Jjimdak|炖鸡|チムタク
통닭|Fried Chicken|炸鸡|トンダク
치킨|Chicken|炸鸡|チキン
오리구이|Grilled Duck|烤鸭|アヒル焼き
오리|Duck|鸭肉|アヒル
횟집|Raw Fish House|生鱼片店|刺身店
물회|Mulhoe|凉拌生鱼片|ムルフェ
회센터|Raw Fish Center|生鱼片中心|刺身センター
수산시장|Seafood Market|水产市场|水産市場
수산|Seafood|水产|水産
해물|Seafood|海鲜|海鮮
해산물|Seafood|海鲜|海産物
조개구이|Grilled Clams|烤贝|貝焼き
조개|Clam|贝类|貝
생선구이|Grilled Fish|烤鱼|焼き魚
생선|Fish|鱼|魚
대게|Snow Crab|雪蟹|ズワイガニ
홍게|Red Snow Crab|红雪蟹|ベニズワイガニ
간장게장|Soy Sauce Crab|酱油蟹|カンジャンケジャン
게장|Gejang|酱蟹|ケジャン
아구찜|Agujjim|辣炖安康鱼|アグチム
아귀찜|Agujjim|辣炖安康鱼|アグチム
갈치조림|Braised Hairtail|炖带鱼|太刀魚の煮付け
갈치|Hairtail|带鱼|太刀魚
고등어|Mackerel|鲭鱼|サバ
민물장어|Freshwater Eel|河鳗|うなぎ
장어구이|Grilled Eel|烤鳗鱼|うなぎ焼き
장어|Eel|鳗鱼|うなぎ
낙지|Octopus|章鱼|テナガダコ
쭈꾸미|Jukkumi|小章鱼|チュクミ
주꾸미|Jukkumi|小章鱼|チュクミ
오징어|Squid|鱿鱼|イカ
문어|Octopus|章鱼|タコ
꼬막|Cockles|泥蚶|コマク
굴국밥|Oyster Gukbap|牡蛎汤饭|牡蠣クッパ
전복죽|Abalone Porridge|鲍鱼粥|アワビ粥
전복|Abalone|鲍鱼|アワビ
보말|Bomal|海螺|ポマル
코다리|Kodari|半干明太鱼|コダリ
황태|Hwangtae|黄太鱼|ファンテ
분식|Bunsik|小吃店|粉食
김밥|Gimbap|紫菜包饭|キンパ
떡볶이|Tteokbokki|辣炒年糕|トッポッキ
빈대떡|Bindaetteok|绿豆煎饼|ピンデトック
해물파전|Seafood Pajeon|海鲜葱饼|海鮮パジョン
파전|Pajeon|葱饼|パジョン
부침개|Pancakes|煎饼|チヂミ
전집|Jeon House|煎饼店|チヂミ屋
비빔밥|Bibimbap|拌饭|ビビンバ
쌈밥|Ssambap|包饭|サムパプ
보리밥|Barley Rice|大麦饭|麦ごはん
솥밥|Sotbap|石锅饭|釜飯
돌솥밥|Stone Pot Rice|石锅饭|石焼釜飯
쌀밥|Rice Meals|米饭|白ごはん
한정식|Hanjeongsik|韩定食|韓定食
정식|Set Meals|套餐|定食
백반|Baekban|家常套餐|ペクパン
한식뷔페|Korean Buffet|韩式自助餐|韓国料理ビュッフェ
한식|Korean Food|韩餐|韓国料理
뷔페|Buffet|自助餐|ビュッフェ
도시락|Lunch Boxes|便当|お弁当
손두부|Handmade Tofu|手工豆腐|手作り豆腐
순두부|Sundubu|嫩豆腐|スンドゥブ
두부|Tofu|豆腐|豆腐
청국장|Cheonggukjang|清麹酱|チョングッチャン
중화요리|Chinese Restaurant|中餐馆|中華料理
반점|Banjeom|饭店|飯店
짬뽕|Jjamppong|炒码面|チャンポン
짜장|Jjajang|炸酱面|ジャジャン
양꼬치|Lamb Skewers|羊肉串|ラム串
꼬치|Skewers|烤串|串焼き
마라탕|Malatang|麻辣烫|マーラータン
초밥|Sushi|寿司|寿司
스시|Sushi|寿司|寿司
오마카세|Omakase|厨师发办|おまかせ
참치|Tuna|金枪鱼|マグロ
연어|Salmon|三文鱼|サーモン
돈까스|Donkatsu|炸猪排|とんかつ
돈가스|Donkatsu|炸猪排|とんかつ
카츠|Katsu|炸猪排|カツ
우동|Udon|乌冬面|うどん
라멘|Ramen|日式拉面|ラーメン
소바|Soba|荞麦面|そば
덮밥|Rice Bowl|盖饭|丼
이자카야|Izakaya|居酒屋|居酒屋
파스타|Pasta|意大利面|パスタ
화덕피자|Wood-fired Pizza|窑烤披萨|窯焼きピザ
피자|Pizza|披萨|ピザ
햄버거|Burger|汉堡|ハンバーガー
버거|Burger|汉堡|バーガー
스테이크|Steak|牛排|ステーキ
레스토랑|Restaurant|餐厅|レストラン
비스트로|Bistro|小酒馆|ビストロ
브런치|Brunch|早午餐|ブランチ
다이닝|Dining|餐厅|ダイニング
그릴|Grill|烤肉|グリル
바베큐|BBQ|烧烤|バーベキュー
타파스|Tapas|西班牙小吃|タパス
타코|Taco|塔可|タコス
휴게소|Rest Stop|休息站|休憩所
푸드코트|Food Court|美食广场|フードコート
실내포장마차|Pojangmacha|室内大排档|室内ポジャンマチャ
포장마차|Pojangmacha|布帐马车|ポジャンマチャ
포차|Pocha|布帐马车|ポチャ
생맥주|Draft Beer|生啤|生ビール
수제맥주|Craft Beer|精酿啤酒|クラフトビール
맥주집|Beer House|啤酒屋|ビール店
맥주|Beer|啤酒|ビール
브루어리|Brewery|精酿酒厂|ブルワリー
브루잉컴퍼니|Brewing Co.|酿酒公司|ブルーイングカンパニー
탭하우스|Taphouse|精酿酒吧|タップハウス
호프집|Beer Hall|啤酒屋|ホフ
호프|Beer Hall|啤酒屋|ホフ
비어$|Beer|啤酒|ビア
막걸리집|Makgeolli House|马格利酒馆|マッコリ酒場
막걸리|Makgeolli|马格利|マッコリ
전통주|Traditional Liquor|传统酒|伝統酒
양조장|Brewery|酿酒厂|醸造所
소주|Soju|烧酒|焼酎
와인바|Wine Bar|葡萄酒吧|ワインバー
와인|Wine|葡萄酒|ワイン
칵테일바|Cocktail Bar|鸡尾酒吧|カクテルバー
칵테일|Cocktail|鸡尾酒|カクテル
위스키바|Whisky Bar|威士忌吧|ウイスキーバー
위스키|Whisky|威士忌|ウイスキー
재즈바|Jazz Bar|爵士酒吧|ジャズバー
재즈|Jazz|爵士|ジャズ
민속주점|Folk Pub|民俗酒馆|民俗酒場
주점|Pub|酒馆|酒場
술집|Pub|酒馆|酒場
선술집|Tavern|小酒馆|居酒屋
요리주점|Gastropub|料理酒馆|料理酒場
노가리|Nogari|小明太鱼干|ノガリ
펍|Pub|酒吧|パブ
루프탑|Rooftop|屋顶露台|ルーフトップ
라이브|Live|现场音乐|ライブ
뮤직바|Music Bar|音乐酒吧|ミュージックバー
뮤직|Music|音乐|ミュージック
바$|Bar|酒吧|バー
할머니|Grandma's|奶奶|ハルモニ
할매|Halmae|奶奶|ハルメ
원조|Original|元祖|元祖
본가|Bonga|本家|本家
명가|Myeongga|名家|名家
옛날|Old-style|老式|昔ながらの
전통|Traditional|传统|伝統
시골|Countryside|乡村|田舎
향토|Local|乡土|郷土
소문난|Famous|有名的|評判の
행복한|Happy|幸福的|幸せな
맛있는|Tasty|好吃的|おいしい
우리쌀|Korean Rice|韩国大米|国産米
우리들|Urideul|我们|ウリドゥル
우리집|Our House|我们家|ウリチプ
수제|Handmade|手工|手作り
원조|Original|元祖|元祖
프랑스|France|法国|フランス
노르웨이|Norway|挪威|ノルウェー
하와이안|Hawaiian|夏威夷|ハワイアン
돌하르방|Dolhareubang|石头爷爷|トルハルバン
하르방|Hareubang|石头爷爷|ハルバン
올레길|Olle Trail|偶来小路|オルレ道
올레|Olle|偶来|オルレ
감귤|Tangerine|柑橘|みかん
귤|Tangerine|柑橘|みかん
흑돈|Black Pork|黑猪肉|黒豚
한라|Halla|汉拿|漢拏
백록|Baengnok|白鹿|白鹿
해녀촌|Haenyeo Village|海女村|海女村
혁신도시|Innovation City|创新城市|革新都市
센터원|Center One|Center One|センターワン
남부|Nambu|南部|南部
중동|Jung-dong|中洞|中洞
한옥|Hanok|韩屋|韓屋
정원|Garden|庭园|庭園
녹차|Green Tea|绿茶|緑茶
서핑|Surfing|冲浪|サーフィン
서프|Surf|冲浪|サーフ
요리하는|Cooking|做菜的|料理する
영화|Cinema|电影|映画
고양이|Cat|猫|猫
강아지|Puppy|小狗|子犬
할아버지|Grandpa's|爷爷|おじいさん
어머니|Mother's|妈妈|オモニ
엄마|Mom's|妈妈|オンマ
이모|Auntie's|姨妈|イモ
이모네|Auntie's|姨妈家|イモネ
삼촌|Uncle's|叔叔|サムチョン
옆집|Next Door|隔壁|お隣
골목|Alley|小巷|路地
언덕|Hill|小山坡|丘
구름|Cloud|云|雲
역|Station|站|駅
광장|Plaza|广场|広場
점빵|Jeomppang|小铺|チョムパン
롯데|Lotte|乐天|ロッテ
뼈다귀탕|Bone Stew|脊骨汤|ピョダグィタン
뼈다귀|Bone Stew|脊骨|ピョダグィ
리조트|Resort|度假村|リゾート
치즈|Cheese|芝士|チーズ
별미|Byeolmi|美味|ピョルミ
제작소|Workshop|制作所|製作所
공장|Factory|工厂|工場
쉼터|Rest Stop|休息处|憩いの場
고향|Gohyang|故乡|故郷
제면소|Noodle House|制面所|製麺所
황제|Hwangje|皇帝|皇帝
현대|Hyundai|现代|現代
청춘|Youth|青春|青春
풍천장어|Pungcheon Eel|丰川鳗鱼|豊川うなぎ
영어마을|English Village|英语村|英語村
어촌계|Fishing Village Co-op|渔村契|漁村契
어촌|Fishing Village|渔村|漁村
허브|Herb|香草|ハーブ
프렌치|French|法式|フレンチ
수제비|Sujebi|面片汤|スジェビ
빵이야기|Bread Story|面包故事|パン物語
이야기|Story|故事|物語
생활|Life|生活|生活
달빛|Moonlight|月光|月明かり
별빛|Starlight|星光|星明かり
햇살|Sunshine|阳光|日差し
바람|Wind|风|風
노을|Sunset|晚霞|夕焼け
파도|Wave|海浪|波
우리|Uri|我们的|ウリ
바다|Bada|大海|パダ
해녀의집|Haenyeo House|海女之家|海女の家
해녀|Haenyeo|海女|海女
포구|Port|港口|港
농협|Nonghyup|农协|農協
시장|Market|市场|市場
공원|Park|公园|公園
미술관|Art Museum|美术馆|美術館
박물관|Museum|博物馆|博物館
백화점|Department Store|百货店|百貨店
현대아울렛|Hyundai Outlets|现代奥特莱斯|現代アウトレット
현대백화점|Hyundai Department Store|现代百货|現代百貨店
롯데백화점|Lotte Department Store|乐天百货|ロッテ百貨店
신세계|Shinsegae|新世界|新世界
롯데월드몰|Lotte World Mall|乐天世界购物中心|ロッテワールドモール
고속터미널|Express Bus Terminal|高速巴士客运站|高速ターミナル
컨벤션센터|Convention Center|会展中心|コンベンションセンター
예술의전당|Seoul Arts Center|艺术殿堂|芸術の殿堂
사거리|Intersection|十字路口|交差点
해변|Beach|海边|海辺
호수|Lake|湖|湖
가게|Shop|小店|お店
마을|Village|村|村
`;
// 동네 이름 (지점 이름에 자주 나오는 곳). 지역 고르기의 이름은 areas.json에 있지만 여러 동네를 묶은 이름이라 따로 적음
const PLACES = `
서울|Seoul|首尔|ソウル
부산|Busan|釜山|釜山
제주시|Jeju City|济州市|済州市
제주|Jeju|济州|済州
강릉|Gangneung|江陵|江陵
속초|Sokcho|束草|束草
양양|Yangyang|襄阳|襄陽
고성|Goseong|高城|高城
서귀포|Seogwipo|西归浦|西帰浦
광화문|Gwanghwamun|光化门|光化門
경복궁|Gyeongbokgung|景福宫|景福宮
창덕궁|Changdeokgung|昌德宫|昌徳宮
창경궁|Changgyeonggung|昌庆宫|昌慶宮
삼청|Samcheong|三清|三清
북촌|Bukchon|北村|北村
서촌|Seochon|西村|西村
안국|Anguk|安国|安国
인사동|Insadong|仁寺洞|仁寺洞
익선동|Ikseon-dong|益善洞|益善洞
종로|Jongno|钟路|鍾路
을지로|Euljiro|乙支路|乙支路
충무로|Chungmuro|忠武路|忠武路
명동|Myeongdong|明洞|明洞
회현|Hoehyeon|会贤|会賢
남대문|Namdaemun|南大门|南大門
동대문|Dongdaemun|东大门|東大門
광장시장|Gwangjang Market|广藏市场|広蔵市場
시청|City Hall|市厅|市庁
남산|Namsan|南山|南山
대학로|Daehangno|大学路|大学路
혜화|Hyehwa|惠化|恵化
성북|Seongbuk|城北|城北
홍대입구|Hongdae|弘大入口|弘大入口
홍대|Hongdae|弘大|弘大
합정|Hapjeong|合井|合井
망원|Mangwon|望远|望遠
연남|Yeonnam|延南|延南
연희|Yeonhui|延禧|延禧
상수|Sangsu|上水|上水
서교|Seogyo|西桥|西橋
신촌|Sinchon|新村|新村
이대|Ewha|梨大|梨大
이태원|Itaewon|梨泰院|梨泰院
한남|Hannam|汉南|漢南
해방촌|Haebangchon|解放村|解放村
용산|Yongsan|龙山|龍山
용리단길|Yongnidan-gil|龙理团路|龍理団キル
삼각지|Samgakji|三角地|三角地
성수역|Seongsu Station|圣水站|聖水駅
성수|Seongsu|圣水|聖水
서울숲|Seoul Forest|首尔林|ソウルの森
뚝섬|Ttukseom|纛岛|トゥクソム
건대|Konkuk Univ.|建大|建大
잠실|Jamsil|蚕室|蚕室
송리단|Songnidan|松理团|松理団
송파|Songpa|松坡|松坡
석촌호수|Seokchon Lake|石村湖|石村湖
석촌|Seokchon|石村|石村
방이|Bangi|芳荑|芳荑
올림픽|Olympic|奥林匹克|オリンピック
천호|Cheonho|千户|千戸
암사|Amsa|岩寺|岩寺
강동|Gangdong|江东|江東
강남|Gangnam|江南|江南
압구정|Apgujeong|狎鸥亭|狎鴎亭
청담|Cheongdam|清潭|清潭
도산|Dosan|岛山|島山
신사역|Sinsa Station|新沙站|新沙駅
신사|Sinsa|新沙|新沙
가로수길|Garosu-gil|林荫道|カロスキル
삼성역|Samseong Station|三成站|三成駅
삼성|Samseong|三成|三成
선정릉|Seonjeongneung|宣靖陵|宣靖陵
선릉|Seolleung|宣陵|宣陵
코엑스|COEX|COEX|COEX
역삼|Yeoksam|驿三|駅三
서초|Seocho|瑞草|瑞草
반포|Banpo|盘浦|盤浦
잠원|Jamwon|蚕院|蚕院
서래마을|Seorae Village|瑞来村|ソレマウル
남부터미널|Nambu Terminal|南部客运站|南部ターミナル
방배|Bangbae|方背|方背
여의도|Yeouido|汝矣岛|汝矣島
영등포|Yeongdeungpo|永登浦|永登浦
당산|Dangsan|堂山|堂山
문래|Mullae|文来|文来
양평동|Yangpyeong-dong|杨坪洞|楊坪洞
마곡|Magok|麻谷|麻谷
상암|Sangam|上岩|上岩
은평|Eunpyeong|恩平|恩平
북한산|Bukhansan|北汉山|北漢山
마포|Mapo|麻浦|麻浦
옥수|Oksu|玉水|玉水
해운대|Haeundae|海云台|海雲台
해리단길|Haeridan-gil|海理团路|海理団キル
달맞이|Dalmaji|迎月|タルマジ
송정|Songjeong|松亭|松亭
기장|Gijang|机张|機張
광안리|Gwangalli|广安里|広安里
광안|Gwangan|广安|広安
수영|Suyeong|水营|水営
민락|Millak|民乐|民楽
센텀시티|Centum City|Centum City|センタムシティ
센텀|Centum|Centum|センタム
용호|Yongho|龙湖|龍湖
오륙도|Oryukdo|五六岛|五六島
서면|Seomyeon|西面|西面
전포|Jeonpo|田浦|田浦
부산역|Busan Station|釜山站|釜山駅
초량|Choryang|草梁|草梁
남포|Nampo|南浦|南浦
자갈치|Jagalchi|札嘎其|チャガルチ
부평|Bupyeong|富平|富平
영도|Yeongdo|影岛|影島
흰여울|Huinnyeoul|白滩|ヒンヨウル
송도|Songdo|松岛|松島
감천|Gamcheon|甘川|甘川
동래|Dongnae|东莱|東莱
온천장|Oncheonjang|温泉场|温泉場
서동래|West Dongnae|西东莱|西東莱
경포|Gyeongpo|镜浦|鏡浦
안목|Anmok|安木|安木
초당|Chodang|草堂|草堂
주문진|Jumunjin|注文津|注文津
강릉역|Gangneung Station|江陵站|江陵駅
낙산|Naksan|洛山|洛山
애월|Aewol|涯月|涯月
협재|Hyeopjae|挟才|挟才
노형|Nohyeong|老衡|老衡
중문|Jungmun|中文|中文
성산|Seongsan|城山|城山
섭지코지|Seopjikoji|涉地可支|ソプジコジ
월정리|Woljeongni|月汀里|月汀里
함덕|Hamdeok|咸德|咸徳
표선|Pyoseon|表善|表善
남원|Namwon|南元|南元
효돈|Hyodon|孝敦|孝敦
보목|Bomok|甫木|甫木
탑동|Tapdong|塔洞|塔洞
강문|Gangmun|江门|江門
동문|Dongmun|东门|東門
쇠소깍|Soesokkak|牛沼河口|スェソカク
한림|Hallim|翰林|翰林
사계|Sagye|沙溪|沙渓
한라산|Hallasan|汉拿山|漢拏山
우도|Udo|牛岛|牛島
전주|Jeonju|全州|全州
춘천|Chuncheon|春川|春川
목동|Mok-dong|木洞|木洞
마장동|Majang-dong|马场洞|馬場洞
장충동|Jangchung-dong|奖忠洞|奨忠洞
장충|Jangchung|奖忠|奨忠
신당동|Sindang-dong|新堂洞|新堂洞
봉평|Bongpyeong|蓬坪|蓬坪
남도|Namdo|南道|南道
`;

// 이름난 집의 실제 상호 (중국어 칸이 비면 영어 그대로, 일본어 칸이 비면 소리대로)
const BRANDS = `
이마트24|emart24
이마트|Emart
올리브영|Olive Young
다이소|Daiso|Daiso|ダイソー
우리은행|Woori Bank|友利银行|ウリィ銀行
국민은행|KB Kookmin Bank|国民银行|国民銀行
신한은행|Shinhan Bank|新韩银行|新韓銀行
하나은행|Hana Bank|韩亚银行|ハナ銀行
기업은행|IBK Bank|企业银行|企業銀行
농협은행|NH Bank|农协银行|農協銀行
부산은행|BNK Busan Bank|釜山银行|釜山銀行
제주은행|Jeju Bank|济州银行|済州銀行
세븐일레븐|7-Eleven|7-Eleven|セブンイレブン
지에스25|GS25
씨유|CU
스타벅스|Starbucks|星巴克|スターバックス
투썸플레이스|A Twosome Place
이디야커피|EDIYA Coffee
이디야|EDIYA
메가커피|MEGA Coffee
메가엠지씨커피|MEGA MGC Coffee
컴포즈커피|Compose Coffee
빽다방|Paik's Coffee
할리스|Hollys
엔제리너스|Angel-in-us
커피빈|The Coffee Bean
탐앤탐스|Tom N Toms
폴바셋|Paul Bassett
공차|Gong cha|贡茶|ゴンチャ
설빙|Sulbing|雪冰|ソルビン
파리바게트|Paris Baguette
뚜레쥬르|Tous Les Jours
배스킨라빈스|Baskin Robbins
던킨도너츠|Dunkin'
던킨|Dunkin'
롯데리아|Lotteria
버거킹|Burger King|汉堡王|バーガーキング
맘스터치|Mom's Touch
써브웨이|Subway
서브웨이|Subway
교촌치킨|Kyochon Chicken|桥村炸鸡|キョチョンチキン
비비큐|BBQ Chicken
본죽|Bonjuk|本粥|ボンジュク
한솥도시락|Hansot
이삭토스트|Isaac Toast
온누리약국|Onnuri Pharmacy|Onnuri药店|オンヌリ薬局
다비치안경|Davich Optical
홈플러스|Homeplus
롯데마트|Lotte Mart|乐天超市|ロッテマート
하이마트|Hi-Mart
노브랜드|No Brand
유니클로|Uniqlo|优衣库|ユニクロ
무신사|Musinsa
아트박스|ARTBOX
교보문고|Kyobo Book Centre
영풍문고|Youngpoong Books
알라딘|Aladin
메가박스|Megabox
롯데시네마|Lotte Cinema
이니스프리|Innisfree
에뛰드하우스|Etude House
미샤|Missha
토니모리|TONYMOLY
스카이파크|Skypark
바참|Bar Cham|Bar Cham|バーチャム
OB베어|OB Bear|OB Bear|OBベア
코블러|Cobbler
찰스에이치|Charles H.
서울집시|Seoul Gypsy|首尔吉普赛|ソウルジプシー
기와탭룸|Kiwa Taproom
에일당|Aledang
크래프트루|Craft Roo
만선호프|Manseon Hof|万船啤酒屋|マンソンホフ
뮌헨호프|München Hof
십분의일|One Tenth
평균율|Pyeonggyunyul
천년동안도|Chunnyun Jazz Bar|千年爵士吧|千年ジャズバー
클럽에반스|Club Evans|Club Evans|クラブ・エヴァンス
피터폴앤메리|Peter, Paul & Mary
산울림1992|Sanullim 1992
책바|Chaeg Bar
안씨막걸리|Mr. Ahn's Craft Makgeolli
다모토리히읗|Damotori
윤주당|Yunjudang
스피크이지몰타르|Speakeasy Mortar
블라인드피그|Blind Pig|Blind Pig|ブラインドピッグ
사우스사이드팔러|Southside Parlor
소코바|Soko Bar
푸시풋살룬|Pussyfoot Saloon
올댓재즈|All That Jazz|All That Jazz|オール・ザット・ジャズ
부기우기|Boogie Woogie|Boogie Woogie|ブギウギ
디바야누스|Diva Yanus
골목바이닐앤펍|Golmok Vinyl & Pub
피피서울|PP Seoul
오리올|Oriole
제스트|Zest|Zest|ゼスト
르챔버|Le Chamber|Le Chamber|ル・チャンバー
앨리스청담|Alice Cheongdam
파인앤코|Pine & Co|Pine & Co|パイン＆コー
키퍼스|The Keepers|The Keepers|ザ・キーパーズ
장생건강원|Jangsaeng Geongangwon
원스인어블루문|Once in a Blue Moon|Once in a Blue Moon|ワンス・イン・ア・ブルームーン
데블스도어|Devil's Door|Devil's Door|デビルズドア
탭퍼블릭|Tap Public
크래프트브로스|Craftbros
백곰막걸리|White Bear Makgeolli|白熊马格利|ペクコムマッコリ
느린마을양조장|Slow Village Brewery|慢村酿造场|ヌリンマウル醸造場
뱅가|Vinga
비어바나|Beervana
슈퍼스티션브루어리|Superstition Brewery
와일드웨이브브루잉|Wild Wave Brewing|Wild Wave Brewing|ワイルドウェーブ・ブルーイング
고릴라비치|Gorilla Beach
고릴라브루잉|Gorilla Brewing|Gorilla Brewing|ゴリラ・ブルーイング
갈매기브루잉|Galmegi Brewing|Galmegi Brewing|カルメギ・ブルーイング
오울앤푸시캣|Owl & Pussycat
테트라포드브루잉|Tetrapod Brewing
프라하993|Praha 993
해피몽크|Happy Monk
꿀꺽하우스|Kkulkkeok House
문베어브루잉|Moonbear Brewing
크래프트루트|Craftroot
몽트비어|Mont Beer
싱글핀에일웍스|Singlefin Ale Works
버드나무브루어리|Budnamu Brewery
서피비치|Surfyy Beach
탐라에일|Tamna Ale
사우스바운더|Southbounder
스피닝울프|Spinning Wolf
마틸다|Matilda|Matilda|マチルダ
뎀셀브즈|Themselves
아우어베이커리|Our Bakery
우드앤브릭|Wood & Brick
스탠다드브레드|Standard Bread
킵댓|Keep That
피카|Fika
해비치|Haevichi|海比奇|ヘビチ
고려당|Koryodang|高丽堂|高麗堂
태극당|Taegeukdang|太极堂|太極堂
금옥당|Geumokdang|金玉堂|金玉堂
메일룸|Mailroom
어니언|Cafe Onion
르빵lepain|Le Pain|Le Pain|ルパン
노티드|Knotted|Knotted|ノティド
서울로에너지플러스|Seoullo Energy Plus
테일러커피|Tailor Coffee
앤트러사이트|Anthracite Coffee|Anthracite Coffee|アンスラサイト
커피로스터스|Coffee Roasters|咖啡烘焙|コーヒーロースターズ
코코로카라|Kokorokara|Kokorokara|ココロカラ
조앤도슨|Joe & Dawson
푸하하|Puhaha
땡스오트|Thanks Oat
훈고링고|Hungoringo
커피가게동경|Coffee Shop Donggyeong|憧憬咖啡店|コーヒー店 憧憬
비전스트롤|Vision Stroll
매뉴팩트|Manufact
에브리띵|Everything
푸어링아웃|Pouring Out
프로토콜|Protokoll|Protokoll|プロトコル
키오스크|Kiosk
스몰커피|Small Coffee
랜디스도넛|Randy's Donuts|Randy's Donuts|ランディーズドーナツ
커피냅|Coffee Nap
블루보틀커피|Blue Bottle Coffee|蓝瓶咖啡|ブルーボトルコーヒー
블루보틀|Blue Bottle Coffee|蓝瓶咖啡|ブルーボトルコーヒー
할아버지공장|Grandpa Factory|爷爷工厂|おじいさん工場
슈퍼말차|Super Matcha|Super Matcha 超级抹茶|スーパーマッチャ
카페포제|Cafe Poze
도렐|Dorrell|Dorrell|ドレル
아우프글렛|Aufglet
보마켓|Bomarket
하프커피|Half Coffee
진저베어|Ginger Bear
몽슈슈|Mon Chouchou
몽슈와|Mon Choix
라라브레드|Lala Bread
카페드로잉|Cafe Drawing
슬로우캘리|Slow Cali
업스탠딩|Upstanding
더로열푸드앤드링크|The Royal Food and Drink
헬카페스피리터스|Hell Cafe Spiritus
헬카페|Hell Cafe
테디뵈르하우스|Teddy Beurre House
올드페리|Old Ferry Donut
카카오봄|Cacaoboom
르페셰미뇽|Le Péché Mignon
베제투스|Vegetus
모로코코|Morococo
김영모과자점|Kim Young Mo Bakery|金荣模糕点店|キムヨンモ製菓店
파리크라상|Paris Croissant
파리바게뜨|Paris Baguette|巴黎贝甜|パリバゲット
뚜레주르|Tous les Jours|多乐之日|トゥレジュール
곤트란쉐리에|Gontran Cherrier|Gontran Cherrier|ゴントラン シェリエ
카멜커피|Camel Coffee|骆驼咖啡|キャメルコーヒー
꽁티드툴레아|Conte de Tulear
이코복스|Ikovox
비파티세리|B Patisserie
카페진정성|Cafe Jinjungsung
한강편|Hangang
폴앤폴리나|Paul & Paulina
스코프베이크하우스|Scoff Bakehouse
스코프|Scoff
데미타스|Demitasse|Demitasse|デミタス
오프온|Off On
비엔씨제과|B&C Bakery|B&C糕点|B&C製菓
블랙업|Black Up
메트르아티정|Maître Artisan
이흥용과자점|Lee Heung Yong Bakery|李兴龙糕点店|イフンヨン菓子店
겐츠|Gentz
모모스커피|Momos Coffee|Momos咖啡|モモスコーヒー
도모헌|Domoheon|度慕轩|度慕軒
문토스트|Moon Toast
보성녹차|Boseong Green Tea|宝城绿茶|宝城緑茶
히떼로스터리|Hytte Roastery
스트럿커피|Strut Coffee
베르크|Werk|Werk|ヴェルク
옵스|OPS|OPS|オプス
트레져스|Treasures
크레이저|Crazer
경포대보헤미안|Bohemian Park Yi-chu Coffee|波西米亚 朴利秋咖啡|ボヘミアン パクイチュコーヒー
엘빈|L.Bean
키크러스|Kikrus
커피커퍼|Coffee Cupper
팡파미유|Pain Famille
강릉당|Gangneungdang|江陵堂|江陵堂
카페에이엠|Cafe AM|Cafe AM|カフェAM
에이바우트커피|A'BOUT Coffee|A'BOUT Coffee|アバウトコーヒー
하이엔드|High-End
메이비|Maybe
쏘리|Sorry
도토리가든|Dotori Garden|橡子花园|どんぐりガーデン
차차티클럽|Cha Cha Tea Club
리사르|Leesar
델픽|Delphic
가배도|Gabaedo|珈琲岛|珈琲島
커피투어|Coffee Tour
커피앳웍스|Coffee@Works
드림라이크|Dreamlike
에센스|Essence
프롬하츠|From Hearts
퀸즈|Queen's
레이어드|Layered
아티장크로아상|Artisan Croissant
파머스반브레드|Farmer's Barn Bread
코끼리베이글|Kokkiri Bagel|大象贝果|コキリベーグル
코피티암|Kopitiam
빌리엔젤|Billy Angel
미라보|Mirabeau
샤또|Château
엘리스파이|Ellie's Pie
꼬르소꼬모|Corso Como
비하인드미|Behind Me
카카오그린|Cacao Green
안도로메다|Andromeda
크래프트웍스|Craftworks
다운타운|Downtown
세븐스퀘어|Seven Square
스퀘어|Square|广场|スクエア
마망갸또|Maman Gateau
래피소드|L'Épisode
바리스타|Barista
인텔리젠시아|Intelligentsia
크레마디몬타냐|Crema di Montagna
벨라지오|Bellagio
숏스트리트|Short Street
스트리트|Street
스트릿|Street
워커바웃|Walkabout
스노우폭스|Snowfox
포트넘앤메이슨|Fortnum & Mason
프린스|Prince
브릭샌드|Bricksand
디저트살롱|Dessert Salon
살롱|Salon
더치터치|Dutch Touch
애플블러썸|Apple Blossom
우드스탁|Woodstock
로봇|Robot|机器人|ロボット
언더24|Under 24
아로마띠꼬|Aromatico
나폴레옹|Napoleon|拿破仑|ナポレオン
코코호도|Cocohodo
레드망고|Red Mango
디폴트밸류|Default Value
그로밋|Gromit
푸글렌|Fuglen|Fuglen|フグレン
올웨이즈어거스트|Always August
당고|Dango|团子|団子
델문도|Del Mundo
히피히피셰이크|Hippy Hippy Shake
렉터스|Lector's
크리스앤벨라|Chris & Bella
바이닐|Vinyl
위밋데얼|We Met There
애프터눈|Afternoon
유닉|Unique
리치몬드|Richemont
뺑드이에|Pain d'Hier
킥캣|Kick Cat
아이니드|I Need
밀크컨셉|Milk Concept
매그놀리아|Magnolia
아네모네|Anemone
도쿄|Tokyo|东京|東京
오로라|Aurora
투데이즈위켄드|Today's Weekend
민트초코월드|Mint Choco World
민트|Mint|薄荷|ミント
벨기에|Belgium|比利时|ベルギー
마제스티|Majesty
디어초콜릿|Dear Chocolate
쿼츠|Quartz
미스터|Mr.
브리즈|Breeze
트로이|Troy
룰루|Lulu
인세인|Insane
마르셀린|Marceline
샐리|Sally's
스토리|Story|故事|ストーリー
아띠랑스|Attirance
노르웨이안우드|Norwegian Wood|挪威的森林|ノルウェイの森
아프리카|Africa|非洲|アフリカ
마크볼륨|Mark Volume
베이스캠프|Base Camp|大本营|ベースキャンプ
까미노|Camino
히피스|Hippie's
하이그라운드|High Ground
피카힐|Fika Hill
이츠브레드|It's Bread
노기믹|No Gimmick
로이|Roy
보틀|Bottle
벤스쿠키|Ben's Cookies
파르나스몰|Parnas Mall
포래빗|Four Rabbit
에이트원|Eight One
몽레브|Mon Rêve
라피에스따|La Fiesta
홈스타일|Home Style
지유가오카핫초메|Jiyugaoka 8-chome|自由之丘八丁目|自由が丘八丁目
블룸앤구떼|Bloom & Goûté
스틱윗미|Stick With Me
제로투식스티|Zero to Sixty
그랑|Grand
러블리|Lovely
피아트|Fiat
포니|Pony
홈앤브레드|Home & Bread
사보르|Sabor
크리스아트|Chris Art
메이로즈|May Rose
인트로|Intro
웨이크베이크|Wake Bake
러브얼스|Love Earth
스무스|Smooth
펠리즈|Feliz
지니|Genie
브라더|Brother
마이데이|My Day
페페스|Pepe's
드로잉|Drawing
오프베이커리|Off Bakery
투톤|Two Tone
스팅프리|Sting Free
커피웍스|Coffee Works
앤그레이|And Gray
쉬즈베이글|She's Bagel
앵그리|Angry
랜덤|Random
리즈커피|Liz Coffee
마미스|Mommy's
커피랩|Coffee Lab
씨트론|Citron
파밀리아|Familia
르뱅|Levain
언니|Unnie's
브레드팜|Bread Farm
플레이트|Plate
라임|Lime
도리스|Doris
코코넛|Coconut
그루브|Groove
보사노바|Bossa Nova
미엘|Miel
줄리스|Julie's
리몽|Limon
롱브레드|Long Bread
버스정류장|Bus Stop|公交站|バス停
백금당|Baekgeumdang|白金堂|白金堂
에브리코코|Every Coco
오커스트|Aucoust
코지코너|Cozy Corner
롤링브루잉|Rolling Brewing
제로포인트트레일|Zero Point Trail
트립티|Triptea
테이스트|Taste
어반|Urban
허그|Hug
헬렌앤마리|Helen & Marie
바이트포엣츠|Byte Poets
레이어스|Layers
토리노|Torino
픽업|Pick Up
찰리|Charlie
본조르노|Buongiorno
몬스터|Monster
파인브레드|Fine Bread
앤드유|And You
데이빗에디션|David Edition
커핀그루나루|Coffine Gurunaru
브레드바이브|Bread Vibe
아리아|Aria
핀크스|Pinx
스케치|Sketch
모멍트|Moment
제이스퀘어드|J Squared
컨벤선센터|Convention Center|会展中心|コンベンションセンター
하얏트리젠시|Hyatt Regency|凯悦酒店|ハイアットリージェンシー
패스트리부티크|Pastry Boutique
부티크|Boutique
땡큐베리|Thank You Berry
세라젬웰|Ceragem Wellness
칼호텔|KAL Hotel|KAL酒店|KALホテル
라이즈앤다인|Rise & Dine
듀브레드|Du Bread
파파앤도터|Papa & Daughter
오버더센스|Over the Sense
빈스앤베리즈|Beans & Berries
휘닉스|Phoenix
망고레이|Mango Ray
필리핀|Philippines|菲律宾|フィリピン
마가리따|Margherita
성심당|Seongsimdang|圣心堂|聖心堂
디바인|Divine
아일랜드|Island
조르바|Zorba
우영베이커리|Wooyoung Bakery
크럼스|Crumbs
다운타우너|Downtowner
맥도날드|McDonald's|麦当劳|マクドナルド
런던베이글뮤지엄|London Bagel Museum|伦敦贝果博物馆|ロンドンベーグルミュージアム
오설록|Osulloc|Osulloc 雪绿茶|オソルロック
`;
// 두 낱말로 띄어 쓴 상호는 붙여서 찾음
const SPACED = ["델 문도", "본 노엘", "꼬르소 꼬모", "위밋 데얼"];

const parse = (raw, place) =>
  raw.trim().split("\n").map((l) => {
    const [ko, en, zh, ja] = l.split("|"), end = ko.endsWith("$");
    return { ko: end ? ko.slice(0, -1) : ko, en, zh, ja, end, place };
  });
const DICT = new Map();
for (const l of BRANDS.trim().split("\n")) {
  const [ko, en, zh, ja] = l.split("|");
  DICT.set(ko, { ko, en, zh: zh || en, ja, brand: true });
}
for (const w of [...parse(WORDS), ...parse(PLACES, true)]) if (!DICT.has(w.ko)) DICT.set(w.ko, w);
const LONGEST = Math.max(...[...DICT.keys()].map((k) => k.length));

// ───────── 한글 → 가타카나 (읽는 대로)
const ROWS = {
  "": ["ア", "イ", "ウ", "エ", "オ", "ヤ", "ユ", "ヨ", "ワ", "ウィ", "ウェ", "ウォ", "イェ"],
  k: ["カ", "キ", "ク", "ケ", "コ", "キャ", "キュ", "キョ", "クァ", "クィ", "クェ", "クォ", "ケ"],
  g: ["ガ", "ギ", "グ", "ゲ", "ゴ", "ギャ", "ギュ", "ギョ", "グァ", "グィ", "グェ", "グォ", "ゲ"],
  n: ["ナ", "ニ", "ヌ", "ネ", "ノ", "ニャ", "ニュ", "ニョ", "ヌァ", "ヌィ", "ヌェ", "ヌォ", "ネ"],
  t: ["タ", "ティ", "トゥ", "テ", "ト", "テャ", "テュ", "テョ", "トァ", "トゥィ", "トェ", "トォ", "テ"],
  d: ["ダ", "ディ", "ドゥ", "デ", "ド", "デャ", "デュ", "デョ", "ドァ", "ドゥィ", "ドェ", "ドォ", "デ"],
  r: ["ラ", "リ", "ル", "レ", "ロ", "リャ", "リュ", "リョ", "ルァ", "ルィ", "ルェ", "ルォ", "レ"],
  m: ["マ", "ミ", "ム", "メ", "モ", "ミャ", "ミュ", "ミョ", "ムァ", "ムィ", "ムェ", "ムォ", "メ"],
  p: ["パ", "ピ", "プ", "ペ", "ポ", "ピャ", "ピュ", "ピョ", "プァ", "プィ", "プェ", "プォ", "ペ"],
  b: ["バ", "ビ", "ブ", "ベ", "ボ", "ビャ", "ビュ", "ビョ", "ブァ", "ブィ", "ブェ", "ブォ", "ベ"],
  s: ["サ", "シ", "ス", "セ", "ソ", "シャ", "シュ", "ショ", "スァ", "シュィ", "スェ", "スォ", "シェ"],
  c: ["チャ", "チ", "チュ", "チェ", "チョ", "チャ", "チュ", "チョ", "チュァ", "チュィ", "チュェ", "チュォ", "チェ"],
  j: ["ジャ", "ジ", "ジュ", "ジェ", "ジョ", "ジャ", "ジュ", "ジョ", "ジュァ", "ジュィ", "ジュェ", "ジュォ", "ジェ"],
  h: ["ハ", "ヒ", "フ", "ヘ", "ホ", "ヒャ", "ヒュ", "ヒョ", "ファ", "フィ", "フェ", "フォ", "ヘ"],
};
//             ㄱ    ㄲ   ㄴ   ㄷ    ㄸ   ㄹ   ㅁ   ㅂ    ㅃ   ㅅ   ㅆ   ㅇ  ㅈ    ㅉ   ㅊ   ㅋ   ㅌ   ㅍ   ㅎ
const CHO = ["k/g", "k", "n", "t/d", "t", "r", "m", "p/b", "p", "s", "s", "", "c/j", "c", "c", "k", "t", "p", "h"];
//            ㅏ ㅐ ㅑ ㅒ ㅓ ㅔ ㅕ ㅖ ㅗ ㅘ ㅙ ㅚ ㅛ ㅜ ㅝ ㅞ ㅟ ㅠ ㅡ ㅢ ㅣ
const JUNG = [0, 3, 5, 12, 4, 3, 7, 12, 4, 8, 10, 10, 7, 2, 11, 10, 9, 6, 2, 9, 1];
const CODA = { 1: "ク", 2: "ク", 3: "ク", 4: "ン", 5: "ン", 6: "ン", 7: "ッ", 8: "ル", 9: "ク", 10: "ム", 11: "ル", 12: "ル", 13: "ル", 14: "プ", 15: "ル", 16: "ム", 17: "プ", 18: "プ", 19: "ッ", 20: "ッ", 21: "ン", 22: "ッ", 23: "ッ", 24: "ク", 25: "ッ", 26: "プ", 27: "" };
// 받침 뒤에 모음이 오면 그 자음으로 이어 읽음
const LINK = { 1: "g", 2: "k", 4: "n", 7: "d", 8: "r", 16: "m", 17: "b", 19: "s", 20: "s", 22: "j", 23: "c", 24: "k", 25: "t", 26: "p", 6: "n", 15: "r" };
export function kana(text) {
  const s = String(text);
  let out = "", carry = null, voiced = false;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i) - 0xac00;
    if (c < 0 || c > 11171) {
      out += s[i];
      carry = null;
      voiced = false;
      continue;
    }
    const cho = Math.floor(c / 588), jung = JUNG[Math.floor((c % 588) / 28)], jong = c % 28;
    let row = CHO[cho];
    if (row.includes("/")) row = row.split("/")[voiced ? 1 : 0]; // 낱말 가운데서는 울림소리
    if (cho === 11 && carry) row = carry;
    // 외래어의 '트·드'는 ト·ド
    out += (row === "t" || row === "d") && Math.floor((c % 588) / 28) === 18 ? (row === "t" ? "ト" : "ド") : ROWS[row][jung];
    const nx = s.charCodeAt(i + 1) - 0xac00, link = nx >= 0 && nx <= 11171 && Math.floor(nx / 588) === 11 && LINK[jong];
    carry = link || null;
    if (jong && !link && !(jong === 8 && nx >= 0 && nx <= 11171 && Math.floor(nx / 588) === 5)) {
      const last = i === s.length - 1;
      out += CODA[jong] === "ッ" && last ? "ッ" : CODA[jong];
    }
    voiced = !jong || [4, 8, 16, 21].includes(jong);
  }
  return out;
}

// 다른 낱말의 앞머리일 때가 많은 짧은 말: 뒤에 한 글자만 남으면 쓰지 않음 ('오리진', '구름이')
const RISKY = /^(오리|파이|조개|대게|참치|연어|문어|재즈|라임|바다|파도|구름|정원|로이|한옥|마이|우리|이모|이대|상수|도산|수영|중동|사계|기장|낙산|포니|지니|언니|바람|노을|달빛|엄마|골목|언덕|표선|합정|상암)$/;
/** 이름 한 덩이를 아는 낱말과 모르는 말로 나눔 */
function split(token) {
  const out = [];
  let rest = "";
  const flush = () => {
    if (rest) out.push({ raw: rest });
    rest = "";
  };
  for (let i = 0; i < token.length; ) {
    let hit = null;
    for (let n = Math.min(LONGEST, token.length - i); n > 0 && !hit; n--) {
      const w = DICT.get(token.slice(i, i + n));
      if (!w || (w.end && i + n !== token.length)) continue;
      const left = token.length - i - n;
      if (n === 2 && !w.place && !w.brand && rest && left && !DICT.has(token.slice(i + n))) continue; // 모르는 말 한가운데의 두 글자
      if (left === 1 && RISKY.test(w.ko) && !DICT.has(token.slice(i + n))) continue;
      if (w.brand && n <= 2 && token.length !== n && /[가-힣]/.test(token[i + n] || "") && !DICT.has(token.slice(i + n))) continue; // 짧은 상호는 뒤에 아는 말이 올 때만
      if (w.ko === "역" && (rest || !out.at(-1)?.place)) continue; // 동네 이름 바로 뒤에서만
      if (n === 1 && w.ko !== "역" && !w.end && token.length > 1 && i + n !== token.length) continue; // '빵' 같은 한 글자는 끝에서만
      // '앤'은 앞뒤에 다른 말이 있을 때만
      if (/^(앤|앤드)$/.test(w.ko) && (i === 0 || i + n === token.length)) continue;
      hit = w;
    }
    if (hit) {
      flush();
      out.push(hit);
      i += hit.ko.length;
    } else rest += token[i++];
  }
  flush();
  return out;
}

const cap = (s) => s.replace(/^[a-z]/, (x) => x.toUpperCase());
/** 한국어 가게 이름 → { en, zh, ja } */
export function shopName(ko) {
  let s = String(ko).replace(/[(（[][^)）\]]*[가-힣][^)）\]]*[)）\]]/g, " ").replace(/[/;,|·]+/g, " ").replace(/\s{2,}/g, " ").trim() || String(ko);
  // 이름 안에 영문 표기가 있으면 그것이 그 집 이름 ("도바(DOBA)" → "DOBA")
  for (const x of SPACED) s = s.replace(x, x.replace(" ", ""));
  const lat = [...String(ko).matchAll(/[A-Za-z][A-Za-z0-9 .&'’-]{2,}/g)].map((m) => m[0].trim()).sort((a, b) => b.length - a.length)[0];
  if (lat && lat.length >= 4 && !DICT.has(s)) return { en: lat, zh: lat, ja: lat, known: true };
  let known = true;
  const L = { en: [], zh: [], ja: [] };
  const tokens = s.split(" ");
  tokens.forEach((tk, i) => {
    let t = tk, tail = null;
    if (i && /^(본점|직영점|점)$/.test(t)) return t === "본점" ? (L.zh.push("总店"), L.ja.push("本店")) : null;
    // 지점: '○○점' (제과점·과자점 등은 가게 말)
    if (/점$/.test(t) && t.length > 2 && !/(제과|과자|양과|반|주|전문|상|서|매)점$/.test(t) && (i || PLACE_END.test(t))) {
      t = t.replace(/(본|직영)?점$/, "");
      tail = true;
    }
    if (!t) return;
    const en = [], zh = [], ja = [];
    let prev = "";
    for (const p of split(t)) {
      if (p.raw && /[가-힣]/.test(p.raw)) {
        known = false;
        const r = cap(romanize(p.raw));
        en.push(r);
        zh.push((prev === "latin" ? " " : "") + r);
        ja.push(kana(p.raw));
        prev = "latin";
      } else if (p.raw) {
        en.push(p.raw);
        zh.push(p.raw);
        ja.push(p.raw);
        prev = /[A-Za-z]$/.test(p.raw) ? "latin" : "";
      } else {
        en.push(p.en);
        zh.push(prev === "latin" && /^[A-Za-z&]/.test(p.zh) ? " " + p.zh : p.zh);
        ja.push(p.ja || kana(p.ko));
        prev = /[A-Za-z&]$/.test(p.zh) ? "latin" : "";
      }
    }
    L.en.push(en.join(" ").replace(/(^| )([&@])(?=[A-Za-z]{2})/g, "$1$2 ").replace("Coffee Coffee", "Coffee"));
    L.zh.push(zh.join("") + (tail ? "店" : ""));
    L.ja.push(ja.join("") + (tail ? "店" : ""));
  });
  const fin = (a) => a.join(" ").replace(/\s{2,}/g, " ").replace(/(\d) (?=[A-Z])/g, "$1 ").trim();
  return { en: fin(L.en), zh: fin(L.zh), ja: fin(L.ja), known };
}
// 띄지 않고 붙은 지점 이름 ('개성손만두여의도점')
const PLACE_END = new RegExp(`(${[...parse(PLACES).map((p) => p.ko), "마을", "역"].sort((a, b) => b.length - a.length).join("|")})(본|직영)?점$`);

/** 비어 있는 외국어 이름을 채움. 영어 이름이 따로 있는데 모르는 말이 섞이면 중국어·일본어는 비워 둠(화면이 영어 이름을 씀) */
export function fillNames(n) {
  const r = shopName(n.ko), own = !!n.en;
  if (!n.en) n.en = r.en;
  if (own && !r.known) return !own;
  if (!n.zh) n.zh = r.zh;
  if (!n.ja) n.ja = r.ja;
  return !own;
}
