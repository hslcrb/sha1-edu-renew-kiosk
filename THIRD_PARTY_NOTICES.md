# 제3자 자료 고지

확인 기준일: 2026-12-03. 이 문서는 자료의 출처와 권리 범위를 구분하기 위한 기록이다.

## 프로젝트 작성물

프로젝트가 직접 작성한 코드·문서·Agent Skills에는 루트의 [MIT License](LICENSE)를 적용한다. 아래의 교표, 코레일 자산, 상표와 외부 자료는 해당 범위에서 제외한다.

## 한봄고등학교 교표

사용자가 제공한 [컬러 교표](assets/brand/hanbom.svg)와 [흰색 교표](assets/brand/hanbom-white.svg)를 학교 수업 발표회 화면에 사용한다. 원본의 형태와 색상, 내부 메타데이터를 보존한다. [원본 기록](docs/brand/assets.md)에서 두 파일의 크기와 출처를 확인할 수 있다.

## 코레일 로고와 서체

| 경로 | 제공 경로 | 취급 |
| --- | --- | --- |
| `assets/brand/koraillogo.svg` | 사용자가 제공한 SVG 원본 | 원본의 형태·비례·그라데이션을 보존 |
| `assets/fonts/KORAIL2007.ttf` | 사용자가 제공한 TTF 원본 | 파일 내부 이름·권리·버전 정보를 그대로 보존 |

이 파일들은 사용자의 공개 저장소 등록 지시에 따라 프로젝트 자료로 관리한다. 파일을 보유하거나 저장소에 등록했다는 사실이 새로운 재배포 권한이나 MIT/OFL 라이선스를 부여하지는 않는다. 코레일 명칭·CI와 서체의 권리는 한국철도공사 및 각 원본 파일에 표시된 권리자에게 있다.

코레일 공식 서체 안내는 무료 다운로드·사용을 안내하면서 판매·유상양도·무단배포를 금지한다. 공식 CI 페이지 하단에는 공공누리 제4유형 표시도 있다. 현재 공식 안내의 적용 범위와 사용자가 제공한 구형 `KORAIL2007.ttf`의 개별 조건을 같은 것으로 단정하지 않으며, 원본 파일과 확인된 고지를 함께 기록한다. 외부 배포·변형·재사용 시 각 자료의 원문 조건을 확인한다.

