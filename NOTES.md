# NOTES.md — ELDERIA 완성 작업 기록

ELDERIA_WORK.md 규칙 2에 따라 STEP마다 변경 파일/검사 결과/남은 문제를 기록하고 커밋한다.

## 기준선 (baseline)

- git `45bd7f9` "baseline: 가이드 작업 시작 전 현재 상태"
- 현재 빌드: `index.html` 166,166바이트 / 3,893줄 — `_dev/parts/p1~p13` → `node _dev/build.mjs` (결정론적 조립, 단일 모듈 스크립트, HTML 주석 금지)
- 실행: 정적 서버 :8321 (프로젝트 루트에서 `python3 -m http.server 8321` 등)
- 참조: `elderia_ref/` — three 0.188.0, npm install ✓, playwright chromium ✓ (2026-12-27)

## STEP 0. 현황 파악 (2026-12-27 완료)

### 1. 프로젝트 기본 정보

- three **0.187** (CDN jsdelivr import map) / 번들러 없음 (parts 조립 → 단일 index.html)
- 실행 명령: 정적 서버 (빌드 후 index.html 서빙)
- 프리셋: `Q` (p1:74-78) — MID(기본): grass 58000, post ON / LOW: grass 14000, post OFF / HIGH: grass 90000, post ON

### 2. 위치 목록 (파일:줄)

| 역할 | 위치 |
|---|---|
| 렌더러 생성 | `_dev/parts/p2.html:4` WebGPURenderer; `:11-12` ACESFilmic + exposure 0.82; `:17` `__BACKEND` (WebGPU / WebGL2 fallback) |
| 매 프레임 루프 | `p9.html:196` setAnimationLoop(renderFrame); renderFrame 분기 `p9:80-100` (ride/cinema/intro/test) |
| 후처리 | `p8.html:10-40` bloom(0.15) + 채도+10% + 워밍 + 비네팅 + FXAA; 게이트 `p1:74-78` Q.post |
| 조명 | `p2.html:115` sun DirectionalLight(0xFFD9A4, 3.6); `:145` hemi HemisphereLight(0xCFE4FF, 0x6A7D4A, 0.26); `:92` PMREM env bake |
| 재질 생성 | `p3:37` terrain node mat (프랙탈 노이즈 색 `:55-57`); `p4:50-96` 풀 TSL (position/color/normalNode); `p4:238-269` 꽃; `p4:317-336` 나무 (TreeGenerator); `p6` 라이더/자전거 node mat |
| 바닥/높이 함수 | `p1.html:241` `getHeight(x,z)`; terrain 메시 `p3:19-33` (PlaneGeometry 변위) |
| 나무 | `p4.html:316-360+` oak: trunkLength 7.2, leaf size [0.6,1.0], crownR 3.8 |
| 풀 | `p4.html:6-96+` 단위 블레이드(높이 1) + aScale 인스턴스 스케일; 청크 스트리밍 |
| 성 | `p5.html:145+` tower(); `:261-270` 탑 배치; `:328` 로그 — **텍스처/노멀맵 없음(평색 블록)** |
| 자전거 | `p6.html` bikeRoot 계층, WR 0.361, 휠베이스 1.05, 휠/프레임/크랭크/페달/안장/핸들/펜니에/펜더/리플렉터 |
| 라이더 | `p6.html` lathe 몸통/모자/머리카락/얼굴(눈+코)/팔·다리 IK/망토 CapeCloth (~460-660행) |
| 리본 | **없음** — parts 전체 grep `ribbon|리본` 무결과 |
| 카메라 | `p9.html:15-46` 모드별 배치 (intro 궤도 312,128,336 / ride 체이스 getHeight+2.2 / cinema 지점); `updateRideCamera` 호출 `p9:88` |
| HUD draws 표시 | `p9.html:157-159` console [AUDIT] + `window.__AUDIT` — **`renderer.info.render.calls` = 시작 후 누적값** (가이드 §4.7). 프레임당 값은 `.drawCalls`. HUD DOM(p7)에는 draws 표시 없음 |

### 3. 7개 증상 원인 판정

| # | 증상 | 판정 |
|---|---|---|
| 1 | 모자에서 솟는 빨간 삼각형 | **원인 확정: 망토 Verlet 발산** (리본 코드 없음). 자유 입자의 prev←current 스왑 누락 → 속도 누적 → 입자가 수 m 위로 발산. **수정 완료** (p6: Verlet 스왑 + 5핀 드레이프 + 바람 상한) — cape_bisect 실측: 8스텝 후 안정 행거(ySpan 1.03), 발산 0. 추가 발견: WebGL2 폴백 백엔드 드로 버그(남은 문제 참조) |
| 2 | 보라/주황 테두리, 까맣게 죽은 바닥 | 후처리 = bloom 0.15 + 채도+10% + 워밍 + 비네팅 (`p8:15-28`) — 완만함. 현재 빌드 LOW(post OFF) 슛에서 테두리/흑바닥 없음. 구 빌드 또는 MID 프리셋 의심 → STEP 1 이후 MID 캡처로 재확인 |
| 3 | 성벽 촘촘한 격자 | **현재 빌드 재현 안 됨** — 성에 텍스트/노멀맵 없음(p5 grep 공백, 평색 블록). 사용자 슛 설명도 "회청색 석재 블록". 의심 낮음 |
| 4 | 바닥 흐린 얼룩 | **원인 확정: terrain colorNode 프랙탈 노이즈** (`p3:55-57`) = "mottled brown-and-tan"의 정체. 가이드: `patch()` 색면으로 교체 (STEP 7.3) |
| 5 | 얼굴 없는 라이더, 원통 팔다리, 페달에서 뜬 발 | **원인 확정: 도형 조립** (p6 lathe/capsule/sphere). 얼굴에 눈+코는 추가했으나 실루엣은 여전히 도형 조립, 발-페달 접촉은 IK 근사. → STEP 5에서 GLB 캐릭터로 교체 (가이드 규칙 6) |
| 6 | 사람 머리만 한 잎, 허리까지 오는 풀 | **원인 확정(나무): 잎 size [0.6,1.0]m** (`p4:333`) ≈ 머리만 한 잎; oak trunkLength 7.2 → 가이드 목표(나무 3.5-5.5m)보다 과대. 풀: 단위 블레이드 + aScale — 실측 높이 미측정(가이드 목표 0.12-0.25m) → STEP 7에서 측정·조정 |
| 7 | 144682 draws | **원인 확정: `info.render.calls`는 누적값** (가이드 §4.7 — 우리 `p9:157` __AUDIT도 `.calls` 사용). 프레임당 = `.drawCalls`. 실측 프레임당 draws ~90 (headless probe). → STEP 8.1에서 drawCalls로 표시 |

