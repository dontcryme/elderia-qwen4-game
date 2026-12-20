# 판타지 섬 자전거 게임 — WebGPU + Three.js 사실적 렌더링 제작 가이드

> 이 문서는 코딩 에이전트용 작업 지침이다. 위에서부터 순서대로 읽고, **각 단계의 체크리스트를 통과한 뒤 다음 단계로 넘어갈 것.**
> 웹 검색이 가능하므로, 이 문서의 API 이름이 실제 버전과 다르면 **반드시 아래 "참고 사이트"에서 최신 예제를 확인한 뒤** 코드를 작성한다. 기억에 의존해 API를 추측하지 말 것.

---

## 0. 프로젝트 목표

- **장르/분위기**: 중세 유럽풍 하이판타지 섬(고전 판타지 소설·애니메이션의 분위기). 돌로 지은 성, 숲, 초원, 해안 절벽, 바다.
  - 특정 작품의 캐릭터·로고·고유 디자인은 복제하지 않는다. *분위기만* 참고한 오리지널 세계로 만든다.
- **플레이**: 3인칭 시점에서 캐릭터가 자전거를 타고 섬을 돌아다닌다.
- **생명감**: 하늘에는 오리 떼가 날고, 익룡(날아다니는 공룡)이 높이 선회한다. 동화처럼 이상적인 세계.
- **비주얼 목표**: "최대한 사실적" = PBR 재질 + 하늘 기반 환경광(IBL) + 그림자 + 대기 안개 + 톤매핑 + 포스트프로세싱.
- **기술 스택**: Three.js `WebGPURenderer` + **TSL(Three.js Shading Language)**. WebGPU가 없는 환경에서는 자동으로 WebGL2로 폴백되어야 한다.

### ⚠️ 챌린지 제약: 온라인에서 동작하는 단일 HTML 파일
- 결과물은 **`index.html` 파일 하나**다. 별도의 .js/.css/.glb/.hdr/이미지 파일을 만들지 않는다.
- 정적 호스팅(GitHub Pages, CodePen, Netlify 등)에 이 파일 하나만 올려서 동작해야 한다. 빌드 도구(Vite, npm)는 쓰지 않는다.
- 외부에서 불러오는 것은 **CDN의 three.js 라이브러리(importmap)만** 기본으로 허용한다고 가정한다.
- 따라서 **지형, 텍스처, 하늘, 나무, 성, 캐릭터, 자전거, 오리, 익룡은 전부 코드로 절차적 생성**하는 것이 기본 방침이다. 외부 에셋은 7절 이후의 "선택: 외부 에셋" 항목에 따라, CORS가 허용된 CDN에서만 쓰고 **로드에 실패하면 반드시 절차적 버전으로 폴백**한다.
- 이 제약 때문에 "절차적 모델의 품질"이 이 프로젝트의 승부처다. 8~10절의 품질 규칙을 반드시 지킬 것.

---

## 1. 왜 WebGPU + TSL인가 (설계 원칙)

1. **WebGPURenderer가 Three.js의 차세대 렌더러다.** 새 기능(노드 머티리얼, 컴퓨트 셰이더, 새 포스트프로세싱 파이프라인)은 이쪽에만 추가되고 있다.
2. **TSL로 쓴 셰이더는 하나의 코드로 두 백엔드에서 돈다.** WebGPU에서는 WGSL로, WebGL2 폴백에서는 GLSL로 자동 변환된다.
   → 개발 환경(WSL, 헤드리스)에서는 WebGL2로, 사용자 브라우저에서는 WebGPU로 **같은 코드**가 동작한다. GLSL/WGSL 문자열을 직접 쓰면 이 장점이 사라진다.
3. **잔디·물·바람·지형 블렌딩처럼 "사실감"을 만드는 효과는 전부 커스텀 셰이더가 필요하다.** WebGPURenderer에서는 `ShaderMaterial`과 `onBeforeCompile`을 쓸 수 없으므로(아래 금지 사항 참고) **TSL 노드 머티리얼이 유일하게 올바른 방법이다.**
4. **컴퓨트 셰이더**(TSL `Fn().compute()`)로 수십만 개의 잔디, 새 떼(boids) 위치를 GPU에서 계산할 수 있다. WebGL 시절에는 불가능하거나 꼼수가 필요했다.

### 절대 금지 / 흔한 실수

| 하지 말 것 | 대신 할 것 |
|---|---|
| `import * as THREE from 'three'`와 `'three/webgpu'`를 섞어 import | **항상 `'three/webgpu'` 하나만** 쓴다. 섞으면 클래스 인스턴스가 두 벌이 되어 조용히 깨진다. |
| `ShaderMaterial`, `RawShaderMaterial`, `material.onBeforeCompile` | `MeshStandardNodeMaterial`, `MeshPhysicalNodeMaterial` + `colorNode`/`positionNode`/`normalNode` 등 TSL 노드 |
| WebGL용 `EffectComposer` (`three/addons/postprocessing/...`) | `THREE.RenderPipeline` + `three/addons/tsl/display/*Node.js` (r183 이전 버전이면 `PostProcessing`) |
| `requestAnimationFrame` + `renderer.render()` 직접 호출 | `renderer.setAnimationLoop(loop)` |
| `await renderer.init()` 없이 바로 사용 | 초기화 후 시작 (또는 setAnimationLoop 사용) |
| 세그먼트 수 적은 구·실린더 (`SphereGeometry(r, 8, 6)`) | 충분한 세그먼트 + 부드러운 노멀. 각진 "육각형" 느낌의 주원인이다. |
| `flatShading: true` (의도하지 않았는데) | 기본값(false) 유지, `geometry.computeVertexNormals()` |
| 성·캐릭터를 맨 박스/실린더를 쌓아서 생성 | `LatheGeometry`(회전체), `ExtrudeGeometry`(베벨 포함), `TubeGeometry`(곡선 관), `CapsuleGeometry`로 부드러운 형태를 만들고, 디테일은 TSL 절차적 텍스처와 노멀로 낸다 (8~10절) |
| 별도 파일(.js, .glb, .png)을 만들어 참조 | 모든 코드를 `index.html` 안의 `<script type="module">` 하나에 넣는다 |
| npm 패키지를 `esm.sh` 등으로 import (예: EZ-Tree) | 패키지가 자기 three를 따로 불러와 **three 인스턴스가 두 개가 된다**. addons(같은 importmap)만 쓰거나 알고리즘을 직접 구현한다 |
| 기억으로 TSL 함수 이름 추측 | 공식 예제 소스(`webgpu_*.html`)를 검색해 확인 |

