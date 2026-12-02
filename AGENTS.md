# 겜계부 개발 규칙

- 하이브리드형을 기본 UI로 유지합니다. 이후 기능은 PROJECT_PLAN과 FEATURES의 진행 상태를 확인한 뒤 구현합니다.
- 초기 서비스는 HTML, CSS, Vanilla JS, 버전이 지정된 LocalStorage 저장소를 사용합니다. 사용자 데이터는 외부로 전송하지 않습니다. 단, 로그인 서비스가 연결된 뒤에는 사용자가 로그인한 경우에만 본인 계정 저장소로 보냅니다(auth.mjs).
- 공식 출처, 수동 확인 날짜, 예시 여부를 표시합니다. 검증되지 않은 상품 가격, 뽑기 규칙, 연동 상태를 실제처럼 표시하지 않습니다.
- 요구사항과 기존 동작을 확인한 뒤 완료 조건을 정의합니다. 구현, 로컬 HTML 실행, 자동 테스트, Chromium PC·모바일 검증, 문서 갱신 순으로 진행합니다.
- 저장소 루트에서 `node --test tests/domain.mjs tests/planner.mjs tests/auth.mjs tests/browser.cjs tests/login.cjs`를 사용합니다. JS 원본 변경 후 `npm run build`로 브라우저 번들을 갱신합니다. 환경별 명령과 테스트 설치는 README를 따릅니다.
- 테스트 결과는 TEST_REPORT, 상태는 FEATURES와 TASKS, 문제는 KNOWN_ISSUES에 기록합니다. 테스트를 실행하지 못한 경우 검증 상태를 그대로 남깁니다.

- 사용자 Windows 작업 경로는 `C:\gov\gameWheelet`입니다. Windows 로컬 환경에서 해당 경로를 사용할 수 있을 때 작업하고 실행 파일 `Start-GameWheelet.bat`을 프로젝트에 함께 유지합니다.
