# messenger.abeto.co 검토 + 무료 에셋 적용 보고서

작성일: 2026-12-26 · 대상 프로젝트: ELDERIA (/mnt/e/dev/llm/fantasy-realm)

## 1. 요약

- **messenger.abeto.co 분석 완료**: three.js r180 + Svelte + 커스텀 .drc 지오메트리 포맷(DRACO 기반 비공개 형식) + KTX2/Basis 텍스처 + BatchedMesh LOD + SkinnedMesh 애니메이션 + EffectComposer/LUT 후처리. 번들(App3D.js 1.9MB) 정적 분석으로 기술 스택 전체를 확정했다.
- **우리 스택(WebGPU+TSL, three r187)으로 구현 가능**: messenger의 핵심 기술은 전부 WebGPU 백엔드에서 동작하거나 대응 경로가 있다 (아래 §3 매핑표).
- **무료 에셋 다운로드 완료**: ① messenger 에셋 264파일/19MB (연구 전용 — 저작권 주의 §5) ② CC0 GLB 17종 (~15MB, 3dvalley 카탈로그).
- **적용 완료 + 검증**: p13 GLTF 에셋 레이어 신설 — 여우/사슴/토끼/병아리/순록/올빼미/용/새/갈매기/소나무/꽃/카트 15개 배치. 로드 15/15, 에러 0, WebGPU + SkinnedMesh + AnimationMixer + KHR_texture_transform 전부 실동작 확인.
- **헤드리스 한계**: messenger 게임 자체는 이 환경(SwiftShader)에서 로더에 정체돼 실행 불가 — 번들 정적 분석이 기술 근거. 실제 게임 화면은 사용자 Windows Chrome에서만 확인 가능.

## 2. messenger.abeto.co 기술 분석 (번들 정적 분석)

| 항목 | 관측값 |
|---|---|
| 엔진 | three.js **r180** (REVISION="180"), 프론트 **Svelte** (svelte-7zu2uc) |
| 번들 | App3D.js **1,926,191B** + webgl.js 3.8KB |
| 지오메트리 | 커스텀 **.drc** 포맷 ~90종 — 매직 "DRACO" + `info` 청크 + varint JSON 메타 + 압축 버퍼 (비공개 형식, DRACOLoader 직접 로드 불가) |
| NPC | 17종 (alien/boss/caveman/chef/diver/factory×3/scientist×2/fox/mountainman/musician/office-worker/oldwoman/owl/scout/threekid/young-lady) + 본 + idle/talk/walk 애니메이션 |
| 아바타 | base + hair1-7 / top1-9 / bottom1-7 / shoes1-7 (액세서리 시스템) |
| 지형 | BatchedMesh + **LOD 4단계** (full / lod1 / lod2 / lod3 + low), chunks:10, terrain="present" |
| 애니메이션 | SkinnedMesh×30 + AnimationMixer×3 (스켈레탈) |
| 렌더링 | InstancedMesh×25, EffectComposer+RenderPass×14, 추적 캐스데이드 섀도맵(2400px), ShaderMaterial 111 + RawShaderMaterial 7 + onBeforeCompile 4 |
| 텍스처 | **KTX2/Basis** 트랜스코딩 (basis_transcoder wasm 67KB), lut.ktx2 (컬러 그레이딩), noise 시리즈 |
| 오디오 | ogg 53종 (ambiances 7 / camera 3 / character 9 / dialogues 7 외) |
| 에셋 경로 | /assets/geometries/, /assets/images/, /assets/audio/, /assets/libs/basis/ — 전부 공개(200 OK) |

