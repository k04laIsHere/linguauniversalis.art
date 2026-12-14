import { test, expect } from 'playwright/test';

test('A print comes forward in the original room and returns on browser Back', async ({ page }) => {
  await page.goto('/#gallery');
  const print = page.locator('#gallery [data-work]').first();
  await print.evaluate(el => el.scrollIntoView({block: 'center'}));
  await expect.poll(() => print.locator('img').evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  await print.click();
  const plane = page.locator('[data-plane]');
  await expect(plane).toBeVisible();
  await expect(page.locator('dialog')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  expect(await plane.evaluate(el => {
    const effect = el.getAnimations()[0].effect as KeyframeEffect;
    return effect.getKeyframes().map(frame => frame.transform);
  })).toEqual([expect.stringContaining('translate3d'), expect.stringContaining('scale(1)')]);
  await plane.evaluate(el => el.getAnimations()[0].finished.then(() => true));
  await page.goBack();
  await expect(page.locator('dialog')).toHaveCount(0);
  await expect(print.locator('img')).toBeVisible();
  await expect(print).toBeInViewport();
  await expect(page.locator('[data-viewing]')).toHaveCount(0);
});

test('The inline comparison displaces the verse and stays open through a closer look', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#ancient');
  const mark = page.locator('[data-mark]').first();
  const toggle = mark.locator('[aria-expanded]');
  const verse = mark.locator('p');
  const relativeY = () => verse.evaluate(el => el.getBoundingClientRect().top - el.closest('article')!.getBoundingClientRect().top);
  await expect(toggle).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const y = await relativeY();
  await toggle.click();
  await expect.poll(relativeY).toBeGreaterThan(y + 235);
  await mark.locator('button').last().click();
  await expect(page.locator('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toHaveCount(0);
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await toggle.click();
  await expect.poll(relativeY).toBeLessThan(y + 2);
});

test('Pen hover works on a touch tablet and clears on leaving', async ({ page }) => {
  await page.goto('/#team');
  const portrait = page.locator('#team button').first();
  await portrait.dispatchEvent('pointermove', { pointerType: 'pen', clientX: 55, clientY: 52 });
  const tilt = () => portrait.evaluate(el => el.style.getPropertyValue('--tilt-x'));
  await expect.poll(tilt).not.toBe('');
  await portrait.dispatchEvent('pointerleave', { pointerType: 'pen' });
  await portrait.dispatchEvent('pointerout', { pointerType: 'pen' });
  await expect.poll(tilt).toBe('');
  const room = page.locator('#gallery [data-artist]').first();
  await room.evaluate(el => el.scrollIntoView({block: 'center'}));
  const position = () => room.evaluate(el => el.style.getPropertyValue('--eye'));
  await expect.poll(position).not.toBe('');
  await room.dispatchEvent('pointermove', {pointerType: 'pen',clientX: 105,clientY: 240});
  await expect.poll(async () => parseFloat(await position())).toBeLessThan(-1);
});

test('LAN preview explains how to enable tilt and still responds to touch', async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 });
    Object.defineProperty(window, 'isSecureContext', { value: false });
  });
  await page.goto('/#cave');
  const control = page.locator('#cave button[aria-pressed]');
  await control.click();
  await expect(control).toContainText('HTTPS');
  await expect(control).toHaveAttribute('aria-pressed','false');
  const beam = page.locator('#cave [class*="_shade_"]');
  const before = await beam.evaluate(el => el.style.transform);
  await page.locator('#cave').dispatchEvent('pointerdown', {pointerType:'touch', isPrimary:true, clientX:74, clientY:144});
  await expect.poll(() => beam.evaluate(el => el.style.transform)).not.toBe(before);
});

test('Event photos fill the rounded frame at different aspect ratios', async ({page}) => {
  await page.goto('/#events?mode=immersive');
  for (const [width, height] of [[1366,768], [844,1194], [390,844]]) {
    await page.setViewportSize({ width, height });
    const plate = page.locator('[data-hover-plate]').first();
    await plate.scrollIntoViewIfNeeded();
    await expect.poll(() => plate.evaluate(el => {
      const image = el.querySelector('img')!;
      return image.naturalWidth > 0 && image.clientHeight === el.clientHeight &&
        image.clientWidth === el.clientWidth && getComputedStyle(image).objectFit === 'cover';
    })).toBe(true);
  }
});

test('Gravity can steer when the device reports no orientation', async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 });
    Object.defineProperty(window, 'DeviceOrientationEvent', { value: undefined });
  });
  await page.goto('/#cave');
  const control = page.locator('#cave button[aria-pressed]');
  await control.click();
  await expect(control).toHaveAttribute('aria-pressed','true');
  const beam = page.locator('#cave [class*="_shade_"]');
  await expect.poll(() => beam.evaluate(el => {
    for (const x of [0, 2]) {
      dispatchEvent(Object.assign(new Event('devicemotion'), { accelerationIncludingGravity: {x,y:-x,z:9.6} }));
    }
    const m = new DOMMatrix(getComputedStyle(el).transform);
    return m.m41 + el.offsetWidth / 2 < innerWidth * .35 &&
      m.m42 + el.offsetHeight / 2 < innerHeight * .25;
  })).toBe(true);
});

test('Reversing an opening or a comparison leaves controls usable', async ({ page }) => {
  await page.goto('/#ancient');
  const mark = page.locator('[data-mark]').first();
  const button = mark.locator('button').first();
  await button.click();
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  await mark.locator('button').last().click();
  await expect(page.locator('[data-plane]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toHaveCount(0);
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
});