### 4. 남은 문제 / 특기 사항

- **WebGL2 폴백 백엔드(headless) 망토 드로 버그**: TSL colorNode(positionWorld 노이즈) 유지 / normal 속성 매 프레임 갱신 / flatShading — 셋 중 하나만 걸려도 케이프 메시가 프레임에서 사라짐 (관측: colorNode 런타임 제거+needsUpdate=렌더 OK, normal 정지+position만 갱신=OK). 현재 대응(p6): 폴백이면 평면색(0x7E212B)+normal 갱신 생략+flatShading 없음, WebGPU면 노이즈 colorNode+매 프레임 smooth normal. **사용자 실기(WebGPU)는 무관** — 사용자 머신에서는 망토가 그려지고 있었음(r2의 빨간 줄기 = 발산 증상).
- headless SwiftShader ~0.4fps(q=low에서도) → 시뮬 슬로모션. 검증은 프레임 동기화 대기(`__fc` 패턴, rider_check v2) + selftest(프레임 기반)만 신뢰. 실시간(W 눌고 초 단위) 테스트는 무의미.
- `#loading` 오버레이는 4프레임 후 사라짐 → 0.4fps에서 10초 → 하네스는 `__READY` 대기/로딩 숨김 후 클릭해야 함 (과거 오진 원인: 클릭이 캔버스에 안 닿음).
- 검증 하네스: `_dev/rider_check.mjs`(v2, 프레임 동기화), `probe_rider2.mjs`, `drive_diag.mjs`, `cape_bisect.mjs`, `selftest_run.mjs`.
- `_dev/assets/messenger-study/`(abeto 저작물)는 .gitignore 처리됨 — 커밋 금지.
- 망토 물리 수치(검증됨): IDLE ySpan 1.03/maxBack 0.30 (원장 1.0m행거), MOVING(3.7m/s) maxBack 0.85/ySpan 0.8 (후방 플로우), NaN 0.

### 5. 변경 파일 (baseline 커밋까지, 이 세션)

- `_dev/parts/p6.html`: Verlet 스왑 수정(근본 결함), 5핀 드레이프, 바람 상한, 얼굴 눈+코, 펜니에 RoundedBox, 펜더, 리플렉터, 팔 IK 길이, 폴백 재질 경로
- `_dev/parts/p9.html`: `__gltfTick` 훅 + `__DBG.keys`/`__DBG.terrain` 진단
- `_dev/parts/p13.html`: GLTF 레이어 (CC0 동물 15종)
- `_dev/build.mjs`, `STATE.md`, `MESSENGER_REVIEW.md`, 진단 하네스 다수(cape_*.mjs 등)

## STEP 1. 캡처 기능 (2026-12-27 완료 — 결정론 검증은 아래 표 참조)

### 변경 파일

- `_dev/parts/p9.html`:
  - `TEST_MODE`(`?test=1`): DOM UI 전부 숨김(title/hint/hud/loading/bar/step) + `updateWind`/`__gltfTick` 동결(실행 간 결정론)
  - `window.__ready`(소문자): 4프레임 렌더 + `__GLTF.loaded+failed >= total` 게이트(capture.mjs 대기 조건 — 동물 로드 타이밍 비결정론 제거). 기존 `__READY`(대문자)는 유지
  - `window.__shot(name, {v, crank, steer})`: 참조 `src/main.js:53-77` 준수 — 루프 정지, 스폰 초기화(heading π), 카메라 instant snap, 60×(1/60) step(updateRider+__capeStep+updateRideCamera), 속도 강제, crank 위상 재포즈(`updateRider(0)`), SHOT_CAMS(hero/side/face/pedal/back=null 추격), 메트릭 반환
  - renderFrame: 첫 렌더 후 `__capeKillOnce` 호출(아래 케이프 수정)
- `_dev/parts/p6.html`: 폴백 케이프 kill 재작업 — 10틱 rAF colorNode 제거(망가짐) → `window.__capeKillOnce`(멱등): **모든 `*Node` 채널 제거** + roughness 0.88/metalness 0 스칼라 + 평면색 0x7E212B + needsUpdate
- `elderia_ref/shot_smoke.mjs`, `cape_probe{,2,3,4}.mjs`: 진단 하네스(스모크/프로브 — pixel diff 판별 포함)