---

## 2. 프로젝트 구조와 세팅

### 2.1 버전 고정
- 작업 시작 시 **npm에서 `three` 최신 버전을 웹 검색으로 확인**하고 그 버전으로 고정한다. (`https://www.npmjs.com/package/three`)
- 모든 CDN URL에 같은 버전 번호를 쓴다. `three@latest`는 쓰지 않는다.

### 2.2 단일 HTML + importmap (이 프로젝트의 유일한 방식)
```html
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@<VERSION>/build/three.webgpu.js",
    "three/webgpu": "https://cdn.jsdelivr.net/npm/three@<VERSION>/build/three.webgpu.js",
    "three/tsl": "https://cdn.jsdelivr.net/npm/three@<VERSION>/build/three.tsl.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@<VERSION>/examples/jsm/"
  }
}
</script>
```
- `"three"`도 `three.webgpu.js`로 매핑해 두면, addons 내부에서 `'three'`를 import해도 같은 인스턴스가 쓰인다.

### 2.3 단일 파일 내부 구조
파일이 수천 줄이 되므로 **구역 주석으로 엄격히 나눈다.** 에이전트는 수정할 때 해당 구역만 고친다.
```html
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Island Ride</title>
  <style> /* 전체화면 캔버스, HUD, 로딩 화면, 에러 오버레이 */ </style>
  <script type="importmap"> ... </script>
</head>
<body>
  <div id="loading">...</div>   <!-- 생성 진행률 표시 -->
  <div id="hud"></div>          <!-- 백엔드 / FPS / draw calls / 조작법 -->
  <div id="error"></div>        <!-- 에러를 화면에 표시 (콘솔을 못 보는 사용자용) -->
  <script type="module">
  // ===== 0. CONFIG (시드, 섬 크기, 품질 프리셋 LOW/MID/HIGH) =====
  // ===== 1. UTILS (시드 랜덤, 노이즈, getHeight) =====
  // ===== 2. RENDERER & HUD =====
  // ===== 3. SKY / SUN / FOG / ENV =====
  // ===== 4. TERRAIN & WATER =====
  // ===== 5. GRASS =====
  // ===== 6. TREES & ROCKS =====
  // ===== 7. CASTLE & VILLAGE =====
  // ===== 8. RIDER (character + bicycle + controls + camera) =====
  // ===== 9. FLOCKS (ducks, pterosaurs) =====
  // ===== 10. POST PROCESSING =====
  // ===== 11. MAIN LOOP =====
  </script>
</body>
</html>
```
- **시드 기반 랜덤**(예: mulberry32)을 쓴다. `Math.random()`을 쓰면 새로고침할 때마다 섬이 바뀌어 디버깅이 불가능하다.
- 생성이 오래 걸리는 단계(지형, 잔디, 나무) 사이마다 `await new Promise(r => setTimeout(r))`로 양보하고 로딩 진행률을 갱신한다. 그렇지 않으면 브라우저가 멈춘 것처럼 보인다.
- `window.onerror`와 `unhandledrejection`을 `#error`에 표시한다.
- **품질 프리셋**: 잔디 수, 그림자 해상도, 포스트프로세싱 on/off를 하나의 CONFIG로 조절한다. 저사양/WebGL2 폴백에서는 자동으로 LOW.

### 2.4 로컬 테스트와 배포
- 로컬: `python3 -m http.server 8000` → Windows 브라우저(Chrome/Edge)에서 `http://localhost:8000` 접속. WebGPU는 보안 컨텍스트(HTTPS 또는 localhost)가 필요하다. `file://`로 직접 열면 importmap/모듈 로딩이 막힐 수 있다.
- 온라인: GitHub Pages/Netlify 같은 **HTTPS** 호스팅에 `index.html` 하나만 올린다.
- 파일 크기 목표: 순수 코드만으로 **300KB 이하**. base64로 에셋을 박아 넣으면 크기가 급격히 커지므로 하지 않는다.

---

## 3. 렌더러 초기화 (사실감의 기초)

```js
import * as THREE from 'three/webgpu';

const renderer = new THREE.WebGPURenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // 성능 상한
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;  // 또는 AgXToneMapping — 둘 다 비교해 볼 것
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
await renderer.init();

// 반드시 화면에 표시: 지금 어떤 백엔드로 도는지
const isWebGPU = renderer.backend.isWebGPUBackend === true;
hud.text = isWebGPU ? 'Backend: WebGPU' : 'Backend: WebGL2 (fallback)';
```

**왜**: 사실적인 화면의 70%는 *조명 + 톤매핑 + 색공간*에서 나온다. 톤매핑 없이 HDR 조명을 쓰면 하늘이 하얗게 날아가고 그림자가 탁해진다.

---

## 4. 하늘, 태양, 환경광, 안개

1. **하늘**: `three/addons/objects/SkyMesh.js`(WebGPU용 물리 기반 하늘). 태양 방향을 DirectionalLight와 **일치**시킨다.
2. **환경광 (기본: 외부 파일 없이 생성)**: 하늘만 담은 임시 씬을 `PMREMGenerator.fromScene()`으로 구워 `scene.environment`에 넣는다. 모든 PBR 재질에 자연스러운 반사광과 환경광이 들어간다. **사실감에 가장 효과가 큰 단일 요소.** (태양 위치를 바꿀 때만 다시 굽는다.)
   - 선택: Poly Haven HDRI를 CDN에서 직접 로드할 수도 있다. 예: `https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/<이름>_1k.hdr` (CC0). 로드 실패 시 위 방식으로 폴백. HDR 로더 클래스 이름(`HDRLoader`/`RGBELoader`)은 고정한 버전의 examples에서 확인.
