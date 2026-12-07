# JLPT 단어 급수 목록

`n1.csv` ~ `n5.csv` 는 [open-anki-jlpt-decks](https://github.com/jamsinclair/open-anki-jlpt-decks) 의 `src/n*.csv` 를 그대로 가져온 것입니다 (2026-12-07).

- 원 데이터: Jonathan Waller 의 JLPT 단어 목록 ([tanos.co.uk/jlpt](https://www.tanos.co.uk/jlpt/)), **CC BY** (출처 표시)
  — 공식 JLPT 단어 목록은 2010년 이후 공개되지 않아, 가장 널리 쓰이는 커뮤니티 목록입니다.
- 정리·수정: open-anki-jlpt-decks (Jamie Sinclair), **MIT License** (`LICENSE-open-anki-jlpt-decks`)

`tools/build_vocab.py` 가 이 목록으로 단어마다 급수를 매깁니다. 목록에 없는 단어는
"단어에 든 상용한자 중 가장 높은 급수"로 추정하고, 화면에 '급수 추정'으로 표시합니다.
앱·사이트에 출처 표시(Jonathan Waller / tanos.co.uk, CC BY)를 남겨야 합니다.
