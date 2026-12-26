# ELDERIA 완성 작업서

너(코딩 에이전트)는 이 문서 하나로 작업한다. 대상은 **지금 열려 있는 기존 Elderia 프로젝트**(three.js WebGPU 자전거 게임)다. 새 게임을 만드는 것이 아니라 기존 게임의 화면, 캐릭터, 라이딩 모션을 교체해 마무리한다.

- **1~4장**: 규칙과 준비
- **5장**: 순서대로 할 작업 (STEP 0~9)
- **6장**: 기준값과 문제 해결
- **7장**: 참조 코드 원문. **손으로 옮겨 적지 말고** 2장의 명령으로 파일로 풀어낸다

목표 화풍: Messenger(messenger.abeto.co) 같은 손그림풍. 단순한 색면, 짙은 외곽선, 낮은 채도, 3단 명암. 그 게임의 모델, 텍스처, 코드, 소리는 추출하거나 복제하지 않는다.

---

## 1. 규칙

1. STEP을 순서대로 하나씩 한다. **완료 조건**을 전부 확인하기 전에는 다음으로 가지 않는다.
2. 한 STEP이 끝날 때마다 `NOTES.md`에 바꾼 파일, 검사 결과, 남은 문제를 적고 git 커밋한다. git 저장소가 아니면 시작 전에 프로젝트 전체를 복사해 둔다.
3. 기존 게임 기능(조작키 W/A/S/D/Space/V, HUD, 미니맵, 소리, 거리 계산, 시네마 카메라)은 유지한다.
4. three.js API를 기억으로 쓰지 않는다. `node_modules/three/src`를 grep해서 확인한다.
5. 노이즈 텍스처, 노멀맵, bloom, 채도/대비 올리기로 화면을 개선하려 하지 않는다. 지금 화면이 나빠진 이유다.
6. 도형을 더 쌓아 사람을 만들지 않는다. STEP 5에서 실제 모델로 교체한다.
7. 검사 기준(`metrics.mjs`의 `TARGET`, `questions.json`)을 통과하려고 완화하지 않는다.
8. 같은 문제를 3번 고쳐도 안 되면 멈춘다. 시도한 것과 측정값을 `NOTES.md`에 쓰고 사람에게 묻는다.

## 2. 참조 코드 풀기

이 문서의 7장에는 실행이 확인된 참조 구현이 들어 있다. 프로젝트 루트에서 실행한다(이 문서 파일 이름이 다르면 바꾼다).

```bash
node -e "const f=require('fs'),p=require('path'),s=f.readFileSync('ELDERIA_WORK.md','utf8');let n=0;for(const m of s.matchAll(/<!-- FILE: (\S+) -->\r?\n~~~~\w*\r?\n([\s\S]*?)\r?\n~~~~/g)){const o=p.join('elderia_ref',m[1]);f.mkdirSync(p.dirname(o),{recursive:true});f.writeFileSync(o,m[2]+'\n');n++}console.log(n+' files')"
cd elderia_ref
npm install
npx playwright install chromium
npm test
npm run capture -- captures/ref
```

`20 files`가 나와야 한다. `captures/ref/`의 이미지를 열어 본다. **이것이 목표 화면의 기준**이다. 이 단계에서는 임시 캐릭터가 보이는 것이 정상이다.

- 이후 `npm run ...` 명령은 전부 `elderia_ref/`에서 실행한다.
- GPU가 없거나 캡처가 실패하면 `SOFT_GL=1 npm run capture -- captures/ref webgl=1`. (Windows PowerShell: `$env:SOFT_GL=1; npm run capture -- captures/ref webgl=1`)
- 환경 변수는 bash 기준으로 적었다. Windows PowerShell에서는 `export A=b`와 `A=b 명령` 대신 `$env:A='b'`를 먼저 실행한다. `find`는 `Get-ChildItem -Recurse -Filter`로 바꾼다.
- 직접 달려 보기: `npm run dev` → http://127.0.0.1:5173

| 파일 | 역할 | 기존 게임에 이식 |
|---|---|---|
| `src/palette.js` | 모든 색 | 예 |
| `src/style.js` | 툰 재질, 외곽선, 조명 | 예 |
| `src/ik.js` `src/bike.js` `src/rider.js` | 자전거, 페달링, 자세 | 예 |
| `src/assemble.js` | 받은 GLB 조립, 색 변환 | 예 |
| `src/ribbon.js` | 모자 리본 | 예 |
| `src/world.js` | 나무, 풀, 성, 길 예시 | 필요한 함수만 |
| `src/main.js` `index.html` | 데모 실행 | 아니오. 연결 방법 참고용 |
| `tools/*` | 캡처, 수치 검사, VLM 판정 | 그대로 사용 |

## 3. 모델 받기

전부 **CC0(상업 이용 가능, 출처 표시 의무 없음)이고 로그인 없이** 받을 수 있다.

| 저장할 이름 | 받을 곳 | 쓰는 것 |
|---|---|---|
| `outfits.zip` | https://quaternius.itch.io/modular-character-outfits-fantasy → Standard(무료) | 여성 Peasant 의상 = 몸 |
| `base.zip` | https://quaternius.itch.io/universal-base-characters → Standard(무료) | 머리와 머리카락만 |
| `castle.zip` | https://kenney.nl/assets/castle-kit | 성 부품 (선택) |
| `nature.zip` | https://quaternius.com/packs/stylizednaturemegakit.html | 나무, 바위 (선택) |

1. `elderia_ref/assets/raw/` 폴더를 만든다. 원본 zip을 두는 곳일 뿐이다.
2. zip이 이미 있으면 그대로 쓴다. 브라우저 도구가 있으면 위 페이지에서 받는다. itch.io는 "Download Now" 다음 "No thanks, just take me to the downloads"를 누른다.
3. 받을 방법이 없으면 **사람에게 위 표를 보여 주고 `elderia_ref/assets/raw/`에 넣어 달라고 요청**한다. 기다리는 동안 STEP 0~4를 진행한다. 임시 캐릭터로도 STEP 6까지 가능하다.
4. 압축은 `assets/raw/` 아래 각자의 폴더에 푼다.

왜 두 팩을 합치나: 의상 팩에는 머리가 없고, 기본 캐릭터 무료판은 근육질 체형뿐이다. 그래서 의상을 몸으로 쓰고 기본 캐릭터에서 머리만 남긴다. `assemble.js`가 자동으로 한다.

쓰지 말 것:
- Sketchfab "Female Cyclist": 애니메이션이 0개다. 자세 참고용으로만 본다.
- KayKit 캐릭터: 다리가 짧아 페달에 49cm 못 미친다(시험함).
- 라이선스 표기가 없는 모델, NC/ND/Editorial, 다른 게임에서 추출한 모델.

자전거 전용 애니메이션은 찾지 않는다. 페달링은 `rider.js`가 IK로 만든다.

## 4. 현재 화면의 문제

사용자가 보낸 스크린샷 2장에서 확인한 것이다. 원인은 코드를 보지 못한 **가설**이므로 STEP 0에서 확정한다.

| # | 증상 | 유력한 원인 | 확인법 |
|---|---|---|---|
| 1 | 모자에서 하늘로 솟는 빨간 삼각형 | 리본 물리가 발산했거나, 월드 좌표 정점을 가진 메시가 머리의 자식이라 변환이 두 번 적용됨 | 빨간 메시를 하나씩 끄며 찾는다. 1프레임과 300프레임의 정점 최대/최소를 비교. 처음부터 길면 변환 중복, 점점 길어지면 발산 |
| 2 | 보라/주황 테두리, 까맣게 죽은 바닥 | 후처리의 채도/대비/샤픈 과다 | 후처리를 모두 끄고 비교 |
| 3 | 성벽 전체의 촘촘한 격자 | 벽돌 텍스처 + 강한 노멀맵 또는 외곽선 패스 | 노멀맵, 외곽선을 하나씩 끈다 |
| 4 | 바닥의 흐린 얼룩 | 저해상도 노이즈 텍스처 확대 | 바닥 재질의 `map` 제거 |
| 5 | 얼굴 없는 라이더, 원통 팔다리, 페달에서 뜬 발 | 기본 도형 조립, IK 없음 | 라이더 생성 코드 확인 |
| 6 | 사람 머리만 한 잎, 허리까지 오는 풀 | 크기 상수 | 생성 코드의 크기 확인 |
| 7 | `144682 draws` | 잎이 개별 Mesh/BatchedMesh이거나, 누적값을 표시 | 아래 참고 |

7번: WebGPURenderer의 `renderer.info.render.calls`는 **앱 시작 후 누적값**이다. 프레임당 값은 `renderer.info.render.drawCalls`다. 또 WebGPU에서 `BatchedMesh`는 묶음마다 draw를 따로 호출하므로 반복 물체는 `InstancedMesh`를 쓴다.

---

## 5. 작업 순서

### STEP 0. 현황 파악 (코드 수정 금지)
1. `package.json`에서 three 버전, 번들러, 실행 명령을 확인한다.
2. 다음 코드의 `파일:줄`을 `NOTES.md`에 적는다: 렌더러 생성, 매 프레임 루프, 후처리, 조명, 재질 생성, 바닥/높이 함수, 나무, 풀, 성, 자전거, 라이더, 리본, 카메라, HUD의 draws 표시.
3. 4장 표의 확인법을 실행해 원인을 확정한다. 확인용으로 바꾼 코드는 되돌린다.

**완료 조건**: 위 위치 목록과 7개 증상의 원인이 `NOTES.md`에 있다.

### STEP 1. 기존 게임에 캡처 기능 넣기
1. 게임에 `window.__ready = true`(로딩 완료 시)와 `window.__shot(name, {v, crank, steer})`를 추가한다. `src/main.js`의 `SHOTS`와 `__shot`을 따른다. 이 함수는 게임 루프를 멈추고, 상태를 초기화하고, 1/60초씩 60번 진행하고, 정해진 카메라로 렌더한다. 난수는 고정 시드를 쓴다.
2. 아직 없는 값(`ikMiss`, `ribbon`, `footPedal`, `handGrip`)은 각각 `0`, `0`, `[0,0]`, `[0,0]`으로 임시 반환하고, STEP 5~6에서 실제 값으로 바꾼다. **`lean`은 자전거의 실제 좌우 기울기(rad, 왼쪽 +)다. 임시인 동안의 PASS는 검증으로 치지 않는다.**
3. 게임을 개발 서버로 띄우고 캡처한다.
   ```bash
   GAME_URL=http://127.0.0.1:게임포트/ npm run capture -- captures/before
   ```
   캡처 도구가 주소에 `?test=1`을 붙인다. 이 값이 있으면 시작 화면을 건너뛰고 자동 루프를 시작하지 않게 한다.

**완료 조건**: `captures/before/`에 이미지가 생기고, 두 번 실행해도 `back.png`가 같다.

### STEP 2. VLM 판정기 준비
현재 사용 중인 Qwen4-35B-A3B가 이미지를 읽어야 한다. llama.cpp라면 **mmproj 파일이 함께 로드**되어야 한다.
```bash
llama-server -hf unsloth/Qwen4-35B-A3B-GGUF:UD-Q4_K_XL --jinja -c 65536 --image-min-tokens 1024 --port 8080
```
이미 실행 중이면 다시 띄우지 말고 주소만 맞춘다.
```bash
export VLM_URL=http://127.0.0.1:8080/v1     # 모델 이름이 다르면 VLM_MODEL도 설정
npm run judge -- calib tools/calib.json
```
- `calib.json`의 `before` 정답은 사용자의 스크린샷 기준이다. 캡처한 화면을 직접 보고 실제와 다르면 **정답을 먼저 고친 뒤** 실행한다.
- `DROP`으로 나온 질문은 믿지 않는다. 그 항목은 사람에게 확인받는다.
- 이미지를 읽지 못하면 이 STEP을 건너뛰고 수치 검사와 사람 확인으로 진행한다. `NOTES.md`에 적는다.

**완료 조건**: 믿을 수 있는 질문 목록이 `NOTES.md`에 있다.

### STEP 3. 깨진 것 제거
순서대로, 하나 고칠 때마다 캡처한다.
1. 빨간 삼각형: 기존 리본 코드를 `ribbon.js`로 교체한다. 리본 메시는 **scene에 직접** 붙인다.
2. 후처리에서 채도, 대비, 샤픈, bloom, SSAO를 제거한다.
3. 바닥 노이즈 텍스처와 성벽 노멀맵을 제거한다.

**완료 조건**: `spike`, `noise` PASS. `npm run metrics -- captures/latest/back.png`에서 `dark` PASS.

### STEP 4. 화풍 교체
1. `elderia_ref/src/`에서 `palette.js`, `style.js`를 게임 소스의 `elderia/` 폴더로 복사한다.
2. 렌더러 설정과 조명을 `setupLook(renderer, scene)`으로 바꾸고 기존 조명은 제거한다.
3. 렌더 호출을 바꾼다.
   ```js
   const ink = toonMaterial(), soft = toonMaterial({ ink: 0, side: THREE.DoubleSide });
   const { pipe } = createInkPipeline(renderer, scene, camera);
   // 매 프레임: renderer.render(scene, camera) 또는 기존 후처리 대신
   pipe.render();
   ```