3. **태양광**: `DirectionalLight` 1개, `castShadow = true`. 넓은 섬이면 캐스케이드 그림자(`three/addons/csm/CSMShadowNode.js`)를 쓰고, 없으면 그림자 카메라를 플레이어 주변으로 따라가게 한다.
4. **대기 원근감**: `scene.fog = new THREE.FogExp2(하늘색과 맞춘 색, 밀도)`. 먼 산과 성이 푸르게 흐려져야 스케일감이 생긴다.
5. 시간대는 **늦은 오후(골든아워)**를 기본으로 한다. 낮은 태양 각도 + 긴 그림자가 판타지 분위기와 사실감을 동시에 준다.

---

## 5. 섬 지형과 바다

### 5.1 높이맵
- 노이즈(fBm, 4~6 옥타브) × **섬 마스크**(중심에서 멀어질수록 0으로 떨어지는 radial falloff) → 해안선이 생긴다.
- 성이 올라갈 언덕, 자전거가 달릴 완만한 길이 필요하므로 **도로 경로를 따라 높이를 평탄화**한다(경로 스플라인과의 거리로 블렌딩).
- `PlaneGeometry(size, size, 512, 512)` 이상(또는 청크 LOD). 정점이 부족하면 지형이 각져 보인다.
- **높이를 반환하는 JS 함수 `getHeight(x, z)`를 하나 만들어** 지형 생성, 잔디 배치, 나무 배치, 자전거 접지에 모두 같은 함수를 쓴다. (어긋남 방지)

### 5.2 지형 재질 (TSL)
- `MeshStandardNodeMaterial` + `colorNode`/`roughnessNode`/`normalNode`를 TSL로 작성한다.
- 블렌딩 규칙: **높이**(모래 → 잔디 → 바위 → 눈 약간) + **경사**(`normalWorld.y`가 작을수록 바위). 경계는 `smoothstep`과 노이즈로 흩뜨린다.
- **텍스처는 이미지 파일 없이 TSL 절차적 노이즈로 만든다.** TSL에는 MaterialX 노이즈 함수가 내장되어 있다(`mx_noise_float`, `mx_fractal_noise_float`, `mx_worley_noise_float` 등. 정확한 이름은 TSL 문서에서 확인).
  - 잔디 땅: 여러 녹색을 fBm으로 섞고, 작은 스케일 노이즈로 흙 반점
  - 바위: worley(셀) 노이즈로 균열, fBm으로 거칠기 변화, 경사 방향 줄무늬
  - 모래: 고주파 노이즈 + 물가에서 젖은 색(어둡고 매끈하게, roughness 낮게)
  - **노멀도 노이즈로 만든다**(범프 매핑: 노이즈의 높이 차이로 노멀을 기울인다). 색만 바꾸고 노멀이 평평하면 플라스틱처럼 보인다.
- 절차적 텍스처는 월드 좌표 기반이므로 UV 늘어남이 없다(트리플래너가 필요 없다는 장점).
- 선택: Poly Haven 텍스처를 CDN에서 직접 로드할 수도 있다(`https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/<이름>/<이름>_diff_1k.jpg` 형식, CC0). 실패 시 절차적으로 폴백.

### 5.3 바다
- WebGPU용 물 예제(`webgpu_water`, `three/addons/objects/WaterMesh.js` 등)를 확인해 사용한다.
- 해안 근처는 얕은 물색(청록) → 깊은 물색(남색) 블렌딩, 해안선 거품은 지형 높이와의 차이로 계산.

---

## 6. 잔디

- **구조**: 잎 한 장 = 5~7개 정점의 얇은 곡선 메시 → `InstancedMesh`로 대량 배치.
- **배치**: 지형을 청크(예: 32m × 32m)로 나누고, 카메라 근처 청크만 고밀도. 거리별 밀도 감소 + LOD.
- **바람 (TSL `positionNode`)**: `time`, 월드 위치 기반 노이즈로 잎 끝(uv.y가 큰 쪽)만 휘게 한다. 두 개 이상의 주파수를 합쳐야 자연스럽다.
- **색**: 뿌리는 어둡게, 끝은 밝고 노랗게. 인스턴스별 랜덤 색조 변이. 역광일 때 살짝 밝아지는 서브서피스 근사.
- **상호작용**: 자전거 위치를 `uniform`으로 넘겨, 반경 안의 잔디를 바깥쪽으로 눕힌다.
- 도로 위와 경사가 급한 곳, 모래·바위 영역에는 배치하지 않는다(5.2와 같은 규칙 재사용).
- 수십만 개 이상이면 컴퓨트 셰이더로 위치/컬링을 GPU에서 처리하는 것을 고려한다.

---

## 7. 나무와 숲

- **1순위: Three.js 공식 `TreeGenerator`** (`three/addons/generators/TreeGenerator.js`). 같은 importmap의 addons라 단일 HTML에서 그대로 쓸 수 있고 three 인스턴스 중복 문제가 없다. 시드·레벨만 바꿔 활엽수/침엽수 등 다양한 종을 만든다. **고정한 버전에 포함되어 있는지 먼저 확인.**
- **2순위: 직접 구현.** EZ-Tree의 알고리즘 해설(Codrops 글)을 읽고 핵심만 구현한다: 줄기를 구간별로 성장시키며 굵기 감소 + 약간의 휨, 각 구간에서 자식 가지를 각도·길이 비율로 재귀 생성, 마지막 레벨에 잎 카드 부착. 가지 단면은 6~8각형이면 충분하지만 **구간 사이 노멀을 부드럽게 연결**한다.
- EZ-Tree npm 패키지를 CDN(esm.sh 등)으로 import하지 않는다. three를 따로 불러와 인스턴스가 중복되고, 기본 머티리얼이 WebGPURenderer와 호환되지 않을 수 있다.
- 나무껍질과 잎 텍스처도 TSL 절차적으로 만든다. 잎은 `alphaTest`용 잎 모양을 TSL로 그린다(uv 기반 타원 + 잎맥). 또는 작은 Canvas2D로 잎 이미지를 그려 `CanvasTexture`로 쓴다(외부 파일 불필요).
- 나무 종류 3~5개를 미리 생성한 뒤 인스턴싱하고, 생성 시간을 로딩 화면에 반영한다.
- **배치**: 종류 3~5개 × 인스턴싱. 숲 영역은 노이즈 마스크로 군집, 성 주변과 도로는 비운다. 크기·회전 랜덤.
- **잎**: 알파 테스트 카드(`alphaTest`), 양면 렌더링. 바람에 TSL로 약하게 흔들기(줄기는 거의 고정, 가지 끝일수록 크게).
- 원거리 나무는 단순한 LOD 또는 임포스터(빌보드).

