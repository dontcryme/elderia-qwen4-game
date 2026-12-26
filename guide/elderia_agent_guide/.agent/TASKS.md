# 작업 목록

위에서부터 순서대로. 각 작업의 **완료 조건**을 전부 만족해야 다음으로 간다.

- [ ] **T0. 현황 파악** (코드 수정 금지)
  - 재질 생성, 후처리, 조명, 나무, 풀, 라이더, 리본/스카프 코드의 파일과 줄 번호를 `NOTES.md`에 적는다.
  - `docs/01_DIAGNOSIS.md`의 "확인법"을 각각 실행하고 결과를 적는다.
  - 완료 조건: 8개 증상 전부에 "원인 확정" 또는 "가설 기각 + 새 가설"이 적혀 있다.
- [ ] **T1. 검증 장치 이식**
  - 게임에 `window.__shot(name, opts)`와 `window.__ready`를 넣는다(`code/src/main.js` 참고). 고정 카메라, 고정 dt, 고정 난수 시드.
  - `code/tools/`를 프로젝트로 복사하고 현재 상태를 `captures/before/`에 저장한다.
  - `npm run judge -- calib calib/calib.json`을 돌려 이 모델이 믿을 만한 질문을 확인한다.
  - 완료 조건: 연속 두 번 캡처한 `back.png`가 눈에 띄는 차이 없이 같다. calib 결과가 `NOTES.md`에 있다.
- [ ] **T2. 깨진 것 제거**
  - 하늘로 솟는 빨간 삼각형, 과도한 후처리, 바닥 노이즈 텍스처, 벽 격자무늬. 이 순서로.
  - 완료 조건: `spike`, `grid`, `noise` 질문 PASS. `dark` 수치 0.03 이하.
- [ ] **T3. 스타일 기반 교체**
  - `palette.js`, `style.js` 이식. 모든 재질을 `toonMaterial()`로 바꾸고 색은 팔레트에서만 고른다.
  - 완료 조건: metrics 5개 전부 PASS, `outline`, `flat`, `neon` PASS, `pair` 결과 IMPROVED.
- [ ] **T4. 캐릭터 GLB 교체**
  - `docs/03_ASSETS.md` 절차. 후보 3개를 `inspect_glb`로 비교한 뒤 하나 고른다. 사람에게 선택을 확인받는다.
  - 완료 조건: `ikMiss` 1cm 미만, `face`, `limbs`, `hands` PASS, `CREDITS.md` 작성.
- [ ] **T5. 라이딩 모션**
  - `bike.js`, `ik.js`, `rider.js` 이식. 이후 정지 자세(한 발 땅 딛기), 출발, 급제동을 추가한다.
  - 완료 조건: capture 수치 검사 전부 PASS, `pedal_sheet`와 `turn` 질문 PASS.
- [ ] **T6. 환경 교체**
  - 나무(잎 덩어리), 풀(무릎 아래, 군집), 성(큰 면 + 드문 벽돌), 바다(색면 + 해안선), 구름(덩어리).
  - 하나 바꿀 때마다 캡처하고 `pair`로 비교한다.
  - 완료 조건: `back` 질문 전부 PASS, metrics 유지.
- [ ] **T7. 성능**
  - 완료 조건: 프레임당 draw call 150 이하, 삼각형 50만 이하, 목표 기기에서 60fps.
- [ ] **T8. 세계의 매력** (여기부터 사람과 상의)
  - 배달 목표, NPC와 말풍선, 구역별 소리, 필요하면 작은 구형 행성.