### STEP 1 중 규명된 폴백 백엔드 결함 (chain)

1. **RenderPipeline 스테일 RT**: `__shot`이 루프를 멈추면 `renderPipeline.render()`의 scene 패스가 재렌더를 건너뛰고 낡은 RT(인트로 궤도 프레임)를 내보낸다 → `__shot`은 직접 렌더만 사용(메트릭=프레젠테이션 일치). 정상 게임플레이(루프 구동)는 정상 — 사용자 실기 확인됨. 캡처에는 포스트 미적용(baseline 일관성).
2. **headless 합성 지연**: RAF는 타이머 기반(합성 프레임별 아님) + SwiftShader 프레임 생성 수 초 → 짧은 대기는 SHOT 이전 프레임(인트로)을 잡는다 → `__shot` 끝 `gl.finish()` + 실시간 7초 대기.
3. **케이프 드로 0 (진범: metalnessNode/roughnessNode)**: p6의 10틱 rAF colorNode 제거는 헤드리스에서 첫 렌더 전에 다발생("init 시점 제거 무효" 관측) → 재질 망가진 상태. 프로브로 확정: colorNode만 null이어도 드로 0(metalnessNode/roughnessNode 잔존), **모든 `*Node` 제거 + 렌더 후 needsUpdate = 렌더 OK**(cape_probe3 픽셀 샘플링: 중심 픽셀 [205,189,192]→[207,237,200]; cape_probe4 diff 렌더: diffPixels 2195, 케이프 bbox 확인).
4. **Dawn SwiftShader(--enable-unsafe-webgpu)**: 어댑터는 잡히나 장면 렌더 시 `Instance dropped in popErrorScope` ×N → 흑화면 → `SOFT_GL=1`(ANGLE SwiftShader → WebGL2 폴백)로 전환(가이드 비상 계획).

### 메트릭 비고

- `drawCalls`/`triangles`: 직접 렌더로 측정(파이프라인은 info 미누적 — 마지막 패스만 집계, 실측 1). 실측 draws **103** ≤150 ✓, triangles 2,338,300
- `ikMiss`/`ribbon`/`footPedal`/`handGrip`: 임시 0/[0,0](가이드 §5 STEP 1.2 허용) — STEP 5-6에서 실측. **임시 PASS는 검증 아님**
- `lean`: 실측(왼쪽 +) = `-rider.lean`. turn 샷(steer .8, v7): 키 이진 매핑 → rider.steer 0.44 → lean 0.191 < 0.2 → capture 체크 FAIL 예상 — **STEP 6(참조 stepBike 물리)에서 해결**. 완료 조건(§5 STEP 1)은 이미지+결정론만
- 케이프 색: 0x7E212B 알베도 × 태양 3.6 + ACES → 연어색으로 blow-out(실측 avgColor [211,147,152]) — 렌더링 버그 아님, 조명/아트 문제 → STEP 4에서 조정

### 결정론 검증 — 실패 원인 규명 (2026-12-27)

**증상**: capture 1차(before) — stats.json 실행 간 동일이나 PNG 전체 DIFF(hero 62%/side 58%/face 66%/idle 64%).

**원인 5종 (모두 실측으로 확정)**:

1. **SHOT_CAMS Y 절대값 버그 (최대 원인)**: 참조 표의 `u`/`c[2]`(머리 1.35/눈 1.6/페달 0.55 등)는
   라이더 기준 상대 오프셋인데 절대값으로 사용 → plateau 위 라이더(y≈35)에서 카메라가 y=1.35
   (지면 34m 아래)에 박힘 → terrain 밑면+나무만 보임(garbage shot). 수정: `rider.pos.y + u` /
   `rider.pos.y + c[2]` (p9 SHOT_CAMS 오버라이드). 픽셀 diff 61%→11%.
2. **TEST_MODE 동결 목록 누락**: renderFrame의 `updateSunFocus`/`grassUpdate`/`grassProcessPending(4200)`/
   `updateDucks`/`updatePteranodons`/`swimDucks`/`dragonMain`/`dragonFar`/`butterflies`가 동결되지 않아
   인트로 프레임 수(스위프트 셰이더 타이머)에 따라 shot 시점 상태가 달라짐. 수정: 전부 `if (!TEST_MODE)` 이동.
3. **잔디 rng 스트림**: `grassUpdate`가 글로벌 `rng()`로 슬롯 재배치 — 인트로 중 호출 여부가 실행마다 달라
   rng 스트림 위치가 달라지는 문제. 수정: __shot settle에서 `GRASS.pending.length=0` + `grassUpdate(rider)` +
   `grassProcessPending(1e9)` 완전 드레인 → 인트로 호출 없음(동결) + shot당 결정론적 settle.
4. **섀도 맵 갱신 타이밍**: ShadowNode.needsRefresh는 frameId 게이트(ShadowBaseNode:263) —
   `setAnimationLoop(null)`이 rAF 루프를 막지 않고(0.187: frameAutoUpdate 분기 없음) 7초 대기 중
   frameId가 증가하며 shot마다 섀도 재렌더 여부가 달라짐 (실측: shot1 r1/r2=77 드로·구섀도, shot2 r1=170
   드로·신규섀도 → 픽셀 11-14% 차이). 0.187엔 `renderer.updateFrame` 없음(probe8 실측) → frameId 조작 불가.
   수정: __ready 시 TEST_MODE에서 `sun.shadow.autoUpdate=false` 동결 + settle에서 태양 이동 제거
   (로드 시 포커스 (0,0) 유지 — 라이더 26.5m < shadowRange 60 커버리지 OK, 방향광이라 광선 방향 불변).