---

## 8. 성과 마을

단일 HTML이므로 성은 **절차적으로 만든다.** 박스를 쌓으면 장난감처럼 보이므로 아래 규칙을 지킨다.

### 8.1 구성 요소 (모듈식으로 함수화)
- `makeTower(radius, height, roofType)`: 몸통은 `CylinderGeometry`(radialSegments ≥ 24), 아래쪽이 살짝 넓어지는 **기단부**(`LatheGeometry`로 프로필 곡선 회전), 위쪽 **돌출된 총안 흉벽**(machicolation 받침 + 톱니형 merlon을 인스턴싱), 지붕은 원뿔(`ConeGeometry`, 세그먼트 ≥ 24) + 첨탑 깃발.
- `makeWall(pathPoints, height, thickness)`: 성벽은 경로를 따라 `ExtrudeGeometry`(bevelEnabled: true, 작은 bevelSize)로 만들고, 위에 merlon을 인스턴싱, 성벽 위 통로.
- `makeKeep()`: 본성은 박스 여러 개를 쓰되 **모든 모서리에 베벨**(`RoundedBoxGeometry`, `three/addons/geometries/RoundedBoxGeometry.js`), 아치형 창문과 문(`Shape` + `absarc`로 아치 → Extrude로 구멍 또는 어두운 inset 메시), 경사 지붕.
- 성문, 다리, 계단, 마을 집 몇 채(목골조 벽 + 경사 지붕)도 같은 함수 스타일로.
- 같은 부품은 `mergeGeometries`(`three/addons/utils/BufferGeometryUtils.js`)로 합치거나 인스턴싱해 draw call을 줄인다.

### 8.2 사실감을 만드는 핵심 = 재질
- **돌 블록 패턴을 TSL로 생성**: 월드 좌표 기반으로 행마다 엇갈린 벽돌 격자 → 블록마다 hash로 색·밝기 변이 → 줄눈(모르타르)은 어둡고 거칠게 → 블록 가장자리를 노이즈로 깎는다. **노멀도 같이 계산**해 줄눈이 움푹 들어가 보이게.
- 풍화: 아래쪽일수록(높이 기반) 어둡고 이끼 낀 녹색, 위를 향한 면(`normalWorld.y`)에도 이끼, 빗물 얼룩(세로 방향으로 늘어난 노이즈).
- 지붕: 기와/슬레이트 패턴을 같은 방식으로.
- 지형과 만나는 부분이 떠 보이지 않게 기단을 지형 아래로 묻고, AO(11절)로 접지감.

### 8.3 배치
- 성은 섬의 언덕 위, 멀리서도 실루엣이 보이게. 도로가 성문으로 이어지게. 안개(4절)로 원근감.

---

## 9. 캐릭터와 자전거

### 9.1 자전거 (절차적. 실제로 만들기 쉬운 편이다)
- 바퀴: 림은 `TorusGeometry`(tubularSegments ≥ 48), 타이어는 조금 더 굵은 검은 Torus, 스포크는 얇은 실린더 16~32개를 인스턴싱/merge, 허브는 작은 실린더.
- 프레임: 실제 자전거 치수(휠베이스 약 1.05m, 바퀴 지름 약 0.7m)로 관절점을 정하고, 각 튜브를 `TubeGeometry`(곡선 경로) 또는 두 점 사이 실린더로 연결. 다이아몬드 프레임(탑튜브, 다운튼브, 시트튜브, 체인스테이, 시트스테이).
- 핸들(구부러진 Tube), 안장(눌린 `SphereGeometry`를 스케일), 크랭크와 페달, 체인링.
- 계층 구조: `bikeRoot` → `frame`, `frontFork`(조향 회전), `frontWheel`, `rearWheel`, `crank`(회전). 회전축이 맞도록 각 그룹의 원점을 회전 중심에 둔다.
- 재질: 프레임은 `MeshPhysicalNodeMaterial`(clearcoat 있는 도장), 림은 metalness 높게, 타이어는 roughness 높게.

### 9.2 캐릭터 (절차적, 판타지 여행자 스타일)
- 사실적인 인체를 절차적으로 만들기는 어렵다. **"망토와 후드를 쓴 여행자"**로 디자인해 실루엣으로 사실감을 낸다.
- 신체 부위를 `CapsuleGeometry`(충분한 세그먼트)로 만들고 **관절 계층**(골반 → 척추 → 가슴 → 목 → 머리, 어깨 → 위팔 → 아래팔 → 손, 엉덩이 → 허벅지 → 정강이 → 발)을 `Object3D`로 구성.
- 옷: 몸통 위에 약간 큰 `LatheGeometry` 튜닉, 망토는 `PlaneGeometry`(세그먼트 많게)를 어깨에 붙이고 **TSL positionNode로 속도에 따라 뒤로 펄럭이게**(아래쪽일수록 변위 크게 + 노이즈).
- 손은 핸들에, 엉덩이는 안장에, 발은 페달에 고정. **다리는 2본 IK**(허벅지-정강이 길이와 엉덩이-페달 거리로 무릎 각도를 해석적으로 계산)로 크랭크 회전에 맞춰 움직인다.
- 상체는 속도와 경사에 따라 앞으로 숙이고, 코너에서 자전거 기울기를 따라간다. 정지 시 한 발을 땅에 딛는 자세.
- 머리가 살짝 진행 방향을 바라보게(카메라 방향과는 별개).

