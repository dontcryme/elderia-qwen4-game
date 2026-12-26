# 에셋: 받을 곳, 라이선스, 변환

## 핵심

**애니메이션이 있는 "자전거 타는 사람"을 찾아 헤매지 말 것.** 리깅된 사람과 자전거를 따로 받고 라이딩은 코드(IK)로 만든다. 그래야 속도, 기울기, 조향에 따라 자세가 바뀐다.

### 사용자가 링크한 Female Cyclist (novusod, Sketchfab)
- CC BY 4.0(출처 표시 필수, 상업 이용 가능), 삼각형 33,971개, 단일 재질.
- **애니메이션 0개.** 리깅 여부는 페이지에서 확인되지 않았다. 받은 뒤 `inspect_glb`로 확인한다.
- 설명이 "Single Material Character"다. 사람과 자전거가 한 메시로 붙어 있을 수 있고, 그러면 바퀴와 크랭크를 Blender에서 분리해야 한다.
- 용도: 라이딩 자세와 비례의 **참고 자료**로 우선 쓴다. 본체로 쓰려면 아래 합격 기준을 통과해야 한다.

## 받을 곳

| 용도 | 1순위 | 라이선스 | 비고 |
|---|---|---|---|
| 캐릭터 | [Universal Base Characters](https://quaternius.itch.io/universal-base-characters) | CC0 | 남녀 6종, 평균 1.3만 삼각형, 머리 20종, 리깅됨, glTF. 아래 애니메이션과 호환 |
| 옷 | [Modular Character Outfits - Fantasy](https://quaternius.itch.io/modular-character-outfits-fantasy) | CC0 | 위 캐릭터와 호환되는 의상 12벌. 엘데리아 세계관에 맞음 |
| 캐릭터(대안) | [KayKit Adventurers](https://kaylousberg.itch.io/kaykit-adventurers) | CC0 | 머리가 크고 다리가 짧다. 자전거 크기를 맞춰야 함 |
| 걷기, 대기, 인사 | [Universal Animation Library](https://quaternius.itch.io/universal-animation-library) | CC0 | 무료판 45개. **자전거 동작은 소개되어 있지 않음** |
| 걷기 등(대안) | [Mixamo](https://www.mixamo.com) | 게임 사용 무료 | 자동 리깅 가능. **원본 파일 재배포 금지**: 공개 저장소에 FBX/GLB를 올리지 않는다. Adobe 로그인 필요 |
| 성 | [Kenney Castle Kit](https://www.kenney.nl/assets/castle-kit) | CC0 | 75개, glTF 포함 |
| 나무, 바위 | [Stylized Nature MegaKit](https://quaternius.com/packs/stylizednaturemegakit.html), [Kenney Nature Kit](https://kenney.nl/assets/nature-kit) | CC0 | 116종, glTF. 잎 텍스처는 버리고 형태만 쓰거나 덩어리 나무와 비교 |
| 자전거 | [OpenGameArt 저폴리 32종](https://opengameart.org/node/180087), [Quaternius Public Transport](https://opengameart.org/node/83020) | CC0 | 둘 다 자전거 태그 있음. 바퀴 분리 여부 확인. 안 되면 `code/src/bike.js`를 그대로 사용 |
| 개별 검색 | [Sketchfab](https://sketchfab.com), [Poly Pizza](https://poly.pizza) | 모델마다 다름 | Downloadable + CC0/CC BY만 |

### 라이선스 규칙
- 허용: CC0, CC BY(`CREDITS.md`에 표시).
- 금지: NC(비상업), ND(변경 금지), Editorial, 라이선스 표기 없음, 다른 게임에서 추출한 모델(ripped).
- CGTrader의 "Royalty Free License (no AI)"는 약관을 사람이 확인하기 전에는 쓰지 않는다. 이 작업은 AI 에이전트가 파일을 다루기 때문이다.
- `CREDITS.md` 형식: `파일 | 제목 | 제작자 | URL | 라이선스 | 받은 날짜 | 수정 내용`

### 사람이 할 일
Sketchfab과 Mixamo는 로그인이 필요하다. 에이전트는 후보 URL 3개를 제시하고, 사람이 받아 `assets/raw/`에 넣는다. 로그인 정보나 API 토큰을 에이전트에게 주지 않는다.

## 합격 기준

`node tools/inspect_glb.mjs assets/raw/*.glb`

| | 캐릭터 | 자전거 | 환경 소품 |
|---|---|---|---|
| 삼각형 | 3천~2만 | 1천~1.5만 | 100~3천 |
| 리깅 | `skinnedPrimitives` 1 이상 | 불필요 | 불필요 |
| 필수 본/노드 | 골반, 척추, 목, 머리, 양쪽 허벅지/종아리/발/상완/전완/손 | 앞바퀴, 뒷바퀴, 핸들, 크랭크, 페달 2개 분리 | |
| 화풍 | 얼굴이 단순하고 옷 형태가 큼직함 | 실루엣이 명확함 | 큰 면 위주 |

## 변환 절차

1. **FBX → GLB**: Blender에서 불러와 내보낸다. Mixamo는 "FBX Binary, With Skin, T-pose"로 받는다.
   ```bash
   blender -b --python-expr "import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath='assets/raw/c.fbx'); bpy.ops.export_scene.gltf(filepath='assets/char.glb', export_format='GLB')"
   ```
2. **리깅이 없는 캐릭터**: Mixamo 자동 리깅에 올린다. 사람만 있어야 하고 T/A 포즈여야 한다. 자전거에 앉은 메시는 자동 리깅에 맞지 않는다.
3. **방향과 크기**: +Y 위, +Z 앞. `main.js`가 키를 1.68m로 맞춘다. 뒤를 보면 부모 노드를 Y축 180도 돌린다.
4. **본 매핑**: `code/mixamo.map.json`을 복사해 `inspect_glb`가 출력한 joints 이름으로 바꾼다. GLTFLoader는 이름에서 `:`과 `.`을 제거한다(`mixamorig:Hips` → `mixamorigHips`).
5. **색**: 같은 파일의 `colors`에 `{"재질이름": "팔레트색"}`을 적는다. 재질 하나에 텍스처로 옷 색이 다 들어 있으면 Blender에서 면을 골라 재질을 피부/머리/상의/하의/신발로 나눈다.
6. **확인**:
   ```bash
   npm run capture -- captures/char "rig=/assets/char.glb&map=/assets/char.map.json"
   ```
7. **최적화**(확인 후 마지막에만):
   ```bash
   npx @gltf-transform/cli optimize assets/char.glb public/char.glb --compress meshopt --texture-compress webp --texture-size 512 --simplify false
   ```
   로더에 `loader.setMeshoptDecoder(MeshoptDecoder)`를 추가한다. 노드가 합쳐지면 바퀴와 크랭크를 못 돌리므로 자전거에는 `--join false --flatten false`를 더한다.

참고: 이 파이프라인은 three.js 예제의 Mixamo 리그 캐릭터(Xbot)로 끝까지 실행해 확인했다. 모든 샷에서 IK 도달 오차 0이었다. 손가락은 펴진 상태로 남으므로 그립 포즈는 별도로 만들어야 한다.
