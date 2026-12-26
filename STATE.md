# ELDERIA (fantasy-realm) — STATE / HANDOFF

마지막 업데이트: 2026-12-26 KST 세션 (messenger 검토 + GLTF 에셋 레이어 + 라이더/망토 수정 시점)

## 현재 상태
- **미커밋 변경 포함 워크트리**: HEAD `88eef78` 이후 p6(라이더/자전거/망토) + p9(훅) + p13(GLTF, 신규) + build.mjs 수정분 모두 작업 중
- `index.html` = 161,275B / 3,800줄 (p1~p13 조립, 결정론적 빌드)
- **selftest**: 구 빌드(p6fix) allPass ✓ (`/tmp/selftest_p6fix.log`) — GLTF 포함 빌드 회귀는 마지막 확인 시 warmframe 진행 중 (`/tmp/selftest_gltf.log`)
- **GLTF 에셋 레이어 (p13)**: CC0 GLB 15개 배치 (여우/사슴/토끼/병아리/순록/올빼미/용/새/갈매기/소나무×2/꽃×2/수레) — 로드 15/15, 에러 0, 드로콜 ~50 (예산 300)
- **검증 완료 항목**: 여우/사슴 VLM 실물 확인, 여우 1,645 tris 드로, 본 발산 없음(boneBounds 프로브), 인월드 5뷰 스크린샷 (shots/gltf_w_*.png)
- **망토 v2**: 발산(68M)·NaN 해소 — spread 3.3m 상한, 라이더 뒤 -1.1m 트레일링 정상 (probe_capefix2). 잔여: 고속 시 스트레칭 튜닝
- **자전거/라이더 수정 완료·검증**: 휠 XY평면+Z액슬(probe 수치), 롤=leanGroup Z회전(좌회전 lean -0.064), 핸들바/그립→steerGroup(조향 연동), 팔 IK 그립 추적, 체린 구동측 +0.055
- **messenger.abeto.co 검토 완료**: 보고서 `MESSENGER_REVIEW.md` — three r180+Svelte+.drcproprietary 분석, WebGPU+TSL 이식 가능 매핑, 에셋 264파일 연구본(`_dev/assets/messenger-study/`, 저작권: 학습 전용)

## 재개 방법
1. `cd /mnt/e/dev/llm/fantasy-realm/_dev && node build.mjs` (parts p1~p13 → ../index.html)
2. 문법 검사: `<script type="module">` 추출 → `node --check` (임시파일 사용 — 파이프 fd는 node --check 불가)
3. 로컬 서버: `python3 -m http.server 8321` (fantasy-realm/ 에서)
4. 검증 하네스 (모두 `_dev/` 에서, chromium-1223 + swiftshader):
   - `node smoke.mjs` — READY 대기 → F2 감사 → 스크린샷
   - `node selftest_run.mjs` — ?selftest=1 물리 5개 항목
   - `QS='?turbosim=2' OUT=ride4 node ride_shot.mjs` — 주행 5장
   - `node gltf_check.mjs` — GLTF 감사(__GLTF) + 인월드 스크린샷
   - `node gltf_inworld.mjs` — 라이더 텔레포트 조망 5뷰
   - `node gltf_bones.mjs` — 본 발산/스키닝 프로브 (fox/deer/dragon)
   - `node gltf_probe.mjs` — NaN/머티리얼/드로콜 프로브
5. 테스트 파라미터: `?cam=0|1|2|3|4`, `?q=low|high`, `?seed=N`, `?noshadow=1`, `?turbosim=N`, `?selftest=1`

## 미완 / 다음 할 일
- [x] **GLTF 빌드 selftest 회귀 확인** (2026-12-26: allPass — `/tmp/selftest_gltf.log`, 물리값 무변경)
- [ ] **사용자 PC 실기 검증**: Win Chrome `http://localhost:8321` — 실제 WebGPU 백엔드 + GLTF 에셋(여우/사슴/용) + 사운드 청감 (헤드리스는 전부 SwiftShader 폴백)
- [ ] **커밋**: p6+p9+p13+build.mjs+에셋 (요청 시 — 에셋 19MB study 폴더는 .gitignore 검토: messenger-study는 비공개 보관 권장)
- [ ] 망토 고속 스트레칭 튜닝 (제약 반복 수↑ 또는 신장 클램프)
- [ ] messenger 라이브 화면이 필요하면: 사용자 Chrome에 playwright CDP 연결
- [ ] (선택) .drc 파서 역공학 — CC0 GLB로 충분하면 불필요
- [ ] 실사화 추가 라운드 (이전 세션 이월): 잔디 블레이드 세그먼트, 지형/도로 노이즈 고도화, 연못 갈대 밀도, 나비 가시성

## 겪은 함정 (재발 금지 — threejs-webgpu 스킬에 기록됨)
- TSL 노드 위 JS 산술 (`a+b`→문자열붙이기, `a*b`/`a-b`→NaN) 절대 금지 — `.add/.sub/.mul/.div`
- 공유 재질의 positionNode가 커스텀 attribute 참조 → 그 재질 쓰는 모든 지오메트리에 attribute 필수
- `Math.min(dt,0.05)` + 저프레임 = 카메라 수렴이 분 단위 → lerp는 min(dt,0.5) + 원거리 snap
- renderer.info.autoReset=false + 수동 reset (WebGPU 드로콜 감사)
- p9 패치는 반드시 실제 앵커 확인 후 (이전 세션에서 5개 중 1개만 적용된 사고 있었음)
- **parts는 단일 모듈 스크립트로 조립된다 — part 파일에 HTML 주석(`<!-- -->`) 금지 (모듈 문법 오류)**
- **p9가 `window.__DBG`를 통째로 재할당 — p13 같은 후행 part는 별도 네임스페이스(`__GLTF`) 사용**
- **WebGPU 렌더 수동 호출은 renderAsync await + 지연 후 스크린샷 (SwiftShader 프레젠테이션 레이싱)**
- **외부 GLB는 로드 후 필수 감사: ①position NaN ②본 발산(애니 클립) ③스케일(3dvalley kelgar ~5-30배) — 이번에 3종 적발**
- **헤드리스에서 messenger.abeto.co는 canvas 미생성 (SwiftShader 한계) — 실기는 사용자 Chrome 전용**
