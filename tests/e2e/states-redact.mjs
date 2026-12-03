import { run, check, waitStatus, newPage, HF } from './helpers.mjs';

run('states-redact', ['src/components/Banner.tsx'], async ({ browser, page, url }) => {
  // empty and too-long states
  await page.goto(url + '#/redact');
  check((await page.innerText('[data-testid=output]')).includes('Redacted text appears here.'), 'empty output message');
  check((await page.innerText('[data-testid=findings-title]')).trim() === 'Findings (0)', 'empty findings title');
  await page.fill('[data-testid=input-text]', 'a'.repeat(50001));
  check((await page.innerText('[data-testid=input-error]')).trim() === 'Text is over 50,000 characters. Split it and redact in parts.', 'too-long message');
  check(await page.isDisabled('[data-testid=btn-redact]'), 'Redact disabled when too long');

  // model still loading: hold the model request so loading never ends
  const held = await newPage(browser);
  await held.page.route(HF, () => {});
  await held.page.goto(url + '#/redact');
  await held.page.click('[data-testid=btn-load-sample]');
  await held.page.click('[data-testid=btn-redact]');
  await held.page.waitForSelector('[data-testid=output] [data-testid=chip]');
  check((await held.page.innerText('[data-testid=banner][data-kind=warning]')).includes('Model still loading - this run used validators only.'), 'still-loading warning');
  await held.context.close();

  // model blocked: validators-only mode, then retry once the host is back
  const blocked = await newPage(browser);
  await blocked.page.route(HF, (r) => r.abort());
  await blocked.page.goto(url + '#/redact');
  await waitStatus(blocked.page, 'failed', 60000);
  check((await blocked.page.innerText('[data-testid=model-badge]')).includes('Validators only'), 'badge says Validators only');
  check((await blocked.page.innerText('[data-testid=banner][data-kind=warning]')).includes('Model unavailable - using validators only. Names and addresses will not be found.'), 'model failure banner');
  await blocked.page.click('[data-testid=btn-load-sample]');
  await blocked.page.click('[data-testid=btn-redact]');
  await blocked.page.waitForSelector('[data-testid=output] [data-testid=chip][data-placeholder="[EMAIL_1]"]');
  check(true, 'redaction still works with validators only');
  await blocked.page.unroute(HF);
  await blocked.page.click('[data-testid=btn-retry]');
  await waitStatus(blocked.page, 'ready');
  check(true, 'Retry loads the model once the host is reachable');
  await blocked.context.close();
});
