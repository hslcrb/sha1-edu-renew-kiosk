# 2026-12-10 화면 단위 증분 캡처 및 이미지 쇼룸

## 범위

최종 사용자 지시에 따라 PNG 자체를 GitHub에 추가 업로드하지 않는다. 기존 docs/screens의 과거 이미지는 보존한다. 캡처 이미지는 Cloudflare Pages 배포 출력에만 보관하며 각 프로젝트 쇼룸에서 개별 또는 순차 전체 다운로드한다. 실제 앱과 제출 HTML 디자인은 수정하지 않는다.

## 구현

- src/capture-plan.mjs: 앱/버전/화면별 고유 키, 파일명, 순서, 문서 규격, 전역/앱/버전/화면별 수동 재캡처 식별자를 관리한다.
- scripts/capture-fingerprints.mjs: TypeScript AST에서 코레일의 switch case와 버튼 설정을 분리하고, 하루결의 조건부 화면 표현식과 화면 로컬 선언의 의존성 폐쇄를 계산한다. 공통 로직, 공유 CSS, 폰트 및 렌더러 변경은 영향받는 앱 전체 또는 공통 범위에 보수적으로 반영한다. 문서와 쇼룸은 해시에서 제외한다.
- scripts/capture-screens.mjs: 직전 운영 manifest에서 같은 지문을 찾아 원본 및 제출 PNG 해시와 IHDR 크기를 검증한 뒤 새 out에 복사한다. 불일치·캐시 누락만 재캡처한다. 변경 0개면 Chromium을 실행하지 않는다. schema 1에서 schema 2로 전환하는 최초 빌드는 한 번 모두 생성한다.
- scripts/capture-kiosk-fixture.mjs: 코레일 상태를 바로 표시할 빌드 전용 테스트 번들. 메모리에서 localhost로만 제공한다. 운영 앱, 공개 제출 HTML에 삽입하지 않는다. 하루결은 기존 demo query로 해당 화면에 직접 진입한다.
- pages/showroom/kiosk.tsx, pages/showroom/harugyeol.tsx, src/launcher/showroom.tsx: 동적 manifest 로드, 버전 필터, 원본 미리보기, PNG 개별 다운로드, 450ms 간격 순차 전체 다운로드, 중단 및 진행 상태. 파일 저장 성공은 브라우저 권한에 따르므로 요청 수로만 표시한다.
- 메인 프로젝트 카드에서 각 쇼룸에 연결하고 동적 카탈로그에서 showroom 경로를 제외한다. Next 정적 export 검증을 7개 경로로 확장한다.

## 한계와 검증

공통 CSS가 변경되면 앱 전체 화면을 갱신한다. 화면 간에 같은 컴포넌트가 재사용되면 해당 화면들도 재렌더한다. 이는 화면 누락 방지를 위한 보수적 판단이다. 기존 운영 manifest에 연결할 수 없으면 안전하게 재생성한다. PNG 자체의 Git 커밋 이력은 최종 사용자 지시에 따라 생성하지 않으며 실제 캡처의 출처 커밋과 시간은 manifest에 기록한다. 이전 Pages 배포는 제공자의 보존 정책에 따른다. 실제 배포 및 증분 동작 검증은 후속 기록에 추가한다.
