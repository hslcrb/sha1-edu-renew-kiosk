# 2026-12-09 전체 Next.js TypeScript 네이티브 전환

## 범위 및 원인

사용자가 단순 HTML 래핑이 아닌 전체 TS/TSX 구현과 브라우저 설정에 따른 자동 테마를 요구했다. 이전 구현은 HTML 카탈로그를 읽고 dangerouslySetInnerHTML 및 외부 스크립트를 실행하는 호환 방식이었다. 해당 구조를 활성 빌드에서 제거한다. SHA-1 저장소 `hslcrb/sha1-edu-renew-kiosk`만 변경한다.

## 구현

- `pages/index.tsx`: GitHub 동적 카탈로그, 캐시, fallback, 프로젝트 그룹, 소스 링크를 React 상태와 JSX로 작성. 발견 기준을 pages의 TSX 경로로 변경.
- `pages/kiosk-01.tsx`, `src/kiosk/model.ts`: 기존 목적지·날짜·인원, 예시 시간표·운임, 선택 검토, 모의 결제·발권, 오류와 결과 확인, 초기화, 큰 글자 및 도움말을 React 상태 및 TS 타입으로 전환. 처리 중 중복 진입 방지와 타이머 정리를 유지.
- `pages/harugyeol/*.tsx`, `src/harugyeol/app.tsx`: 1/2단계의 동일한 기존 React 컴포넌트를 공유하며 실제 React 패키지를 사용한다. 기존 createElement 표현은 React API이므로 그대로 보존하고 상태·데이터 타입을 도입했다. 모든 표현의 JSX 구문 변환 및 엄격 타입 모드는 별도 개선 가능.
- `pages/_document.tsx`: SSR에서 페이지별 html data-project와 body class를 지정. 코레일 자동 테마 선택자를 명시적으로 연결한다. CSS 링크는 절대 경로 및 버전 쿼리를 사용해 오래된 캐시와 상대 경로 문제를 줄인다.
- 런처, 코레일, 하루결 랜딩·1단계·2단계 모두 CSS prefers-color-scheme으로 브라우저 선호를 따르고 color-scheme 메타를 제공한다. 별도 테마 상태, 수동 강제 모드 없음.
- HTML 원본은 비교·과제 이력으로 유지하되 활성 페이지의 빌드 입력에서 제거. 이전 JS 앱 스크립트는 배포에 복사하지 않는다. Next 정적 export의 기존 .html 주소, 하루결 폴더 주소, 한글 리디렉션 및 정적 자산은 유지.
- TypeScript 및 React 타입 의존성을 도입하고 typecheck 명령을 추가. GitHub Actions는 사용하지 않는다.

## 검증 상태

전환 브랜치에서 변경하고 main에는 비강제 fast-forward로만 통합한다. 소스 및 배포의 성공, 실제 브라우저 상호작용과 테마 검증은 각각 별도 기록한다. 실제 사용자의 기기 설정은 접근할 수 없다.
