# 2026-12-04 동적 프로젝트 런처 개발기

## 목표와 협업 범위
- 프로젝트 선택 화면을 코레일 단일 화면에서 AX 한봄 공통 런처로 전환한다.
- 작업 브랜치: `ax/dynamic-project-launcher`, 기준 main: `2fb7ea8a3d09aee87447e8c30a88ea85189d8e95c28f4797cfc5cfd8f1f6ca91`.
- 별도 작업 브랜치 `ax/harugyeol-two-stages`는 읽기 전용으로 구조를 확인했다. 당시 `site/harugyeol/stage-1.html`, `stage-2.html`이 존재했다.
- main이나 다른 에이전트 브랜치를 수정하지 않는다. 사용자 통합 명령 전에는 병합하지 않는다.

## 구조
`site/index.html`은 기본 링크를 보존하고 전용 CSS/ES module을 로드한다. `site/assets/project-catalog.mjs`는 GitHub Git Trees 응답에서 `site/` 아래 공개 HTML만 추출한다. 폴더 첫 경로를 프로젝트 ID로 삼고 같은 폴더의 HTML을 단계별로 묶는다. 루트의 기존 `kiosk-01.html` 형식은 숫자 접미사를 제거해 기존 프로젝트로 묶는다. assets, 내부 디렉터리, 오류 문서, 런처 자체를 제외한다. 단계명은 자연 정렬하고 URL 경로는 구간별로 인코딩한다.

`site/assets/project-launcher.mjs`가 기본 링크를 즉시 표시하고 공개 main Git Trees API를 한 번 요청한다. 세션 캐시 60초, 응답 제한 5.5초를 적용한다. 요청 실패, 제한, 불완전 트리는 기존 링크 또는 캐시를 유지하고 상태를 표기한다. 성공한 빈 목록은 빈 상태로 표시한다. 저장소 토큰을 사용하지 않으며 HTML 파일명은 textContent로 출력한다. 원격 main 목록과 Cloudflare 실제 배포 사이에 지연이 발생할 수 있다. 미병합 브랜치의 파일은 운영 목록에 노출하지 않는다. 공개 GitHub API 호출 한도와 네트워크 장애는 남은 제약이다.

## UI
- 기본 회색/흰색 또는 어두운 무채색, 프로젝트마다 호버·키보드 포커스·열린 상태에 고유색을 채우는 999px pill.
- 코레일 `#005bac`, 하루결 `#05ad43`. 신규 폴더는 ID 기반 안정적인 팔레트 색상을 자동 부여한다. 알려진 프로젝트의 이름과 색은 메타데이터로 관리하며 프로젝트 존재 여부는 하드코딩하지 않는다.
- GitHub 전용 pill은 저장소, 각 프로젝트 선택 pill은 단계 목록, 단계 pill은 실제 웹 페이지, GitHub 소스 pill은 파일/폴더로 연결한다. 모든 동적 pill의 GitHub mark는 inline SVG currentColor로 상속한다.
- 원본 GitHub Octicons mark-github-16 (https://github.com/primer/octicons/blob/main/icons/mark-github-16.svg), MIT 고지 `site/assets/github-mark.LICENSE.txt`. GitHub 상표는 GitHub에 귀속된다.
- details/summary의 기본 키보드 조작, 포커스 윤곽선, 텍스트 상태, 48px 이상 높이, 다크 모드, reduced motion 및 forced colors를 고려했다. 고유색 위 글자는 상대휘도로 흰색/검정 중 높은 대비를 선택한다.
- 기존 키오스크 CSS와 페이지 자체는 변경하지 않는다.

## 검증과 인수인계
- 실행 중 동일 모델 함수로 13개 항목을 점검했다: 폴더 그룹, 코레일 호환, 하루결 단계, 자연 정렬/중복 제거, 브랜드색, 전경색 2건, URL 인코딩, 빈 목록, 폴더 제외, 불완전 트리, 상속 키, 비정상 경로 필터. 모두 통과했다.
- 재현: `node --test scripts/project-catalog.test.mjs`. GitHub에서 다시 읽은 모델 및 테스트 소스를 로컬 검증 환경에 복사해 Node.js v22.16.0으로 실행했다. 5개 테스트 모두 통과(실패 0). 환경 DNS 제한으로 git clone은 실패했으며 전체 저장소 체크아웃 검증은 아니다.
- 동시 작업자의 `site/index.html` 변경과 통합 시 기본 링크(특히 하루결 단계)를 모두 보존하고 전용 CSS와 module 로드를 유지한다. GitHub 원격 목록은 main 병합 후 자동으로 발견한다.
- 원격 compare에서 첫 구현 커밋의 7개 파일 변경을 확인했다. 다른 작업 브랜치와의 변경 경로 교집합은 site/index.html 하나다. GitHub 커밋 상태에는 배포 상태가 반환되지 않았다. 실제 브라우저/Cloudflare 배포는 이 격리 작업에서 미검증. GitHub Actions는 추가·실행하지 않는다. 실제 사용자 접근성 전체 충족을 주장하지 않는다.

## 통합 이후 검증
사용자 통합 승인에 따라 PR #1을 병합하고 PR #2와 site/index.html 충돌을 해결했다. 기존 기능과 폴백 링크를 유지하고 하루결의 프로젝트 진입점 및 한글 별칭을 처리하도록 모델을 확장했다. 운영 URL에서 GitHub 목록으로 2개 프로젝트 및 단계별 SVG 링크를 확인했다. 상세 근거는 [통합 개발기](2026-12-04-integration.md)를 참조한다.
