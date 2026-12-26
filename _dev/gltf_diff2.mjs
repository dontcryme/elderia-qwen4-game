// GLTF 존재성 검증 v2: vp별 객체 스크린 좌표 투영 + 지역 diff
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

// fox viewpoint에 안착
await page.evaluate(`(() => { const D = window.__DBG;
  D.rider.pos.set(2.5, D.rider.pos.y, -26); D.rider.heading = 2.68; D.rider.speed = 0; })()`);
await new Promise(r => setTimeout(r, 4000));

// 모든 gltf 객체의 현재 카메라 기준 스크린 좌표
const projections = await page.evaluate(`(() => {
  const D = window.__DBG;
  const out = [];
  for (const c of D.scene.children){
    if (!c.name || !c.name.startsWith('gltf_')) continue;
    const v = new c.position.constructor();
    c.getWorldPosition(v);
    const p = v.clone().project(D.camera);
    out.push({ name: c.name,
      px: Math.round((p.x*0.5+0.5)*960), py: Math.round((-p.y*0.5+0.5)*540),
      ndcZ: +p.z.toFixed(3), world: v.toArray().map(x=>+x.toFixed(1)) });
  }
  return out;
})()`);
console.log('PROJECTIONS:', JSON.stringify(projections, null, 0));

await page.screenshot({ path: 'shots/pres_on.png' });
await page.evaluate(`window.__DBG.scene.children.forEach(c => { if (c.name && c.name.startsWith('gltf_')) c.visible = false; })`);
await new Promise(r => setTimeout(r, 1200));
await page.screenshot({ path: 'shots/pres_off.png' });
await browser.close();
console.log('PROJECTIONS DONE');
