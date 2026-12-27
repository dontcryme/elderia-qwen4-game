// fox 스켈레톤 심층 프로브: 본 월드 위치 / bindMatrix / 스키닝 결과 위치
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const page = await browser.newPage();
page.setDefaultTimeout(120000);
await page.goto('http://localhost:8321/index.html', { waitUntil: 'load' });
await page.waitForFunction('window.__GLTF && window.__GLTF.loaded >= 15', { timeout: 90000 });
await new Promise(r => setTimeout(r, 3000));   // 믹서 몇 프레임 업데이트 후

const out = await page.evaluate(`(() => {
  const D = window.__DBG;
  const V = D.camera.position.constructor;
  const res = [];
  for (const name of ['gltf_fox','gltf_deer','gltf_dragon']){
    const o = D.scene.getObjectByName(name);
    if (!o) { res.push({name, err:'not found'}); continue; }
    const rec = { name, objPos: o.position.toArray().map(x=>+x.toFixed(2)),
                  objScale: o.scale.x, meshes: [] };
    o.traverse(m => {
      if (!m.isMesh) return;
      const mw = m.matrixWorld.elements;
      const rec2 = { meshVisible: m.visible,
        meshWorldPos: [mw[12],mw[13],mw[14]].map(x=>+x.toFixed(2)),
        skinned: !!m.isSkinnedMesh };
      if (m.isSkinnedMesh && m.skeleton){
        const bones = m.skeleton.bones;
        let minX=1e9,minY=1e9,minZ=1e9,maxX=-1e9,maxY=-1e9,maxZ=-1e9;
        const b0 = new V(); bones[0].getWorldPosition(b0);
        for (const b of bones){
          const v = new V(); b.getWorldPosition(v);
          minX=Math.min(minX,v.x); minY=Math.min(minY,v.y); minZ=Math.min(minZ,v.z);
          maxX=Math.max(maxX,v.x); maxY=Math.max(maxY,v.y); maxZ=Math.max(maxZ,v.z);
        }
        rec2.bone0World = b0.toArray().map(x=>+x.toFixed(2));
        rec2.boneBounds = [minX,minY,minZ,maxX,maxY,maxZ].map(x=>+x.toFixed(2));
        rec2.boneCount = bones.length;
        rec2.bindMode = m.bindMode;
        rec2.bindMatrixHead = Array.from(m.bindMatrix.elements.slice(0,4)).map(x=>+x.toFixed(3));
        // 스키닝 적용 정점 샘플: skinIndex/Weight로 본 월드 위치상의 정점 추정
        const g = m.geometry;
        const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
        rec2.hasSkinAttrs = !!(si && sw);
        if (si && sw){
          // 정점 0: 본0+가중본의 월드 위치 = skinned 위치 (bind pose 가정)
          const i = 0;
          const w = [sw.array[i*4],sw.array[i*4+1],sw.array[i*4+2],sw.array[i*4+3]];
          const idx = [si.array[i*4],si.array[i*4+1],si.array[i*4+2],si.array[i*4+3]];
          let acc = new V(0,0,0);
          for (let k2=0;k2<4;k2++) if (w[k2]>0 && bones[idx[k2]]){
            const v = new V(); bones[idx[k2]].getWorldPosition(v); acc.add(v.multiplyScalar(w[k2]));
          }
          rec2.vert0SkinEstimate = acc.toArray().map(x=>+x.toFixed(2));
        }
      }
      rec.meshes.push(rec2);
    });
    res.push(rec);
  }
  return res;
})()`);
console.log(JSON.stringify(out, null, 1));
await browser.close();
