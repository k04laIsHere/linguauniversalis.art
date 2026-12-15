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

test('A work and its artist stay visible through both return handoffs', async ({page}) => {
  await page.goto('/#artist-joslen-orsini?mode=immersive');
  const portrait = page.locator('#artist-joslen-orsini header img');
  await expect.poll(() => portrait.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await portrait.click();
  const thumb = page.locator('[data-plate] img').first();
  await expect.poll(() => thumb.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await thumb.click();
  for (const [selector, source] of [['[data-plane]', thumb], ['[data-portrait]', portrait]] as const) {
    const plane = page.locator(selector);
    await plane.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)).then(() => true));
    const gaps = await source.evaluate(async (img, selector) => {
      const moving = document.querySelector(selector)!;
      const opacity = (el: Element) => Number(getComputedStyle(el).opacity);
      document.querySelector<HTMLButtonElement>('dialog .dialog-close')!.click();
      let blank = 0;
      while (moving.isConnected) {
        await new Promise(requestAnimationFrame);
        if (opacity(img) < .1 && (!moving.isConnected || opacity(moving) < .1)) blank++;
      }
      return blank;
    }, selector);
    expect(gaps).toBe(0);
    await expect(source).toBeInViewport();
  }
});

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

test('Closing from the cave locks the visible work while the next image loads', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#ancient');
  const mark = page.locator('[data-mark]').first();
  await mark.locator('[aria-expanded]').click();
  const print = mark.locator('button').last();
  await expect.poll(() => print.locator('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await print.click();
  const plane = page.locator('[data-plane]');
  await plane.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)).then(() => true));
  let release!: () => void;
  const hold = new Promise<void>(resolve => release = resolve);
  await page.route('**/assets/gallery/**', async route => { await hold; await route.continue(); });
  try {
    await page.keyboard.press('ArrowRight');
    await expect(plane.locator('[data-print=waiting]')).toHaveCount(1);
    const frozen = await plane.evaluate(async el => {
      const shown = el.getAttribute('data-presented');
      document.querySelector<HTMLButtonElement>('dialog .dialog-close')!.click();
      while (el.isConnected && !el.closest('[data-state=leaving]')) await new Promise(requestAnimationFrame);
      return el.isConnected && el.getAttribute('data-presented') === shown && !el.querySelector('[data-print=waiting]');
    });
    expect(frozen).toBe(true);
  } finally {
    release();
  }
  await expect(page.locator('dialog')).toHaveCount(0);
  await expect(print).toBeInViewport();
  await expect(mark).toHaveAttribute('data-expanded','true');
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
