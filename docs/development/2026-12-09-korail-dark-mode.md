# 2026-12-09 코레일 브라우저 자동 다크모드

- 기준: Asia/Seoul, renewal / prototype
- 대상: `hslcrb/sha1-edu-renew-kiosk` main만 사용. 이전 SHA-256 저장소 수정 금지.
- 구현 커밋: `c2cb108b5d97fd7be2d521cb2cee957ed7704be2`
- 관련 기록: [런처 제목·부제](2026-12-09-launcher-paperlogy.md), [서체](2026-12-09-korail-pretendard-gov.md), [Next.js 전환](2026-12-09-next-migration.md)

## 요구와 설계

브라우저 및 OS의 색상 선호도를 CSS `prefers-color-scheme: dark`로 자동 감지하고 변경 시 즉시 반영한다. 별도 테마 버튼, 저장소 또는 JS 상태를 추가하지 않는다. 라이트 모드는 기존 CSS를 유지한다. 런처는 이미 별도의 자동 다크모드를 제공하므로 발권 화면에 한정한다.

## 구현

- `site/assets/kiosk.css`: 키오스크에 한정한 다크 색상 토큰과 네이티브 입력창 `color-scheme: dark`를 적용했다.
- 화면 배경, 역 선택, 날짜, 인원, 열차 목록, 진행 단계, 요약, 결제·발권 상태, 오류·성공, 모달, 포커스, 비활성 및 선택 상태를 포함한다.
- 기존 코레일 청색 정체성을 유지하되 어두운 표면 위 강조 텍스트는 밝은 청색으로 분리한다. 로고는 원본을 변경하지 않고 밝은 배경을 제공한다.
- Korail2007 및 Pretendard GOV, 런처 Paperlogy, 기존 레이아웃과 모의 거래 상태 로직은 변경하지 않는다.
- 고대비 모드의 포커스 및 움직임 감소 선호도도 고려한다.
- Next.js 빌드는 기존 정적 자산 복사 구조를 이용한다. GitHub Actions는 사용하지 않는다.
- `AGENTS.md`의 활성 저장소를 SHA-1 저장소로 갱신했다.

## 검증

원격 main에서 CSS를 다시 읽어 자동 감지 미디어 쿼리, color-scheme, 중괄호 균형을 확인했다. 기존 HTML의 CSS 링크, kiosk-shell 및 kiosk-page 클래스 존재도 확인했다. 이는 소스 수준 검사이며 실제 브라우저에서 테마 전환, 모든 거래 흐름, 대비 수치와 접근성 적합성, 새 Cloudflare 배포는 별도 확인 대상이다.

## Cloudflare 운영 배포 확인

- 확인일: 2026-12-09, Asia/Seoul
- Git 연결: `hslcrb/sha1-edu-renew-kiosk`, `main`, 운영 자동 배포 활성화
- 구현 커밋: `c2cb108b5d97fd7be2d521cb2cee957ed7704be2`
- 운영 배포 ID: `26bb59e1-14f7-4e73-9283-ba4984ab6b5a`
- 운영 배포 완료: 2026-12-09 14:34:13 KST
- Cloudflare API의 canonical_deployment에서 구현 커밋과 deploy success를 확인했다. queued, initialize, clone_repo, build, deploy 전 단계 success.
- 연결 도메인: `edu.kioskrenew.rhee.life`, `edu-renew-kiosk.pages.dev`
- 최초 개발기 커밋 `2578f18d3aa1cbb7b7e95049b3c3f2595e3a6e67`의 후속 자동 배포는 이 확인 시점에 queued 상태였다. 구현 자체의 운영 배포는 이미 성공했다.
- 브라우저에서 실제 색상 전환 및 모든 거래 상태의 시각 검증은 아직 수행하지 않았다.
