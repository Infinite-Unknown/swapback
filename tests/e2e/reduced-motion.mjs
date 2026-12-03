import { run, check, waitStatus, redactSample, style, readSource } from './helpers.mjs';

run('reduced-motion', [['src/styles/motion.css', 'prefers-reduced-motion']], async ({ page, url }) => {
  check(readSource('src/styles/motion.css').includes('@media (prefers-reduced-motion: reduce)'), 'motion.css has a reduced-motion block');
  await page.goto(url + '#/redact');
  await waitStatus(page, 'ready');
  await redactSample(page);
  check((await style(page, '[data-testid=chip]', 'animation-name')) === 'none', 'no chip animation under reduced motion');
  check((await style(page, '[data-testid=panel]', 'animation-name')) === 'none', 'no panel animation under reduced motion');
  check((await style(page, '.btn', 'transition-duration')).split(',').every((d) => parseFloat(d) === 0), 'no button transitions under reduced motion');
}, { contextOptions: { reducedMotion: 'reduce' } });
