// Scene 구조 진단: children 타입/그룹/visibility 실제 상태
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const page = await browser.newPage();
page.setDefaultTimeout(120000);
await page.goto('http://localhost:8321/index.html', { waitUntil: 'load' });
await page.waitForFunction('window.__GLTF && window.__GLTF.loaded >= 15', { timeout: 90000 });
await new Promise(r => setTimeout(r, 2000));
const diag = await page.evaluate(`(() => {
  const D = window.__DBG;
  const kids = D.scene.children.map((c, i) => ({
    i, type: c.type, name: c.name || '(anon)', vis: c.visible,
    kids: c.children ? c.children.length : 0,
    isLight: !!c.isLight,
  }));
  // gltf 대상(fox)의 월드 위치 + 카메라 투영 확인
  const fox = D.scene.children.find(c => c.name === 'gltf_fox');
  let foxInfo = null;
  if (fox){
    const v = new fox.position.constructor();
    fox.getWorldPosition(v);
    const p = v.clone().project(D.camera);
    foxInfo = { world: v.toArray().map(x=>+x.toFixed(2)), ndc: p.toArray().map(x=>+x.toFixed(2)),
                visible: fox.visible, inFrustumCheck: p.z < 1 };
  }
  return { totalChildren: kids.length, kids: kids.slice(0, 60), foxInfo };
})()`);
console.log('total children:', diag.totalChildren);
for (const k of diag.kids) console.log(`${String(k.i).padStart(2)} ${k.type.padEnd(18)} vis=${k.vis?1:0} lights=${k.isLight?1:0} kids=${k.kids} ${k.name}`);
console.log('fox:', JSON.stringify(diag.foxInfo));
await browser.close();
