# 한봄 디지털 발표회

[바이브코딩 앱 전시회](https://한봄바이브코딩앱제작.rhee.life/) · [작업일지](https://한봄바이브코딩앱제작.rhee.life/journal/) · [문서 자료실](https://한봄바이브코딩앱제작.rhee.life/docs/) · [개발기 합본 PDF](https://한봄바이브코딩앱제작.rhee.life/journal/hanbom-journal.pdf) · [작품 둘러보기](https://edu.kioskrenew.rhee.life/#projects) · [겨울 전시회 개발기](docs/development/2026-12-17-winter-exhibition.md) · [두 주소 연결 개발기](docs/development/2026-12-17-domain-compatibility.md)

졸업을 앞두고 응용프로그래밍개발 과정을 마친 뒤, 수업에서 AI와 함께 만든 세 작품을 소개합니다. 한봄고 본관을 지나 옥상에서 2027 새해 불꽃을 보고 바로봄, 승차권 키오스크, 하루결을 직접 체험할 수 있습니다. 첫 재생과 다시 보기 모두 16초 동안 입력을 받지 않습니다. 동작 줄이기를 설정했거나 ‘작품 둘러보기’ 링크로 들어가면 바로 전시를 볼 수 있습니다. 수문과 설원 열차를 포함한 기존 풍경은 보존하고 풍경 넘기기와 자동 전환은 꺼 두었습니다. 같은 브라우저에서 한글 주소와 기존 주소를 연결하면 전시회 테마와 하루결의 같은 단계 기록을 이어서 쓸 수 있습니다. 연결이 차단되면 현재 주소에만 저장됩니다. 공용 PC에서 시연할 때는 [예시 기록으로 열기](https://한봄바이브코딩앱제작.rhee.life/harugyeol/stage-4?demo=1)를 이용하세요.

## 12월 30일 새해 특별전과 바로봄

[수원 전역 3D 탐방](https://twin.thehanbom.rhee.life/#aerial) · [본관 정면](https://twin.thehanbom.rhee.life/#front) · [간판을 포함한 Blender 편집본](https://twin.thehanbom.rhee.life/downloads/hanbom-blender.zip) · [지도 자료 출처](THIRD_PARTY_NOTICES.md)

전시 카메라는 수원 탐방의 20.48km 사방 시가지와 61.44km 사방 주변 지형을 사용합니다. 원본 GLB 22개를 모두 사용하고 식재 313개와 원경 수목 11,639개를 배치했습니다. 건물과 도로, 실내와 멀리 보이는 모형은 옥상 시점에 맞춰 단순화했습니다. 전면 교표와 국문 교명은 두 모델에서 크기와 위치가 같습니다.

[병원 예약 체험](https://edu.kioskrenew.rhee.life/clinic/) · [초기안](https://edu.kioskrenew.rhee.life/clinic/first) · [이미지 쇼룸 10장](https://edu.kioskrenew.rhee.life/showroom/clinic?version=all) · [한글 보고서와 인쇄본, 제출용 HTML 두 개](docs/report/20261230병원진료예약/) · [바로봄 개발기](docs/development/2026-12-30-clinic.md) · [옥상 촬영 개발기](docs/development/2026-12-30-hanbom-rooftop.md) · [수문 불꽃 개발기](docs/development/2026-12-30-winter-fireworks.md) · [Blender 원본](art/blender/new-year.blend)

바로봄은 가상의 한봄병원에서 진료 일정을 잡고 바꾸는 모의 예약 앱입니다. 카드와 앱에서 Three.js로 재생하는 병원 GLB는 두 제출 HTML에도 들어 있습니다. 한국 시각으로 가장 빠른 시간부터 찾습니다. 예약은 현재 브라우저의 해당 주소와 버전에 한 건씩 저장됩니다. 실제 병원에 예약을 보내지 않습니다. 내려받은 달력 파일은 일정 변경 시 직접 수정해야 합니다.

```sh
npm ci
npm run build
node scripts/test-winter.mjs
node scripts/test-fireworks.mjs
node scripts/test-clinic.mjs
node scripts/test-clinic-ux.mjs docs/report/20261230병원진료예약
```

## 12월 17일 하루결 제출본

[편의 개선본 v2](https://한봄바이브코딩앱제작.rhee.life/harugyeol/stage-3) · [완성본 v3](https://한봄바이브코딩앱제작.rhee.life/harugyeol/stage-4) · [제출 HTML 2개와 한글 보고서](docs/report/20261217잠정현상적완성/) · [화면 점검 개발기](docs/development/2026-12-17-harugyeol-ux.md)

두 파일은 각각 내려받아 인터넷 없이 열 수 있습니다. 버전별로 저장 공간이 나뉩니다. 파일을 옮기거나 브라우저를 바꾸면 해당 기록이 보이지 않을 수 있습니다. 작성 중인 초안은 현재 탭에만 남습니다. 빌드 후 `node scripts/test-harugyeol-ux.mjs`로 두 버전의 입력과 복원을 검사합니다. 폴더를 인수로 지정하면 해당 위치의 제출본을 검사합니다.

## 다음역, 수원

**AI로 다시 설계하는 코레일 승차권 키오스크**

![사용자 제공 코레일 그라데이션 로고 원본](assets/brand/koraillogo.svg)

수원역의 승차권 발매 경험을 주제로 AI와 함께 UI를 설계하는 **AX 한봄 학교 과제**입니다. 기존 UI의 근거를 바탕으로 개선하는 방식과 사용자 과업에서 출발해 새로 만드는 방식을 함께 지원합니다.

첫안은 현장 화면 자료 없이 만드는 **신규 설계 정적 프로토타입**입니다. 실제 수원역 기기를 복제하거나 코레일 운행·결제·발권 시스템에 연결한 서비스가 아닙니다.

## AX 한봄 공통 프로젝트

- [바로봄](https://edu.kioskrenew.rhee.life/clinic/)에서 모의 병원 예약과 변경을 체험합니다.
- [다음역, 수원](https://edu.kioskrenew.rhee.life/kiosk-01.html): 코레일 키오스크
- [하루결](https://edu.kioskrenew.rhee.life/harugyeol/): 초기안부터 완성본까지 네 버전의 식단·운동·체중 기록 앱
- [공통 프로젝트 선택](https://edu.kioskrenew.rhee.life/): GitHub 폴더 기반 동적 런처
- [하루결 초기 두 버전 캡처 10장](docs/screens/README.md), [하루결 개발기](docs/development/2026-12-04-harugyeol.md), [동적 런처 개발기](docs/development/2026-12-04-dynamic-project-launcher.md), [통합 개발기](docs/development/2026-12-04-integration.md), [한글 URL 실험 개발기](docs/development/2026-12-04-korean-route.md)
- 한글 별칭 [한글 도메인에서 하루결 열기](https://한봄바이브코딩앱제작.rhee.life/하루결) · [기존 도메인에서 하루결 열기](https://edu.kioskrenew.rhee.life/하루결). 접속한 도메인을 유지하고 경로만 바꿉니다.

## 프로젝트 정보

| 항목 | 내용 |
| --- | --- |
| 저장소 | [hslcrb/sha1-edu-renew-kiosk](https://github.com/hslcrb/sha1-edu-renew-kiosk), Public |
| 기본 브랜치 | `main` |
| 주제 | 수원역 코레일 승차권 발매 키오스크의 AI 기반 UI 제작·개선 |
| 관리 책임자 | [@hslcrb](https://github.com/hslcrb) |
| 시작일 | 2026-12-03, 한국 시간 |
| 첫안 | `pages/kiosk-01.tsx` |
| 목록 화면 | `pages/index.tsx`, 프로젝트·제출용 HTML·쇼룸 연결 |
| 운영 주소 | `edu.kioskrenew.rhee.life`와 `한봄바이브코딩앱제작.rhee.life`, Cloudflare Pages의 `main` 기반 자동 배포 |
| 미확인 | 학교 평가 기준·제출 조건, 실제 기기·화면, 현장 사용성 |

초기 프로토타입부터 운영 주소 연결까지의 변경과 검증 방법은 [개발기 목록](docs/development/)에서 확인할 수 있습니다.

## 화면과 실행

- [키오스크 목록 소스](site/index.html)
- [첫 번째 키오스크 소스](site/kiosk-01.html)
- [실제로 사용한 첫안 제작 프롬프트](docs/prompts/first-design.txt)

현재 운영 소스는 Next.js TSX입니다. Node.js 22 이상에서 `npm install` 후 `npm run dev`를 사용합니다. `npm run build`는 정적 export, 제출 HTML, 조건부 PNG 생성까지 실행합니다. 최종 출력은 `out/`입니다.

배포 시에는 공개 출력 디렉터리 안에서 HTML·폰트·로고·색상 자산 경로가 모두 해석되는지 확인합니다. GitHub Actions는 사용하지 않습니다.

## 작업일지와 문서 자동 출판

- [작업일지](https://edu.kioskrenew.rhee.life/journal/)는 날짜와 주제별로 개발기를 모읍니다. 제목과 본문 검색, 글별 목차와 Git 변경 이력, 글자 크기 조절, 인쇄와 [합본 PDF](https://edu.kioskrenew.rhee.life/journal/hanbom-journal.pdf)를 지원합니다.
- [문서 자료실](https://edu.kioskrenew.rhee.life/docs/)은 기획, 설계 결정, 브랜드, 검증, 운영 문서를 모읍니다. 두 주소에서 `/작업일지`, `/개발기`, `/문서`로도 들어갈 수 있습니다.
- 새 원고는 `docs/development/YYYY-MM-DD-slug.md`에 추가합니다. 첫 줄의 `#`은 제목, `##`와 `###`는 목차가 됩니다. 공개할 그림은 `docs/images/`에 두고 상대 경로로 연결합니다. 직접 소개글을 쓸 때만 `src/documents/summaries.json`에 파일명에서 확장자를 뺀 키를 추가합니다.
- `npm ci` 후 `npm run build`를 실행하면 원고 검증, 이력·검색 색인 생성, Next.js 정적 페이지와 기존 앱 제출물 빌드, 링크·해시 대조, PDF 출력을 진행합니다. 중간 파일은 `.tmp/documents/`, 최종 결과는 `out/`에 생깁니다. 문서만 수정했을 때도 앱 캡처는 검증 후 재사용할 수 있습니다.
- `npm run test:docs`는 문서 형식·공개 범위·Git 이력을, 빌드 뒤 `node scripts/test-document-reader.mjs --all`은 Chromium에서 검색·탐색·모바일 폭을 확인합니다. `main` 반영 후 Cloudflare Pages가 빌드와 배포를 담당합니다. 배포한 커밋에서 `npm run check:docs`를 실행하면 두 도메인의 문서와 PDF를 비교합니다.
- [출판 자동화 개발기](docs/development/2026-12-17-automatic-journal.md) · [공개 범위와 결정](docs/decisions/0007-document-publishing.md)

## 문서

- [프로젝트 기획서](docs/project/brief.md) · [단계별 계획](docs/project/roadmap.md)
- [업로드·배포 계획](docs/project/upload-plan.md)
- [코레일 아이덴티티](docs/brand/identity.md) · [자산 기록](docs/brand/assets.md) · [출처](docs/brand/sources.md)
- [키오스크 제작 스킬](skills/build-kiosk/SKILL.md)
- [운영 규칙](GOVERNANCE.md) · [기여 방법](CONTRIBUTING.md) · [개발 원칙](CODING_CONSTITUTION.md)
- [준비 개발기](docs/development/2026-12-03-preparation.md) · [준비 검증](docs/validation/preparation-validation.md)
- [첫 정적 프로토타입 결정](docs/decisions/0003-first-static-prototype.md)

## 파일 구성

| 경로 | 역할 |
| --- | --- |
| `site/` | 공개할 정적 화면과 실행에 필요한 자산 |
| `assets/brand/`, `assets/fonts/` | 사용자 제공 로고·서체 원본 |
| `tokens/`, `docs/brand/` | 공식 색상 토큰과 브랜드 조사 |
| `docs/project/`, `docs/decisions/` | 범위·일정·중요 결정 |
| `docs/prompts/first-design.txt` | 첫안에 실제 사용한 제작 프롬프트 하나 |
| `docs/development/`, `docs/validation/` | 작업·검증 근거 |
| `skills/build-kiosk/` | 리뉴얼·신규 제작·준비 전용 Agent Skill |
| `.github/` | 담당자와 이슈·PR 양식 |

공식 화면용 색상과 SVG 내부 그라데이션 색상은 각각 기록하며 원본 로고·폰트를 임의 수정하지 않습니다. 예시 열차·운임·좌석과 결제·발권 상태는 모의 동작으로 구분합니다. 현장 조사 없이 기존 UI의 결함이나 개선율을 만들어 발표하지 않습니다.

## 이용 조건

직접 작성한 코드·문서·스킬에는 [MIT License](LICENSE)를 적용합니다. 코레일 명칭·로고·서체와 외부 자료는 제외하며 [제3자 자료 고지](THIRD_PARTY_NOTICES.md)를 따릅니다. 이 프로젝트는 학교 과제를 위한 독립 작업으로, 한국철도공사의 공식 서비스나 제휴 프로젝트가 아닙니다.

## 제출용 HTML 및 이미지 쇼룸

- [코레일 이미지 쇼룸](https://edu.kioskrenew.rhee.life/showroom/kiosk): 수원 → 동대구 정상 이용 흐름 4개 화면(여정 선택, 열차 선택, 내용 확인, 모의 발권 완료).
- [하루결 이미지 쇼룸](https://edu.kioskrenew.rhee.life/showroom/harugyeol): v0 4개, v1·v2·v3 각 6개로 총 22개.
- [제출 HTML 목록](https://edu.kioskrenew.rhee.life/submission/manifest.json) · [자동 캡처 목록](https://edu.kioskrenew.rhee.life/screenshots/manifest.json).

작품 카드의 HTML 버튼은 `학번_앱명_v버전.html` 파일을 다운로드합니다. 쇼룸에서는 원본 PNG와 한글 문서용 최대 336×264px PNG를 선택할 수 있고, 전체 다운로드는 선택된 버전의 PNG를 순차적으로 개별 요청합니다. ZIP은 생성하지 않습니다. 브라우저의 다중 자동 다운로드 허용이 필요할 수 있습니다.

### 화면 단위 자동 갱신

`src/capture-plan.mjs`에 앱·버전·화면 식별자를 정의하고, `scripts/capture-fingerprints.mjs`에서 화면 분기와 의존 코드의 SHA-256을 계산합니다. 공통 로직 또는 CSS가 바뀌면 관련 앱 화면들을 보수적으로 갱신합니다. 화면별 로컬 코드만 변경되면 해당 화면과 이를 사용하는 화면만 대상으로 선택합니다. 문서·README·런처·쇼룸 변경은 기본적으로 캡처를 재생성하지 않습니다. 이전 운영 배포의 manifest에서 동일 지문을 가진 PNG를 가져와 해시와 크기를 검증한 뒤 재사용합니다. 캐시가 없거나 검증 실패 시 해당 화면을 다시 렌더링합니다. 필요할 때 `CAPTURE_FORCE=kiosk:0:review`, `CAPTURE_FORCE=harugyeol:1`, `CAPTURE_FORCE=all`로 재생성할 수 있습니다.

자동으로 생성한 개별 PNG는 GitHub에 올리지 않습니다. 기존 문서 속 PNG는 이전 작업의 기록이며 최신 이미지는 Cloudflare Pages 배포 산출물입니다. manifest의 capturedFrom/capturedAt은 실제 최초 생성 커밋과 시간을 보존합니다. 과거 Pages 배포의 보존 기간은 서비스 정책에 따릅니다. GitHub Actions, write-back 토큰, 새 스토리지 없이 Cloudflare main 연동으로 동작합니다.

[자동 캡처 및 쇼룸 개발기](docs/development/2026-12-10-incremental-screen-showroom.md)