### 9.3 선택: 외부 캐릭터 에셋
- Mixamo/Sketchfab 모델은 직접 핫링크할 수 없다(로그인/CORS). 단일 HTML 제약에서는 쓰지 않는다.

### 9.2 자전거 물리 (간단하지만 그럴듯하게)
```
상태: position, heading(yaw), speed, steer, lean
입력: W/S = 가속/브레이크, A/D = 조향
speed += (accel - drag*speed - 경사*중력성분) * dt
heading += speed * tan(steer) / wheelBase * dt
lean = lerp(lean, -steer * speed * k, dt*5)     // 코너에서 기울기
position.y = getHeight(x, z) (앞/뒤 바퀴 두 점 샘플 → pitch 계산)
바퀴 회전각 += speed*dt / wheelRadius
크랭크 회전각 = 바퀴 회전각 / 기어비 → 다리 IK 목표
```
- 물·급경사 진입 차단, 도로 위에서 마찰 적고 잔디 위에서 크게.
- **카메라**: 자전거 뒤쪽 위에서 따라가며 `lerp`/`damp`로 부드럽게. 속도가 빠를수록 FOV를 살짝 넓혀 속도감.
- 지형 충돌을 레이캐스트로 하면 비싸므로 `getHeight()`를 쓴다.

---

## 10. 날아다니는 오리와 익룡

- **오리 떼**: Boids 알고리즘(분리·정렬·응집 + 목표점). 공식 예제 `webgpu_compute_birds`가 TSL 컴퓨트 셰이더로 boids를 구현한 레퍼런스다.
  - **절차적 오리 모델**: 몸통은 늘린 구(앞쪽이 둥글고 꼬리 쪽이 뾰족하게 정점 변형), 목은 짧은 곡선 Tube, 머리는 작은 구, 부리는 납작한 원뿔. 날개는 날개 모양 `Shape`를 얇게 Extrude한 메시 2장. 수컷 청둥오리 색(녹색 머리, 흰 목띠, 회색 몸통)을 TSL로 부위별 지정.
  - **날갯짓은 TSL `positionNode`로**: 날개 정점을 몸통에서의 거리(날개 길이 방향 좌표)에 비례해 `sin(time * freq + phase)`로 회전시키면 뼈대 없이 날갯짓이 된다. `phase`는 인스턴스별로 다르게(`instanceIndex` 기반 hash).
  - 수십~수백 마리면 `InstancedMesh` 하나로. V자 대형을 기본 목표 형태로 넣으면 오리답다.
  - 선택: Three.js 저장소의 새 모델(`Flamingo.glb`, `Stork.glb`, `Parrot.glb`)은 jsDelivr로 CORS 로드가 가능하다. 예: `https://cdn.jsdelivr.net/gh/mrdoob/three.js@r<번호>/examples/models/gltf/Stork.glb`. 실패 시 절차적 오리로 폴백.
- **익룡**: 1~3마리. 
  - **절차적 모델**: 긴 머리와 볏(늘린 원뿔 2개), 가는 목, 작은 몸통, **날개막**은 팔 관절점(어깨→팔꿈치→손목→긴 네 번째 손가락 끝)과 몸통 옆, 발목을 잇는 삼각형 메시. 날개막은 얇고 역광에서 붉게 비치도록(TSL로 태양 방향과 시선 방향 내적을 써서 투과광 근사).
  - 움직임: 섬 상공을 `CatmullRomCurve3` 닫힌 경로로 크게 선회, 경로 접선 방향으로 회전, 선회할 때 날개를 기울인다(bank). 대부분 **활공**하고 가끔 크고 느린 날갯짓. 그림자가 땅에 지나가면 스케일감이 크게 산다.
- 새·익룡의 크기와 고도를 지형 스케일에 맞춘다(오리는 낮게 무리 지어, 익룡은 높고 크게).
- 플레이어가 가까이 가면 오리 떼가 흩어지도록(boids에 회피력 추가).

---

## 11. 포스트프로세싱 (마무리)

- `THREE.RenderPipeline`(구버전: `PostProcessing`) + `pass(scene, camera)`.
- 추천 구성 (가벼운 것부터 추가하고 하나씩 비교):
  1. **AO** (`three/addons/tsl/display/GTAONode.js`) — 접지감, 성 틈새의 깊이
  2. **Bloom** (`BloomNode.js`) — 태양, 물 반사의 하이라이트. 강도는 약하게.
  3. **안티앨리어싱** (`FXAANode.js` 또는 `SMAANode.js`) — 잔디/잎의 깜빡임 감소
  4. (선택) 약한 비네팅, 색 보정
- 노드 파일 이름과 함수 시그니처는 **고정한 버전의 `webgpu_postprocessing_*` 예제에서 확인**한다.

---

## 12. 성능 예산 (60fps 목표)

- 디버그 HUD에 항상 표시: 백엔드, FPS, `renderer.info`의 draw calls / triangles.
- 목표치: draw calls < 300, pixelRatio ≤ 2, 그림자맵 2048(CSM이면 캐스케이드당 1024~2048).
- 반복 오브젝트는 **반드시 인스턴싱**(잔디·나무·바위·새).
- LOD와 거리 컬링(잔디·나무). 안개 너머는 그리지 않는다(`camera.far`를 안개 거리에 맞춤).
- 텍스처는 2K 이하, 원거리용은 1K. 가능하면 KTX2.

---

## 13. 개발 환경 검증 (WSL 주의 사항)

