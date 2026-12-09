# 2026-12-09 · SHA-1 이전 및 런처 링크 전환

## 저장소와 배포

기존 `hslcrb/edu-renew-kiosk`의 SHA-256 main `6a41114229c80b622630de040383ba1ab4b22e335398975cfe00a8dc3fe9ef62`는 Cloudflare Pages에서 Git ref를 가져오는 단계에서 실패했다. 새 `hslcrb/sha1-edu-renew-kiosk`에 Git을 새로 초기화하고, 원본 main의 파일 101개를 바이트와 모드까지 동일하게 복제했다. 원본 브랜치와 작업 중 브랜치는 기존 저장소에 보존했다.

기존 Pages 프로젝트와 도메인, 운영 브랜치 main, `npm run build` 및 출력 `out`은 유지하고 GitHub 저장소만 바꿨다. 파일 트리를 그대로 유지한 `ee768b4a0a656bf344c06639ecdf19ef130784b6` 푸시에서 Cloudflare가 자체 빌드를 시작하여 운영 배포까지 성공했다. GitHub Actions는 사용하지 않았다.

## 사이트 링크

런처의 상단 GitHub 버튼, 프로젝트별 소스 경로와 목록 조회 Git Trees API를 새 저장소로 통일했다. 기존 세션에 남은 이전 저장소 목록을 재사용하지 않도록 캐시 키를 저장소별로 구분한다. 이전에 작성된 개발기와 출처 링크는 사실관계 보존을 위해 수정하지 않았다.

## 검증

- Next.js 16.5.0 정적 출력 6개 경로 빌드 통과.
- Chromium 390px에서 GitHub 목록 API 성공과 실패를 각각 재현했다. 두 경우 모두 새 목록 API만 호출했고, 이전 세션의 목록은 읽지 않았다. 헤더·코레일 개별 파일·하루결 디렉터리의 GitHub 링크 3개가 모두 새 저장소였다.
