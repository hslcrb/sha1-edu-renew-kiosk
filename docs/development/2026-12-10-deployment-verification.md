# 2026-12-10 배포 검증 보충 기록

## 실제 GitHub 및 Cloudflare 확인
- 변경 원격 커밋: `b38bf65888fa6043aa1af98ceb24b5b54d68beba`
- 저장소: `hslcrb/sha1-edu-renew-kiosk`, `main`. `update_ref`에 이전 HEAD `bae3b4fd5ddf8b34e4b6bce4162392b4c099d360`을 expected SHA로 전달했고 갱신 성공 응답을 확인했다.
- Cloudflare Pages 프로젝트: `edu-renew-kiosk`, Git 소스 `hslcrb/sha1-edu-renew-kiosk`, 배포 브랜치 `main`, 명령 `npm run build`, 출력 `out`.
- 프로덕션 배포 ID: `5657cc3e-ebb4-44e9-a898-d8c8be7b17ec`.
- API에 기록된 배포 소스 SHA: `b38bf65888fa6043aa1af98ceb24b5b54d68beba` (원격 커밋과 일치).
- 배포 단계: `queued`, `initialize`, `clone_repo`, `build`, `deploy` 모두 `success`.
- 배포 URL: https://5657cc3e.edu-renew-kiosk.pages.dev
- 연결된 사용자 도메인: https://edu.kioskrenew.rhee.life
- Cloudflare 빌드 로그에서 커밋 `b38bf65`의 Git 복제와 체크아웃을 확인했다.
- 브라우저 실제 화면, 네트워크의 최종 HTML과 CSS 응답, 테마별 스크린샷, 전체 키보드 및 스와이프의 육안 확인은 이 작업에서 수행하지 않았다. 위의 성공은 Cloudflare API의 Git 자동 빌드 및 배포 성공을 뜻한다.
- 새 크리스마스 컴포넌트와 스타일은 비공개 아이리스의 사용자 소유 소스에서 가져왔으며 아이리스 저장소의 원본을 수정하거나 공개하지 않았다.
