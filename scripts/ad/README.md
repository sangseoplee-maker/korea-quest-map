# 광고 동영상 다시 만들기

두 편이 있습니다. 첫 편(`ad.html`, 46.8초)은 홍보 포인트, 둘째 편(`ad2.html`, 51초)은 기능 편. 이름·로고는 둘 다 `brand.js`(원본 `resources/logo`)에서 가져옵니다.

## 첫 편

46.8초(30장/초, 1404장), 세로 1080×1920·가로 1920×1080, 한국어·영어. 화면은 모두 앱에서 한 장씩 찍고, 음악은 `music.py`가 직접 만든 소리입니다.

1. 앱: `npm run build` 뒤 `python3 -m http.server 8765 -d out`
2. 작업 폴더: 이 폴더를 저장소 밖에 복사하고 그 안에서 `python3 -m http.server 8766`, `mkdir snd && python3 music.py`(→ `snd/ad.wav`)
3. 앱 장면: `node cap.js <장면> gl` + 앱 글이 나오는 장면(plan·pins·talk)은 `node cap.js <장면> ko|en`도. 장면 = bukchon·myeong·palace·market·gyeonghoe·haeundae·plan·pins·talk
4. 모형: `node models.js <장소 id>:<장수>:<시작각>:<끝각>:<너비>:<높이>:<크기>[:<올림>]` 세로용은 `m/`(1100×1100), 가로용은 `DIR=mw`(1900×1100). 지금은 안 쓰고, 끝 장면 모형은 아래 '끝 장면'에서
5. 합치기: `node comp.js v|h ko|en <시작> <끝>` → `c/…mp4`(간격 숫자를 더 주면 그림으로만), 조각을 ffmpeg로 잇고 소리를 얹음

글과 장면 순서는 `ad.html` 위쪽 표 두 개(`SC`·`MO`)에 있습니다. 광고 문구에 숫자를 쓰면 앱 자료와 맞는지 먼저 확인할 것(지역 86곳·하루 추천 245개·시장 60곳, 2026-12-27 기준).

### 끝 장면 (두 편 같이 씀)

첫 편은 서울·부산·제주를 한 장면씩(한 마디 = 72장, 도시마다 랜드마크 하나) 보여 준 뒤 '서울, 부산, 제주'와 로고, 둘째 편은 로고 옆에서 세 도시 모형이 차례로 바뀝니다. 모형은 `node models2.js city.json` → `OUT=city python3 ramp.py city0/*`, `OUT=cityend python3 ramp.py cityend0/*` (두 편 작업 폴더에 모두 `city/`, 첫 편에는 `cityend/`도). 도시·랜드마크를 바꾸려면 `ad.html`의 `CT`, `ad2.html`의 `CITY`.

## 둘째 편 (기능: 장소 정보·맛집 TOP 10·코스·게시판·쿠폰·랜드마크)

30장/초, 1530장, 120BPM(한 박 = 15장). 1·2번 준비는 첫 편과 같습니다.

1. 탭 화면: `node uicap.js <info|trip|comm> <ko|en>` → `f/…`
2. 지도·걷기: `node cap.js <top|draw|pick> gl` 뒤 `… ko`, `… en`. 다리 두 곳은 `node cap.js <banpo|gwangan> gl`(세로)과 `FMT=h …`(가로)
3. 모형 돌리기: `node models2.js spin.json` → `big/<장소>/`, 그다음 `python3 ramp.py big/*` → `spin/<장소>/`(그림자가 그림 가장자리에서 끊기지 않게 옅게)
4. 소리: `python3 music2.py` → `snd/ad2.wav`(악기 소리는 `music.py`와 같이 씀)
5. 합치기: `AD=ad2 node comp.js v|h ko|en 0 765`, `… 765 1530` → 이어서 소리를 얹음

글과 장면 순서는 `ad2.html` 위쪽 표에 있습니다. 게시판 글과 쿠폰은 예시라고 화면에 적고, 숫자(디오라마 174곳)는 앱 자료와 맞는지 확인할 것.

## 이어 붙이고 소리 얹기

`ffmpeg -f concat -safe 0 -i 조각.txt -i 소리.wav -c:v libx264 -preset medium -crf 21 -maxrate 5200k -bufsize 10400k -pix_fmt yuv420p -c:a aac -b:a 256k -aac_tns 0 -aac_pns 0 -aac_is 0 -aac_ms 0 -movflags +faststart 결과.mp4`. 소리는 먼저 `-af "volume=-1.8dB,alimiter=limit=0.79:level=false"`로 눌러 두어야 넘치지 않습니다.
