# 로고·폰트 원본 기록

사용자가 제공한 원본을 보존하고 [manifest.json](../../assets/manifest.json)에 파일 크기와 SHA-256을 기록한다. 저장소에서 `python scripts/verify_assets.py`를 실행해 네 파일을 대조할 수 있다.

## 한봄고등학교 교표

2026년 12월 17일에 받은 두 SVG는 모두 `0 0 1248 1248`을 기준으로 그려졌다. 발표회에서 쓰는 [교표 전환 방식](../development/2026-12-17-hanbom-mark.md)은 기존 발표회 로고 왼쪽에 같은 크기의 자리를 둔다.

| 사용자 첨부 파일 | 크기 | 사용 화면 |
| --- | ---: | --- |
| [hanbom.svg](../../assets/brand/hanbom.svg) | 14,228바이트 | 라이트 및 기기의 밝은 모드 |
| [hanbom-white.svg](../../assets/brand/hanbom-white.svg) | 133,003바이트 | 다크, 크리스마스 및 기기의 어두운 모드 |

두 파일은 빌드할 때 `assets/brand/`에서 배포 폴더로 그대로 복사한다. 흰색 교표의 Illustrator 정보와 줄바꿈도 유지한다.

## 코레일 로고와 서체

2026년 12월 3일에 받은 원본 두 파일을 아래에 기록한다.

| 파일 | 출처 | 크기 | 원본 처리 |
| --- | --- | ---: | --- |
| [koraillogo.svg](../../assets/brand/koraillogo.svg) | 사용자 첨부 | 4,319 bytes | 변경 없음 |
| [KORAIL2007.ttf](../../assets/fonts/KORAIL2007.ttf) | 사용자 첨부; 아래 블로그의 같은 이름 첨부파일을 참고 | 570,516 bytes | 변경 없음 |

블로그: [코레일폰트 - 코레일2007](https://blog.naver.com/rmflt/110147734851), 게시 화면의 날짜 2012-09-19. 브라우저에서 본문과 `KORAIL2007.ttf` 첨부 항목을 확인했다. 브라우저 다운로드 완료는 확인하지 못했으며, 저장소에 포함한 실제 바이트는 이후 사용자가 직접 첨부한 파일이다. 따라서 블로그 배포본과의 해시 일치를 검증했다고 주장하지 않는다.

### 코레일 SVG

- `viewBox`: `0 0 99.964661 24.135462`
- 내부 그라데이션 색: `#0066B3`, `#00AFDC`
- SHA-256: `0bb3f6857f9014a547ca7edb63d14cc697f310cf0ebd53146fc4ea41e0239ebf`
- 사용자 제공 원본이며, 공식 배포 ZIP에서 직접 추출한 최신 원본이라고 명명하지 않는다.
- [공식 로고 안내](https://info.korail.com/info/contents.do?key=719)와 [CI 다운로드](https://info.korail.com/downloadContentsFile.do?fileNo=44&key=719)를 비교 출처로 남긴다. 공식 ZIP은 이 준비본에 별도로 포함하지 않았다.

### 코레일 TTF

| name table / 메타데이터 | 관측값 |
| --- | --- |
| Family / Full name | Korail2007 / 코레일2007 |
| Style | Regular |
| Version | Version 1.0 |
| PostScript name | Korail2007 |
| Copyright | Copyright KORAIL |
| Glyph 수 | 3,435 |
| Unicode cmap 항목 수 | 3,432 |
| 한글 완성형 매핑 수 | 2,350 |
| unitsPerEm | 900 |
| OS/2 fsType | 4 (`0x0004`) |
| nameID 13·14 | 라이선스 설명·URL 항목 없음 |

SHA-256: `6720a114093de5ac22d87cee25b55b6d3828614e21ad57602c16137af4d1efc2`

`fsType=4`의 OpenType 정의는 Preview & Print 임베딩이다. 이것만으로 웹폰트 배포 또는 재라이선스 허용을 단정하지 않는다. 원본의 해당 비트를 수정하거나 WOFF2 변환·서브셋을 생성하지 않았다. [Microsoft OpenType OS/2 규격](https://learn.microsoft.com/en-us/typography/opentype/spec/os2#fstype)을 참조한다.

사용자가 원본 공개 업로드를 명시한 사실과 파일 자체의 권리 귀속은 별개로 기록한다. 공식 서체 페이지의 이용 안내 및 프로젝트 라이선스와의 구분은 [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md)에 둔다. 자료 확인 때문에 사용자가 이미 지시한 원본 업로드에 중복 승인을 요구하지 않는다.

## 문자 검사 범위

검사 문구:

> 다음역, 수원 승차권 출발역 도착역 날짜 인원 어른 어린이 경로 장애인 열차 좌석 결제 발권 취소 이전 처음으로 도움 요청 잠시만 기다려 주세요 0123456789 ₩ 원

공백을 제외한 서로 다른 55자 중 `₩`(U+20A9)만 cmap에 없었다. 영문·일문·중문 전체 지원이나 렌더링 품질을 확인한 것은 아니다. 다국어·금액·특수문자 사용 시 대체 글꼴과 실제 화면 검증이 필요하다.

## 무결성 재확인

저장소 루트에서 `python3 scripts/verify_assets.py`를 실행한다. Python 표준 라이브러리만 사용하며 각 파일의 크기와 SHA-256을 manifest와 비교한다. 검증 성공은 원본 보존에 대한 확인이다.
