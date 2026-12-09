# 2026-12-04 하루결 1·2단계 개발기

## 과제 범위
식단·운동·체중 기록 앱. 이름은 하루결, 카피는 가볍게 기록하는 오늘. 1단계는 최소 프롬프트의 입력 폼, 2단계는 기능을 유지하며 시각적 위계와 빠른 기록을 개선했다. 3단계 이상은 진행하지 않는다.

## 설계
- 1단계: 끼니 선택, 직접 음식 입력, 운동 종류 및 시간, 체중 입력 후 저장과 기록 목록.
- 2단계: 오늘 요약, 끼니 카드, 빠른 기록 칩과 최근 항목, 운동·체중 카드, 인라인 입력, 삭제 후 실행 취소. 과거 날짜 조회/기록. 화면 이동 없이 로컬 저장.
- #05ad43, 흰색, 검정, 회색, 민트. 44px 터치 목표, 명시적 텍스트/아이콘, 다크 모드 및 모션 감소 설정. Pretendard GOV CDN을 우선 사용한다.
- 21st.dev [Activity Card](https://21st.dev/@kokonutd/components/activity-card) 코드 조회 및 [Fitness Bento Grid](https://21st.dev/@abushaidislam7/components/fitness-bento-grid), [Tracker Card](https://21st.dev/@kavikatiyar/components/tracker-card) 메타데이터 참고. 링·카드 배치를 독자 구현했으며 외부 컴포넌트 코드 직접 복제는 하지 않았다.

## 제출과 배포
site/harugyeol/stage-1.html, stage-2.html은 React CDN으로 실행되는 HTML. harugyeol-next에는 동일 React 화면의 Next.js 정적 내보내기 소스. 두 버전은 독립 저장 키를 사용해 비교 실험 시 기록을 섞지 않는다. 실서비스·음식 영양 데이터·클라우드 동기화·의학적 판단은 포함하지 않는다. 네트워크 없이 첫 로드하는 HTML은 CDN 의존으로 동작하지 않을 수 있다.

## 검증 상태
빠른 칩 경로는 클릭 2회(끼니/운동 열기, 항목 선택), 직전 체중 재기록은 열기와 저장 2회. 신규 음식·체중 입력 시간은 값에 따라 달라진다. 3초 및 1초는 목표이며 사용자 실측은 미수행. Next.js 설치·빌드, 브라우저 검증, Cloudflare 배포 상태는 후속 실제 결과로만 기록한다.

## 15시 20분 후속 개선
사용자 추가 지시: 1단계 4개 화면(식단, 운동, 체중, 기록), 2단계 6개 화면(오늘 대시보드, 식단 빠른 기록, 음식 직접 입력, 운동, 체중, 기록). 홈의 인라인 기록을 유지하면서 공통 헤더와 탭으로 화면을 구분한다. 각 화면은 screen 쿼리로 직접 열 수 있다. demo=1은 실제 로컬 기록과 격리된 교육용 예시이며 저장하지 않는다. GOV 폰트 CDN 경로를 공식 배포 계열의 v1.3.8 가변 서브셋으로 교정. 두 HTML의 JS 구문 검사 통과. Cloudflare Git 연동의 64자리 해시 fetch 오류(기존 코레일 때도 발생)를 확인하고 같은 Pages 프로젝트의 Direct Upload preview로 복구했다. Vercel 사용은 사용자 지시에 반하므로 폐기 대상으로 기록하며 추가 배포하지 않는다. HWPX는 사용자 직접 작성으로 범위 제외. 배포 후 390×844 브라우저 렌더링으로 10개 화면을 캡처해 docs/screens에 보존하고 검증 상태를 추가한다.

## Cloudflare 배포 복구와 화면 증적
- Native Git 연동의 clone_repo 실패 로그: fatal: couldn't find remote ref 6a7dbbcac2a07d88779a716242a45132be8cf26efc4091e4ca0c9eabc26c3016; SHA256 커밋을 가진 저장소의 기존 실패 패턴. 기존 코레일 배포도 Direct Upload로 복구된 사실 확인.
- 같은 Pages 프로젝트, 기존 도메인 설정 및 main 보존. 이전 미리보기 ID 0177f51c-0a9b-42d7-a9c7-62060e201406에서 앱 DOM 렌더 확인. 후속 4+6 화면 배포 ID 44574798-6e92-422a-885d-1b49925a60fa, 최신 단계 deploy success.
- 공개 URL: https://ax-harugyeol-two-stages.edu-renew-kiosk.pages.dev/harugyeol/stage-1.html 및 https://ax-harugyeol-two-stages.edu-renew-kiosk.pages.dev/harugyeol/stage-2.html. 고정 배포 URL: https://44574798.edu-renew-kiosk.pages.dev/harugyeol/stage-1.html 및 https://44574798.edu-renew-kiosk.pages.dev/harugyeol/stage-2.html. 기존 사용자 도메인 edu.kioskrenew.rhee.life의 production은 변경하지 않음. 통합 브랜치에서 후속 병합/production 배포 필요.
- Cloudflare Browser Rendering 실제 URL 캡처 10장. 1단계 식단/운동/체중/기록, 2단계 오늘/식단/음식 직접 입력/운동/체중/기록. 390×844, DPR 1, demo=1. 2개 개별 PNG 및 8개 동시 렌더링/무손실 분할 PNG를 docs/screens에 보존. 캡처 지시와 실사용 흐름은 구별한다. 3초/1초 실측과 실제 폰트 face의 로딩 여부, Next.js 빌드 검증은 이 증적과 별개이며 미완료.
- 2단계 제작 지시문은 최초 작성 당시 보존한 `docs/prompts/harugyeol-stage-2.txt` 원문을 유지한다. 이는 사용자 직접 입력 원문이나 별도 AI 호출 기록이 아니라 구현에 사용한 에이전트 자체 설계 지시문이다. 4/6화면 추가는 후속 요구사항으로 본 개발기에 구분 기록.

## 캡처 육안 검수 후 보완
2단계 체중 카드의 .metric button 전역 너비 규칙이 +/- 및 삭제 버튼에도 적용되어 입력 영역이 좁아지고 기록 문자열이 수직으로 줄바꿈되는 현상을 PNG에서 발견했다. 직계 버튼만 100% 너비로 하고 내부 숫자 입력/삭제/칩 컨트롤은 독립 너비를 부여한다. 홈 요약에 최근 체중을 추가해 스크롤 없이 확인할 수 있도록 보강. 수정 후 동일 Cloudflare Pages 배포와 캡처 교체를 수행한다.

## 최종 수정본 배포·재캡처
- 최종 화면 코드 커밋 7db76521edd20ea8f901c6a4dbc4456e86c02e795d7ffbac2f9c673aefe1c611, Cloudflare deployment ID 392bc365-c2e7-4b10-9a58-5814a96a9eee, deploy success. 고정 배포 https://392bc365.edu-renew-kiosk.pages.dev/harugyeol/stage-1.html 및 stage-2.html. 브랜치 별칭 동일.
- 10개 화면을 동일 최종 배포에서 다시 렌더링했다. iframe별 data-screen/data-ready/data-demo, document.fonts.status, 390px viewport 가로 넘침 없음, 체중 입력 폭 100px 초과를 확인한 후 1950×1688 PNG에서 390×844 PNG 10개로 무손실 분리 및 PNG 압축 복원 확인. 기존 사진을 최종 버전으로 교체했다. Next.js 별도 npm 빌드 성공은 확인하지 못했다.

## 최종 실제 브라우저 동작 검증
Cloudflare Browser Rendering에서 고정 배포 https://392bc365.edu-renew-kiosk.pages.dev/harugyeol/stage-2.html 의 동일 출처 iframe으로 1단계 및 2단계를 실제 실행했다. 두 viewport는 390×844이며 demo=1 격리 데이터를 사용했다.

| 검사 | 결과 |
| --- | --- |
| 1단계 운동 탭 이동 및 기록 화면 4건 | 통과 |
| 2단계 식단 바나나 빠른 기록, 실행 취소 | 통과 |
| 2단계 체중 +0.1 kg (65.2→65.3), 저장 | 통과 |
| 2단계 기록 화면 5건 | 통과 |
| demo 데이터 localStorage 미기록 | 통과 |
| 수정된 체중 숫자 입력 실제 너비 | 214 CSS px |
| 두 화면 documentElement.scrollWidth | 각각 390 CSS px |
| 두 화면 Pretendard GOV Variable 우선 CSS 및 로딩된 GOV font face | 확인 |

기록 3초 및 확인 1초는 사용자 대상 실측을 실시하지 않은 설계 목표이며 검사 결과로 시간을 보장하지 않는다. HWPX 직접 작성은 사용자 담당. Vercel 배포는 사용하지 않는다. 이번 결과는 Cloudflare Pages 정적 React HTML의 동작 확인이며 별도 Next.js npm build 성공을 뜻하지 않는다. 생산 도메인과 main 변경은 통합 담당자의 병합 결정까지 보류한다.

## 통합 이후 운영 전환
사용자 통합 승인 후 PR #1 및 #2를 병합했다. 실제 운영 도메인 https://edu.kioskrenew.rhee.life/harugyeol/ 에서 두 단계로 진입 가능하다. 기존 고정 preview의 10장 이미지 및 원래 소스 blob을 보존했다. 자세한 배포 및 주소 정규화 결과는 [통합 개발기](2026-12-04-integration.md)와 [한글 URL 개발기](2026-12-04-korean-route.md)를 참조한다.