- WSL 헤드리스 브라우저에서는 보통 WebGPU 어댑터가 없어 **WebGL2로 폴백**된다. 이것은 코드 문제가 아니다.
- 자동 검증 시 소프트웨어 WebGPU로 띄우기 (느리지만 WebGPU 경로 확인 가능):
  ```
  chromium --headless=new --enable-unsafe-webgpu --enable-unsafe-swiftshader \
           --enable-features=Vulkan --use-angle=swiftshader
  ```
  플래그는 버전마다 다를 수 있으니 실패하면 `chrome://gpu` 출력으로 확인.
- **최종 확인은 Windows의 Chrome/Edge에서** `http://localhost:8000` 접속. HUD에 `Backend: WebGPU`가 떠야 한다.
- **온라인 배포 확인**: HTTPS 호스팅에 올린 뒤 (1) 다른 컴퓨터/브라우저에서 열어보고 (2) 개발자 도구 Network 탭에서 `index.html`과 CDN 요청 외에 **실패한 요청이 없는지**, (3) Safari/Firefox 등 WebGPU가 없을 수 있는 브라우저에서 WebGL2 폴백으로 동작하는지 확인한다.
- 단일 파일 검사: `index.html` 하나만 있는 빈 폴더에서 서버를 띄워도 동작해야 한다.
- 각 단계 완료 시 스크린샷을 찍어 이전 단계와 비교하고, 콘솔 경고/에러를 0으로 유지한다.

---

## 14. 작업 순서 (마일스톤)

각 마일스톤마다 **실행 → 스크린샷 → 콘솔 에러 0 → 백엔드 표시 확인** 후 다음으로.

1. **M1 기초**: importmap, 렌더러, 톤매핑, HUD(백엔드/FPS), 빈 평면 + 태양광 + 그림자 + 하늘 기반 환경광 + 시드 RNG + 로딩·에러 화면.
2. **M2 섬**: `getHeight()`, 섬 지형, TSL 지형 재질(높이·경사 블렌딩), 바다, 안개, 하늘.
3. **M3 자전거**: 절차적 자전거 + 캐릭터(9절), 조작·접지·기울기·바퀴 회전, 따라가는 카메라.
4. **M4 식생**: 잔디(바람·상호작용), 나무(인스턴싱·LOD), 바위.
5. **M5 성**: 절차적 성·마을(8절), 도로가 성으로 이어지게.
6. **M6 생명**: 오리 떼(boids), 익룡 선회.
7. **M7 마무리**: 포스트프로세싱(AO → Bloom → AA), 색감 조정, 성능 최적화.
8. **M8 디테일**: 페달링 IK, 소리(바람·새·바퀴), 떨어지는 잎, 꽃.

---

## 15. 참고 사이트 (무엇을 왜 참고하는가)

### 15.1 공식 문서 — API의 정답지
| 사이트 | URL | 참고 이유 |
|---|---|---|
| WebGPURenderer 매뉴얼 | https://threejs.org/manual/en/webgpurenderer | import 경로(`three/webgpu`), 초기화, WebGL2 폴백 동작. **가장 먼저 읽을 것** |
| WebGPU 포스트프로세싱 매뉴얼 | https://threejs.org/manual/pages/webgpu-postprocessing.html | `RenderPipeline`, `pass()`, FXAA 등. WebGL용 EffectComposer를 쓰지 않기 위해 |
| TSL 위키 | https://github.com/mrdoob/three.js/wiki/Three.js-Shading-Language | TSL 문법, 노드 이름, 연산자. 셰이더 작성 시 사전처럼 사용 |
| TSL 문서 | https://threejs.org/docs/pages/TSL.html | TSL 함수 레퍼런스 |
| 공식 예제 목록 | https://threejs.org/examples/ | `webgpu_`로 시작하는 예제가 **실제로 동작하는 최신 코드**. 막히면 여기서 비슷한 예제의 소스를 본다 |
| 예제 소스 (GitHub) | https://github.com/mrdoob/three.js/tree/dev/examples | 예제 HTML 원문 확인, addons 경로 확인 |
| TreeGenerator 문서 | https://threejs.org/docs/pages/TreeGenerator.html | 공식 절차적 나무 생성기 |
| npm three | https://www.npmjs.com/package/three | 최신 버전 번호 확인 후 고정 |

### 15.2 TSL / WebGPU 학습
| 사이트 | URL | 참고 이유 |
|---|---|---|
| Field Guide to TSL and WebGPU (Maxime Heckel) | https://blog.maximeheckel.com/posts/field-guide-to-tsl-and-webgpu/ | TSL 개념, 컴퓨트 셰이더, 노드 머티리얼을 실전 예제로 설명 |
| Three.js Journey — WebGPU/TSL 과정 | https://threejs-journey.com/lessons/webgpu-tsl/introduction-to-webgpu-tsl | TSL이 WebGPU/WebGL에서 각각 WGSL/GLSL로 컴파일되는 원리 |
| Christian Helgeson — WebGPURenderer 튜토리얼 | https://medium.com/@christianhelgeson/three-js-webgpurenderer-part-1-fragment-vertex-shaders-1070063447f0 | 버텍스/프래그먼트 노드를 처음부터 작성하는 과정 (2024년 글이므로 API 변경 주의) |
| ICS MEDIA — Three.js WebGPU 시작하기 | https://ics.media/en/entry/250501/ | WebGL → WebGPU 전환 차이, 폴백 동작 |
| Codrops — BatchedMesh + WebGPURenderer | https://tympanus.net/codrops/?p=81678 | 대량 메시 렌더링, TSL 포스트프로세싱 실례 |
| TSL 최적화 패턴 | https://github.com/Makio64/advanced-threejs-tsl-webgpu-rendering | 노드 캐싱, 표현식 최적화. 성능 문제 생길 때 |
| WebGPU Three.js TSL 에이전트 스킬 | https://github.com/dgreenheck/webgpu-claude-skill | r183+ API에 맞춘 요약 레퍼런스. **TSL 코드 작성 전에 SKILL.md를 읽을 것** |

