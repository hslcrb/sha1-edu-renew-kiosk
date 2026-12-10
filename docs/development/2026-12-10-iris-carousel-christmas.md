# 2026-12-10 첫 페이지 아이리스 스타일 및 캐러셀 이식

- 기준: 2026-12-10 Asia/Seoul
- 작업 대상: `hslcrb/sha1-edu-renew-kiosk`, `main`
- 참조: 비공개 `hslcrb/iris-the-private`의 실제 `src/directory`와 계절용 UI 컴포넌트
- 사용 도구: GitHub 저장소 파일 읽기/쓰기, 21st.dev 캐러셀 카탈로그 검색 및 컴포넌트 소스 확인, Cloudflare Pages 프로젝트/배포 API
- 수정 범위: 런처 `/` 전용. 코레일 발권 화면과 하루결 페이지는 수정하지 않음.

## 설계 요구와 근거

기존 첫 화면은 세로 방향 `details/summary` 버튼 나열이었다. 사용자는 같은 프로젝트를 첫 페이지에서 캐러셀로 훑되 비공개 아이리스의 디렉터리 메인 시각 스타일과 크리스마스 계절 화면을 그대로 가져오도록 요청했다.

아이리스 원본 `src/directory/main.tsx`, `directory.css`, `theme.css`, `theme.ts`, `ui/christmas-village.tsx`, `christmas-bear.tsx`, `village-art.tsx`, `village-snow.tsx`, `christmas-village.css`를 직접 읽었다. 아이리스 원본은 무채색·중앙 정렬·굵지 않은 큰 제목·상징색 비주얼·둥근 면과 테마 전환으로 구성된다. 크리스마스는 짙은 숲 배경, 크림 글자, 핑크 선택색, 시계탑·목조 주택·곰 SVG와 캔버스 눈, 75초 적설을 사용한다. 참조 저장소의 보안 정책 및 비공개 배포 설정은 이식하지 않았다.

21st.dev의 `Linear Carousel`(demo 20150, https://21st.dev/@animbits/components/specials-linear-carousel) 소스를 조회했다. 해당 예시는 `motion/react`, `lucide-react`, `@/lib/utils` 등에 의존하고 무한 반복, 드래그, 자동 회전을 제공한다. 현 저장소는 Next 16/React 19와 제한적인 의존성만 사용하므로, 무거운 라이브러리를 끌어오지 않고 해당 카드/좌우 탐색 구상을 네이티브 scroll snap, IntersectionObserver, 버튼과 링크로 재구현한다. 원본 코드를 복사해 설치한 것으로 보고하지 않는다.

## 변경 사항

1. `pages/index.tsx`: Next React TSX로 캐러셀 카드 UI, 페이지 번호 및 이전·다음 버튼, 좌우 스와이프 가능한 가로 트랙, 목록 전환, 빠른 시안 링크, GitHub 소스 pill을 제공한다. 데이터는 종전 `catalogFromTree`를 그대로 사용하여 `pages/*.tsx`에서 신규 프로젝트가 자동 감지된다. GitHub 오류 및 브라우저 저장 차단 시 로컬 fallback 유지. `prefers-reduced-motion`을 확인해 스크롤 동작을 절제한다. 테마는 시스템·라이트·다크·크리스마스이며 저장이 막히면 현재 탭에서 정상 작동한다.
2. `site/assets/project-launcher.css`: 아이리스의 실측 코드에서 색상 역할과 타이포그래피/카드 구성 원칙을 그대로 가져오되 `launcher-page` 하위로 한정한다. 크리스마스의 색상은 원본 HEX와 동일하게 유지한다. 기존 Paperlogy 프로젝트 제목과 Pretendard GOV 서체를 유지한다. 색상만으로 링크 상태를 전달하지 않으며 모션 감소·강제 색상·모바일 화면을 처리한다.
3. `src/launcher/christmas-village.tsx`, `christmas-bear.tsx`, `village-art.tsx`, `village-snow.tsx`: 아이리스에서 제작한 SVG 마을과 곰, 캔버스 눈의 실제 코드를 이식한다. 사용자가 본래 두 프로젝트의 소유자이며 이식 지시를 주었다. 원본 파일은 건드리지 않는다. 런처에서 눈 적설 세션 키는 `ax-hanbom:village-snow-seconds:v1`로 분리해 비공개 아이리스와 충돌을 방지한다.
4. `site/assets/christmas-village.css`: 원본 동작·장면 크기·적설 CSS를 런처에 맞게 적용한다. 계절 모드에서만 마을을 DOM에 배치한다.
5. 정적 HTML 및 기존 레거시 JS 원본은 역사 자료로 유지한다. 활성 루트 진입점은 Next의 `pages/index.tsx`이며 `scripts/finalize-next.mjs`가 export한 Next 페이지를 우선 검증한다.

## 검증 게이트

- GitHub 기본 브랜치가 `main`이며 변경 대상이 SHA-1 프로젝트임을 확인한다.
- Cloudflare Pages `edu-renew-kiosk`는 `hslcrb/sha1-edu-renew-kiosk`의 `main`을 소스로 사용하고 `npm run build` 및 `out` 출력으로 자동 배포한다. 사용자 도메인은 `edu.kioskrenew.rhee.life`이다.
- 동일 코드의 Next 정적 export 및 TypeScript 빌드/브라우저 캐러셀·테마·눈을 실제로 실행하지 못했다면 실행했다고 주장하지 않는다.
- 신규 커밋 SHA와 Pages 최신 production 성공 SHA가 같은지 확인하고 개발기에 별도로 기록한다.
- GitHub Actions는 사용하지 않는다. 다른 에이전트의 브랜치나 파일 및 아이리스 원본을 변경하지 않는다.
