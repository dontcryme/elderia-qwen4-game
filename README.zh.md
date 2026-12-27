# 使用 qwen4 35b a3b 跟随复刻 GPT Astra 6.3 式游戏制作成果

**🌐 语言**: [한국어](README.md) · [English](README.en.md) · [日本語](README.ja.md) · 中文

**🎮 在线演示**: <https://dontcryme.github.io/elderia-qwen4-game/> — 打开后点击即可开始

用 three.js 制作的 3D 骑自行车游戏 — **ELDERIA(风之岛 · THE WINDWARD ISLE)** — 跟随转换为手绘艺术风格的实验。目标是简单色块、深色描边、低饱和度、三段明暗的手绘观感。编码与视觉判定(VLM)由本地 LLM(Strata 服务的 qwen4-35b-a3b-ud-q5_k_xl)承担。

没有提取或复制任何参照游戏的风格: 调色板、材质、描边管线全部从头重新实现, 所有声音(BGM、动物叫声)都用 WebAudio 程序化合成。

## 游戏画面

![主界面 — 标题与岛屿全景](images/intro.png)

![游戏运行 — 骑手与世界](images/hero.png)

![后方视角 — 骑手与要塞村庄](images/back.png)

![海岸骑行 — 波浪起伏的海景](images/play2.png)

## 游戏运行方法

**环境要求**: 最新版 Chrome 或 Edge(建议 WebGPU, 不可用时自动切换到 WebGL2 后端)、网络连接(three.js 从 CDN 加载)、任意静态服务器。仅游玩无需另行安装 — 构建产物就是一个 `index.html`。

1. 克隆仓库。
   ```
   git clone https://github.com/dontcryme/elderia-qwen4-game.git
   cd elderia-qwen4-game
   ```
2. 在仓库根目录启动静态服务器。ES 模块与 GLB 资源路径(`_dev/assets/cc0/`)按根目录相对路径解析, 因此必须在根目录运行。
   ```
   python3 -m http.server 8321
   ```
   (任意静态服务器均可, 例如 `npx serve -l 8321`。)
3. 浏览器打开 `http://localhost:8321/index.html`。
4. 点击画面即开始游戏(首次点击时启动音频)。

### 操作

| 按键 | 动作 |
|---|---|
| W | 踏板(加速) |
| A / D | 转向(左/右) |
| S | 刹车 |
| Space | 巡航(前进替代键) |
| Shift | 冲刺(提高最高速度) |
| V | 影院视角 |
| 鼠标左键拖拽 | 环视 |

HUD 显示速度表、小地图和按键提示。若在海岸或陡坡处卡住, 游戏会自动朝最近的可用地面转向脱困(r4 漏洞修复)。

### 从源码构建(开发用)

- 源码拆分为 `_dev/parts/p0.html` ~ `p13.html` 共 14 个部分, 由 `_dev/build.mjs` 组装成 `index.html`。
  ```
  node _dev/build.mjs
  ```
- 构建无需依赖(纯文本组装)。three.js r187 在运行时通过 import map 从 CDN 加载。

### 验证工具链(可选)

无头截图 → 数值指标 → VLM 判定 的验证流水线:
```
cd elderia_ref
npm install
SOFT_GL=1 node tools/capture.mjs captures/latest      # 6 张截图 + 踏板相位表 + 统计
node tools/metrics.mjs captures/latest/hero.png captures/latest/back.png   # 饱和度/暗度/细节/颜色数指标
VLM_URL=... VLM_API_KEY=*** VLM_MODEL=... node tools/vlm_judge.mjs check captures/latest   # VLM 判定
node tools/probe_coast.mjs                            # 海岸卡住回归探测(物理倍速、渲染独立)
```
VLM 判定器通过环境变量 `VLM_URL` / `VLM_API_KEY` / `VLM_MODEL` 接收 OpenAI 兼容端点。

## 工作过程

- **指南驱动**: 单一指南(`ELDERIA_WORK.md`)定义 STEP 0~9。每个步骤按 实现 → 无头截图 → 数值指标 → VLM 判定(已校准)→ 与参照配对比较 → 记录到 `NOTES.md` → 提交 的顺序进行, 完成条件全部确认前不进入下一步。
- **提示词 → 风格**: 请求是"手绘风。简单色块、深色描边、低饱和度、三段明暗"。没有试图用噪点纹理、法线贴图、泛光或饱和度/对比度提升来改善画面, 而是替换了渲染本身(16 色调色板纹理烘焙、三段渐变卡通材质、屏幕空间墨线描边管线)。
- **验证**: 数值指标(satMean 0.15~0.42、satP90 ≤ 0.62、dark ≤ 0.03、detail ≤ 0.038、colors90 ≤ 32)与 17 道 VLM 问题(校准: TRUST 11 / DROP 5)判定风格。与参照的配对比较确认了 4:0 的改进。
- **工作时间**: 项目于 2026-12-21 ~ 12-27 进行。初始游戏构建集中在 12-21 ~ 12-22, 指南驱动的风格转换工作(STEP 0~4 + 漏洞修复)集中在 12-27(00:35 ~ 12:32)。精确的有效工作时间未另行测量 — 提交时间戳是可验证的记录。

## 使用的工具与技术

- three.js r187: TSL 节点材质、MRT、RenderPipeline(墨线描边后处理)、WebGPU/WebGL2 双后端
- WebAudio 程序合成(BGM 和弦垫 + 五声音阶音符、带距离音量与声像定位的动物叫声)
- Playwright 无头截图(SwiftShader)+ 渲染独立的物理倍速钩子
- 基于 sharp 的图像指标、VLM 判定器校准方法(json_schema、洗牌消除顺序偏差)
- 兼顾编码与视觉判定的本地 LLM(Strata)
- 基于 git 的分步记录(NOTES.md)

## 目前的局限

- 指南 STEP 5~9 未开始: 角色与自行车的实际模型替换(当前为程序化几何)、世界细节(云、缎带物理)、性能优化、最终打磨。
- 左转弯倾斜数值指标处于临界(本次因稳定帧数波动而通过)— 属 STEP 6 范围。
- VLM 判定器在整帧中对面部问题误判(已知问题, 以数值检查为准)。踏板接触投票不稳定(以数值脚-踏板距离检查 PASS 为准)。
- 无头 SwiftShader 仅 0.4~2 fps — 验证依赖倍速钩子。真实 GPU 无问题。
- BGM 与动物叫声为简单程序合成(非录音素材)。
- 海浪在静态图像评价中一般(动态才是评价点 — 游戏中波浪移动、泡沫流动)。

## 仓库结构

```
index.html               构建好的游戏(玩这个)
_dev/parts/              源码部分(p0~p13)+ build.mjs
_dev/assets/cc0/         CC0 许可 GLB 模型 16 种(动物、植物、道具)
elderia_ref/             目标风格参照实现 + 验证工具链(capture/metrics/VLM)
guide/                   步骤指南与参照代码
shot/                    进度截图(r1~r4, 含漏洞报告依据)
images/                  README 用截图 — 入口、游玩、后方视角
NOTES.md                 分步工作记录
STATE.md                 交接/状态文档
ELDERIA_WORK.md          工作指南(STEP 0~9)
```

## 素材与致谢

- GLB 模型: CC0 许可(`_dev/assets/cc0/`)。
- 参照游戏的学习用素材(模型、纹理等)已通过 `.gitignore` 从仓库排除。
- 未提取或复制参照游戏的模型、纹理、代码、声音 — 风格为重新实现, 声音为程序合成。

## 其他语言

- [한국어](README.md) · [English](README.en.md) · [日本語](README.ja.md)