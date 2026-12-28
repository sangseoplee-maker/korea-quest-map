/**
 * 사람이 고른 이름난 술집·바 (이름과 어느 동네인지, 무엇이 전문인지만)
 *  - 여기 적힌 집이라도 상가정보(영업 중인 가게 자료)나 OpenStreetMap에서 그 동네에 찾아진 곳만 지도에 나옴.
 *    주소·좌표는 모두 그 공공자료 것이고, 못 찾은 집은 scripts/bars-report.json의 picks.none에 남음
 *  - 한 줄 = "지역 id들 / 종류: 이름, 이름=다른 이름, …". 종류는 foodDishes.mjs의 술집 갈래 id
 *  - 흔한 이름은 지역을 좁게 적을 것. 업체 목록(네이버·카카오·블루리본·잡지)을 옮겨 적지 말 것
 */
import { parsePicks } from "../../scripts/lib/picks.mjs";

const LIST = `
gyeongbok inwangsan jongno / cocktailbar: 바참=barcham, 코블러=cobbler, 바티센트=티센트, 찰스에이치=찰스H=charlesh, 오울=oul
gyeongbok inwangsan jongno / tradliquor: 내외주가, 주유별장
gyeongbok inwangsan jongno / craft: 서울집시, 기와탭룸, 에일당, 크래프트루
jongno myeongdong dongdaemun / hof: 만선호프, 뮌헨호프, OB베어=을지OB베어=을지로OB베어
jongno myeongdong dongdaemun / wine: 십분의일
jongno myeongdong dongdaemun / cocktailbar: 신도시, 감각의제국, 푸시풋살룬=pussyfootsaloon
jongno myeongdong dongdaemun / lp: 평균율, 에이커
jongno myeongdong dongdaemun / makgeolli: 이박사의신동막걸리=이박사신동막걸리
jongno myeongdong dongdaemun / jazz: 천년동안도
hongdae mangwon / jazz: 클럽에반스=에반스라운지, 연남5701, 스트레인지프룻=스트레인지프루트
hongdae mangwon / lp: 피터폴앤메리, 우드스탁, 비틀즈
hongdae mangwon yanghwa / craft: 미스터리브루잉=미스터리브루잉컴퍼니, 크래프트원, 서울브루어리=서울브루어리합정
hongdae mangwon / tradliquor: 산울림1992, 느린마을양조장=느린마을양조장앤펍, 월향
hongdae mangwon / makgeolli: 막걸리싸롱, 이박사의신동막걸리=이박사신동막걸리
hongdae mangwon / cocktailbar: 바틸트=bartilt, 디스틸, 로빈스스퀘어, 책바=chaegbar
hongdae mangwon / wine: 위키드와이프
hongdae mangwon / rooftop: 사이드노트클럽=sidenoteclub
seongsu ttukseom / craft: 어메이징브루잉컴퍼니=어메이징브루잉, 서울브루어리=서울브루어리성수, 끽비어컴퍼니=끽비어
seongsu ttukseom / jazz: 포지티브제로라운지
haebangchon yongsan hannam / craft: 맥파이=맥파이브루잉=맥파이브루잉컴퍼니=magpie, 더부스=더부스경리단, 크래프트웍스=크래프트웍스탭하우스, 우리슈퍼, 메이드인퐁당, 사계, 핸드앤몰트=핸드앤몰트탭룸=더핸드앤몰트, 서울브루어리=서울브루어리한남, 탭퍼블릭=tappublic
haebangchon yongsan hannam / pub: 필리스펍=필리스=phillies, 하이드아웃, 울프하운드=wolfhound, 로키마운틴태번
haebangchon yongsan hannam / cocktailbar: 스피크이지몰타르=스피크이지모르타르, 블라인드피그=blindpig, 사우스사이드팔러=southsideparlor, 소코바=소코, 푸시풋살룬=pussyfootsaloon, 커피바케이=커피바k, 더디스틸러스=thedistillers
haebangchon yongsan hannam / whisky: 볼트82=볼트플러스82=vault82
haebangchon yongsan hannam / tradliquor: 안씨막걸리, 다모토리히읗=다모토리h=다모토리, 윤주당
haebangchon yongsan hannam / wine: 와일드덕칸티나=와일드덕, 빅라이츠=biglights
haebangchon yongsan hannam / jazz: 올댓재즈=allthatjazz, 부기우기=boogiewoogie, 디바야누스
haebangchon yongsan hannam / lp: 트래픽, 골목바이닐앤펍=골목바이닐, 바라붐, 콤팩트레코드바=컴팩트레코드바
haebangchon yongsan hannam / rooftop: 오리올=oriole, 피피서울=ppseoul, 프리빌리지바=privilegebar
cheongdam jamwon coex banpo / cocktailbar: 제스트=zest, 르챔버=lechamber, 앨리스청담=alicecheongdam, 파인앤코=pineandco, 키퍼스, 커피바케이=커피바k, 믹솔로지, 루팡, 테누토, 장생건강원
cheongdam jamwon coex banpo / whisky: 볼트82=볼트플러스82=vault82
cheongdam jamwon coex banpo / jazz: 원스인어블루문=onceinabluemoon
cheongdam jamwon coex banpo / lp: 트래픽
cheongdam jamwon coex banpo / craft: 데블스도어=devilsdoor, 구스아일랜드브루하우스=구스아일랜드=gooseisland, 탭퍼블릭=tappublic, 크래프트브로스=크래프트브로스탭하우스, 세븐브로이펍=세븐브로이, 옥토버훼스트=옥토버페스트
cheongdam jamwon coex banpo / tradliquor: 백곰막걸리=백곰막걸리양조장, 느린마을양조장=느린마을양조장앤펍, 월향, 백세주마을
cheongdam jamwon coex banpo / wine: 뱅가=vinga, 와인북카페, 까사델비노, 탭샵바=tapshopbar
sac banpo / wine: 맘마키키
yeouido yanghwa / craft: 비어바나=비어바나양조장=beervana, 올드문래, 데블스도어
yeouido yanghwa / cocktailbar: 다희
jamsil olympic gwangnaru / craft: 슈퍼스티션브루어리=슈퍼스티션, 서울브루어리, 어메이징브루잉컴퍼니=어메이징브루잉
jamsil olympic / rooftop: 바81=bar81
haeundae dalmaji songjeong osiria / craft: 와일드웨이브브루잉=와일드웨이브=wildwave, 고릴라비치=고릴라브루잉, 갈매기브루잉=갈매기브루잉컴퍼니=galmegi
haeundae dalmaji songjeong / pocha: 해운대포장마차촌=바다마을포장마차촌=바다마을포차
haeundae dalmaji songjeong / pub: 울프하운드=wolfhound, 샤키스=sharkys
gwangalli igidae centum / craft: 고릴라브루잉=고릴라브루잉컴퍼니=gorillabrewing, 갈매기브루잉=갈매기브루잉컴퍼니=galmegi, 오울앤푸시캣=오울앤푸쉬캣=아울앤푸시캣=아울앤푸쉬캣=owlandpussycat, 핑거크래프트, 테트라포드브루잉=테트라포드, 프라하993=praha993, 부산프라이드브루잉=프라이드브루잉, 툼브로이
gwangalli igidae centum / cocktailbar: 에이치큐바=HQ바=hqbar, 비치비키니, 버저비터
gwangalli igidae centum / jazz: 해피몽크=happymonk, 몽크=재즈클럽몽크
gwangalli igidae centum / lp: 바이닐언더그라운드=vinylunderground
seomyeon busanstation / craft: 꿀꺽하우스=꿀꺽하우스전포, 갈매기브루잉=갈매기브루잉컴퍼니=galmegi
seomyeon busanstation / cocktailbar: 모티=motii
nampo yeongdo dongnae / craft: 갈매기브루잉=갈매기브루잉컴퍼니=galmegi
dongnae beomeosa / makgeolli: 금정산성막걸리=금정산성토산주
hwajinpo songjiho cheonggan abai sokcho / craft: 문베어브루잉=문베어=moonbear, 크래프트루트=craftroot, 몽트비어=montbeer
naksan hajodae jukdo / craft: 싱글핀에일웍스=싱글핀=singlefin
naksan hajodae jukdo / rooftop: 서피비치=surfyybeach
jumunjin gyeongpo anmok gangneung / craft: 버드나무브루어리=budnamu, 싱글핀에일웍스=싱글핀=singlefin
jeju-oldtown iho jeolmul hamdeok / craft: 맥파이=맥파이브루어리=magpie, 탐라에일=탐라에일브루어리, 제스피=jespi, 지스비어
jeju-oldtown iho / tradliquor: 술도가제주바당=제주바당
jeju-oldtown iho / izakaya: 미친부엌
aewol hyeopjae sinchang / craft: 제주맥주양조장=제주맥주=jejubeer, 탐라에일=탐라에일브루어리
jungmun sanbang songaksan / craft: 사우스바운더=사우스바운더브루어리=southbounder, 빠블릭=중문빠블릭
jungmun / cocktailbar: 더클리프=thecliff
seogwipo soesokkak namwon / craft: 제주약수터, 사우스바운더=사우스바운더브루어리
pyoseon seongeup / tradliquor: 제주고소리술익는집=고소리술익는집, 제주술익는집
seopjikoji seongsan udo / craft: 스피닝울프=spinningwolf
sehwa woljeong bijarim hamdeok / lp: 마틸다
`;
export const BAR_PICKS = parsePicks(LIST);
