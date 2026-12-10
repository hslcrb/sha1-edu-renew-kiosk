# 2026-12-10 코레일 런처 카드 신규 브랜드 레이어 적용

사용자 제공 SVG 2개로 런처의 흰색 로고 카드를 교체한다. 기존 발권 화면과 제출용 HTML의 코레일 원본 로고는 변경하지 않는다.

- `site/assets/brand/korail-card-blue.svg`: 첨부 크레일청블루 그라데이션Asset 4.svg. 1139×524 viewBox, #1f67d5, opacity .5. SHA-256 af6c745579c6d7c7da7687048d6d7b65478592d5fa06551bf7e414e6be06b452.
- `site/assets/brand/korail-card-white-text.svg`: 첨부 코레일청위텍스트Asset 5.svg. 928.22×229.47 viewBox, 흰색 로고 및 한국어 프로젝트명 벡터. SHA-256 318c17261ccccc4f9a1e1f983aa30f908316bcf6bb21830acb5a1ec20dc326d3.
- 업로드 원본의 Git blob SHA와 저장소에 생성된 blob SHA가 동일함을 확인했다. SVG 원문을 편집하지 않았다.
- `pages/index.tsx`: 2개 이미지 레이어를 카드 내부에 배치한다. 두 이미지에 draggable=false 및 dragstart 기본 동작 취소를 적용한다.
- `site/assets/project-launcher.css`: 반투명 청색 SVG 아래에 코레일 청색 #005bac 바탕을 두고, 배경 이미지는 cover로 비율 유지 및 모서리 클리핑을 적용한다. 전경 흰색 텍스트는 contain, 너비 78%, 최대 270px 및 세로 여백을 사용한다. 번호는 흰색으로 유지한다. pointer-events:none, user-select:none, -webkit-user-drag:none 적용. 목록 보기에도 비율 유지.
- 캐러셀 카드 규격, 다른 프로젝트, 테마 설정, 기존 제출용 HTML 빌드는 유지한다.

Cloudflare production 자동 빌드와 실제 이미지 로드 및 배치 확인을 수행한다. 실제 마우스 드래그 조작과 모든 브라우저별 동작은 별도 검증이다.
