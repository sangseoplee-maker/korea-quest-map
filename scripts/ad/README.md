# 광고 동영상 다시 만들기

44.4초(30장/초, 1332장), 세로 1080×1920·가로 1920×1080, 한국어·영어. 화면은 모두 앱에서 한 장씩 찍고, 음악은 `music.py`가 직접 만든 소리입니다.

1. 앱: `npm run build` 뒤 `python3 -m http.server 8765 -d out`
2. 작업 폴더: 이 폴더를 저장소 밖에 복사하고 그 안에서 `python3 -m http.server 8766`, `mkdir snd && python3 music.py`(→ `snd/ad.wav`)
3. 앱 장면: `node cap.js <장면> gl` + 앱 글이 나오는 장면(plan·pins·talk)은 `node cap.js <장면> ko|en`도. 장면 = bukchon·myeong·palace·market·gyeonghoe·haeundae·plan·pins·talk
4. 모형: `node models.js <장소 id>:<장수>:<시작각>:<끝각>:<너비>:<높이>:<크기>[:<올림>]` 세로용은 `m/`(1100×1100), 가로용은 `DIR=mw`(1900×1100). 장소 여덟 곳은 18장씩, 마지막 경회루는 180장(-24°~14°)
5. 합치기: `node comp.js v|h ko|en <시작> <끝>` → `c/…mp4`(간격 숫자를 더 주면 그림으로만), 조각을 ffmpeg로 잇고 소리를 얹음

글과 장면 순서는 `ad.html` 위쪽 표 두 개(`SC`·`MO`)에 있습니다. 광고 문구에 숫자를 쓰면 앱 자료와 맞는지 먼저 확인할 것(지역 86곳·하루 추천 245개·시장 60곳, 2026-12-27 기준).
