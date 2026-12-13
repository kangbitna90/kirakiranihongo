# 왕초보 가나 연상 그림 (img/kana/{코드포인트}.webp)

뒤에 사물 그림(art.py 의 SVG 조각), 앞에 주황 글자를 겹친 512×512 그림 92장.

1. 글꼴: Zen Maru Gothic Bold (SIL OFL) — google/fonts 저장소 `ofl/zenmarugothic/ZenMaruGothic-Bold.ttf` 를 /tmp/zmg2.ttf 로 받기
2. `pip install fonttools` 후 `python3 glyphs.py` → glyphs.json (글자 윤곽, 가운데 정렬)
3. 그림 고치기: art.py 의 P(히라가나)·PK(가타카나)
4. `python3 build.py` → out/*.svg, `node raster.js` → png/*.png, 그다음 webp 로 바꿔 img/kana/ 에 넣기
