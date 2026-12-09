# Next.js 정적 전환

2026-12-09, Asia/Seoul

기존 런처·코레일·하루결 HTML을 원본으로 보존하고 빌드 시 Next.js Pages Router 경로로 변환한다. 기존 DOM 및 스크립트를 유지하는 호환 단계이며 React 컴포넌트 단위 재작성은 아니다. Next.js 16.5.0, React 19.2.0, 정적 export를 사용한다. 기존 자산, .html 주소, 폴더 index 및 한글 리디렉션은 후처리로 보존한다. Cloudflare main Git 연동을 사용하고 Actions는 추가하지 않는다. 빌드 검증은 모든 생성 경로에 Next 데이터가 포함되는지 검사한다. 실제 배포와 브라우저 동작은 별도로 확인한다.

## Cloudflare 확인 결과

Cloudflare Pages `edu-renew-kiosk`의 실제 설정을 `npm run build`, `out`, Node.js 22로 변경했다. GitHub main 자동 배포와 기존 도메인 연결을 유지했다.

검증 대상 커밋: `bd6ed7866cf120e9e0dc6064e82ee7760fefc3c5001e8b60fe5b46b6e035ff5c`.
배포 ID: `266e2540-f699-4d1d-b7b5-1d49d074c11c`.
실제 결과: clone_repo failure. 로그는 `fatal: couldn't find remote ref`와 해당 전체 커밋 SHA를 표시했다. Next 컴파일은 시작하지 않았으므로 빌드 성공 및 렌더링을 주장하지 않는다. SHA-256 참조 가져오기 오류의 구체 원인은 미확정이다. 기존 성공 배포 `b0bcdf91a4ec3345327d4ffe4b9da4dbc5f08b4de1b8ae79917cd6149ab380ab`는 운영 상태를 유지한다.
