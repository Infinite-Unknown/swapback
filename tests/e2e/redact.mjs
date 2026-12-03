import { run, check, waitStatus } from './helpers.mjs';

const HIDDEN = ['priya.raman@larkspur.example', '4111 1111 1111 1111', 'GB82 WEST 1234 5698 7654 32', '10.24.8.17',
  'sk_live_51HxYzAbCdEf123456', '+60 12-345 6789', 'Priya Raman'];

run('redact', ['src/screens/RedactScreen.tsx', 'src/components/SegmentView.tsx', 'src/samples.ts'], async ({ page, url }) => {
  await page.goto(url + '#/redact');
  await waitStatus(page, 'ready');
  await page.click('[data-testid=btn-load-sample]');
  const val = await page.inputValue('[data-testid=input-text]');
  check(val.length > 2000 && val.includes('Priya Raman'), 'Load sample fills the input');
  check(/^[\d,]+ chars$/.test((await page.innerText('[data-testid=char-count]')).trim()), 'char count reads "<n> chars"');
  await page.click('[data-testid=btn-redact]');
  await page.waitForSelector('[data-testid=output] [data-testid=chip]', { timeout: 60000 });
  const out = await page.innerText('[data-testid=output]');
  for (const h of HIDDEN) check(!out.includes(h), 'output hides ' + h);
  const phs = await page.$$eval('[data-testid=output] [data-testid=chip]', (els) => els.map((e) => e.getAttribute('data-placeholder')));
  for (const p of ['[PERSON_1]', '[EMAIL_1]', '[CARD_1]', '[SECRET_1]', '[IBAN_1]', '[IP_1]', '[PHONE_1]']) check(phs.includes(p), 'output has chip ' + p);
  const chipText = await page.innerText('[data-testid=output] [data-testid=chip][data-placeholder="[EMAIL_1]"] >> nth=0');
  check(chipText.trim() === '[EMAIL_1]', 'chip text is its placeholder');
  check(/^\d+ items replaced$/.test((await page.innerText('[data-testid=replaced-count]')).trim()), 'pane footer reads "<n> items replaced"');
});
