// Run after npm run build. Reports resource bytes and canvas draws, not GPU FPS.
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
const url = server.resolvedUrls.local[0];
let browser;

async function entry(width, immersive) {
  const mobile = width < 800;
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 844 : 900 },
    isMobile: mobile, hasTouch: mobile,
  });
  await page.goto(url + (immersive ? '#immersive' : ''), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector(immersive ? '#cave' : '[data-cover]');
  await page.waitForTimeout(immersive ? 2600 : 1100);
  const data = await page.evaluate(() => {
    const entries = performance.getEntriesByType('resource');
    return {
      resources: entries.length,
      bytes: entries.reduce((total, e) => total + e.encodedBodySize, 0),
      frames: entries.filter(e => e.name.includes('_frames/')).length,
    };
  });
  console.log({ width, immersive, ...data });
  await page.close();
}

async function flights(mbps) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: mbps >= 5 ? 70 : 120,
    downloadThroughput: mbps * 1e6 / 8, uploadThroughput: 180000, connectionType: 'cellular3g',
  });
  await page.addInitScript(() => {
    window.draws = [];
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
      // Count a blended pair only once. Both tiles are the same resolution.
      const src = image.src || '';
      if (this.globalAlpha === 1 && src.includes('/assets/')) {
        const kind = src.includes('_motion_') ? 'strip' : src.includes('_frames/') ? 'original' : 'preview';
        window.draws.push({ time: performance.now(), kind });
      }
      return draw.call(this, image, ...args);
    };
  });
  await page.goto(url + '#immersive', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#cave');
  await page.waitForTimeout(mbps >= 5 ? 4300 : 9300);
  for (const id of ['exitFlight', 'natureUrban']) {
    const data = await page.locator('#' + id).evaluate(async el => {
      const top = el.getBoundingClientRect().top + scrollY;
      const start = top - 1.7 * innerHeight;
      const distance = el.offsetHeight - innerHeight;
      scrollTo(0, start);
      await new Promise(done => setTimeout(done, 150));
      const launch = performance.now() + 1700;
      await new Promise(done => {
        function step(now) {
          const t = now - launch;
          scrollTo(0, t < 0 ? top + (top - start) * t / 1700 : top + distance * Math.min(t / 4800, 1));
          if (t < 4800) requestAnimationFrame(step);
          else done();
        }
        requestAnimationFrame(step);
      });
      const counts = { original: 0, strip: 0, preview: 0 };
      let last = launch, gap = 0;
      for (const {time,kind} of window.draws) {
        if (time < launch) continue;
        counts[kind]++;
        gap = Math.max(gap, time - last);
        last = time;
      }
      return { ...counts, longestDrawGapMs: Math.round(Math.max(gap, launch + 4800 - last)) };
    });
    console.log({ mbps, id, ...data });
    await page.waitForTimeout(1200);
  }
  await page.close();
}

try {
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  console.log('Local Chromium', browser.version());
  for (const width of [1440, 390]) {
    await entry(width, false);
    await entry(width, true);
  }
  await flights(5);
  if (process.argv.includes('--slow')) await flights(1.6);
} finally {
  await browser?.close();
  server.httpServer.close();
}
