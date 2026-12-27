# qwen4 35b a3b 활용하여 GPT Astra 6.3 으로 게임만들기 같은 결과 따라해보기

**🌐 언어**: 한국어 · [English](README.en.md) · [日本語](README.ja.md) · [中文](README.zh.md)

**🎮 Live Demo**: <https://dontcryme.github.io/elderia-qwen4-game/> — 열면 클릭 한 번으로 시작

three.js로 만든 3D 자전거 타기 게임 — **ELDERIA(바람의 섬 · THE WINDWARD ISLE)** — 을 손그림 화풍으로 변환하는 따라하기 실험이다. 목표는 단순한 색면, 짙은 외곽선, 낮은 채도, 3단 명암의 손그림 룩이다. 코딩과 시각 판정(VLM)을 로컬 LLM(Strata가 서빙하는 qwen4-35b-a3b-ud-q5_k_xl)이 담당했다.

참조 게임의 화풍을 추출하거나 복제하지 않았다: 팔레트·재질·외곽선 파이프라인을 처음부터 재현했고, 모든 소리(BGM, 동물 울음)는 WebAudio로 절차적 합성했다.

## 실행 화면

![메인 진입 화면 — 타이틀과 섬 전경](images/intro.png)

![게임 플레이 — 라이더와 세계](images/hero.png)

![후방 시점 — 라이더와 요새 마을](images/back.png)

![해안 주행 — 파도가 일렁이는 바다 전경](images/play2.png)

## 게임 실행 방법

**요구 사항**: 최신 Chrome 또는 Edge(WebGPU 권장, 불가 시 WebGL2 백엔드로 자동 전환), 인터넷 연결(three.js를 CDN에서 로드), 임의의 정적 서버. 실행만으로는 별도 설치가 필요 없다 — 빌드 산출물이 `index.html` 하나다.

1. 저장소를 클론한다.
   ```
   git clone https://github.com/dontcryme/elderia-qwen4-game.git
   cd elderia-qwen4-game
   ```
2. 저장소 루트에서 정적 서버를 실행한다. ES 모듈과 GLB 에셋 경로(`_dev/assets/cc0/`)가 루트 기준 상대 경로로 해석되므로 반드시 루트에서 실행해야 한다.
   ```
   python3 -m http.server 8321
   ```
   (`npx serve -l 8321` 등 임의의 정적 서버를 사용해도 된다.)
3. 브라우저에서 `http://localhost:8321/index.html` 을 연다.
4. 화면을 클릭하면 게임이 시작된다(첫 클릭에서 오디오 시작).

### 조작

| 키 | 동작 |
|---|---|
| W | 페달(가속) |
| A / D | 조향(좌/우) |
| S | 브레이크 |
| Space | 크루즈(전진 대체키) |
| Shift | 대시(최고속도 증가) |
| V | 시네마 카메라 |
| 마우스 좌클릭 드래그 | 둘러보기 |

HUD에 속도계·미니맵·키 안내가 표시된다. 해안이나 급경사에서 끼면 게임이 최인접 유효 지면으로 자동 조향해 탈출한다(r4 버그 수정).

### 소스 빌드(개발용)

- 소스는 `_dev/parts/p0.html` ~ `p13.html` 14개 파트로 나뉘어 있고, `_dev/build.mjs`가 이를 조립해 `index.html`을 만든다.
  ```
  node _dev/build.mjs
  ```
- 빌드에는 의존성이 필요 없다(순수 텍스트 조립). three.js r187은 실행 시 importmap으로 CDN에서 로드한다.

### 검증 하네스(선택)

헤드리스 캡처 → 수치 지표 → VLM 판정 검증 파이프라인이다:
```
cd elderia_ref
npm install
SOFT_GL=1 node tools/capture.mjs captures/latest      # 6샷 + 페달 위상 시트 + 통계
node tools/metrics.mjs captures/latest/hero.png captures/latest/back.png   # 채도·명도·디테일·색 수 지표
VLM_URL=... VLM_API_KEY=*** VLM_MODEL=... node tools/vlm_judge.mjs check captures/latest   # VLM 판정
node tools/probe_coast.mjs                            # 해안 갇힘 회귀 프로브(물리 배속·렌더 독립)
```
VLM 판정기는 OpenAI 호환 엔드포인트를 환경 변수(`VLM_URL` / `VLM_API_KEY` / `VLM_MODEL`)로 받는다.

## 작업 과정