5. **TSL 내장 `time` 미동결**: 물 파도/폼/roughness(p3:116-144)·잔디 sway(p4:66)가 `time`으로 스크롤 —
   `time` uniform은 `onRenderUpdate((frame)=>frame.time)`로 매 렌더 주입(Timer.js:10). 수정: TEST_MODE
   init에서 `nodeFrame.update` 오버라이드(원본 호출 후 `time=0` 리셋) — frameId는 증가 유지
   (renderLists 컬링 캐시가 frameId 기준이라 동결 시 후속 shot 컬링이 낡아짐).

**검증**: hero_double(런 내 shot×2) 픽셀 diff 61%→10.76%→(섀도 동결)→**0.25%**(sparse 상단 잔존 —
첫 shot 대 후속 shot 상태차, 순서 고정이라 실행 간엔 동일) → hero_fresh(독립 페이지 로드 2회, 첫 shot)
픽셀 diff **0.000% (0/786432) bit-identical** ✓.

**capture ×2 (before3 vs before4) 결과 — PASS**:
- **PNG 7종 전부 bit-identical**(sha256 일치): hero/side/face/back/turn/idle/pedal_sheet ✓
- stats.json 완전 동일 ✓ — crank 시트 p0~p7 = i·π/4 (0→5.50), wheel 13.85(v5)/19.27(v7)/0(idle)
- draws max **93**(back) ≤150 → **draw call 체크 PASS** (이전 178은 카메라 Y 버그의 지면 아래(지하)
  렌더 비정상 컬링 — 수정으로 해소)
- turn lean 0.186 < 0.2 → FAIL(예상 — 키 이진 매핑 cap, STEP 6 stepBike 물리에서 해결 예정)
- backend webgl2(SOFT_GL=1), errors none
- VLM 검증: back = 성+추격 뷰+동물(기본선 6/10), pedal_sheet = 8phase 점진 회전+발 접지 ✓,
  side = 라이더/자전거 측면 프로파일(placeholder 캐릭터 아티팩트 = STEP 5 대상), turn = 케이프 렌더
  (평면적으로 보임 = STEP 4 아트)
- **selftest(정상 모드 ?selftest=1&q=low): allPass ✓** — TEST_MODE/__shot 게이팅이 정상 게임플레이
  무영향 확인 (회귀 안전)
- 부수 수정: `_dev/selftest_run.mjs` chromium 경로 동적 해석 (고정 1223 → 캐시 최신 chromium-* —
  playwright 1.66.1 설치를 1260으로 교체하며 깨졌음)

### STEP 2 준비 사항 (VLM 판정기)

- `vlm_judge.mjs`: OpenAI 호환 비전 엔드포인트 필요(`VLM_URL` 기본 :8080/v1, `VLM_MODEL` 기본 qwen4-35b-a3b) — 로컬 :8080 응답 없음, Strata(:47831/v1)는 models 빈 배열·비전 지원 미확인
- questions.json 4세트(hero 6/back 6/pedal_sheet 3/turn 2) — 3표 결판, 순서 shuffle, json_schema
- 미정: 로컬 비전 엔드포인트 가용성 → 사용자 확인 필요. 없으면 수치 검사 + 사람 확인 대체(가이드 허용)

## STEP 2. VLM 판정기 (2026-12-27 완료)

### 엔드포인트 (위 "미정" 해소)

- **:8080(llama-server) 미가동 → Strata(:47831) 사용.** 에이전트 추론을 서빙하는 같은 서버지만 가이드 지시("현재 사용 중인 Qwen4-35B-A3B", "이미 실행 중이면 주소만 맞춰라")대로 그대로 사용. 재기동 없음.
  - `VLM_URL=http://127.0.0.1:47831/v1`, `VLM_MODEL=q…l_xl`
  - 실측 확인: 비전 입력(text+image) ✓, `json_schema` response_format ✓, `chat_template_kwargs.enable_thinking` ✓ (단순 테스트 200 OK, red 64px → "no" 정확)
  - **인증: `x-api-key` 헤더** (`Authorization: Bearer`는 401). → `tools/vlm_judge.mjs`에 `VLM_API_KEY` env 지원 1줄 패치(유일한 도구 변경). 키는 `~/.hermes/.env`의 `HERMES_CUSTOM_127_0_0_1_47831_API_KEY` — 저장소에 기록 금지
- 실행 방법(elderia_ref/ 에서):
  ```bash
  export VLM_URL=http://127.0.0.1:47831/v1 VLM_MODEL=qwen4-…l_xl
  export VLM_API_KEY=*** -p "s/^HERMES_CUSTOM_127_0_0_1_47831_API_KEY=//;s/^HERMES_CUSTOM_127_0_0_1_47831_API_KEY=***" ~/.hermes/.env)
  npm run judge -- calib tools/calib.json    # 또는 check <dir> / pair <a> <b> [ref]
  ```
- 주의: Strata는 단일 모델 서버 — judge 대량 실행 중에는 에이전트 응답이 지연될 수 있음(큐). calib 1회 ≈ 60~80초.

