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