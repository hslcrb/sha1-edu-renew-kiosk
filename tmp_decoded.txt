# 하루결 UI 화면 캡처 (총 10장)

2026-12-04 Asia/Seoul. Cloudflare Pages `edu-renew-kiosk`의 실제 Direct Upload preview에서 렌더링. 원본 코드 커밋 `7db76521edd20ea8f901c6a4dbc4456e86c02e795d7ffbac2f9c673aefe1c611`, 배포 ID `392bc365-c2e7-4b10-9a58-5814a96a9eee`, 배포 성공 확인. 캡처는 브라우저 viewport 390×844 CSS px, DPR 1, `demo=1`의 가상 데이터. 실제 건강정보는 포함되지 않는다. 최종 캡처는 동일 배포 URL의 10개 iframe을 동시에 렌더링한 1950×1688 PNG에서 각각 390×844 영역을 무손실 분리했다. 모든 프레임에서 가로 넘침 없음 및 체중 입력 폭 100px 초과를 DOM으로 확인한 후 캡처했다. 앱의 data-ready/data-demo/data-screen과 브라우저 fonts.status를 기다린 뒤 렌더링했다. 모바일 viewport가 기준이므로 스크롤 영역의 하단은 화면 캡처에 포함되지 않을 수 있다.

- [1단계 배포](https://ax-harugyeol-two-stages.edu-renew-kiosk.pages.dev/harugyeol/stage-1.html)
- [2단계 배포](https://ax-harugyeol-two-stages.edu-renew-kiosk.pages.dev/harugyeol/stage-2.html)
- [제작 지시문](../prompts/harugyeol-stage-2.txt)

| 화면 | 실제 배포에서 열기 | PNG |
| --- | --- | --- |
| stage-1 식단 입력 | [시연](https://392bc365.edu-renew-kiosk.pages.dev/harugyeol/stage-1.html?screen=meal&demo=1) | [01-meal.png](stage-1/01-meal.png) |
| stage-1 운동 입력 | [시연](https://392bc365.edu-renew-kiosk.pages.dev/harugyeol/stage-1.html?screen=exercise&demo=1) | [02-exercise.png](stage-1/02-exercise.png) |
| stage-1 체중 입력 | [시연](https://392bc365.edu-renew-kiosk.pages.dev/harugyeol/stage-1.html?screen=weight&demo=1) | [03-weight.png](stage-1/03-weight.png) |
| stage-1 기록 조회 | [시연](https://392bc365.edu-renew-kiosk.pages.dev/harugyeol/stage-1.html?screen=history&demo=1) | [04-history.png](stage-1/04-history.png) |
| stage-2 오늘 대시보드 | [시연](https://392bc365.edu-renew-kiosk.pages.dev/harugyeol/stage-2.html?screen=home&demo=1) | [01-home.png](stage-2/01-home.png) |
| stage-2 식단 빠른 기록 | [시연](https://392bc365.edu-renew-kiosk.pages.dev/harugyeol/stage-2.html?screen=meal&demo=1) | [02-meal.png](stage-2/02-meal.png) |
| stage-2 음식 직접 입력 | [시연](https://392bc365.edu-renew-kiosk.pages.dev/harugyeol/stage-2.html?screen=food&demo=1) | [03-food.png](stage-2/03-food.png) |
| stage-2 운동 빠른 기록 | [시연](https://392bc365.edu-renew-kiosk.pages.dev/harugyeol/stage-2.html?screen=exercise&demo=1) | [04-exercise.png](stage-2/04-exercise.png) |
| stage-2 체중 조절 및 기록 | [시연](https://392bc365.edu-renew-kiosk.pages.dev/harugyeol/stage-2.html?screen=weight&demo=1) | [05-weight.png](stage-2/05-weight.png) |
| stage-2 기록 모아보기 | [시연](https://392bc365.edu-renew-kiosk.pages.dev/harugyeol/stage-2.html?screen=history&demo=1) | [06-history.png](stage-2/06-history.png) |

## 1단계 (4장)
### 식단 입력
![식단 입력](stage-1/01-meal.png)

### 운동 입력
![운동 입력](stage-1/02-exercise.png)

### 체중 입력
![체중 입력](stage-1/03-weight.png)

### 기록 조회
![기록 조회](stage-1/04-history.png)

## 2단계 (6장)
### 오늘 대시보드
![오늘 대시보드](stage-2/01-home.png)

### 식단 빠른 기록
![식단 빠른 기록](stage-2/02-meal.png)

### 음식 직접 입력
![음식 직접 입력](stage-2/03-food.png)

### 운동 빠른 기록
![운동 빠른 기록](stage-2/04-exercise.png)

### 체중 조절 및 기록
![체중 조절 및 기록](stage-2/05-weight.png)

### 기록 모아보기
![기록 모아보기](stage-2/06-history.png)