4. 기존 물체는 `mesh.geometry = paint(mesh.geometry, '팔레트색'); mesh.material = ink;`로 바꾼다. 풀, 구름, 바다, 하늘, 바닥 색면은 `soft`를 쓴다. `InstancedMesh`도 같은 방법이다.
5. 색을 추가해야 하면 `palette.js`에만 추가한다.

주의: `paint()`를 거치지 않은 지오메트리에 `ink`를 씌우면 **표면에 격자선**이 생긴다. UV가 외곽선 ID로 쓰이기 때문이다.

**완료 조건**: metrics 5개 전부 PASS, `outline`, `flat`, `neon` PASS, `pair` 결과가 IMPROVED.

### STEP 5. 캐릭터 교체
1. 압축을 푼 폴더에서 파일을 찾는다. 팩 버전에 따라 폴더 이름이 다를 수 있으니 검색한다.
   ```bash
   find assets/raw -iname "*Female*Peasant*.gltf" -o -iname "Superhero_Female*.gltf" -o -iname "Hair_Long*.gltf" -o -iname "Hair_Buns*.gltf"
   ```
   의상은 부품이 아니라 **전체 세트** 파일을, 기본 캐릭터는 `Godot - UE` 폴더의 파일을 고른다.
2. GLB로 묶는다.
   ```bash
   npx @gltf-transform/cli copy "찾은/Female_Peasant.gltf" assets/outfit.glb
   npx @gltf-transform/cli copy "찾은/Superhero_Female_FullBody.gltf" assets/base.glb
   npx @gltf-transform/cli copy "찾은/Hair_Long.gltf" assets/hair.glb
   node tools/inspect_glb.mjs assets/outfit.glb assets/base.glb assets/hair.glb
   ```
   텍스처 파일이 없다는 오류가 나면, 이 팩은 일부 참조 이름이 실제 파일과 다르다(예: `..._png.png`). 비슷한 이름의 파일을 요구하는 이름으로 복사한다.
3. 세 파일 모두 `skinnedPrimitives`가 1 이상이고 `joints`에 `pelvis`, `thigh_l`이 있어야 한다. `rider.json`의 `colors` 키를 출력된 재질 이름과 맞춘다.
4. 참조 데모에서 먼저 확인한다.
   ```bash
   npm run capture -- captures/char "rider=/rider.json"
   ```
5. 옷 색 조정: `allow`는 텍스처에서 찾을 색, `recolor`는 바꿔 칠할 색이다. 얼룩이 많으면 `allow`의 색 수를 줄인다.
6. 통과하면 `ik.js`, `bike.js`, `rider.js`, `assemble.js`와 GLB, `rider.json`을 게임으로 옮기고 URL을 게임 경로에 맞춘다. 기존 라이더와 자전거는 제거한다.

**완료 조건**: 데모와 게임 모두 `IK 도달`, `발-페달`, `손-그립` PASS. `face`, `limbs`, `hands` PASS.

### STEP 6. 라이딩 연결
매 프레임 순서를 지킨다.
```js
// 시작할 때 한 번
const bike = createBike(ink); scene.add(bike.root);
const rider = await assembleRider(riderConfig, ink); bike.lean.add(rider.root);
const s = bikeState();                              // s.x, s.z, s.yaw를 시작 위치로
// 매 프레임
stepBike(s, { throttle, brake, steer }, dt);        // steer: 왼쪽 +1, 오른쪽 -1. dt 상한 0.05
const F = groundY(s.x + Math.sin(s.yaw) * .51, s.z + Math.cos(s.yaw) * .51), R = groundY(s.x - Math.sin(s.yaw) * .51, s.z - Math.cos(s.yaw) * .51);
s.y = (F + R) / 2; s.pitch = -Math.atan2(F - R, 1.02);   // groundY = 기존 게임의 높이 함수
poseBike(bike, s); poseRider(rider, bike, s, time);
// 이어서 리본 → 카메라 → pipe.render()
```
1. 기존 충돌 처리는 `stepBike` 다음에 `s.x`, `s.z`, `s.v`를 고치는 방식으로 연결한다.
2. HUD 속도는 `s.v * 3.6`, 거리는 `s.v * dt` 누적, 크루즈는 throttle 유지로 연결한다.
3. 좌표 규약은 1유닛 = 1m, 앞 = +Z다. 기존 게임이 다르면 연결부에서 변환하고 `bike.js`는 고치지 않는다.
4. `footPedal`, `handGrip`, `ikMiss`를 실제 값으로 연결한다.
5. 급제동 때 상체가 뒤로 버티는 동작을 추가한다: `poseRider`의 척추 숙임에서 `brake * 0.1`을 뺀다.
6. 카메라는 `main.js`의 `followCamera`를 참고하고, 기존 시네마 모드는 유지한다.

이미 구현되어 있는 것: 페달 원운동, 발끝 각도, 골반 흔들림, 회전 방향을 먼저 보는 머리, 속도에 따른 기울기, 페달을 멈추면 바퀴만 도는 프리휠, 정지하면 왼발로 땅 딛기.

**완료 조건**: 수치 검사 전부 PASS, `pedal_sheet`와 `turn` 질문 PASS. 사람이 1분간 달려 보고 확인한다.

### STEP 7. 환경 교체
한 종류씩 바꾸고 매번 캡처와 `pair`로 비교한다.
1. **나무**: 잎을 한 장씩 만들지 않는다. `world.js`의 `tree()`처럼 덩어리 4~6개로 만든다.
2. **풀**: 높이 0.12~0.25m, 60개 정도의 군집, `InstancedMesh`, `soft` 재질. 길에서 0.5m 이상 띄운다. 빈 풀밭을 남긴다.
3. **길과 바닥**: 텍스처 대신 `patch()` 색면과 곡선 길. 지형에 높낮이가 있으면 정점마다 `groundY + 0.02`로 맞춘다.
4. **성**: `castle()`처럼 벽은 단색, 벽돌은 벽마다 8~16장만. Kenney 부품을 쓰려면:
   ```js
   const geo = await loadProp('/assets/tower.glb', { height: 6, allow: ['stone', 'stoneLight', 'stoneDark', 'roof', 'wood', 'dark'] });
   scene.add(new THREE.Mesh(geo, ink));
   ```
5. **바다**: `sea` 단색 + 해안선 `foam` 띠. 흰 줄무늬 노이즈를 제거한다.
6. **구름**: 덩어리 6~8개, `soft` 재질.
7. 강한 색(`red`, `hat`)은 캐릭터와 목적지에만 쓴다. 건물 벽처럼 넓은 면에 쓰지 않는다.
8. 미니맵 색도 팔레트에 맞춘다.

**완료 조건**: `back` 질문 전부 PASS, metrics 5개 PASS.

### STEP 8. 성능
1. HUD의 draws를 `renderer.info.render.drawCalls`로 고친다.
2. 움직이지 않는 물체는 20~30m 구역별로 `mergeGeometries`. 전부 같은 `ink` 재질이라 합칠 수 있다.
3. 반복 물체는 `InstancedMesh`. 풀, 구름, 먼 나무는 `castShadow = false`.
4. 그림자 광원 1개, 픽셀 비율 최대 1.5.

**완료 조건**: draw call 150 이하, 삼각형 50만 이하, 사용자 PC에서 60초 주행 중 60fps 근처.

### STEP 9. 마무리
1. 전체 검사를 다시 돌리고 `captures/before`와 `captures/latest`를 나란히 사람에게 보여 준다.
2. WebGL2 폴백에서도 화면이 나오는지 확인한다.
3. 콘솔 오류 0, 프로덕션 빌드 성공을 확인한다. 배포 빌드에서 `__shot`은 `?test=1`일 때만 동작하게 한다.
4. `CREDITS.md`에 사용한 에셋의 이름, 제작자, URL, 라이선스를 적는다.
5. 남은 문제를 숨기지 말고 `NOTES.md`에 적는다.

---

## 6. 검증 방법과 기준

### 매번 이 순서로
```bash
export GAME_URL=http://127.0.0.1:게임포트/                    # 설정하지 않으면 참조 데모를 캡처한다
npm run capture -- captures/latest                            # 1. 콘솔 오류, 거리, draw call
npm run metrics -- captures/latest/back.png                   # 2. 채도, 암부, 디테일
npm run judge -- check captures/latest                        # 3. VLM 예/아니오
npm run judge -- pair captures/before/back.png captures/latest/back.png captures/ref/back.png   # 4. 전후 비교
```
앞 단계가 실패하면 뒤로 가지 않는다. 아직 하지 않은 STEP의 질문이 FAIL인 것은 정상이므로, **현재 STEP의 완료 조건에 적힌 것만** 본다. 고칠 때마다 `captures/latest`를 `captures/stepN`으로 복사해 다음 비교의 "이전"으로 쓴다.

### VLM 사용 원칙
- 점수나 "비슷한가"를 묻지 않는다. 눈에 보이는 사실 하나를 예/아니오로 묻는다.
- 숫자로 잴 수 있는 것(거리, 색, draw call)은 VLM에 묻지 않는다.
- 움직임은 `pedal_sheet.png`(페달 8위상)로 확인한다. 떨림과 속도감은 사람이 확인한다.
- `FAIL`이면 evidence에 적힌 위치를 직접 확인한 뒤 고친다. VLM이 틀릴 수 있다.
- `REVIEW`는 의견이 갈린 것이다. 해당 부분을 잘라 확대해 다시 묻고, 그래도 갈리면 사람에게 묻는다.
- `REGRESSED`면 되돌린다. `INCONCLUSIVE`는 진전으로 세지 않는다.

### 화풍 기준값

| 항목 | 현재(성/숲) | 목표 |
|---|---|---|
| 평균 채도 | 0.31 / 0.57 | 0.15~0.42 |
| 상위 10% 채도 | 0.72 / 1.00 | 0.62 이하 |
| 어두운 픽셀 | 12% / 6% | 3% 이하 |
| 디테일(이웃 픽셀 차) | 0.067 / 0.045 | 0.038 이하 |
| 화면 90%를 덮는 색 수 | 50 / 66 | 32 이하 |

크기: 캐릭터 1.66m, 바퀴 반지름 0.34, 길 폭 2.7, 풀 0.12~0.25, 나무 3.5~5.5, 성문 3 이상.

### 문제 해결

| 증상 | 조치 |
|---|---|
| 물체 표면에 격자선 | `paint()` 또는 `loadProp()`을 거치지 않았다 |
| 바닥에 가로줄 | `style.js`의 `depthEdge` smoothstep 하한을 올린다 |
| 곡면에 삼각형 선 | `mergeVertices` 후 `computeVertexNormals` |
| 멀리서 선이 지글거림 | `fadeStart`를 줄인다 |
| 풀이 새까맣다 | `soft` 재질을 쓴다 |
| 발이 페달에 안 닿음(`ikMiss` 0.01 초과) | `rider.json`의 `height`를 올리거나 `BIKE.seat` 높이를 낮춘다 |
| 신발이 페달에서 뜨거나 파묻힘 | `ankle` 값 조정 (±0.01씩) |
| 발볼이 페달 앞뒤로 어긋남 | `ball` 값 조정 |
| 손이 그립에서 어긋남 | `handBack`, `handUp` 조정 |
| 캐릭터가 뒤를 봄 | 모델 앞이 +Z가 아니다. GLB를 Y축 180도 돌려 다시 저장 |
| 몸이 점점 꼬임 | `poseRider` 첫 줄의 기본 포즈 리셋이 빠졌다 |
| 머리카락/머리가 분리됨 | 두 GLB의 본 이름이 다르다. 같은 폴더(`Godot - UE`)의 파일인지 확인 |
| `본을 찾지 못함` 오류 | `rider.json`에 `"bones": {"hips":"...", ...}`를 직접 적는다 |

### 이 참조 구현에서 확인된 것과 아닌 것
- 확인: three 0.188의 WebGL2와 WebGPU(소프트웨어 렌더링). Quaternius 의상+머리+머리카락 조립과 라이딩. Kenney 소품의 `loadProp` 변환(City Builder 부품으로 시험).
- 미확인: 실제 GPU의 fps, Qwen4의 판정 정확도, 이 게임과의 연결부, 위 zip의 폴더 구조, Castle Kit 부품 자체. 이 부분은 직접 확인하며 진행한다.

---

## 7. 참조 코드

2장의 명령으로 풀어낸다. 아래 내용을 직접 타이핑하지 않는다.

### package.json

<!-- FILE: package.json -->
~~~~json
{
  "name": "elderia-reference",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "node tools/serve.mjs",
    "capture": "node tools/capture.mjs",
    "metrics": "node tools/metrics.mjs",
    "judge": "node tools/vlm_judge.mjs",
    "test": "node tools/test_ik.mjs"
  },
  "dependencies": { "three": "0.188.0" },
  "devDependencies": {
    "@gltf-transform/core": "4.5.1",
    "@gltf-transform/extensions": "4.5.1",
    "playwright": "1.66.1",
    "sharp": "0.35.6"
  }
}
~~~~

### index.html

