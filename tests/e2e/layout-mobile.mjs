import { run, check, waitStatus, redactSample, style, shot } from './helpers.mjs';

run('layout-mobile', [['src/styles/app.css', '@media (max-width: 860px)']], async ({ page, url }) => {
  await page.goto(url + '#/redact');
  await waitStatus(page, 'ready');
  await redactSample(page);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  check(sw <= 375, 'no horizontal scroll at 375px (scrollWidth ' + sw + ')');
  check((await style(page, '.panes', 'grid-template-columns')).trim().split(/\s+/).length === 1, 'panes stack at 375px');
  const top = await page.locator('.topbar').boundingBox();
  check(top.height >= 90 && top.height <= 100, 'top bar wraps to two rows (~96px), got ' + top.height);
  const pad = await style(page, '.page', 'padding-left');
  check(pad === '16px', 'side gutter 16px at 375px');
  await shot(page, 'redact-375');
  await page.click('[data-testid=tab-how]');
  await page.waitForTimeout(300);
  const boxes = await page.locator('[data-testid=pipeline-step]').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
  check(boxes[1] > boxes[0] && boxes[2] > boxes[1], 'pipeline steps stack vertically at 375px');
  await shot(page, 'how-375');
}, { contextOptions: { viewport: { width: 375, height: 812 } } });
