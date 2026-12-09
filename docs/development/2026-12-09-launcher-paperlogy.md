# 2026-12-09 프로젝트 런처 제목·부제 개선

- 기준: Asia/Seoul, renewal / prototype
- 대상: Cloudflare Pages 연결 저장소 `hslcrb/sha1-edu-renew-kiosk`, main
- 이전 기록: [동적 런처](2026-12-04-dynamic-project-launcher.md), [코레일 서체](2026-12-09-korail-pretendard-gov.md), [Next.js 전환](2026-12-09-next-migration.md)

## 요구 및 원인

프로젝트 선택 pill에서 제목을 크게 표시하고 작은 부제를 오른쪽에 나란히 두도록 변경한다. 기존 CSS는 strong과 small에 display:block을 적용해 두 줄로 배치했다. 현재 Cloudflare 프로젝트의 Git 소스는 SHA-1 저장소 main이며, 기존 SHA-256 저장소는 이번 수정 대상에서 제외한다.

## 구현

- `site/assets/project-launcher.css`: 동적 .project-copy 및 정적 fallback 링크의 텍스트 영역에 flex와 align-items:baseline을 적용한다. 외부 pill은 기존 중앙 정렬을 유지한다. 제목은 Paperlogy ExtraBold 800, 20~26px, 부제는 기존 Pretendard GOV 계열 13px로 구분한다. 좁은 화면에서는 제목 17~20px, 부제 11px, 간격 8px로 축소하고 부제 줄바꿈을 허용한다. 매우 긴 제목·부제나 확대 조건에서는 가로 넘침을 피하기 위한 줄바꿈을 허용한다.
- `site/index.html`: 정적 코레일 링크 제목과 부제를 동적 목록의 '다음역, 수원' 및 '코레일 승차권 키오스크'와 일치시킨다. 경로 및 링크 동작은 유지한다.
- Paperlogy는 [눈누](https://noonnu.cc/font_page/1456)에서 제공하는 버전 고정 WOFF2 CDN을 사용하며 font-display:swap과 대체 서체를 지정한다. 원본 폰트 파일의 수정·재배포는 하지 않는다. [제3자 고지](../../THIRD_PARTY_NOTICES.md)에 출처와 OFL 조건을 추가한다.

## 범위

코레일 발권 화면의 기존 Korail2007, Pretendard GOV, 하루결 앱 내부, 동적 카탈로그 로직, 테마 색상, hover, GitHub 아이콘, 버튼 링크 및 Next.js 빌드 구성을 변경하지 않는다. GitHub Actions는 사용하지 않는다.

## 검증

수정 전 실제 동적 렌더링 코드가 strong 및 small을 .project-copy 안에 배치하는 구조와 정적 링크의 span 구조를 확인했다. 변경된 CSS는 두 구조에 각각 적용된다. Cloudflare 설정에서 SHA-1 main, npm run build, out 및 기존 자동 배포 성공을 확인했다. 본 변경의 원격 반영 및 실제 새 배포 상태는 별도 검증 대상이며, 브라우저의 픽셀 단위 기준선, 확대 및 CDN 렌더링은 직접 확인하지 않았다.