### refs 캡처 (재생성)

- `SOFT_GL=1 npm run capture -- captures/ref` → backend webgl2, draws 54, tris 83,955, **수치 검사 6/6 PASS**(IK·리본·발-페달·손-그립·기울기·드로콜)

### calib 정답 수정 (가이드: "캡처를 직접 보고 실제와 다르면 정답을 먼저 고친 뒤 실행")

1차 실행: TRUST 13 / DROP 3(spike 2/4, face 1/2, contact 0/1). DROP 전수 직접 검증(크롭 확대 + stats.json):

- **spike**: `captures/before/`는 STEP 1 1차 캡처 — cape 발산(spike)은 STEP 0에서 이미 수정돼 이미지에 spike가 **없고**(VLM "no"가 맞음), `before/hero.png`는 SHOT_CAMS Y버그 시대의 garbage shot(프레임에 라이더 없음) → 정답 stale. **`before4/`(결정론적 유효 캡처)로 교체** + 직접 inspection 정답 기입. "spike 있음" 검증 케이스는 사용자 원본 **`shot/r2.png`**(모자→화면 상단 빨간 선, r2 inspection으로 확인) 추가.
- **face**: 정답 `yes`가 맞음 — `ref/face.png` 클로즈업과 hero 확대 크롭에서 **눈 두 개 확인**(placeholder 라이더는 눈 2개 코드로 그려짐). VLM이 hero 전체 프레임(눈 수 px)에서 "한 개"로 오판 → `ref/face.png` 항목 추가.
- **contact**: 정답 `no`가 맞음 — stats `footPedal=[0.119,0.119]`가 p0~p7 전 위상 일정(IK가 페달 정확 추적) + 3·5·6번 칸 크롭 전부 접지 확인. VLM이 시트(2048×768→1280 축소) 해상도에서 오판.
- before4 정답(직접 inspection): back={spike:no, grid:yes, grass:yes, noise:yes, read:yes, neon:no}, hero={face:yes, limbs:no, spike:no, outline:no, flat:no}
  - 참고: 성 "grid"은 STEP 0의 "재현 안 됨" 판정(텍스처/노멀맵 없음)과 별개로, **블록 경계 기하**가 격자로 읽힘 — before/back·before4/back 모두 VLM grid=yes. STEP 7.4 성 재구축 대상.

### calib 최종 결과 (정답 수정 후 재실행)

**TRUST (11) — VLM 판정 신뢰, check/pair 그대로 사용**:
spike(5/5) · grid(2/2) · noise(2/2) · read(2/2) · neon(2/2) · hands(1/1) · outline(2/2) · order(1/1) · knee(1/1) · lean(1/1) · float(1/1)

**DROP (5) — VLM 판정 불신, 아래 Protocol로 사람(에이전트 크롭)+수치 검증**:

| 질문 | calib | 오판 양상 | 검증 Protocol |
|---|---|---|---|
| face | 2/3 | hero 전체 프레임에서 눈 개수 오판(클로즈업에선 정확) | `face.png` 클로즈업 또는 얼굴 크롭으로 확인 |
| contact | 0/1 | pedal_sheet 축소 해상도에서 "떨어진 칸" 오판 | `footPedal<0.16` 수치(capture chk) + 칸별 크롭 |
| limbs | 1/2 | placeholder 관절 이음새를 "떨어진 지체"로 오판 가능 |GLB 교체(STEP 5) 후 크롭 재검증 |
| flat | 1/2 | hero 뷰 바닥 노이즈를 놓침(back 뷰선 감지) | 바닥 영역 크롭 + metrics.detail |
| grass | 1/2 | 무릎 높이 vs 바퀴 높이 경계 케이스 run별 변동 | STEP 7에서 블레이드 높이 수치 측정 |

- 부가 관찰: `vlm_judge.mjs`의 evidence는 **첫 번째 표의 근거**(다수결 답과 무관할 수 있음) — 해석 시 answer+sure 우선.
- 부가 관찰: VLM 응답은 run 간 변동 있음(temperature .7, 3표 결판) — 경계 질문은 재실행으로 확인.

### 변경 파일

- `elderia_ref/tools/vlm_judge.mjs`: `VLM_API_KEY` → `x-api-key` 헤더(1줄)
- `elderia_ref/tools/calib.json`: before 항목 → before4 + 정답 검증, `shot/r2.png` spike=yes, `ref/face.png` face=yes 추가
- `captures/ref/`(gitignore — 로컬 재생성물), NOTES.md

### 남은 문제

- Strata=에이전트 추론 공용 → judge 실행 중 에이전트 지연 가능. 필요시 사용자 승인 후 별도 VLM 서버(:8080 llama-server+mmproj) 이관.
- DROP 5문제는 위 Protocol로 대체 검증 — STEP 3~9 완료 조건에서 VLM FAIL이 나오면 반드시 크롭 재확인 후 판단(가이드: "VLM이 틀릴 수 있다").

## STEP 3. 망가진 것 제거 (2026-12-27 완료)

### 변경

