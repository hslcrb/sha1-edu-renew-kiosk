# edu-renew-kiosk

## 다음역, 수원

**AI로 다시 설계하는 코레일 승차권 키오스크**

![사용자 제공 코레일 그라데이션 로고 원본](assets/brand/koraillogo.svg)

수원역의 승차권 발매 경험을 주제로 AI와 함께 UI를 설계하는 **AX 한봄 학교 과제**입니다. 기존 UI의 근거를 바탕으로 개선하는 방식과 사용자 과업에서 출발해 새로 만드는 방식을 함께 지원합니다.

첫안은 현장 화면 자료 없이 만드는 **신규 설계 정적 프로토타입**입니다. 실제 수원역 기기를 복제하거나 코레일 운행·결제·발권 시스템에 연결한 서비스가 아닙니다.

## AX 한봄 공통 프로젝트

- [다음역, 수원](https://edu.kioskrenew.rhee.life/kiosk-01.html): 코레일 키오스크
- [하루결](https://edu.kioskrenew.rhee.life/harugyeol/): 1단계 4화면 및 2단계 6화면의 식단·운동·체중 기록 앱
- [공통 프로젝트 선택](https://edu.kioskrenew.rhee.life/): GitHub 폴더 기반 동적 런처
- [하루결 캡처 10장](docs/screens/README.md), [하루결 개발기](docs/development/2026-12-04-harugyeol.md), [동적 런처 개발기](docs/development/2026-12-04-dynamic-project-launcher.md), [통합 개발기](docs/development/2026-12-04-integration.md), [한글 URL 실험 개발기](docs/development/2026-12-04-korean-route.md)
- 한글 별칭: [하루결](https://edu.kioskrenew.rhee.life/하루결) (정식 영문 주소로 자동 이동)

## 프로젝트 정보

| 항목 | 내용 |
| --- | --- |
| 저장소 | [hslcrb/edu-renew-kiosk](https://github.com/hslcrb/edu-renew-kiosk), Public |
| 기본 브랜치 | `main` |
| 주제 | 수원역 코레일 승차권 발매 키오스크의 AI 기반 UI 제작·개선 |
| 관리 책임자 | [@hslcrb](https://github.com/hslcrb) |
| 시작일 | 2026-12-03, 한국 시간 |
| 첫안 | `site/kiosk-01.html` |
| 목록 화면 | `site/index.html`, 각 키오스크 HTML로 이동하는 pill 버튼 |
| 배포 목표 | `edu.kioskrenew.rhee.life`, Cloudflare의 `main` 기반 자동 배포 |
| 미확인 | 학교 평가 기준·제출 조건, 실제 기기·화면, 현장 사용성 |

현재 작업과 검증·배포 상태는 [첫안 개발기](docs/development/2026-12-03-first-prototype.md)에 기록합니다. 저장소 존재, 원격 커밋, 자동 배포, 사용자 도메인 연결은 각각 확인합니다.

## 화면과 실행

- [키오스크 목록 소스](site/index.html)
- [첫 번째 키오스크 소스](site/kiosk-01.html)
- [실제로 사용한 첫안 제작 프롬프트](docs/prompts/first-design.txt)

정적 HTML을 기본으로 사용합니다. 로컬 확인 시 저장소 루트에서 다음 명령을 실행하고 `http://localhost:8000/site/`에 접속합니다.

```sh
python3 -m http.server 8000 --directory .
```

배포 시에는 공개 출력 디렉터리 안에서 HTML·폰트·로고·색상 자산 경로가 모두 해석되는지 확인합니다. GitHub Actions는 사용하지 않습니다.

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
