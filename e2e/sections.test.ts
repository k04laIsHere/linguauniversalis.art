import { test, expect } from 'playwright/test';

test('Gallery is independent, all 28 prints can be selected with the keyboard', async ({ page }) => {
  const journey: string[] = [];
  page.on('request', req => {
    if (/Immersion-|_frames\/|_motion_|youtube/.test(req.url())) journey.push(req.url());
  });
  await page.goto('/');
  await expect(page.locator('[data-cover] img')).toBeVisible();
  await expect(page.locator('#works [data-artist]')).toHaveCount(7);
  const prints = page.locator('#works [data-work]:visible');
  await expect(prints).toHaveCount(7);
  const works = new Set<string | null>();
  for (const print of await prints.all()) {
    for (let i = 0; i < 4; i++) {
      const id = await print.getAttribute('data-work');
      works.add(id);
      await print.press('ArrowRight');
      await expect(print).not.toHaveAttribute('data-work', id!);
    }
  }
  expect(works.size).toBe(28);
  await expect(page.locator('#contact a[href^="mailto:"]').first()).toBeAttached();
  expect(journey).toEqual([]);
});

test('Artist filter, work, biography, back, share and close', async ({ page }) => {
  await page.goto('/#works');
  await page.locator('#works [data-picker]').click();
  await page.locator('dialog button[aria-pressed]').nth(3).click();
  await expect(page.locator('#works [data-artist]')).toHaveCount(1);
  const print = page.locator('#works [data-work]:visible').first();
  await print.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const initial = page.url();
  await page.keyboard.press('ArrowRight');
  await expect(page).not.toHaveURL(initial);
  await dialog.locator('article button').first().click();
  await expect(dialog.locator('[data-state=active] article img')).toHaveCount(5);
  await page.goBack();
  await expect(dialog.locator('[data-state=active][data-screen=work]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#works [data-artist]')).toHaveCount(1);
  await page.goto(initial);
  await page.reload();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page).not.toHaveURL(/work=/);
});

test('Small screens keep the two-column collection in all three languages', async ({ page }) => {
  await page.setViewportSize({width: 320, height: 568});
  await page.goto('/');
  for (const lang of ['ru','es','en']) {
    await page.locator('header button[aria-label*=" · "]').first().click();
    await page.locator('button[lang="' + lang + '"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang',lang);
    await expect(page.locator('#works [data-work]:visible')).toHaveCount(28);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
});

test('The visitor can enter and exit Immersion and compare each ancient mark', async ({ page }) => {
  await page.goto('/');
  const switcher = page.locator('header button[aria-pressed=false]').first();
  await switcher.click();
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(page.locator('#ancient [data-mark]')).toHaveCount(4);
  for (const plate of await page.locator('[data-mark]').all()) {
    const button = plate.locator('button[aria-expanded]');
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(plate.locator('button').last()).toBeEnabled();
    await expect(plate.locator('img')).toHaveCount(2);
    await expect(page.locator('dialog')).toHaveCount(0);
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(plate.locator('button').last()).toBeDisabled();
  }
  await switcher.click();
  await expect(page.locator('[data-cover]')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
});

test('Both flights stream motion sheets and draw into one canvas', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', r => requests.push(r.url()));
  await page.goto('/#immersive');
  for (const [id,name] of [['exitFlight','nature_to_sky'],['natureUrban','sky_to_city']]) {
    await page.locator('#' + id).evaluate(el => el.scrollIntoView({ block:'center' }));
    await expect.poll(() => requests.some(url => url.includes(name + '_motion_'))).toBe(true);
    await expect(page.locator('canvas')).toHaveCount(1);
    await expect.poll(() => page.locator('canvas').evaluate(el =>
      el.getContext('2d')!.getImageData(el.width / 2,el.height / 2,1,1).data[0])).toBeGreaterThan(0);
  }
  expect(requests.filter(url => url.includes('_frames/')).length).toBeLessThan(80);
});

test('No automatic WCAG A or AA violations on entry', async ({ page }) => {
  await page.goto('/');
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  const issues = await page.evaluate(async () => {
    const axe = (window as typeof window & { axe: typeof import('axe-core') }).axe;
    const result = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return result.violations.map(v => [v.id, v.nodes.map(node => node.target)]);
  });
  expect(issues).toEqual([]);
});
