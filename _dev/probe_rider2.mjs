// 수치 프로브: 손-그립 거리 / 펜더·안장 월드박스 / 망토 입자 분포 / 라이더 이동 차단 확인
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
const page = await ctx.newPage();
page.setDefaultTimeout(120000);
await page.goto('http://localhost:8321/index.html', { waitUntil: 'load' });
await page.waitForFunction('window.__DBG && window.__DBG.rider', { timeout: 90000 });
await page.mouse.click(480, 270);
await new Promise(r => setTimeout(r, 3000));

const out = await page.evaluate(`(() => {
  const D = window.__DBG, THREE = D.scene.constructor === undefined ? null : null;
  const S = D.scene;
  const wb = (name) => {
    const o = S.getObjectByName(name);
    if (!o) return { name, missing: true };
    o.updateWorldMatrix(true, false);
    const b = new (o.geometry.boundingSphere.constructor === undefined ? Object : Object)();
    // 수동 월드 bbox
    o.geometry.computeBoundingBox();
    const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    return { name, visible: o.visible,
      min: bb.min.toArray().map(x=>+x.toFixed(2)), max: bb.max.toArray().map(x=>+x.toFixed(2)),
      tris: o.geometry.index ? o.geometry.index.count/3 : o.geometry.attributes.position.count/3 };
  };
  const wp = (name) => {
    const o = S.getObjectByName(name);
    if (!o) return { name, missing: true };
    const v = o.getWorldPosition(new o.position.constructor());
    return { name, visible: o.visible, pos: v.toArray().map(x=>+x.toFixed(3)) };
  };
  // 손-그립 거리
  const hd = D.rider ? null : null;
  const handR = wp('rider_hand_R'), handL = wp('rider_hand_L');
  // 그립 메시는 스팀 그룹 안에 있음 — 월드 위치는 bikeModel 로컬로 알 수 없으므로
  // 손 위치와 앞휠/헤드 영역 비교로 대체: 스팀 그룹 회전 확인
  const steer = S.getObjectByName('bike_steer');
  // 망토 입자: 라이더 기준 분포
  const cape = S.getObjectByName('rider_cape');
  const pos = cape.geometry.attributes.position.array;
  const rp = D.rider.pos;
  let behind = 0, front = 0, above = 0, below = 0, n = 0;
  const fx = Math.sin(D.rider.heading), fz = Math.cos(D.rider.heading);
  for (let i = 0; i < pos.length; i += 3){
    const dx = pos[i]-rp.x, dz = pos[i+2]-rp.z, dy = pos[i+1]-(rp.y+1.0);
    const along = dx*fx + dz*fz;            // 전방 성분
    if (along < -0.05) behind++; else if (along > 0.05) front++;
    if (dy > 0.1) above++; else if (dy < -0.1) below++;
    n++;
  }
  return {
    riderPos: rp.toArray().map(x=>+x.toFixed(2)), heading: +D.rider.heading.toFixed(2),
    handR, handL,
    fenderR: wb('bike_fenderR'), fenderF: wb('bike_fenderF'),
    saddle: wp('bike_saddle') , seat: wb('bike_saddle'),
    wheelR: wb('bike_wheelR_tire'),
    reflector: wp('bike_reflector'),
    capeDist: { behind, front, above, below, n },
    drawCalls: D.renderer.info.render.calls,
  };
})()`);
console.log(JSON.stringify(out, null, 1));

// 이동 차단 확인: 7초 주행 후 이동 거리
await page.keyboard.down('KeyW');
await new Promise(r => setTimeout(r, 7000));
const mv = await page.evaluate(`(() => { const D = window.__DBG;
  return { pos: D.rider.pos.toArray().map(x=>+x.toFixed(2)), speed: +D.rider.speed.toFixed(2),
           wheelRot: +D.rider.wheelRot.toFixed(1), crank: +D.rider.crank.toFixed(1) }; })()`);
console.log('AFTER 7s W:', JSON.stringify(mv));
await browser.close();