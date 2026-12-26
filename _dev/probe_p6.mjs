// p6 수정 검증 프로브: 속도/망토/롤/휠축 수치 확인 + 고속 주행 스크린샷
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
const page = await ctx.newPage();
page.setDefaultTimeout(600000);
const errs = [];
page.on('console', m => { if (m.type() === 'error') { errs.push(m.text()); console.log('[console.error]', m.text().slice(0,200)); } });
page.on('pageerror', e => { errs.push(e.message); console.log('[pageerror]', e.message.slice(0,200)); });
await page.goto('http://localhost:8321/index.html?q=low&turbosim=4', { waitUntil: 'domcontentloaded' });
await page.waitForFunction('window.__READY === true', { timeout: 600000 });
console.log('READY');

await page.mouse.click(320, 180);
await new Promise(r => setTimeout(r, 3000));

// 프로브 함수: 속도/해딩/lean/망토 bbox/휠축
const PROBE = `(() => {
  const D = window.__DBG, rider = D.rider;
  const out = { speed: +rider.speed.toFixed(2), heading: +rider.heading.toFixed(3),
                lean: +(rider.lean||0).toFixed(3), pos: rider.pos.toArray().map(x=>+x.toFixed(1)) };
  // leanGroup = bikeRoot.children[0]
  const lg = D.bikeRoot.children[0];
  out.leanGroupRotZ = lg ? +lg.rotation.z.toFixed(3) : null;
  out.leanGroupName = lg ? lg.name : null;
  // 망토: 월드 bbox + 스프레드 + rider 대비 centroid
  const cape = D.scene.getObjectByName('rider_cape');
  if (cape){
    const g = cape.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox;
    const p = g.attributes.position.array;
    let cx=0, cy=0, cz=0; const n = p.length/3;
    for (let i=0;i<p.length;i+=3){ cx+=p[i]; cy+=p[i+1]; cz+=p[i+2]; }
    cx/=n; cy/=n; cz/=n;
    let maxD = 0;
    for (let i=0;i<p.length;i+=3){
      const dx=p[i]-cx, dy=p[i+1]-cy, dz=p[i+2]-cz;
      maxD = Math.max(maxD, Math.sqrt(dx*dx+dy*dy+dz*dz));
    }
    // rider forward dir
    const fx = Math.sin(rider.heading), fz = Math.cos(rider.heading);
    out.cape = { min: bb.min.toArray().map(x=>+x.toFixed(2)), max: bb.max.toArray().map(x=>+x.toFixed(2)),
      centroid: [+cx.toFixed(2),+cy.toFixed(2),+cz.toFixed(2)], spread: +maxD.toFixed(2),
      behindRider: +(((cx-rider.pos.x)*fx + (cz-rider.pos.z)*fz)).toFixed(2), // >0 = 전방, <0 = 후방
      heightAboveGround: +cy.toFixed(2) };
  } else out.cape = 'MISSING';
  // 휠: rim 메시의 로컬 bbox(얇은 축) + 월드 axle 방향
  for (const nm of ['bike_wheelR_rim','bike_wheelF_rim']){
    const w = D.scene.getObjectByName(nm);
    if (!w){ out[nm] = 'MISSING'; continue; }
    const g = w.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox;
    const size = [bb.max.x-bb.min.x, bb.max.y-bb.min.y, bb.max.z-bb.min.z].map(x=>+x.toFixed(3));
    w.updateWorldMatrix(true, false);
    const m = w.matrixWorld.elements;
    // 로컬 +Z(액셀)의 월드 방향
    const axle = [m[8], m[9], m[10]].map(x=>+x.toFixed(2));
    out[nm] = { localSize: size, thinAxis: size.indexOf(Math.min(...size)), worldAxle: axle,
      axleY: +Math.abs(m[9]).toFixed(2) };
  }
  // 손-그립 거리 / 발-페달 거리 (arms/legs는 스코프 밖 → 메시 위치로 추정)
  const handR = D.scene.getObjectByName('rider_hand_R');
  const grip = D.bikeRoot.children[0].children[0].getObjectByName('bike_grips');
  if (handR && grip){
    const hv = handR.position.clone(); handR.parent.localToWorld(hv);
    // grips 메시의 로컬 bbox 중심(그립 두 개 평균 아님 — 대략 확인용)
    out.handWorld = hv.toArray().map(x=>+x.toFixed(2));
  }
  return out;
})()`;

console.log('--- idle probe ---');
console.log(JSON.stringify(await page.evaluate(PROBE), null, 1));

// W держ 25초 (turbosim=4 → 유효 시뮬 100초)
await page.keyboard.down('KeyW');
for (let i = 0; i < 6; i++){
  await new Promise(r => setTimeout(r, 4000));
  const p = await page.evaluate(PROBE);
  console.log(`t+${(i+1)*4}s:`, JSON.stringify({speed:p.speed, heading:p.heading, lean:p.lean, leanRotZ:p.leanGroupRotZ, cape:p.cape && {behind:p.cape.behindRider, spread:p.cape.spread, cy:p.cape.heightAboveGround}}));
}
await page.screenshot({ path: 'shots/p6probe_highspeed.png' });
console.log('shot: highspeed');

// A조향 5초 — 롤 확인
await page.keyboard.down('KeyA');
for (let i = 0; i < 3; i++){
  await new Promise(r => setTimeout(r, 1500));
  const p = await page.evaluate(PROBE);
  console.log(`turn t+${(i+1)*1.5}s:`, JSON.stringify({speed:p.speed, heading:p.heading, lean:p.lean, leanRotZ:p.leanGroupRotZ, wheelR:p.bike_wheelR_rim, wheelF:p.bike_wheelF_rim}));
}
await page.screenshot({ path: 'shots/p6probe_turn.png' });
await page.keyboard.up('KeyA');
console.log('shot: turn');

console.log('ERRORS:', errs.length);
await browser.close();