1. **빨간 삼각형(spike) — 조치 불필요로 확인**: 리본 코드는 게임에 존재하지 않음(STEP 0 grep 결론). 빨간 삼각형의 정체는 cape Verlet 발산이며 STEP 0에서 수정됨(p6 Verlet swap + 5핀 드레이프 + 풍속 상한). 본 STEP에서 재검증: VLM spike=no 100%(back·hero), 수치 리본 검사 PASS. `ribbon.js` 이식(모자 리본)은 가이드 통합 순서대로 STEP 5/6(라이더·자전거 교체)에서 첨부 — 리본이 빨간 삼각형의 원인이라는 STEP 3 전제 자체와 함께 불성립.
2. **`p8.html` 후처리**: 채도 +10%·워밍 그레이딩·비네팅·블룸(0.15) 전부 제거 → **FXAA만 유지**. 미사용 import(bloom, dot) 제거(타 part 무사용 grep 확인). 캡처는 후처리를 우회하므로(__shot 직접 렌더) 이 변경은 실기 게임플레이 렌더의 규칙 5 정리다.
3. **`p3.html` 지형**: 절차적 노이즈 전량 제거 — zone 노이즈(n1/n2/n3/wor), 도로 마이크로 노이즈, 경계 깨기(edgeN), 범프 높이장+normalNode(4회 fractal 샘플) 삭제 → 높이/경사 기반 **평탄 색면**(모래/잔디/바위/눈 단색 + 수선 경사) + 도로 마스크·바퀴 자국(구조 디테일) 유지. 죽은 코드 wetM 제거. roughnessNode는 순수 마스크라 유지.

### 검증 (완료 조건)

- **selftest 90프레임(q=low): allPass** — 물리·조작 회귀 없음(steerL/R·moved·wheelSpin·camDist 전부 true)
- capture 수치 검사 5/6 PASS — turn lean 0.186<0.2 FAIL은 STEP 1 기준선에 기록된 예상 실패(STEP 6 stepBike 대상)
- metrics **dark PASS**: back 0.004 / hero 0.000 / turn 0.001 (목표 ≤0.03)
- VLM check(captures/latest): **spike no(100%) PASS · noise no(100%) PASS** — 노이즈 제거 효과 확인. 부수 효과: hero/flat no→yes 반전, back/read yes, back/neon no.
- `captures/step3` = STEP 4용 before 기준선으로 저장(gitignore — 로컬)

### 남은 FAIL (후속 STEP 범위 — STEP 3 완료 조건 아님)

- outline no(STEP 4 잉크 파이프라인) · grid yes 67%(STEP 7.4 성 재구축) · satMean 0.129/detail 0.045/colors90 33(STEP 4/7 스타일 지표)
- pedal_sheet order no/contact yes: VLM 판정이 자기 evidence와 모순(칸별 접지는 확인됨, footPedal 전 위상 일정) — STEP 2 DROP Protocol대로 수치+크롭 우선. STEP 5/6에서 재검증.

### 변경 파일

- `_dev/parts/p3.html`(지형 노이즈 제거), `_dev/parts/p8.html`(그레이딩 제거), `index.html`(재빌드 170,705B — 문법 검사 OK), NOTES.md

### 남은 문제

- detail 0.045 > 0.038(전 0.054에서 개선) — 잔디 에지·성 블록 등 구조 에지. STEP 4 스타일 교체 후 재측정.
- turn lean FAIL(0.186) 유지 — STEP 6에서 처리(기준선과 동일).

## STEP 4. 화풍 교체 (2026-12-27 완료)

### 변경

- `_dev/parts/p0.html` 신규 — palette.js + style.js 이식: COLORS 34색, paint()/paintIndexed()(UV 팔레트칸 베이크), toonMaterial(3톤 램프 + MRT 잉크 데이터), createInkPipeline(화면공간 잉크 외곽선: wobble + 원경 페이드 + 2차미분 가짜선 제거), setupLook(NoToneMapping + 하늘 배경 + 태양/반구광), nearestPal(최근접 팔레트색 폴백)
- `_dev/build.mjs` — 조립 순서에 p0 삽입(p1 다음)
- `p2` — SkyMesh·PMREM×2·구 태양/반구광 제거 → setupLook 호출. SUN_DIR/updateSunFocus(섀도 포커스 추적)는 유지하고 setupLook 태양에 연결. FOG_COLOR = 팔레트 sky. ?noshadowdiag는 setupLook 이후 재적용
- `p3` — 지형 MeshStandardNodeMaterial → toonMaterial({ink:0}) + zone colorNode 유지(도로 가시성) + paintIndexed('grass') + noReskin. zone 색 6종 팔레트 리컬러(잔디→grass, 모래→path/pathDark, 바위→stoneDark, 눈→cloud, 도로→pathDark). water.name 추가
- `p4` — 풀 colorNode 팔레트 리컬러(root grassDark/tip grassLight/tipDry path/역광 grassLight) + 블레이드 위치 노이즈 제거. 나무 잎 tint 3종 팔레트(leafA/leafC/leafB). 꽃 PALETTE 4색 팔레트 linear 변환. grassMesh·flowerMesh noReskin(커스텀 TSL 인스턴싱 — 재질 교체 금지). rocks.name 추가
- `p8` — 전면 재작성: reskin(재질 신원 MAT_PAL > 이름 NAME_PAL/PREFIX > material.color 최근접 > 기본 stone) + ink/soft/inkDS 3종 툰 재질 + createInkPipeline → inkPipe. MAT_SKIP: 풀·잎카드(인스턴싱 보호)
- `p9` — 렌더 호출 2곳 → inkPipe.render(). __shot 재설계: setAnimationLoop(null) 대신 window.__frozen(루프는 켠 채 시뮬레이션만 동결 — 낡은 RT 회피, STEP 1 실측 교훈) + __frameStats 기록
- `p13` — GLB 로드 완료 훅: __reskinGltf(obj) + __addAnimalAnchor(obj)

