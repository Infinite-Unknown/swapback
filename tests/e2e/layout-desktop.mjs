import { run, check, waitStatus, redactSample, style, shot } from './helpers.mjs';

run('layout-desktop', [['src/styles/app.css', '.panes']], async ({ page, url }) => {
  await page.goto(url + '#/redact');
  await waitStatus(page, 'ready');
  await redactSample(page);
  check((await style(page, 'body', 'background-color')) === 'rgb(232, 238, 235)', 'page background is sage mist');
  check((await style(page, '.panes', 'display')) === 'grid', 'panes use grid');
  check((await style(page, '.panes', 'grid-template-columns')).trim().split(/\s+/).length === 2, 'two panes side by side at 1440px');
  check((await style(page, '.page', 'max-width')) === '1200px', 'page max width 1200px');
  const pageBox = await page.locator('.page').first().boundingBox();
  check(pageBox.width <= 1200 && pageBox.x > 100, 'page column is centred and at most 1200px wide');
  const top = await page.locator('.topbar').boundingBox();
  check(Math.abs(top.height - 56) <= 1, 'top bar is 56px tall');
  check((await style(page, '.pane', 'border-radius')) === '12px', 'pane radius 12px');
  check((await style(page, '.pane', 'background-color')) === 'rgb(255, 255, 255)', 'pane surface white');
  check((await style(page, '.btn-primary', 'background-color')) === 'rgb(11, 107, 87)', 'primary button uses accent');
  const btn = await page.locator('.btn-primary').first().boundingBox();
  check(Math.abs(btn.height - 40) <= 1, 'buttons are 40px tall');
  check((await style(page, '[data-testid=input-text]', 'font-family')).includes('IBM Plex Mono'), 'text pane uses Plex Mono');
  check((await style(page, 'h1', 'font-family')).includes('IBM Plex Sans'), 'UI uses Plex Sans');
  check((await style(page, '[data-testid=chip]', 'background-color')) === 'rgb(226, 240, 235)', 'chip background accent-soft');
  check((await style(page, '[data-testid=chip]', 'color')) === 'rgb(10, 85, 70)', 'chip text accent-soft-text');
  check((await style(page, '[data-testid=finding-row]', 'display')) === 'grid', 'finding rows use grid');
  await shot(page, 'redact-1440');
  for (const r of ['restore', 'benchmark', 'how']) {
    await page.click('[data-testid=tab-' + r + ']');
    await page.waitForTimeout(400);
    await shot(page, r + '-1440');
  }
  check((await style(page, '.pipeline', 'display')) === 'grid', 'pipeline uses grid');
  check((await style(page, '.pipeline', 'grid-template-columns')).trim().split(/\s+/).length === 4, 'four pipeline columns at 1440px');
});
