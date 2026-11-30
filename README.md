# 겜계부 · Game Wallet

게임 소식 탐색, 과금 기록, 상품 비교, 획득 계획을 연결하는 개인 게임 포털입니다. 현재 버전은 하이브리드 홈, 게임 등록 및 상세, 로컬 과금 관리와 월간 과금 캘린더를 제공합니다.

## 실행

Windows에서 저장소를 `C:\gov\gameWheelet`에 복제한 뒤 `Start-GameWheelet.bat`을 더블클릭하세요. Python 3이 필요합니다. 실행 창을 열어 두면 앱이 동작하고, Ctrl+C를 누르거나 창을 닫으면 서버가 종료됩니다. 직접 열려면 `http://127.0.0.1:5173/`로 접속하세요. 이전에 다른 주소(예: `localhost`)로 기록을 작성했다면 같은 주소로 접속해야 해당 브라우저 기록을 읽을 수 있습니다.

macOS와 Linux에서는 저장소 루트에서 `python3 launch.py`를 실행하세요. 내 게임에서 목록 선택 또는 직접 등록을 하고, 과금 관리나 캘린더에서 결제·환불을 기록할 수 있습니다.

## 검증

Node.js와 Playwright를 사용할 수 있는 환경에서 서버를 실행한 뒤 `node --test tests/domain.mjs tests/browser.cjs`를 실행합니다. Playwright가 준비되지 않은 개발 환경에서는 `npm install --no-save --package-lock=false playwright`와 `npx playwright install chromium`으로 개발 도구를 설치합니다. 기존 Chromium을 쓰려면 `CHROMIUM_PATH`를 지정합니다. `GAME_WALLET_CAPTURES`를 지정하면 스크린샷을 해당 폴더에 저장합니다.

웹 서비스 자체에는 설치할 npm 패키지가 없습니다. 정적 호스팅에는 HTML, CSS, 루트의 ES 모듈과 `assets/`를 함께 올립니다. 상대 경로와 해시 탐색을 사용해 GitHub Pages 프로젝트 경로에서도 호스팅할 수 있도록 구성했습니다.

- [단계와 완료 조건](PROJECT_PLAN.md)
- [디자인 비교](DESIGN_GUIDE.md)
- [데이터 구조와 확장](ARCHITECTURE.md)
- [출처 조사](DATA_SOURCES.md)
- [검증 결과](TEST_REPORT.md)