**실행 시도 결과**: 하네스 브라우저(헤드리스 Chromium 1223 + SwiftShader)에서 6분 장기 대기 — Svelte UI는 완전히 마운트(#webgl div, 버튼/이모지 UI, 로더 해소, JS 에러 0, 보류 요청 0)했으나 **`<canvas>`가 생성되지 않았다** — WebGLRenderer 초기화가 이 환경에서 에러 없이 실패한 것으로 판단. 사용자 Chrome(실제 GPU)에서는 정상 동작 확인됨(사용자 보고 기준). 기술 분석은 번들 정적 분석으로 대체·보완 완료.

## 3. 우리 스택(WebGPU+TSL r187) 구현 가능성 매핑

| messenger 기술 | 우리 스택 대응 | 상태 |
|---|---|---|
| three r180 WebGLRenderer | three **r187 WebGPURenderer** (WebGL2 대체 경로 포함) | ✓ 동일 엔진 계열, 더 최신 |
| SkinnedMesh+Mixer | WebGPU 스켈레탈 스키닝 지원 — 이번에 여우/사슴/용으로 **실증** | ✓ 동작 확인 |
| ShaderMaterial 111종 | **TSL**(three/tsl) 노드 셰이더 — 이미 사용 중 (mx_noise 등) | ✓ 동등 이상 |
| BatchedMesh LOD | three r187 BatchedMesh + LOD — WebGPU 백엔드 지원 | ✓ 가능 |
| InstancedMesh×25 | InstancedMesh — 이미 사용 중 (풀 58,000 인스턴스) | ✓ 사용 중 |
| EffectComposer/LUT | TSL 후처리(pass, bloom — 이미 사용) + LUT는 3D 텍스처 노드 | ✓ 가능 |
| KTX2/Basis | three examples KTX2Loader + basisTranscoder (jsdelivr) | ✓ 로드 가능 |
| .drc 비공개 포맷 | **직접 로드 불가** — 별도 파서 역공학 필요 (매직/청크 구조는 파악됨). 대안: CC0 GLB 파이프라인 (§4) | △ 파서 별도 |
| Svelte UI | 우리 HUD는 DOM/Canvas 2D — 불필요 | - |

**결론: messenger 스타일의 "현실감 있는 애니메이션 world"는 우리 WebGPU+TSL 스택으로 구현 가능하다.** 유일한 격차는 .drc 에셋 포맷(비공개)이며, CC0 GLB 파이프라인으로 우회·치환하는 것이 실전적 경로다 (이번에 구축+검증 완료).

## 4. 다운로드 + 적용 내역

### 4.1 messenger 에셋 (연구/참고 전용) — `_dev/assets/messenger-study/`
- **264파일 / 19MB**: .drc 지오메트리 ~150 (NPC 17종+본+애니메이션, 아바타+액세서리 31, deliveries 6, 지형 full/lod 전 레벨, birds/grass/butterflies/planet), 텍스처 22 (lut/atlas/noise/grass-blades/water-noises 등 ktx2+png), 오디오 26 ogg
- 스크립트: `_dev/dl_messenger_assets.mjs` (SPA 폴백 검출 포함, 재실행 가능)
- 분석 산출물: `/tmp/messenger/App3D.js` 등 4종

### 4.2 CC0 GLB 에셋 (실제 적용) — `_dev/assets/cc0/`
3dvalley.com 카탈로그 (GLB, 미터 단위, 바닥 정렬 — 전부 **CC0/퍼블릭 도메인**):

| 파일 | 소스 | 내용 | 상태 |
|---|---|---|---|
| fox.glb | m2m | 여우 (20 애니메이션/53본) | ✓ 렌더 확인 (clip0 결함 → 정적 배치) |
| deer.glb | cdm kelgar | 사슴 (10 애니메이션/31본, scale 0.19) | ✓ 렌더 확인 (시각 검증) |
| bunny.glb | kn cube-pets | 토끼 (8 애니메이션, scale 0.25) | ✓ 배치 |
| chicken.glb | cdm kelgar | 병아리 (13 애니메이션, scale 0.036) | ✓ 배치 |
| reindeer.glb | kn holiday | 순록 (horse.glb 대체 — NaN 내장) | ✓ 배치 |
| owl.glb / bird.glb / seagull.glb | gk / tt / m2m | 올빼미·새·갈매기 | ✓ 배치 |
| dragon.glb | m2m | 용 (날개폭 ~10m, 99본) — 연못 근처 랜드마크 | ✓ 렌더 확인 |
| pine_tree.glb ×2 / tree_large.glb / flowers.glb ×2 / fantasy_cart.glb | kk / kn | 소나무·나무·꽃·수레 | ✓ 배치 |

### 4.3 게임 통합 — `_dev/parts/p13.html` (신규) + p9 훅 1줄
- `GLTFLoader`(three/addons) → WebGPURenderer 자동 머티리얼 변환 (MeshStandardMaterial→노드)
- `GLTF_PLACEMENTS` 테이블: 스폰→성 도로 회랑 + 연못 landmark, y=getHeight, 에셋별 scale/rotY/clip
- 리그드 모델은 `AnimationMixer` 대기 동작 재생, `window.__gltfTick(dt)` 훅 (p9 renderFrame에서 전 카메라 모드 호출)
- 감사 훅: `window.__GLTF` (loaded/failed/audit: size/pos/clipNames)
- SkinnedMesh는 `frustumCulled=false` (rest-pose 컬링 깜빡임 방지), castShadow/receiveShadow

### 4.4 발견·수정한 에셋 문제 (검증 과정에서)
1. **horse.glb / rabbit.glb: position 버퍼에 NaN 내장** — GLB accessor min/max는 깨끗했으나 디코딩된 버퍼에 NaN (rabbit 첫 정점 [NaN,NaN,2.16]) → 렌더 불가. **순록/큐브pets 토끼로 교체**해 해결.
2. **fox.glb clip0: 본 발산** — 애니메이션 재생 시 본 월드 행렬이 프레임당 약 2배 지수 발산 (5초 만에 1e82) → 메시가 프러스텀 밖으로 사라짐. **clip:-1 (정적) 전환**으로 해결. m2m 포맷의 특정 클립 결함으로 추정.
3. **kelgar GLB scale 5~30배** — deer/rabbit/chicken이 실측의 수배~수십 배 → 에셋별 scale(0.19/0.024/0.036) 보정.
4. **rock_moss (Poly Haven 소스) GLB URL 404** — 패턴 우회 불가 → 제외 (자연 소스는 충분히 확보).
5. tree_large.glb가 0.77m 새싹 크기 → scale 6.0 (4.6m) 보정.

### 4.5 검증 결과
- 로드: **15/15 성공, 0 에러** (전 실행에서 pageerror 0)
- 본 발산 없음: clip:-1 전환 후 전 에셋 boneBounds 정상 (gltf_bones 프로브)
- 드로 확인: 여우 1,645 tris (info.render on/off 비교), 사슴 시각 검증 ("갈색 몸통+뿔, 16m 거리 ~1.3m"), 여우 시각 검증 ("주황-갈색, 뾰족한 주둥이/귀, 흰색 꼬리 끝"), 꽃/토끼/병아리 인월드 확인
- 드로 콜: HUD ~50 draws (예산 300 대비 여유)
- selftest 회귀: **통과** — GLTF 포함 빌드, 5개 항목 allPass, 물리값 무변경 (좌조향 +1.1356 / 우조향 -0.8875 rad, 16.85m 이동, 바퀴 51.52rad, 카메라 5.19~5.92m, `/tmp/selftest_gltf.log`)
- 스크린샷: shots/gltf_w_*.png (인월드 5뷰), shots/pres_*.png, shots/fox_norider*.png

## 5. 저작권 고지 (중요)

- **messenger.abeto.co 에셋은 abeto.co의 상업 게임 저작권 작품** — CC 라이선스 없음. 이번 다운로드는 **사적 학습/기술 분석 전용**으로 제한하고 `_dev/assets/messenger-study/`에 보관한다. **공개 게임(fantasy-realm) 재배포·사용 금지** — 위반 시 법적 위험.
- **적용된 에셋은 전부 CC0** (3dvalley 카탈로그: m2m/gk/cdm/kn/ph/kk 소스) — 상업적 사용·재배포·수정 자유. 게임에 안전하게 포함 가능.
- .drc 포맷 자체(매직/청크 구조)는 분석 산출물로만 보관 — 역공학 파서 제작 시에도 에셋 데이터는 학습용으로만 사용.

## 6. 남은 항목 / 제언

1. **망토 spread 잔여**: 속도 주행 시 망토가 ~3.3m까지 스트레칭 (발산/NaN은 해소, 스트레칭만 남음) — 제약(constraint) 반복 횟수 상향 또는 신장 클램프 튜닝 필요. (이전 과제 잔여)
2. **.drc 파서** (선택): messenger 스타일 지오메트리를 직접 쓰고 싶으면 DRACO 기반 컨테이너 파서 역공학 — 구조는 파악됨 (매직 "DRACO" + info + varint JSON + 압축 버퍼). 공수가 크고, CC0 GLB로 충분하면 불필요.
3. **에셋 확장**: 3dvalley 카탈로그에 리그드 동물 453종/자연 2,337종/수송수단 750종 — `dl_messenger_assets.mjs` 패턴 + GLB URL 규칙(`static.3dvalley.com/<src>/<pack>.<model>/<model>.glb`)으로 추가 가능. 단 **로드 후 NaN/본 발산/scale 감사 필수** (이번에 결함 3종 적발).
4. **실기 확인**: 사용자 Windows Chrome(:8321)에서 WebGPU 실제 백엔드로 여우/사슴/용 + 애니메이션 확인 요청 (헤드리스는 SwiftShader 대체 경로).
5. messenger 라이브 화면 분석이 필요하면: 사용자 Chrome에 playwright를 CDP로 연결하거나 화면 기록을 전달받자.

## 7. 파일 목록 (이번 변경)

- 신규: `_dev/parts/p13.html`, `_dev/dl_messenger_assets.mjs`, `_dev/gltf_check.mjs`, `_dev/gltf_closeup.mjs`, `_dev/gltf_probe.mjs`, `_dev/gltf_bones.mjs`, `_dev/gltf_diff.mjs`, `_dev/gltf_diff2.mjs`, `_dev/gltf_inworld.mjs`, `_dev/gltf_diag.mjs`, `_dev/fox_final.mjs`, `_dev/messenger_play.mjs`, `_dev/messenger_diag.mjs`, `_dev/messenger_long.mjs`
- 수정: `_dev/build.mjs` (order에 p13 삽입), `_dev/parts/p9.html` (__gltfTick 훅 1줄), `_dev/parts/p6.html` (망토 v2: 서브스텝+클램프+리셋-lerp 수정 — 이전 과제)
- 에셋: `_dev/assets/messenger-study/` (264파일), `_dev/assets/cc0/` (GLB 17종)
- 빌드: `index.html` 161,275B / 3,800줄 (p13 포함)
