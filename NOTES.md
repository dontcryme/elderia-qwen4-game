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

## 다음: STEP 1 (기존 게임에 캡처 기능 넣기)

- `window.__ready` + `window.__shot(name, {v, crank, steer})` 추가 (참조 `src/main.js`의 SHOTS/`__shot` 준수)
- `?test=1`이면 시작 화면 건너뛰기
- 검증: `captures/before/` 이미지 생성 + 2회 실행 동일(back.png 결정론)