<!-- FILE: index.html -->
~~~~html
<!doctype html><html lang="ko"><meta charset="utf-8"><link rel="icon" href="data:,"><title>Elderia reference</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#8fc4bf}canvas{display:block}</style>
<script type="importmap">{"imports":{
"three":"/node_modules/three/build/three.webgpu.js",
"three/webgpu":"/node_modules/three/build/three.webgpu.js",
"three/tsl":"/node_modules/three/build/three.tsl.js",
"three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<body><script type="module" src="/src/main.js"></script></body></html>
~~~~

### rider.json

<!-- FILE: rider.json -->
~~~~json
{
  "height": 1.66, "hat": true, "ankle": 0.075,
  "parts": [
    { "url": "/assets/outfit.glb", "allow": ["bag", "shoe", "dark", "skin"], "recolor": { "bag": "shirt", "shoe": "red", "dark": "pants" } },
    { "url": "/assets/base.glb", "keep": "head", "colors": { "MI_Superhero_Female": "skin", "MI_Hair_2": "hair" }, "allow": ["cloud", "dark"], "smooth": 0 },
    { "url": "/assets/hair.glb", "colors": { "MI_Hair_2": "hair" } }
  ]
}
~~~~

### src/palette.js

<!-- FILE: src/palette.js -->
~~~~js
// 색은 전부 여기서만 정한다. 16x16 텍스처 1장 = 게임 전체 색.
import * as THREE from 'three/webgpu';

export const COLORS = {
  sky: '#8fc4bf', skyBlob: '#a3d0c8', cloud: '#f4f5ef', sea: '#6fa9a8', seaDeep: '#578f95', foam: '#dcebe4',
  grass: '#7f9c62', grassDark: '#64834f', grassLight: '#9bb071', path: '#c9b590', pathDark: '#b39d79',
  leafA: '#5f8a5a', leafB: '#77a062', leafC: '#4c7350', trunk: '#7b6552',
  stone: '#b3b2a2', stoneDark: '#8f9186', stoneLight: '#cbc8b5', roof: '#56708c', wood: '#8a6a4e', dark: '#3a4348',
  skin: '#e8bf9d', hair: '#4b3a35', shirt: '#ece7d8', pants: '#4a5d7a', shoe: '#6b4636', hat: '#d3a55c', red: '#c4574b',
  bike: '#3f8f98', tire: '#45474a', metal: '#c3c9c6', bag: '#935f40',
};
const N = 16, names = Object.keys(COLORS);

export function makePaletteTexture() {
  const data = new Uint8Array(N * N * 4).fill(255);
  names.forEach((n, i) => {
    const h = parseInt(COLORS[n].slice(1), 16);
    data.set([h >> 16, (h >> 8) & 255, h & 255, 255], i * 4);
  });
  const t = new THREE.DataTexture(data, N, N);
  t.colorSpace = THREE.SRGBColorSpace;            // 빠뜨리면 색이 뜬다
  t.magFilter = t.minFilter = THREE.NearestFilter; // Linear면 옆 칸 색이 샌다
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// 지오메트리의 UV를 팔레트 한 칸으로 모은다. 이후 mergeGeometries로 합칠 수 있다.
export function paint(geo, name) {
  const i = names.indexOf(name);
  if (i < 0) throw new Error(`palette에 없는 색: ${name}`);
  if (geo.index) geo = geo.toNonIndexed();
  const n = geo.attributes.position.count, uv = new Float32Array(n * 2);
  for (let k = 0; k < n; k++) { uv[k * 2] = (i % N + .5) / N; uv[k * 2 + 1] = (Math.floor(i / N) + .5) / N; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(a)) geo.deleteAttribute(a);
  return geo;
}
~~~~

### src/style.js

<!-- FILE: src/style.js -->
~~~~js
// 툰 재질 + 화면공간 잉크 외곽선. three r183+ (RenderPipeline), WebGPU / WebGL2 폴백 공용.
import * as THREE from 'three/webgpu';
import { pass, mrt, output, vec2, vec3, vec4, float, uv, normalView, screenSize, uniform, smoothstep, max, abs,
  dot, mix, sin, floor, fract, perspectiveDepthToViewZ } from 'three/tsl';
import { makePaletteTexture, COLORS } from './palette.js';

const ramp = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat); // 3톤. 가장 어두운 값도 150: 검게 죽지 않게
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const palette = makePaletteTexture();

// ink: 0이면 외곽선 제외(하늘, 풀, 구름). 팔레트 칸 번호가 곧 ID라서 색이 바뀌는 경계에도 선이 생긴다.
export function toonMaterial({ ink = 1, map = palette, side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshToonNodeMaterial({ map, gradientMap: ramp, side });
  const cell = floor(uv().mul(16));
  const id = fract(cell.x.mul(.137).add(cell.y.mul(.311)).add(.05));
  m.mrtNode = mrt({ inkData: vec4(normalView.mul(.5).add(.5), id.mul(.9).add(.1).mul(ink)) });
  return m;
}

export function createInkPipeline(renderer, scene, camera) {
  const p = {
    thickness: uniform(1.25),      // 화면 px
    wobble: uniform(.9),           // 손그림 흔들림 px
    fadeStart: uniform(45), fadeEnd: uniform(140), // 먼 선은 옅게: 원경 노이즈 방지
    color: uniform(new THREE.Color('#33424a')),    // 순검정 금지
    strength: uniform(.92),
  };
  const scenePass = pass(scene, camera);
  scenePass.setMRT(mrt({ output, inkData: vec4(.5, .5, 1, 0) }));
  const colorTex = scenePass.getTextureNode('output');
  const inkTex = scenePass.getTextureNode('inkData');
  const depthTex = scenePass.getTextureNode('depth');
  const near = uniform(camera.near), far = uniform(camera.far);
  const viewDist = (c) => perspectiveDepthToViewZ(depthTex.sample(c).r, near, far).negate();

  const px = vec2(1).div(screenSize);
  const st = uv();
  const w = vec2(sin(st.y.mul(61).add(sin(st.x.mul(23)).mul(2))), sin(st.x.mul(67).add(sin(st.y.mul(19)).mul(2)))).mul(p.wobble).mul(px);
  const c0 = st.add(w), o = px.mul(p.thickness);
  const taps = [vec2(1, 1), vec2(-1, -1), vec2(-1, 1), vec2(1, -1)].map((d) => c0.add(d.mul(o)));

  const dc = viewDist(c0), ic = inkTex.sample(c0);
  const [d1, d2, d3, d4] = taps.map(viewDist);
  const [i1, i2, i3, i4] = taps.map((t) => inkTex.sample(t));
  // 2차 미분: 비스듬한 바닥에서 1차 미분이 내는 가짜 선을 없앤다
  const depthEdge = smoothstep(.02, .06, max(abs(d1.add(d2).sub(dc.mul(2))), abs(d3.add(d4).sub(dc.mul(2)))).div(dc));
  const nd = (a, b) => float(1).sub(dot(a.xyz.mul(2).sub(1), b.xyz.mul(2).sub(1)));
  const normalEdge = smoothstep(.35, .7, max(nd(i1, i2), nd(i3, i4)));
  const idEdge = smoothstep(.01, .03, max(abs(i1.a.sub(i2.a)), abs(i3.a.sub(i4.a))));
  // ink=0 재질이 하나라도 섞인 곳: 선이 있는 물체의 실루엣만 남기고 나머지는 버린다
  const anyInk = smoothstep(.02, .06, max(ic.a, max(max(i1.a, i2.a), max(i3.a, i4.a))));
  const nearest = d1.min(d2).min(d3).min(d4);
  const fade = float(1).sub(smoothstep(p.fadeStart, p.fadeEnd, nearest));
  const edge = max(depthEdge, max(normalEdge, idEdge)).mul(anyInk).mul(fade).mul(p.strength);

  const pipe = new (THREE.RenderPipeline || THREE.PostProcessing)(renderer) /* r183에서 이름 변경 */;
  pipe.outputNode = vec4(mix(colorTex.rgb, vec3(p.color), edge), 1);
  return { pipe, params: p, updateCamera() { near.value = camera.near; far.value = camera.far; } };
}

export function setupLook(renderer, scene) {
  renderer.toneMapping = THREE.NoToneMapping;     // ACES/AgX는 팔레트 색을 바꾼다
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  scene.background = new THREE.Color(COLORS.sky);
  const sun = new THREE.DirectionalLight('#fff3dc', 2.0);
  sun.position.set(-14, 22, 12); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .04;
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 80 });
  scene.add(sun, sun.target, new THREE.HemisphereLight('#dcefee', '#b9bfa0', 1.25)); // 그림자 속도 중간톤 유지
  return sun;
}
~~~~

### src/ik.js

<!-- FILE: src/ik.js -->
~~~~js
// 본 축 방향과 무관하게 동작하는 2본 IK. Mixamo / Quaternius / Blender 리그 공용.
import { Vector3, Quaternion } from 'three';
const a = new Vector3(), b = new Vector3(), c = new Vector3(), dir = new Vector3(), pole = new Vector3(), knee = new Vector3();
const v1 = new Vector3(), v2 = new Vector3(), dq = new Quaternion(), pq = new Quaternion(), t = new Vector3();

function rotateWorld(bone, delta) {               // 월드 회전을 본의 로컬 회전으로 바꿔 적용
  bone.parent.getWorldQuaternion(pq);
  bone.quaternion.premultiply(pq).premultiply(delta).premultiply(pq.invert());
  bone.updateWorldMatrix(false, true);
}

/** root(허벅지/상완) → mid(무릎/팔꿈치) → tip(발목/손목). target, poleDir는 월드 좌표.
 *  호출 전에 반드시 기본 포즈(또는 mixer 결과)로 되돌릴 것. 안 그러면 비틀림이 누적된다. */
export function solveTwoBone(root, mid, tip, target, poleDir) {
  root.updateWorldMatrix(true, true);
  a.setFromMatrixPosition(root.matrixWorld); b.setFromMatrixPosition(mid.matrixWorld); c.setFromMatrixPosition(tip.matrixWorld);
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
  t.copy(target); dir.subVectors(t, a);
  const raw = dir.length();
  const d = Math.min(Math.max(raw, Math.abs(l1 - l2) + 1e-4), (l1 + l2) * .9995);
  dir.divideScalar(raw || 1);
  t.copy(a).addScaledVector(dir, d);
  pole.copy(poleDir).addScaledVector(dir, -pole.copy(poleDir).dot(dir)).normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  knee.copy(a).addScaledVector(dir, x).addScaledVector(pole, y);
  rotateWorld(root, dq.setFromUnitVectors(v1.subVectors(b, a).normalize(), v2.subVectors(knee, a).normalize()));
  b.setFromMatrixPosition(mid.matrixWorld); c.setFromMatrixPosition(tip.matrixWorld);
  rotateWorld(mid, dq.setFromUnitVectors(v1.subVectors(c, b).normalize(), v2.subVectors(t, b).normalize()));
  return raw - d; // >0 이면 못 닿은 거리(m). 안장 높이나 스케일을 고쳐야 한다
}

export function setWorldQuaternion(bone, q) {
  bone.parent.getWorldQuaternion(pq);
  bone.quaternion.copy(pq.invert().multiply(q)); bone.updateWorldMatrix(false, true);
}
~~~~

### src/bike.js

<!-- FILE: src/bike.js -->
~~~~js
// 자전거 노드 계층 + 운동학. 무료 GLB로 바꿀 때도 아래 노드 이름은 유지한다.
// 좌표 규약: 1유닛=1m, +Y 위, +Z 앞, +X 라이더의 왼쪽
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './palette.js';

export const BIKE = { wheelR: .34, base: 1.02, crankR: .165, crank: [0, .29, -.06], seat: [0, .93, -.24], gear: 2.4, pedalX: .115 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function tube(p, q, r, color, r2 = r, seg = 8) {
  const d = V().subVectors(q, p), g = new THREE.CylinderGeometry(r2, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
  return paint(g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), color);
}
export const box = (w, h, d, x, y, z, color) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);

export function createBike(mat) {
  const mesh = (gs) => { const m = new THREE.Mesh(mergeGeometries(gs), mat); m.castShadow = true; return m; };
  const node = (name, parent, pos) => { const o = new THREE.Object3D(); o.name = name; if (pos) o.position.set(...pos); parent?.add(o); return o; };
  const root = node('Bike'), lean = node('Lean', root);
  const { wheelR: R, base } = BIKE, rz = -base / 2, fz = base / 2, bb = V(...BIKE.crank);
  const seatTop = V(0, .84, -.22), head = V(0, .80, .30), rear = V(0, R, rz);

  const frame = [tube(bb, seatTop, .02, 'bike'), tube(bb, V(0, .66, .345), .024, 'bike'), tube(V(0, .70, -.18), head, .02, 'bike'), tube(V(0, .66, .345), V(0, .86, .285), .026, 'bike')];
  for (const s of [-1, 1]) frame.push(tube(V(s * .05, R, rz), bb, .012, 'bike'), tube(V(s * .05, R, rz), V(0, .72, -.185), .012, 'bike'));
  frame.push(paint(new THREE.SphereGeometry(.11, 12, 8).scale(.85, .4, 1.25).translate(0, .87, -.25), 'bag'));
  frame.push(box(.2, .02, .36, 0, .74, rz - .02, 'metal'), box(.13, .28, .3, .13, .57, rz - .02, 'bag'), box(.13, .28, .3, -.13, .57, rz - .02, 'bag'));
  lean.add(mesh(frame));

  const wheelGeo = () => {
    const g = [paint(new THREE.TorusGeometry(R - .022, .022, 8, 36).rotateY(Math.PI / 2), 'tire'), tube(V(-.04, 0, 0), V(.04, 0, 0), .025, 'metal')];
    for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2; g.push(tube(V(0, 0, 0), V(0, Math.cos(t) * (R - .04), Math.sin(t) * (R - .04)), .004, 'metal', .004, 4)); }
    return g;
  };
  const wheelRear = node('WheelRear', lean, [0, R, rz]); wheelRear.add(mesh(wheelGeo()));

  const axis = V(0, .20, -.06).normalize();                       // 조향축(헤드튜브 기울기)
  const steer = node('Steer', lean, [0, .86, .285]);
  const L = (x, y, z) => V(x, y - .86, z - .285);
  const fork = [tube(L(0, .86, .285), L(0, 1.0, .245), .018, 'metal'), tube(L(-.29, 1.03, .16), L(.29, 1.03, .16), .014, 'metal'), tube(L(0, 1.0, .245), L(0, 1.03, .16), .014, 'metal')];
  for (const s of [-1, 1]) fork.push(tube(L(s * .045, R, fz), L(s * .045, .72, .33), .013, 'bike'), tube(L(s * .20, 1.03, .16), L(s * .30, 1.03, .13), .02, 'dark'));
  fork.push(tube(L(-.045, .72, .33), L(.045, .72, .33), .015, 'bike'));
  steer.add(mesh(fork));
  const wheelFront = node('WheelFront', steer, [0, R - .86, fz - .285]); wheelFront.add(mesh(wheelGeo()));
  const gripL = node('GripL', steer, [.25, .17, -.14]), gripR = node('GripR', steer, [-.25, .17, -.14]);

  const crank = node('Crank', lean, BIKE.crank), cr = BIKE.crankR;
  crank.add(mesh([tube(V(-.03, 0, 0), V(-.045, 0, 0), .085, 'metal', .085, 18), tube(V(.05, 0, 0), V(.05, -cr, 0), .011, 'metal'), tube(V(-.05, 0, 0), V(-.05, cr, 0), .011, 'metal'), tube(V(-.05, 0, 0), V(.05, 0, 0), .014, 'metal')]));
  const pedalL = node('PedalL', crank, [BIKE.pedalX, -cr, 0]), pedalR = node('PedalR', crank, [-BIKE.pedalX, cr, 0]);
  for (const p of [pedalL, pedalR]) p.add(mesh([box(.1, .022, .09, 0, 0, 0, 'dark')]));
  const seat = node('Seat', lean, BIKE.seat);
  return { root, lean, steer, axis, crank, pedalL, pedalR, wheelFront, wheelRear, gripL, gripR, seat };
}

