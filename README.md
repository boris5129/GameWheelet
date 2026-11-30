# 겜계부 · Game Wallet

게임 소식 탐색, 과금 기록, 상품 비교, 획득 계획을 연결하는 개인 게임 포털입니다. 현재 버전은 하이브리드 홈, 게임 등록 및 상세, 로컬 과금 관리와 월간 과금 캘린더를 제공합니다.

## 실행

Windows에서는 `C:\gov\gameWheelet\index.html`을 더블클릭해 Chrome이나 Edge에서 엽니다. `Start-GameWheelet.bat`을 더블클릭해도 같은 HTML 파일이 기본 브라우저에서 열립니다. macOS와 Linux에서도 프로젝트의 `index.html`을 브라우저에서 직접 열 수 있습니다. HTML과 함께 `styles.css`, `app.browser.js`, `assets/`를 같은 프로젝트 폴더에 두세요.

과금 기록은 브라우저에 저장됩니다. 기존 HTTP 주소의 기록과 로컬 HTML 파일의 기록은 별도이며, 파일 주소의 저장 지원은 브라우저 설정에 따라 달라집니다.

## 개발 및 검증

앱을 사용하는 데 별도 설치는 필요 없습니다. 개발 중 JS 원본을 바꾼 경우 `npm ci`와 `npm run build`로 `app.browser.js`를 갱신합니다. 개발 번들은 저장소에 포함되어 있습니다.

Node.js와 Playwright가 준비된 환경에서 `node --test tests/domain.mjs tests/browser.cjs`를 실행하면 로컬 HTML 파일에서 테스트합니다. Playwright가 없다면 `npm install --no-save --package-lock=false playwright`와 `npx playwright install chromium`으로 개발 도구를 설치합니다. 기존 Chromium을 쓰려면 `CHROMIUM_PATH`를 지정합니다. `GAME_WALLET_CAPTURES`에 캡처 경로를, `GAME_WALLET_URL`에 검증할 별도 호스팅 주소를 지정할 수 있습니다.

정적 호스팅에는 `index.html`, `styles.css`, `app.browser.js`, `assets/`를 올립니다.

- [단계와 완료 조건](PROJECT_PLAN.md)
- [디자인 비교](DESIGN_GUIDE.md)
- [데이터 구조와 확장](ARCHITECTURE.md)
- [출처 조사](DATA_SOURCES.md)
- [검증 결과](TEST_REPORT.md)
