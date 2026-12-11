# 2026-12-11 코레일 프로젝트 카드

- 작업 전 pages/index.tsx에서 파란 배경과 문구가 포함된 SVG를 겹쳐 표시하는 구조를 확인했다. site/assets/brand/koraillogo.svg 원본은 보존하고 카드 CSS 필터만 적용했다.
- [21st.dev Dots Pattern](https://21st.dev/community/components?q=dots&preview=%2F%40uilayout.contact%2Fcomponents%2Fdots-pattern) 상세 미리보기 접근이 되지 않아 제공 스케치와 설명을 따라 직접 구현했다. 검정 바탕 12px 격자에서 크기와 불투명도, 하늘색과 흰색의 혼합비를 시간에 따라 바꾼다. 중앙은 글자를 위해 어둡게 유지한다. 화면 밖에서는 정지하고 동작 줄이기 설정에서는 한 프레임만 표시한다.
- KorailB 600을 적용한 HTML 문구를 카드에서는 로고 아래에, 목록에서는 64px 아이콘 옆 본문에 배치했다. 텍스트 선택 중에는 터치 페이지 이동을 건너뛴다.
- Node에서 그리기 함수를 모의 캔버스로 실행했다. 높이 148px, 폭 212/301/450px에서 0ms와 640ms를 비교했다. 각 221/325/481개 점의 좌표 변화는 0건이며 모든 반경과 불투명도가 변했다. 정수 RGB 변화는 각각 221/322/480건이다.
- Chromium 실행 파일이 없어 실제 드래그와 폰트 표시 검증은 미완료다. 전체 Next 빌드와 배포 화면은 별도 확인 대상이다.

## InteractiveDots 적용

[UI Layout 원본](https://21st.dev/@uilayout.contact/components/dots-pattern)을 21st.dev에서 확인하고 사용자가 제공한 코드를 바탕으로 포인터 반응과 파문을 복원했다. 전체 창 대신 카드 크기를 측정한다. 30px 기준 격자를 카드에서 14px, 축소 목록에서 7px로 조정했다. 각 점의 무작위 위상은 리사이즈 시에만 초기화한다. 기본 파동 위에 포인터 거리와 3초 동안 반경 300px까지 퍼지는 파문을 더한다. 동시에 최대 8개까지 유지하며 별도 원형 선은 그리지 않는다.

캔버스는 포인터 입력을 차단하지 않고 부모에서 이벤트를 수신한다. 문구 선택 시 파문을 생략한다. Node 모의 캔버스 301x148, DPR 2에서 231개 위치 고정, 호버 확대, 클릭 파문, 문구 제외, 동작 줄이기와 이벤트 해제를 검증했다.

## 배경 컴포넌트 등록

코레일 카드에서 캔버스와 이벤트 처리를 분리했다. 로고와 문구는 카드가 관리한다. Next 정적 출력 단계에서 단일 TSX 원본을 읽어 설치용 JSON을 생성한다. 21st.dev의 신규 게시 기능은 사용하지 않았다.

- 원본 `src/components/ui/interactive-dots.tsx`
- 설치 `npx shadcn@latest add https://edu.kioskrenew.rhee.life/r/interactive-dots.json`
- 기본 간격은 14px, 폭 100px 미만은 7px이다. gridSpacing으로 직접 지정할 수 있다. dotColor는 6자리 HEX, speed는 기본 파동의 속도 배수다.
- 부모에 위치 기준과 높이를 지정한다. 선택 가능한 문구에는 data-dots-ignore를 붙이면 파문이 생기지 않는다.

```tsx
import { InteractiveDots } from '@/components/ui/interactive-dots';

<div style={{position:'relative',height:180,overflow:'hidden'}}>
  <InteractiveDots backgroundColor="#000" dotColor="#06aeff" speed={1} />
  <span data-dots-ignore="" style={{position:'relative',color:'white'}}>프로젝트</span>
</div>
```
