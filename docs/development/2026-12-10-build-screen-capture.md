# 2026-12-10 빌드 자동 렌더링 및 HWPX 격자 맞춤 PNG

- Cloudflare Pages의 기존 npm run build 마지막에 build:screenshots를 추가한다. GitHub Actions 및 수동 캡처를 사용하지 않는다.
- 설치되어 있는 Chromium을 우선 사용하고 없는 Linux 빌드 환경에서는 @sparticuz/chromium을 사용한다. Playwright/Puppeteer는 설치하지 않는다. Node 내장 WebSocket으로 CDP를 호출하여 실제 방금 생성된 단일 HTML을 로컬 서버에서 렌더링한다. 이전 production을 캡처하지 않는다.
- 하루결 초기안 4개 및 개선안 6개, 코레일 11개 화면의 정상/오류/처리 중 상태를 캡처한다. 가상 데이터만 사용한다. 폰트, 이미지, 화면 준비를 확인하고 전체 콘텐츠 높이까지 캡처한다.
- 원본 HWPX 두 서식의 표 XML을 확인했다. 셀 너비 26647 HWPUNIT, 좌우 여백 각 510. 가장 작은 셀 높이 21107, 상하 각 141. 96dpi에서 내부 341.69×277.67px이다. 여백을 고려해 제출용 PNG 최대 336×264px로 정하고 원본 캡처를 비율 유지 축소한다. 원본과 축소본 모두 보관한다. 삽입 앱의 자동 확대 여부는 별도다.
- out/screenshots/에 파일명 컨벤션과 화면 번호를 사용한 PNG 및 -original PNG, manifest.json(크기, SHA-256, URL, 빌드 커밋)을 만든다. 검증 실패 시 빌드를 중단하여 누락된 이미지를 정상 배포로 간주하지 않는다. 기존 앱 소스와 UI는 변경하지 않는다.

실제 Cloudflare 빌드 및 배포 PNG 검증은 별도 확인 후 기록한다.