- [코레일 로고타입과 사용 안내](https://info.korail.com/info/contents.do?key=719)
- [코레일 공식 색상시스템](https://info.korail.com/info/contents.do?key=720)
- [코레일 공식 서체시스템·사용 안내](https://info.korail.com/info/contents.do?key=721)
- [사용자가 지정한 코레일2007 폰트 참고 게시물](https://blog.naver.com/rmflt/110147734851)
- [공공누리 제4유형 안내](https://www.kogl.or.kr/info/licenseType4.do)

파일 해시·색상·폰트 메타데이터와 출처 확인 내용은 [자산 기록](docs/brand/assets.md)에 정리한다. 이 프로젝트는 한국철도공사의 후원·인증·제휴를 표시하지 않는다.

## 외부 문헌과 향후 추가 자료

인용 문헌은 원출처에 권리가 있다. 외부 소프트웨어·아이콘·사진 등을 추가하면 파일 또는 패키지의 원래 라이선스와 고지를 보존하고 이 문서에 적용 경로를 추가한다.

## GitHub 아이콘

프로젝트 런처의 GitHub mark는 [Primer Octicons mark-github-16.svg](https://github.com/primer/octicons/blob/main/icons/mark-github-16.svg)를 사용한다. SVG 경로는 유지하고 표시색만 currentColor로 상속한다. MIT 원문 고지는 [github-mark.LICENSE.txt](site/assets/github-mark.LICENSE.txt)에 보존한다. GitHub 상표의 권리는 GitHub에 있으며 공식 제휴를 의미하지 않는다.

## Paperlogy (페이퍼로지)

프로젝트 런처 제목에 이주임 × 김도균의 Paperlogy ExtraBold 800을 사용한다. [눈누 배포 안내](https://noonnu.cc/font_page/1456)의 SIL Open Font License 조건을 따른다. [버전 고정 웹폰트](https://cdn.jsdelivr.net/gh/projectnoonnu/2408-3@1.0/Paperlogy-8ExtraBold.woff2)를 CDN에서 로드하며 원본 파일을 변경하거나 저장소에 동봉하지 않는다. 글꼴 단독 판매와 라이선스 변경은 하지 않는다.

## 나눔명조

발표회와 쇼룸 제목에는 @fontsource/nanum-myeongjo 5.3.1의 700 굵기를 사용한다. NHN Corporation, FONTRIX의 저작권과 [SIL Open Font License 1.1](site/assets/fonts/NanumMyeongjo-OFL.txt)을 유지한다. 출력 파일에도 같은 라이선스를 포함한다.

## 바로봄과 새해 특별전

- 바로봄의 화면 전환에 [GSAP 3.15.1](https://gsap.com/standard-license/)을 사용한다. 진료 선택과 달력, 위치 아이콘은 [Lucide React 1.96.0](https://lucide.dev/license)을 사용하며 제출 HTML 안에 패키지의 라이선스를 보존한다.
- 전시회 작품 카드의 점 무늬는 기존 [InteractiveDots](src/components/ui/interactive-dots.tsx)를 사용한다. 출처는 [21st.dev의 Dots Pattern](https://21st.dev/@uilayout.contact/components/dots-pattern)이다.
- [RHWP 0.9.3](https://github.com/edwardkim/rhwp)은 보고서 편집과 검수에 사용한 도구다. 병원과 구급차, 수문과 불꽃 궤적은 이 저장소의 Blender 제작 코드로 만들었다.

## 한봄고 옥상의 열여섯 초

- 병원 GLB와 학교 GLB를 [Three.js r188](https://github.com/mrdoob/three.js/tree/r188)로 표시한다. [MIT 라이선스](site/assets/three-LICENSE.txt)와 저작권 표기를 배포한다.
- 학교 모형은 [한봄고 3D 탐방의 campus.glb](https://github.com/hslcrb/thehanbom/blob/353b7679811dfee6699b493932501705386cb3a6/public/campus.glb)에서 가져왔다. 원본 면과 교명을 유지하고 웹 전시를 위해 재질과 구역을 합쳤다.
- [Adieu 2026의 공개 자산](https://github.com/hslcrb/adieu2026/tree/ab0952c3478aa596ccc7fd4301f7b0a0ecabbdcf/public)에서 무음 영상 fireworks.mp4와 sparks.mp4를 가져왔다. 재사용한 학교 및 영상 자료는 이 전시용으로 제공된 원본이며, 이 저장소 코드의 라이선스가 원본에 대한 추가 권리를 부여하지 않는다.
- 고운바탕 보통 굵기에서 두 문장에 필요한 글리프만 추려 RooftopTitle로 제공한다. Copyright 2021 The Gowun Batang Project Authors. [SIL Open Font License 1.1](site/assets/fonts/GowunBatang-OFL.txt).

## 수원 일대

[한봄고에서 시작하는 수원 3D 탐방](https://github.com/hslcrb/thehanbom/tree/8122e266ca93242371578c850b16a4aa4e7e0acd)의 지도, 도로와 건물 윤곽, 고도 격자, 랜드마크를 전시 카메라와 같은 좌표로 변환했다. 전면 간판에는 제공받은 [한봄고 원본 로고](assets/brand/hanbomgo.svg)의 교표와 한글 윤곽을 사용했다. 두 모형의 교표와 교명은 같은 압출 좌표를 쓴다.

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), © [Overture Maps Foundation](https://docs.overturemaps.org/attribution/). 지도 데이터와 [건물 자료](site/assets/winter/suwon-buildings.bin)는 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)에 따라 제공한다. 보충한 저층 건물은 [Qian Shi 외 (2023)](https://doi.org/10.5281/zenodo.8174931), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 자료를 가공한 것이다. [원본 및 변환 과정](https://github.com/hslcrb/thehanbom/blob/8122e266ca93242371578c850b16a4aa4e7e0acd/docs/infill.md).
- Contains modified Copernicus Sentinel data (2026). © ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Terrain produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA. All rights reserved. [Mapzen Terrain Tiles 출처](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)와 [산지 격자 가공 기록](https://github.com/hslcrb/thehanbom/blob/8122e266ca93242371578c850b16a4aa4e7e0acd/docs/ridges.md).

### 학교 식재와 거리, 교통

- [탐방 원본의 조경 생성기](https://github.com/hslcrb/thehanbom/blob/8122e266ca93242371578c850b16a4aa4e7e0acd/landscape.js)에서 나무 모양, 배치와 잎·수피 자료를 가져왔다. [수목 자료](site/assets/winter/suwon-trees.bin)의 배치와 산림 경계는 위의 OpenStreetMap과 ESA WorldCover 자료에 기반한다. 지도에서 가공한 데이터에는 ODbL 1.0을 적용한다.
- [학교와 수원의 원본 GLB 22개 및 지도 자료](https://github.com/hslcrb/thehanbom/tree/8122e266ca93242371578c850b16a4aa4e7e0acd/public)를 전시 카메라에 맞춰 변환했다. [거리와 수변](site/assets/winter/suwon-streets.glb), [실내와 교통](site/assets/winter/suwon-extras.glb)에 포함한 지도 데이터도 위의 ODbL 1.0 조건으로 제공한다.
- 88번 버스 경유지의 출처는 경기버스정보 노선 200000107이다. [정류장 자료와 가상 운행 계산](https://github.com/hslcrb/thehanbom/blob/8122e266ca93242371578c850b16a4aa4e7e0acd/docs/bus.md)을 사용했다. 전시 속 차량 위치와 시각은 연출한 값이다.
