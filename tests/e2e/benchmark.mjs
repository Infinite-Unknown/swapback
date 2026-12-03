import { run, check, waitStatus } from './helpers.mjs';

const CELL = /^\d\.\d\d \/ \d\.\d\d \/ \d\.\d\d$/;

run('benchmark', ['src/screens/BenchmarkScreen.tsx'], async ({ page, url }) => {
  await page.goto(url + '#/benchmark');
  const cap = (await page.innerText('[data-testid=bench-caption]')).trim();
  check(cap.includes('Synthetic test set written for this project'), 'caption says the test set is synthetic');
  check(/\d+ samples, \d+ labelled items/.test(cap), 'caption gives sample and label counts');
  await waitStatus(page, 'ready');
  await page.click('[data-testid=btn-run-benchmark]');
  await page.waitForFunction(() => /ms per 1,000 characters/.test(document.querySelector('[data-testid=bench-speed]')?.textContent ?? ''), null, { timeout: 180000 });
  const types = await page.$$eval('[data-testid=bench-table] tr[data-type]', (els) => els.map((e) => e.getAttribute('data-type')));
  for (const t of ['PERSON', 'EMAIL_ADDRESS', 'ALL']) check(types.includes(t), 'table has a ' + t + ' row');
  check(types[types.length - 1] === 'ALL', 'ALL is the last row');
  for (const mode of ['model', 'validators', 'combined']) {
    const txt = (await page.innerText('[data-testid=bench-table] tr[data-type=ALL] td[data-mode=' + mode + ']')).trim();
    check(CELL.test(txt), 'ALL ' + mode + ' cell reads "P / R / F1" (' + txt + ')');
  }
  const speed = (await page.innerText('[data-testid=bench-speed]')).trim();
  check(/^Speed: [\d.]+ ms per 1,000 characters \(combined\), measured on this device\.$/.test(speed), 'speed line format (' + speed + ')');
});
