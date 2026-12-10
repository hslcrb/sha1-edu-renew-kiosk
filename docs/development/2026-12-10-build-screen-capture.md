# 2026-12-10 빌드 자동 렌더링 및 HWPX 격자 맞춤 PNG

- Cloudflare Pages의 기존 npm run build 마지막에 build:screenshots를 추가한다. GitHub Actions 및 수동 캡처를 사용하지 않는다.
- 설치되어 있는 Chromium을 우선 사용하고 없는 Linux 빌드 환경에서는 @sparticuz/chromium을 사용한다. Playwright/Puppeteer는 설치하지 않는다. Node 내장 WebSocket으로 CDP를 호출하여 실제 방금 생성된 단일 HTML을 로컬 서버에서 렌더링한다. 이전 production을 캡처하지 않는다.
- 하루결 초기안 4개 및 개선안 6개, 코레일 11개 화면의 정상/오류/처리 중 상태를 캡처한다. 가상 데이터만 사용한다. 폰트, 이미지, 화면 준비를 확인하고 전체 콘텐츠 높이까지 캡처한다.
- 원본 HWPX 두 서식의 표 XML을 확인했다. 셀 너비 26647 HWPUNIT, 좌우 여백 각 510. 가장 작은 셀 높이 21107, 상하 각 141. 96dpi에서 내부 341.69×277.67px이다. 여백을 고려해 제출용 PNG 최대 336×264px로 정하고 원본 캡처를 비율 유지 축소한다. 원본과 축소본 모두 보관한다. 삽입 앱의 자동 확대 여부는 별도다.
- out/screenshots/에 파일명 컨벤션과 화면 번호를 사용한 PNG 및 -original PNG, manifest.json(크기, SHA-256, URL, 빌드 커밋)을 만든다. 검증 실패 시 빌드를 중단하여 누락된 이미지를 정상 배포로 간주하지 않는다. 기존 앱 소스와 UI는 변경하지 않는다.

실제 Cloudflare 빌드 및 배포 PNG 검증은 별도 확인 후 기록한다.

## 실제 빌드 및 운영 서버 검증

- 코드 커밋 d75f59905012b088d7d03d2a5f5fbf33de5d755e의 자동 배포 ID b63ae9be-130b-4aea-8f1c-551b3b574287: 2026-12-10 12:05:50 KST 성공.
- Cloudflare 로그에서 npm run build:screenshots 및 실제 21개 화면의 캡처 성공, 원본과 제출용 PNG 21쌍 검증을 확인했다.
- 사용자 도메인 /screenshots/manifest.json에서 해당 빌드 커밋 일치 확인. 등록 화면은 코레일 v0 11개, 하루결 v0 4개, 하루결 v1 6개이다.
- 운영 서버에서 원본 및 축소본 PNG 42개를 모두 요청했다. HTTP 200, PNG 시그니처, IHDR 너비/높이, manifest의 원본 및 제출본 치수 일치 여부를 검증했고 모두 통과했다. 제출본 최대 실제 너비 336px, 높이 264px이다. 코레일 제출본은 336×233px, 하루결 제출본은 최대 높이 264px에서 종횡비에 맞춰 너비를 결정했다.
- 실제 제출 한글 문서 편집기에서 자동 확대 없이 삽입되는지는 별도 검증이다. 기존 문서나 앱 디자인을 수정하지 않았다. 새 화면 종류가 추가되면 캡처 계획 및 기대 개수를 갱신해야 한다.
- 생성 목록: https://edu.kioskrenew.rhee.life/screenshots/manifest.json
