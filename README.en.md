# Following along to recreate GPT Astra 6.3-style game-building results using qwen4 35b a3b

**🌐 Language**: [한국어](README.md) · English · [日本語](README.ja.md) · [中文](README.zh.md)

**🎮 Live Demo**: <https://dontcryme.github.io/elderia-qwen4-game/> — open and click to start

An experiment in following along to transform **ELDERIA (The Windward Isle)** — a 3D bicycle-riding game built with three.js — into a hand-drawn art style. The goal: a hand-drawn look with simple color planes, dark outlines, low saturation, and three-step shading. Both the coding and the visual judgment (VLM) are handled by a local LLM (qwen4-35b-a3b-ud-q5_k_xl served via Strata).

Nothing was extracted or copied from any reference game: the palette, materials, and outline pipeline were re-implemented from scratch, and every sound (BGM, animal calls) is procedurally synthesized with WebAudio.

## Screens

![Main entry screen — title and the isle](images/intro.png)

![Gameplay — rider and world](images/hero.png)

![Chase view — rider and the fortress village](images/back.png)

![Coastal ride — open sea and rolling waves](images/play2.png)

## How to Run the Game

**Requirements**: a recent Chrome or Edge (WebGPU recommended; it falls back to a WebGL2 backend automatically), an internet connection (three.js is loaded from a CDN), and any static server. No separate installation is needed just to play — the build artifact is a single `index.html`.

1. Clone the repository.
   ```
   git clone https://github.com/dontcryme/elderia-qwen4-game.git
   cd elderia-qwen4-game
   ```
2. Start a static server from the repository root. ES modules and GLB asset paths (`_dev/assets/cc0/`) resolve relative to the root, so the server must run from the root.
   ```
   python3 -m http.server 8321
   ```
   (Any static server works, e.g. `npx serve -l 8321`.)
3. Open `http://localhost:8321/index.html` in the browser.
4. Click the screen to start (audio begins on the first click).

### Controls

| Key | Action |
|---|---|
| W | Pedal (accelerate) |
| A / D | Steer (left/right) |
| S | Brake |
| Space | Cruise (alternate forward key) |
| Shift | Dash (higher top speed) |
| V | Cinema camera |
| Left-mouse drag | Look around |

The HUD shows a speedometer, a minimap, and key hints. If the bike gets wedged near the coast or on a steep slope, the game auto-steers toward the nearest valid ground and escapes (fix for the r4 bug).

### Building from Source (for development)

- The source is split into 14 parts, `_dev/parts/p0.html` through `p13.html`; `_dev/build.mjs` assembles them into `index.html`.
  ```
  node _dev/build.mjs
  ```
- The build has no dependencies (pure text assembly). three.js r187 is loaded from a CDN at runtime via an import map.

### Verification Harness (optional)

A headless capture → numeric metrics → VLM judgment pipeline:
```
cd elderia_ref
npm install
SOFT_GL=1 node tools/capture.mjs captures/latest      # 6 shots + pedal-phase sheet + stats
node tools/metrics.mjs captures/latest/hero.png captures/latest/back.png   # saturation/darkness/detail/color-count metrics
VLM_URL=... VLM_API_KEY=*** VLM_MODEL=... node tools/vlm_judge.mjs check captures/latest   # VLM judgment
node tools/probe_coast.mjs                            # coastal stuck regression probe (physics fast-forward, render-independent)
```
The VLM judge takes an OpenAI-compatible endpoint via the `VLM_URL` / `VLM_API_KEY` / `VLM_MODEL` environment variables.

## How the Work Was Done

- **Guide-driven**: a single guide (`ELDERIA_WORK.md`) defines STEP 0–9. Each step follows: implement → headless capture → numeric metrics → VLM judgment (calibrated) → pair comparison against the reference → log to `NOTES.md` → commit. No step was advanced until all of its completion criteria were verified.
- **Prompt → style**: the request was "hand-drawn style. Simple color planes, dark outlines, low saturation, three-step shading." Instead of trying to improve the screen with noise textures, normal maps, bloom, or saturation/contrast boosts, the rendering itself was replaced (16-color palette texture baking, three-step ramp toon materials, a screen-space ink outline pipeline).
- **Verification**: numeric metrics (satMean 0.15–0.42, satP90 ≤ 0.62, dark ≤ 0.03, detail ≤ 0.038, colors90 ≤ 32) and 17 VLM questions (calibration: TRUST 11 / DROP 5) judged the style. A pair comparison against the reference confirmed a 4:0 improvement.
- **Work time**: the project ran from 2026-12-21 to 12-27. The initial game build was concentrated on 12-21 to 12-22; the guide-based style transformation (STEP 0–4 + bug fixes) was concentrated on 12-27 (00:35–12:32). Exact active working time was not measured separately — commit timestamps are the verifiable record.

## Tools and Skills Used

- three.js r187: TSL node materials, MRT, RenderPipeline (ink-outline post-processing), dual WebGPU/WebGL2 backends
- WebAudio procedural synthesis (BGM chord pads + pentatonic notes; animal calls with distance-based volume and panning)
- Playwright headless capture (SwiftShader) + render-independent physics fast-forward hooks
- sharp-based image metrics; VLM judge calibration methodology (json_schema, order-bias removal via shuffling)
- A local LLM (Strata) doing double duty as coder and visual judge
- Git-based step-by-step logging (NOTES.md)

## Current Limitations

- Guide STEP 5–9 not started: replacing the character and the bicycle with real models (currently procedural geometry), world detail (clouds, ribbon physics), performance optimization, and final polish remain.
- The left-turn lean metric was borderline (it passed this time due to settle-frame-count variance) — within STEP 6 scope.
- The VLM judge misjudges the face question on full frames (known issue; numeric checks take priority). Pedal-contact votes are unstable (the numeric foot-pedal distance check passes and takes priority).
- Headless SwiftShader runs at 0.4–2 fps — verification relies on fast-forward hooks. A real GPU is fine.
- BGM and animal calls are simple procedural synthesis (not recorded audio).
- Sea waves rate mediocre on still images (motion is the point — in game, waves travel and foam drifts).

## Repository Structure

```
index.html               the built game (play this)
_dev/parts/              source parts (p0–p13) + build.mjs
_dev/assets/cc0/         16 CC0-licensed GLB models (animals, plants, props)
elderia_ref/             reference implementation of the target style + verification harness (capture/metrics/VLM)
guide/                   step guide and reference code
shot/                    progress screenshots (r1–r4, including bug-report evidence)
images/                  README screenshots — entry, gameplay, chase view
NOTES.md                 step-by-step work log
STATE.md                 handoff/state document
ELDERIA_WORK.md          the work guide (STEP 0–9)
```

## Assets and Credits

- GLB models: CC0 licensed (`_dev/assets/cc0/`).
- Study assets from the reference game (models, textures, etc.) are excluded from the repository via `.gitignore`.
- No models, textures, code, or sounds were extracted or copied from the reference game — the style was re-implemented and the sounds were procedurally synthesized.

## Other Languages

- [한국어](README.md) · [日本語](README.ja.md) · [简体中文](README.zh.md)