/** 상태만 갱신하는 순수 함수. input: {throttle 0..1, brake 0..1, steer -1..1} */
export function stepBike(s, input, dt) {
  const g = 9.81, accel = input.throttle * 2.6 - input.brake * 6 * Math.sign(s.v) - .25 * s.v - .02 * s.v * Math.abs(s.v);
  s.v = Math.max(0, s.v + accel * dt); if (s.v < .02 && !input.throttle) s.v = 0;
  const k = (r) => 1 - Math.exp(-r * dt);                         // 프레임레이트 독립 감쇠
  const maxSteer = Math.min(.6, Math.atan(BIKE.base * g * Math.tan(.55) / Math.max(s.v * s.v, .01))); // 기울기 한계 역산
  s.steer += (input.steer * maxSteer - s.steer) * k(6);
  const curv = Math.tan(s.steer) / BIKE.base, ds = s.v * dt;
  s.yaw += curv * ds; s.x += Math.sin(s.yaw) * ds; s.z += Math.cos(s.yaw) * ds;
  s.lean += (-Math.atan(s.v * s.v * curv / g) - s.lean) * k(8);   // 왼쪽(+)으로 돌면 왼쪽(+X)으로 기운다
  s.wheel += ds / BIKE.wheelR;                                    // 미끄러짐 없음
  const resting = s.v < .3 && !input.throttle ? 1 : 0; s.stop += (resting - s.stop) * k(5); // 멈추면 왼발을 땅에
  s.effort += (input.throttle - s.effort) * k(5);
  if (input.throttle > 0) s.crank += ds / BIKE.wheelR / BIKE.gear; // 페달을 안 밟으면 프리휠
  return s;
}
export const bikeState = () => ({ v: 0, steer: 0, yaw: 0, x: 0, z: 0, lean: 0, wheel: 0, crank: 0, effort: 0, stop: 0 });

export function poseBike(b, s) {
  b.root.position.set(s.x, s.y ?? 0, s.z); b.root.rotation.set(s.pitch ?? 0, s.yaw, 0, 'YXZ'); // y, pitch는 지형에서 채운다
  b.lean.rotation.z = s.lean - .12 * s.stop; // 정지하면 왼쪽(+X)으로 기댄다
  b.wheelRear.rotation.x = b.wheelFront.rotation.x = s.wheel;
  b.steer.quaternion.setFromAxisAngle(b.axis, s.steer);
  b.crank.rotation.x = s.crank; b.pedalL.rotation.x = b.pedalR.rotation.x = -s.crank; // 페달은 수평 유지
  b.root.updateMatrixWorld(true);
}
~~~~

### src/rider.js

<!-- FILE: src/rider.js -->
~~~~js
// 라이더. createPlaceholderRider()는 임시 몸, bindRig()는 다운로드한 GLB용. 포즈 함수는 둘이 같다.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './palette.js';
import { tube, box } from './bike.js';
import { solveTwoBone } from './ik.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createPlaceholderRider(mat) {
  const B = {}, bone = (n, p, x, y, z) => { const o = new THREE.Object3D(); o.name = n; o.position.set(x, y, z); p?.add(o); B[n] = o; return o; };
  const add = (o, gs) => { const m = new THREE.Mesh(mergeGeometries(gs), mat); m.castShadow = true; o.add(m); };
  const ball = (r, x, y, z, c, s = [1, 1, 1]) => paint(new THREE.SphereGeometry(r, 16, 12).scale(...s).translate(x, y, z), c);
  const hips = bone('hips', null, 0, 0, 0), spine = bone('spine', hips, 0, .1, 0), neck = bone('neck', spine, 0, .40, 0), head = bone('head', neck, 0, .07, 0);
  add(hips, [ball(.135, 0, .03, 0, 'pants', [1.1, .85, 1])]);
  add(spine, [paint(new THREE.CapsuleGeometry(.125, .22, 6, 14).scale(1.12, 1, .85).translate(0, .18, 0), 'shirt'), paint(new THREE.TorusGeometry(.085, .035, 8, 16).rotateX(Math.PI / 2).translate(0, .40, .01), 'red')]);
  const f = .122; // 얼굴: 눈, 코, 볼. 얼굴 없는 구체로 두지 않는다
  add(head, [tube(V(0, -.08, 0), V(0, .04, 0), .045, 'skin'), ball(.135, 0, .13, 0, 'skin', [.95, 1.05, .95]), ball(.142, 0, .155, -.03, 'hair', [1.0, .95, .95]),
    ball(.013, .048, .125, f, 'dark', [1, 1.6, .6]), ball(.013, -.048, .125, f, 'dark', [1, 1.6, .6]), ball(.015, 0, .095, .135, 'skin'),
    ball(.05, 0, .06, -.15, 'hair', [1, 1.5, .8]),
    paint(new THREE.CylinderGeometry(.23, .23, .018, 28).translate(0, .215, 0), 'hat'), paint(new THREE.CylinderGeometry(.115, .135, .11, 24).translate(0, .275, 0), 'hat'), paint(new THREE.CylinderGeometry(.137, .139, .032, 24).translate(0, .242, 0), 'red')]);
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    const th = bone('thigh' + S, hips, s * .085, 0, 0), sh = bone('shin' + S, th, 0, -.43, 0), ft = bone('foot' + S, sh, 0, -.42, 0);
    add(th, [tube(V(0, 0, 0), V(0, -.43, 0), .078, 'pants', .078), ball(.06, 0, -.43, 0, 'pants')].map((g, i) => i ? g : tube(V(0, -.43, 0), V(0, 0, 0), .058, 'pants', .082, 12)));
    add(sh, [tube(V(0, -.36, 0), V(0, 0, 0), .043, 'pants', .058, 12), tube(V(0, -.42, 0), V(0, -.34, 0), .034, 'skin', .036, 10)]);
    add(ft, [ball(.05, 0, -.035, .06, 'shoe', [.85, .75, 2.1]), box(.075, .018, .21, 0, -.072, .06, 'dark')]);
    const ua = bone('upperArm' + S, spine, s * .165, .335, 0), fa = bone('foreArm' + S, ua, 0, -.27, 0), hd = bone('hand' + S, fa, 0, -.25, 0);
    add(ua, [ball(.056, 0, 0, 0, 'shirt'), tube(V(0, -.27, 0), V(0, 0, 0), .043, 'shirt', .056, 12), ball(.044, 0, -.27, 0, 'shirt')]);
    add(fa, [tube(V(0, -.10, 0), V(0, 0, 0), .042, 'shirt', .044, 12), tube(V(0, -.24, 0), V(0, -.09, 0), .025, 'skin', .031, 10)]);
    add(hd, [ball(.042, 0, -.01, .005, 'skin', [.9, 1.1, 1])]);
  }
  return finishRig(hips, B, { ankle: .08 });
}

/** 스킨드 GLB용. map은 assemble.js의 guessBones가 만든다: {hips, spine, neck, head, thighL/R, shinL/R, footL/R, upperArmL/R, foreArmL/R, handL/R} */
export function bindRig(model, map, opt = {}) {
  const B = {};
  for (const [k, n] of Object.entries(map)) { B[k] = model.getObjectByName(n); if (!B[k]) throw new Error(`본 없음: ${n}`); }
  return finishRig(model, B, { ankle: .09, ...opt });
}
function finishRig(root, B, opt) {
  const rest = new Map(Object.values(B).map((b) => [b, [b.position.clone(), b.quaternion.clone()]]));
  root.updateMatrixWorld(true);
  const footQ = {}; for (const S of ['L', 'R']) footQ[S] = B['foot' + S].getWorldQuaternion(new THREE.Quaternion());
  return { root, B, rest, footQ, ...opt };
}

const tmp = V(), tgt = V(), pole = V(), q = new THREE.Quaternion(), qb = new THREE.Quaternion(), e = new THREE.Euler(), pq = new THREE.Quaternion(), qf = new THREE.Quaternion(), tq = new THREE.Quaternion();
function rotWorldAxis(bone, axis, ang) { // 라이더 기준 월드축 회전
  bone.parent.getWorldQuaternion(pq); q.setFromAxisAngle(axis, ang);
  bone.quaternion.premultiply(pq).premultiply(q).premultiply(pq.invert()); bone.updateWorldMatrix(false, true);
}
/** rider.root는 bike.lean의 자식이어야 한다(기울기를 같이 받도록). 매 프레임 poseBike 다음에 호출. */
export function poseRider(r, bike, s, time) {
  for (const [b, [p, qr]] of r.rest) { b.position.copy(p); b.quaternion.copy(qr); }   // 1. 기본 포즈로 리셋
  const { B } = r, effort = s.effort * Math.min(1, s.v / 2);
  bike.lean.getWorldQuaternion(qb);
  const X = V(1, 0, 0).applyQuaternion(qb), Y = V(0, 1, 0).applyQuaternion(qb), Z = V(0, 0, 1).applyQuaternion(qb);
  // 2. 골반을 안장에. 페달링에 맞춰 좌우로 아주 조금 흔든다
  bike.seat.getWorldPosition(tgt).addScaledVector(X, Math.sin(s.crank) * .010 * effort).addScaledVector(Y, .06 + Math.abs(Math.cos(s.crank)) * .005 * effort).addScaledVector(X, .05 * s.stop).addScaledVector(Y, -.12 * s.stop).addScaledVector(Z, .04 * s.stop);
  B.hips.parent.worldToLocal(tgt); B.hips.position.copy(tgt); r.root.updateMatrixWorld(true);
  rotWorldAxis(B.hips, Z, Math.sin(s.crank) * .03 * effort);
  rotWorldAxis(B.spine, X, .34 + .10 * effort + Math.sin(time * 1.8) * .012);         // 3. 상체 숙임 + 호흡
  rotWorldAxis(B.spine, Z, -s.lean * .35 - Math.sin(s.crank) * .025 * effort);        //    기울기 반대로 상체를 세운다
  rotWorldAxis(B.neck, X, -.36 - .10 * effort);                                       // 4. 시선은 앞으로
  rotWorldAxis(B.head, Y, s.steer * .8); rotWorldAxis(B.head, Z, -s.lean * .4);       //    회전 방향을 먼저 본다
  let miss = 0;
  for (const [S, sgn] of [['L', 1], ['R', -1]]) {
    // 5. 다리. 발 앞꿈치(볼)가 페달 위, 발목은 그 뒤 위. 아래로 갈수록 발끝이 내려간다
    const ph = s.crank + (S === 'L' ? 0 : Math.PI), pitch = .12 + .16 * Math.sin(ph) * effort;
    bike['pedal' + S].getWorldPosition(tgt);
    tmp.set(0, r.ankle + .012, -(r.ball ?? .075)).applyEuler(e.set(pitch, 0, 0)).applyQuaternion(qb); tgt.add(tmp);
    if (S === 'L' && s.stop > .001) { bike.root.localToWorld(tmp.set(.30, r.ankle + .01, -.10)); tgt.lerp(tmp, s.stop); tgt.y += Math.sin(s.stop * Math.PI) * .08; } // 포물선으로 내려딛는다
    pole.copy(Z).addScaledVector(X, sgn * .10);
    miss = Math.max(miss, solveTwoBone(B['thigh' + S], B['shin' + S], B['foot' + S], tgt, pole));
    B['foot' + S].parent.getWorldQuaternion(pq);
    B['foot' + S].quaternion.copy(pq.invert()).multiply(q.copy(S === 'L' ? qf.copy(qb).slerp(bike.root.getWorldQuaternion(tq), s.stop) : qb).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), S === 'L' ? pitch * (1 - s.stop) : pitch)).multiply(r.footQ[S]));
    // 6. 팔. 그립을 잡고 팔꿈치는 바깥 아래로
    bike['grip' + S].getWorldPosition(tgt).addScaledVector(Y, r.handUp ?? .02).addScaledVector(Z, -(r.handBack ?? .02));
    pole.copy(X).multiplyScalar(sgn * .7).addScaledVector(Y, -.7).addScaledVector(Z, -.2);
    miss = Math.max(miss, solveTwoBone(B['upperArm' + S], B['foreArm' + S], B['hand' + S], tgt, pole));
  }
  r.root.updateMatrixWorld(true);
  return miss; // 0.01(1cm)을 넘으면 비례가 안 맞는 것
}
~~~~