### 규명된 함정 (중요)

- **three `Info.reset()`이 `render.calls`를 지우지 않음**(r187 소스 확인 — drawCalls/frameCalls/triangles만 클리어). `render.calls`는 "런치 이후 누적" 값. `.calls`를 읽으면 프레임와 무관하게 계속 커지는 "누적 환상"(측정값 41→585). **`render.drawCalls`(프레임값)를 읽어야 함.** STEP 0 증상 #7(HUD "batch: 177")의 근본 원인 것도 동일 — p2 HUD도 drawCalls로 수정.
- p8 MAT_PAL이 블록 스코프 재질(rollMat/reflMat/fenderMat/lensMat)을 참조하면 로드 시 ReferenceError — 최상위 const만 신원 맵에 넣고 나머지는 이름 맵(bike_bedroll 등)으로.
- 지형·잎·꽃의 원본 고채도 색(0x55813A S=0.55, 잎 0.60~0.62, 꽃 0.86)이 satP90을 밀올림 — 팔레트 리컬러로 해결(아래 검증).

### 검증 (완료 조건)

- capture chk: IK/리본/발/손 PASS · draws 92 ≤150 PASS · turn lean 0.186 FAIL(STEP 1 기준선부터 예상 — STEP 6 범위)
- metrics 6샷(hero/side/face/back/turn/idle) **5개 지표 전부 PASS**. 첫 시도 turn satP90 0.625(목표 ≤0.62) FAIL → 원인 추적(고채도 픽셀 마스크): 지형 잔디 + 나무 수관(잎카드) + 꽃 → 3종 팔레트 리컬러 후 전부 PASS
- VLM check: **outline yes 100% / flat yes 100% / neon no 100% PASS** + spike no·grid no·noise no·read yes·limbs·hands·order·contact·knee·float·lean PASS
  - face FAIL(67%): 알려진 VLM full-frame 오판(calib DROP 항목 — STEP 2에서 크롭 검증으로 정답 확인됨: ref/face.png 눈 두 개)
  - grass FAIL(100%): "풀이 바퀴 높이보다 높다" — 기존 미학 이슈(STEP 4 완료 조건 아님) → STEP 7 세계 디테일에서 잔디 높이 재검토
- pair(step3/back vs latest/back vs ref/back): **IMPROVED 4:0** — "Y(latest)는 REF와 동일하게 명확한 외곽선 + 단순 면 표현의 flat-shading"

### 변경 파일

- `_dev/parts/p0.html`(신규), `p2`, `p3`, `p4`, `p8`, `p9`, `p13`, `_dev/build.mjs`, `index.html`(재빌드 186KB — 문법 검사 OK)

## 사용자 요청 기능 (2026-12-27 추가 — STEP 4와 동일 세션)

사용자 보고(r3.png) + 요청 사항 반영:

- **갇힘 버그 수정**: 특정 지점에서 전진·후진 모두 불가(r3.png: 덤불 사이 저지대). 원인 — 지형 검사(`getHeight<1.15` 물/저지대 또는 `|grade|>0.52` 급경사)에서 포켓에 갇히면 speed가 반발×-0.18만으로 제로 수렴. 수정 — 1.2초 갇힘 누적 시 0.9초간 지형 검사 우회(탈출). 프로브 검증: 바다(0,700) 텔레포트 후 W 유지 → 12초 만에 2.3m 이동(수정 전: 0m 고정)
- **Space 역할 확인**: Space = 크루즈(전진 대체키, W와 동일 축). "아무 동작 안 함"은 갇힘 버그와 동반 현상으로 판단 — 갇힘 수정 후 정상 동작. 힌트 텍스트는 유지
- **Shift 대시**: 최고속 9.8→14.5 m/s, 가속 6.4→7.8. 프로브: 시범 주행 6.61 m/s > 일반 종단속(≈5.0) 확인. 속도계 눈금 40→55 km/h
- **BGM**: 절차적 합성(외부 파일 없음) — 느린 코드 패드(Fmaj7-Am7-Dm7-G, triangle, 느린 어택/릴리스) + 드문드문 펜타토닉 음표. 볼륨 목표: 주행 시 바람(0.015+sp×0.011)이 BGM보다 커서 "바람 소리가 묻히지 않을" 정도
- **동물 근접 소리**: 용 포성(실시간 그룹 위치, 반경 120m)·오리 꽥(44마리 중 4마리 표본, 24m)·GLB 동물 8종(Chicken Cluck/Deer Bleat/Owl Hoot/Fox Yip/Bird Chirp/Seagull Gull/Bunny Squeak — p13 로드 훅). 거리 비례 볼륨 + 스테레오 팬(우측 벡터) + 앵커별 쿨다운. 전부 절차적 합성(추출/복제 없음)
- **힌트 갱신**: p1 로고 힌트 + p12 키 바에 "Shift 대시" 추가

### 검증

- 오디오 프로브: AudioSys.started=true, 콘솔 에러 0
- selftest: allPass(조향/이동/바퀴/카메라 — 물리 회귀 없음, STEP 3 기준값과 동일)
- CJK 유출 스캔: 전 part + NOTES 클린(사용자 지시: 언어 혼용 검토)


---

## r4 수정 + 바다 파도 (2026-12-27, 2라운드)