### 15.3 지형·잔디·환경
| 사이트 | URL | 참고 이유 |
|---|---|---|
| Grassworks 제작기 (Three.js 포럼) | https://discourse.threejs.org/t/high-performance-grass-rendering-in-three-js-webgpu/94175 | WebGPU/TSL 잔디: 청크, LOD, 지형 추종, 바람. 제작 과정 연재 링크 포함 |
| 잔디 시스템 WebGPU 마이그레이션 | https://discourse.threejs.org/t/migrating-my-grass-system-to-webgpu-and-making-a-robust-grass-plugin/92893 | 지형 적응, LOD 크로스페이드, 타일링으로 무한 확장 |
| Forest Environment (WebGPU) | https://discourse.threejs.org/t/forest-environment-built-with-three-js-and-webgpu/96126 | 목표 비주얼에 가까운 숲 장면. 디테일 요소(낙엽, 포자, 통나무) 참고 |
| al-ro 잔디 | https://al-ro.github.io/projects/grass | 인스턴스 잔디의 고전적 설명 (WebGL이지만 원리 동일) |
| 3M 인스턴스 잔디 최적화 토론 | https://discourse.threejs.org/t/performance-optimizing-3m-instanced-grass-in-three-js/81286 | 컬링, 청크, LOD 실전 조언 |

### 15.4 나무
| 사이트 | URL | 참고 이유 |
|---|---|---|
| EZ-Tree (GitHub) | https://github.com/dgreenheck/ez-tree | MIT 절차적 나무 라이브러리, LOD 지원 |
| EZ-Tree 웹앱 | https://eztree.dev | 파라미터가 나무 모양을 어떻게 바꾸는지 눈으로 익히는 용도(단일 HTML에서는 결과 파일을 쓰지 않음) |
| Fractals to Forests (Codrops) | https://tympanus.net/codrops/2025/01/27/fractals-to-forests-creating-realistic-3d-trees-with-three-js/ | 사실적인 나무 생성 알고리즘 해설 |

### 15.5 에셋 (단일 HTML 제약: 기본은 사용하지 않음, 색감·형태 참고용)
| 사이트 | URL | 참고 이유 |
|---|---|---|
| Poly Haven | https://polyhaven.com | CC0. **색감과 질감 참고용**(돌벽, 흙, 이끼 사진을 보고 TSL 절차적 텍스처의 색을 맞춘다). 선택적으로 `dl.polyhaven.org` CDN에서 HDRI·텍스처 직접 로드 가능(실패 시 폴백 필수) |
| ambientCG | https://ambientcg.com | CC0 PBR 텍스처. 질감 참고용 |
| three.js 예제 모델 | https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf | `Stork.glb` 등 새 모델. jsDelivr `gh` 경로로 CORS 로드 가능(선택) |
| Quaternius / Poly Pizza / Sketchfab / Mixamo | https://quaternius.com · https://poly.pizza · https://sketchfab.com · https://www.mixamo.com | **형태 참고용**(성 실루엣, 자전거 비율, 익룡 날개 구조). 단일 HTML 제약에서는 파일을 불러오지 않는다 |

외부에서 무엇이든 불러오면 `index.html` 하단 주석에 출처와 라이선스를 기록한다.

### 15.6 포럼 / 문제 해결
| 사이트 | URL | 참고 이유 |
|---|---|---|
| Three.js 포럼 | https://discourse.threejs.org | 에러 메시지나 기능 이름으로 검색하면 대부분 해결책이 있다 |
| Three.js GitHub Issues | https://github.com/mrdoob/three.js/issues | WebGPU 관련 버그/변경 사항 확인 |
| Chrome WebGPU 소식 | https://developer.chrome.com/blog/ (검색: "What's new in WebGPU") | 브라우저 지원 상태, 리눅스 지원 범위 |

---

## 16. 에이전트 작업 규칙 요약

1. 결과물은 **`index.html` 하나**. 외부 요청은 CDN의 three.js뿐(선택 에셋은 실패 시 폴백).
2. TSL/addons API를 쓰기 전에 **고정한 버전의 공식 예제 소스를 웹 검색으로 확인**한다.
3. `three/webgpu` 하나만 import한다. `ShaderMaterial`/`onBeforeCompile`/WebGL `EffectComposer`는 쓰지 않는다.
4. 모든 형태는 절차적으로 만들되, 세그먼트를 충분히 주고 베벨과 부드러운 노멀을 쓰고, 디테일은 TSL 재질(색 + 노멀 + 거칠기)로 낸다.
5. 모든 높이 조회는 `getHeight(x, z)` 하나로. 랜덤은 시드 기반으로.
6. 마일스톤마다 스크린샷·콘솔 에러·백엔드 표시를 확인하고 보고한다. **보고는 한국어로만** 쓴다(일본어·중국어 섞지 않기).
7. 사실감이 부족하면 순서대로 점검: ① 카메라 높이(지면 가까이에서 볼 때 디테일이 있는가) ② 환경광 ③ 톤매핑 ④ 그림자 해상도 ⑤ 재질의 노멀·거칠기 변화 ⑥ 안개 ⑦ AO ⑧ 지오메트리 해상도.

---

## 17. 현재 중간 결과물(index.html, "P2.5") 진단과 다음 지시

평가 6/10, "여전히 low-poly 지오메트리와 단순한 재질"이라는 판단은 정확하다. 원인은 아래와 같다. **새 기능을 더 넣기 전에 P3에서 기반부터 고친다.**

### 17.1 근본 원인 (먼저 고칠 것)
1. **TSL을 전혀 쓰지 않고 있다.** importmap에 `three/tsl`과 `three/addons/`가 없고, 모든 재질이 `MeshStandardMaterial` + CanvasTexture다. WebGPU 프로젝트의 핵심 이점을 쓰지 못하고 있다.
   → three 최신 버전을 웹 검색으로 확인해 고정하고(현재 `0.170.0`은 오래됐다), importmap에 `three`, `three/webgpu`, `three/tsl`, `three/addons/`를 모두 넣는다(2.2절).
