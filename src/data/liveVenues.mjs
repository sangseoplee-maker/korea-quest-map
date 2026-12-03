/**
 * 공연장·라이브클럽·클럽 보충 목록 (블로그·커뮤니티·나무위키·인디고·매거진에서 모은 이름과 주소).
 * 좌표는 여기 적지 않고 scripts/build-venues.mjs 가 인디고 공연장 페이지 → OpenStreetMap 이름 → 주소 순으로 찾아 넣는다.
 * 설명은 출처 글을 옮기지 않고 직접 새로 씀.
 *
 * k: live(라이브클럽·라이브홀) · club(DJ 클럽) · jazz · theater · lp(음악 바)
 * m: 다른 이름 (인디고·OSM 이름 맞추기용 정규식 조각)
 */
export const LIVE_VENUES = [
  // ── 라이브클럽·라이브홀
  { id: "rollinghall", k: "live", n: { ko: "롤링홀", en: "Rolling Hall" }, m: "롤링\\s?홀|rolling\\s?hall", addr: "서울 마포구 어울마당로 35",
    d: { ko: "1995년 문을 연 홍대 대표 라이브홀. 신인 밴드부터 이름난 뮤지션까지 이 무대를 거쳐 갔어요.", en: "Hongdae's landmark live hall since 1995 — rookie bands and big names alike have played here.", zh: "1995年开业的弘大代表性Live House，从新人乐队到知名音乐人都曾在这里演出。", ja: "1995年オープンの弘大を代表するライブホール。新人バンドから有名ミュージシャンまでがこの舞台に立ってきました。" } },
  { id: "clubff", k: "live", n: { ko: "클럽 FF", en: "Club FF" }, m: "클럽\\s?ff|club\\s?ff|^ff$", addr: "서울 마포구 와우산로17길 12",
    d: { ko: "밴드 공연이 끝나면 DJ 파티로 이어지는 록·펑크 라이브 클럽. 외국인 손님도 많아요.", en: "Rock and punk live club where band sets roll into a DJ party late at night.", zh: "以摇滚、朋克为主的Live俱乐部，乐队演出后接着是DJ派对。", ja: "ロック・パンク中心のライブクラブ。バンドの後はそのままDJパーティーに。" } },
  { id: "prismhall", k: "live", n: { ko: "프리즘홀", en: "Prism Hall" }, m: "프리즘\\s?홀|prism\\s?hall", addr: "서울 마포구 양화로12길 6",
    d: { ko: "메탈·하드코어부터 인디 록까지 센 사운드의 밴드 공연이 자주 열리는 곳.", en: "Live venue known for loud sets — metal and hardcore through indie rock.", zh: "常有金属、硬核到独立摇滚等重型乐队演出。", ja: "メタル・ハードコアからインディーロックまで、骨太なバンドのライブが多い会場。" } },
  { id: "musinsagarage", k: "live", n: { ko: "무신사 개러지", en: "Musinsa Garage" }, m: "무신사\\s?개러지|musinsa\\s?garage", addr: "서울 마포구 잔다리로 32",
    d: { ko: "잔다리로의 중형 라이브홀. 인디 밴드 단독 공연과 힙합 공연이 열려요.", en: "Mid-size live hall on Jandari-ro for indie band and hip-hop shows.", zh: "位于Jandari路的中型Live House，有独立乐队与嘻哈演出。", ja: "チャンダリ路の中規模ライブホール。インディーバンドやヒップホップの公演が行われます。" } },
  { id: "westbridge", k: "live", n: { ko: "웨스트브릿지 라이브홀", en: "West Bridge Live Hall" }, m: "웨스트\\s?브릿지|west\\s?bridge", addr: "서울 마포구 와우산로25길 6" },
  { id: "jebidabang", k: "live", n: { ko: "제비다방", en: "Jebidabang" }, m: "제비다방|jebi\\s?dabang", addr: "서울 마포구 와우산로 24",
    d: { ko: "상수동의 작은 공연 카페. 관람료 대신 자율 후원을 받고, 모은 돈은 공연한 뮤지션에게 돌아가요.", en: "Tiny Sangsu-dong venue: shows run on voluntary donations that go to the musicians.", zh: "上水洞的小型演出咖啡馆，自愿打赏代替门票，收入全部归演出音乐人。", ja: "上水洞の小さなライブカフェ。入場料の代わりに投げ銭制で、集まったお金は出演者へ。" } },
  { id: "clubbbang", k: "live", n: { ko: "클럽 빵", en: "Club Bbang" }, m: "클럽\\s?빵|club\\s?bbang", addr: "서울 마포구 와우산로29길 12",
    d: { ko: "홍대 인디 초창기부터 이어 온 작은 라이브 클럽. 포크·인디 밴드의 가까운 무대.", en: "Small, long-running live club from Hongdae's early indie days — up-close folk and indie sets.", zh: "从弘大独立音乐初期延续至今的小型Live俱乐部。", ja: "弘大インディー黎明期から続く小さなライブクラブ。" } },
  { id: "strangefruit", k: "live", n: { ko: "스트레인지프룻", en: "Strange Fruit" }, m: "스트레인지\\s?프룻|strange\\s?fruit", addr: "서울 마포구 와우산로29길 64",
    d: { ko: "슈게이징·포크·실험적인 록이 어울리는 아담한 지하 공연장.", en: "Cozy basement room for shoegaze, folk and experimental rock.", zh: "适合自赏、民谣与实验摇滚的小型地下演出场。", ja: "シューゲイザーやフォーク、実験的ロックが似合う小さな地下ライブハウス。" } },
  { id: "victim", k: "live", n: { ko: "클럽 빅팀", en: "Club Victim" }, m: "victim|빅팀", addr: "서울 마포구 와우산로 53",
    d: { ko: "상수역 근처 펑크·하드코어 공연장. 언더그라운드 신의 중심 중 하나.", en: "Punk and hardcore venue near Sangsu Station — a hub of the underground scene.", zh: "上水站附近的朋克、硬核演出场。", ja: "上水駅近くのパンク・ハードコアの拠点。" } },
  { id: "velr", k: "live", n: { ko: "벨르 (구 벨로주)", en: "Vel.R (ex-Veloso)" }, m: "벨르|벨로주|vel\\.?r|veloso", addr: "서울 마포구 잔다리로 46" },
  { id: "freebird", k: "live", n: { ko: "프리버드", en: "Freebird" }, m: "프리버드|free\\s?bird", addr: "서울 마포구 와우산로17길 19-22" },
  { id: "saenggi", k: "live", n: { ko: "생기스튜디오", en: "Saenggi Studio" }, m: "생기\\s?스튜디오", addr: "서울 마포구 와우산로 137" },
  { id: "unplugged", k: "live", n: { ko: "언플러그드 홍대", en: "Unplugged Hongdae" }, m: "언플러그드\\s?홍대", addr: "서울 마포구 와우산로33길 26",
    d: { ko: "어쿠스틱 공연을 가까이서 보는 카페형 공연장.", en: "Café-style room for close-up acoustic sets.", zh: "近距离欣赏原声演出的咖啡馆式演出场。", ja: "アコースティックライブを間近で楽しむカフェ型ライブハウス。" } },
  { id: "channel1969", k: "live", n: { ko: "채널1969", en: "Channel 1969" }, m: "채널\\s?1969|channel\\s?1969", addr: "서울 마포구 연희로 35",
    d: { ko: "연남동 지하의 독립 문화공간. 밴드 라이브와 디스코·펑크·사이키델릭 파티가 열려요.", en: "Yeonnam-dong basement space for band nights and disco, funk and psychedelic parties.", zh: "延南洞地下独立文化空间，有乐队演出和迪斯科、放克派对。", ja: "延南洞の地下にある独立系スペース。バンドライブやディスコ・ファンクのパーティーも。" } },
  { id: "onair", k: "live", n: { ko: "클럽 온에어", en: "Club ONAIR" }, m: "온에어|onair", addr: "서울 마포구 잔다리로 44" },
  { id: "alivehall", k: "live", n: { ko: "얼라이브홀", en: "Alive Hall" }, m: "얼라이브\\s?홀|alive\\s?hall", addr: "서울 마포구 독막로7길 20" },
  { id: "spacebrick", k: "live", n: { ko: "스페이스 브릭", en: "Space Brick" }, m: "스페이스\\s?브릭", addr: "서울 마포구 잔다리로 31" },
  { id: "bender", k: "live", n: { ko: "벤더", en: "Bender" }, m: "벤더|bender", addr: "서울 마포구 와우산로14길 4" },
  { id: "liveandloud", k: "live", n: { ko: "라이브앤라우드", en: "Live & Loud" }, m: "라이브\\s?앤\\s?라우드", addr: "서울 마포구 동교로 191" },
  // ── 재즈·음악 바
  { id: "evans", k: "jazz", n: { ko: "클럽 에반스", en: "Club Evans" }, m: "에반스|evans", addr: "서울 마포구 와우산로 63",
    d: { ko: "2001년부터 이어 온 홍대의 재즈 클럽. 매일 밤 재즈·퓨전 라이브가 열려요.", en: "Hongdae jazz club since 2001 with live jazz and fusion most nights.", zh: "2001年开业的弘大爵士俱乐部，几乎每晚都有现场演出。", ja: "2001年から続く弘大のジャズクラブ。ほぼ毎晩ジャズやフュージョンのライブ。" } },
  { id: "gopchang", k: "lp", n: { ko: "곱창전골", en: "Gopchang Jeongol (LP bar)" }, m: "곱창전골", addr: "서울 마포구 와우산로29길 8",
    d: { ko: "60~70년대 한국 록·가요 LP를 트는 음악 바. 이름과 달리 곱창집이 아니에요.", en: "Music bar spinning 1960s–70s Korean rock LPs — despite the name, not a tripe restaurant.", zh: "播放六七十年代韩国摇滚黑胶的音乐酒吧（虽然名字叫“牛肠火锅”）。", ja: "60〜70年代の韓国ロックのLPを流す音楽バー。名前に反してホルモン店ではありません。" } },
  // ── DJ 클럽
  { id: "laser", k: "club", n: { ko: "레이저", en: "Club Laser" }, m: "레이저|laser", addr: "서울 마포구 와우산로17길 18", g: "EDM · Hip-hop",
    d: { ko: "천장 전체를 덮는 전광판으로 유명한 대형 클럽. EDM과 힙합을 섞어 틀어요.", en: "Big club famous for its full-ceiling LED screen; EDM and hip-hop.", zh: "以覆盖整个天花板的LED屏闻名的大型夜店，EDM和嘻哈。", ja: "天井一面のLEDスクリーンで有名な大型クラブ。EDMとヒップホップ。" } },
  { id: "bermuda", k: "club", n: { ko: "버뮤다", en: "Club Bermuda" }, m: "버뮤다|bermuda", addr: "서울 마포구 와우산로 70", g: "Hip-hop · EDM",
    d: { ko: "층마다 장르가 다른 클럽 — 지하 1층 힙합, 지하 2층 EDM.", en: "Two floors, two sounds: hip-hop on B1, EDM on B2.", zh: "地下一层嘻哈、地下二层EDM。", ja: "地下1階はヒップホップ、地下2階はEDM。" } },
  { id: "ocean", k: "club", n: { ko: "오션", en: "Club Ocean" }, m: "오션|ocean", addr: "서울 마포구 잔다리로 6", g: "EDM",
    d: { ko: "EDM 중심 클럽. 테마 파티가 자주 열려요.", en: "EDM club with frequent themed parties.", zh: "以EDM为主的夜店，常有主题派对。", ja: "EDM中心のクラブ。テーマパーティーも多め。" } },
  { id: "dokkaebi", k: "club", n: { ko: "도깨비 클럽", en: "Dokkaebi Club" }, m: "도깨비|dokkaebi", addr: "서울 마포구 와우산로 71", g: "All genres",
    d: { ko: "홍대 삼거리 바로 옆, 도깨비 콘셉트의 올장르 클럽.", en: "All-genre club with a Korean goblin (dokkaebi) theme, right by the Hongdae junction.", zh: "以韩国“鬼怪”为主题的全曲风夜店。", ja: "トッケビ(韓国の鬼)がテーマのオールジャンルクラブ。" } },
  { id: "aura", k: "club", n: { ko: "아우라", en: "Club Aura" }, m: "아우라|aura", g: "Hip-hop",
    d: { ko: "주말이면 사람이 가장 많이 몰리는 힙합 클럽 중 하나.", en: "One of Hongdae's busiest hip-hop clubs on weekends.", zh: "周末人气最旺的嘻哈夜店之一。", ja: "週末に最も混み合うヒップホップクラブのひとつ。" } },
  { id: "b1", k: "club", n: { ko: "B1", en: "Club B1" }, m: "^b1$|클럽\\s?b1|비원", addr: "서울 마포구 와우산로17길 6", g: "Trendy DJ sets" },
  { id: "nb", k: "club", n: { ko: "NB", en: "Club NB" }, m: "^nb\\d?$|클럽\\s?nb|엔비", g: "Hip-hop",
    d: { ko: "홍대 클럽 붐을 이끈 1세대 힙합 클럽.", en: "First-generation hip-hop club that kicked off Hongdae's club boom.", zh: "引领弘大夜店热潮的第一代嘻哈夜店。", ja: "弘大クラブブームを牽引した第一世代のヒップホップクラブ。" } },
  { id: "henz", k: "club", n: { ko: "헨즈", en: "Henz Club" }, m: "헨즈|henz", g: "Hip-hop",
    d: { ko: "래퍼 공연이 자주 열리는 힙합 클럽.", en: "Hip-hop club with frequent rapper showcases.", zh: "常有说唱歌手演出的嘻哈夜店。", ja: "ラッパーのライブが多いヒップホップクラブ。" } },
  { id: "madholic", k: "club", n: { ko: "매드홀릭", en: "Madholic" }, m: "매드홀릭|madholic", g: "Hip-hop · R&B" },
  { id: "macaroni", k: "club", n: { ko: "마카로니펑키클럽", en: "Macaroni Funky Club" }, m: "마카로니|macaroni", addr: "서울 마포구 합정동 413-18", g: "Soul · Funk · Disco",
    d: { ko: "올드스쿨·소울·펑크·디스코를 트는 합정의 작은 클럽.", en: "Small Hapjeong club for old-school, soul, funk and disco.", zh: "播放老派、灵魂、放克、迪斯科的小型夜店。", ja: "オールドスクールやソウル、ファンク、ディスコの小さなクラブ。" } },
  { id: "dip", k: "club", n: { ko: "dip", en: "dip" }, m: "^dip$|클럽\\s?dip|^딥$", addr: "서울 마포구 연희로 32", g: "Techno · House",
    d: { ko: "연남동 지하의 테크노·하우스 파티 공간.", en: "Yeonnam-dong basement for techno and house parties.", zh: "延南洞地下的Techno、House派对空间。", ja: "延南洞の地下にあるテクノ・ハウスのパーティースペース。" } },
  { id: "vurt", k: "club", n: { ko: "V.U.R.T", en: "Club Vurt" }, m: "v\\.?u\\.?r\\.?t|vurt|버트", g: "Techno",
    d: { ko: "합정 부근의 테크노 클럽. 콘크리트 벽의 날것 같은 분위기.", en: "Raw, concrete-walled techno club near Hapjeong.", zh: "合井附近的Techno夜店，水泥墙的原始氛围。", ja: "合井近くのテクノクラブ。コンクリート打ちっぱなしの空間。" } },
  { id: "joons", k: "club", n: { ko: "준스바", en: "Joons Bar" }, m: "준스|joons", addr: "서울 마포구 와우산로19길 6-11", g: "Hip-hop · Afro · Latin" },
  { id: "brown", k: "club", n: { ko: "브라운", en: "Club Brown" }, m: "^브라운$|클럽\\s?브라운|club\\s?brown", g: "Old-school hip-hop · R&B" },
  { id: "pacific", k: "club", n: { ko: "퍼시픽", en: "Club Pacific" }, m: "퍼시픽|pacific", g: "House · Techno" },
];

export const LIVE_KIND_ICON = { live: "🎸", club: "🪩", jazz: "🎷", theater: "🎭", lp: "💿" };
