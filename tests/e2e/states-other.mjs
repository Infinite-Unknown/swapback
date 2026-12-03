import { run, check, waitStatus, redactSample, newPage, HF } from './helpers.mjs';

run('states-other', [['src/screens/RestoreScreen.tsx', 'Redact something first'], ['src/screens/BenchmarkScreen.tsx', 'only validators were scored']], async ({ browser, page, url }) => {
  await page.goto(url + '#/restore');
  check((await page.innerText('[data-testid=restored-output]')).includes('Redact something first. The mapping lives in this tab only.'), 'restore empty (no mapping) message');
  check(await page.isDisabled('[data-testid=btn-restore]'), 'Restore disabled with no mapping');
  await page.click('[data-testid=btn-go-redact]');
  await page.waitForFunction(() => location.hash === '#/redact');
  await waitStatus(page, 'ready');
  await redactSample(page);
  await page.click('[data-testid=tab-restore]');
  check((await page.innerText('[data-testid=restored-output]')).includes('Paste the reply here and press Restore.'), 'restore waiting-for-reply message');
  await page.fill('[data-testid=reply-text]', 'Thanks, all done.');
  await page.click('[data-testid=btn-restore]');
  check((await page.innerText('[data-testid=banner][data-kind=warning]')).includes('No placeholders found in this text.'), 'no-placeholder warning');

  await page.goto(url + '#/benchmark');
  check(/^Press Run benchmark to score all three modes on \d+ samples\.$/.test((await page.innerText('[data-testid=bench-empty]')).trim()), 'benchmark empty message');

  const blocked = await newPage(browser);
  await blocked.page.route(HF, (r) => r.abort());
  await blocked.page.goto(url + '#/benchmark');
  await waitStatus(blocked.page, 'failed', 60000);
  await blocked.page.click('[data-testid=btn-run-benchmark]');
  await blocked.page.waitForFunction(() => /ms per 1,000 characters/.test(document.querySelector('[data-testid=bench-speed]')?.textContent ?? ''), null, { timeout: 120000 });
  const cell = async (m) => (await blocked.page.innerText('[data-testid=bench-table] tr[data-type=ALL] td[data-mode=' + m + ']')).trim();
  check((await cell('model')) === 'not available', 'model column not available');
  check((await cell('combined')) === 'not available', 'combined column not available');
  check(/^\d\.\d\d \/ \d\.\d\d \/ \d\.\d\d$/.test(await cell('validators')), 'validators column filled');
  check((await blocked.page.innerText('[data-testid=banner][data-kind=warning]')).includes('Model unavailable - only validators were scored.'), 'benchmark failure banner');
  const prog = (await blocked.page.innerText('[data-testid=bench-progress]')).trim();
  const pm = prog.match(/^Sample (\d+) of (\d+)$/);
  check(pm && pm[1] === pm[2], 'progress line ends at "Sample n of n" (' + prog + ')');
  await blocked.context.close();
});
