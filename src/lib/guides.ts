import type { L10n, Locale } from "./i18n";

/**
 * 관광가이드 해설: 큐레이션한 역사·문화 명소의 이야기 · 꼭 볼 것 · 관람 팁 (4개 언어)
 * 운영 정보(휴무·시간)는 바뀔 수 있어 요일 수준까지만 적고, 자세한 건 공식 안내를 따르게 함.
 * wiki: 위키백과에서 찾을 이름 (장소 이름과 다를 때만)
 */
export interface Guide {
  story: L10n;
  see: L10n[];
  tip?: L10n;
  wiki?: Partial<L10n>;
}

export const GUIDES: Record<string, Guide> = {
  gyeongbokgung: {
    story: {
      ko: "1395년 태조 이성계가 한양에 도읍을 정하며 처음 지은 조선의 법궁이에요. 정도전이 '큰 복을 누리라'는 뜻으로 이름을 지었어요. 임진왜란(1592) 때 불탄 뒤 270여 년 폐허로 남았다가 1867년 흥선대원군이 다시 세웠고, 일제강점기에 많은 전각이 헐렸다가 지금도 복원이 이어지고 있어요.",
      en: "Built in 1395 when King Taejo made Hanyang (Seoul) his capital, this was the Joseon dynasty's main palace. Its name, chosen by the scholar Jeong Do-jeon, means “greatly blessed.” Burned during the 1592 Japanese invasion, it lay in ruins for about 270 years until Prince Regent Heungseon rebuilt it in 1867. Many halls were torn down under Japanese rule, and restoration continues today.",
      zh: "1395年太祖李成桂定都汉阳时修建的朝鲜王朝正宫，名字由郑道传取自“享大福”之意。1592年壬辰倭乱中被焚毁，荒废约270年后，1867年由兴宣大院君重建。日本殖民统治时期许多殿阁被拆除，修复工作至今仍在进行。",
      ja: "1395年、太祖・李成桂が漢陽（ソウル）に都を定めて最初に建てた朝鮮王朝の正宮。名前は鄭道伝が「大いなる福を享けよ」という意味で付けました。1592年の壬辰倭乱で焼失し約270年廃墟でしたが、1867年に興宣大院君が再建。日本統治期に多くの殿閣が取り壊され、今も復元が続いています。",
    },
    see: [
      { ko: "근정전 — 즉위식 같은 나라의 큰 의식이 열린 정전. 마당의 품계석과 울퉁불퉁한 박석도 보세요", en: "Geunjeongjeon — the throne hall for coronations and state rites. Note the rank stones and rough paving in the courtyard", zh: "勤政殿 — 举行登基等国家大典的正殿，留意庭院里的品阶石和粗糙的薄石铺地", ja: "勤政殿 — 即位式など国家の大典が行われた正殿。庭の品階石とでこぼこの薄石にも注目" },
      { ko: "경회루 — 연못 위 48개 돌기둥에 올린 연회장, 외국 사신을 맞던 곳", en: "Gyeonghoeru — a banquet pavilion on 48 stone pillars over a pond, used to host foreign envoys", zh: "庆会楼 — 建在池中48根石柱上的宴会楼，用于接待外国使臣", ja: "慶会楼 — 池の上の48本の石柱に載る宴会楼。外国使節をもてなした場所" },
      { ko: "향원정 — 북쪽 연못 한가운데 육각 정자, 사계절 사진 명소", en: "Hyangwonjeong — a hexagonal pavilion in the northern pond, lovely in every season", zh: "香远亭 — 北侧池塘中央的六角亭，四季都是拍照胜地", ja: "香遠亭 — 北側の池に浮かぶ六角形の東屋。四季を通じた撮影スポット" },
      { ko: "수문장 교대식 — 보통 오전 10시·오후 2시에 정문 앞에서 열려요", en: "Royal guard-changing ceremony — usually at 10:00 and 14:00 at the main gate", zh: "守门将换岗仪式 — 通常在上午10点和下午2点于正门前举行", ja: "守門将交代式 — 通常は午前10時と午後2時に正門前で" },
    ],
    tip: {
      ko: "화요일 휴궁. 한복을 입으면 무료 입장이고, 궁 안의 국립고궁박물관·국립민속박물관(무료)도 함께 보세요.",
      en: "Closed Tuesdays. Free entry in hanbok. The National Palace Museum and National Folk Museum (both free) are inside the grounds.",
      zh: "周二闭馆。穿韩服免费入场。宫内的国立古宫博物馆和国立民俗博物馆（免费）也值得一看。",
      ja: "火曜休宮。韓服なら入場無料。敷地内の国立古宮博物館・国立民俗博物館（無料）もぜひ。",
    },
  },
  gwanghwamun: {
    story: {
      ko: "경복궁의 정문으로 1395년 처음 세워졌어요. 한국전쟁 때 불탄 뒤 1968년 콘크리트로 다시 지었고, 2010년 원래 자리와 모습대로 나무로 복원했어요. 2023년에는 문 앞 월대를 되살리고, 고증에 따라 검은 바탕에 금빛 글씨의 현판으로 바꿔 달았어요.",
      en: "The main gate of Gyeongbokgung, first built in 1395. After burning in the Korean War it was rebuilt in concrete in 1968, then restored in wood on its original spot in 2010. In 2023 the royal terrace (woldae) in front was revived and the signboard replaced with gold letters on black, based on historical research.",
      zh: "景福宫正门，始建于1395年。朝鲜战争中被焚毁，1968年以混凝土重建，2010年按原址原貌以木结构复原。2023年恢复了门前的月台，并依据考证换上黑底金字的新匾额。",
      ja: "景福宮の正門で、1395年創建。朝鮮戦争で焼失し1968年にコンクリートで再建、2010年に元の位置・姿のまま木造で復元されました。2023年には門前の月台を復元し、考証に基づき黒地に金文字の扁額へ掛け替えました。",
    },
    see: [
      { ko: "세 개의 홍예문 — 가운데 문은 왕만 지나던 길", en: "Three arched gateways — the center one was for the king alone", zh: "三座拱门 — 中间的门只有国王才能通过", ja: "三つのアーチ門 — 中央は王だけが通った道" },
      { ko: "해치 석상 — 옳고 그름을 가린다는 상상의 동물, 서울의 상징", en: "Haechi statues — mythical beasts that judge right from wrong, symbols of Seoul", zh: "獬豸石像 — 能明辨是非的神兽，也是首尔的象征", ja: "ヘチ像 — 善悪を見分ける想像上の動物。ソウルのシンボル" },
      { ko: "월대 — 임금이 백성과 만나던 넓은 기단, 2023년 복원", en: "Woldae — the wide royal terrace where kings met the people, restored in 2023", zh: "月台 — 国王与百姓相见的宽阔台基，2023年复原", ja: "月台 — 王が民と出会った広い基壇。2023年に復元" },
    ],
    tip: {
      ko: "밤 조명이 켜진 광화문과 뒤편 북악산이 함께 보이는 광장 쪽 풍경이 특히 아름다워요.",
      en: "At night, the lit gate with Bugaksan mountain behind it makes a beautiful view from the square.",
      zh: "夜晚灯光下的光化门与后方北岳山同框，从广场望去格外美丽。",
      ja: "夜はライトアップされた光化門と背後の北岳山が広場から美しく見えます。",
    },
  },
  bukchon: {
    story: {
      ko: "경복궁과 창덕궁 사이 언덕에 자리한, 조선 시대 고위 관리와 양반들이 살던 동네예요. 지금의 한옥 대부분은 1920~30년대 도시화 속에 지은 '도시형 한옥'으로, 600년 서울의 골목 모습을 가장 잘 간직한 곳이에요. 지금도 주민이 실제로 사는 마을이에요.",
      en: "This hillside between Gyeongbokgung and Changdeokgung was home to Joseon's high officials and aristocrats. Most of today's hanok are 'urban hanok' built in the 1920s–30s, and the lanes preserve Seoul's old townscape better than anywhere else. People still live here.",
      zh: "位于景福宫与昌德宫之间的山坡上，是朝鲜时代高官和两班贵族的聚居地。如今的韩屋大多是1920–30年代城市化中建造的“城市型韩屋”，最完整地保留了首尔六百年的胡同风貌。至今仍有居民在此生活。",
      ja: "景福宮と昌徳宮の間の丘にある、朝鮮時代の高官や両班が暮らした町。今の韓屋の多くは1920〜30年代の都市化の中で建てられた「都市型韓屋」で、600年のソウルの路地の姿を最もよく残しています。今も住民が暮らす町です。",
    },
    see: [
      { ko: "가회동 31번지 언덕길 — 한옥 지붕이 겹겹이 내려다보이는 대표 풍경", en: "Gahoe-dong 31 lane — the classic view over layered hanok rooftops", zh: "嘉会洞31号坡道 — 俯瞰层层韩屋屋顶的经典风景", ja: "嘉会洞31番地の坂道 — 重なる韓屋の屋根を見下ろす代表的な景色" },
      { ko: "북촌8경 — 동네 곳곳의 사진 포인트 표지", en: "Bukchon's Eight Views — marked photo spots around the village", zh: "北村八景 — 村内各处标示的拍照点", ja: "北村八景 — 町のあちこちにある撮影ポイントの標識" },
      { ko: "공방·전통찻집 — 매듭·자수 같은 전통 공예 체험", en: "Craft studios and tea houses — try knotting, embroidery and other traditional crafts", zh: "工坊与传统茶馆 — 体验绳结、刺绣等传统手工艺", ja: "工房・伝統茶房 — メドゥプ（組紐）や刺繍などの伝統工芸体験" },
    ],
    tip: {
      ko: "핵심 구역(레드존)은 오전 10시~오후 5시에만 관광할 수 있고, 그 밖의 시간엔 과태료가 있어요. 주민을 위해 조용히 걸어 주세요.",
      en: "In the core 'red zone', sightseeing is allowed only 10:00–17:00; outside those hours you can be fined. Please keep your voice down for residents.",
      zh: "核心区域（红区）仅限上午10点至下午5点游览，其余时间进入可能被罚款。请为居民保持安静。",
      ja: "中心区域（レッドゾーン）の観光は午前10時〜午後5時のみで、それ以外の時間は過料の対象です。住民のため静かに歩きましょう。",
    },
  },
  changdeokgung: {
    story: {
      ko: "1405년 태종이 경복궁의 이궁으로 지었지만, 임진왜란 뒤 경복궁이 다시 세워지기 전까지 약 270년 동안 왕들이 가장 오래 머문 궁궐이에요. 산자락 지형을 거스르지 않고 건물을 배치한 아름다움으로 1997년 유네스코 세계유산이 됐어요.",
      en: "Built by King Taejong in 1405 as a secondary palace, Changdeokgung became the kings' main residence for about 270 years after the 1592 invasion, until Gyeongbokgung was rebuilt. Its buildings follow the natural slopes of the hills, which earned it UNESCO World Heritage status in 1997.",
      zh: "1405年太宗作为景福宫的离宫而建，壬辰倭乱后至景福宫重建前约270年间，是国王居住最久的宫殿。建筑顺应山势布局，1997年被列入联合国教科文组织世界遗产。",
      ja: "1405年に太宗が景福宮の離宮として建てましたが、壬辰倭乱後、景福宮が再建されるまで約270年間、王が最も長く暮らした宮殿です。山裾の地形に逆らわない配置の美しさで1997年にユネスコ世界遺産に登録されました。",
    },
    see: [
      { ko: "인정전 — 정전 안에 대한제국 시기의 전등 같은 근대 설비가 남아 있어요", en: "Injeongjeon — the throne hall still has electric lamps from the Korean Empire era", zh: "仁政殿 — 正殿内仍保留着大韩帝国时期的电灯等近代设施", ja: "仁政殿 — 正殿内に大韓帝国期の電灯など近代設備が残ります" },
      { ko: "후원 — 부용지와 주합루가 있는 왕실 정원 (해설 관람, 예약 권장)", en: "Huwon, the Secret Garden — Buyongji pond and Juhamnu pavilion (guided tours; book ahead)", zh: "后苑（秘苑） — 芙蓉池与宙合楼所在的王室园林（导览参观，建议预约）", ja: "後苑（秘苑） — 芙蓉池と宙合楼のある王室庭園（ガイド付き、予約推奨）" },
      { ko: "돈화문 — 1609년 다시 지은, 현존하는 궁궐 정문 가운데 가장 오래된 문", en: "Donhwamun — rebuilt in 1609, the oldest surviving palace main gate in Seoul", zh: "敦化门 — 1609年重建，是现存最古老的宫殿正门", ja: "敦化門 — 1609年再建、現存する宮殿正門で最古" },
    ],
    tip: {
      ko: "월요일 휴궁. 후원은 별도 입장권으로 정해진 시간에 해설과 함께 들어가니 미리 예약하세요. 가을 단풍이 절정이에요.",
      en: "Closed Mondays. The Secret Garden needs a separate ticket for timed guided entry, so reserve early. Autumn foliage is spectacular.",
      zh: "周一闭馆。后苑需另购门票，按场次随导览入场，请提前预约。秋季红叶最美。",
      ja: "月曜休宮。後苑は別チケットで時間指定のガイド付き入場なので早めに予約を。秋の紅葉が見事です。",
    },
  },
  cathedral: {
    story: {
      ko: "1898년 완공된 한국 최초의 벽돌 고딕 양식 성당이자 한국 천주교의 상징이에요. 1970~80년대에는 민주화 운동의 피난처이자 성지 역할을 했어요.",
      en: "Completed in 1898, Korea's first brick Gothic church is the symbol of Korean Catholicism. In the 1970s and '80s it was a sanctuary for the democracy movement.",
      zh: "1898年落成，是韩国第一座砖砌哥特式教堂，也是韩国天主教的象征。1970–80年代曾是民主化运动的避难所和圣地。",
      ja: "1898年完成、韓国初のレンガ造ゴシック様式の聖堂で、韓国カトリックの象徴です。1970〜80年代には民主化運動の避難所・聖地でもありました。",
    },
    see: [
      { ko: "종탑과 붉고 잿빛 벽돌 외관 — 여러 종류의 벽돌로 쌓은 섬세한 장식", en: "Bell tower and brick façade — detailed patterns from many kinds of brick", zh: "钟楼与红灰砖外观 — 用多种砖块砌出的精细装饰", ja: "鐘塔と赤・灰色のレンガ外観 — 多種のレンガで積んだ繊細な装飾" },
      { ko: "스테인드글라스 — 미사가 없을 때 조용히 내부 관람", en: "Stained glass — visit quietly when no Mass is on", zh: "彩色玻璃窗 — 无弥撒时可安静参观内部", ja: "ステンドグラス — ミサのない時間に静かに見学" },
      { ko: "지하 성당 — 순교자 유해를 모신 공간", en: "The crypt — resting place of Korean martyrs' relics", zh: "地下圣堂 — 安放殉道者遗骨的空间", ja: "地下聖堂 — 殉教者の遺骸を安置する空間" },
    ],
    tip: {
      ko: "미사 중에는 사진 촬영을 삼가 주세요. 크리스마스 시즌 장식이 유명해요.",
      en: "Please don't take photos during Mass. The Christmas decorations are famous.",
      zh: "弥撒期间请勿拍照。圣诞季的装饰很有名。",
      ja: "ミサ中の撮影は控えましょう。クリスマスシーズンの装飾が有名です。",
    },
  },
  "peace-gate": {
    story: {
      ko: "1988년 서울 올림픽을 기념해 세운 올림픽공원의 정문이에요. 건축가 김중업이 설계했고, 날개를 펼친 듯한 지붕이 세계 평화와 화합을 상징해요.",
      en: "Built to commemorate the 1988 Seoul Olympics, this is the main gate of Olympic Park. Designed by architect Kim Chung-up, its wing-like roof symbolizes world peace and harmony.",
      zh: "为纪念1988年首尔奥运会而建，是奥林匹克公园的正门。由建筑师金重业设计，展翅般的屋顶象征世界和平与和谐。",
      ja: "1988年ソウル五輪を記念して建てられたオリンピック公園の正門。建築家・金重業の設計で、翼を広げたような屋根が世界平和と調和を象徴します。",
    },
    see: [
      { ko: "지붕 아래 사신도 — 청룡·백호·주작·현무를 그린 천장화", en: "The Four Guardians ceiling — Blue Dragon, White Tiger, Red Phoenix and Black Tortoise", zh: "屋顶下的四神图 — 青龙、白虎、朱雀、玄武的天顶画", ja: "屋根下の四神図 — 青龍・白虎・朱雀・玄武の天井画" },
      { ko: "올림픽공원 산책 — 몽촌토성·나홀로나무로 이어지는 길", en: "Olympic Park walk — trails lead to Mongchon Fortress and the Lone Tree", zh: "奥林匹克公园散步 — 通往梦村土城和“独树”的步道", ja: "オリンピック公園散策 — 夢村土城・ひとりぼっちの木へ続く道" },
    ],
    tip: {
      ko: "해 질 녘 조명이 들어오면 날개 지붕이 더 극적으로 보여요.",
      en: "At dusk, when the lights come on, the winged roof looks even more dramatic.",
      zh: "傍晚亮灯后，展翅屋顶更显壮观。",
      ja: "夕暮れにライトが灯ると、翼の屋根がいっそう劇的に見えます。",
    },
  },
  seochon: {
    story: {
      ko: "경복궁 서쪽 인왕산 아래 동네로, 세종대왕이 태어난 곳으로 알려져 있어요. 조선 시대엔 역관·의관 같은 중인과 예술가들이 살았고, 근대에는 시인 이상·윤동주, 화가 이중섭 등이 머문 문화의 동네예요.",
      en: "West of Gyeongbokgung below Inwangsan, Seochon is known as King Sejong's birthplace. In Joseon times interpreters, physicians and artists lived here, and in the modern era poets Yi Sang and Yun Dong-ju and painter Lee Jung-seop stayed here.",
      zh: "位于景福宫西侧仁王山下，相传是世宗大王的出生地。朝鲜时代住着译官、医官等中人阶层和艺术家，近代诗人李箱、尹东柱和画家李仲燮也曾在此居住。",
      ja: "景福宮の西、仁王山の麓の町で、世宗大王の生誕地として知られます。朝鮮時代は訳官・医官などの中人や芸術家が住み、近代には詩人の李箱・尹東柱、画家の李仲燮らが暮らした文化の町です。",
    },
    see: [
      { ko: "통인시장 — 엽전으로 반찬을 골라 담는 도시락 카페", en: "Tongin Market — buy old-style coins and fill a lunchbox with side dishes", zh: "通仁市场 — 用古铜钱挑选小菜的便当咖啡馆", ja: "通仁市場 — 昔の銅銭でおかずを選ぶお弁当カフェ" },
      { ko: "이상의 집·박노수미술관 — 골목 속 작은 문화 공간", en: "Yi Sang's House and Park No-soo Art Museum — small cultural spaces in the alleys", zh: "李箱之家·朴魯壽美术馆 — 小巷里的文化空间", ja: "李箱の家・朴魯壽美術館 — 路地の小さな文化空間" },
      { ko: "수성동 계곡 — 겸재 정선의 그림 속 풍경이 남은 인왕산 계곡", en: "Suseongdong Valley — the scene painted by Jeong Seon, still recognizable today", zh: "水声洞溪谷 — 谦斋郑敾画中的仁王山溪谷风景", ja: "水声洞渓谷 — 謙斎・鄭敾の絵に描かれた仁王山の渓谷" },
    ],
    tip: {
      ko: "골목이 좁고 주민이 사는 곳이라 걸어서 천천히, 조용히 둘러보세요.",
      en: "The lanes are narrow and residential, so explore slowly and quietly on foot.",
      zh: "巷子狭窄且有居民生活，请步行慢慢、安静地参观。",
      ja: "路地は狭く住宅地なので、歩いてゆっくり静かに巡りましょう。",
    },
    wiki: { ko: "서촌", en: "Seochon", zh: "西村 (首尔)", ja: "西村 (ソウル)" },
  },
  cheongwadae: {
    story: {
      ko: "1948년부터 대한민국 대통령의 집무실·관저였던 곳으로, 푸른 기와를 얹은 본관에서 이름이 왔어요. 2022년 5월 시민에게 개방됐다가, 대통령실이 다시 돌아오면서 2025년 8월부터 내부 관람이 중단됐어요.",
      en: "The office and residence of Korea's presidents from 1948, named for the blue roof tiles of its main hall. It opened to the public in May 2022, but tours were suspended from August 2025 as the presidential office moved back.",
      zh: "自1948年起为韩国总统办公室和官邸，因主楼的蓝色瓦片而得名。2022年5月对公众开放，随着总统办公室迁回，自2025年8月起暂停内部参观。",
      ja: "1948年から韓国大統領の執務室・公邸だった場所で、青い瓦の本館が名前の由来です。2022年5月に一般公開されましたが、大統領室の復帰に伴い2025年8月から内部観覧は中止されています。",
    },
    see: [
      { ko: "청와대 앞길 — 경복궁 북쪽 담장을 따라 걷는 산책길", en: "The road in front — a stroll along Gyeongbokgung's northern wall", zh: "青瓦台前路 — 沿景福宫北墙散步的小路", ja: "青瓦台前の道 — 景福宮の北側の塀に沿った散歩道" },
      { ko: "북악산 풍경 — 청와대 뒤로 펼쳐진 서울의 주산", en: "Bugaksan — Seoul's guardian mountain rising behind the compound", zh: "北岳山风景 — 青瓦台后方首尔的主山", ja: "北岳山の眺め — 青瓦台の背後にそびえるソウルの主山" },
    ],
    tip: {
      ko: "내부 관람 재개 여부와 통제 구역은 방문 전에 공식 공지를 확인하세요.",
      en: "Check official notices before visiting for any reopening and restricted areas.",
      zh: "参观前请查看官方公告，了解是否恢复开放及管制区域。",
      ja: "訪問前に公式のお知らせで再開の有無と規制区域を確認してください。",
    },
  },
  "gwanghwamun-square": {
    story: {
      ko: "조선 시대 관청이 늘어섰던 육조거리 자리에 만든 광장으로, 2009년 문을 열고 2022년 넓게 새로 단장했어요. 나라의 큰 행사와 시민 모임이 열리는 서울의 중심 무대예요.",
      en: "Laid out on Yukjo-geori, the avenue once lined with Joseon government ministries, the square opened in 2009 and was enlarged in 2022. It is Seoul's central stage for national events and public gatherings.",
      zh: "建在朝鲜时代官署林立的六曹大街旧址上，2009年开放，2022年扩建翻新。是举办国家大型活动和市民集会的首尔中心舞台。",
      ja: "朝鮮時代に官庁が並んだ六曹通りの跡地に造られた広場で、2009年に開場、2022年に広く生まれ変わりました。国家行事や市民の集まりが開かれるソウルの中心舞台です。",
    },
    see: [
      { ko: "세종대왕 동상 — 한글을 만든 임금, 동상 아래 '세종이야기' 전시관", en: "King Sejong statue — the king who created Hangeul; the 'Story of King Sejong' exhibit is underneath", zh: "世宗大王铜像 — 创制韩文的国王，铜像下方有“世宗故事”展馆", ja: "世宗大王像 — ハングルを作った王。像の下に「世宗物語」展示館" },
      { ko: "이순신 장군 동상 — 임진왜란의 영웅, 앞쪽 바닥분수", en: "Admiral Yi Sun-sin statue — hero of the 1592 war, with fountains in front", zh: "李舜臣将军铜像 — 壬辰倭乱的英雄，前方有地面喷泉", ja: "李舜臣将軍像 — 壬辰倭乱の英雄。前に床噴水" },
      { ko: "육조거리 유적 — 발굴된 조선 관청 터를 유리 바닥으로 볼 수 있어요", en: "Yukjo-geori remains — excavated ministry sites visible under glass", zh: "六曹大街遗址 — 可透过玻璃地面看到出土的朝鲜官署遗址", ja: "六曹通りの遺構 — 発掘された官庁跡をガラス床越しに見られます" },
    ],
    tip: {
      ko: "여름엔 바닥분수에서 물놀이를 하고, 겨울엔 빛 축제가 열려요.",
      en: "Kids splash in the fountains in summer, and light festivals run in winter.",
      zh: "夏天可在地面喷泉戏水，冬天有灯光节。",
      ja: "夏は床噴水で水遊び、冬は光の祭りが開かれます。",
    },
  },
  jongmyo: {
    story: {
      ko: "조선 왕과 왕비의 신주를 모시고 제사를 지낸 왕실 사당으로 1395년에 세워졌어요. 정전은 길이 약 101m로 단일 목조건물로는 세계에서도 손꼽히게 길어요. 1995년 유네스코 세계유산이 됐고, 종묘제례와 제례악은 인류무형문화유산이에요.",
      en: "Built in 1395, Jongmyo is the royal shrine where the spirit tablets of Joseon kings and queens were enshrined and honored. Its main hall, about 101 m long, is among the longest single wooden buildings in the world. It became a UNESCO World Heritage Site in 1995, and its ancestral rites and ritual music are Intangible Cultural Heritage.",
      zh: "建于1395年，是供奉朝鲜国王和王后神位并举行祭祀的王室宗庙。正殿长约101米，是世界上屈指可数的单体木结构长建筑。1995年列入世界遗产，宗庙祭礼及祭礼乐是人类非物质文化遗产。",
      ja: "1395年に建てられた、朝鮮の王と王妃の位牌を祀った王室の霊廟。正殿は長さ約101mで、単一の木造建築としては世界有数の長さです。1995年にユネスコ世界遺産に登録、宗廟祭礼と祭礼楽は無形文化遺産です。",
    },
    see: [
      { ko: "정전 — 19칸 신실이 끝없이 이어지는 듯한 장엄한 수평선", en: "Jeongjeon — 19 spirit chambers forming an endless, solemn horizontal line", zh: "正殿 — 19间神室连绵不绝，庄严的水平线条", ja: "正殿 — 19の神室が果てしなく続くような荘厳な水平線" },
      { ko: "영녕전 — 정전에서 옮겨 모신 신주를 위한 별묘", en: "Yeongnyeongjeon — the hall for tablets moved from the main shrine", zh: "永宁殿 — 供奉从正殿移来神位的别庙", ja: "永寧殿 — 正殿から移した位牌を祀る別廟" },
      { ko: "신로 — 가운데 높은 길은 혼령이 다니는 길이라 밟지 않아요", en: "Sinro — the raised center path is for the spirits, so walk beside it", zh: "神路 — 中间较高的路是神灵走的，请勿踩踏", ja: "神路 — 中央の高い道は霊の通り道なので踏まないように" },
    ],
    tip: {
      ko: "평일엔 해설사와 함께하는 시간제 관람(영어·일본어·중국어 회차 있음), 주말·공휴일엔 자유 관람이에요. 화요일 휴무. 매년 5월 첫째 일요일 종묘대제가 열려요.",
      en: "Weekdays are timed guided tours (with English, Japanese and Chinese sessions); weekends and holidays are free viewing. Closed Tuesdays. The grand royal rite is held on the first Sunday of May.",
      zh: "平日为限时导览参观（有英语、日语、汉语场次），周末及公休日可自由参观。周二闭馆。每年5月第一个周日举行宗庙大祭。",
      ja: "平日は解説員同行の時間制観覧（英語・日本語・中国語の回あり）、土日祝は自由観覧。火曜休み。毎年5月第1日曜に宗廟大祭が行われます。",
    },
  },
  changgyeonggung: {
    story: {
      ko: "1484년 성종이 세 대비를 모시려고 지은 궁궐이에요. 일제강점기에 동물원과 식물원이 들어서 '창경원'이라는 유원지로 격하됐다가, 1983년 동물원을 옮기고 궁궐로 되돌렸어요.",
      en: "King Seongjong built this palace in 1484 for three queen dowagers. Under Japanese rule it was turned into an amusement park called Changgyeongwon with a zoo and botanical garden; the zoo was moved out in 1983 and it was restored as a palace.",
      zh: "1484年成宗为奉养三位大妃而建。日本殖民时期被改建为设有动物园和植物园的游乐场“昌庆苑”，1983年迁出动物园后恢复为宫殿。",
      ja: "1484年、成宗が三人の大妃のために建てた宮殿。日本統治期に動物園・植物園が造られ「昌慶苑」という遊園地に格下げされましたが、1983年に動物園を移して宮殿に戻されました。",
    },
    see: [
      { ko: "명정전 — 1616년 다시 지은, 현존 궁궐 정전 가운데 가장 오래된 건물", en: "Myeongjeongjeon — rebuilt in 1616, the oldest surviving palace throne hall", zh: "明政殿 — 1616年重建，是现存最古老的宫殿正殿", ja: "明政殿 — 1616年再建、現存する宮殿の正殿で最古" },
      { ko: "대온실 — 1909년 지은 한국 최초의 서양식 온실", en: "The Grand Greenhouse — Korea's first Western-style glasshouse, built in 1909", zh: "大温室 — 1909年建造的韩国第一座西式温室", ja: "大温室 — 1909年に建てられた韓国初の西洋式温室" },
      { ko: "춘당지 — 단풍과 원앙이 아름다운 연못", en: "Chundangji — a pond lovely with autumn leaves and mandarin ducks", zh: "春塘池 — 红叶与鸳鸯相映成趣的池塘", ja: "春塘池 — 紅葉とオシドリが美しい池" },
    ],
    tip: {
      ko: "월요일 휴궁. 창덕궁과 담장으로 이어져 함께 둘러보기 좋아요.",
      en: "Closed Mondays. It adjoins Changdeokgung, so the two make a good pair.",
      zh: "周一闭馆。与昌德宫相邻，适合一起参观。",
      ja: "月曜休宮。昌徳宮と隣り合っているので一緒に回るのがおすすめ。",
    },
  },
  jogyesa: {
    story: {
      ko: "대한불교조계종의 총본산으로, 서울 도심 한복판의 대표 사찰이에요. 1910년 각황사로 시작해 1938년 지금 자리에 대웅전을 세웠어요. 부처님오신날 즈음 열리는 연등회는 유네스코 인류무형문화유산이에요.",
      en: "Head temple of the Jogye Order, Korea's largest Buddhist order, right in downtown Seoul. It began as Gakhwangsa in 1910 and its main hall was built here in 1938. The Lotus Lantern Festival held around Buddha's Birthday is UNESCO Intangible Cultural Heritage.",
      zh: "大韩佛教曹溪宗总本山，是首尔市中心的代表寺院。1910年以觉皇寺起步，1938年在现址建起大雄殿。佛诞日前后举行的燃灯会是联合国教科文组织人类非物质文化遗产。",
      ja: "大韓仏教曹渓宗の総本山で、ソウル都心の代表的な寺院。1910年に覚皇寺として始まり、1938年に現在地に大雄殿を建てました。釈迦誕生日の頃の燃灯会はユネスコ無形文化遺産です。",
    },
    see: [
      { ko: "대웅전 — 도심에서 보기 드문 큰 규모의 목조 법당", en: "Daeungjeon — a rare large wooden worship hall in the city center", zh: "大雄殿 — 市中心少见的大型木结构佛殿", ja: "大雄殿 — 都心では珍しい大規模な木造の本堂" },
      { ko: "회화나무 — 수령 약 500년의 노거수", en: "The pagoda tree — about 500 years old", zh: "槐树 — 树龄约500年的古树", ja: "エンジュの木 — 樹齢約500年の古木" },
      { ko: "연등·국화 장식 — 봄엔 오색 연등, 가을엔 국화 축제", en: "Lanterns and chrysanthemums — colorful lanterns in spring, a chrysanthemum festival in autumn", zh: "燃灯与菊花 — 春有五彩莲灯，秋有菊花节", ja: "提灯と菊 — 春は五色の提灯、秋は菊祭り" },
    ],
    tip: {
      ko: "법당 안에서는 조용히, 정면 가운데 문은 피해서 드나들어요. 맞은편 템플스테이 안내 공간에서 사찰 체험을 알아볼 수 있어요.",
      en: "Be quiet inside the halls and use the side doors, not the central one. You can ask about temple stays at the information center across the street.",
      zh: "殿内请保持安静，出入请避开正中的门。对面的寺院寄宿（Temple Stay）咨询处可了解体验项目。",
      ja: "堂内では静かに、正面中央の扉は避けて出入りします。向かいのテンプルステイ案内所で寺院体験を調べられます。",
    },
  },
  yundongju: {
    story: {
      ko: "시인 윤동주(1917–1945)를 기리는 문학관이에요. 연희전문학교 시절 근처 누상동에 하숙하며 인왕산에 올라 시를 다듬었어요. 버려진 수도가압장과 물탱크를 고쳐 2012년 문을 열었어요.",
      en: "A literary museum honoring poet Yun Dong-ju (1917–1945), who boarded nearby while studying at Yonhi College and climbed Inwangsan to work on his poems. It opened in 2012 in a converted water-pumping station and tank.",
      zh: "纪念诗人尹东柱（1917–1945）的文学馆。他在延禧专门学校就读时寄宿于附近的楼上洞，常登仁王山推敲诗句。由废弃的加压泵站和水箱改建，2012年开馆。",
      ja: "詩人・尹東柱（1917〜1945）を記念する文学館。延禧専門学校時代に近くの楼上洞に下宿し、仁王山に登って詩を練りました。使われなくなった加圧ポンプ場と貯水タンクを改装し2012年に開館。",
    },
    see: [
      { ko: "제1전시실 — 육필 원고 복제본과 고향 용정의 우물", en: "Gallery 1 — facsimiles of his manuscripts and the well from his hometown", zh: "第一展厅 — 手稿复制品与故乡龙井的水井", ja: "第1展示室 — 直筆原稿の複製と故郷・龍井の井戸" },
      { ko: "열린 우물·닫힌 우물 — 물탱크를 개조한 전시실과 짧은 영상", en: "The Open and Closed Wells — former water tanks turned into galleries with a short film", zh: "敞开的井·封闭的井 — 由水箱改造的展厅与短片", ja: "開かれた井戸・閉ざされた井戸 — 貯水タンクを改装した展示室と短い映像" },
      { ko: "시인의 언덕 — '서시' 시비와 서울 도심 전망", en: "Poet's Hill — a stone engraved with his 'Prologue' and a view over Seoul", zh: "诗人之丘 — 刻有《序诗》的诗碑与首尔市景", ja: "詩人の丘 — 「序詩」の詩碑とソウル都心の眺め" },
    ],
    tip: {
      ko: "월요일 휴관. 해 질 녘 시인의 언덕에서 서울 야경을 보세요.",
      en: "Closed Mondays. Catch the city lights from Poet's Hill at sunset.",
      zh: "周一闭馆。傍晚可在诗人之丘欣赏首尔夜景。",
      ja: "月曜休館。夕暮れに詩人の丘からソウルの夜景を。",
    },
    wiki: { ko: "윤동주문학관", en: "Yun Dong-ju", zh: "尹东柱", ja: "尹東柱" },
  },
  deoksugung: {
    story: {
      ko: "임진왜란 뒤 선조가 머물며 궁궐이 됐고, 1897년 고종이 대한제국을 선포한 뒤 황궁으로 삼았어요. 전통 목조 전각과 서양식 석조 건물이 함께 있는 독특한 궁궐이에요. 1907년 고종이 물러난 뒤 '덕수궁'이라는 이름이 붙었어요.",
      en: "It became a palace when King Seonjo stayed here after the 1592 invasion, and in 1897 Emperor Gojong made it the imperial palace of the Korean Empire. Traditional wooden halls stand beside Western stone buildings. It was renamed Deoksugung after Gojong abdicated in 1907.",
      zh: "壬辰倭乱后宣祖在此居住而成为宫殿，1897年高宗宣布成立大韩帝国后将其作为皇宫。传统木结构殿阁与西式石造建筑并存，独具特色。1907年高宗退位后改名为德寿宫。",
      ja: "壬辰倭乱の後に宣祖が滞在して宮殿となり、1897年に高宗が大韓帝国を宣布してから皇宮としました。伝統的な木造殿閣と西洋式の石造建築が並ぶ独特の宮殿。1907年の高宗退位後「徳寿宮」と名付けられました。",
    },
    see: [
      { ko: "석조전 — 1910년 완공된 서양식 궁전, 지금은 대한제국역사관(예약 해설)", en: "Seokjojeon — a Western-style palace completed in 1910, now the Korean Empire History Museum (booked tours)", zh: "石造殿 — 1910年落成的西式宫殿，现为大韩帝国历史馆（预约导览）", ja: "石造殿 — 1910年完成の西洋式宮殿。現在は大韓帝国歴史館（予約制解説）" },
      { ko: "중화전 — 대한제국 황제의 정전", en: "Junghwajeon — the Korean Empire's throne hall", zh: "中和殿 — 大韩帝国皇帝的正殿", ja: "中和殿 — 大韓帝国皇帝の正殿" },
      { ko: "정관헌 — 고종이 커피를 즐겼다고 전하는 서양식 정자", en: "Jeonggwanheon — a Western-style pavilion where Gojong is said to have enjoyed coffee", zh: "静观轩 — 相传高宗在此品尝咖啡的西式亭阁", ja: "静観軒 — 高宗がコーヒーを楽しんだと伝わる洋風の東屋" },
    ],
    tip: {
      ko: "월요일 휴궁. 저녁 늦게까지 열어 야경 산책이 좋고, 대한문 앞 수문장 교대식도 볼 수 있어요. 돌담길을 따라 정동의 근대 건축도 함께 걸어 보세요.",
      en: "Closed Mondays. Open into the evening, so it's great for a night walk; there's also a guard ceremony at Daehanmun. Continue along the stone-wall road to see Jeong-dong's modern architecture.",
      zh: "周一闭馆。开放到晚上，适合夜间散步，大汉门前还有守门将换岗仪式。可沿石墙路漫步，欣赏贞洞的近代建筑。",
      ja: "月曜休宮。夜遅くまで開いているので夜景散歩に最適。大漢門前の守門将交代式も見られます。石垣道に沿って貞洞の近代建築も歩いてみましょう。",
    },
    wiki: { ko: "덕수궁", en: "Deoksugung", zh: "德寿宫", ja: "徳寿宮" },
  },
  sungnyemun: {
    story: {
      ko: "1398년 완공된 한양도성의 남쪽 대문으로, 흔히 남대문이라 불러요. 서울에 남은 가장 오래된 목조 건축물 가운데 하나였지만 2008년 화재로 크게 탔고, 전통 방식으로 복구해 2013년 다시 문을 열었어요.",
      en: "Completed in 1398, the south gate of the Seoul city wall is popularly called Namdaemun. One of Seoul's oldest wooden structures, it was badly burned in a 2008 fire and reopened in 2013 after restoration using traditional methods.",
      zh: "1398年建成的汉阳都城南大门，俗称南大门。曾是首尔现存最古老的木结构建筑之一，2008年遭火灾严重损毁，以传统工法修复后于2013年重新开放。",
      ja: "1398年完成の漢陽都城の南の大門で、南大門とも呼ばれます。ソウル最古級の木造建築でしたが2008年の火災で大きく焼け、伝統工法で復旧して2013年に再公開されました。",
    },
    see: [
      { ko: "세로 현판 — 관악산의 화기를 막으려 세로로 달았다는 이야기", en: "The vertical signboard — said to be hung vertically to ward off fire energy from Gwanaksan", zh: "竖写匾额 — 相传为抵挡冠岳山的火气而竖挂", ja: "縦書きの扁額 — 冠岳山の火気を防ぐため縦に掛けたという話" },
      { ko: "홍예 천장의 용 그림", en: "The dragon painted on the arch ceiling", zh: "拱门顶上的龙画", ja: "アーチ天井の龍の絵" },
      { ko: "좌우로 복원된 성벽", en: "Restored sections of the city wall on both sides", zh: "两侧复原的城墙", ja: "左右に復元された城壁" },
    ],
    tip: {
      ko: "남대문시장과 바로 붙어 있어 함께 둘러보기 좋아요.",
      en: "Namdaemun Market is right next door.",
      zh: "紧邻南大门市场，适合一起逛。",
      ja: "南大門市場がすぐ隣なので一緒に回れます。",
    },
  },
  namsangol: {
    story: {
      ko: "서울 곳곳에 있던 조선 후기 한옥 다섯 채를 옮겨 와 복원한 전통 마을로 1998년 문을 열었어요. 양반부터 평민까지 집마다 다른 구조와 살림살이를 볼 수 있어요.",
      en: "Opened in 1998, this village brings together five late-Joseon hanok relocated from around Seoul and restored. Each house shows a different way of life, from aristocrats to commoners.",
      zh: "1998年开放，将首尔各地五栋朝鲜后期韩屋迁来复原而成的传统村落。可看到从两班到平民各不相同的房屋结构与生活用品。",
      ja: "ソウル各地にあった朝鮮後期の韓屋5棟を移築・復元した伝統村で、1998年開館。両班から庶民まで家ごとに異なる造りと暮らしぶりが見られます。",
    },
    see: [
      { ko: "다섯 채의 한옥 — 집마다 다른 생활 모습과 가구", en: "Five hanok — each with its own furnishings and lifestyle", zh: "五栋韩屋 — 每栋都有不同的生活样貌与家具", ja: "5棟の韓屋 — 家ごとに異なる暮らしと家具" },
      { ko: "서울천년타임캡슐 — 1994년 서울 정도 600년에 묻어 400년 뒤 열 예정", en: "Seoul Millennium Time Capsule — buried in 1994 for Seoul's 600th anniversary, to be opened 400 years later", zh: "首尔千年时间胶囊 — 1994年首尔定都600年时埋下，计划400年后开启", ja: "ソウル千年タイムカプセル — 1994年の遷都600年に埋め、400年後に開封予定" },
      { ko: "전통 정원과 연못 — 남산을 배경으로 한 정자", en: "Traditional garden and pond — a pavilion with Namsan behind", zh: "传统庭园与池塘 — 以南山为背景的亭子", ja: "伝統庭園と池 — 南山を背にした東屋" },
    ],
    tip: {
      ko: "명절엔 전통놀이·체험 행사가 많아요. 월요일 휴관.",
      en: "Lots of traditional games and activities on holidays. Closed Mondays.",
      zh: "节日期间有很多传统游戏和体验活动。周一闭馆。",
      ja: "名節（旧正月・秋夕）には伝統遊びや体験イベントが盛りだくさん。月曜休館。",
    },
  },
  mongchon: {
    story: {
      ko: "백제가 한강 유역에 도읍했던 한성 시기의 흙성이에요. 자연 구릉을 이용해 쌓았고, 풍납토성과 함께 백제 왕성의 핵심이었다고 봐요. 지금은 올림픽공원 안 산책길이 됐어요.",
      en: "An earthen fortress from the Hanseong period, when the Baekje kingdom had its capital along the Han River. Built on natural hills, it is thought to have formed Baekje's royal city together with Pungnap Fortress. Today it's a walking trail inside Olympic Park.",
      zh: "百济定都汉江流域的汉城时期修筑的土城，利用自然丘陵堆筑而成，与风纳土城一起被视为百济王城的核心。如今是奥林匹克公园内的散步道。",
      ja: "百済が漢江流域に都を置いた漢城期の土城。自然の丘陵を利用して築かれ、風納土城とともに百済王城の中核だったと考えられています。今はオリンピック公園内の散策路です。",
    },
    see: [
      { ko: "토성 산책로 — 완만한 성벽 둔덕을 따라 걷는 길", en: "Fortress trail — a walk along the gentle earthen ramparts", zh: "土城步道 — 沿平缓的城墙土丘漫步", ja: "土城散策路 — なだらかな城壁の土手に沿った道" },
      { ko: "나홀로나무 — 언덕 위 한 그루 나무, 사진 명소", en: "The Lone Tree — a single tree on a grassy hill, a favorite photo spot", zh: "“独树” — 山丘上孤零零的一棵树，拍照胜地", ja: "ひとりぼっちの木 — 丘の上の一本の木。撮影スポット" },
      { ko: "한성백제박물관 — 백제 한성기 유물 전시 (공원 남쪽)", en: "Hanseong Baekje Museum — Baekje relics, at the south edge of the park", zh: "汉城百济博物馆 — 展出百济汉城时期文物（公园南侧）", ja: "漢城百済博物館 — 百済漢城期の遺物を展示（公園南側）" },
    ],
    tip: {
      ko: "해 질 무렵 성벽 위 노을이 아름다워요.",
      en: "Sunsets from the ramparts are beautiful.",
      zh: "傍晚在城墙上看晚霞很美。",
      ja: "夕暮れ時、城壁の上から見る夕焼けが美しい。",
    },
  },
  ddp: {
    story: {
      ko: "건축가 자하 하디드가 설계해 2014년 문을 연 디자인·문화 공간이에요. 옛 동대문운동장 자리에 지었고, 공사 중 발굴된 한양도성 성곽과 이간수문을 공원 안에 보존했어요.",
      en: "Designed by Zaha Hadid and opened in 2014, DDP is a design and culture hub on the site of the old Dongdaemun Stadium. Sections of the Seoul city wall and the Igansumun water gate, uncovered during construction, are preserved in the park.",
      zh: "由扎哈·哈迪德设计、2014年开放的设计文化空间，建于原东大门运动场旧址。施工中出土的汉阳都城城墙和二间水门被保存在公园内。",
      ja: "ザハ・ハディド設計で2014年に開館したデザイン・文化空間。旧東大門運動場の跡地に建ち、工事中に発掘された漢陽都城の城壁と二間水門が公園内に保存されています。",
    },
    see: [
      { ko: "곡선의 외관 — 4만 5천여 장의 알루미늄 패널", en: "The curving exterior — over 45,000 aluminum panels", zh: "曲线外观 — 由4万5千多块铝板组成", ja: "曲線の外観 — 4万5千枚以上のアルミパネル" },
      { ko: "동대문역사문화공원 — 성곽과 이간수문 유적", en: "Dongdaemun History & Culture Park — city wall and water-gate remains", zh: "东大门历史文化公园 — 城墙与二间水门遗址", ja: "東大門歴史文化公園 — 城壁と二間水門の遺構" },
      { ko: "미디어파사드 — 시즌마다 외벽에 펼쳐지는 빛 축제", en: "Media façade — seasonal light shows projected on the walls", zh: "媒体立面 — 不同季节在外墙上演的灯光秀", ja: "メディアファサード — シーズンごとに外壁で繰り広げられる光の祭り" },
    ],
    tip: {
      ko: "옆 동대문 패션타운 쇼핑몰은 밤늦게까지 열어 야간 코스로 좋아요.",
      en: "The Dongdaemun fashion malls next door stay open late, making it a good evening stop.",
      zh: "旁边的东大门时装商城营业到深夜，适合夜间行程。",
      ja: "隣の東大門ファッションタウンは夜遅くまで営業していて夜のコースにぴったり。",
    },
    wiki: { ko: "동대문디자인플라자", en: "Dongdaemun Design Plaza", zh: "东大门设计广场", ja: "東大門デザインプラザ" },
  },
  heunginjimun: {
    story: {
      ko: "한양도성의 동쪽 대문으로 1398년에 처음 지었고, 지금 건물은 1869년 고종 때 다시 지은 거예요. 도성 대문 가운데 유일하게 반달 모양 옹성을 둘러 적을 막도록 했어요.",
      en: "The east gate of the Seoul city wall, first built in 1398; the current structure dates from 1869 under King Gojong. It is the only city gate surrounded by a half-moon outer wall (ongseong) for defense.",
      zh: "汉阳都城的东大门，始建于1398年，现存建筑为1869年高宗时期重建。是都城城门中唯一围有半月形瓮城以御敌的城门。",
      ja: "漢陽都城の東の大門で1398年創建、現在の建物は1869年の高宗の時に再建されたものです。都城の門で唯一、半月形の甕城を巡らせて敵を防ぎました。",
    },
    see: [
      { ko: "옹성 — 성문을 감싼 반원형 성벽", en: "Ongseong — the semicircular wall wrapped around the gate", zh: "瓮城 — 环绕城门的半圆形城墙", ja: "甕城 — 門を囲む半円形の城壁" },
      { ko: "낙산 성곽길 — 문 옆에서 이어지는 성곽 산책로", en: "Naksan wall trail — a walk along the city wall starting beside the gate", zh: "骆山城郭路 — 从城门旁延伸的城墙步道", ja: "駱山城郭道 — 門の横から続く城壁の散策路" },
      { ko: "한양도성박물관 — 도성의 역사를 소개 (문 바로 옆)", en: "Seoul City Wall Museum — the wall's history, right next to the gate", zh: "汉阳都城博物馆 — 介绍都城历史（城门旁）", ja: "漢陽都城博物館 — 都城の歴史を紹介（門のすぐ横）" },
    ],
    tip: {
      ko: "낙산공원 쪽 성곽길을 따라 올라가면 성곽과 도심 야경이 멋져요.",
      en: "Climb the wall trail toward Naksan Park for great night views of the wall and the city.",
      zh: "沿城墙步道登上骆山公园，可欣赏城墙与市中心的夜景。",
      ja: "駱山公園方面へ城郭道を登ると、城壁と都心の夜景が見事です。",
    },
  },
  "dongmyo-market": {
    story: {
      ko: "1980년대 말 중고품 만물상들이 동관왕묘 주변에 모이며 생긴 시장이에요. 청계천 복원 공사로 자리를 옮겨야 했던 황학동 벼룩시장 상인들이 들어오며 더 커졌어요. 시장은 T자 모양으로 '구제 옷 거리'와 '골동품 거리'로 나뉘고, 무릎 높이까지 쌓인 옷 더미에서 1,000원짜리 옷을 고르는 풍경이 이곳의 상징이에요. 레트로·빈티지 열풍으로 연예인과 젊은 층, 외국인 여행자도 많이 찾는 '구제의 성지'가 됐어요.",
      en: "The market grew in the late 1980s as secondhand dealers gathered around Dongmyo Shrine, and expanded when Hwanghak-dong flea-market vendors moved in after the Cheonggyecheon restoration. Its T-shaped layout splits into a vintage-clothing street and an antiques street; the classic scene is people digging through knee-high piles of clothes at about ₩1,000 each. The retro boom has made it a vintage mecca for celebrities, young locals and travelers.",
      zh: "1980年代末，二手杂货商聚集在东关王庙周边而形成这座市场；清溪川复原工程后，黄鹤洞跳蚤市场的商贩迁入，规模更大。市场呈T字形，分为“古着街”和“古董街”，在齐膝高的衣堆里挑一千韩元的衣服是这里的标志性风景。复古热潮让这里成为明星、年轻人和游客都爱的“古着圣地”。",
      ja: "1980年代末、中古品を扱う商人が東関王廟の周りに集まって生まれた市場です。清渓川の復元工事で移転を余儀なくされた黄鶴洞フリマの商人が加わり、さらに大きくなりました。T字形の市場は「古着通り」と「骨董通り」に分かれ、膝まで積まれた服の山から1,000ウォンの服を選ぶ光景が名物。レトロブームで芸能人や若者、外国人旅行者も訪れる「古着の聖地」に。",
    },
    see: [
      { ko: "구제 옷 더미 — 대부분 1,000원 안팎, 가죽·모피는 1만 원대부터", en: "Clothing piles — mostly around ₩1,000; leather and fur from about ₩10,000", zh: "古着堆 — 大多一千韩元左右，皮衣、皮草一万韩元起", ja: "古着の山 — ほとんどが1,000ウォン前後、革・毛皮は1万ウォン台から" },
      { ko: "골동품 거리 — 옛 카메라·LP·시계·영화 포스터·그릇", en: "Antiques street — old cameras, LPs, watches, movie posters and tableware", zh: "古董街 — 老相机、黑胶唱片、手表、电影海报、器皿", ja: "骨董通り — 古いカメラ、LP、時計、映画ポスター、器" },
      { ko: "동관왕묘 돌담길 — 담장을 따라 노점이 청계천 쪽까지 이어져요", en: "Shrine walls — stalls line the stone walls all the way toward Cheonggyecheon", zh: "东关王庙石墙 — 摊位沿墙一直延伸到清溪川", ja: "東関王廟の石塀 — 塀沿いに露店が清渓川の方まで続きます" },
      { ko: "서울풍물시장 — 골목으로 이어지는 실내 벼룩시장(화요일 휴무)", en: "Seoul Folk Flea Market — the indoor flea market a few alleys away (closed Tuesdays)", zh: "首尔风物市场 — 穿过小巷即到的室内跳蚤市场（周二休息）", ja: "ソウル風物市場 — 路地でつながる屋内フリマ（火曜休み）" },
    ],
    tip: {
      ko: "지하철 1·6호선 동묘앞역 3번 출구로 나오면 바로예요. 평일엔 일부만, 주말엔 종일 장이 서서 주말 오후가 가장 북적여요(점포마다 시간이 달라요). 현금을 챙기고 가볍게 흥정해 보세요. 주차는 어려우니 대중교통을 추천해요.",
      en: "Take Dongmyo Station (Lines 1 & 6), Exit 3 — the market starts right there. Weekdays are partial; weekends run all day, with weekend afternoons the busiest (hours vary by stall). Bring cash and feel free to haggle a little. Parking is hard, so take the subway.",
      zh: "地铁1、6号线东庙站3号出口一出来就是。平日只有部分摊位营业，周末全天开市，周末下午最热闹（各摊时间不同）。记得带现金，可以适度讲价。停车困难，建议搭地铁。",
      ja: "地下鉄1・6号線トンミョアプ駅3番出口を出てすぐ。平日は一部のみ、週末は終日開いていて週末の午後がいちばん賑わいます（店ごとに時間は異なります）。現金を用意して、軽く値段交渉も。駐車は難しいので地下鉄がおすすめ。",
    },
    wiki: { ko: "동묘 벼룩시장", en: "Dongmyo Flea Market", zh: "东庙跳蚤市场", ja: "東廟" },
  },
  "dongmyo-shrine": {
    story: {
      ko: "임진왜란 때 조선을 도운 명나라가 관우를 모신 사당을 짓자고 요청해, 1601년 동대문 밖에 세운 사당이에요. 명나라 신종 황제가 친필 현판과 비용까지 보냈다고 해요. 서울 동쪽의 관왕묘라는 뜻의 '동관왕묘'를 줄여 '동묘'라 불렀고, 이것이 동네와 시장 이름이 됐어요. 1963년 보물로 지정됐어요.",
      en: "After the 1592–98 Japanese invasions, Ming China — which had helped Joseon — asked for a shrine to the general Guan Yu, and this one was built outside the East Gate in 1601; the Ming Wanli Emperor is said to have sent a hand-written name board and funds. 'Dongmyo' is short for Donggwanwangmyo, the Guan Yu shrine in the east, which gave the neighborhood and market their name. It was designated a Treasure in 1963.",
      zh: "壬辰倭乱后，曾援助朝鲜的明朝请求修建供奉关羽的祠庙，于是1601年在东大门外建成此庙；据说明神宗皇帝还送来了亲笔匾额和经费。“东庙”是“东关王庙”（首尔东边的关王庙）的简称，后来也成了这一带和市场的名字。1963年被指定为宝物。",
      ja: "壬辰倭乱で朝鮮を助けた明が関羽を祀る祠の建立を求め、1601年に東大門の外に建てられました。明の神宗皇帝が直筆の扁額と費用まで送ったと伝わります。ソウルの東にある関王廟「東関王廟」を略して「東廟」と呼び、これが町と市場の名前になりました。1963年に宝物に指定。",
    },
    see: [
      { ko: "정전 — 관우상을 모신 중심 건물, 중국풍 지붕과 벽돌 벽", en: "Main hall — houses the statue of Guan Yu, with Chinese-style roof and brick walls", zh: "正殿 — 供奉关羽像的主建筑，中式屋顶与砖墙", ja: "正殿 — 関羽像を祀る中心の建物。中国風の屋根とれんがの壁" },
      { ko: "돌담 — 담장 밖으로 벼룩시장 노점이 이어지는 독특한 풍경", en: "Stone walls — with flea-market stalls lined up just outside", zh: "石墙 — 墙外就是跳蚤市场摊位的独特风景", ja: "石塀 — 塀の外に露店が並ぶ独特の風景" },
    ],
    tip: {
      ko: "시장 구경 사이에 잠깐 들르기 좋은 조용한 쉼터예요. 관람 시간은 바뀔 수 있어 방문 전에 확인하세요.",
      en: "A quiet break between market stalls. Opening hours can change, so check before you go.",
      zh: "逛市场间隙进去歇歇脚的安静去处。开放时间可能变动，请出发前确认。",
      ja: "市場散策の合間に立ち寄れる静かな場所。公開時間は変わることがあるので事前に確認を。",
    },
    wiki: { ko: "동관왕묘", en: "Dongmyo Shrine", zh: "东关王庙", ja: "東関王廟" },
  },
  "pungmul-market": {
    story: {
      ko: "청계천 복원으로 자리를 잃은 황학동 벼룩시장 상인들이 동대문운동장을 거쳐 신설동에 자리 잡으며 2008년 4월 문을 연 실내 시장이에요. 품목별로 색깔 구역이 나뉘어 골동품·옛 생활용품·구제 옷·전자제품을 찾기 쉬워요. 2015년 서울미래유산으로 선정됐어요.",
      en: "Opened in April 2008 when Hwanghak-dong flea-market vendors, displaced by the Cheonggyecheon restoration, settled here in Sinseol-dong via the old Dongdaemun Stadium. Color-coded zones make it easy to find antiques, old household goods, vintage clothing and electronics. Named a Seoul Future Heritage in 2015.",
      zh: "清溪川复原后失去摊位的黄鹤洞跳蚤市场商贩，经东大门运动场辗转落脚新设洞，于2008年4月开业的室内市场。按品类用颜色分区，古董、旧生活用品、二手衣、电子产品一目了然。2015年入选首尔未来遗产。",
      ja: "清渓川の復元で場所を失った黄鶴洞フリマの商人が、東大門運動場を経て新設洞に移り、2008年4月に開いた屋内市場。品目ごとに色分けされたエリアで、骨董、昔の生活用品、古着、電化製品が探しやすい。2015年にソウル未来遺産に選定。",
    },
    see: [
      { ko: "무지개 7색 구역 — 빨강 식당가, 주황 구제 옷, 노랑 생활잡화, 초록 골동품, 보라 취미용품", en: "Seven rainbow zones — red food court, orange vintage clothes, yellow household goods, green antiques, purple hobby goods", zh: "彩虹七色分区 — 红色美食区、橙色古着、黄色生活杂货、绿色古董、紫色兴趣用品", ja: "虹色の7エリア — 赤は食堂街、オレンジは古着、黄は生活雑貨、緑は骨董、紫は趣味用品" },
      { ko: "청춘1번가 — 옛 학교 앞 문구점 등 7080 거리를 재현한 공간", en: "Cheongchun 1beonga — a recreated 1970s–80s street with an old school stationery shop", zh: "青春1番街 — 重现七八十年代街景，还有老式校门口文具店", ja: "青春1番街 — 昔の学校前の文房具店など70〜80年代の街並みを再現" },
      { ko: "2층 식당가 — 저렴한 백반·국수로 시장 구경 뒤 한 끼", en: "Food court — cheap set meals and noodles after browsing", zh: "美食区 — 逛完来一顿实惠的家常饭或面条", ja: "食堂街 — 見物の後は手頃な定食や麺で一食" },
    ],
    tip: {
      ko: "10:00~19:00 영업(식당가는 22:00까지), 매주 화요일 휴무예요. 지하철 1·2호선 신설동역 9번 출구에서 걸어서 5분쯤, 동묘 벼룩시장과 함께 둘러보기 좋아요.",
      en: "Open 10:00–19:00 (food court until 22:00), closed every Tuesday. About 5 minutes' walk from Sinseol-dong Station (Lines 1 & 2), Exit 9 — easy to pair with the Dongmyo market.",
      zh: "营业时间10:00~19:00（美食区至22:00），每周二休息。从地铁1、2号线新设洞站9号出口步行约5分钟，可与东庙跳蚤市场一起逛。",
      ja: "営業10:00〜19:00（食堂街は22:00まで）、毎週火曜休み。地下鉄1・2号線新設洞駅9番出口から徒歩約5分、東廟フリマと一緒に回れます。",
    },
  },
  bongeunsa: {
    story: {
      ko: "신라 794년에 창건됐다고 전하는 천년 고찰로, 조선 명종 때 선종의 으뜸 사찰이었어요. 강남 빌딩 숲 한가운데 있어 도심 속 고요함을 느낄 수 있어요.",
      en: "Said to have been founded in 794 during the Silla kingdom, this thousand-year-old temple was the head temple of Seon (Zen) Buddhism under Joseon's King Myeongjong. It offers calm in the middle of Gangnam's towers.",
      zh: "相传创建于新罗794年的千年古刹，朝鲜明宗时期为禅宗首刹。位于江南高楼林立之中，可感受都市中的宁静。",
      ja: "新羅の794年創建と伝わる千年の古刹で、朝鮮・明宗の時代には禅宗の筆頭寺院でした。江南のビル群の真ん中で都会の静けさを味わえます。",
    },
    see: [
      { ko: "판전 — 추사 김정희가 세상을 떠나기 사흘 전 썼다고 전하는 현판", en: "Panjeon — its signboard is said to be the last calligraphy of Kim Jeong-hui, written three days before his death", zh: "板殿 — 相传为秋史金正喜去世前三天所写的匾额", ja: "板殿 — 秋史・金正喜が亡くなる3日前に書いたと伝わる扁額" },
      { ko: "미륵대불 — 높이 23m의 석조 불상", en: "The Maitreya Buddha — a 23 m stone statue", zh: "弥勒大佛 — 高23米的石佛", ja: "弥勒大仏 — 高さ23mの石仏" },
      { ko: "템플스테이 — 외국인도 참여하는 사찰 체험", en: "Temple stay — temple-life programs open to foreigners", zh: "寺院寄宿 — 外国人也可参加的寺院体验", ja: "テンプルステイ — 外国人も参加できる寺院体験" },
    ],
    tip: {
      ko: "코엑스 바로 맞은편이라 쇼핑 전후에 들르기 좋아요.",
      en: "It's right across from COEX — easy to visit before or after shopping.",
      zh: "就在COEX对面，购物前后顺路参观。",
      ja: "COEXの真向かいなので、買い物の前後に立ち寄りやすい。",
    },
  },
  // ── 부산
  "gamcheon-village": {
    story: {
      ko: "한국전쟁 때 피란민과 한 신앙 공동체 사람들이 산비탈에 모여 살며 생긴 마을이에요. 뒷집의 햇빛을 가리지 않으려고 계단처럼 층층이 집을 지었어요. 2009년 주민과 예술가가 함께한 마을 미술 사업으로 골목에 그림과 조형물이 들어서며 '부산의 마추픽추'로 불리게 됐어요.",
      en: "This village grew on a hillside when Korean War refugees and members of a religious community settled here. Houses were stacked like stairs so none would block the sun from the one behind. A 2009 art project by residents and artists filled the lanes with murals and sculptures, earning it the nickname “Machu Picchu of Busan.”",
      zh: "朝鲜战争时期，难民和一个宗教团体的人们聚居在山坡上形成了这个村落。为了不挡住后面人家的阳光，房屋像台阶一样层层修建。2009年居民与艺术家合作的村庄美术项目让小巷布满壁画与雕塑，被称为“釜山的马丘比丘”。",
      ja: "朝鮮戦争の避難民とある信仰共同体の人々が山の斜面に集まって暮らし始めた村です。後ろの家の日差しを遮らないよう、家を階段状に建てました。2009年に住民と芸術家による村の美術事業で路地に絵や彫刻が加わり、「釜山のマチュピチュ」と呼ばれるようになりました。",
    },
    see: [
      { ko: "어린왕자와 사막여우 조형물 — 마을을 내려다보는 가장 유명한 사진 자리", en: "The Little Prince and the desert fox sculpture — the most famous photo spot overlooking the village", zh: "小王子与沙漠狐狸雕塑 — 俯瞰村庄的最著名拍照点", ja: "星の王子さまと砂漠のキツネの像 — 村を見下ろす一番有名な撮影スポット" },
      { ko: "골목 곳곳의 벽화와 '물고기' 길 안내 — 물고기 그림을 따라가면 길이 이어져요", en: "Murals and fish-shaped signs in the lanes — follow the fish to find your way", zh: "巷子里的壁画与鱼形路标 — 跟着鱼走就不会迷路", ja: "路地の壁画と魚の道しるべ — 魚の絵をたどると道が続きます" },
      { ko: "전망대에서 보는 층층이 쌓인 지붕과 감천항", en: "Stacked rooftops and Gamcheon Port from the lookouts", zh: "从观景台看层层叠叠的屋顶与甘川港", ja: "展望台から見る段々の屋根と甘川港" },
    ],
    tip: {
      ko: "주민이 사는 마을이에요. 집 안을 들여다보거나 큰 소리를 내지 말고, 마을 안내소에서 지도를 받아 걸어요.",
      en: "People live here, so keep voices low and don’t peer into homes. Pick up a map at the village information center.",
      zh: "这里有居民生活，请保持安静、不要窥视民宅。可在村庄游客中心领取地图。",
      ja: "住民が暮らす村です。家の中をのぞいたり大声を出したりせず、案内所で地図をもらって歩きましょう。",
    },
    wiki: { ko: "감천문화마을", en: "Gamcheon Culture Village" },
  },
  "yongdusan-park": {
    story: {
      ko: "산 모양이 바다에서 올라오는 용의 머리를 닮았다고 해서 용두산이라 불러요. 조선 때부터 왜관이 있던 자리 가까이라 부산 개항의 역사가 시작된 곳이에요. 1973년 세운 부산타워에 오르면 부산항과 영도, 남포동이 한눈에 보여요.",
      en: "The hill is called Yongdusan, “dragon head mountain,” because it is said to look like a dragon rising from the sea. It sits near where the Japanese trading post stood in the Joseon era, so Busan’s port history began around here. Busan Tower, built in 1973, looks out over the harbor, Yeongdo and Nampo.",
      zh: "据说山形像从海中升起的龙头，因此得名龙头山。这里靠近朝鲜时代倭馆所在地，是釜山开港历史的起点。登上1973年建成的釜山塔，可一览釜山港、影岛和南浦洞。",
      ja: "山の形が海から昇る龍の頭に似ているとして龍頭山と呼ばれます。朝鮮時代の倭館の近くで、釜山開港の歴史が始まった場所です。1973年建設の釜山タワーに上ると釜山港や影島、南浦洞が一望できます。",
    },
    see: [
      { ko: "부산타워 전망대 — 밤에는 기둥 조명이 색을 바꿔요", en: "Busan Tower observatory — the tower’s lights change color at night", zh: "釜山塔观景台 — 夜晚塔身灯光会变换颜色", ja: "釜山タワー展望台 — 夜は塔の照明が色を変えます" },
      { ko: "이순신 장군 동상과 꽃시계", en: "The statue of Admiral Yi Sun-sin and the flower clock", zh: "李舜臣将军铜像与花钟", ja: "李舜臣将軍の銅像と花時計" },
      { ko: "광복로에서 공원까지 오르는 야외 에스컬레이터", en: "The outdoor escalators climbing from Gwangbok-ro to the park", zh: "从光复路直通公园的户外扶梯", ja: "光復路から公園へ上る屋外エスカレーター" },
    ],
    wiki: { ko: "용두산공원", en: "Yongdusan Park" },
  },
  "haedong-yonggungsa": {
    story: {
      ko: "고려 말 1376년에 나옹화상이 세웠다고 전해지는 절이에요. 대부분의 절이 산속에 있는 것과 달리 바닷가 바위 위에 있어 '바다의 절'로 불려요. 임진왜란 때 불탔다가 1930년대에 다시 지었어요.",
      en: "Tradition says the monk Naong founded this temple in 1376, late in the Goryeo dynasty. Unlike most Korean temples, which sit in the mountains, it stands on seaside rocks, so it’s known as the temple by the sea. It burned during the 1592 Japanese invasion and was rebuilt in the 1930s.",
      zh: "相传高丽末年1376年由懒翁和尚创建。与大多建在山中的寺庙不同，它建在海边岩石上，被称为“海边的寺庙”。壬辰倭乱时被焚毁，20世纪30年代重建。",
      ja: "高麗末期の1376年に懶翁和尚が建てたと伝わる寺です。多くの寺が山の中にあるのと違い、海辺の岩の上にあるため「海の寺」と呼ばれます。壬辰倭乱で焼失し、1930年代に再建されました。",
    },
    see: [
      { ko: "입구의 108계단 — 내려가면 바다 위 법당이 나타나요", en: "The 108 steps at the entrance — head down and the hall appears above the sea", zh: "入口的108级台阶 — 走下去便看到海上的殿堂", ja: "入口の108段の階段 — 下りると海の上の本堂が現れます" },
      { ko: "바다를 바라보는 해수관음대불", en: "The great seaside statue of Guanyin facing the ocean", zh: "面朝大海的海水观音大佛", ja: "海を見つめる海水観音大仏" },
      { ko: "일출암 — 해 뜨는 쪽 바위 위의 전망 자리", en: "Ilchuram, the sunrise rock lookout", zh: "日出岩 — 面向日出方向的岩石观景处", ja: "日出岩 — 日の出の方角の岩の上の眺め" },
    ],
    tip: {
      ko: "주말에는 무척 붐벼요. 해 뜰 무렵이나 평일 아침에 가면 한결 조용해요.",
      en: "It gets very crowded on weekends. Sunrise or a weekday morning is much quieter.",
      zh: "周末人非常多，日出时分或平日早晨去会安静许多。",
      ja: "週末はかなり混みます。日の出の頃か平日の朝が静かです。",
    },
    wiki: { ko: "해동용궁사", en: "Haedong Yonggungsa" },
  },
  "gukje-market": {
    story: {
      ko: "1945년 광복 뒤 일본인이 남기고 간 물건과 한국전쟁 피란민들의 물건, 미군 물자가 거래되며 커진 시장이에요. 2014년 영화 '국제시장'으로 전국에 알려졌고, 지금도 좁은 골목마다 옷·그릇·공구 가게가 이어져요.",
      en: "This market grew after liberation in 1945, trading goods left by departing Japanese residents, wares sold by Korean War refugees and US military supplies. The 2014 film Ode to My Father (Gukje Market) made it famous nationwide, and its narrow lanes are still packed with clothing, kitchenware and tool shops.",
      zh: "1945年光复后，日本人留下的物品、朝鲜战争难民的物品以及美军物资在此交易，逐渐形成了这个市场。2014年电影《国际市场》让它闻名全国，如今狭窄的巷子里依然满是服装、器皿和工具店。",
      ja: "1945年の解放後、日本人が残した品物や朝鮮戦争の避難民の品、米軍物資が取引されて大きくなった市場です。2014年の映画『国際市場で逢いましょう』で全国に知られ、今も狭い路地に服や食器、工具の店が続きます。",
    },
    see: [
      { ko: "영화 속 '꽃분이네' 가게", en: "Kkotbuni’s shop from the film", zh: "电影里的“花粉儿家”店铺", ja: "映画に出てくる「コップニネ」の店" },
      { ko: "먹자골목의 비빔당면과 어묵", en: "Bibim-dangmyeon (spicy glass noodles) and fish cakes in the food alley", zh: "美食巷的拌粉丝与鱼饼", ja: "食べ物横丁のビビムタンミョンとおでん" },
    ],
    wiki: { ko: "국제시장", en: "Gukje Market" },
  },
  jagalchi: {
    story: {
      ko: "자갈이 깔린 바닷가에 생선 장수들이 모여 장을 열던 데서 이름이 붙었다고 해요. 한국전쟁 뒤 여성 상인들이 생선을 팔며 가족을 먹여 살려 '자갈치 아지매'라는 말이 생겼어요. 지금의 갈매기 날개 모양 건물은 2006년에 문을 열었어요.",
      en: "The name is said to come from the pebbled shore (jagal) where fishmongers once set up their stalls. After the Korean War, women traders supported their families by selling fish here, giving rise to the phrase “Jagalchi ajimae” (Jagalchi aunties). The current building with its seagull-wing roof opened in 2006.",
      zh: "据说因鱼贩们在铺满碎石（자갈）的海边摆摊而得名。朝鲜战争后，女商人们靠卖鱼养活全家，“札嘎其大婶”一词由此而来。现在海鸥翅膀造型的大楼于2006年启用。",
      ja: "砂利（チャガル）の浜に魚売りが集まって市を開いたことが名の由来と言われます。朝鮮戦争後、女性商人が魚を売って家族を養い、「チャガルチのアジメ（おばさん）」という言葉が生まれました。今のカモメの翼のような建物は2006年に開業しました。",
    },
    see: [
      { ko: "1층 활어 시장 — 고른 생선을 2층 식당에서 회나 구이로 먹을 수 있어요", en: "The live-fish hall on the first floor — have your pick prepared as sashimi or grilled upstairs", zh: "一楼活鱼市场 — 挑好的鱼可在二楼餐厅做成生鱼片或烤鱼", ja: "1階の活魚市場 — 選んだ魚を2階の食堂で刺身や焼き魚に" },
      { ko: "옥상 전망대에서 보는 남항과 영도대교", en: "South Port and Yeongdo Bridge from the rooftop deck", zh: "从屋顶观景台看南港与影岛大桥", ja: "屋上展望台から見る南港と影島大橋" },
    ],
    wiki: { ko: "자갈치시장", en: "Jagalchi Fish Market" },
  },
  "un-memorial-cemetery": {
    story: {
      ko: "한국전쟁에서 숨진 유엔군 장병을 위해 1951년 유엔군사령부가 만든 묘지예요. 1955년 유엔 총회 결의로 유엔이 관리하게 되었고, 세계에서 하나뿐인 유엔 묘지예요. 지금도 여러 나라 장병 2천여 명이 잠들어 있어요.",
      en: "The UN Command created this cemetery in 1951 for UN soldiers killed in the Korean War. A 1955 UN General Assembly resolution placed it under UN care, making it the only UN cemetery in the world. More than two thousand soldiers from many nations rest here.",
      zh: "1951年联合国军司令部为在朝鲜战争中牺牲的联合国军将士建立了这座墓地。1955年联合国大会决议将其交由联合国管理，是世界上唯一的联合国墓地，至今安葬着来自多个国家的两千余名将士。",
      ja: "朝鮮戦争で亡くなった国連軍兵士のため、1951年に国連軍司令部が造った墓地です。1955年の国連総会決議で国連の管理となり、世界で唯一の国連墓地です。今も多くの国の兵士2千人余りが眠っています。",
    },
    see: [
      { ko: "참전국 국기가 나란히 선 상징구역", en: "The symbolic area where the flags of the participating nations stand side by side", zh: "参战国国旗并列的象征区", ja: "参戦国の国旗が並ぶシンボル区域" },
      { ko: "추모관과 전시관 — 참전 이야기와 장병들의 유품", en: "The memorial hall and exhibition hall, with veterans’ stories and belongings", zh: "追思馆与展览馆 — 参战故事与将士遗物", ja: "追悼館と展示館 — 参戦の物語と兵士の遺品" },
    ],
    tip: {
      ko: "추모하는 곳이니 조용히 둘러봐요. 매년 11월 11일 오전 11시에는 이곳을 향해 함께 묵념하는 '턴 투워드 부산' 추모식이 열려요.",
      en: "It’s a place of remembrance, so please be quiet. Each year at 11 a.m. on November 11, the Turn Toward Busan ceremony holds a moment of silence facing this cemetery.",
      zh: "这里是追思之地，请安静参观。每年11月11日上午11点会举行“向釜山致敬（Turn Toward Busan）”默哀仪式。",
      ja: "追悼の場なので静かに見学しましょう。毎年11月11日午前11時には、ここに向かって黙祷する「ターン・トゥワード・プサン」追悼式が行われます。",
    },
    wiki: { ko: "재한유엔기념공원", en: "United Nations Memorial Cemetery" },
  },
  taejongdae: {
    story: {
      ko: "신라 태종무열왕이 삼국을 통일한 뒤 이곳에 들러 활을 쏘며 쉬었다는 이야기에서 이름이 붙었다고 해요. 오랜 세월 파도가 깎아 낸 절벽과 해송 숲이 이어지고, 날이 맑으면 바다 건너 일본 대마도가 보이기도 해요.",
      en: "Legend says the name comes from King Taejong Muyeol of Silla, who stopped here to rest and practice archery after unifying the Three Kingdoms. Wave-carved cliffs and pine forest line the coast, and on clear days you can sometimes see Japan’s Tsushima across the sea.",
      zh: "相传新罗太宗武烈王统一三国后曾在此射箭休憩，因而得名。海浪长年冲刷出的悬崖与海松林连绵不断，晴天时有时可望见海对面的日本对马岛。",
      ja: "新羅の太宗武烈王が三国統一の後、ここで弓を射て休んだという話が名前の由来と言われます。波が削った断崖と海松の林が続き、晴れた日には海の向こうに対馬が見えることも。",
    },
    see: [
      { ko: "신선바위 — 영도등대 아래 넓게 펼쳐진 바위, 신선이 놀던 곳이라는 전설이 있어요", en: "Sinseon Rock below Yeongdo Lighthouse, said to be where immortals played", zh: "神仙岩 — 影岛灯塔下宽阔的岩石，传说是神仙游玩之处", ja: "神仙岩 — 影島灯台の下に広がる岩。仙人が遊んだという伝説が" },
      { ko: "망부석 — 바다로 나간 남편을 기다리다 돌이 되었다는 바위", en: "Mangbuseok, a rock said to be a wife turned to stone while waiting for her husband at sea", zh: "望夫石 — 传说等待出海丈夫的妻子化作的石头", ja: "望夫石 — 海に出た夫を待つうちに石になったという岩" },
    ],
    wiki: { ko: "태종대", en: "Taejongdae" },
  },
  huinnyeoul: {
    story: {
      ko: "봉래산에서 흘러내린 물줄기가 바다로 떨어질 때 하얗게 부서지는 모습에서 '흰여울'이라는 이름이 붙었어요. 피란민들이 바닷가 절벽 위에 집을 지어 생긴 마을로, 영화 '변호인' 촬영지로 알려지며 많은 사람이 찾게 됐어요.",
      en: "The name Huinnyeoul, “white rapids,” comes from the streams of Bongnaesan that broke white as they tumbled into the sea. Refugees built homes on the cliffs above the shore, and the village became widely known as a filming location for the movie The Attorney.",
      zh: "因蓬莱山的溪流落入大海时激起白色水花而得名“白浅滩”。这是难民们在海边悬崖上建屋形成的村落，因成为电影《辩护人》的拍摄地而广为人知。",
      ja: "蓬莱山から流れ落ちる水が海に注ぐとき白く砕ける様子から「ヒンヨウル（白い早瀬）」と名付けられました。避難民が海辺の崖の上に家を建ててできた村で、映画『弁護人』のロケ地として知られるようになりました。",
    },
    see: [
      { ko: "절영해안산책로 — 마을 아래 바닷가를 따라 걷는 길", en: "Jeoryeong Coastal Walk along the shore below the village", zh: "绝影海岸步道 — 沿村下海边漫步的小路", ja: "絶影海岸遊歩道 — 村の下の海辺を歩く道" },
      { ko: "바다 위에 배들이 떠 있는 남외항 풍경", en: "Ships anchored in the outer harbor", zh: "海面上停泊船只的南外港景色", ja: "船が浮かぶ南外港の眺め" },
    ],
    tip: {
      ko: "주민이 사는 좁은 골목이라 조용히 다녀요. 해 질 무렵 바다가 특히 예뻐요.",
      en: "These are narrow lanes where people live, so keep it quiet. The sea is especially lovely around sunset.",
      zh: "这里是居民生活的窄巷，请保持安静。傍晚的海景尤其美丽。",
      ja: "住民が暮らす狭い路地なので静かに。夕暮れ時の海が特にきれいです。",
    },
    wiki: { ko: "흰여울문화마을", en: "Huinnyeoul Culture Village" },
  },
  "momos-oncheonjang": {
    story: {
      ko: "모모스커피는 2007년 온천장역 앞, 부모님 식당 한쪽의 네 평 남짓한 공간에서 시작했어요. 커피 산지를 직접 찾아다니며 생두를 고르는 쪽으로 키워 왔고, 2019년 전주연 바리스타(지금 공동대표)가 한국인 처음으로 월드 바리스타 챔피언십에서 우승하면서 전국에서 찾아오는 곳이 됐어요. 서울에 지점을 내지 않고 부산에만 매장을 두어 '커피 마시러 부산 간다'는 말을 만든 브랜드예요. 본점은 주변 옛집 여러 채를 사들여 1960~90년대 건물을 살린 채 한 울타리로 묶었고, 가운데 대나무 정원은 부산시 민간정원으로 등록돼 주민에게도 열려 있어요. 2026년에는 세계 100대 커피숍 목록에도 이름을 올렸어요.",
      en: "Momos Coffee began in 2007 in a roughly 13 m² corner of the founder's parents' restaurant by Oncheonjang Station. It grew by sourcing beans directly from farms, and when barista Jeon Ju-yeon (now co-CEO) became the first Korean to win the World Barista Championship in 2019, people started coming from all over the country. With no branches outside Busan, it made 'going to Busan for coffee' a thing. The main store joins several neighboring houses from the 1960s to the 1990s inside one wall, and its central bamboo garden is registered as a Busan private garden open to neighbors. In 2026 it also made the list of the world's 100 best coffee shops.",
      zh: "MOMOS咖啡2007年起步于温泉场站前、创始人父母餐馆一角约4坪的小空间。它坚持亲赴产地挑选生豆，2019年咖啡师田周妍（现任联合代表）成为首位夺得世界咖啡师大赛冠军的韩国人后，全国各地的人纷纷前来。它不在首尔开店、只在釜山经营，让“为喝咖啡去釜山”成为一句流行话。本店买下周边几栋老房子，保留1960至90年代的建筑并围成一体，中央竹林庭院登记为釜山市民间庭园，也向居民开放。2026年还入选世界百大咖啡馆名单。",
      ja: "モモスコーヒーは2007年、温泉場駅前の両親の食堂の片隅、4坪ほどの空間で始まりました。産地を自ら訪ねて生豆を選ぶやり方で育ち、2019年にバリスタのチョン・ジュヨン（現共同代表）が韓国人で初めてワールド・バリスタ・チャンピオンシップで優勝すると、全国から人が訪れるようになりました。ソウルに支店を出さず釜山だけに店を置き「コーヒーを飲みに釜山へ」という言葉を生んだブランドです。本店は周りの古い家を何軒も買い取り、1960〜90年代の建物を生かしたままひとつの塀でつなぎ、中央の竹の庭は釜山市の民間庭園に登録され住民にも開かれています。2026年には世界のベストコーヒーショップ100にも選ばれました。",
    },
    see: [
      { ko: "옛집 사이 가운데 대나무 정원", en: "The bamboo garden between the old houses", zh: "老房子之间的中央竹林庭院", ja: "古い家々の間にある竹の庭" },
      { ko: "산지와 가공 방식을 골라 마시는 핸드드립", en: "Pour-overs chosen by origin and processing", zh: "可按产地与处理法挑选的手冲", ja: "産地や精製方法で選べるハンドドリップ" },
      { ko: "바 자리에서 보는 바리스타의 추출", en: "Watching the baristas brew from the bar seats", zh: "坐吧台看咖啡师萃取", ja: "バー席から見るバリスタの抽出" },
    ],
    tip: {
      ko: "주말 낮엔 줄이 길어요. 문 여는 아침이나 평일이 한결 여유로워요. 지하철 1호선 온천장역에서 걸어서 몇 분이라 동래온천 족욕탕·금강공원과 함께 돌기 좋아요.",
      en: "Weekend afternoons get long lines; mornings right after opening or weekdays are calmer. It's a few minutes' walk from Oncheonjang Station (Line 1), easy to pair with the hot spring footbath and Geumgang Park.",
      zh: "周末下午排队很长，开门的早上或平日会从容许多。从地铁1号线温泉场站步行几分钟，可与东莱温泉足浴池、金刚公园一起逛。",
      ja: "週末の昼は行列が長め。開店直後の朝か平日がゆったり。地下鉄1号線温泉場駅から歩いて数分なので、東莱温泉の足湯や金剛公園と一緒に回れます。",
    },
  },
  "momos-yeongdo": {
    story: {
      ko: "2021년 영도 봉래동 물양장, 배에서 짐을 부리던 부두 앞 옛 창고를 고쳐 연 로스터리 겸 커피 바예요. 모모스의 원두를 볶는 곳이라 큰 로스터가 돌아가는 모습을 유리 너머로 볼 수 있고, 높은 천장과 거친 벽을 그대로 살려 항구 도시 부산의 옛 분위기가 남아 있어요. 크루즈 승객이 내리는 곳과도 가까워 여행 가방을 든 손님이 많아요.",
      en: "Opened in 2021 in an old warehouse facing the cargo wharf of Bongnae-dong on Yeongdo, this is where Momos roasts its beans. You can watch the big roasters through the glass, and the high ceiling and raw walls keep the old port-city feel. It's close to where cruise passengers come ashore, so many guests arrive with suitcases.",
      zh: "2021年在影岛蓬莱洞物扬场码头前的旧仓库改建而成，是MOMOS烘焙咖啡豆的地方。隔着玻璃能看到大型烘豆机运转，高挑的屋顶和粗糙的墙面保留了港口城市的旧日气息。这里离邮轮游客上岸处很近，常见拖着行李箱的客人。",
      ja: "2021年、影島・蓬莱洞の物揚場（荷揚げ埠頭）前の古い倉庫を改装して開いたロースタリー兼コーヒーバー。モモスの豆を焙煎する場所で、ガラス越しに大きな焙煎機が動く様子が見え、高い天井と荒い壁が港町釜山の昔の雰囲気を残しています。クルーズ客が降りる場所にも近く、スーツケースを持った客が多いです。",
    },
    see: [
      { ko: "유리 너머로 보이는 로스팅 기계", en: "The roasting machines behind the glass", zh: "玻璃后面的烘豆机", ja: "ガラス越しの焙煎機" },
      { ko: "창밖 부두와 남항 풍경", en: "The wharf and harbor outside the windows", zh: "窗外的码头与南港风景", ja: "窓の外の埠頭と南港の眺め" },
    ],
    tip: {
      ko: "흰여울문화마을·깡깡이마을과 같은 영도 북쪽 바닷가에 있어 함께 돌기 좋아요. 원두를 사 가려면 여기서 고르는 게 종류가 많아요.",
      en: "It's on Yeongdo's north shore with Huinnyeoul and Kkangkkangi villages, so they pair well. It's the best spot to pick up beans to take home.",
      zh: "与白浅滩文化村、敲敲村同在影岛北岸，适合一起逛。想买咖啡豆的话，这里种类最多。",
      ja: "ヒンヨウル文化村やカンカンイ村と同じ影島北側の海辺にあるので一緒に回りやすいです。豆を買うならここが種類豊富。",
    },
  },
  "momos-marinecity": {
    story: {
      ko: "2024년 해운대 마린시티 아파트 단지 안 공용 공간에 연 매장이에요. 직선을 살린 실내와 바다 쪽으로 낸 정원이 특징이고, 정원은 호주 식물을 중심으로 꾸며 '바다 앞 정원'이라 불러요. 정원과 겉모습을 바꾸려고 주민 동의를 일일이 받아 문을 열었다고 해요.",
      en: "Opened in 2024 in a shared space within a Marine City apartment complex. It's known for its clean-lined interior and a garden facing the sea, planted mainly with Australian plants and called the 'garden by the sea'. The team gathered residents' consent to change the garden and facade before opening.",
      zh: "2024年开在海云台海洋城公寓小区内的公共空间。以线条利落的室内和面向大海的庭院为特色，庭院以澳洲植物为主，被称为“海边花园”。据说为改造庭院与外观，开店前逐一征得了居民同意。",
      ja: "2024年、海雲台マリンシティのマンション団地内の共用スペースに開いた店舗。直線を生かした店内と海側の庭が特徴で、庭はオーストラリアの植物を中心にした「海の前の庭」。庭と外観を変えるため住民の同意を一つずつ得て開店したそうです。",
    },
    see: [
      { ko: "바다 쪽 정원 자리", en: "Seats in the seaside garden", zh: "海边庭院的座位", ja: "海側の庭の席" },
      { ko: "광안대교와 동백섬이 보이는 해안 산책로", en: "The seawall walk with views of Gwangan Bridge and Dongbaekseom", zh: "可望见广安大桥和冬柏岛的海岸步道", ja: "広安大橋と冬柏島が見える海沿いの遊歩道" },
    ],
    tip: {
      ko: "다른 매장보다 저녁 늦게까지 열어 해운대 야경 산책 전후로 들르기 좋아요.",
      en: "It stays open later than the other stores, handy before or after an evening walk in Haeundae.",
      zh: "营业到比其他门店更晚，适合在海云台夜景散步前后顺路一坐。",
      ja: "他の店舗より夜遅くまで開いているので、海雲台の夜景散歩の前後に寄りやすいです。",
    },
  },
  "momos-domoheon": {
    story: {
      ko: "도모헌은 대통령이 머물던 숙소였고 오랫동안 부산시장 관사로 쓰이다가 시민에게 열린 공간이에요. 모모스커피는 이곳 안에 매장을 내어, 넓은 잔디 정원과 옛 건물을 둘러본 뒤 커피를 마시며 쉬어 갈 수 있게 했어요.",
      en: "Domoheon once served as lodging for the president and long as the Busan mayor's official residence before opening to the public. Momos runs a café inside, so you can tour the lawns and old buildings and then rest over coffee.",
      zh: "道谋轩曾是总统下榻处，长期作为釜山市长官邸，后来向市民开放。MOMOS咖啡在其中开店，参观完宽阔草坪与老建筑后可以喝杯咖啡歇歇。",
      ja: "道謀軒はかつて大統領の宿舎で、長く釜山市長の公館として使われたのち市民に開放された場所です。モモスコーヒーはその中に店を出し、広い芝生の庭や古い建物を見て回ったあとコーヒーで休めるようにしました。",
    },
    see: [
      { ko: "도모헌 잔디 정원과 옛 관사 건물", en: "Domoheon's lawn garden and the old residence", zh: "道谋轩草坪庭院与旧官邸建筑", ja: "道謀軒の芝生の庭と旧公館の建物" },
    ],
    tip: {
      ko: "도모헌은 쉬는 날과 운영 시간이 따로 있어요. 가기 전에 부산시 도모헌 안내를 확인해요. 광안리 바다까지 걸어서 갈 수 있어요.",
      en: "Domoheon has its own hours and closing days, so check Busan city's Domoheon page first. Gwangalli Beach is within walking distance.",
      zh: "道谋轩有单独的开放时间和休息日，出发前请查看釜山市道谋轩介绍。可步行到广安里海边。",
      ja: "道謀軒には独自の開館時間と休館日があるので、事前に釜山市の案内を確認を。広安里の海まで歩けます。",
    },
  },
};

/** 위키백과: 정확한 문서 이름이면 바로 문서로, 아니면 검색 결과로 */
export function wikiUrl(name: string, l: Locale) {
  const q = name.replace(/\s*[(（][^)）]*[)）]\s*/g, " ").split(/[·・]/)[0].trim();
  return `https://${l}.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}&go=Go`;
}
