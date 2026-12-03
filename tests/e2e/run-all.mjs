// Runs every browser check in order. With --allow-skip, checks for parts not built yet are skipped.
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const order = [
  'model-client', 'shell', 'redact', 'findings', 'restore', 'benchmark', 'how',
  'states-redact', 'states-other', 'layout-desktop', 'motion', 'reduced-motion', 'layout-mobile', 'core-flow',
];
const extra = process.argv.includes('--allow-skip') ? ['--allow-skip'] : [];
let failed = 0;
for (const name of order) {
  try {
    execFileSync('node', [join(here, name + '.mjs'), ...extra], { stdio: 'inherit' });
  } catch {
    failed++;
  }
}
if (failed) {
  console.error(failed + ' browser check(s) failed');
  process.exit(1);
}
console.log('all browser checks passed or skipped');
