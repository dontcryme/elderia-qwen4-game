// 결정론적 프로브: GLTF 메시가 실제로 드로되는가? (info.render triangles + material + NaN)
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const page = await browser.newPage();
page.setDefaultTimeout(120000);
await page.goto('http://localhost:8321/index.html', { waitUntil: 'load' });
await page.waitForFunction('window.__GLTF && window.__GLTF.loaded >= 15', { timeout: 90000 });
await new Promise(r => setTimeout(r, 2000));

const probe = await page.evaluate(`(async () => {
  const D = window.__DBG;
  D.renderer.setAnimationLoop(null);
  const out = [];
  const objs = D.scene.children.filter(c => c.name && c.name.startsWith('gltf_'));
  for (const o of objs){
    const info = { name: o.name, pos: o.position.toArray().map(x=>+x.toFixed(1)), visible: o.visible, meshes: [] };
    o.traverse(m => {
      if (!m.isMesh) return;
      const g = m.geometry;
      const posAttr = g && g.attributes && g.attributes.position;
      let nan = 0, first = null;
      if (posAttr){
        const arr = posAttr.array;
        for (let i = 0; i < Math.min(arr.length, 300); i++) if (!isFinite(arr[i])) nan++;
        first = arr.length ? [+arr[0].toFixed(3), +arr[1].toFixed(3), +arr[2].toFixed(3)] : null;
      }
      const mat = m.material;
      info.meshes.push({
        meshVisible: m.visible, verts: posAttr ? posAttr.count : 0, nanSample: nan, firstVert: first,
        matType: mat ? mat.type : null, matVisible: mat ? mat.visible : null,
        matColor: mat && mat.color ? '#' + mat.color.getHexString() : null,
        matOpacity: mat ? mat.opacity : null, matTransparent: mat ? !!mat.transparent : null,
        skinned: !!m.isSkinnedMesh, bones: m.skeleton ? m.skeleton.bones.length : 0,
        layers: m.layers.mask, frustumCulled: m.frustumCulled,
        worldScale: m.getWorldScale(new o.position.constructor()).toArray().map(x=>+x.toFixed(3)),
      });
    });
    out.push(info);
  }
  return out;
})()`);
for (const p of probe){
  console.log('==', p.name, 'vis=' + p.visible, 'pos=' + JSON.stringify(p.pos));
  for (const m of p.meshes) console.log('   mesh:', JSON.stringify(m));
}

// 트라이앵글 드로 테스트: 월드 다 숨기고 fox만
const drawTest = await page.evaluate(`(async () => {
  const D = window.__DBG;
  const fox = D.scene.children.find(c => c.name === 'gltf_fox');
  D.scene.children.forEach(c => { c.visible = false; });
  fox.visible = true;
  const v = new fox.position.constructor();
  fox.getWorldPosition(v);
  D.camera.position.set(v.x + 3, v.y + 1.5, v.z + 3);
  D.camera.lookAt(v.x, v.y + 0.3, v.z);
  D.camera.updateProjectionMatrix();
  D.renderer.info.reset();
  if (D.renderer.renderAsync) await D.renderer.renderAsync(D.scene, D.camera); else D.renderer.render(D.scene, D.camera);
  const r1 = { calls: D.renderer.info.render.calls, tris: D.renderer.info.render.triangles };
  fox.visible = false;
  D.renderer.info.reset();
  if (D.renderer.renderAsync) await D.renderer.renderAsync(D.scene, D.camera); else D.renderer.render(D.scene, D.camera);
  const r2 = { calls: D.renderer.info.render.calls, tris: D.renderer.info.render.triangles };
  fox.visible = true;
  return { withFox: r1, withoutFox: r2 };
})()`);
console.log('DRAW TEST:', JSON.stringify(drawTest));
await browser.close();
