# tools/build_static.py — 정적 페이지 생성기

`kirakiranihongo.com`의 정적 HTML을 다시 만드는 스크립트입니다.
사이트는 두 겹으로 되어 있습니다.

- `index.html` + `app.js` + `#/k/枠` 주소를 쓰는 화면(SPA)
- `k/枠/index.html`처럼 한자마다 따로 있는 정적 페이지(검색엔진·애드센스 크롤러용)

정적 페이지는 미리 만들어 둔 파일이라, **한자 데이터를 고치면 이 스크립트를 다시 돌려야** 둘이 같아집니다.
(SPA는 데이터를 바로 읽으므로 저절로 바뀝니다.)

## 언제 돌리나

- `data/index.js`, `data/k/*.js`, `data/pics.js`, `parts.js` 를 고친 뒤
- 소개·문의·개인정보처리방침·이용약관 문구를 고칠 때 (이 4장은 `tools/build_static.py` 안에 글을 직접 넣어 두었습니다)

## 실행

저장소 폴더에서 (Python 3 필요):

```
python tools/build_static.py
```

한 글자만 다시 만들 때:

```
python tools/build_static.py kanji 枠
```

## 무엇을 만드나

| 결과 | 개수 |
| --- | --- |
| `k/{한자}/index.html` | 2,136 |
| `about/`, `contact/`, `privacy/`, `terms/` `index.html` | 4 |
| `robots.txt` | 1 |
| `guide/`, `n5/`~`n1/` `index.html` (가이드·급수 목록) | 6 |
| 루트 `index.html` 안의 첫 화면 고정 글(`<!--home-static-->` 사이) | 1 |
| `ads.txt` (애드센스 게시자 확인) | 1 |
| `sitemap.xml` (루트 + 문서 5 + 급수 5 + 한자 2,136 = 2,147 URL) | 1 |

## 캐시 표기(주소 뒤 `?v=`) 규칙

- **`style.css?v=`는 대문(`index.html`)의 값을 따라갑니다.** 스크립트에 날짜를 적어 두지 않고 실행할 때
  `index.html`에서 읽으므로, 대문 표기를 올린 뒤 이 스크립트를 돌리면 정적 페이지 2,140장이 같은 표기로 맞춰집니다.
  (예전에는 스크립트에 날짜가 박혀 있어, 대문만 새 표기로 올라간 뒤 돌리면 2,136장이 한꺼번에 옛 표기로
  되돌아가 이용자 브라우저에 옛 디자인이 남았습니다.)
- **연상 그림 주소에는 표기를 붙이지 않습니다.** 그림 파일 이름이 글자 코드(`img/67a0.webp`)라 그대로 두지만,
  그림을 새로 그려 바꾼 글자는 브라우저 캐시에 옛 그림이 남으므로 `tools/build_static.py`의 `IMG_V`에 한 줄
  추가합니다. 그러면 그 글자 페이지만 `?v=날짜`가 붙습니다.  예) `IMG_V = {'枠': '20261217l'}`
- 음성 주소는 `app.js`의 캐시 세트(AV·AW·AX…)를 그대로 읽어 붙입니다(`_audio_versions()`).
- 같은 조건에서 두 번 돌리면 두 번째 실행은 파일을 하나도 바꾸지 않습니다(멱등). 바뀐 것이 있으면
  데이터나 위 표기가 그 사이에 달라졌다는 뜻이니 `git diff`로 확인하세요.

## 올리기 전에

- 정적 페이지는 2,140여 개라 한 번에 올리면 GitHub가 413(용량 초과)으로 막을 수 있습니다.
  `git add`를 200~250개씩 나눠 커밋·푸시하세요.
- 저장소 전체 파일 수가 20,000개를 넘지 않게 하세요(Cloudflare Pages 상한).
  지금은 약 19,200개입니다.
- `sitemap.xml`은 맨 마지막에 올리면 아직 없는 주소가 잠깐 노출되는 일이 없습니다.

# tools/fix_particles.py — 예문 한글 독음의 조사 は·へ 바로잡기

한글 독음은 「は」 한 글자짜리 조각을 조사(와)로 읽습니다. `["たちはブラジルから",""]` 처럼 조사가
가나 덩어리 한가운데 있으면 규칙만으로는 알 수 없어 "하"로 나옵니다. 이 스크립트는 사전(UniDic)으로
조사를 확인해 `data/k/*.js` 의 덩어리를 `["たち",""],["は",""],["ブラジルから",""]` 로 나눕니다.
문장 글자는 바꾸지 않으므로 음성 파일은 그대로 씁니다.

**예문을 새로 넣거나 고친 뒤에 한 번 돌리세요.**

```
pip install fugashi
pip download unidic-lite --no-binary :all: --no-deps   # 받은 tar.gz 를 풀면 unidic_lite/dicdir 이 있습니다
python tools/fix_particles.py <dicdir 경로>            # 검사만
python tools/fix_particles.py <dicdir 경로> --write    # 고치기
python tools/build_static.py kanji                     # 정적 페이지 다시 만들기
```
