// probe7: renderer.render 래핑 — shot 사이 실제 렌더 콜/카메라 aspect/sun 상태 추적
import { chromium } from 'playwright';
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 1024, height: 768 } });
await pg.goto('http://localhost:8321/?test=1');
await pg.waitForFunction('window.__ready === true', null, { timeout: 120000 });

await pg.evaluate(() => {
  const d = window.__DBG;
  window.__log = [];
  let sun = null;
  d.scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) sun = o; });
  const orig = d.renderer.render.bind(d.renderer);
  d.renderer.render = function(s, c){
    window.__log.push({
      t: Math.round(performance.now()),
      mainScene: s === d.scene, mainCam: c === d.camera,
      aspect: c && c.isPerspectiveCamera ? +c.aspect.toFixed(4) : null, fov: c && c.isPerspectiveCamera ? +c.fov.toFixed(2) : null,
      frame: d.renderer.info.render.frame,
      sun: sun ? sun.position.toArray().map((x) => +x.toFixed(1)) : null,
      shadowMap: sun && sun.shadow.map ? 'has' : 'none',
    });
    return orig(s, c);
  };
});

await pg.evaluate(() => window.__shot('hero', { crank: 1.1 }));
const log1 = await pg.evaluate(() => { const l = window.__log.slice(); window.__log.length = 0; return l; });
console.log('shot1 사이 렌더 콜:', JSON.stringify(log1));
await pg.screenshot({ path: '/tmp/p7_a.png' });
await pg.evaluate(() => window.__shot('hero', { crank: 1.1 }));
const log2 = await pg.evaluate(() => window.__log.slice());
console.log('shot2 사이 렌더 콜:', JSON.stringify(log2));
await br.close();