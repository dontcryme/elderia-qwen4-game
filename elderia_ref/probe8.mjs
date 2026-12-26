// probe8: 섀도 갱신 게이트 인자 실측 — updateFrame 존재/frameAutoUpdate/shadow.autoUpdate/frameId 추적
import { chromium } from 'playwright';
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 1024, height: 768 } });
await pg.goto('http://localhost:8321/?test=1');
await pg.waitForFunction('window.__ready === true', null, { timeout: 120000 });

const facts = await pg.evaluate(() => {
  const rd = window.__DBG.renderer;
  let sun = null;
  window.__DBG.scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) sun = o; });
  return {
    hasUpdateFrame: typeof rd.updateFrame,
    frameAutoUpdate: rd.frameAutoUpdate,
    infoAutoReset: rd.info.autoReset,
    shadowAutoUpdate: sun ? sun.shadow.autoUpdate : 'no-sun',
    shadowNeedsUpdate: sun ? sun.shadow.needsUpdate : 'no-sun',
    infoFrame: rd.info.render.frame,
  };
});
console.log('facts:', JSON.stringify(facts));

// updateFrame 수동 호출 → info.render.frame 변화?
const after = await pg.evaluate(() => {
  const rd = window.__DBG.renderer;
  const b = rd.info.render.frame;
  let called = false;
  if (rd.updateFrame){ rd.updateFrame(); called = true; }
  return { before: b, after: rd.info.render.frame, called };
});
console.log('updateFrame test:', JSON.stringify(after));

// rAF 1틱 → frame 변화?
const rafTest = await pg.evaluate(() => new Promise((res) => {
  const rd = window.__DBG.renderer;
  const b = rd.info.render.frame;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    res({ before: b, after: rd.info.render.frame });
  }));
}));
console.log('rAF 2틱 test:', JSON.stringify(rafTest));
await br.close();