# 겜계부 · Game Wallet

게임 정보와 과금·퀘스트 기록을 관리하는 개인 게임 포털입니다. 현재 버전은 하이브리드 홈, 게임 등록 및 상세, 로컬 과금 관리와 캘린더를 제공합니다.

## 실행

Windows에서 저장소의 `겜계부.html`을 Chrome 또는 Edge로 여세요. `Start-GameWheelet.bat`을 더블클릭하면 같은 파일을 기본 브라우저로 엽니다. 실행에 Python, Node.js 또는 서버 설치가 필요 없습니다.

내 게임에서 게임을 등록한 뒤 과금 관리나 캘린더에서 결제·환불을 기록하세요. 헤더의 색상 모드 버튼으로 화이트·다크 모드를 전환할 수 있습니다.

기록을 다시 보려면 같은 브라우저 프로필로 같은 경로의 HTML 파일을 여세요. HTTP 주소에 저장한 기록은 HTML 직접 실행 화면으로 자동 이전되지 않습니다. 기존 HTTP 기록은 처음 사용했던 주소에서 열 수 있습니다.

## 개발 및 검증

먼저 저장소 루트에서 `npm ci`와 `npm run build`를 실행합니다. ES 모듈을 수정하면 함께 갱신된 `app.browser.js`를 커밋합니다. npm을 사용할 수 있는 개발 환경에서는 Playwright를 `npm install --no-save --package-lock=false playwright`와 `npx playwright install chromium`으로 설치합니다.

저장소 루트에서 `node --test tests/domain.mjs tests/planner.mjs tests/browser.cjs`를 실행하면 기본적으로 로컬 HTML을 검증합니다. 다른 주소를 검증하려면 `GAME_WALLET_URL`을 지정합니다. 기존 Chromium을 쓰려면 `CHROMIUM_PATH`를 지정합니다. `GAME_WALLET_CAPTURES`를 지정하면 스크린샷을 해당 폴더에 저장합니다. npm이 없는 Node.js 환경에서는 `node build-browser.mjs`로 같은 번들을 생성할 수 있습니다.

정적 호스팅에는 `겜계부.html`, `styles.css`, `app.browser.js`, `assets/`를 함께 올립니다. 상대 경로와 해시 탐색으로 GitHub Pages 프로젝트 경로에서도 실행할 수 있습니다.

- [단계와 완료 조건](PROJECT_PLAN.md)
- [디자인 비교](DESIGN_GUIDE.md)
- [데이터 구조와 확장](ARCHITECTURE.md)
- [출처 조사](DATA_SOURCES.md)
- [검증 결과](TEST_REPORT.md)
