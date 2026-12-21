# ELDERIA (fantasy-realm) — STATE / HANDOFF

마지막 업데이트: 2026-12-21 KST 세션 (P4 고도화 완료 시점)

## 현재 상태
- **P4-0 ~ P4-7 전부 완료**, 커밋: `5503337` (P4 본체) + `5d4f4b7` (검증 패스)
- 워크트리 클린, `index.html` (152,940B) = 재빌드 결과와 바이트 동일 (결정론적 빌드)
- 검증: selftest 5개 항목 allPass (최종 커밋 직전 빌드 기준), 콘솔 에러 0,
  스크린샷 검증 완료 — 전방 자전거+바퀴 접지 / 라이더(모자·크림셔츠·빨간망토·패니에) /
  잔디+길가 꽃 / 도로 자국 / 연못 물+헤엄치는 오리 / 하늘 용 / 드래그 시점 / UI 8종 / 시속 7km 주행
- 드로 콜: 81 개체 / 66콜 (F2 감사, 기준 300)

## 재개 방법
1. `cd /mnt/e/Dev/LLM/fantasy-realm/_dev && node build.mjs` (parts p1~p12 → ../index.html)
2. 문법 검사: `<script type="module">` 추출 → `node --check`
3. 로컬 서버: `python3 -m http.server 8321` ( fantasy-realm/ 에서 )
4. 검증 하네스 ( 모두 `_dev/` 에서, chromium-1223 + swiftshader ):
   - `node smoke.mjs` — READY 대기 → F2 감사 → 스크린샷
   - `QS='?turbosim=2' OUT=ride4 node ride_shot.mjs` — 클릭출발→주행→코너→드래그→시네마 5장
   - `node selftest_run.mjs` — ?selftest=1 물리 5개 항목 (좌/우조향·이동·바퀴·카메라)
   - `QS='&turbosim=2' SETTLE_MS=30000 node shot.mjs pond4 4` — 연못 클로즈업
5. 테스트 파라미터: `?cam=0|1|2|3|4` (3=연못조망, 4=연못클로즈업), `?q=low|high`, `?seed=N`,
   `?noshadow=1`, `?turbosim=N` (검증용 시뮬 배속), `?selftest=1`

## 미완 / 다음 할 일
- [x] **최종 selftest**: 커밋 `5d4f4b7` 기준 통과 확인 (2026-12-22 00:03) — 좌조향 +1.136 / 우조향 -0.888 rad,
      16.85 m 이동, 바퀴 51.5 rad, 카메라 5.19~5.92 m, 에러 0 (`/tmp/selftest_final.log`)
- [ ] **사용자 PC 실기 검증**: Win Chrome `http://localhost:8321` — 실제 WebGPU_backend 확인
      (내 검증은 전부 SwiftShader WebGL2 폴백) + 사운드(바람/자갈/새) 청감 확인
- [ ] 실사화 추가 라운드 (현재 VLM 평가 ~6/10):
  - 잔디 블레이드 세그먼트 추가 (현재 3분할 삼각형 — 근거리에 Triangular 보여 보임)
  - 지형/도로 노이즈 텍스처 고도화 (원거리 Flat인 이유)
  - 연못 갈대 밀도/ 높이↑ (클로즈업에서 안 보임)
  - 나비 가시성 (꽃 위 배치인데 꽃과 함께 밀도 필요)

##겪은 함정 (재발 금지 — threejs-webgpu 스킬에 기록됨)
- TSL 노드 위 JS 산술 (`a+b`→문자열붙이기, `a*b`/`a-b`→NaN) 절대 금지 — `.add/.sub/.mul/.div`
- 공유 재질의 positionNode가 커스텀 attribute 참조 → 그 재질 쓰는 모든 지오메트리에 attribute 필수
- `Math.min(dt,0.05)` + 저프레임 = 카메라 수렴Minutes 단위 → lerp는 min(dt,0.5) + 원거리 snap
- renderer.info.autoReset=false + 수동 reset (WebGPU 드로콜 감사)
- p9 패치는 반드시 실제 앵커 확인 후 (이전 세션에서 5개 중 1개만 적용된 사고 있었음)