#!/usr/bin/env bash
# 앱(Capacitor)에 넣을 웹 파일을 app/www/ 로 복사한다. 웹사이트 파일은 건드리지 않는다.
# 쓰는 법: (저장소 어디서나) bash tools/build_app.sh
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
www="$root/app/www"
rm -rf "$www"; mkdir -p "$www"
cp "$root"/{index.html,app.js,parts.js,style.css} "$www"/
cp -r "$root"/{data,audio,img,fonts} "$www"/
for d in about privacy terms contact; do [ -d "$root/$d" ] && cp -r "$root/$d" "$www/"; done
# 웹 전용(검색엔진·도메인) 파일과 사이트 인증 메타 태그는 앱에 넣지 않는다. 구글 애드센스 스크립트도 웹사이트용이라 앱에는 넣지 않는다(앱 스토어 심사·광고 정책상 앱 화면에 웹 광고를 싣지 않는다). 루트 index.html 은 그대로 둔다
sed -i.bak -e '/google-site-verification\|naver-site-verification\|rel="canonical"\|property="og:\|name="twitter:\|adsbygoogle\.js/d' "$www/index.html" && rm "$www/index.html.bak"
# 첫 화면 고정 글(검색엔진·애드센스용)은 앱에 넣지 않는다. 앱은 대문부터 시작한다
perl -0pi -e 's|<!--home-static-->.*?<!--/home-static-->||s' "$www/index.html"
if grep -q 'home-static"' "$www/index.html"; then echo "첫 화면 고정 글 빼기 실패" >&2; exit 1; fi
# 아이폰 노치·홈 막대 영역까지 그리고 env(safe-area-inset-*) 로 피한다
sed -i.bak 's/width=device-width,initial-scale=1"/width=device-width,initial-scale=1,viewport-fit=cover"/' "$www/index.html" && rm "$www/index.html.bak"
# 2026-12-18 사용자: 앱에서는 터치로 화면이 확대되지 않게(두 번 누르기·두 손가락 모두). 웹사이트 index.html 은 확대 그대로 둔다
sed -i.bak 's/viewport-fit=cover"/viewport-fit=cover,maximum-scale=1,user-scalable=no"/' "$www/index.html" && rm "$www/index.html.bak"
grep -q 'user-scalable=no' "$www/index.html" || { echo "viewport 확대 막기 실패" >&2; exit 1; }
# 2026-12-30: 한글 글꼴(Pretendard)을 CDN 대신 앱 안의 파일(fonts/pretendard/, CDN v1.3.9 과 같은 조각 글꼴 그대로)로 쓴다 — 인터넷 없이 켜도 글씨 모양이 같게. 웹사이트 index.html 은 CDN 그대로 둔다
perl -0pi -e 's|<link rel="stylesheet" href="https://cdn\.jsdelivr\.net/gh/orioncactus/pretendard[^"]*">|<link rel="stylesheet" href="fonts/pretendard/pretendardvariable-dynamic-subset.css">|' "$www/index.html"
sed -i.bak '/rel="preconnect" href="https:\/\/cdn\.jsdelivr\.net"/d' "$www/index.html" && rm "$www/index.html.bak"
if grep -q 'cdn.jsdelivr.net' "$www/index.html" || ! grep -q 'fonts/pretendard/pretendardvariable-dynamic-subset.css' "$www/index.html"; then echo "Pretendard 글꼴을 앱 안 파일로 바꾸기 실패" >&2; exit 1; fi
[ "$(ls "$www/fonts/pretendard/woff2-dynamic-subset" | wc -l)" -eq 92 ] || { echo "Pretendard 글꼴 조각 92개가 다 있지 않습니다" >&2; exit 1; }
# 2026-12-31: Capacitor 코어 스크립트를 앱에 넣는다. 이것이 없으면 window.Capacitor.registerPlugin 이 없어서
# 플러그인(파일 저장 = 잠금화면 단어, 결제)을 하나도 부를 수 없다. 웹사이트 index.html 에는 넣지 않는다
core="$root/app/node_modules/@capacitor/core/dist/capacitor.js"
[ -f "$core" ] || { echo "Capacitor 코어 스크립트가 없습니다. app 폴더에서 npm ci 를 먼저 실행하세요: $core" >&2; exit 1; }
cp "$core" "$www/capacitor.js"
perl -0pi -e 's|(<script src="data/index\.js)|<script src="capacitor.js"></script>\n$1|' "$www/index.html"
grep -q '<script src="capacitor.js"></script>' "$www/index.html" || { echo "Capacitor 코어 스크립트 넣기 실패" >&2; exit 1; }
echo "app/www: $(du -sh "$www" | cut -f1)"