2. **게임 컨셉과 카메라가 어긋나 있다.** 자전거를 타는 게임인데 캐릭터와 자전거가 없고, 카메라가 335m 밖에서 섬을 공전한다. 멀리서 보면 섬 전체가 장난감 디오라마처럼 보이고, 잔디처럼 사실감을 만드는 요소가 보이지 않는다.
   → 공전 카메라는 **타이틀 화면용 인트로**로만 남기고, 클릭하거나 키를 누르면 자전거 3인칭 카메라(지면 높이 2~4m)로 전환한다(9절).
3. **잔디가 없다.** 지면 가까이에서 사실감을 만드는 가장 큰 요소가 빠져 있다. → 6절.
4. **랜덤이 `Math.random()`이다.** 새로고침할 때마다 배치가 바뀌어 VLM 평가와 비교가 일관되지 않는다. → 시드 RNG(2.3절).

### 17.2 요소별 수정 지시
| 요소 | 현재 상태 (코드 기준) | 수정 지시 |
|---|---|---|
| 하늘 | Canvas 그라디언트 구 + 태양 스프라이트 | `SkyMesh` + 같은 하늘을 `PMREMGenerator.fromScene()`으로 구운 환경광. 안개 색을 하늘 지평선 색과 일치시킨다 (4절) |
| 지형 형태 | 580m에 200세그먼트(약 2.9m 간격), 섬 반경 235m | 400세그먼트 이상 또는 청크 LOD. 자전거 게임이므로 섬 반경을 400~600m로 키우고, 도로 스플라인을 따라 평탄화한다 (5.1절) |
| 지형 재질 | 높이만으로 정하는 정점 색 + 70회 반복 타일 텍스처(반복 무늬가 보인다) | TSL `MeshStandardNodeMaterial`: 높이 + **경사(`normalWorld.y`)** 블렌딩, 월드 좌표 fBm/worley로 색·노멀·거칠기 생성. 타일 반복 제거 (5.2절) |
| 바다 | 평평한 원판, 단색, transparent | 수심에 따른 색 변화(얕은 곳은 청록, 깊은 곳은 남색), 해안선 거품, TSL로 흐르는 노멀 2겹. `transparent`는 끄고 불투명으로 처리해 정렬 문제를 없앤다 (5.3절) |
| 나무 | 줄기는 8각 실린더, 수관은 정이십면체 덩어리와 원뿔. **"low-poly" 판정의 주원인** | `TreeGenerator` 또는 직접 만든 가지 재귀 생성 + 잎 카드(`alphaTest`, 양면) + TSL 바람 흔들림. 3~5종을 미리 생성한 뒤 인스턴싱 (7절) |
| 바위 | Icosahedron detail 1 | detail 4 이상 + 노이즈로 정점 변위(형태가 울퉁불퉁하게) + TSL 바위 재질(이끼는 위를 향한 면에만) |
| 성 | 14각 실린더와 원뿔, 바닥이 열린 원통 성벽. 장난감처럼 보인다 | 8절 전체 적용: 기단, 흉벽, 베벨, 아치 창문, **TSL 돌 블록 패턴과 노멀**, 풍화. 도로가 성문까지 이어지게 |
| 새 | 6각 원뿔 + 평면 날개, 27마리가 각각 Group(draw call 약 81개) | **오리**로 바꾸고(컨셉), `InstancedMesh` 하나 + TSL `positionNode`로 날갯짓, V자 대형 + boids (10절) |
| 드래곤 | 12×10 구, 삼각형 2개짜리 날개, 원 궤도, 회전만 하는 날개 | 익룡 해부 구조(볏, 긴 날개 손가락, 날개막)로. 궤도는 `CatmullRomCurve3`, 선회할 때 날개를 기울이고(bank) 대부분 활공. 날개막은 역광에서 붉게 비치게 (10절) |
| 나뭇잎 파티클 | 0.7×0.5 사각형, 단색 | 잎 모양 알파(TSL 또는 CanvasTexture) + 색 변이(초록~노랑~갈색). 나무 수관 위치에서 생성되게 한다. 개수는 지금 수준이면 충분하다 |
| 조명/그림자 | 그림자 카메라 600m × 2048 (텍셀당 약 0.3m) | 자전거 모드에서는 그림자 카메라를 플레이어 주변 ±60m로 따라가게 하거나 CSM을 쓴다. HemisphereLight는 환경광과 겹치므로 약하게 |
| 포스트 | 없음 | `RenderPipeline` + AO → Bloom(약하게) → SMAA/FXAA 순서로 추가 (11절) |
| 구름 | 스프라이트 22개 | 현재 수준 유지 가능. 여유가 생기면 태양 반대편을 어둡게 하는 그라디언트 정도만 추가 |

### 17.3 다음 단계 순서 (각 단계마다 같은 카메라 위치 3곳에서 스크린샷 비교)
- **P3-a**: three 버전 업그레이드 + importmap 정리 + 시드 RNG + 고정 테스트 카메라 3곳 설정(인트로 원경 / 성 앞 지면 높이 / 숲 가장자리 지면 높이). 시각적 변화 없이 동작만 유지되면 통과.
- **P3-b**: SkyMesh + PMREM 환경광 + 안개 색 일치.
- **P3-c**: TSL 지형 재질(경사·높이 블렌딩, 절차적 노멀) + 지형 해상도 상향.
- **P3-d**: 잔디(인스턴싱 + TSL 바람).
- **P3-e**: 나무 교체(가지 구조 + 잎 카드 + 바람) + 바위 개선.
- **P3-f**: 성 재구성(TSL 돌 재질).
- **P4**: 자전거 + 캐릭터 + 조작 + 3인칭 카메라 (인트로 공전 카메라에서 전환).
- **P5**: 오리 떼 인스턴싱 + 익룡 재구성 + 나뭇잎 개선.
- **P6**: 포스트프로세싱 + 성능 프리셋 + 온라인 배포 확인.

VLM 평가를 쓸 때는 원경 하나만 보지 말고 **지면 높이 스크린샷 2장을 반드시 포함**한다. 원경 점수만 올리면 자전거 시점에서 품질이 무너진다.
