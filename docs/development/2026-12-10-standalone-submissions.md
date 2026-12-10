# 2026-12-10 제출용 단일 HTML 내보내기

## 요청과 범위

학교 제출은 HTML 파일 단위로 해야 하므로, 코레일과 하루결을 각각 하나의 자급형 HTML로 제공한다. 코레일의 발권 단계와 하루결의 랜딩, 초기안 4개 화면 및 개선안 6개 화면은 별도 HTML 또는 JS/CSS 파일을 요구하지 않는다. 기존 운영 사이트 및 Next.js TSX 소스를 유지하고 동일 소스에서 제출 파일을 생성한다.

## 구현

- `scripts/build-submissions.mjs`: esbuild에서 React 및 React DOM, 기존 프로젝트 TS/TSX와 모의 발권 모델을 브라우저 IIFE 번들로 묶고 HTML 내부 script에 삽입한다. Next Head만 제출 빌드 전용으로 치환하며 기존 컴포넌트와 CSS는 유지한다.
- 코레일: 기존 CSS와 사용자 제공 로고 SVG 및 KORAIL2007 서체를 데이터 URL로 삽입한다. Pretendard GOV는 고정 버전 1.3.9 가변 WOFF2를 포함한다. 운영 사이트는 static subset CSS를 사용하므로 가변 글꼴의 렌더링 차이는 있을 수 있다.
- 하루결: 랜딩, 1/2단계와 모든 하위 화면을 동일 HTML에 넣는다. 해시로 시안과 화면을 선택하고 랜딩 및 단계용 CSS를 전환한다. Pretendard GOV 1.3.8 WOFF2를 내장한다. 기기 내 기록 및 모의 시연 기능은 유지한다. file URL에서 브라우저가 저장소를 제한하는 경우 기존 저장 오류 안내가 동작한다.
- HTML에는 프로젝트 라이선스, React 관련 MIT 라이선스, Pretendard GOV OFL 및 코레일 원본 자산 권리 고지를 포함한다. 원본 브랜드·폰트 파일은 변경하지 않는다.
- 외부 네트워크 연결을 금지하는 CSP를 추가하고 외부 CSS, JS, 이미지 및 폰트 요청이 없도록 빌드에서 검사한다. 파일 크기와 SHA-256을 기록하며 Pages의 단일 파일 제한보다 작아야 한다.
- `package.json`: 기존 Next 빌드 및 정적 export 검증 후 제출용 빌드를 수행한다. GitHub Actions는 사용하지 않는다.
- `pages/index.tsx`: 프로젝트별 제출용 HTML 다운로드 링크를 추가한다.

## 결과 파일

- `out/submission/korail.html` : https://edu.kioskrenew.rhee.life/submission/korail.html
- `out/submission/harugyeol.html` : https://edu.kioskrenew.rhee.life/submission/harugyeol.html

두 파일은 다른 폴더나 별도 라이브러리를 동봉하지 않고 브라우저에서 열도록 설계했다. 배포 산출물은 저장소의 생성 스크립트로 재현한다. 실제 열기, 단계 전환, 네트워크 독립 여부는 배포 후 별도 검증한다. 생성 성공과 로컬 file URL 테스트 결과는 구분해서 보고한다.

## 최초 빌드 실패와 보정

커밋 `f6120013`의 Cloudflare 빌드는 실패했으며 공개 API 로그에는 일반 실패 문구만 있어 정확한 원인은 확정할 수 없었다. 불필요한 대용량 폰트 npm 패키지 2개의 설치를 제거하고, 고정 태그의 원본 WOFF2 2개만 빌드 시 가져오도록 변경했다. 원본 Git blob 해시를 확인하고 OFL 원문을 저장소에 보존한다. 각 제출 파일에는 해당 앱이 사용하는 하나의 서체 이름으로만 삽입해 중복 데이터도 제거했다. 실행 시 네트워크 요청은 필요하지 않다.
