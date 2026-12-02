# 겜계부 · Game Wallet

게임 정보와 과금·퀘스트 기록을 관리하는 개인 게임 포털입니다. 현재 버전은 하이브리드 홈, 게임 등록 및 상세, 로컬 과금 관리와 캘린더를 제공합니다.

## 실행

Windows에서 저장소의 `겜계부.html`을 Chrome 또는 Edge로 여세요. `Start-GameWheelet.bat`을 더블클릭하면 같은 파일을 기본 브라우저로 엽니다. 실행에 Python, Node.js 또는 서버 설치가 필요 없습니다. `겜계부.html` 한 파일에 화면 디자인, 기능, 배너 그림이 모두 들어 있어 이 파일만 바탕화면 등 다른 곳에 복사해도 실행됩니다. 게임 목록의 공식 이미지는 인터넷 연결이 있을 때 보입니다.

내 게임에서 게임을 등록한 뒤 과금 관리나 캘린더에서 결제·환불을 기록하세요. 헤더의 색상 모드 버튼으로 화이트·다크 모드를 전환할 수 있습니다.

기록을 다시 보려면 같은 브라우저 프로필로 HTML 파일을 여세요. Chrome·Edge는 HTML 파일 위치가 달라도 같은 기록을 씁니다. 다른 브라우저나 다른 PC로 옮길 때는 백업 내보내기·가져오기를 사용합니다. HTTP 주소에 저장한 기록은 HTML 직접 실행 화면으로 자동 이전되지 않습니다. 기존 HTTP 기록은 처음 사용했던 주소에서 열 수 있습니다.

## 개발 및 검증

먼저 저장소 루트에서 `npm ci`와 `npm run build`를 실행합니다. ES 모듈, `styles.css`, `templates/app.html`, `assets/worlds.webp`를 수정하면 빌드로 갱신된 `app.browser.js`와 `겜계부.html`을 함께 커밋합니다. `겜계부.html`은 빌드 결과물이므로 직접 고치지 않고 `templates/app.html`을 수정합니다. npm을 사용할 수 있는 개발 환경에서는 Playwright를 `npm install --no-save --package-lock=false playwright`와 `npx playwright install chromium`으로 설치합니다.

저장소 루트에서 `node --test tests/domain.mjs tests/planner.mjs tests/auth.mjs tests/browser.cjs tests/login.cjs`를 실행하면 기본적으로 로컬 HTML을 검증합니다. 다른 주소를 검증하려면 `GAME_WALLET_URL`을 지정합니다. 기존 Chromium을 쓰려면 `CHROMIUM_PATH`를 지정합니다. `GAME_WALLET_CAPTURES`를 지정하면 스크린샷을 해당 폴더에 저장합니다. npm이 없는 Node.js 환경에서는 `node build-browser.mjs`로 같은 번들을 생성할 수 있습니다.

정적 호스팅에는 `겜계부.html` 하나만 올려도 실행됩니다. 상대 경로와 해시 탐색으로 GitHub Pages 프로젝트 경로에서도 실행할 수 있습니다.

## 휴대폰 홈 화면에 추가

https 주소(예: GitHub Pages)로 열면 휴대폰 홈 화면에 앱처럼 추가할 수 있습니다. 이때는 `겜계부.html`과 함께 `index.html`, `manifest.webmanifest`, `sw.js`, `pwa/` 폴더를 같은 위치에 올립니다. 저장소 루트를 그대로 GitHub Pages로 공개하면 됩니다.

- Android Chrome: 주소를 연 뒤 메뉴(⋮) → 홈 화면에 추가(또는 앱 설치).
- iPhone Safari: 주소를 연 뒤 공유 버튼 → 홈 화면에 추가.

홈 화면에서 열면 주소창 없이 전체 화면으로 실행되고, 한 번 연 뒤에는 인터넷 없이도 열립니다. 앱 정보와 오프라인 지원은 http(s) 주소에서만 켜지므로 PC에서 `겜계부.html`을 직접 여는 방식은 그대로입니다.

기록은 기기와 주소마다 따로 저장됩니다. PC 기록을 휴대폰에서 보려면 PC에서 백업 내보내기 → 파일을 휴대폰으로 옮김 → 휴대폰 앱에서 백업 가져오기를 합니다. 휴대폰에서 반대로 옮길 때도 같습니다. 화면 파일을 고쳐 다시 올리면 `sw.js`의 `VERSION`을 올려 예전 저장본을 바꿉니다. 아이콘은 `node pwa/make-icons.cjs`로 다시 만들 수 있습니다.

- [단계와 완료 조건](PROJECT_PLAN.md)
- [디자인 비교](DESIGN_GUIDE.md)
- [데이터 구조와 확장](ARCHITECTURE.md)
- [출처 조사](DATA_SOURCES.md)
- [검증 결과](TEST_REPORT.md)
