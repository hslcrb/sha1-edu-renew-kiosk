# 2026-12-04 한글 프로젝트 주소 정규화 실험 개발기

## 목적
사용자가 영문 프로젝트 ID harugyeol을 한글 /하루결로 입력해도 기존 운영 도메인에서 같은 프로젝트를 열도록 요청했다. 새 도메인이나 배포 프로젝트를 만들지 않고 기존 Cloudflare Pages를 사용했다. 영문 주소 /harugyeol/을 정식 canonical로 유지한다.

## 설계와 구현
- site/harugyeol/index.html: 두 단계 시안을 선택하는 프로젝트 진입점, canonical 링크 설정.
- site/_redirects: 한글 및 UTF-8 퍼센트 인코딩의 정확 일치/하위 경로 splat 규칙을 영문 경로로 302 리디렉션하도록 선언.
- site/하루결/index.html: 별칭 정적 fallback, location.replace로 쿼리/해시 보존. JS 불가 시 meta refresh 또는 직접 링크 제공.
- site/assets/project-catalog.mjs: 한글 별칭 폴더는 목록에서 제외하고 정식 하루결 landing은 시안 수에서 제외한다. 기존 폴더 탐색과 두 단계 링크는 유지한다.
- Cloudflare의 clean URL 처리로 .html 요청은 실제 브라우저 주소에서 확장자 없는 경로로 바뀔 수 있다. 두 형식의 링크 모두 같은 HTML에 도달한다.

## 실험 조건 및 결과
2026-12-04, 운영 https://edu.kioskrenew.rhee.life/ , Cloudflare deployment 0094d961-eecf-46f8-a88a-e5540e2c2d51, source b0bcdf91a4ec3345327d4ffe4b9da4dbc5f08b4de1b8ae79917cd6149ab380ab. Cloudflare Browser Rendering으로 동일 출처 iframe navigation 및 브라우저 fetch의 실제 최종 URL/HTTP status/redirected를 검사했다.

| 입력 | 최종 주소 | 검증 |
| --- | --- | --- |
| /harugyeol | /harugyeol/ | 브라우저 이동 성공 |
| /harugyeol/ | /harugyeol/ | HTTP 200, redirected=false |
| /하루결 | /harugyeol/ | HTTP 200, redirected=true |
| /%ED%95%98%EB%A3%A8%EA%B2%B0 | /harugyeol/ | 브라우저 이동 성공 |
| /하루결/?from=alias | /harugyeol/?from=alias | HTTP 200, redirected=true |
| /하루결/?from=alias#test | /harugyeol/?from=alias#test | iframe 최종 URL 확인 |
| /하루결/stage-2.html?screen=weight&demo=1 | /harugyeol/stage-2?screen=weight&demo=1 | HTTP 200, redirected=true |

최종 영문 프로젝트 페이지에서 제목 하루결 및 stage-1.html, stage-2.html 링크가 모두 존재한다. 루트 런처는 하루결을 한 번만 표시하고 2개 시안으로 센다. 브라우저 fetch에서 redirected=true가 확인됐으므로 운영 환경에서는 단순 JS fallback뿐 아니라 HTTP 리디렉션으로 동작했다. 중간 응답 코드 자체는 브라우저 fetch follow 때문에 따로 실측하지 않았고 _redirects의 설정값은 302다.

## 제약
이번 실험은 하루결 별칭에 대한 명시적 매핑이다. 모든 신규 프로젝트의 한글 이름 자동 별칭 생성이나 범용 음역은 구현하지 않았다. 향후 별칭을 추가할 때 중복·충돌 검토와 실제 운영 URL 검증이 필요하다. DNS나 다른 프로젝트의 기존 경로는 바꾸지 않았다.
