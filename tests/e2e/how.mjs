import { run, check } from './helpers.mjs';

run('how', ['src/screens/HowScreen.tsx'], async ({ page, url }) => {
  await page.goto(url + '#/how');
  const steps = await page.locator('[data-testid=pipeline-step]').allInnerTexts();
  check(steps.length === 4, 'four pipeline steps');
  const titles = ['Detect (model + validators)', 'Merge overlaps', 'Swap in placeholders', 'Swap back'];
  titles.forEach((t, i) => check(steps[i].includes(t), 'step ' + (i + 1) + ' is ' + t));
  const credit = await page.innerText('[data-testid=credit]');
  check(credit.includes('onnx-community/bert-small-pii-detection-ONNX') && credit.includes('Apache-2.0'), 'credit names the model and its licence');
  await page.click('[data-testid=btn-try-sample]');
  await page.waitForFunction(() => location.hash === '#/redact');
  check((await page.inputValue('[data-testid=input-text]')).length > 2000, 'Try the sample loads the sample into Redact');
});
