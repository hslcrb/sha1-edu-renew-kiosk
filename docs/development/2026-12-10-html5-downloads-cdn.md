# 2026-12-10 HTML5 제출용 다운로드와 자체 CDN

## 요구 및 적용
- 실행 pill 옆에 사용자 제공 HTML5 흰색 SVG 아이콘을 사용한 별도 다운로드 pill을 제공한다. 원본 SVG Git blob SHA: f25a6d14dc915f3a7130b7f7291651e68a81af04.
- 코레일 최초안: 30213_키오스크기차발매기_v0.html.
- 하루결 초기안: 30213_식단운동기록앱_v0.html. 개선안 및 프로젝트 열기: 30213_식단운동기록앱_v1.html. 하루결 파일들은 기존 통합 화면과 코드를 포함하며 시작 시안만 다르다. 각 링크에 download 파일명을 지정한다.
- 제출 HTML은 기존 내장 JS/CSS를 보존한다. Pretendard GOV 1.3.8/1.3.9를 해시 검증 후 자체 배포 호스트의 /assets/fonts/ 경로에 게시한다. 코레일 TTF와 로고도 https://edu.kioskrenew.rhee.life 의 절대 URL을 우선 사용한다. 폰트 및 로고는 기존 데이터 URL을 fallback으로 유지한다.
- file:// 환경의 폰트 요청을 위해 /assets/fonts/* 및 /assets/brand/* 응답에 Access-Control-Allow-Origin: * 를 지정한다. 외부 JS/CSS 의존성은 추가하지 않는다.
- 하루결의 실제 앱과 디자인에는 손대지 않는다. 요청한 새 하루결 SVG는 현재 첨부 목록에 없으므로 메인 카드에서 H 대신 기존 앱의 leaf 경로와 기존 녹색 #05ad43, 흰색 stroke를 임시 사용한다. 별도 원본 SVG 수신 후 정확한 색상과 이미지로 바꿀 수 있다.

## 검증 계획
Cloudflare production 빌드와 배포, 실제 메인 페이지의 다운로드 링크·파일명, 각 HTML 최초 화면, 자체 CDN 자산 응답 및 CORS를 확인한다. 브라우저 다운로드 대화상자 및 실제 사용자 PC의 파일 저장 여부는 관측하지 않는 한 완료했다고 주장하지 않는다.
