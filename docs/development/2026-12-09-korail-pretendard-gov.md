# 2026-12-09 코레일 타이포그래피 개선

- 기준: Asia/Seoul, renewal / prototype
- 대상: `site/kiosk-01.html`
- 구현 커밋: `220ca77332fa9eb83c14478ea71c35429be393e9ae9aa02b676152510c66bf25`

## 변경

사용자 요청에 따라 시스템 기본 서체를 Pretendard GOV로 교체했다. KRDS 개발자 안내의 v1.3.9 정적 다이나믹 서브셋 CDN을 사용한다. 기존 Korail2007 제목의 우선순위와 원본 TTF는 유지하고 미지원 글리프에는 Pretendard GOV를 우선 적용한다. 기존 버튼·입력의 상속 규칙, 굵기, 크기, 레이아웃과 기능은 변경하지 않았다. 공통 런처와 하루결은 변경하지 않았다.

공통 CSS 직접 수정 요청이 연결 오류로 실패하여 코레일 HTML에서만 기존 CSS 뒤에 폰트 선언을 적용하는 방식으로 반영했다. CDN 차단 시 기존 시스템 폰트로 대체된다.

## 출처

- https://www.krds.go.kr/html/site/outline/outline_03.html
- https://github.com/orioncactus/pretendard
- Pretendard GOV: SIL Open Font License 1.1, 외부 CDN 사용, 폰트 원본 미변경.

## 검증

GitHub main의 HTML 변경 커밋 성공 응답을 확인했다. 기존 CSS의 Korail2007 제목 선언 및 버튼·입력 상속 규칙을 확인했다. 실제 브라우저 렌더링, CDN 로딩, Cloudflare 배포와 도메인 반영은 별도 검증 대상이다. GitHub Actions는 사용하지 않았다.
