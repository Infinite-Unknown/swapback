import { run, check, waitStatus, redactSample, norm } from './helpers.mjs';

run('findings', ['src/components/FindingsList.tsx', 'src/components/Toast.tsx'], async ({ page, url }) => {
  await page.goto(url + '#/redact');
  await waitStatus(page, 'ready');
  await redactSample(page);
  const rows = page.locator('[data-testid=finding-row]');
  const n = await rows.count();
  check(n >= 8, 'at least 8 finding rows (' + n + ')');
  check((await page.innerText('[data-testid=findings-title]')).trim() === 'Findings (' + n + ')', 'title reads Findings (n)');
  const sources = await rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-source')));
  check(sources.every((s) => s === 'model' || s === 'validator'), 'every row has data-source model or validator');
  check(sources.includes('model') && sources.includes('validator'), 'both detectors appear in the list');
  const linked = page.locator('[data-testid=finding-row][data-value="Daniel"] [data-testid=finding-link]');
  if (await linked.count()) check((await linked.innerText()).includes('Daniel Okafor'), 'lone first name is linked to the full name');
  const ipRow = page.locator('[data-testid=finding-row][data-value="10.24.8.17"]').first();
  check((await ipRow.getAttribute('data-type')) === 'IP_ADDRESS', 'IP row has data-type IP_ADDRESS');
  await ipRow.locator('input[type=checkbox]').uncheck();
  await page.waitForFunction(() => document.querySelector('[data-testid=output]').innerText.includes('10.24.8.17'));
  check((await ipRow.getAttribute('data-kept')) === 'true', 'unticked row is marked kept');
  check(!(await page.innerText('[data-testid=output]')).includes('[IP_1]'), 'kept value has no chip');
  await page.click('[data-testid=btn-copy-redacted]');
  await page.waitForSelector('[data-testid=toast]');
  check((await page.innerText('[data-testid=toast]')).trim() === 'Copied', 'toast says Copied');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check(norm(clip) === norm(await page.innerText('[data-testid=output]')), 'clipboard holds the redacted text');
}, { contextOptions: { permissions: ['clipboard-read', 'clipboard-write'] } });
