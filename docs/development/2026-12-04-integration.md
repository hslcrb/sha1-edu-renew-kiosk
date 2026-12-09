# 2026-12-04 두 에이전트 작업 통합 개발기

## 통합 승인 및 원본 보존
사용자가 두 에이전트의 작업을 모두 손실 없이 병합하고 열린 PR을 정리하며 기존 Cloudflare 운영 도메인에서 프로젝트별 경로를 제공하도록 지시했다.
- 공통 시작점: 2fb7ea8a3d09aee87447e8c30a88ea85189d8e95c28f4797cfc5cfd8f1f6ca91
- 동적 런처 원본: 6111f1eae5d2347a55c3f99af7fa8b2f670db55ed7fd9255ba8322a3514bbe69 (PR #1)
- 하루결 원본: 0ea4ba1ae8254a75338c80e614cb630925e015a13f297954b2893058608d9175 (PR #2)
- 변경 경로 교집합은 site/index.html 한 개. PR #1의 런처를 기반으로 PR #2의 폴더 및 단계 기본 링크를 Octocat SVG와 함께 복원한다. 두 부모가 있는 통합 커밋으로 원래 이력을 보존한다. 하루결의 변경된 27개 중 site/index.html 외 파일은 원래 blob으로 복사한다.

## 주소와 UX
정식 프로젝트 주소 /harugyeol/ (프로젝트 시안 선택)와 /harugyeol/stage-1.html, /harugyeol/stage-2.html. 실험용 /하루결은 URL 인코딩 여부와 관계없이 정식 영문 경로로 정규화하도록 Pages _redirects와 정적 별칭 폴더의 안전한 fallback을 구성한다. alias는 동적 목록에서 제외한다. 하루결 index는 별도의 시안으로 세지 않으며, 두 단계와 프로젝트 열기 링크를 별도로 제공한다. GitHub API 실패 시에도 체크인된 코레일 및 하루결 링크가 남는다. 기존 코레일 코드, HWPX, 캡처 10장, 기존 개발기, 프롬프트, Next.js 소스는 삭제하지 않는다.

## 배포 원칙
GitHub Actions 및 Vercel을 사용하지 않는다. 기존 Cloudflare Pages 프로젝트의 Git checkout에서 확인된 64자리 SHA 참조 오류에 대비해 정확한 main tree의 site 파일을 직접 업로드한다. 최종 배포와 브라우저 검증 결과는 후속 기록으로 추가한다.

## 통합 완료 및 검증 증거 (2026-12-04, KST)

| 작업 | 결과 |
| --- | --- |
| PR #1 동적 런처 | 15:35:23 병합, c4f8a39bddc01f837aea4c0d9e0e2e0d42beaccb6332ff92bec4c6bc421d122a |
| 두 부모를 갖는 충돌 해결 커밋 | fae539feb4203c5ec93507bc83f875846b272ee808035c2ac358ee675f2812ab |
| PR #2 하루결 + 통합 | 15:37:07 병합, b0bcdf91a4ec3345327d4ffe4b9da4dbc5f08b4de1b8ae79917cd6149ab380ab |
| 열린 PR | 0개, 두 PR 모두 closed 및 merged_at 확인 |
| 양쪽 원본 파일 경로 유실 | 0개 |
| 하루결 스크린샷 | 10개, 원본 blob 유지 |
| 런처 모델 테스트 | 기존 5개 + 한글 별칭/landing 분리 1개, 총 6개 통과 |
| Cloudflare 운영 배포 | 0094d961-eecf-46f8-a88a-e5540e2c2d51, 15:38:06 KST deploy success |

### 손실 확인 방법
두 원본 브랜치의 recursive Git tree를 통합 main tree와 경로 및 blob SHA로 비교했다. 양쪽 원본에 존재하던 파일 중 누락은 0개다. 상대 에이전트 기준에서 달라진 파일은 README.md, scripts/project-catalog.test.mjs, site/assets/project-catalog.mjs, site/assets/project-launcher.css, site/assets/project-launcher.mjs, site/index.html이며 모두 경로 보존과 의도된 통합 수정이다. 하루결 브랜치 기준 차이는 README.md, THIRD_PARTY_NOTICES.md(상대 에이전트의 추가 고지), site/index.html이다. 두 단계 HTML, Next.js 소스, 프롬프트, 기존 개발기, HWPX 및 10개 PNG는 원본 blob이 일치한다. 변경 이력은 병합 커밋으로 보존했다.

### 배포 방법과 검증
Cloudflare Pages 기존 프로젝트 edu-renew-kiosk에 main의 site/ 스냅샷을 Direct Upload했다. 정적 파일 15개와 별도 _redirects 설정을 게시했으며 GitHub Actions 또는 Vercel은 사용하지 않았다. 운영 별칭 https://edu.kioskrenew.rhee.life 및 불변 배포 https://0094d961.edu-renew-kiosk.pages.dev 를 확인했다. Cloudflare Browser Rendering에서 운영 루트가 GitHub main 트리로부터 정확히 2개 프로젝트를 표시하며 코레일 1개 시안, 하루결 2개 시안을 인식하는 것을 확인했다. 프로젝트 summary, 단계 링크, 저장소 링크에 SVG GitHub mark가 존재한다. 하루결 프로젝트 열기는 /harugyeol/이고 단계 링크는 두 HTML이다. 코레일 화면 제목과 h1, 하루결 두 단계 React 렌더링을 실제 브라우저에서 확인했다. 런처 ES module HTTP 200 application/javascript, KORAIL2007.ttf HTTP 200 font/ttf 확인.

한글 URL 후속 실험은 [별도 개발기](2026-12-04-korean-route.md)에 기록한다. Next.js 소스 보존과 정적 React HTML 운영 배포는 별개이며 Next.js npm 빌드는 이 통합 과정에서 수행하지 않았다. 운영 배포는 위 소스 커밋을 기준으로 하며 이후 문서 전용 커밋은 site/ 내용을 변경하지 않는다.
