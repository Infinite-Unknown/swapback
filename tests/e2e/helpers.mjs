// Shared helpers for the browser checks. Each check file runs on its own: node tests/e2e/<name>.mjs
import { createServer, preview } from 'vite';
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const HF = /huggingface\.co/;

export function readSource(rel) {
  return readFileSync(join(ROOT, rel), 'utf8');
}

/**
 * Exit early when what a check needs is not there yet.
 * Each item is a file path, or [file path, text the file must contain].
 */
export function requireFiles(items) {
  const missing = items
    .filter((it) => {
      const [file, needle] = Array.isArray(it) ? it : [it, null];
      const p = join(ROOT, file);
      if (!existsSync(p)) return true;
      return needle !== null && !readFileSync(p, 'utf8').includes(needle);
    })
    .map((it) => (Array.isArray(it) ? it[0] + ' (with "' + it[1] + '")' : it));
  if (!missing.length) return;
  if (process.argv.includes('--allow-skip')) {
    console.log('SKIP (not built yet): ' + missing.join(', '));
    process.exit(0);
  }
  console.error('FAIL missing files: ' + missing.join(', '));
  process.exit(1);
}

export async function startApp({ production = false } = {}) {
  execSync('node scripts/copy-ort.mjs', { cwd: ROOT, stdio: 'ignore' });
  if (production) {
    execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });
    const server = await preview({ root: ROOT, preview: { port: 5198, strictPort: true }, logLevel: 'error' });
    return { url: 'http://localhost:5198/', close: () => new Promise((r) => server.httpServer.close(() => r())) };
  }
  const server = await createServer({ root: ROOT, server: { port: 5199, strictPort: true }, logLevel: 'error' });
  await server.listen();
  return { url: 'http://localhost:5199/', close: () => server.close() };
}

export async function newPage(browser, contextOptions = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...contextOptions });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.error('pageerror: ' + e.message));
  return { context, page };
}

export function check(cond, msg) {
  if (!cond) throw new Error('CHECK FAILED: ' + msg);
  console.log('ok - ' + msg);
}

/**
 * Runs one browser check. fn gets { browser, context, page, url }.
 * The sandbox network re-signs TLS, so certificate errors are ignored in tests only.
 */
export async function run(name, files, fn, { production = false, contextOptions = {} } = {}) {
  requireFiles(files);
  let app;
  let browser;
  try {
    app = await startApp({ production });
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-mock-keychain', '--password-store=basic', '--ignore-certificate-errors'] });
    const { context, page } = await newPage(browser, contextOptions);
    await fn({ browser, context, page, url: app.url });
    console.log('PASS ' + name);
    await browser.close();
    await app.close();
    process.exit(0);
  } catch (e) {
    console.error('FAIL ' + name + ': ' + (e && e.message ? e.message : String(e)));
    try { await browser?.close(); } catch {}
    try { await app?.close(); } catch {}
    process.exit(1);
  }
}

export async function waitStatus(page, status, timeout = 150000) {
  await page.waitForSelector('[data-testid=model-badge][data-status=' + status + ']', { timeout });
}

export async function redactSample(page) {
  await page.click('[data-testid=btn-load-sample]');
  await page.click('[data-testid=btn-redact]');
  await page.waitForSelector('[data-testid=output] [data-testid=chip]', { timeout: 60000 });
}

export async function shot(page, name) {
  mkdirSync(join(ROOT, 'assets', 'review'), { recursive: true });
  await page.screenshot({ path: join(ROOT, 'assets', 'review', name + '.png'), fullPage: true });
}

export async function style(page, selector, prop) {
  return page.$eval(selector, (el, p) => getComputedStyle(el).getPropertyValue(p), prop);
}

export const norm = (s) => s.replace(/\s+/g, ' ').trim();
