# ELDERIA 작업 지침 (에이전트 진입점)

목표: 현재의 자전거 게임을 **Messenger(messenger.abeto.co) 계열의 손그림풍 툰 스타일과 자연스러운 라이딩 모션**으로 바꾼다.
Messenger의 모델, 텍스처, 소리, 코드를 추출하거나 복제하지 않는다. 참고하는 것은 화풍의 원리뿐이다.

## 이 폴더

| 파일 | 언제 읽나 |
|---|---|
| `TASKS.md` | 항상. 지금 할 작업 **하나**만 고른다 |
| `docs/01_DIAGNOSIS.md` | T0~T2. 현재 화면의 문제와 원인 확인법 |
| `docs/02_STYLE.md` | T2, T3, T6. 색, 선, 형태 규칙과 수치 |
| `docs/03_ASSETS.md` | T4, T6. 받을 곳, 라이선스, 변환 절차 |
| `docs/04_MOTION.md` | T5. 페달링, 기울기, 카메라 |
| `docs/05_PERF.md` | T1, T7. draw call 줄이기 |
| `docs/06_VLM.md` | 화면을 바꾼 모든 작업의 끝 |
| `code/` | three.js 0.188에서 실행을 확인한 참조 구현. **필요한 모듈만 이식**한다 |

## 작업 규칙

1. `TASKS.md`에서 완료되지 않은 가장 앞 작업 하나만 한다. 해당 문서만 읽는다.
2. 수정 전 캡처를 `captures/before/`에 남긴다.
3. 한 번에 원인 하나만 고친다. 색, 모델, 조명을 동시에 바꾸면 무엇이 효과였는지 알 수 없다.
4. 검증 순서는 고정이다: **콘솔 오류 → 수치 검사 → VLM 체크리스트 → 전후 비교**. 앞 단계가 실패하면 뒤 단계를 돌리지 않는다.
5. 같은 문제를 3번 고쳐도 실패하면 멈추고 `NOTES.md`에 시도한 것, 수치, 다음 가설을 쓴 뒤 사람에게 묻는다.
6. 끝나면 `TASKS.md`에 체크하고 `NOTES.md`에 3줄 이내로 기록한 뒤 커밋한다.

## 금지

- 도형(캡슐, 구)을 더 쌓아서 캐릭터를 "개선"하지 말 것. T4에서 리깅된 GLB로 교체한다.
- three.js API를 기억으로 쓰지 말 것. `node_modules/three/src`에서 grep으로 확인한다. r183부터 `PostProcessing`의 이름은 `RenderPipeline`이다.
- 노이즈 텍스처, 노멀맵, bloom, 채도/대비 올리기로 완성도를 높이려 하지 말 것. 지금 화면이 나빠진 이유다.
- VLM에게 "몇 점인가", "비슷한가"를 묻지 말 것. `docs/06_VLM.md`의 방식만 쓴다.
- 라이선스를 확인하지 않은 파일을 `assets/`에 넣지 말 것.
- 검사 기준(`TARGET`, `questions.json`)을 통과시키려고 고치지 말 것.

## 명령 (`code/`에서)

```bash
npm install && npx playwright install chromium
npm run dev                                  # http://127.0.0.1:5173  W/S/A/D
npm test                                     # IK 수치 테스트
npm run capture -- captures/latest           # 고정 샷 6장 + 페달 시트 + 수치 검사
npm run metrics -- captures/latest/back.png  # 채도, 암부, 디테일
npm run judge -- check captures/latest       # VLM 체크리스트
npm run judge -- pair captures/before/back.png captures/latest/back.png refs/ref01.png
node tools/inspect_glb.mjs assets/raw/x.glb  # 받은 모델 검사
```
GPU가 없는 환경에서는 `SOFT_GL=1 npm run capture -- captures/latest webgl=1`.
