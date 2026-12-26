// GLTF 에셋 클로즈업 v2: DOM 오버레이 숨김 + 대상 외 전부 hide + 타이트 프레이밍
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 640, height: 480 } });
const page = await ctx.newPage();
page.setDefaultTimeout(120000);
await page.goto('http://localhost:8321/index.html', { waitUntil: 'load' });
await page.waitForFunction('window.__GLTF && window.__GLTF.loaded >= 15', { timeout: 90000 });
await new Promise(r => setTimeout(r, 3000));
const audit = await page.evaluate('window.__GLTF.audit.map(a => ({file:a.file, pos:a.pos, size:a.size}))');
await page.evaluate(`(() => {
  window.__DBG.renderer.setAnimationLoop(null);
  for (const id of ['title','hint','hud','loading','error']){
    const el = document.getElementById(id); if (el) el.style.display = 'none';
  }
})()`);
// gltf children 인덱스 수집 (이름 중복 대응)
const gltfIdx = await page.evaluate(`(() => {
  const out = [];
  window.__DBG.scene.children.forEach((c, i) => { if (c.name && c.name.startsWith('gltf_')) out.push(i); });
  return out;
})()`);
console.log('gltf scene children at indices:', gltfIdx.join(','));
for (let k = 0; k < gltfIdx.length; k++){
  const a = audit[k];
  if (!a || !a.pos) continue;
  const [tx, ty, tz] = a.pos;
  const sz = Math.max(...(a.size || [2]));
  const dist = sz * 1.7 + 1.0;
  const name = 'gltf_cu2_' + String(k).padStart(2,'0') + '_' + a.file.replace('.glb','');
  const visCount = await page.evaluate(`(async () => {
    const D = window.__DBG;
    const idx = ${JSON.stringify(gltfIdx)};
    const me = idx[${k}];
    // 대상 + 라이트만 표시 (나머지 전부 숨김 — 지형/물/스카이/라이더/다른 GLTF)
    D.scene.children.forEach((c, i) => { c.visible = (i === me) || c.isLight; });
    const t = { x: ${tx}, y: ${ty}, z: ${tz} };
    const sz = ${Math.max(...(a.size||[2]))};
    const dist = ${dist};
    D.camera.position.set(t.x + dist*0.72, t.y + sz*0.55 + 0.55, t.z + dist*0.72);
    D.camera.lookAt(t.x, t.y + sz*0.45, t.z);
    D.camera.updateProjectionMatrix();
    if (D.renderer.renderAsync) await D.renderer.renderAsync(D.scene, D.camera);
    else D.renderer.render(D.scene, D.camera);
    return D.scene.children.filter(c => c.visible).length;
  })()`);
  await new Promise(r => setTimeout(r, 700));
  await page.screenshot({ path: `shots/${name}.png` });
  console.log('shot', name, 'visibleChildren=', visCount);
}
await browser.close();
console.log('CLOSEUPS2 DONE');
