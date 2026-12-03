import { run, check, waitStatus, redactSample, norm } from './helpers.mjs';

run('restore', ['src/screens/RestoreScreen.tsx'], async ({ page, url }) => {
  await page.goto(url + '#/redact');
  await waitStatus(page, 'ready');
  await redactSample(page);
  await page.click('[data-testid=tab-restore]');
  const m = (await page.innerText('[data-testid=mapping-count]')).trim().match(/^Mapping: (\d+) items$/);
  check(m && Number(m[1]) >= 6, 'mapping count reads "Mapping: <n> items" with n >= 6');
  await page.click('[data-testid=btn-load-sample-reply]');
  check((await page.inputValue('[data-testid=reply-text]')).includes('[PERSON_1]'), 'sample reply loaded');
  check((await page.innerText('[data-testid=sample-reply-note]')).trim() === 'Sample reply written for this demo. It was not produced by any assistant.', 'sample reply is labelled');
  await page.click('[data-testid=btn-restore]');
  await page.waitForSelector('[data-testid=restored-output] [data-testid=restored]');
  const count = await page.locator('[data-testid=restored-output] [data-testid=restored]').count();
  check(count >= 3, 'at least 3 values restored (' + count + ')');
  const out = await page.innerText('[data-testid=restored-output]');
  check(!out.includes('[PERSON_1]') && !out.includes('[EMAIL_1]'), 'known placeholders are gone');
  check(out.includes('priya.raman@larkspur.example') && out.includes('4111 1111 1111 1111'), 'real email and card are back');
  const unknown = await page.locator('[data-testid=restored-output] [data-testid=unknown]').allInnerTexts();
  check(unknown.map((s) => s.trim()).includes('[PERSON_9]'), 'unknown [PERSON_9] is flagged');
  check(/^\d+ restored, \d+ unknown$/.test((await page.innerText('[data-testid=restore-summary]')).trim()), 'summary reads "<n> restored, <m> unknown"');
  await page.click('[data-testid=btn-copy-restored]');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check(norm(clip) === norm(out), 'clipboard holds the restored text');
}, { contextOptions: { permissions: ['clipboard-read', 'clipboard-write'] } });
