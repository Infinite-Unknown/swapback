import { run, check, waitStatus, redactSample, shot } from './helpers.mjs';

// The whole core flow on the production build (npm run build + vite preview).
run('core-flow', [['index.html', 'restore after'], 'src/screens/HowScreen.tsx'], async ({ page, url }) => {
  await page.goto(url);
  check((await page.title()) === 'Swapback - redact before you paste, restore after', 'document title');
  const desc = await page.getAttribute('meta[name=description]', 'content');
  check(desc && desc.length > 40, 'meta description is set');
  check((await page.getAttribute('link[rel=icon]', 'href')).includes('favicon.svg'), 'favicon link');
  await shot(page, 'flow-1-loading');
  await waitStatus(page, 'ready');
  await shot(page, 'flow-1-ready');
  await redactSample(page);
  await shot(page, 'flow-2-redacted');
  await page.click('[data-testid=btn-copy-redacted]');
  await page.click('[data-testid=tab-restore]');
  await page.click('[data-testid=btn-load-sample-reply]');
  await page.click('[data-testid=btn-restore]');
  await page.waitForSelector('[data-testid=restored-output] [data-testid=restored]');
  check((await page.locator('[data-testid=restored-output] [data-testid=restored]').count()) >= 3, 'restore works on the production build');
  await shot(page, 'flow-4-restored');
  await page.click('[data-testid=tab-benchmark]');
  await page.click('[data-testid=btn-run-benchmark]');
  await page.waitForFunction(() => /ms per 1,000 characters/.test(document.querySelector('[data-testid=bench-speed]')?.textContent ?? ''), null, { timeout: 180000 });
  check(/\d\.\d\d/.test(await page.innerText('[data-testid=bench-table] tr[data-type=ALL] td[data-mode=combined]')), 'benchmark works on the production build');
  await shot(page, 'flow-5-benchmark');
  await page.click('[data-testid=tab-how]');
  check((await page.innerText('[data-testid=credit]')).includes('Apache-2.0'), 'credit visible');
}, { production: true, contextOptions: { permissions: ['clipboard-read', 'clipboard-write'] } });
