import { test, expect } from 'playwright/test';

test('Seven rooms put the artist between four works, parallax stops with reduced motion', async ({ page }) => {
  await page.goto('/#gallery');
  await expect(page.locator('#team button')).toHaveCount(7);
  const rooms = page.locator('#gallery [data-artist]');
  await expect(rooms).toHaveCount(7);
  for (const room of await rooms.all()) {
    await expect(room.locator('[data-work]')).toHaveCount(4);
    await expect(room.locator('header button')).toHaveCount(1);
  }
  const room = rooms.nth(2);
  await room.evaluate(el => el.scrollIntoView({block:'center'}));
  await expect.poll(() => room.evaluate(el => el.style.getPropertyValue('--depth'))).not.toBe('');
  await page.mouse.move(240,300);
  await expect.poll(() => room.evaluate(el => parseFloat(el.style.getPropertyValue('--eye')))).toBeLessThan(-1);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect.poll(() => room.evaluate(el => el.style.getPropertyValue('--depth'))).toBe('');
  await room.locator('header button').click();
  await expect(page.locator('dialog article img')).toHaveCount(5);
});

test('Static journey skips filmstrips, sensors and automatic playback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion:'reduce' });
  const requests: string[] = [];
  page.on('request', r => requests.push(r.url()));
  await page.goto('/#immersive');
  await expect(page.locator('#team')).toBeAttached();
  await expect(page.locator('canvas,iframe,#cave [aria-pressed]')).toHaveCount(0);
  await page.locator('#gallery').scrollIntoViewIfNeeded();
  await expect(page.locator('#gallery [data-work]')).toHaveCount(28);
  expect(requests.filter(url => /_frames\/|_motion_|_to_sky|_to_city/.test(url))).toEqual([]);
});

test.describe('Handheld controls', () => {
  test.use({hasTouch: true, viewport:{ width:390, height:844 }});

  test('Zoom is centred and one gesture pans both axes without native scrollbars', async ({ page, browserName }) => {
    await page.goto('/#artist-andrey-vaganov');
    await page.locator('#works [data-work]:visible').first().click();
    const zoom = page.locator('dialog [class*="_navigation_"] button').nth(1);
    const centerError = await zoom.evaluate(button => {
      const b = button.getBoundingClientRect();
      const s = button.querySelector('svg')!.getBoundingClientRect();
      return Math.hypot(b.x+b.width/2-s.x-s.width/2, b.y+b.height/2-s.y-s.height/2);
    });
    expect(centerError).toBeLessThan(1);
    await zoom.click();
    const stage = page.locator('dialog [class*="_zoom_"]');
    await expect(stage).toHaveCSS('overflow', 'clip');
    await expect(stage.locator('img')).toHaveCount(1);
    const box = (await stage.boundingBox())!;
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    if (browserName === 'chromium') {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+65,y:y-50}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } else {
      await page.mouse.move(x,y);
      await page.mouse.down();
      await page.mouse.move(x+65,y-50,{steps:4});
      await page.mouse.up();
    }
    await expect.poll(() => stage.evaluate(el => {
      const dx = parseFloat(el.style.getPropertyValue('--shift-x'));
      const dy = parseFloat(el.style.getPropertyValue('--shift-y'));
      return dx > 50 && dy < -40 && el.scrollTop === 0 && el.scrollLeft === 0;
    })).toBe(true);
    await zoom.click();
    await expect(stage).toHaveCount(0);
  });

  test('Tilt asks only on request and uses relative device angles', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 5 });
      Object.defineProperty(window,'DeviceOrientationEvent',{ configurable:true, value: {
        requestPermission: async () => {
          document.documentElement.dataset.permission = 'asked';
          return 'granted';
        },
      }});
    });
    await page.goto('/#cave');
    const button = page.locator('#cave button[aria-pressed]');
    const shade = page.locator('#cave [class*="_shade_"]');
    await expect(button).toHaveAttribute('aria-pressed','false');
    await expect(page.locator('html')).not.toHaveAttribute('data-permission','asked');
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('html')).toHaveAttribute('data-permission','asked');
    await expect.poll(() => shade.evaluate(el => {
      for (const gamma of [0,12]) {
        dispatchEvent(Object.assign(new Event('deviceorientation'),{beta:30+gamma,gamma}));
      }
      const m = new DOMMatrix(getComputedStyle(el).transform);
      return m.m41 + el.offsetWidth / 2 < innerWidth * .35 &&
        m.m42 + el.offsetHeight / 2 < innerHeight * .25;
    })).toBe(true);
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed','false');
  });
});