### src/assemble.js

<!-- FILE: src/assemble.js -->
~~~~js
// 무료 GLB 여러 개(머리+옷+머리카락)를 한 라이더로 조립한다. 원본 파일은 수정하지 않는다.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLORS, paint } from './palette.js';
import { bindRig } from './rider.js';

// 본 이름 자동 인식: Quaternius(UE식), Mixamo, KayKit, Blender식
const P = {
  hips: /^(mixamorig)?(hips|pelvis)$/, spine: /^(mixamorig)?spine(_?0?1)?$/, neck: /^(mixamorig)?neck(_?0?1)?$/, head: /^(mixamorig)?head$/,
  thigh: /^(mixamorig)?(thigh|upleg|upperleg)$/, shin: /^(mixamorig)?(calf|shin|leg|lowerleg)$/, foot: /^(mixamorig)?foot$/,
  upperArm: /^(mixamorig)?(upperarm|arm)$/, foreArm: /^(mixamorig)?(lowerarm|forearm)$/, hand: /^(mixamorig)?hand$/,
};
export function guessBones(names) {
  const m = {}, sideOf = (n) => /left/i.test(n) || /[._]?l$/i.test(n) && !/pelvis|skull|control/i.test(n) ? 'L' : /right/i.test(n) || /[._]?r$/i.test(n) ? 'R' : '';
  for (const n of names) {
    const l = n.toLowerCase();
    for (const k of ['hips', 'spine', 'neck', 'head']) if (P[k].test(l)) m[k] ??= n;
    const s = sideOf(n); if (!s) continue;
    const b = l.replace(/left|right/, '').replace(/[._]?[lr]$/, '');
    for (const k of ['thigh', 'shin', 'foot', 'upperArm', 'foreArm', 'hand']) if (P[k].test(b)) m[k + s] ??= n;
  }
  const need = ['hips', 'spine', 'head', ...['thigh', 'shin', 'foot', 'upperArm', 'foreArm', 'hand'].flatMap((k) => [k + 'L', k + 'R'])], miss = need.filter((k) => !m[k]);
  m.neck ??= m.head; if (miss.length) throw new Error(`본을 찾지 못함: ${miss}. config.bones에 직접 적을 것. 전체 본: ${names}`);
  return m;
}

const names = Object.keys(COLORS), srgb = names.map((n) => { const v = parseInt(COLORS[n].slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; });
function pixels(tex) { const i = tex.image, c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, 256, 256); return x.getImageData(0, 0, 256, 256).data; }

