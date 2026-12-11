# 크리스마스 설경 교체

기존 ChristmasVillage, VillageArt, ChristmasBear를 원형대로 보존하고 pages/index.tsx의 크리스마스 테마에서만 WinterScenes를 사용한다. VillageSnow를 재사용한다.

Blender 4.3.2에서 정사영 카메라와 입체 지형을 구성했다. 첨부 사진의 완만한 능선과 오른쪽에 치우친 나홀로나무 구도를 사용했다. 겨울 연출을 위해 나무는 조명과 별이 달린 전나무로 재해석했다. 료칸에는 雪の湯 노렌과 등, 한옥에는 휘어진 처마와 창살을 배치했다. 특정 숙소를 재현한 장면은 아니다.

첫 렌더에서 OpenImageDenoise 미지원 오류를 확인해 비활성화하고 Cycles 12샘플로 조정했다. 첫 시안 검토 후 울타리 가로대, 산 능선, 붉은 등과 푸른 저녁 조명을 추가했다.

재생성은 Noto Serif CJK Bold가 설치된 Linux에서 빈 작업 폴더를 열고 아래 명령을 사용한다. 스크립트는 빈 장면에서 시작한다.

```sh
blender -b -t 8 -P /path/to/scripts/blender/winter.py
for i in meadow ryokan hanok; do convert "$i.png" -resize 1920x -quality 76 "$i.webp"; done
```

결과를 site/assets/winter에 둔다. 2400x600 투명 PNG를 1920x480 WebP 세 장으로 변환했다. 세 장 합계 248844바이트. 브라우저는 정적인 시점만 표시하며 이동이나 조작 기능이 없다. 36초 주기에서 10-12초, 22-24초, 34-36초에 다음 장면으로 전환한다. 동작 줄이기에서는 설원을 고정한다. 좁은 화면에서는 각 장면의 주 피사체를 중심으로 잘라낸다.

### 배포 검증

Cloudflare 배포 후 1920x911에서 세 이미지의 naturalWidth가 모두 1920이고 료칸의 불투명도가 0에서 1로 바뀌는 것을 확인했다. 처음에는 장면 하단이 화면 좌표 1469px로 밀렸다. 배경 레이어를 뷰포트 하단에 고정하고 기존 하단 공간은 남겨 스크롤 끝에서 전경 전체를 볼 수 있게 했다. 하단 문구에는 대비를 위한 배경색을 적용했다.
