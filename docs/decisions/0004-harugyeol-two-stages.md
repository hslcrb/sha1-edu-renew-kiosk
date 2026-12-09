# 0004 하루결: 식단·운동 기록 UI

2026-12-04, Asia/Seoul. 사용자 지시로 별도 식단·운동·체중 기록 과제의 1단계 초기안과 2단계 시각적 누적 개선안을 추가한다. 기존 코레일 콘텐츠와 배포 설정은 보존한다. 독립 브랜치 ax/harugyeol-two-stages에서 작업하고 main에는 별도 병합 지시 전 직접 반영하지 않는다. 정적 HTML 두 개는 기존 Pages의 site 출력에 맞추고, 동일한 React UI를 Next.js 소스로 별도 보존한다. 실측되지 않은 시간 목표는 성과로 기재하지 않는다. 기록은 서버에 전송하지 않고 각 시안별 localStorage에 저장한다.

후속 결정: 1단계 4개 화면, 2단계 6개 화면을 구성. HWPX는 사용자가 직접 작성한다. Cloudflare Pages만 사용하며 native SHA256 checkout 실패 시 기존 Direct Upload 경로로 배포한다. 격리 브랜치 preview를 제공하며 통합은 별도 지시에 따른다.
