// GLTF on/off 픽셀 diff 검증: 에셋이 실제로 화면에 그려지는지 확정
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
const page = await ctx.newPage();
page.setDefaultTimeout(120000);
await page.goto('http://localhost:8321/index.html', { waitUntil: 'load' });
await page.waitForFunction('window.__GLTF && window.__GLTF.loaded >= 15', { timeout: 90000 });
await page.evaluate(`(() => { for (const id of ['title','hint','hud','loading','error']){ const el = document.getElementById(id); if (el) el.style.display='none'; } })()`);
await page.mouse.click(480, 270);
await new Promise(r => setTimeout(r, 2000));

async function vp(x, z, h, label){
  await page.evaluate(`(() => { const D = window.__DBG;
    D.rider.pos.set(${x}, D.rider.pos.y, ${z}); D.rider.heading = ${h}; D.rider.speed = 0; })()`);
  await new Promise(r => setTimeout(r, 3500));
  await page.screenshot({ path: `shots/diff_${label}_on.png` });
  await page.evaluate(`window.__DBG.scene.children.forEach(c => { if (c.name && c.name.startsWith('gltf_')) c.visible = false; })`);
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: `shots/diff_${label}_off.png` });
  await page.evaluate(`window.__DBG.scene.children.forEach(c => { if (c.name && c.name.startsWith('gltf_')) c.visible = true; })`);
  console.log('pair done:', label);
}
await vp( 2.5, -26.0, 2.68, 'fox');
await vp( 1.4, -26.5, 3.14, 'spawn');

// fox의 화면 좌표 (크롭용)
const foxPx = await page.evaluate(`(() => {
  const D = window.__DBG;
  const fox = D.scene.children.find(c => c.name === 'gltf_fox');
  const v = new fox.position.constructor();
  fox.getWorldPosition(v); v.y += 0.3;
  const p = v.clone ? v.clone().project(D.camera) : v.project(D.camera);
  return [Math.round((p.x*0.5+0.5)*960), Math.round((-p.y*0.5+0.5)*540), +p.z.toFixed(3)];
})()`);
console.log('fox screen px:', JSON.stringify(foxPx));
await browser.close();