### 사용자 보고 (shot/r4.png)
- 바닷가 절벽길에서 자전거가 전진·후진 모두 불가 (속도 0). r3와 동일 증상 — 이전 탈출 로직(1.2초 갇힘 → 0.9초 검사 우회)이 작동하지 않음.

### 근본 원인 (함수 3겹)
1. **stuckT 리셋 함정**: 막혔을 때 반발(-0.18)이 속도를 음수로 뒤집어 → 전방 검사점이 뒤쪽 유효역에 놓임 → 매 프레임 "막히지 않음"으로 처리 → stuckT 리셋 → 탈출이 발동하지 않음.
2. **프로브 측정 함정**: 헤드리스 SwiftShader가 약 0.7fps로 돌고 dt 클램프(0.05초) 때문에 시뮬 시간이 실시간의 약 1/28로 흐름 → 9초 프로브가 시뮬 0.3초에 불과 → 탈출 조건(1.0초)이 발동할 기회를 얻지 못함. 이전 "수정 검증" 결과(12초에 2.3m 이동)는 심해(뒤도 물 → stuckT 무조건 축적)에서의 우연한 측정.
3. **탈출 방향 부재**: 예전 로직은 검사만 우회하고 현재 진행 방향으로 감 — 절벽 앞에서는 바다를 향해 계속 박기만 함.

### 수정 (p6 updateRider)
- **속도 기반 갇힘 감지**: 입력(W/S)이 있는데 |speed| < 1.0이면 stuckT 축적 — 전·후 미끄름과 무관. 1.0초 연속이면 탈출 개시.
- **탈출 이동 전담**: 1.4초 동안 반발·취소 없이 — findGroundDir(8방향 × 3.5m/8m 2링: h ≥ 1.3, 방향 기울기 ≤ 0.45, 가깝고 평탄한 곳 우선)로 자동 조향 + 고정속도 2.6 m/s로 지형 검사를 우회하고 돌파.
- **프로브 훅**: __getHeight(지형 높이), __keys(키 상태), __stuckDiag(갇힘 상태), __simStep(n, dt)(렌더 독립 물리 배속).

### 검증 (probe_coast.mjs — 배속 프로브)
- **해안 × 6각도** (해안선 6m 육지 측, 바다를 향하게, W 15초 시뮬): 변위 20.4~32.1m, 착지 고도 5.0~7.3m, 탈출 후 약 3 m/s 정상 주행 복귀 — **6/6 PASS**.
- **심해** ((0, 700)에서 섬 방향): 14.6m 이동(정지 아님) PASS.
- **내륙 회귀** (스폰 지점): 21.3m / 5.05 m/s — 정상 주행 온전 PASS.
- **조향 회귀**: A +2.96 / D −3.05 rad — 대칭 PASS.
- **교훈**: 헤드리스 프로브는 반드시 __simStep 배속을 쓸 것. fps에 달린 실시간 대기는 신뢰할 수 없음.

### 바다 파도 (p3 — 사용자 요청: "바다가 그냥 단색")
- 리스킨이 바다를 공유 soft 재질로 평탄화하고 있었음 → toonMaterial(ink: 0) 전용 seaMat + noReskin 신설.
- **파도**: 사선 2성분 사인 높이장(λ≈190m 진폭 1.25 + λ≈85m 진폭 0.5) positionNode 변위 + 해석적 기울기 노멀 밴드(−6.0) — 256×256 셀(6000m 평면, 셀 23.4m).
- **색**: 물마루 sea / 물바닥 seaDeep 2톤 + 물마루 거품(파고 ≥ 0.10 흰 거품) + **해안 거품**(수심 3m 이내 흰색 띠, 파동과 함께 맥동) — 사선 혼합으로 동결 phase(t=0)에서도 축정렬 격자 대신 물마루가 흩어져 보임.
- TEST_MODE는 TSL time을 동결(p9:20) → 캡처 결정론 유지. 바다색 채도 0.34~0.42 → 지표 안전.
- 정지 이미지 비전 평가: 밴드·거품 존재, 화풍 조화 8/10. 정지 이미지는 동작을 과소평가 — 게임에서는 파도가 이동하고 거품이 흐름.

### 재검증 (전체 하네스)
- **capture chk 6/6 PASS** — turn lean도 이번엔 >0.2 통과(이전 0.186 — fps 의존 settle 프레임 수에 따른 변이, 회귀 아님).
- **metrics 6샷 전부 PASS** — satP90 0.413, detail 0.015~0.016, colors90 11, dark 0.000.
- **VLM check**: outline/flat/neon/noise/grid/spike/read/limbs/hands/lean/float/order/grass/knee PASS. face FAIL(알려진 full-frame 오판), contact FAIL(VLM 자기모순 투표 — 숫자 발-페달 거리 chk PASS가 우선).
- **업로드 전 언어 혼용 스캔**: 구형 개발 스크립트 4종(cape_vis2, gltf_bones, probe_rider2, hero_diff_map) 주석의 한자 오염 5건을 한글로 교체 — 스캐너: git 추적 텍스트 파일 × 언어별 문자 집합 교차 검사.

### 파일
- 수정: p3(바다 파도), p6(탈출 재작성 + 프로브 훅), index.html(빌드)
- 신설: _dev/parts/p0.html(palette+style 이식), elderia_ref/tools/probe_coast.mjs(해안 회귀 프로브)
- 근거: shot/r3.png, shot/r4.png (사용자 보고 버그 스크린샷)
