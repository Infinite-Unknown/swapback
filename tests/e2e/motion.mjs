import { run, check, waitStatus, redactSample, style, readSource } from './helpers.mjs';

run('motion', [['src/styles/motion.css', '@keyframes swap-in']], async ({ page, url }) => {
  const css = readSource('src/styles/motion.css');
  check(/@keyframes\s+swap-in/.test(css), 'motion.css defines @keyframes swap-in');
  check(/@keyframes\s+panel-in/.test(css), 'motion.css defines @keyframes panel-in');
  const frames = [...css.matchAll(/@keyframes[^{]+\{([\s\S]*?\})\s*\}/g)].map((m) => m[1]);
  const props = frames.join('').match(/([a-z-]+)\s*:/g) ?? [];
  check(props.every((p) => /^(opacity|transform)\s*:$/.test(p)), 'keyframes animate only opacity and transform');
  await page.goto(url + '#/redact');
  await waitStatus(page, 'ready');
  await redactSample(page);
  check((await style(page, '[data-testid=chip]', 'animation-name')) === 'swap-in', 'chips use the swap-in animation');
  check((await style(page, '[data-testid=chip]', 'animation-duration')) === '0.28s', 'swap-in lasts 280ms');
  const idx = await page.$$eval('[data-testid=output] [data-testid=chip]', (els) => els.map((e) => Number(e.style.getPropertyValue('--i'))));
  check(idx[0] === 0 && idx[1] === 1, 'chips carry --i stagger index starting at 0');
  check(Math.max(...idx) <= 15, 'stagger index capped at 15');
  check((await style(page, '[data-testid=panel]', 'animation-name')) === 'panel-in', 'panel uses panel-in');
  check((await style(page, '[data-testid=panel]', 'animation-duration')) === '0.15s', 'panel-in lasts 150ms');
});
