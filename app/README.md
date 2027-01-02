# 빛나는 일본어 앱 (Capacitor)

웹사이트 파일을 그대로 아이폰·안드로이드 앱에 넣는다. 웹사이트 쪽 파일은 바꾸지 않고, `tools/build_app.sh` 가 필요한 파일을 `app/www/` 로 복사한다.

| 경로 | 내용 |
| --- | --- |
| `capacitor.config.json` | 앱 ID `com.kirakiranihongo.app`, 앱 이름 |
| `ios/`, `android/` | Capacitor 가 만든 네이티브 프로젝트 |
| `ios/ci/ExportOptions.plist` | TestFlight 업로드 설정 |
| `../.github/workflows/ios-testflight.yml` | 클라우드 Mac 에서 빌드해 TestFlight 로 올리는 작업 |

## 앱에서 달라지는 점 (`app.js` 의 `INAPP`)

- 첫 화면이 단어 회독(`#/vocab`)이다.
- 잠긴 급수 카드와 단어 회독 첫 화면에 **정식 버전 열기 / 구매 복원** 버튼이 생긴다.
- 정식 버전 여부는 RevenueCat 권한 `pro` 로 정한다. 확인 결과를 `localStorage.vpro` 에 저장해 오프라인에서도 유지한다.
- 소개·약관 링크는 웹사이트로 열린다.

## 처음 한 번 준비할 것

1. Apple Developer Program 가입 → App Store Connect 에서 앱 등록(번들 ID `com.kirakiranihongo.app`).
2. App Store Connect → 사용자 및 액세스 → 통합 → App Store Connect API 에서 **Admin** 권한 키를 만들고 .p8 파일을 받는다.
3. GitHub 저장소 Settings → Secrets and variables → Actions 에 `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` 를 넣는다.
4. 인앱결제: App Store Connect 에서 비소모성 상품을 만들고, RevenueCat 에서 그 상품을 권한 `pro` 에 연결한 뒤, 공개 SDK 키(`appl_…`)를 `app.js` 의 `IAP.key.ios` 에 넣는다. 키가 비어 있으면 결제 버튼은 "스토어에 연결하지 못했습니다" 라고만 답한다.

## 빌드

- 아이폰: GitHub Actions → **iOS TestFlight** → Run workflow. 끝나면 TestFlight 앱에 새 빌드가 뜬다.
- 안드로이드(플레이스토어용): GitHub Actions → **Android release** → Run workflow. 끝나면 Artifacts 의 `kirakira-release-aab`(AAB 파일)를 받아 Play Console 에 올린다. Secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`(업로드 키)가 필요하다. 버전 코드는 실행 번호가 자동으로 들어간다.
- 로컬(맥/안드로이드 스튜디오가 있을 때): `cd app && npm ci && npm run sync` 후 `npx cap open ios` 또는 `npx cap open android`.

Capacitor 8 을 쓴다(RevenueCat 플러그인이 8 기준). Capacitor CLI 는 Node 22 이상이 필요하다.