- **가이드 주도**: 단일 가이드(`ELDERIA_WORK.md`)가 STEP 0~9를 정의한다. 각 단계는 구현 → 헤드리스 캡처 → 수치 지표 → VLM 판정(교정됨) → 참조와 쌍 비교 → `NOTES.md` 기록 → 커밋 순으로 진행했고, 완료 조건을 전부 확인하기 전에는 다음 단계로 가지 않았다.
- **프롬프트 → 스타일**: "손그림풍. 단순한 색면, 짙은 외곽선, 낮은 채도, 3단 명암"을 요청했다. 노이즈 텍스처·노멀맵·블룸·채도/대비 올리기로 화면을 개선하려 하지 않고, 렌더링 자체를 바꿨다(16색 팔레트 텍스처 베이크, 3단 램프 툰 재질, 화면 공간 잉크 외곽선 파이프라인).
- **검증**: 수치 지표(satMean 0.15~0.42, satP90 ≤ 0.62, dark ≤ 0.03, detail ≤ 0.038, colors90 ≤ 32)와 VLM 17문항(교정: TRUST 11 / DROP 5)으로 화풍을 판정했다. 참조와 한 쌍 비교에서 4:0 개선을 확인했다.
- **작업 시간**: 프로젝트는 2026-12-21 ~ 12-27에 진행됐다. 초기 게임 구축은 12-21 ~ 12-22에, 가이드 기반 화풍 변환 작업(STEP 0~4 + 버그 수정)은 12-27(00:35 ~ 12:32)에 집중됐다. 정확한 능동 작업 시간은 따로 측정하지 않았다 — 커밋 타임스탬프가 검증 가능한 기록이다.

## 사용한 도구와 기술

- three.js r187: TSL 노드 재질, MRT, RenderPipeline(잉크 외곽선 후처리), WebGPU/WebGL2 이중 백엔드
- WebAudio 절차적 합성(BGM 코드 패드 + 펜타토닉 음표, 거리 볼륨·패닝이 적용된 동물 울음)
- Playwright 헤드리스 캡처(SwiftShader) + 렌더 독립 물리 배속 훅
- sharp 기반 이미지 지표, VLM 판정기 교정 방법론(json_schema, 셔플로 순서 편향 제거)
- 코딩과 시각 판정을 겸업하는 로컬 LLM(Strata)
- git 기반 단계별 기록(NOTES.md)

## 현재까지의 한계

- 가이드 STEP 5~9 미착수: 캐릭터·자전거의 실제 모델 교체(현재 절차적 기하), 세계 디테일(구름, 리본 물리), 성능 최적화, 최종 손질이 남았다.
- 왼쪽 선회 기울기 수치 지표가 경계선이었다(settle 프레임 수 변이로 이번에는 통과) — STEP 6 범위.
- VLM 판정기가 정면 얼굴 문항을 전체 화면에서 오판한다(알려진 문제이며, 수치 검사가 우선이다). 페달 접점 투표는 불안정하다(숫자 발-페달 거리 검사 PASS가 우선).
- 헤드리스 SwiftShader는 0.4~2 fps로 돈다 — 검증은 배속 훅에 의존한다. 실제 GPU에서는 문제없다.
- BGM·동물 울음은 단순 절차적 합성이다(녹음 음원이 아니다).
- 바다 파도는 정지 이미지 평가에서는 보통이다(동작이 평가 포인트 — 게임에서는 파도가 이동하고 거품이 흐른다).

## 저장소 구조

```
index.html               빌드된 게임 (이것을 플레이)
_dev/parts/              소스 파트 (p0~p13) + build.mjs
_dev/assets/cc0/         CC0 라이선스 GLB 모델 16종 (동물·식물·소품)
elderia_ref/             대상 화풍 참조 구현 + 검증 하네스 (capture/metrics/VLM)
guide/                   단계 가이드와 참조 코드
shot/                    진행 스크린샷 (r1~r4, 버그 보고 근거 포함)
images/                  README용 스크린샷 — 진입 · 플레이 · 후방 시점
NOTES.md                 단계별 작업 기록
STATE.md                 인계/상태 문서
ELDERIA_WORK.md          작업 가이드 (STEP 0~9)
```

## 에셋과 크레딧

- GLB 모델: CC0 라이선스(`_dev/assets/cc0/`).
- 참조 게임의 학습용 저작물(모델·텍스처 등)은 `.gitignore`로 저장소에서 제외했다.
- 참조 게임의 모델·텍스처·코드·소리는 추출하거나 복제하지 않았다 — 화풍은 재현했고, 소리는 절차적 합성했다.

## 다른 언어

- [English](README.en.md) · [日本語](README.ja.md) · [简体中文](README.zh.md)