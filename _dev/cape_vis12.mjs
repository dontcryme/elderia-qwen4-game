import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const page = await (await browser.newContext({ viewport: { width: 800, height: 450 } })).newPage();
page.setDefaultTimeout(120000);
const logs = [];
page.on('console', m => logs.push(m.type() + ': ' + m.text().slice(0, 200)));
page.on('pageerror', e => logs.push('PAGEERROR: ' + String(e).slice(0, 200)));
await page.goto('http://localhost:8321/index.html?q=low&noshadow=1&turbosim=4', { waitUntil: 'load' });
await page.waitForFunction('window.__DBG && window.__DBG.rider', { timeout: 90000 });
await page.mouse.click(400, 225);
await new Promise(r => setTimeout(r, 6000));
// 케이프 메시 상태 종합 진단
const diag = await page.evaluate(`(() => {
  const D = window.__DBG;
  const m = D.scene.getObjectByName('rider_cape');
  const mat = m.material;
  const r = D.renderer || null;
  return {
    meshVisible: m.visible, inScene: !!m.parent,
    matType: mat.type, matVisible: mat.visible,
    hasColorNode: !!mat.colorNode,
    color: mat.color ? mat.color.getHexString() : null,
    opacity: mat.opacity, transparent: mat.transparent,
    depthTest: mat.depthTest, depthWrite: mat.depthWrite,
    side: mat.side, blending: mat.blending,
    posRange: (() => { const a = m.geometry.attributes.position.array;
      let mn=1e9,mx=-1e9; for(let i=1;i<a.length;i+=3){mn=Math.min(mn,a[i]);mx=Math.max(mx,a[i]);}
      return [+mn.toFixed(1), +mx.toFixed(1)]; })(),
    rendererType: r ? r.constructor.name : 'no __DBG.renderer',
    renderLists: r && r.info ? { calls: r.info.render.calls, tris: r.info.render.triangles } : null,
  };
})()`);
console.log('DIAG:', JSON.stringify(diag, null, 1));
console.log('--- CONSOLE (' + logs.length + ') ---');
logs.slice(0, 25).forEach(l => console.log(l));
await browser.close();