/** 메시를 팔레트로 옮긴다. color: 단색. allow: 텍스처 색을 이 팔레트 색들 중 가장 가까운 것으로 치환(삼각형 단위). */
function repaint(mesh, { color, allow, recolor = {}, passes }, material) {
  let g = mesh.geometry; const src = mesh.material, uv0 = g.attributes.uv;
  if (allow && src.map && uv0) {
    g = g.index ? g.toNonIndexed() : g.clone(); const d = pixels(src.map), u = g.attributes.uv, n = u.count, out = new Float32Array(n * 2), ids = allow.map((a) => { const i = names.indexOf(a); if (i < 0) throw new Error('palette에 없는 색: ' + a); return i; });
    const tri = new Uint8Array(n / 3), flipY = src.map.flipY;
    for (let t = 0; t < n; t += 3) {
      const a = (u.getX(t) + u.getX(t + 1) + u.getX(t + 2)) / 3, b = (u.getY(t) + u.getY(t + 1) + u.getY(t + 2)) / 3, w = (v) => Math.min(255, Math.floor((v - Math.floor(v)) * 256));
      const o = (w(flipY ? 1 - b : b) * 256 + w(a)) * 4; let best = 1e9;
      for (const i of ids) { const s = srgb[i], e = 2 * (s[0] - d[o]) ** 2 + 4 * (s[1] - d[o + 1]) ** 2 + 3 * (s[2] - d[o + 2]) ** 2; if (e < best) { best = e; tri[t / 3] = i; } }
    }
    smooth(g, tri, passes); for (let k = 0; k < tri.length; k++) { const to = recolor[names[tri[k]]]; if (to) { tri[k] = names.indexOf(to); if (!names.includes(to)) throw new Error('palette에 없는 색: ' + to); } }
    for (let k = 0; k < n; k++) { const i = tri[Math.floor(k / 3)]; out[k * 2] = (i % 16 + .5) / 16; out[k * 2 + 1] = (Math.floor(i / 16) + .5) / 16; }
    g.setAttribute('uv', new THREE.BufferAttribute(out, 2));
  } else {
    const i = names.indexOf(color); if (i < 0) throw new Error(`재질 "${src.name}"의 색을 config에 적을 것`);
    g = g.clone(); const n = g.attributes.position.count, out = new Float32Array(n * 2); for (let k = 0; k < n; k++) { out[k * 2] = (i % 16 + .5) / 16; out[k * 2 + 1] = (Math.floor(i / 16) + .5) / 16; }
    g.setAttribute('uv', new THREE.BufferAttribute(out, 2));
  }
  mesh.geometry = g; mesh.material = material;
}
// 이웃 삼각형 다수결로 얼룩을 지운다. 안 하면 얼룩마다 외곽선이 생긴다
function smooth(g, tri, passes = 6) {
  const p = g.attributes.position, by = new Map(), T = tri.length, vs = [];
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`; if (!by.has(k)) by.set(k, []); by.get(k).push(Math.floor(i / 3)); vs.push(k); }
  for (let s = 0; s < passes; s++) { const old = tri.slice(); for (let t = 0; t < T; t++) { const c = {}; for (let j = 0; j < 3; j++) for (const q of by.get(vs[t * 3 + j])) c[old[q]] = (c[old[q]] || 0) + 1; let b = old[t]; for (const k in c) if (c[k] > (c[b] || 0)) b = +k; tri[t] = b; } }
}
// 지정한 본에 주로 붙은 삼각형만 남긴다. 옷 밖으로 몸이 뚫고 나오는 것을 막는다
function keepBones(mesh, re) {
  const g = mesh.geometry.index ? mesh.geometry : mesh.geometry.clone(), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, idx = g.index ? g.index.array : Array.from({ length: si.count }, (_, i) => i), out = [];
  const ok = (v) => { let b = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(v, j) > sw.getComponent(v, b)) b = j; return re.test(mesh.skeleton.bones[si.getComponent(v, b)].name); };
  for (let i = 0; i < idx.length; i += 3) if (ok(idx[i]) && ok(idx[i + 1]) && ok(idx[i + 2])) out.push(idx[i], idx[i + 1], idx[i + 2]);
  mesh.geometry = g.clone(); mesh.geometry.setIndex(out); return out.length / 3;
}
function curlFingers(model, amount) { // T/A 포즈(손바닥 아래)에서 손가락 끝이 아래로 가는 쪽으로 만다
  const v = (n) => n.getWorldPosition(new THREE.Vector3()), pq = new THREE.Quaternion();
  for (const s of ['l', 'r']) {
    const get = (f, i) => model.getObjectByName(`${f}_0${i}_${s}`) || model.getObjectByName(`mixamorig${s === 'l' ? 'Left' : 'Right'}Hand${f[0].toUpperCase() + f.slice(1)}${i}`);
    const a = get('index', 1), z = get('pinky', 1); if (!a || !z) continue;
    const axis = v(z).sub(v(a)).normalize(), dir = v(get('middle', 2) || a).sub(v(get('middle', 1) || a)); if (axis.clone().cross(dir).y > 0) axis.negate();
    for (const f of ['index', 'middle', 'ring', 'pinky']) for (let i = 1; i <= 3; i++) { const b = get(f, i); if (!b) continue; b.parent.getWorldQuaternion(pq); b.quaternion.premultiply(pq).premultiply(new THREE.Quaternion().setFromAxisAngle(axis, amount)).premultiply(pq.invert()); b.updateWorldMatrix(false, true); }
  }
}
function addHat(model, headBone, material) {
  const box = new THREE.Box3(), p = new THREE.Vector3(), h = headBone.getWorldPosition(new THREE.Vector3());
  model.traverse((o) => { if (!o.isSkinnedMesh) return; const g = o.geometry, ix = g.index, n = ix ? ix.count : g.attributes.position.count; for (let k = 0; k < n; k += 3) { o.getVertexPosition(ix ? ix.getX(k) : k, p); o.localToWorld(p); if (p.y > h.y + .08 && Math.hypot(p.x - h.x, p.z - h.z) < .3) box.expandByPoint(p); } });
  const c = box.getCenter(new THREE.Vector3()), r = Math.min(.13, (box.max.x - box.min.x) / 2 + .016), y = box.max.y - .07;
  const cyl = (a, b, hh, yy, col) => paint(new THREE.CylinderGeometry(a, b, hh, 28).translate(0, yy, 0), col);
  const hat = new THREE.Mesh(mergeGeometries([cyl(r * 1.85, r * 1.85, .016, 0, 'hat'), cyl(r * .92, r * 1.04, .11, .06, 'hat'), cyl(r * 1.055, r * 1.07, .03, .024, 'red')]), material);
  hat.name = 'Hat'; hat.castShadow = true; hat.position.set(c.x, y, c.z); hat.rotation.x = -.1; hat.updateMatrixWorld(true); headBone.attach(hat); return hat;
}

/** config: { height, bones?, hat?, curl?, ankle?, parts:[{url, keep?:"head", hide?:["메시이름"], colors?:{재질:색}, allow?:["색",...], recolor?:{찾은색:바꿀색}, smooth?:6}] }
 *  parts[0]의 뼈대를 기준으로 쓰고 나머지는 같은 이름의 본에 다시 묶는다. */
export async function assembleRider(cfg, material) {
  const L = new GLTFLoader(), gs = await Promise.all(cfg.parts.map((p) => L.loadAsync(p.url))), model = gs[0].scene, bones = new Map(), report = [];
  model.updateMatrixWorld(true); model.traverse((o) => { if (o.isBone) bones.set(o.name, o); });
  gs.forEach((g, i) => {
    const part = cfg.parts[i], meshes = []; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
    for (const m of meshes) {
      if (part.hide?.includes(m.name)) { m.removeFromParent(); continue; }
      if (!m.isSkinnedMesh) { console.warn(`[rider] 리깅 없는 소품 제외: ${m.name}`); m.removeFromParent(); continue; }
      if (part.keep === 'head' && !keepBones(m, /^(mixamorig)?(head|neck)/i)) { m.removeFromParent(); continue; }
      const color = part.colors?.[m.material.name]; repaint(m, { color, allow: color ? null : part.allow, recolor: part.recolor, passes: part.smooth }, material);
      if (i) { // 같은 이름의 본으로 재결합. boneInverses는 각 파일의 것을 유지해야 모양이 안 깨진다
        const bs = m.skeleton.bones.map((b) => { const t = bones.get(b.name); if (!t) throw new Error(`${part.url}: 기준 뼈대에 없는 본 ${b.name}`); return t; });
        const bm = m.bindMatrix.clone(); model.add(m); m.bind(new THREE.Skeleton(bs, m.skeleton.boneInverses), bm);
      }
      m.castShadow = true; m.frustumCulled = false; report.push(m.name);
    }
  });
  const root = new THREE.Group(); root.add(model); root.updateMatrixWorld(true);
  const map = cfg.bones || guessBones([...bones.keys()]), y = (k) => model.getObjectByName(map[k]).getWorldPosition(new THREE.Vector3()).y;
  root.scale.setScalar((cfg.height || 1.66) / (y('head') + (y('head') - y('hips')) * .28 - Math.min(y('footL'), 0))); root.updateMatrixWorld(true);
  curlFingers(root, cfg.curl ?? 1.0); const hat = cfg.hat !== false && addHat(model, model.getObjectByName(map.head), material);
  console.info('[rider]', report.join(', ')); return bindRig(root, map, { hat, ankle: cfg.ankle ?? .09, ball: cfg.ball ?? .11, handBack: cfg.handBack ?? .06, handUp: cfg.handUp ?? .035 });
}

/** 리깅 없는 소품(Kenney 등)을 팔레트 색의 지오메트리 하나로 만든다. 바닥 중심이 원점, 높이는 height(m).
 *  반환값은 그대로 InstancedMesh에 쓰거나 mergeGeometries로 합칠 수 있다. */
export async function loadProp(url, { height, allow, recolor, colors = {}, smooth: passes = 2 } = {}) {
  const g = (await new GLTFLoader().loadAsync(url)).scene, out = []; g.updateMatrixWorld(true);
  g.traverse((m) => {
    if (!m.isMesh) return; const color = colors[m.material.name]; repaint(m, { color, allow: color ? null : allow, recolor, passes }, m.material);
    let q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a);
    const plain = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'uv']) { const s = q.attributes[a], v = new Float32Array(s.count * s.itemSize); for (let i = 0; i < s.count; i++) for (let j = 0; j < s.itemSize; j++) v[i * s.itemSize + j] = s.getComponent(i, j); plain.setAttribute(a, new THREE.BufferAttribute(v, s.itemSize)); }
    out.push(plain.applyMatrix4(m.matrixWorld));
  });
  const geo = mergeGeometries(out); geo.computeBoundingBox(); const b = geo.boundingBox, s = height ? height / (b.max.y - b.min.y) : 1;
  return geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2).scale(s, s, s);
}
~~~~

### src/ribbon.js

<!-- FILE: src/ribbon.js -->
~~~~js
// 모자 리본/스카프용 안정적인 체인. 거리 제약 + dt 상한 + 텔레포트 리셋 + NaN 방어.
import * as THREE from 'three/webgpu';
export function createRibbon(mat, uvCell, { n = 7, len = .055, width = .045 } = {}) {
  const P = Array.from({ length: n }, () => new THREE.Vector3()), O = P.map((p) => p.clone());
  const pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
  for (let i = 0; i < n; i++) { uv.set([uvCell[0], uvCell[1], uvCell[0], uvCell[1]], i * 4); if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; // 정점은 월드 좌표: 반드시 scene에 직접 붙인다(머리의 자식 금지)
  let ready = false; const v = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
  const reset = (a, back) => P.forEach((p, i) => { p.copy(a).addScaledVector(back, i * len); O[i].copy(p); });
  function update(anchor, back, right, wind, dt) {
    dt = Math.min(dt, 1 / 30);
    if (!ready || P[0].distanceTo(anchor) > 1 || !P.every((p) => Number.isFinite(p.x + p.y + p.z))) { reset(anchor, back); ready = true; }
    for (let i = 1; i < n; i++) { v.subVectors(P[i], O[i]).multiplyScalar(.92); O[i].copy(P[i]); P[i].add(v).addScaledVector(wind, dt * dt); P[i].y -= 4 * dt * dt; }
    P[0].copy(anchor);
    for (let it = 0; it < 4; it++) for (let i = 1; i < n; i++) { v.subVectors(P[i], P[i - 1]); const d = v.length(); v.multiplyScalar(d > 1e-6 ? len / d : 0); P[i].copy(P[i - 1]).add(v); } // 앞에서 뒤로 고정: 절대 늘어나지 않음
    for (let i = 0; i < n; i++) {
      const w = width * .5 * (1 - i / n * .5); side.copy(right).multiplyScalar(w); up.set(0, 1, 0);
      pos.set([P[i].x + side.x, P[i].y + side.y, P[i].z + side.z, P[i].x - side.x, P[i].y - side.y, P[i].z - side.z], i * 6); nor.set([0, 1, 0, 0, 1, 0], i * 6);
    }
    g.attributes.position.needsUpdate = true;
  }
  const length = () => P.reduce((s, p, i) => i ? s + p.distanceTo(P[i - 1]) : 0, 0);
  return { mesh, update, length, max: len * (n - 1) };
}
~~~~

### src/world.js

<!-- FILE: src/world.js -->
~~~~js
// 디자인 기준을 보여 주는 작은 장면. 큰 색면, 뭉친 나뭇잎, 드문 풀, 듬성한 돌 디테일.
import * as THREE from 'three/webgpu';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './palette.js';
import { box, tube } from './bike.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rng = (s) => () => ((s = Math.imul(s ^ s >>> 15, 1 | s)), (s = s + Math.imul(s ^ s >>> 7, 61 | s) ^ s), ((s ^ s >>> 14) >>> 0) / 4294967296);

function blob(r, x, y, z, color, rand, bump = .16) {          // 잎을 한 장씩 만들지 않고 덩어리로
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, 3).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position, k = rand() * 9;
  for (let i = 0; i < p.count; i++) {
    const a = V().fromBufferAttribute(p, i), n = Math.sin(a.x * 4 + k) * Math.sin(a.y * 5 + k * 2) * Math.sin(a.z * 4 + k * 3);
    a.multiplyScalar(r * (1 + n * bump * 2)); p.setXYZ(i, a.x + x, a.y * .82 + y, a.z + z);
  }
  g.computeVertexNormals(); return paint(g, color);
}
function tree(rand, x, z, s) {
  const g = [tube(V(x, 0, z), V(x + .1 * s, 1.9 * s, z), .15 * s, 'trunk', .09 * s, 8), tube(V(x, 1.1 * s, z), V(x + .7 * s, 1.9 * s, z + .2 * s), .06 * s, 'trunk', .04 * s, 6)];
  const c = ['leafA', 'leafB', 'leafC'][Math.floor(rand() * 3)];
  for (const [dx, dy, dz, r] of [[0, 2.7, 0, 1.0], [.75, 2.25, .25, .68], [-.7, 2.3, -.2, .72], [.1, 2.2, -.65, .66], [-.1, 3.35, .1, .62]]) g.push(blob(r * s, x + dx * s, dy * s, z + dz * s, c, rand));
  return g;
}
function patch(rand, x, z, rx, rz, y, color, seg = 26) {      // 바닥 텍스처 대신 색면
  const sh = new THREE.Shape(), k = rand() * 9;
  for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, r = 1 + .13 * Math.sin(t * 3 + k) + .07 * Math.sin(t * 5 + k * 2); const X = Math.cos(t) * rx * r, Z = Math.sin(t) * rz * r; i ? sh.lineTo(X, Z) : sh.moveTo(X, Z); }
  return paint(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).translate(x, y, z), color);
}
function castle(cx, cz) {
  const g = [], tower = (x, z, r, h, roof) => {
    g.push(tube(V(x, 0, z), V(x, h, z), r * 1.06, 'stone', r, 20), tube(V(x, h, z), V(x, h + .5, z), r, 'stoneLight', r * 1.18, 20), tube(V(x, h + .5, z), V(x, h + 1.0, z), r * 1.18, 'stoneLight', r * 1.18, 20));
    if (roof) g.push(tube(V(x, h + 1, z), V(x, h + 1 + r * 2.1, z), r * 1.3, 'roof', .02, 20));
    else for (let i = 0; i < 10; i++) { const t = i / 10 * 6.283; g.push(box(.45, .5, .45, x + Math.cos(t) * r * 1.05, h + 1.25, z + Math.sin(t) * r * 1.05, 'stoneLight')); }
    for (let i = 0; i < 9; i++) { const t = 1.57 + Math.sin(i * 7.1) * 1.1; g.push(paint(new THREE.BoxGeometry(.62, .26, .07).translate(0, 0, r * 1.03).rotateY(1.57 - t).translate(x, 1 + (i * .83) % (h - 1.4), z), i % 3 ? 'stoneDark' : 'stoneLight')); } // 벽돌은 몇 장만 암시
    g.push(box(.3, .8, .1, x, h * .72, z + r * 1.03, 'dark'));
  };
  g.push(box(17, 5, 1.1, cx, 2.5, cz, 'stone'), box(17.2, .35, 1.4, cx, 5.1, cz, 'stoneLight'));
  for (let i = -8; i <= 8; i += 1.25) if (Math.abs(i) > .1) g.push(box(.65, .6, .5, cx + i, 5.55, cz + .4, 'stoneLight'));
  for (let i = 0; i < 16; i++) g.push(box(.7, .28, .06, cx + Math.sin(i * 12.9) * 7.5, .7 + (i * .77) % 3.8, cz + .57, i % 3 ? 'stoneDark' : 'stoneLight'));
  tower(cx - 3, cz + .4, 1.35, 6.4, true); tower(cx + 3, cz + .4, 1.35, 6.4, true); tower(cx - 9, cz, 1.7, 5.6, false); tower(cx + 9, cz, 1.7, 5.6, false);
  const arch = new THREE.Shape(); arch.moveTo(-1.1, 0); arch.lineTo(-1.1, 2); arch.absarc(0, 2, 1.1, Math.PI, 0, true); arch.lineTo(1.1, 0);
  g.push(paint(new THREE.ExtrudeGeometry(arch, { depth: .1, bevelEnabled: false }).translate(cx, 0, cz + .56), 'wood'));
  g.push(paint(new THREE.TorusGeometry(1.2, .16, 6, 20, Math.PI).translate(cx, 2, cz + .62), 'stoneLight'), box(9, 4, 5, cx, 7, cz - 5, 'stone'), paint(new THREE.ConeGeometry(6.6, 3, 4).rotateY(Math.PI / 4).scale(1, 1, .62).translate(cx, 10.4, cz - 5), 'roof'));
  return g;
}

export function createWorld(ink, soft) {
  const rand = rng(7), root = new THREE.Group(), add = (gs, m, cast, recv) => { const o = new THREE.Mesh(mergeGeometries(gs), m); o.castShadow = cast; o.receiveShadow = recv; root.add(o); return o; };
  const ground = [patch(rand, 0, 0, 34, 34, 0, 'grass', 60)];
  for (let i = 0; i < 16; i++) ground.push(patch(rand, (rand() - .5) * 46, (rand() - .5) * 46, 1.6 + rand() * 3, 1 + rand() * 2, .004 + i * .0006, rand() > .5 ? 'grassDark' : 'grassLight'));
  add(ground, soft, false, true);
  add([patch(rand, 0, 0, 37, 37, -.35, 'foam', 60), patch(rand, 0, 0, 160, 160, -.5, 'sea', 40)], soft, false, false);
  const path = new THREE.CatmullRomCurve3([V(0, 0, 22), V(.4, 0, 10), V(-.3, 0, 0), V(0, 0, -12.3)]), sh = [], L = path.getSpacedPoints(50);
  L.forEach((p, i) => sh.push([p.x - 1.35 - .12 * Math.sin(i * .42), p.z])); [...L].reverse().forEach((p, i) => sh.push([p.x + 1.35 + .12 * Math.sin(i * .37 + 1), p.z]));
  add([paint(new THREE.ShapeGeometry(new THREE.Shape(sh.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, .02, 0), 'path')], ink, false, true);
  const solid = castle(0, -13); [[-6, 3, 1.15], [6.5, -1, 1.3], [-9, -5, 1.4], [9, 6, 1.1], [-7.5, 11, 1.2], [12, -7, 1.5], [-14, 2, 1.5], [15, 2, 1.3], [-4.5, -7, .8]].forEach(([x, z, s]) => solid.push(...tree(rand, x, z, s)));
  for (let i = 0; i < 14; i++) { const s = rand() > .5 ? 1 : -1; solid.push(blob(.16 + rand() * .3, s * (2 + rand() * 9), .05, (rand() - .5) * 26, i % 2 ? 'stone' : 'stoneDark', rand, .1)); }
  add(solid, ink, true, true);
  const cl = []; for (let i = 0; i < 7; i++) { const a = -2.6 + i * .8, x = Math.sin(a) * 70, z = -Math.cos(a) * 70, y = 20 + rand() * 14; for (let k = 0; k < 4; k++) cl.push(blob(3 + rand() * 3, x + (k - 1.5) * 4.5, y + rand() * 1.5, z, 'cloud', rand)); }
  add(cl, soft, false, false);
  // 풀: 날개 7장짜리 다발을 InstancedMesh 1개로. 높이는 0.12~0.25m (무릎 아래)
  const tuft = []; for (let i = 0; i < 7; i++) { const t = i / 7 * 6.283, h = .13 + (i % 3) * .05; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.016, 0, 0, .016, 0, 0, Math.sin(t) * .02, h, .07]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); tuft.push(paint(g.rotateY(t).translate(Math.cos(t) * .05, 0, Math.sin(t) * .05), 'grassDark')); }
  const im = new THREE.InstancedMesh(mergeGeometries(tuft), soft, 1500), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = Array.from({ length: 60 }, () => [(rand() - .5) * 44, (rand() - .5) * 40]);
  for (let i = 0; i < im.count; i++) { const [a, b] = c[i % 60]; let x = a + (rand() + rand() - 1) * 2.4; const z = b + (rand() + rand() - 1) * 2.4; if (Math.abs(x) < 1.9) x += 3.2 * Math.sign(x || 1); const s = .7 + rand() * .7; im.setMatrixAt(i, m.compose(V(x, 0, z), q.setFromAxisAngle(V(0, 1, 0), rand() * 6.28), V(s, s, s))); }
  im.receiveShadow = true; root.add(im);
  return root;
}
~~~~

### src/main.js

<!-- FILE: src/main.js -->
~~~~js
import * as THREE from 'three/webgpu';
import { toonMaterial, createInkPipeline, setupLook } from './style.js';
import { createBike, stepBike, poseBike, bikeState } from './bike.js';
import { createPlaceholderRider, poseRider } from './rider.js';
import { assembleRider, loadProp } from './assemble.js';
import { createRibbon } from './ribbon.js';
import { createWorld } from './world.js';
import { COLORS } from './palette.js';

const Q = new URLSearchParams(location.search);
const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: Q.has('webgl') });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
await renderer.init();

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .1, 300);
const sun = setupLook(renderer, scene), ink = toonMaterial(), soft = toonMaterial({ ink: 0, side: THREE.DoubleSide });
const { pipe, params } = createInkPipeline(renderer, scene, camera);
scene.add(createWorld(ink, soft));
const bike = createBike(ink); scene.add(bike.root);

const rider = Q.get('rider')                             // ?rider=/rider.json
  ? await assembleRider(await fetch(Q.get('rider')).then((r) => r.json()), ink)
  : createPlaceholderRider(ink);
bike.lean.add(rider.root);
if (Q.get('props')) for (const p of await fetch(Q.get('props')).then((r) => r.json())) { // [{url,height,allow,recolor,at:[[x,z,회전],...]}]
  const im = new THREE.InstancedMesh(await loadProp(p.url, p), ink, p.at.length), d = new THREE.Object3D(); im.castShadow = im.receiveShadow = true;
  p.at.forEach(([x, z, r = 0], i) => { d.position.set(x, 0, z); d.rotation.y = r; d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); scene.add(im);
}
const names = Object.keys(COLORS), ribMat = toonMaterial({ side: THREE.DoubleSide });
const ribbon = createRibbon(ribMat, [(names.indexOf('red') % 16 + .5) / 16, (Math.floor(names.indexOf('red') / 16) + .5) / 16]); scene.add(ribbon.mesh);

const s = bikeState(), key = {}, input = { throttle: 0, brake: 0, steer: 0 };
s.z = 8; s.yaw = Math.PI; let time = 0, miss = 0;
addEventListener('keydown', (e) => key[e.code] = 1); addEventListener('keyup', (e) => key[e.code] = 0);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

const camPos = new THREE.Vector3(), camAt = new THREE.Vector3(), a = new THREE.Vector3(), bk = new THREE.Vector3(), rt = new THREE.Vector3(), wind = new THREE.Vector3(); let camYaw = s.yaw, first = true;
function step(dt) {
  time += dt; stepBike(s, input, dt); poseBike(bike, s); miss = poseRider(rider, bike, s, time);
  bk.set(-Math.sin(s.yaw), 0, -Math.cos(s.yaw)); rt.set(-bk.z, 0, bk.x);
  if (rider.hat) rider.hat.localToWorld(a.set(0, .025, -.12)); else if (Q.get('rider')) rider.B.head.getWorldPosition(a).addScaledVector(bk, .14); else rider.B.head.localToWorld(a.set(0, .24, -.14));
  wind.copy(bk).multiplyScalar(1.5 + s.v); wind.y = Math.sin(time * 7) * 2; ribbon.update(a, bk, rt, wind, dt);
}
function followCamera(dt) {
  camYaw += (s.yaw - camYaw) * (first ? 1 : 1 - Math.exp(-3.2 * dt));
  const dist = 3.9 + s.v * .13, f = [Math.sin(camYaw), Math.cos(camYaw)];
  camPos.set(s.x - f[0] * dist - f[1] * .45, 1.95, s.z - f[1] * dist + f[0] * .45); camAt.set(s.x + f[0] * 1.5, 1.05, s.z + f[1] * 1.5);
  camera.position.lerp(camPos, first ? 1 : 1 - Math.exp(-7 * dt)); camera.lookAt(camAt); camera.fov = 42 + s.v * .8; camera.updateProjectionMatrix(); first = false;
}
async function render() { sun.target.position.set(s.x, 0, s.z); sun.position.set(s.x - 14, 22, s.z + 12); pipe.render(); }

// ---- 자동 검증용 훅: 고정 카메라, 고정 시간, 고정 입력 ----
const SHOTS = {                                         // 자전거 기준 상대 카메라 [오른쪽, 위, 앞], fov, 바라보는 높이
  hero: [[-2.3, 1.35, 2.7], 34, .85], side: [[-3.6, 1.0, 0], 32, .85], face: [[-.55, 1.6, 1.55], 26, 1.42], pedal: [[-1.5, .55, .35], 30, .42], back: null,
};
window.__shot = async (name, { v = 5, crank = null, steer = 0 } = {}) => {
  renderer.setAnimationLoop(null); Object.assign(s, bikeState(), { z: 8, yaw: Math.PI, v }); time = 0; camYaw = s.yaw; first = true;
  input.steer = steer; input.throttle = v > 0 ? .55 : 0; for (let i = 0; i < 60; i++) { step(1 / 60); s.v = v; followCamera(1 / 60); }
  if (crank !== null) { s.crank = crank; poseBike(bike, s); miss = poseRider(rider, bike, s, time); }
  const c = SHOTS[name];
  if (c) { const [r, u, f] = c[0], fx = Math.sin(s.yaw), fz = Math.cos(s.yaw); camera.position.set(s.x - fz * r + fx * f, u, s.z + fx * r + fz * f); camera.fov = c[1]; camera.updateProjectionMatrix(); camera.lookAt(s.x, c[2], s.z); }
  await render(); await render();
  const w = (o) => o.getWorldPosition(new THREE.Vector3());
  return { ikMiss: miss, ribbon: ribbon.length() / ribbon.max, lean: Math.asin(new THREE.Vector3(0, 1, 0).transformDirection(bike.lean.matrixWorld).dot(new THREE.Vector3(Math.cos(s.yaw), 0, -Math.sin(s.yaw)))), // 화면에 실제 적용된 기울기. 왼쪽 +
    crank: s.crank, wheel: s.wheel,
    footPedal: ['L', 'R'].map((S) => w(rider.B['foot' + S]).distanceTo(w(bike['pedal' + S]))), handGrip: ['L', 'R'].map((S) => w(rider.B['hand' + S]).distanceTo(w(bike['grip' + S]))),
    drawCalls: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles, backend: renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2' };
};
window.__ink = params;
let last = performance.now();
if (!Q.has('test')) renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, .05); last = now;
  input.throttle = key.KeyW ? 1 : 0; input.brake = key.KeyS ? 1 : 0; input.steer = (key.KeyA ? 1 : 0) - (key.KeyD ? 1 : 0);
  step(dt); followCamera(dt); render();
});
window.__ready = true;
~~~~

### tools/serve.mjs

<!-- FILE: tools/serve.mjs -->
~~~~js
import { pathToFileURL } from 'node:url';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.cwd(), T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png' };
export const serve = (port = 5173) => new Promise((ok) => { const s = http.createServer((q, r) => {
  let p = path.normalize(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (!p.startsWith(root)) return r.writeHead(403).end();
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html'); if (!fs.existsSync(p)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(port, '127.0.0.1', () => ok(s)); });
if (import.meta.url === pathToFileURL(process.argv[1]).href) { await serve(+process.env.PORT || 5173); console.log('http://127.0.0.1:' + (process.env.PORT || 5173)); }
~~~~

### tools/capture.mjs

<!-- FILE: tools/capture.mjs -->
~~~~js
// node tools/capture.mjs [outDir] ["추가 쿼리"]  →  고정 샷 6장 + 페달 8위상 시트 + stats.json
import { chromium } from 'playwright'; import fs from 'node:fs'; import sharp from 'sharp'; import { serve } from './serve.mjs';
const out = process.argv[2] || 'captures/latest', extra = process.argv[3] || ''; fs.mkdirSync(out, { recursive: true });
const srv = await serve(5199), W = 1024, H = 768;
const br = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: process.env.SOFT_GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: W, height: H } }), errs = [];
pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const base = process.env.GAME_URL || 'http://127.0.0.1:5199/index.html'; await pg.goto(`${base}${base.includes('?') ? '&' : '?'}test=1&${extra}`); await pg.waitForFunction('window.__ready', null, { timeout: 120000 }).catch(() => errs.push('window.__ready가 120초 안에 true가 되지 않음'));
if (errs.length) { console.error(errs.join('\n')); if (!(await pg.evaluate('!!window.__ready'))) process.exit(1); process.exitCode = 1; }
const stats = {}, shot = async (id, name, o) => { stats[id] = await pg.evaluate(([n, p]) => window.__shot(n, p), [name, o]); await pg.screenshot({ path: `${out}/${id}.png` }); };
await shot('hero', 'hero', { crank: 1.1 }); await shot('side', 'side', { crank: 1.6 }); await shot('face', 'face', {}); await shot('back', 'back', {}); await shot('turn', 'back', { v: 7, steer: .8 });
await shot('idle', 'hero', { v: 0 });
const tiles = [];
for (let i = 0; i < 8; i++) { await shot('p' + i, 'pedal', { crank: i * Math.PI / 4 }); const svg = Buffer.from(`<svg width="512" height="384"><rect width="54" height="44" fill="#fff"/><text x="14" y="34" font-size="32" font-family="sans-serif">${i}</text></svg>`);
  tiles.push({ input: await sharp(await sharp(`${out}/p${i}.png`).resize(512, 384).toBuffer()).composite([{ input: svg, left: 0, top: 0 }]).toBuffer(), left: (i % 4) * 512, top: (i >> 2) * 384 }); fs.rmSync(`${out}/p${i}.png`); }
await sharp({ create: { width: 2048, height: 768, channels: 3, background: '#fff' } }).composite(tiles).png().toFile(`${out}/pedal_sheet.png`);
fs.writeFileSync(`${out}/stats.json`, JSON.stringify(stats, null, 1));
// 숫자로 판정 가능한 것은 VLM에게 묻지 않는다
const S = Object.values(stats), chk = { 'IK 도달(<1cm)': Math.max(...S.map((x) => x.ikMiss)) < .01, '리본 길이(≤1.01)': Math.max(...S.map((x) => x.ribbon)) <= 1.01, '발-페달 거리(<0.16m)': Math.max(...S.filter((x) => x !== stats.idle).flatMap((x) => x.footPedal)) < .16, '손-그립 거리(<0.09m)': Math.max(...S.flatMap((x) => x.handGrip)) < .09, '왼쪽 선회 기울기(>0.2rad)': stats.turn.lean > .2, 'draw call(≤150)': Math.max(...S.map((x) => x.drawCalls)) <= 150 };
for (const [k, v] of Object.entries(chk)) { console.log(v ? 'PASS' : 'FAIL', k); if (!v) process.exitCode = 1; }
console.log('backend', stats.hero.backend, 'draws', stats.back.drawCalls, 'tris', stats.back.triangles, 'ikMiss', Math.max(...S.map((x) => x.ikMiss)).toFixed(4));
await br.close(); srv.close();
~~~~

### tools/metrics.mjs

<!-- FILE: tools/metrics.mjs -->
~~~~js
// node tools/metrics.mjs a.png b.png ...  → 스타일 수치. 첫 이미지를 기준으로 삼지 않고 절대 목표 범위로 판정한다.
import sharp from 'sharp'; import { pathToFileURL } from 'node:url';
export async function metrics(f) {
  const { data: d, info: { width: w, height: h } } = await sharp(f).removeAlpha().resize(960, 960, { fit: 'inside' }).raw().toBuffer({ resolveWithObject: true });
  const n = w * h, L = new Float32Array(n), S = new Float32Array(n), bins = new Map(); let sat = 0, dark = 0, det = 0;
  for (let i = 0; i < n; i++) { const r = d[i * 3], g = d[i * 3 + 1], b = d[i * 3 + 2], M = Math.max(r, g, b), m = Math.min(r, g, b); S[i] = M ? (M - m) / M : 0; sat += S[i]; L[i] = (.299 * r + .587 * g + .114 * b) / 255; if (L[i] < .15) dark++; const k = (r >> 5) << 6 | (g >> 5) << 3 | b >> 5; bins.set(k, (bins.get(k) || 0) + 1); }
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; det += Math.abs(L[i] - L[i + 1]) + Math.abs(L[i] - L[i + w]); }
  let acc = 0, b90 = 0; for (const c of [...bins.values()].sort((a, b) => b - a)) { if (acc >= n * .9) break; acc += c; b90++; }
  S.sort(); return { satMean: sat / n, satP90: S[Math.floor(n * .9)], dark: dark / n, detail: det / n, colors90: b90 };
}
export const TARGET = { satMean: [.15, .42], satP90: [0, .62], dark: [0, .03], detail: [0, .038], colors90: [0, 32] };
if (import.meta.url === pathToFileURL(process.argv[1]).href) for (const f of process.argv.slice(2)) {
  const m = await metrics(f); console.log(f); for (const [k, v] of Object.entries(m)) { const [a, b] = TARGET[k], ok = v >= a && v <= b; if (!ok) process.exitCode = 1; console.log(' ', ok ? 'PASS' : 'FAIL', k.padEnd(9), v.toFixed(3), `목표 ${a}~${b}`); }
}
~~~~

### tools/vlm_judge.mjs

<!-- FILE: tools/vlm_judge.mjs -->
~~~~js
// 로컬 VLM 판정기 (llama-server / vLLM 등 OpenAI 호환 API)
//   node tools/vlm_judge.mjs check captures/latest
//   node tools/vlm_judge.mjs pair  captures/before/back.png captures/latest/back.png [refs/ref01.png]
//   node tools/vlm_judge.mjs calib calib.json     [{ "img":"bad1.png","set":"back","truth":{"spike":"yes","grid":"yes"} }]
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp';
const URL_ = (process.env.VLM_URL || 'http://127.0.0.1:8080/v1') + '/chat/completions', MODEL = process.env.VLM_MODEL || 'qwen4-35b-a3b', VOTES = +(process.env.VOTES || 3);
const QS = JSON.parse(fs.readFileSync(new URL('./questions.json', import.meta.url)));
const img = async (f, w = 1280) => ({ type: 'image_url', image_url: { url: 'data:image/png;base64,' + (await sharp(f).resize(w, w, { fit: 'inside', withoutEnlargement: true }).png().toBuffer()).toString('base64') } });
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
async function ask(content, schema) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(URL_, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: MODEL, temperature: .7, top_p: .8, top_k: 20, max_tokens: 1500, chat_template_kwargs: { enable_thinking: false }, response_format: { type: 'json_schema', json_schema: { name: 'verdict', strict: true, schema } }, messages: [{ role: 'user', content }] }) });
    if (!r.ok) throw new Error(`VLM ${r.status}: ${(await r.text()).slice(0, 300)}`);
    try { return JSON.parse((await r.json()).choices[0].message.content); } catch { /* 형식 오류면 재시도 */ }
  }
  throw new Error('VLM이 JSON을 3회 연속 잘못 반환');
}
const obj = (p) => ({ type: 'object', properties: p, required: Object.keys(p), additionalProperties: false }), str = { type: 'string' };
export async function check(file, set) {
  const qs = QS[set], tally = Object.fromEntries(qs.map(([id]) => [id, { yes: 0, no: 0, unclear: 0, ev: [] }])), im = await img(file);
  for (let v = 0; v < VOTES; v++) {
    const list = shuffle(qs);                               // 순서 편향 제거. 기대 정답은 절대 프롬프트에 넣지 않는다
    const out = await ask([im, { type: 'text', text: `게임 스크린샷이다. 보이는 것만 근거로 답하라. 추측하지 말고, 확인할 수 없으면 unclear.\n각 질문마다 먼저 evidence에 화면의 어느 위치에 무엇이 보이는지 한 문장으로 쓰고, 그다음 answer를 정하라.\n${list.map(([id, q]) => `- ${id}: ${q}`).join('\n')}` }],
      obj(Object.fromEntries(list.map(([id]) => [id, obj({ evidence: str, answer: { type: 'string', enum: ['yes', 'no', 'unclear'] } })]))));
    for (const [id, a] of Object.entries(out)) if (tally[id]) { tally[id][a.answer]++; tally[id].ev.push(a.evidence); }
  }
  return qs.map(([id, q, expect]) => { const t = tally[id], top = ['yes', 'no', 'unclear'].sort((a, b) => t[b] - t[a])[0], sure = t[top] / VOTES; return { id, q, expect, answer: top, sure, status: top === 'unclear' || sure < .66 ? 'REVIEW' : top === expect ? 'PASS' : 'FAIL', evidence: t.ev[0] }; });
}
async function pair(a, b, ref) {
  const S = { a: 0, b: 0, tie: 0 }, why = [];
  for (const flip of [false, true, false, true]) {          // 자리 바꿔 비교: 앞 이미지 선호 편향 상쇄
    const [x, y] = flip ? [b, a] : [a, b], c = [];
    if (ref) c.push({ type: 'text', text: '기준 스타일(REF):' }, await img(ref, 896));
    c.push({ type: 'text', text: '이미지 X:' }, await img(x, 896), { type: 'text', text: '이미지 Y:' }, await img(y, 896), { type: 'text', text: `${ref ? 'REF의 화풍(선, 색면, 채도, 형태의 단순함)에 더 가까운 쪽은? 장소나 구도가 다른 것은 무시하라.' : '깔끔한 손그림풍 3D 게임으로서 완성도가 더 높은 쪽은?'} 차이를 먼저 나열한 뒤 winner를 정하라. 차이가 없으면 tie.` });
    const o = await ask(c, obj({ differences: { type: 'array', items: str, maxItems: 5 }, winner: { type: 'string', enum: ['X', 'Y', 'tie'] } }));
    S[o.winner === 'tie' ? 'tie' : (o.winner === 'X') !== flip ? 'a' : 'b']++; why.push(o.differences);
  }
  const verdict = S.b >= 3 ? 'IMPROVED' : S.a >= 3 ? 'REGRESSED' : 'INCONCLUSIVE'; console.log(JSON.stringify({ verdict, votes: S, differences: why[0] }, null, 1)); if (verdict === 'REGRESSED') process.exitCode = 1;
}
const [cmd, p1, p2, p3] = process.argv.slice(2);
if (cmd === 'check') {
  const rep = {}; for (const set of Object.keys(QS)) { const f = path.join(p1, set + '.png'); if (!fs.existsSync(f)) { console.log('MISSING', f); process.exitCode = 1; continue; } rep[set] = await check(f, set); for (const r of rep[set]) { console.log(r.status.padEnd(6), `${set}/${r.id}`.padEnd(22), `${r.answer} (${Math.round(r.sure * 100)}%)`, r.status === 'PASS' ? '' : '← ' + r.evidence); if (r.status === 'FAIL') process.exitCode = 1; } }
  fs.writeFileSync(path.join(p1, 'vlm.json'), JSON.stringify(rep, null, 1));
} else if (cmd === 'pair') await pair(p1, p2, p3);
else if (cmd === 'calib') {
  const dir = path.dirname(p1), hit = {}; for (const c of JSON.parse(fs.readFileSync(p1))) for (const r of await check(path.join(dir, c.img), c.set)) if (c.truth[r.id]) { const h = hit[r.id] ??= [0, 0]; h[1]++; if (r.answer === c.truth[r.id]) h[0]++; }
  for (const [id, [k, n]] of Object.entries(hit)) console.log(k / n >= .8 ? 'TRUST ' : 'DROP  ', id.padEnd(10), `${k}/${n}`);
} else console.log('check <dir> | pair <before> <after> [ref] | calib <calib.json>');
~~~~

### tools/questions.json

<!-- FILE: tools/questions.json -->
~~~~json
{
  "hero": [
    ["face", "사람 얼굴에 눈 두 개가 보이는가?", "yes"],
    ["limbs", "팔이나 다리가 몸통에서 떨어져 떠 있는 곳이 있는가?", "no"],
    ["hands", "두 손이 모두 핸들바에 닿아 있는가?", "yes"],
    ["spike", "화면을 가로지르는 비정상적으로 길고 뾰족한 삼각형이나 선이 있는가?", "no"],
    ["outline", "인물과 자전거의 외곽을 따라 어두운 윤곽선이 보이는가?", "yes"],
    ["flat", "옷과 바닥이 사진 같은 질감이나 얼룩 없이 단순한 색면으로 칠해져 있는가?", "yes"]
  ],
  "back": [
    ["spike", "화면을 가로지르는 비정상적으로 길고 뾰족한 삼각형이나 선이 있는가?", "no"],
    ["grid", "건물 벽 전체를 덮는 촘촘한 격자무늬 선이 있는가?", "no"],
    ["grass", "풀이 자전거 바퀴 높이보다 높게 자라 있는가?", "no"],
    ["noise", "바닥에 흐릿하고 얼룩진 노이즈 무늬가 있는가?", "no"],
    ["read", "길과 풀밭의 경계가 한눈에 구분되는가?", "yes"],
    ["neon", "형광색에 가까운 연두색이 화면의 큰 부분을 차지하는가?", "no"]
  ],
  "pedal_sheet": [
    ["order", "0번부터 7번까지 발의 위치가 원을 그리며 차례로 바뀌는가?", "yes"],
    ["contact", "신발이 페달에서 떨어져 있는 칸이 하나라도 있는가?", "no"],
    ["knee", "무릎이 뒤로 꺾인 칸이 하나라도 있는가?", "no"]
  ],
  "turn": [
    ["lean", "자전거와 사람이 함께 한쪽으로 기울어져 있는가?", "yes"],
    ["float", "바퀴가 땅에서 떠 있거나 땅속에 묻혀 있는가?", "no"]
  ]
}
~~~~

### tools/calib.json

<!-- FILE: tools/calib.json -->
~~~~json
[
 {"img":"../captures/ref/back.png","set":"back","truth":{"spike":"no","grid":"no","grass":"no","noise":"no","read":"yes","neon":"no"}},
 {"img":"../captures/ref/hero.png","set":"hero","truth":{"face":"yes","limbs":"no","hands":"yes","spike":"no","outline":"yes","flat":"yes"}},
 {"img":"../captures/ref/pedal_sheet.png","set":"pedal_sheet","truth":{"order":"yes","contact":"no","knee":"no"}},
 {"img":"../captures/ref/turn.png","set":"turn","truth":{"lean":"yes","float":"no"}},
 {"img":"../captures/before/back.png","set":"back","truth":{"spike":"yes","grid":"yes","noise":"yes"}},
 {"img":"../captures/before/hero.png","set":"hero","truth":{"spike":"yes","face":"no","outline":"no"}}
]
~~~~

### tools/inspect_glb.mjs

<!-- FILE: tools/inspect_glb.mjs -->
~~~~js
// node tools/inspect_glb.mjs a.glb  → 받은 에셋 합격 여부. 렌더링 전에 반드시 실행
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import fs from 'node:fs';
for (const f of process.argv.slice(2)) {
  let doc; try { doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(f); } catch (e) { console.log(f, '읽기 실패(압축이면 gltf-transform copy로 풀 것):', e.message); process.exitCode = 1; continue; }
  const r = doc.getRoot(); let tri = 0, skinned = 0;
  for (const m of r.listMeshes()) for (const p of m.listPrimitives()) { tri += (p.getIndices() || p.getAttribute('POSITION')).getCount() / 3; if (p.getAttribute('JOINTS_0')) skinned++; }
  console.log(JSON.stringify({ file: f, MB: +(fs.statSync(f).size / 1e6).toFixed(2), triangles: Math.round(tri), meshes: r.listMeshes().length, materials: r.listMaterials().map((m) => m.getName()), textures: r.listTextures().map((t) => (t.getSize() || []).join('x')), skinnedPrimitives: skinned, joints: r.listSkins()[0]?.listJoints().map((j) => j.getName()) || [], animations: r.listAnimations().map((a) => a.getName()) }, null, 1));
  console.log(skinned ? '→ 리깅됨: joints 이름으로 map.json을 만든다' : '→ 리깅 없음: Mixamo 자동 리깅 또는 Blender 리깅 필요');
}
~~~~

### tools/test_ik.mjs

<!-- FILE: tools/test_ik.mjs -->
~~~~js
import { Object3D, Vector3 } from 'three'; import { solveTwoBone } from '../src/ik.js'; import assert from 'node:assert';
let worst = 0; for (let k = 0; k < 2000; k++) {
  const R = () => Math.random() * 2 - 1, base = new Object3D(), a = new Object3D(), b = new Object3D(), c = new Object3D(); base.rotation.set(R() * 3, R() * 3, R() * 3); base.scale.setScalar(.01 + Math.random());
  base.add(a); a.add(b); b.add(c); b.position.set(R(), R(), R()).normalize(); c.position.set(R(), R(), R()).normalize().multiplyScalar(.9); a.rotation.set(R(), R(), R()); base.updateMatrixWorld(true);
  const s = base.scale.x, t = new Vector3(R(), R(), R()).normalize().multiplyScalar(s * (.3 + Math.random() * 1.5)).add(a.getWorldPosition(new Vector3()));
  solveTwoBone(a, b, c, t, new Vector3(R(), R(), R())); worst = Math.max(worst, c.getWorldPosition(new Vector3()).distanceTo(t) / s); }
assert(worst < 1e-3, 'IK 오차 ' + worst); console.log('PASS IK 2000회, 최대 상대오차', worst.toExponential(2));
~~~~

