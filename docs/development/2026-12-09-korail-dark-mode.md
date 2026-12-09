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

## 운영 브라우저 직접 검증

Cloudflare Browser Rendering으로 사용자 도메인의 `/kiosk-01.html`을 열었다. 최종 경로는 `/kiosk-01`, body class는 `kiosk-page`이며 `__NEXT_DATA__`, `/_next/static/`, Next.js 빌드 ID `6qCkn3RCQMJf8sPEsYKJt`, 페이지 `/[...route]`를 확인했다. `assets/kiosk.css`가 실제 로드되며 다크 관련 미디어 규칙은 3개다. 검사 브라우저는 `matchMedia('(prefers-color-scheme: dark)').matches`가 false였고 화면 배경은 rgb(255, 255, 255)였다. 브라우저의 CSSOM에서 다크 미디어 규칙을 일시적으로 활성화하는 검사에서는 rgb(23, 38, 53) 및 color-scheme dark로 바뀌었다. 이 검사는 서버나 소스를 변경하지 않는다. 역 선택 버튼 6개 렌더링도 확인했다. 실제 사용자 기기의 시스템 설정 또는 다크 선호도는 확인하지 않았다.

Next.js 구현은 `src/project-page.jsx`에서 생성된 HTML 카탈로그, `dangerouslySetInnerHTML` 및 기존 스크립트 실행을 사용하는 Pages Router 호환 방식이다. Next.js 정적 산출물이라는 사실과 완전한 React 컴포넌트 및 상태 관리 재작성은 구분해야 한다. 전체 네이티브 전환을 완료했다고 주장하지 않는다. 다른 경로의 직접 검증은 브라우저 API 429 제한으로 최초 시도에서 미완료다.

### 전체 공개 경로 재확인

429 제한 이후 단일 브라우저 세션에서 동일 출처 fetch 및 DOMParser로 5개 페이지의 실제 응답 HTML을 검사했다. `/`, `/kiosk-01.html`, `/harugyeol/`, `/harugyeol/stage-1.html`, `/harugyeol/stage-2.html` 모두 HTTP 200, `__NEXT_DATA__`와 `/_next/static/` 존재, 동일한 빌드 ID `6qCkn3RCQMJf8sPEsYKJt`를 확인했다. 이 검사는 모든 화면의 React 네이티브 구현이나 사용자 상호작용 검증을 의미하지 않는다. 최초 429로 미완료였던 산출물 확인은 이 방식으로 완료했다.
