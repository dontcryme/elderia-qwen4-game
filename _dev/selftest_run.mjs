// 자기 검증 러너: ?selftest=1 로 90프레임 샘플 → SELFTEST JSON 대기
import { chromium } from 'playwright-core';
import { readdirSync } from 'node:fs';
// chromium 빌드 버전은 playwright 업데이트마다 바뀜(1223→1260 실측) — 캐시에서 최신 chromium-* 동적 해석
const CACHE = `${process.env.HOME}/.cache/ms-playwright`;
const VER = readdirSync(CACHE).filter((d) => /^chromium-\d+$/.test(d)).sort((a, b) => parseInt(a.slice(9)) - parseInt(b.slice(9))).pop();
const EXE = `${CACHE}/${VER}/chrome-linux64/chrome`;
const URL = 'http://localhost:8321/index.html?selftest=1&q=low';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
const page = await ctx.newPage();
page.setDefaultTimeout(600000);
page.on('console', m => { const t = m.text(); if (t.startsWith('SELFTEST') || m.type() === 'error') console.log(`[${m.type()}]`, t); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(URL, { waitUntil: 'domcontentloaded' });
try {
  await page.waitForFunction('window.__READY === true', { timeout: 600000 });
  console.log('READY');
  // 진행 상황: 20초마다 warm/frame 출력
  for (let k = 0; k < 100; k++){
    await new Promise(r => setTimeout(r, 20000));
    const done = await page.evaluate('window.__SELFTEST_RESULT !== undefined');
    if (done) break;
    const prog = await page.evaluate('window.__selftest ? [window.__selftest.warm, window.__selftest.f] : null');
    console.log('progress warm/frame:', prog);
  }
  await page.waitForFunction('window.__SELFTEST_RESULT !== undefined', { timeout: 120000 });
  const res = await page.evaluate('window.__SELFTEST_RESULT');
  console.log('SELFTEST RESULT:', JSON.stringify(res, null, 1));
} catch (e) { console.log('FAIL:', e.message); }
await browser.close();