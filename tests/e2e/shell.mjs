import { run, check, waitStatus } from './helpers.mjs';

run('shell', ['src/state/AppState.tsx', 'src/App.tsx', 'src/components/TopBar.tsx'], async ({ page, url }) => {
  await page.goto(url);
  check((await page.locator('h1').innerText()).trim() === 'Swapback', 'h1 wordmark reads Swapback');
  const labels = { redact: 'Redact', restore: 'Restore', benchmark: 'Benchmark', how: 'How it works' };
  for (const [id, label] of Object.entries(labels)) {
    const tab = page.locator('[data-testid=tab-' + id + ']');
    check((await tab.count()) === 1, 'tab ' + id + ' exists');
    check((await tab.innerText()).trim() === label, 'tab ' + id + ' reads ' + label);
    check((await tab.getAttribute('href')) === '#/' + id, 'tab ' + id + ' links to #/' + id);
  }
  check((await page.getAttribute('[data-testid=tab-redact]', 'aria-current')) === 'page', 'redact is the default route');
  const first = await page.getAttribute('[data-testid=model-badge]', 'data-status');
  check(first === 'loading' || first === 'ready', 'badge starts loading (or already ready)');
  check((await page.locator('[data-testid=model-progress]').count()) === 1, 'top bar has the model progress bar');
  await waitStatus(page, 'ready');
  check((await page.innerText('[data-testid=model-badge]')).includes('Runs on this device'), 'badge says Runs on this device');
  await page.click('[data-testid=tab-restore]');
  await page.waitForFunction(() => location.hash === '#/restore');
  check((await page.getAttribute('[data-testid=tab-restore]', 'aria-current')) === 'page', 'restore tab is current after click');
  check((await page.getAttribute('[data-testid=panel]', 'data-route')) === 'restore', 'panel shows the restore route');
  await page.goto(url + '#/benchmark');
  await page.waitForSelector('[data-testid=panel][data-route=benchmark]', { timeout: 5000 });
  check((await page.getAttribute('[data-testid=panel]', 'data-route')) === 'benchmark', 'deep link #/benchmark opens benchmark');
});
