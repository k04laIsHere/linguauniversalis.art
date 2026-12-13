import { test, expect } from 'playwright/test';

for (const mode of ['works','gallery']) {
  test(mode + ' preserves the artist screen through work changes and close', async ({page}) => {
    await page.setViewportSize({width:390,height:780});
    await page.goto('/#' + mode);
    const author = page.locator('#' + mode + ' [data-artist] header button').first();
    await author.click();
    const reader = page.locator('[data-screen=artist]');
    await expect(reader).toHaveAttribute('data-state','active');
    const thumb = reader.locator('article button').first();
    await thumb.scrollIntoViewIfNeeded();
    await reader.evaluate(async el => {
      await document.fonts.ready;
      await Promise.all(el.getAnimations({subtree:true}).map(animation => animation.finished));
      el.scrollTop = 80;
    });
    await expect.poll(() => reader.evaluate(el => el.scrollTop)).toBe(80);
    const before = await reader.evaluate(el => el.scrollTop);
    await thumb.click();
    const work = page.locator('[data-screen=work]');
    await expect(work).toHaveAttribute('data-state','active');
    await page.keyboard.press('ArrowRight');
    await expect(page).toHaveURL(/tellings/);
    await page.locator('dialog .dialog-close').click();
    await expect(work).toHaveCount(0);
    await expect(reader).toHaveAttribute('data-state','active');
    expect(await reader.evaluate(el => el.scrollTop)).toBe(before);
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog')).toHaveCount(0);
    await expect(author).toBeInViewport();
  });
}

test('A delayed replacement leaves the last decoded print visible and supports immediate reversal', async ({page}) => {
  let resume!: () => void;
  const held = new Promise<void>(resolve => resume = resolve);
  await page.route(/gallery\/.*tellings/i, async route => { await held; await route.continue(); });
  await page.goto('/#gallery?work=andreyvaganov-breathofnature');
  const plane = page.locator('[data-plane]');
  const current = plane.locator('[data-print=still]');
  await expect.poll(() => current.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.keyboard.press('ArrowRight');
  await expect(plane.locator('[data-print=waiting]')).toBeAttached();
  await expect(current).toBeVisible();
  await expect(current).toHaveAttribute('src',/BreathofNature/);
  resume();
  await expect(plane.locator('[data-print=in]')).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(current).toHaveAttribute('src',/BreathofNature/);
  await expect(plane.locator('img')).toHaveCount(1);
});

test('Repeated Escape keeps the return destination measurable', async ({page}) => {
  const warnings: string[] = [];
  page.on('console', msg => { if (/Invalid keyframe/.test(msg.text())) warnings.push(msg.text()); });
  await page.goto('/');
  await page.locator('[data-cover]').click();
  await page.locator('dialog article button').click();
  await expect(page.locator('[data-screen=artist]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-screen=artist]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toHaveCount(0);
  expect(warnings).toEqual([]);
  await expect(page.locator('[data-cover] img')).toBeVisible();
});

test('Declaration opens in both modes without changing the chapter', async ({page}) => {
  for (const hash of ['#manifesto','#manifesto?mode=immersive']) {
    await page.goto('/'+hash);
    const immersive = hash.includes('immersive');
    const trigger = page.locator(immersive ? '#ancient > [data-mark]:last-of-type + button' : '#manifesto button');
    if (immersive) await expect(page.locator('#manifesto button')).toHaveCount(0);
    await trigger.click();
    await expect(page.locator('dialog [data-declaration]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(url => url.hash === hash);
    await expect(trigger).toBeInViewport();
  }
});
